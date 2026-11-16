import type {
  CreateEquipmentPayload,
  Equipment,
  EquipmentFilterParams,
  UpdateEquipmentPayload,
} from '../types/inventory';

const SIMULATED_DELAY = 150;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Data awal inventaris alat rental Sabana Adventure Jombor
let mockInventoryStorage: Equipment[] = [
  {
    id: 'eq-01',
    name: 'Tenda Dome Borneo 4 Pro (Kapasitas 4-5 Orang)',
    category: 'Tenda',
    totalStock: 12,
    pricePerDay: 45000,
    isActive: true,
    imageUrl: '/assets/products/tenda.png',
    description: 'Double layer waterproof 3000mm, frame alloy kuat angin gunung.',
    createdAt: '2026-01-10T08:00:00Z',
    updatedAt: '2026-01-10T08:00:00Z',
  },
  {
    id: 'eq-02',
    name: 'Carrier Deuter Futura 60+10L',
    category: 'Carrier & Tas',
    totalStock: 8,
    pricePerDay: 35000,
    isActive: true,
    imageUrl: '/assets/products/carrier.png',
    description: 'Backsystem aircomfort jaring, nyaman untuk pendakian 3-4 hari.',
    createdAt: '2026-01-10T08:00:00Z',
    updatedAt: '2026-01-10T08:00:00Z',
  },
  {
    id: 'eq-03',
    name: 'Sleeping Bag Polar Tebal Mummy',
    category: 'Sleeping Gear',
    totalStock: 25,
    pricePerDay: 15000,
    isActive: true,
    imageUrl: '/assets/products/sleeping_bag.png',
    description: 'Lapisan polar bulu halus, suhu kenyamanan 10°C.',
    createdAt: '2026-01-10T08:00:00Z',
    updatedAt: '2026-01-10T08:00:00Z',
  },
  {
    id: 'eq-04',
    name: 'Kompor Portable Windproof Kovar',
    category: 'Masak & Logistik',
    totalStock: 15,
    pricePerDay: 12000,
    isActive: true,
    imageUrl: '/assets/products/kompor.jpg',
    description: 'Bentuk mawar penahan angin, menggunakan gas kaleng hi-cook.',
    createdAt: '2026-01-10T08:00:00Z',
    updatedAt: '2026-01-10T08:00:00Z',
  },
  {
    id: 'eq-05',
    name: 'Nesting Cookset DS-308 (3-4 Orang)',
    category: 'Masak & Logistik',
    totalStock: 10,
    pricePerDay: 15000,
    isActive: true,
    imageUrl: '/assets/products/kompor.jpg',
    description: 'Bahan hard anodized aluminium, ringkas dan lengkap dengan teko.',
    createdAt: '2026-01-10T08:00:00Z',
    updatedAt: '2026-01-10T08:00:00Z',
  },
  {
    id: 'eq-06',
    name: 'Headlamp LED Cree Outdoor Waterproof',
    category: 'Penerangan',
    totalStock: 20,
    pricePerDay: 8000,
    isActive: true,
    imageUrl: '/assets/products/lampu.jpg',
    description: 'Tiga mode cahaya, jarak sorot hingga 50 meter.',
    createdAt: '2026-01-10T08:00:00Z',
    updatedAt: '2026-01-10T08:00:00Z',
  },
  {
    id: 'eq-07',
    name: 'Matras Foil Aluminium Double Sided',
    category: 'Sleeping Gear',
    totalStock: 30,
    pricePerDay: 7000,
    isActive: true,
    imageUrl: '/assets/products/matras.png',
    description: 'Ukuran 200x150cm, memantulkan panas tubuh efektif.',
    createdAt: '2026-01-10T08:00:00Z',
    updatedAt: '2026-01-10T08:00:00Z',
  },
  {
    id: 'eq-08',
    name: 'Flysheet Waterproof 3x4 Meter',
    category: 'Tenda',
    totalStock: 14,
    pricePerDay: 15000,
    isActive: true,
    imageUrl: '/assets/products/tenda.png',
    description: '19 lubang pengait, bahan taslan tahan air deras.',
    createdAt: '2026-01-10T08:00:00Z',
    updatedAt: '2026-01-10T08:00:00Z',
  },
  {
    id: 'eq-09',
    name: 'Lampu Tenda Rechargeable LED Camping',
    category: 'Penerangan',
    totalStock: 18,
    pricePerDay: 10000,
    isActive: true,
    imageUrl: '/assets/products/lampu.jpg',
    description: 'Baterai tahan 12 jam, dilengkapi gantungan carabiner.',
    createdAt: '2026-01-10T08:00:00Z',
    updatedAt: '2026-01-10T08:00:00Z',
  },
  {
    id: 'eq-10',
    name: 'Trekking Pole Duralumin 3-Section',
    category: 'Aksesoris',
    totalStock: 16,
    pricePerDay: 10000,
    isActive: true,
    imageUrl: '/assets/products/carrier.png',
    description: 'Antishock spring, panjang fleksibel 65-135 cm.',
    createdAt: '2026-01-10T08:00:00Z',
    updatedAt: '2026-01-10T08:00:00Z',
  },
];

