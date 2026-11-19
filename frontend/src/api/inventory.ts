import { apiClient } from './client';
import { isMockInventory } from './env';
import {
  mockInventoryApi,
  mockItemPresentation,
  SABANA_DB_CODE_TO_EQ_ID,
} from '../mocks/mockInventory';
import { mockOrdersApi } from '../mocks/mockOrders';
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
  const mappedId = SABANA_DB_CODE_TO_EQ_ID[item.item_id.trim().toUpperCase()];
  if (mappedId && mockItemPresentation[mappedId]) {
    return mockItemPresentation[mappedId];
  }
  const targetName = item.name.trim().toLowerCase();
  const exactMatch = Object.values(mockItemPresentation).find(
    (entry) => entry.name?.trim().toLowerCase() === targetName
  );
  if (exactMatch) return exactMatch;

  // Keyword fallback for newly added database items
  if (targetName.includes('kursi') && (targetName.includes('mini') || targetName.includes('kecil'))) return mockItemPresentation['eq-45'];
  if (targetName.includes('kursi')) return mockItemPresentation['eq-15'];
  if (targetName.includes('meja') && targetName.includes('besi')) return mockItemPresentation['eq-47'];
  if (targetName.includes('meja')) return mockItemPresentation['eq-46'];
  if (targetName.includes('flysheet') && targetName.includes('4x6')) return mockItemPresentation['eq-41'];
  if (targetName.includes('flysheet') && targetName.includes('3x4')) return mockItemPresentation['eq-42'];
  if (targetName.includes('flysheet')) return mockItemPresentation['eq-13'];
  if (targetName.includes('tiang')) return mockItemPresentation['eq-43'];
  if (targetName.includes('hammock')) return mockItemPresentation['eq-14'];
  if (targetName.includes('gaiter')) return mockItemPresentation['eq-27'];
  if (targetName.includes('sepatu')) return mockItemPresentation['eq-12'];
  if (targetName.includes('celana')) return mockItemPresentation['eq-26'];
  if (targetName.includes('sarung tangan')) return mockItemPresentation['eq-29'];
  if (targetName.includes('topi')) return mockItemPresentation['eq-30'];
  if (targetName.includes('jaket') && (targetName.includes('anak') || targetName.includes('wanita') || targetName.includes('scuba'))) return mockItemPresentation['eq-28'];
  if (targetName.includes('jaket')) return mockItemPresentation['eq-11'];
  if (targetName.includes('raincover')) return mockItemPresentation['eq-25'];
  if (targetName.includes('daypack') || targetName.includes('hydropack')) return mockItemPresentation['eq-24'];
  if (targetName.includes('carrier') && (targetName.includes('70') || targetName.includes('80') || targetName.includes('85'))) return mockItemPresentation['eq-23'];
  if (targetName.includes('carrier')) return mockItemPresentation['eq-02'];
  if (targetName.includes('sleeping') && targetName.includes('standar')) return mockItemPresentation['eq-22'];
  if (targetName.includes('sleeping')) return mockItemPresentation['eq-04'];
  if (targetName.includes('matras')) return mockItemPresentation['eq-05'];
  if (targetName.includes('paket grill')) return mockItemPresentation['eq-38'];
  if (targetName.includes('grill')) return mockItemPresentation['eq-36'];
  if (targetName.includes('refill') && targetName.includes('gas')) return mockItemPresentation['eq-39'];
  if (targetName.includes('gas')) return mockItemPresentation['eq-35'];
  if (targetName.includes('kompor') && (targetName.includes('sedang') || targetName.includes('kotak'))) return mockItemPresentation['eq-37'];
  if (targetName.includes('kompor')) return mockItemPresentation['eq-03'];
  if (targetName.includes('kukus')) return mockItemPresentation['eq-31'];
  if (targetName.includes('makan') || targetName.includes('sendok')) return mockItemPresentation['eq-32'];
  if (targetName.includes('200')) return mockItemPresentation['eq-33'];
  if (targetName.includes('300')) return mockItemPresentation['eq-34'];
  if (targetName.includes('nesting') || targetName.includes('cooking')) return mockItemPresentation['eq-10'];
  if (targetName.includes('headlamp') || targetName.includes('senter')) return mockItemPresentation['eq-07'];
  if (targetName.includes('powerbank')) return mockItemPresentation['eq-40'];
  if (targetName.includes('lampu') || targetName.includes('lentera')) return mockItemPresentation['eq-06'];
  if (targetName.includes('sekop')) return mockItemPresentation['eq-48'];
  if (targetName.includes('kompas')) return mockItemPresentation['eq-44'];
  if (targetName.includes('trekking')) return mockItemPresentation['eq-08'];
  if (targetName.includes('kacamata')) return mockItemPresentation['eq-09'];
  return undefined;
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
      const summary = await mockOrdersApi.getStockOverview();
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
