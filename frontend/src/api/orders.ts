import { apiClient } from './client';
import { isMockOrders } from './env';
import { mockOrdersApi } from '../mocks/mockOrders';
import {
  toConditionRecords,
  toOrderCreateInput,
  toOrderRecord,
  toOrderSourceDTO,
  toOrderStatusDTO,
  toCollateralType,
  toGuaranteeType,
} from './mappers';
import type {
  DailyRecapDataDTO,
  OrderConditionRecordsInput,
  OrderDTO,
  OrderListResponse,
  OrderStatusDTO,
  OrderStatusUpdateInput,
  OrderSummaryDTO,
} from './contracts';
import type {
  CreateOrderPayload,
  DailyRecapSummary,
  OrderFilterParams,
  OrderRecord,
  ReturnConditionBreakdown,
  StockOverviewMetrics,
  UpdateOrderStatusPayload,
} from '../types/order';
import { sortOrdersByLatestActivity } from '../utils/dashboardLogic';

function toDTOStatus(status: OrderFilterParams['status']): OrderStatusDTO | undefined {
  if (!status || status === 'Semua') return undefined;
  return toOrderStatusDTO(status);
}

const ACTIVE_ORDER_STATUSES = new Set<OrderStatusDTO>([
  'DIAJUKAN',
  'DISIAPKAN',
  'DIAMBIL',
]);

const RECENT_RETURNED_QUOTA = 15;
const RECENT_CANCELLED_QUOTA = 15;

export function selectOrderSummaryTargets<
  T extends { id: string; status: OrderStatusDTO }
>(summaries: T[]): T[] {
  const selectedIds = new Set<string>();
  let returnedCount = 0;
  let cancelledCount = 0;

  for (const summary of summaries) {
    if (ACTIVE_ORDER_STATUSES.has(summary.status)) {
      selectedIds.add(summary.id);
    } else if (summary.status === 'DIKEMBALIKAN' && returnedCount < RECENT_RETURNED_QUOTA) {
      selectedIds.add(summary.id);
      returnedCount += 1;
    } else if (summary.status === 'BATAL' && cancelledCount < RECENT_CANCELLED_QUOTA) {
      selectedIds.add(summary.id);
      cancelledCount += 1;
    }
  }

  return summaries.filter((summary) => selectedIds.has(summary.id));
}

function hasEmbeddedOrderDetails(
  order: OrderSummaryDTO | OrderDTO
): order is OrderDTO {
  return Array.isArray((order as Partial<OrderDTO>).items);
}

async function loadOrderDetails(
  summaries: Array<OrderSummaryDTO | OrderDTO>
): Promise<OrderRecord[]> {
  if (isMockOrders()) {
    const details = await Promise.all(
      summaries.map((summary) => mockOrdersApi.getOrderById(summary.id))
    );
    return details
      .filter((order): order is OrderDTO => Boolean(order))
      .map(toOrderRecord);
  }

  const results: Array<OrderDTO | null> = [];
  const targets = selectOrderSummaryTargets(summaries);
  const batchSize = 8;
  for (let i = 0; i < targets.length; i += batchSize) {
    const batch = targets.slice(i, i + batchSize);
    const batchDetails = await Promise.all(
      batch.map(async (summary) => {
        if (hasEmbeddedOrderDetails(summary)) {
          return summary;
        }
        try {
          const res = await apiClient.get<{ data: OrderDTO }>(
            `/orders/${summary.id}`
          );
          return res.data.data;
        } catch {
          return null;
        }
      })
    );
    results.push(...batchDetails);
  }

  return results
    .filter((order): order is OrderDTO => Boolean(order))
    .map(toOrderRecord);
}

const ACTIVE_STATUS_PAGES: OrderStatusDTO[] = [
  'DIAJUKAN',
  'DISIAPKAN',
  'DIAMBIL',
];

async function fetchOrdersPage(
  params: Record<string, unknown>
): Promise<{ rows: Array<OrderSummaryDTO | OrderDTO>; totalPages: number }> {
  const res = await apiClient.get<OrderListResponse>('/orders', { params });
  return {
    rows: res.data.data || [],
    totalPages: res.data.pagination?.total_pages ?? 1,
  };
}

async function fetchAllPagesByStatus(
  status: OrderStatusDTO
): Promise<Array<OrderSummaryDTO | OrderDTO>> {
  const firstPage = await fetchOrdersPage({
    status,
    limit: 100,
    include_details: true,
    page: 1,
  });
  const rows = [...firstPage.rows];
  if (firstPage.totalPages > 1) {
    const restPages = await Promise.all(
      Array.from({ length: firstPage.totalPages - 1 }, (_, idx) =>
        fetchOrdersPage({
          status,
          limit: 100,
          include_details: true,
          page: idx + 2,
        })
      )
    );
    for (const pageResult of restPages) {
      rows.push(...pageResult.rows);
    }
  }
  return rows;
}