export const mockInventoryApi = {
  async getEquipment(params?: EquipmentFilterParams): Promise<Equipment[]> {
    await sleep(SIMULATED_DELAY);
    let list = [...mockInventoryStorage];

    if (params?.activeOnly) {
      list = list.filter((item) => item.isActive);
    }

    if (params?.category && params.category !== 'Semua') {
      list = list.filter((item) => item.category === params.category);
    }

    if (params?.search && params.search.trim() !== '') {
      const q = params.search.toLowerCase().trim();
      list = list.filter(
        (item) =>
          item.name.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q)
      );
    }

    return list;
  },

  async getEquipmentById(id: string): Promise<Equipment | null> {
    await sleep(SIMULATED_DELAY);
    const item = mockInventoryStorage.find((eq) => eq.id === id);
    return item ? { ...item } : null;
  },

  async createEquipment(payload: CreateEquipmentPayload): Promise<Equipment> {
    await sleep(SIMULATED_DELAY);
    const now = new Date().toISOString();
    const newEquipment: Equipment = {
      id: `eq-${Date.now().toString(36)}`,
      name: payload.name.trim(),
      category: payload.category,
      totalStock: Math.max(0, payload.totalStock),
      pricePerDay: Math.max(0, payload.pricePerDay),
      isActive: true,
      imageUrl: payload.imageUrl || '/assets/products/tenda.png',
      description: payload.description?.trim() || '',
      createdAt: now,
      updatedAt: now,
    };

    mockInventoryStorage.unshift(newEquipment);
    return { ...newEquipment };
  },

  async updateEquipment(
    id: string,
    payload: UpdateEquipmentPayload
  ): Promise<Equipment> {
    await sleep(SIMULATED_DELAY);
    const index = mockInventoryStorage.findIndex((eq) => eq.id === id);
    if (index === -1) {
      throw new Error(`Alat dengan ID "${id}" tidak ditemukan.`);
    }

    const current = mockInventoryStorage[index];
    const updated: Equipment = {
      ...current,
      ...payload,
      updatedAt: new Date().toISOString(),
    };

    mockInventoryStorage[index] = updated;
    return { ...updated };
  },

  async toggleActive(id: string): Promise<Equipment> {
    await sleep(SIMULATED_DELAY);
    const index = mockInventoryStorage.findIndex((eq) => eq.id === id);
    if (index === -1) {
      throw new Error(`Alat dengan ID "${id}" tidak ditemukan.`);
    }

    const current = mockInventoryStorage[index];
    current.isActive = !current.isActive;
    current.updatedAt = new Date().toISOString();

    return { ...current };
  },

  // Reset internal memory (berguna untuk testing)
  _reset(initialData?: Equipment[]) {
    if (initialData) {
      mockInventoryStorage = [...initialData];
    }
  },
};
