import type {
  ItemConditionDTO,
  ItemCreateInput,
  ItemDTO,
  ItemUpdateInput,
  StockConditionItemDTO,
  StockTransitionDataDTO,
  StockTransitionInput,
} from '../api/contracts';
import {
  CATALOG_ITEM_PRESENTATION,
  SABANA_DB_CODE_TO_EQ_ID,
} from '../data/catalogPresentation';

export {
  CATALOG_ITEM_PRESENTATION as mockItemPresentation,
  SABANA_DB_CODE_TO_EQ_ID,
};

const mockItemPresentation = CATALOG_ITEM_PRESENTATION;

const SIMULATED_DELAY = 120;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function nowIso() {
  return new Date().toISOString();
}

const seed: {
  id: string;
  total: number;
  ready: number;
  dirty: number;
  washing: number;
  damaged: number;
  repair: number;
  inUse: number;
  price: number;
  price3: number | null;
}[] = [
  { id: 'eq-01', total: 15, ready: 12, dirty: 1, washing: 0, damaged: 0, repair: 0, inUse: 1, price: 40000, price3: 60000 }, // TND-04
  { id: 'eq-02', total: 18, ready: 0, dirty: 1, washing: 0, damaged: 1, repair: 1, inUse: 15, price: 18000, price3: 27000 }, // CAR-02
  { id: 'eq-03', total: 20, ready: 18, dirty: 2, washing: 0, damaged: 0, repair: 0, inUse: 0, price: 8000, price3: 12000 }, // MSK-04
  { id: 'eq-04', total: 25, ready: 23, dirty: 0, washing: 0, damaged: 0, repair: 0, inUse: 2, price: 7000, price3: 10500 }, // TDR-02
  { id: 'eq-05', total: 40, ready: 33, dirty: 2, washing: 0, damaged: 0, repair: 0, inUse: 5, price: 3000, price3: 4500 }, // TDR-03
  { id: 'eq-06', total: 20, ready: 0, dirty: 20, washing: 0, damaged: 0, repair: 0, inUse: 0, price: 3000, price3: 4500 }, // LMP-01
  { id: 'eq-07', total: 25, ready: 22, dirty: 0, washing: 0, damaged: 0, repair: 0, inUse: 2, price: 3000, price3: 4500 }, // LMP-02
  { id: 'eq-08', total: 16, ready: 13, dirty: 1, washing: 0, damaged: 0, repair: 0, inUse: 2, price: 12000, price3: 18000 }, // AKS-01
  { id: 'eq-09', total: 12, ready: 12, dirty: 0, washing: 0, damaged: 0, repair: 0, inUse: 0, price: 4000, price3: 6000 }, // AKS-04
  { id: 'eq-10', total: 10, ready: 8, dirty: 0, washing: 0, damaged: 0, repair: 0, inUse: 2, price: 9000, price3: 13500 }, // MSK-03
  { id: 'eq-11', total: 15, ready: 12, dirty: 0, washing: 1, damaged: 0, repair: 0, inUse: 2, price: 14000, price3: 21000 }, // PKN-01
  { id: 'eq-12', total: 15, ready: 12, dirty: 1, washing: 0, damaged: 0, repair: 0, inUse: 2, price: 20000, price3: null }, // SPT-01
  { id: 'eq-13', total: 15, ready: 13, dirty: 1, washing: 0, damaged: 0, repair: 0, inUse: 1, price: 6000, price3: 9000 }, // SLT-01
  { id: 'eq-14', total: 15, ready: 14, dirty: 0, washing: 0, damaged: 0, repair: 0, inUse: 1, price: 6000, price3: 9000 }, // SLT-05
  { id: 'eq-15', total: 12, ready: 10, dirty: 0, washing: 0, damaged: 0, repair: 0, inUse: 2, price: 12000, price3: 18000 }, // FNT-02
  { id: 'eq-16', total: 12, ready: 10, dirty: 1, washing: 0, damaged: 0, repair: 0, inUse: 1, price: 32000, price3: 48000 }, // TND-06
  { id: 'eq-17', total: 8, ready: 7, dirty: 0, washing: 0, damaged: 0, repair: 0, inUse: 1, price: 60000, price3: 90000 }, // TND-02
  { id: 'eq-18', total: 5, ready: 4, dirty: 0, washing: 0, damaged: 0, repair: 0, inUse: 1, price: 72000, price3: 108000 }, // TND-03
  { id: 'eq-19', total: 6, ready: 5, dirty: 1, washing: 0, damaged: 0, repair: 0, inUse: 0, price: 72000, price3: 108000 }, // TND-01
  { id: 'eq-20', total: 4, ready: 3, dirty: 0, washing: 0, damaged: 0, repair: 0, inUse: 1, price: 35000, price3: 52500 }, // TND-07
  { id: 'eq-21', total: 10, ready: 9, dirty: 0, washing: 0, damaged: 0, repair: 0, inUse: 1, price: 20000, price3: 30000 }, // TND-05
  { id: 'eq-22', total: 30, ready: 27, dirty: 1, washing: 0, damaged: 0, repair: 0, inUse: 2, price: 5000, price3: 7500 }, // TDR-01
  { id: 'eq-23', total: 10, ready: 8, dirty: 1, washing: 0, damaged: 0, repair: 0, inUse: 1, price: 24000, price3: 36000 }, // CAR-01
  { id: 'eq-24', total: 12, ready: 10, dirty: 0, washing: 0, damaged: 0, repair: 0, inUse: 2, price: 16000, price3: 24000 }, // CAR-03
  { id: 'eq-25', total: 25, ready: 23, dirty: 1, washing: 0, damaged: 0, repair: 0, inUse: 1, price: 3000, price3: 4500 }, // CAR-04
  { id: 'eq-26', total: 12, ready: 10, dirty: 1, washing: 0, damaged: 0, repair: 0, inUse: 1, price: 14000, price3: 21000 }, // PKN-03
  { id: 'eq-27', total: 10, ready: 9, dirty: 0, washing: 0, damaged: 0, repair: 0, inUse: 1, price: 6000, price3: 9000 }, // PKN-04
  { id: 'eq-28', total: 10, ready: 9, dirty: 0, washing: 0, damaged: 0, repair: 0, inUse: 1, price: 14000, price3: 18000 }, // PKN-02
  { id: 'eq-29', total: 15, ready: 13, dirty: 0, washing: 0, damaged: 0, repair: 0, inUse: 2, price: 5000, price3: 7500 }, // PKN-05
  { id: 'eq-30', total: 15, ready: 14, dirty: 0, washing: 0, damaged: 0, repair: 0, inUse: 1, price: 4000, price3: 6000 }, // PKN-06
  { id: 'eq-31', total: 10, ready: 9, dirty: 0, washing: 0, damaged: 0, repair: 0, inUse: 1, price: 4000, price3: 6000 }, // MSK-08
  { id: 'eq-32', total: 20, ready: 18, dirty: 0, washing: 0, damaged: 0, repair: 0, inUse: 2, price: 3000, price3: 4500 }, // MSK-09
  { id: 'eq-33', total: 15, ready: 13, dirty: 1, washing: 0, damaged: 0, repair: 0, inUse: 1, price: 5000, price3: 7500 }, // MSK-01
  { id: 'eq-34', total: 15, ready: 13, dirty: 1, washing: 0, damaged: 0, repair: 0, inUse: 1, price: 8000, price3: 12000 }, // MSK-02
  { id: 'eq-35', total: 40, ready: 38, dirty: 0, washing: 0, damaged: 0, repair: 0, inUse: 2, price: 9000, price3: null }, // MSK-11
  { id: 'eq-36', total: 10, ready: 8, dirty: 1, washing: 0, damaged: 0, repair: 0, inUse: 1, price: 10000, price3: 15000 }, // MSK-06
  { id: 'eq-37', total: 8, ready: 6, dirty: 1, washing: 0, damaged: 0, repair: 0, inUse: 1, price: 16000, price3: 24000 }, // MSK-05
  { id: 'eq-38', total: 6, ready: 5, dirty: 0, washing: 0, damaged: 0, repair: 0, inUse: 1, price: 35000, price3: null }, // MSK-07
  { id: 'eq-39', total: 30, ready: 25, dirty: 0, washing: 0, damaged: 0, repair: 0, inUse: 5, price: 7000, price3: null }, // MSK-10
  { id: 'eq-40', total: 8, ready: 6, dirty: 0, washing: 0, damaged: 0, repair: 0, inUse: 2, price: 15000, price3: null }, // AKS-05
  { id: 'eq-41', total: 8, ready: 7, dirty: 0, washing: 0, damaged: 0, repair: 0, inUse: 1, price: 16000, price3: 24000 }, // SLT-03
  { id: 'eq-42', total: 15, ready: 13, dirty: 1, washing: 0, damaged: 0, repair: 0, inUse: 1, price: 8000, price3: 12000 }, // SLT-02
  { id: 'eq-43', total: 12, ready: 10, dirty: 0, washing: 0, damaged: 0, repair: 0, inUse: 2, price: 5000, price3: 7500 }, // SLT-04
  { id: 'eq-44', total: 10, ready: 9, dirty: 0, washing: 0, damaged: 0, repair: 0, inUse: 1, price: 5000, price3: 4500 }, // AKS-03
  { id: 'eq-45', total: 15, ready: 13, dirty: 0, washing: 0, damaged: 0, repair: 0, inUse: 2, price: 8000, price3: 12000 }, // FNT-01
  { id: 'eq-46', total: 10, ready: 8, dirty: 1, washing: 0, damaged: 0, repair: 0, inUse: 1, price: 12000, price3: 18000 }, // FNT-03
  { id: 'eq-47', total: 8, ready: 7, dirty: 0, washing: 0, damaged: 0, repair: 0, inUse: 1, price: 16000, price3: 24000 }, // FNT-04
  { id: 'eq-48', total: 10, ready: 9, dirty: 0, washing: 0, damaged: 0, repair: 0, inUse: 1, price: 5000, price3: 7500 }, // AKS-02
];

