import { apiClient } from './client';
import { isMockMode } from './env';
import { mockOrdersApi } from '../mocks/mockOrders';
import type {
  CreateOrderPayload,
  DailyRecapSummary,
  OrderFilterParams,
  OrderRecord,
  StockOverviewMetrics,
  UpdateOrderStatusPayload,
} from '../types/order';

export const ordersApi = {
  async getOrders(params?: OrderFilterParams): Promise<OrderRecord[]> {
    if (isMockMode()) {
      return mockOrdersApi.getOrders(params);
    }
    const res = await apiClient.get<{ data: OrderRecord[] }>('/orders', {
      params,
    });
    return res.data.data;
  },

  async getOrderById(id: string): Promise<OrderRecord | null> {
    if (isMockMode()) {
      return mockOrdersApi.getOrderById(id);
    }
    const res = await apiClient.get<{ data: OrderRecord }>(`/orders/${id}`);
    return res.data.data;
  },

  async createOrder(payload: CreateOrderPayload): Promise<OrderRecord> {
    if (isMockMode()) {
      return mockOrdersApi.createOrder(payload);
    }
    const res = await apiClient.post<{ data: OrderRecord }>('/orders', payload);
    return res.data.data;
  },

  async updateOrderStatus(
    id: string,
    payload: UpdateOrderStatusPayload
  ): Promise<OrderRecord> {
    if (isMockMode()) {
      return mockOrdersApi.updateOrderStatus(id, payload);
    }
    const res = await apiClient.patch<{ data: OrderRecord }>(
      `/orders/${id}/status`,
      payload
    );
    return res.data.data;
  },

  async getDailyRecap(targetDate: string): Promise<DailyRecapSummary> {
    if (isMockMode()) {
      return mockOrdersApi.getDailyRecap(targetDate);
    }
    const res = await apiClient.get<{ data: DailyRecapSummary }>(
      '/orders/daily-recap',
      {
        params: { date: targetDate },
      }
    );
    return res.data.data;
  },

  async getStockOverview(): Promise<StockOverviewMetrics> {
    if (isMockMode()) {
      return mockOrdersApi.getStockOverview();
    }
    const res = await apiClient.get<{ data: StockOverviewMetrics }>(
      '/orders/stock-overview'
    );
    return res.data.data;
  },
};
