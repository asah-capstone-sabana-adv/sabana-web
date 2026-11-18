import { apiClient } from './client';
import { isMockInventory } from './env';
import { mockInventoryApi, mockItemPresentation } from '../mocks/mockInventory';
import { toDetailedStockItem, toStockConditionItems, toStockSummary } from './mappers';
import type {
  ItemConditionDTO,
  ItemCreateInput,
  ItemDTO,
  ItemListResponse,
  ItemResponse,
  ItemUpdateInput,
  StockConditionItemDTO,
  StockSummaryResponse,
  StockTransitionDataDTO,
  StockTransitionInput,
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

function resolvePresentation(item: ItemDTO): Partial<DetailedStockItem> | undefined {
  if (mockItemPresentation[item.item_id]) {
    return mockItemPresentation[item.item_id];
  }
  const targetName = item.name.trim().toLowerCase();
  return Object.values(mockItemPresentation).find(
    (entry) => entry.name?.trim().toLowerCase() === targetName
  );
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
    imageUrl: presentation?.imageUrl,
    description: presentation?.description,
    createdAt: item.created_at,
    updatedAt: item.updated_at,
  };
}

async function loadItems(): Promise<ItemDTO[]> {
  if (isMockInventory()) {
    return mockInventoryApi.getItems();
  }
  const [active, inactive] = await Promise.all([
    apiClient.get<ItemListResponse>('/items', {
      params: { limit: 100, is_active: true },
    }),
    apiClient.get<ItemListResponse>('/items', {
      params: { limit: 100, is_active: false },
    }),
  ]);
  return [...active.data.data, ...inactive.data.data];
}

async function loadConditions(): Promise<StockConditionItemDTO[]> {
  if (isMockInventory()) {
    return mockInventoryApi.getStockConditions();
  }
  const res = await apiClient.get<{ data: StockConditionItemDTO[] }>(
    '/stock-conditions'
  );
  return res.data.data;
}

export const inventoryApi = {
  async getEquipment(params?: EquipmentFilterParams): Promise<Equipment[]> {
    const items = await loadItems();
    const mapped = items.map((item) =>
      toEquipment(item, resolvePresentation(item))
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
        ? toEquipment(item, resolvePresentation(item))
        : null;
    }
    const res = await apiClient.get<{ data: ItemDTO }>(`/items/${id}`);
    return toEquipment(res.data.data, resolvePresentation(res.data.data));
  },

  async getDetailedStocks(): Promise<DetailedStockItem[]> {
    const [items, conditions] = await Promise.all([loadItems(), loadConditions()]);
    return items.map((item) =>
      toDetailedStockItem(item, conditions, resolvePresentation(item))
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
      return toEquipment(item, mockItemPresentation[item.item_id]);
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
      return toEquipment(item, mockItemPresentation[item.item_id]);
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
      const summary = await (await import('../mocks/mockOrders')).mockOrdersApi.getStockOverview();
      return toStockSummary(summary);
    }
    const res = await apiClient.get<StockSummaryResponse>('/overview/stock-summary');
    return toStockSummary(res.data.data);
  },

  async transitionCondition(
    itemId: string,
    from: ItemConditionDTO,
    to: ItemConditionDTO,
    quantity = 1
  ) {
    return this.transitionStockCondition({
      item_id: itemId,
      from_condition: from,
      to_condition: to,
      quantity,
    });
  },
};