let mockItems: ItemDTO[] = seed.map((row) => {
  const presentation = mockItemPresentation[row.id];
  return {
    item_id: row.id,
    name: presentation?.name || row.id,
    category: presentation?.category || 'Furnitur & Aksesori',
    capacity: presentation?.specifications?.capacity,
    total_stock: row.total,
    available_stock: row.ready + row.inUse,
    price_per_day: row.price,
    price_3day: row.price3,
    is_active: true,
    created_at: '2026-01-10T08:00:00Z',
    updated_at: '2026-01-10T08:00:00Z',
  };
});

let mockConditions: StockConditionItemDTO[] = seed.flatMap((row) => {
  const name = mockItemPresentation[row.id]?.name || row.id;
  const rows: StockConditionItemDTO[] = [];
  const push = (condition: ItemConditionDTO, quantity: number) => {
    if (quantity > 0) {
      rows.push({
        item_id: row.id,
        name,
        condition,
        quantity,
        updated_at: '2026-01-10T08:00:00Z',
      });
    }
  };
  push('READY', row.ready);
  push('KOTOR', row.dirty);
  push('DICUCI', row.washing);
  push('RUSAK', row.damaged);
  push('DIPERBAIKI', row.repair);
  return rows;
});

export const mockInventoryApi = {
  async getItems(params?: {
    category?: string;
    search?: string;
    activeOnly?: boolean;
  }): Promise<ItemDTO[]> {
    await sleep(SIMULATED_DELAY);
    let list = [...mockItems];
    if (params?.activeOnly) {
      list = list.filter((item) => item.is_active);
    }
    if (params?.category && params.category !== 'Semua') {
      list = list.filter((item) => item.category === params.category);
    }
    if (params?.search?.trim()) {
      const query = params.search.toLowerCase().trim();
      list = list.filter(
        (item) =>
          item.name.toLowerCase().includes(query) ||
          item.category.toLowerCase().includes(query)
      );
    }
    return list;
  },

  async getItemById(id: string): Promise<ItemDTO | null> {
    await sleep(SIMULATED_DELAY);
    const item = mockItems.find((entry) => entry.item_id === id);
    return item ? { ...item } : null;
  },

  async createItem(payload: ItemCreateInput): Promise<ItemDTO> {
    await sleep(SIMULATED_DELAY);
    const id = payload.item_id || `eq-${Date.now().toString(36)}`;
    const item: ItemDTO = {
      item_id: id,
      name: payload.name.trim(),
      category: payload.category,
      capacity: payload.capacity,
      total_stock: Math.max(0, payload.total_stock),
      available_stock: Math.max(0, payload.total_stock),
      price_per_day: Math.max(0, payload.price_per_day),
      price_3day: payload.price_3day,
      is_active: true,
      created_at: nowIso(),
      updated_at: nowIso(),
    };
    mockItems.unshift(item);
    if (item.total_stock > 0) {
      mockConditions.push({
        item_id: id,
        name: item.name,
        condition: 'READY',
        quantity: item.total_stock,
        updated_at: nowIso(),
      });
    }
    return { ...item };
  },

  async updateItem(id: string, payload: ItemUpdateInput): Promise<ItemDTO> {
    await sleep(SIMULATED_DELAY);
    const index = mockItems.findIndex((entry) => entry.item_id === id);
    if (index === -1) {
      throw new Error(`Alat dengan ID "${id}" tidak ditemukan.`);
    }

    const current = mockItems[index];
    let nextTotal = payload.total_stock ?? current.total_stock;
    let nextAvailable = current.available_stock;
    if (payload.total_stock !== undefined && payload.total_stock !== current.total_stock) {
      const delta = payload.total_stock - current.total_stock;
      nextTotal = payload.total_stock;
      nextAvailable = Math.max(0, current.available_stock + delta);
      const ready = mockConditions.find(
        (entry) => entry.item_id === id && entry.condition === 'READY'
      );
      if (ready) {
        ready.quantity = Math.max(0, ready.quantity + delta);
        ready.updated_at = nowIso();
      } else if (delta > 0) {
        mockConditions.push({
          item_id: id,
          name: current.name,
          condition: 'READY',
          quantity: delta,
          updated_at: nowIso(),
        });
      }
    }

    const updated: ItemDTO = {
      ...current,
      ...payload,
      total_stock: Math.max(0, nextTotal),
      available_stock: Math.max(0, nextAvailable),
      updated_at: nowIso(),
    };
    mockItems[index] = updated;
    return { ...updated };
  },

  async toggleActive(id: string): Promise<ItemDTO> {
    const current = await this.getItemById(id);
    if (!current) throw new Error(`Alat dengan ID "${id}" tidak ditemukan.`);
    return this.updateItem(id, { is_active: !current.is_active });
  },

  async getStockConditions(): Promise<StockConditionItemDTO[]> {
    await sleep(SIMULATED_DELAY);
    return mockConditions.map((entry) => ({ ...entry }));
  },

  async takeForRental(itemId: string, quantity: number): Promise<void> {
    const ready = mockConditions.find(
      (entry) => entry.item_id === itemId && entry.condition === 'READY'
    );
    if (!ready || ready.quantity < quantity) {
      throw new Error(`Stok ready ${itemId} tidak mencukupi untuk pengambilan.`);
    }
    ready.quantity -= quantity;
    ready.updated_at = nowIso();
  },

  async returnForRental(
    itemId: string,
    goodQty: number,
    dirtyQty: number,
    damagedQty: number
  ): Promise<void> {
    const item = mockItems.find((entry) => entry.item_id === itemId);
    if (!item) throw new Error('Item tidak ditemukan.');
    const name = item.name;
    const add = (condition: ItemConditionDTO, quantity: number) => {
      if (quantity <= 0) return;
      const existing = mockConditions.find(
        (entry) => entry.item_id === itemId && entry.condition === condition
      );
      if (existing) {
        existing.quantity += quantity;
        existing.updated_at = nowIso();
      } else {
        mockConditions.push({
          item_id: itemId,
          name,
          condition,
          quantity,
          updated_at: nowIso(),
        });
      }
    };

    add('READY', goodQty);
    add('KOTOR', dirtyQty);
    add('RUSAK', damagedQty);
    item.available_stock = Math.max(0, item.available_stock - dirtyQty - damagedQty);
    item.updated_at = nowIso();
  },

  async transitionStockCondition(input: StockTransitionInput): Promise<StockTransitionDataDTO> {
    await sleep(SIMULATED_DELAY);
    const allowed: Record<string, string[]> = {
      READY: ['KOTOR', 'RUSAK'],
      KOTOR: ['DICUCI', 'AFKIR'],
      DICUCI: ['READY'],
      RUSAK: ['DIPERBAIKI', 'AFKIR'],
      DIPERBAIKI: ['READY'],
    };
    if (!allowed[input.from_condition]?.includes(input.to_condition)) {
      throw new Error(
        `Transisi kondisi ${input.from_condition} ke ${input.to_condition} tidak didukung kontrak.`
      );
    }

    const item = mockItems.find((entry) => entry.item_id === input.item_id);
    if (!item) throw new Error('Item tidak ditemukan.');

    const source = mockConditions.find(
      (entry) =>
        entry.item_id === input.item_id && entry.condition === input.from_condition
    );
    if (!source || source.quantity < input.quantity) {
      throw new Error('Jumlah unit pada kondisi asal tidak mencukupi.');
    }

    source.quantity -= input.quantity;
    source.updated_at = nowIso();
    if (input.to_condition === 'AFKIR') {
      item.total_stock = Math.max(0, item.total_stock - input.quantity);
      return {
        item_id: input.item_id,
        from_condition: input.from_condition,
        to_condition: input.to_condition,
        quantity: input.quantity,
        new_from_quantity: source.quantity,
        new_to_quantity: item.total_stock,
      };
    }

    let target = mockConditions.find(
      (entry) =>
        entry.item_id === input.item_id && entry.condition === input.to_condition
    );
    if (!target) {
      target = {
        item_id: input.item_id,
        name: item.name,
        condition: input.to_condition,
        quantity: 0,
        updated_at: nowIso(),
      };
      mockConditions.push(target);
    }
    target.quantity += input.quantity;
    target.updated_at = nowIso();

    if (input.to_condition === 'READY') {
      item.available_stock += input.quantity;
    } else if (input.from_condition === 'READY') {
      item.available_stock = Math.max(0, item.available_stock - input.quantity);
    }
    item.updated_at = nowIso();

    return {
      item_id: input.item_id,
      from_condition: input.from_condition,
      to_condition: input.to_condition,
      quantity: input.quantity,
      new_from_quantity: source.quantity,
      new_to_quantity: target.quantity,
    };
  },

  // Reset internal memory (berguna untuk testing)
  _reset(initialItems?: ItemDTO[], initialConditions?: StockConditionItemDTO[]) {
    if (initialItems) mockItems = [...initialItems];
    if (initialConditions) mockConditions = [...initialConditions];
  },
};
