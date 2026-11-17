import type {
  ItemConditionDTO,
  ItemCreateInput,
  ItemDTO,
  ItemUpdateInput,
  StockConditionItemDTO,
  StockTransitionDataDTO,
  StockTransitionInput,
} from '../api/contracts';
import type { DetailedStockItem } from '../types/inventory';

const SIMULATED_DELAY = 120;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function nowIso() {
  return new Date().toISOString();
}

export const mockItemPresentation: Record<string, Partial<DetailedStockItem>> = {
  'eq-01': {
    name: 'Tenda Borneo 4 Person',
    category: 'Tenda Domes',
    brand: 'Consina',
    variants: ['Hijau Forest - 4P', 'Oranye Ekspedisi - 4P'],
    badge: 'Populer',
    rating: 4.8,
    totalRentedCount: 340,
    specifications: {
      capacity: '4 Orang',
      weight: '3.4 kg',
      material: '190T Polyester PU 3000mm',
      waterproof: '3000 mm Flysheet',
    },
    description:
      'Tenda dome ekspedisi dengan double layer dan vestibule luas untuk menyimpan ransel atau memasak saat hujan badai.',
    imageUrl: '/assets/products/tenda_catalog.jpg',
  },
  'eq-02': {
    name: 'Carrier Deuter Aircontact 60+10L',
    category: 'Carrier & Tas',
    brand: 'Deuter',
    variants: ['60+10L - Navy', '60+10L - Hitam'],
    badge: 'Diskon',
    rating: 4.9,
    totalRentedCount: 420,
    specifications: {
      capacity: '60 + 10 Liter',
      weight: '2.1 kg',
      material: 'High-Tenacity Polytex 600D',
    },
    description:
      'Ransel carrier ergonomis dengan sistem sirkulasi udara Aircontact untuk kenyamanan punggung saat mendaki jalur terjal.',
    imageUrl: '/assets/products/carrier_catalog.jpg',
  },
  'eq-03': {
    name: 'Kompor Ultralight Windproof',
    category: 'Alat Masak & Kompor',
    brand: 'Naturehike',
    badge: 'Populer',
    rating: 4.7,
    totalRentedCount: 280,
    specifications: {
      weight: '280 gram',
      material: 'Stainless Steel & Copper Alloy',
    },
    description:
      'Kompor gas mini lipat dengan windshield lotus tahan terpaan angin gunung. Efisien dan hemat bahan bakar tabung kaleng.',
    imageUrl: '/assets/products/kompor_catalog.jpg',
  },
  'eq-04': {
    name: 'Sleeping Bag Dacron Polar Bulu',
    category: 'Sleeping Bag & Matras',
    brand: 'Eiger',
    variants: ['Size M - Hijau', 'Size L - Abu-abu'],
    badge: 'Ready',
    rating: 4.8,
    totalRentedCount: 510,
    specifications: {
      weight: '950 gram',
      material: 'Outer Ripstop, Inner Polar Fleece',
    },
    description:
      'Kantong tidur hangat dengan lapisan polar fleece halus yang menjaga suhu tubuh tetap nyaman pada suhu 5-15 derajat Celcius.',
    imageUrl: '/assets/products/sleeping_bag_catalog.jpg',
  },
  'eq-05': {
    name: 'Matras Camping Alumunium Foil & Foam',
    category: 'Sleeping Bag & Matras',
    brand: 'Naturehike',
    variants: ['180x60cm', '200x100cm'],
    badge: 'Ready',
    rating: 4.6,
    totalRentedCount: 390,
    specifications: {
      weight: '350 gram',
      material: 'IXPE Foam + Thermal Reflector Foil',
    },
    description:
      'Matras gulung isolasi termal anti dingin tanah gunung. Ringan, tahan air, dan mudah dikaitkan di bagian bawah carrier.',
    imageUrl: '/assets/products/matras_catalog.jpg',
  },
  'eq-06': {
    name: 'Lampu Tenda Camping Retro LED',
    category: 'Penerangan / Lighting',
    brand: 'Naturehike',
    variants: ['Olive Green', 'Warm Bronze'],
    badge: 'Favorit',
    rating: 4.8,
    totalRentedCount: 230,
    specifications: {
      weight: '260 gram',
      material: 'ABS Plastic & Iron Cage',
    },
    description:
      'Lentera gantung retro vintage dengan baterai rechargeable Type-C, pencahayaan warm white 360 derajat yang estetik.',
    imageUrl: '/assets/products/lampu.jpg',
  },
  'eq-07': {
    name: 'Headlamp LED Waterproof 400 Lumens',
    category: 'Penerangan / Lighting',
    brand: 'Naturehike',
    variants: ['Hitam - 400 Lumens', 'Olive - 400 Lumens'],
    badge: 'Populer',
    rating: 4.9,
    totalRentedCount: 315,
    specifications: {
      weight: '75 gram',
      material: 'ABS Polycarbonate IPX6 + Elastic Strap',
    },
    description:
      'Senter kepala tahan air IPX6 dengan 4 mode cahaya dan baterai rechargeable Type-C.',
    imageUrl: '/assets/products/headlamp_outdoor.jpg',
  },
  'eq-08': {
    name: 'Trekking Pole Carbon Ultralight (Sepasang)',
    category: 'Aksesoris Pendakian',
    brand: 'Eiger',
    variants: ['110-135cm - Hitam', '110-135cm - Olive'],
    badge: 'Favorit',
    rating: 4.8,
    totalRentedCount: 270,
    specifications: {
      weight: '420 gram / pasang',
      material: 'Carbon Alloy 7075 + Cork EVA Grip',
    },
    description:
      'Sepasang tongkat gunung lipat teleskopik quick-lock yang meringankan beban lutut saat jalur tanjakan dan turunan curam.',
    imageUrl: '/assets/products/trekking_pole.jpg',
  },
  'eq-09': {
    name: 'Kacamata Gunung UV400 Polarized',
    category: 'Aksesoris Pendakian',
    brand: 'Consina',
    variants: ['Matte Olive - Smoke', 'Matte Black - Amber'],
    badge: 'Ready',
    rating: 4.7,
    totalRentedCount: 165,
    specifications: {
      weight: '38 gram',
      material: 'TR90 Frame + Polarized UV400 Side Shield',
    },
    description:
      'Kacamata summit dengan pelindung angin samping yang melindungi mata dari silau matahari puncak, debu vulkanik, dan angin kencang.',
    imageUrl: '/assets/products/kacamata_gunung.jpg',
  },
  'eq-10': {
    name: 'Nesting Cooking Set Aluminum 3-in-1',
    category: 'Alat Masak & Kompor',
    brand: 'Consina',
    variants: ['Set 2-3 Orang', 'Set 4-5 Orang'],
    badge: 'Populer',
    rating: 4.8,
    totalRentedCount: 345,
    specifications: {
      capacity: '2 - 4 Orang',
      weight: '620 gram',
      material: 'Hard-Anodized Aluminum Alloy',
    },
    description:
      'Set alat masak nesting ringkas berisi panci utama, wajan penggorengan, dan tutup anti lengket dengan gagang lipat tahan panas.',
    imageUrl: '/assets/products/nesting_cookset.jpg',
  },
  'eq-11': {
    name: 'Jaket Gunung Waterproof Shell 3L',
    category: 'Aksesoris Pendakian',
    brand: 'Arei',
    variants: ['Size M - Olive', 'Size L - Olive', 'Size XL - Olive'],
    badge: 'Ready',
    rating: 4.9,
    totalRentedCount: 195,
    specifications: {
      weight: '520 gram',
      material: '3-Layer Taslan Ripstop Seam-Sealed',
      waterproof: '10000 mm',
    },
    description:
      'Jaket outdoor windproof dan waterproof dengan jahitan full seam-seal untuk menghadapi hujan deras dan angin dingin di ketinggian.',
    imageUrl: '/assets/products/jaket_gunung.jpg',
  },
};

