import { apiClient } from './client';
import { isMockInventory } from './env';
import { mockInventoryApi } from '../mocks/mockInventory';
import { mockOrdersApi } from '../mocks/mockOrders';
import {
  CATALOG_ITEM_PRESENTATION,
  resolveItemPresentation,
} from '../data/catalogPresentation';
import { toDetailedStockItem, toStockConditionItems, toStockSummary } from './mappers';
import { sanitizeImageUrl } from '../utils/safeUrl';
import type {
  ItemConditionDTO,
  ItemCreateInput,
  ItemDTO,
  ItemListResponse,
  ItemResponse,
  ItemUpdateInput,
  StockConditionHistoryDTO,
  StockConditionHistoryResponse,
  StockConditionItemDTO,
  StockSummaryResponse,
  StockTransitionDataDTO,
  StockTransitionInput,
  StockTransitionTargetDTO,
} from './contracts';
import { EQUIPMENT_CATEGORIES } from '../types/inventory';
import type {
  CreateEquipmentPayload,
  DetailedStockItem,
  Equipment,
  EquipmentCategory,
  EquipmentFilterParams,
  StockConditionItem,
  UpdateEquipmentPayload,
} from '../types/inventory';

function toEquipmentCategory(category: string): EquipmentCategory {
  const canonical = EQUIPMENT_CATEGORIES.find(
    (entry) => entry.toLowerCase() === category.toLowerCase()
  );
  if (canonical) return canonical;

  const normalized = category.toLowerCase();
  if (normalized.includes('tenda')) return 'Tenda';
  if (
    normalized.includes('tidur') ||
    normalized.includes('sleeping') ||
    normalized.includes('matras')
  ) {
    return 'Alat Tidur';
  }
  if (normalized.includes('carrier') || normalized.includes('tas')) {
    return 'Carrier & Tas';
  }
  if (
    normalized.includes('sepatu') ||
    normalized.includes('pakaian') ||
    normalized.includes('apparel')
  ) {
    return 'Sepatu & Pakaian';
  }
  if (
    normalized.includes('masak') ||
    normalized.includes('makan') ||
    normalized.includes('kompor') ||
    normalized.includes('logistik')
  ) {
    return 'Masak & Makan';
  }
  if (normalized.includes('penerangan') || normalized.includes('lighting')) {
    return 'Penerangan';
  }
  if (
    normalized.includes('shelter') ||
    normalized.includes('camp') ||
    normalized.includes('hammock')
  ) {
    return 'Shelter & Camp';
  }
  return 'Furnitur & Aksesori';
}

function toEquipment(item: ItemDTO, presentation?: Partial<DetailedStockItem>): Equipment {
  return {
    id: item.item_id,
    name: item.name,
    category: toEquipmentCategory(presentation?.category || item.category),
    capacity: item.capacity,
    totalStock: item.total_stock,
    pricePerDay: item.price_per_day,
    isActive: item.is_active,
    imageUrl: sanitizeImageUrl(item.image_url, presentation?.imageUrl),
    description: presentation?.description,
    createdAt: item.created_at,
    updatedAt: item.updated_at,
  };
}

async function fetchAllItemsByActiveState(isActive: boolean): Promise<ItemDTO[]> {
  const firstPage = await apiClient.get<ItemListResponse>('/items', {
    params: { page: 1, limit: 100, is_active: isActive },
  });
  const items = [...firstPage.data.data];
  const totalPages = firstPage.data.pagination?.total_pages ?? 1;
  if (totalPages > 1) {
    const restPages = await Promise.all(
      Array.from({ length: totalPages - 1 }, (_, idx) =>
        apiClient.get<ItemListResponse>('/items', {
          params: { page: idx + 2, limit: 100, is_active: isActive },
        })
      )
    );
    for (const res of restPages) {
      items.push(...res.data.data);
    }
  }
  return items;
}

async function loadItems(): Promise<ItemDTO[]> {
  if (isMockInventory()) {
    return mockInventoryApi.getItems();
  }
  const [active, inactive] = await Promise.all([
    fetchAllItemsByActiveState(true),
    fetchAllItemsByActiveState(false),
  ]);
  return [...active, ...inactive];
}

async function loadConditions(): Promise<StockConditionItemDTO[]> {
  if (isMockInventory()) {
    return mockInventoryApi.getStockConditions();
  }
  type ConditionsPageResponse = {
    data: StockConditionItemDTO[];
    pagination?: { total_pages?: number };
  };
  const firstPage = await apiClient.get<ConditionsPageResponse>('/stock-conditions', {
    params: { page: 1, limit: 100 },
  });
  const conditions = [...firstPage.data.data];
  const totalPages = firstPage.data.pagination?.total_pages ?? 1;
  if (totalPages > 1) {
    const restPages = await Promise.all(
      Array.from({ length: totalPages - 1 }, (_, idx) =>
        apiClient.get<ConditionsPageResponse>('/stock-conditions', {
          params: { page: idx + 2, limit: 100 },
        })
      )
    );
    for (const res of restPages) {
      conditions.push(...res.data.data);
    }
  }
  return conditions;
}