export const ordersApi = {
  async getOrders(params?: OrderFilterParams): Promise<OrderRecord[]> {
    const status = toDTOStatus(params?.status);
    const requestParams = {
      status,
      q: params?.search,
      source: params?.source ? toOrderSourceDTO(params.source) : undefined,
      start_date: params?.startDate || params?.date,
      end_date: params?.endDate,
      is_overdue: params?.isOverdue,
      limit: 100,
      include_details: true,
    };

    if (isMockOrders()) {
      const summaries = await mockOrdersApi.getOrders(requestParams);
      return sortOrdersByLatestActivity(await loadOrderDetails(summaries));
    }

    const hasExplicitFilter = Boolean(
      status ||
        params?.search ||
        params?.source ||
        params?.startDate ||
        params?.date ||
        params?.endDate ||
        params?.isOverdue !== undefined
    );

    let rows: Array<OrderSummaryDTO | OrderDTO> = [];

    if (hasExplicitFilter) {
      const res = await apiClient.get<OrderListResponse>('/orders', {
        params: requestParams,
      });
      rows = res.data.data || [];
    } else {
      const [recentRes, ...activeBatches] = await Promise.all([
        fetchOrdersPage({ limit: 100, include_details: true, page: 1 }),
        ...ACTIVE_STATUS_PAGES.map((activeStatus) =>
          fetchAllPagesByStatus(activeStatus).catch(() => [])
        ),
      ]);

      const byId = new Map<string, OrderSummaryDTO | OrderDTO>();
      for (const batch of [...activeBatches, recentRes.rows]) {
        for (const row of batch) {
          const existing = byId.get(row.id);
          if (!existing || (!hasEmbeddedOrderDetails(existing) && hasEmbeddedOrderDetails(row))) {
            byId.set(row.id, row);
          }
        }
      }
      rows = Array.from(byId.values());
    }

    if (rows.length === 0) return [];
    if (rows.every(hasEmbeddedOrderDetails)) {
      return sortOrdersByLatestActivity(rows.map(toOrderRecord));
    }
    return sortOrdersByLatestActivity(await loadOrderDetails(rows));
  },

  async getOrderById(id: string): Promise<OrderRecord | null> {
    if (isMockOrders()) {
      const order = await mockOrdersApi.getOrderById(id);
      return order ? toOrderRecord(order) : null;
    }
    const res = await apiClient.get<{ data: OrderDTO }>(`/orders/${id}`);
    return toOrderRecord(res.data.data);
  },

  async createOrder(payload: CreateOrderPayload): Promise<OrderRecord> {
    const input = toOrderCreateInput(payload);
    if (isMockOrders()) {
      const order = await mockOrdersApi.createOrder(input);
      return toOrderRecord(order);
    }
    const res = await apiClient.post<{ data: OrderDTO }>('/orders', input);
    return toOrderRecord(res.data.data);
  },

  async updateOrderStatus(
    id: string,
    payload: UpdateOrderStatusPayload
  ): Promise<OrderRecord> {
    const collateralType = payload.guaranteeType
      ? toCollateralType(payload.guaranteeType)
      : payload.collateralType
        ? toCollateralType(toGuaranteeType(payload.collateralType))
        : undefined;

    const input: OrderStatusUpdateInput = {
      status: toOrderStatusDTO(payload.status),
      collateral: collateralType
        ? { type: collateralType, note: payload.note?.trim() || undefined }
        : undefined,
    };

    if (isMockOrders()) {
      const order = await mockOrdersApi.updateOrderStatus(id, input);
      return toOrderRecord(order);
    }
    const res = await apiClient.patch<{ data: OrderDTO }>(
      `/orders/${id}/status`,
      input
    );
    return toOrderRecord(res.data.data);
  },

  async addConditionRecords(
    id: string,
    breakdown: ReturnConditionBreakdown[]
  ): Promise<void> {
    const records = toConditionRecords(breakdown);
    if (records.length === 0) return;
    const input: OrderConditionRecordsInput = { records };

    if (isMockOrders()) {
      await mockOrdersApi.addConditionRecords(id, input);
      return;
    }
    await apiClient.post(`/orders/${id}/condition-records`, input);
  },

  async getDailyRecap(targetDate: string): Promise<DailyRecapSummary> {
    if (isMockOrders()) {
      const recap = await mockOrdersApi.getDailyRecap(targetDate);
      return {
        date: recap.date,
        disiapkanCount: recap.summary.total_disiapkan,
        diambilCount: recap.summary.total_diambil,
        dikembalikanCount: recap.summary.total_dikembalikan,
        terlambatCount: recap.summary.total_terlambat,
      };
    }
    const res = await apiClient.get<{ data: DailyRecapDataDTO }>('/recaps/daily', {
      params: { date: targetDate },
    });
    return {
      date: res.data.data.date,
      disiapkanCount: res.data.data.summary.total_disiapkan,
      diambilCount: res.data.data.summary.total_diambil,
      dikembalikanCount: res.data.data.summary.total_dikembalikan,
      terlambatCount: res.data.data.summary.total_terlambat,
    };
  },

  async getDailyRecapData(targetDate: string): Promise<DailyRecapDataDTO> {
    if (isMockOrders()) {
      return mockOrdersApi.getDailyRecap(targetDate);
    }
    const res = await apiClient.get<{ data: DailyRecapDataDTO }>('/recaps/daily', {
      params: { date: targetDate },
    });
    return res.data.data;
  },

  async getStockOverview(): Promise<StockOverviewMetrics> {
    if (isMockOrders()) {
      const overview = await mockOrdersApi.getStockOverview();
      return {
        totalAsset: overview.total_assets,
        totalRented: overview.total_rented,
        totalReady: overview.total_ready,
      };
    }
    const res = await apiClient.get<{
      data: {
        total_assets: number;
        total_rented: number;
        total_ready: number;
      };
    }>('/overview/stock-summary');
    return {
      totalAsset: res.data.data.total_assets,
      totalRented: res.data.data.total_rented,
      totalReady: res.data.data.total_ready,
    };
  },
};