const seed = [
  { id: 'eq-01', total: 10, ready: 7, dirty: 1, washing: 0, damaged: 0, repair: 0, inUse: 1, price: 45000, price3: 65000 },
  { id: 'eq-02', total: 8, ready: 4, dirty: 1, washing: 0, damaged: 1, repair: 0, inUse: 2, price: 50000, price3: 72000 },
  { id: 'eq-03', total: 15, ready: 11, dirty: 1, washing: 0, damaged: 0, repair: 0, inUse: 2, price: 15000, price3: 21000 },
  { id: 'eq-04', total: 20, ready: 14, dirty: 1, washing: 1, damaged: 0, repair: 0, inUse: 3, price: 20000, price3: 28000 },
  { id: 'eq-05', total: 25, ready: 18, dirty: 2, washing: 0, damaged: 0, repair: 0, inUse: 5, price: 10000, price3: 14000 },
  { id: 'eq-06', total: 12, ready: 9, dirty: 1, washing: 0, damaged: 0, repair: 0, inUse: 2, price: 18000, price3: 25000 },
  { id: 'eq-07', total: 16, ready: 13, dirty: 0, washing: 0, damaged: 0, repair: 0, inUse: 2, price: 15000, price3: 21000 },
  { id: 'eq-08', total: 14, ready: 11, dirty: 1, washing: 0, damaged: 0, repair: 0, inUse: 2, price: 20000, price3: 28000 },
  { id: 'eq-09', total: 12, ready: 10, dirty: 1, washing: 0, damaged: 0, repair: 0, inUse: 1, price: 12000, price3: 17000 },
  { id: 'eq-10', total: 14, ready: 10, dirty: 1, washing: 0, damaged: 0, repair: 0, inUse: 2, price: 20000, price3: 28000 },
  { id: 'eq-11', total: 10, ready: 7, dirty: 0, washing: 1, damaged: 0, repair: 0, inUse: 2, price: 35000, price3: 49000 },
];

let mockItems: ItemDTO[] = seed.map((row) => {
  const presentation = mockItemPresentation[row.id];
  return {
    item_id: row.id,
    name: presentation?.name || row.id,
    category: presentation?.category || 'Aksesoris Pendakian',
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
    const allowed: Record<string, ItemConditionDTO> = {
      KOTOR: 'DICUCI',
      DICUCI: 'READY',
      RUSAK: 'DIPERBAIKI',
      DIPERBAIKI: 'READY',
    };
    if (allowed[input.from_condition] !== input.to_condition) {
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