export const inventoryApi = {
  async getEquipment(params?: EquipmentFilterParams): Promise<Equipment[]> {
    const items = await loadItems();
    const mapped = items.map((item) =>
      toEquipment(item, resolveItemPresentation(item))
    );

    if (params?.activeOnly) {
      return mapped.filter((item) => item.isActive);
    }
    if (params?.category && params.category !== 'Semua') {
      return mapped.filter((item) => item.category === params.category);
    }
    if (params?.search?.trim()) {
      const query = params.search.toLowerCase().trim();
      return mapped.filter(
        (item) =>
          item.name.toLowerCase().includes(query) ||
          item.category.toLowerCase().includes(query)
      );
    }
    return mapped;
  },

  async getEquipmentById(id: string): Promise<Equipment | null> {
    if (isMockInventory()) {
      const item = await mockInventoryApi.getItemById(id);
      return item
        ? toEquipment(item, resolveItemPresentation(item))
        : null;
    }
    const res = await apiClient.get<{ data: ItemDTO }>(`/items/${id}`);
    return toEquipment(res.data.data, resolveItemPresentation(res.data.data));
  },

  async getDetailedStocks(): Promise<DetailedStockItem[]> {
    const [items, conditions] = await Promise.all([loadItems(), loadConditions()]);
    return items.map((item) =>
      toDetailedStockItem(item, conditions, resolveItemPresentation(item))
    );
  },

  async getStockConditions(): Promise<StockConditionItem[]> {
    const conditions = await loadConditions();
    const items = await loadItems();
    return items.flatMap((item) =>
      toStockConditionItems(item.item_id, item.name, conditions)
    );
  },

  async createEquipment(payload: CreateEquipmentPayload): Promise<Equipment> {
    const input: ItemCreateInput = {
      name: payload.name.trim(),
      category: payload.category,
      capacity: payload.capacity,
      total_stock: Math.max(0, payload.totalStock),
      price_per_day: Math.max(0, payload.pricePerDay),
    };
    if (isMockInventory()) {
      const item = await mockInventoryApi.createItem(input);
      return toEquipment(item);
    }
    const res = await apiClient.post<ItemResponse>('/items', input);
    return toEquipment(res.data.data);
  },

  async createItem(payload: ItemCreateInput): Promise<ItemDTO> {
    if (isMockInventory()) {
      return mockInventoryApi.createItem(payload);
    }
    const res = await apiClient.post<ItemResponse>('/items', payload);
    return res.data.data;
  },

  async updateEquipment(
    id: string,
    payload: UpdateEquipmentPayload
  ): Promise<Equipment> {
    const input: ItemUpdateInput = {
      name: payload.name,
      category: payload.category,
      capacity: payload.capacity,
      total_stock: payload.totalStock,
      price_per_day: payload.pricePerDay,
      is_active: payload.isActive,
    };
    if (isMockInventory()) {
      const item = await mockInventoryApi.updateItem(id, input);
      return toEquipment(item, CATALOG_ITEM_PRESENTATION[item.item_id]);
    }
    const res = await apiClient.patch<ItemResponse>(`/items/${id}`, input);
    return toEquipment(res.data.data);
  },

  async updateItem(id: string, payload: ItemUpdateInput): Promise<ItemDTO> {
    if (isMockInventory()) {
      return mockInventoryApi.updateItem(id, payload);
    }
    const res = await apiClient.patch<ItemResponse>(`/items/${id}`, payload);
    return res.data.data;
  },

  async toggleActive(id: string): Promise<Equipment> {
    if (isMockInventory()) {
      const item = await mockInventoryApi.toggleActive(id);
      return toEquipment(item, CATALOG_ITEM_PRESENTATION[item.item_id]);
    }
    const current = await this.getEquipmentById(id);
    if (!current) throw new Error('Alat tidak ditemukan.');
    return this.updateEquipment(id, { isActive: !current.isActive });
  },

  async transitionStockCondition(
    input: StockTransitionInput
  ): Promise<StockTransitionDataDTO> {
    if (isMockInventory()) {
      return mockInventoryApi.transitionStockCondition(input);
    }
    const res = await apiClient.post<{ data: StockTransitionDataDTO }>(
      '/stock-conditions/transitions',
      input
    );
    return res.data.data;
  },

  async getStockSummary() {
    if (isMockInventory()) {
      const summary = await mockOrdersApi.getStockOverview();
      return toStockSummary(summary);
    }
    const res = await apiClient.get<StockSummaryResponse>('/overview/stock-summary');
    return toStockSummary(res.data.data);
  },

  async transitionCondition(
    itemId: string,
    from: ItemConditionDTO,
    to: StockTransitionTargetDTO,
    quantity = 1
  ) {
    return this.transitionStockCondition({
      item_id: itemId,
      from_condition: from,
      to_condition: to,
      quantity,
    });
  },

  async getStockConditionHistory(
    itemId: string,
    limit = 8
  ): Promise<StockConditionHistoryDTO[]> {
    if (isMockInventory()) {
      return [];
    }
    const res = await apiClient.get<StockConditionHistoryResponse>(
      '/stock-conditions/history',
      {
        params: { item_id: itemId, limit },
      }
    );
    return res.data.data || [];
  },
};
