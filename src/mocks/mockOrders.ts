import type {
  CreateOrderPayload,
  DailyRecapSummary,
  OrderFilterParams,
  OrderItem,
  OrderRecord,
  OrderStatus,
  StockOverviewMetrics,
  UpdateOrderStatusPayload,
} from '../types/order';
import { mockInventoryApi } from './mockInventory';

const SIMULATED_DELAY = 150;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function calculateRentalDays(pickupDate: string, returnDate: string): number {
  try {
    const start = new Date(pickupDate).getTime();
    const end = new Date(returnDate).getTime();
    const diff = Math.round((end - start) / (1000 * 60 * 60 * 24));
    return Math.max(1, isNaN(diff) ? 1 : diff);
  } catch {
    return 1;
  }
}

// Data awal pesanan Sabana Adventure (Sesuai 5 Status Resmi)
let mockOrdersStorage: OrderRecord[] = [
  {
    id: 'ord-101',
    receiptCode: 'SB-2026-001',
    customerName: 'Dimas Wicaksono',
    customerPhone: '081234567890',
    customerOrigin: 'Sleman',
    pickupDate: '2026-11-16',
    returnDate: '2026-11-18',
    rentalDays: 2,
    paymentMethod: 'Transfer',
    items: [
      {
        id: 'item-101-1',
        equipmentId: 'eq-01',
        name: 'Tenda Dome Borneo 4 Pro (Kapasitas 4-5 Orang)',
        qty: 1,
        pricePerDay: 45000,
        subtotal: 90000,
      },
      {
        id: 'item-101-2',
        equipmentId: 'eq-07',
        name: 'Matras Foil Aluminium Double Sided',
        qty: 2,
        pricePerDay: 7000,
        subtotal: 28000,
      },
    ],
    totalAmount: 118000,
    status: 'Booking',
    source: 'whatsapp',
    notes: 'Jemput sore jam 16.00 WIB untuk trip ke Merbabu via Suwanting.',
    createdAt: '2026-11-15T10:00:00Z',
    updatedAt: '2026-11-15T10:00:00Z',
  },
  {
    id: 'ord-102',
    receiptCode: 'SB-2026-002',
    customerName: 'Rian Hidayat',
    customerPhone: '085712345678',
    customerOrigin: 'Kota Yogyakarta',
    pickupDate: '2026-11-15',
    returnDate: '2026-11-17',
    rentalDays: 2,
    paymentMethod: 'Tunai',
    guaranteeType: 'KTP',
    items: [
      {
        id: 'item-102-1',
        equipmentId: 'eq-02',
        name: 'Carrier Deuter Futura 60+10L',
        qty: 1,
        pricePerDay: 35000,
        subtotal: 70000,
      },
      {
        id: 'item-102-2',
        equipmentId: 'eq-03',
        name: 'Sleeping Bag Polar Tebal Mummy',
        qty: 1,
        pricePerDay: 15000,
        subtotal: 30000,
      },
    ],
    totalAmount: 100000,
    status: 'Diambil',
    source: 'walk-in',
    notes: 'Jaminan KTP dititipkan di brankas toko.',
    createdAt: '2026-11-15T09:30:00Z',
    updatedAt: '2026-11-15T14:15:00Z',
  },
  {
    id: 'ord-103',
    receiptCode: 'SB-2026-003',
    customerName: 'Siti Sarah Rahmawati',
    customerPhone: '081398765432',
    customerOrigin: 'Bantul',
    pickupDate: '2026-11-13',
    returnDate: '2026-11-16',
    rentalDays: 3,
    paymentMethod: 'QRIS',
    guaranteeType: 'SIM',
    items: [
      {
        id: 'item-103-1',
        equipmentId: 'eq-04',
        name: 'Kompor Portable Windproof Kovar',
        qty: 1,
        pricePerDay: 12000,
        subtotal: 36000,
      },
      {
        id: 'item-103-2',
        equipmentId: 'eq-05',
        name: 'Nesting Cookset DS-308 (3-4 Orang)',
        qty: 1,
        pricePerDay: 15000,
        subtotal: 45000,
      },
    ],
    totalAmount: 81000,
    status: 'Dikembalikan',
    source: 'walk-in',
    notes: 'Sudah dicek fisik di meja resepsionis.',
    createdAt: '2026-11-13T11:00:00Z',
    updatedAt: '2026-11-16T10:00:00Z',
  },
  {
    id: 'ord-104',
    receiptCode: 'SB-2026-004',
    customerName: 'Bagus Pratama',
    customerPhone: '082133445566',
    customerOrigin: 'Klaten',
    pickupDate: '2026-11-10',
    returnDate: '2026-11-12',
    rentalDays: 2,
    paymentMethod: 'Transfer',
    guaranteeType: 'KTM',
    items: [
      {
        id: 'item-104-1',
        equipmentId: 'eq-01',
        name: 'Tenda Dome Borneo 4 Pro (Kapasitas 4-5 Orang)',
        qty: 1,
        pricePerDay: 45000,
        subtotal: 90000,
      },
    ],
    totalAmount: 90000,
    status: 'Selesai',
    source: 'whatsapp',
    notes: 'Transaksi tuntas tanpa kendala.',
    createdAt: '2026-11-10T08:00:00Z',
    updatedAt: '2026-11-12T17:00:00Z',
  },
  {
    id: 'ord-105',
    receiptCode: 'SB-2026-005',
    customerName: 'Fajar Nugroho',
    customerPhone: '087811223344',
    customerOrigin: 'Sleman',
    pickupDate: '2026-11-14',
    returnDate: '2026-11-15',
    rentalDays: 1,
    paymentMethod: 'Tunai',
    items: [
      {
        id: 'item-105-1',
        equipmentId: 'eq-02',
        name: 'Carrier Deuter Futura 60+10L',
        qty: 1,
        pricePerDay: 35000,
        subtotal: 35000,
      },
    ],
    totalAmount: 35000,
    status: 'Batal',
    source: 'whatsapp',
    notes: 'Dibatalkan oleh pelanggan via WA karena cuaca buruk di gunung.',
    createdAt: '2026-11-13T14:00:00Z',
    updatedAt: '2026-11-14T08:00:00Z',
  },
];

export const mockOrdersApi = {
  async getOrders(params?: OrderFilterParams): Promise<OrderRecord[]> {
    await sleep(SIMULATED_DELAY);
    let list = [...mockOrdersStorage];

    if (params?.status && params.status !== 'Semua') {
      list = list.filter((ord) => ord.status === params.status);
    }

    if (params?.date) {
      list = list.filter(
        (ord) => ord.pickupDate === params.date || ord.returnDate === params.date
      );
    }

    if (params?.search && params.search.trim() !== '') {
      const q = params.search.toLowerCase().trim();
      list = list.filter(
        (ord) =>
          ord.receiptCode.toLowerCase().includes(q) ||
          ord.customerName.toLowerCase().includes(q) ||
          ord.customerPhone.includes(q) ||
          ord.customerOrigin.toLowerCase().includes(q)
      );
    }

    return list;
  },

  async getOrderById(id: string): Promise<OrderRecord | null> {
    await sleep(SIMULATED_DELAY);
    const found = mockOrdersStorage.find((ord) => ord.id === id);
    return found ? { ...found } : null;
  },

  async createOrder(payload: CreateOrderPayload): Promise<OrderRecord> {
    await sleep(SIMULATED_DELAY);

    if (!payload.customerName?.trim()) {
      throw new Error('Nama pelanggan wajib diisi.');
    }
    if (!payload.customerPhone?.trim()) {
      throw new Error('Nomor WhatsApp wajib diisi.');
    }
    if (!payload.customerOrigin?.trim()) {
      throw new Error('Asal wilayah wajib diisi.');
    }
    if (!payload.items || payload.items.length === 0) {
      throw new Error('Minimal harus memilih 1 alat sewa.');
    }

    const rentalDays = calculateRentalDays(payload.pickupDate, payload.returnDate);
    const equipmentList = await mockInventoryApi.getEquipment();

    let totalAmount = 0;
    const items: OrderItem[] = payload.items.map((itemInput, idx) => {
      const eq = equipmentList.find((e) => e.id === itemInput.equipmentId);
      const name = eq ? eq.name : 'Alat Camping';
      const pricePerDay = eq ? eq.pricePerDay : 0;
      const subtotal = itemInput.qty * pricePerDay * rentalDays;
      totalAmount += subtotal;

      return {
        id: `item-${Date.now()}-${idx}`,
        equipmentId: itemInput.equipmentId,
        name,
        qty: itemInput.qty,
        pricePerDay,
        subtotal,
      };
    });

    const now = new Date().toISOString();
    const orderNumber = (mockOrdersStorage.length + 1).toString().padStart(3, '0');
    const newOrder: OrderRecord = {
      id: `ord-${Date.now().toString(36)}`,
      receiptCode: `SB-2026-${orderNumber}`,
      customerName: payload.customerName.trim(),
      customerPhone: payload.customerPhone.trim(),
      customerOrigin: payload.customerOrigin.trim(),
      pickupDate: payload.pickupDate,
      returnDate: payload.returnDate,
      rentalDays,
      paymentMethod: payload.paymentMethod,
      items,
      totalAmount,
      // Sesuai FAKTA SCOPE: Walk-in & WA Chat langsung berstatus 'Booking'
      status: 'Booking',
      source: payload.source || 'walk-in',
      notes: payload.notes?.trim() || '',
      createdAt: now,
      updatedAt: now,
    };

    mockOrdersStorage.unshift(newOrder);
    return { ...newOrder };
  },

  async updateOrderStatus(
    id: string,
    payload: UpdateOrderStatusPayload
  ): Promise<OrderRecord> {
    await sleep(SIMULATED_DELAY);
    const index = mockOrdersStorage.findIndex((ord) => ord.id === id);
    if (index === -1) {
      throw new Error(`Pesanan dengan ID "${id}" tidak ditemukan.`);
    }

    const current = mockOrdersStorage[index];
    const { status: nextStatus, guaranteeType } = payload;

    // FAKTA SCOPE TRANSISI STATUS:
    // 1. Booking -> Diambil atau Batal
    // 2. Diambil -> Dikembalikan
    // 3. Dikembalikan -> Selesai
    // 4. Batal HANYA dari Booking!
    if (nextStatus === 'Batal' && current.status !== 'Booking') {
      throw new Error(
        `Pesanan tidak dapat dibatalkan karena sudah berstatus "${current.status}". Pembatalan hanya diperbolehkan dari status "Booking".`
      );
    }

    if (current.status === 'Booking') {
      if (nextStatus !== 'Diambil' && nextStatus !== 'Batal') {
        throw new Error(
          `Dari status "Booking", pesanan hanya dapat diubah ke "Diambil" atau "Batal".`
        );
      }
      if (nextStatus === 'Diambil' && !guaranteeType) {
        throw new Error('Jenis jaminan wajib dicatat saat status pesanan Diambil.');
      }
    } else if (current.status === 'Diambil') {
      if (nextStatus !== 'Dikembalikan') {
        throw new Error(
          `Dari status "Diambil", pesanan hanya dapat diubah ke "Dikembalikan".`
        );
      }
    } else if (current.status === 'Dikembalikan') {
      if (nextStatus !== 'Selesai') {
        throw new Error(
          `Dari status "Dikembalikan", pesanan hanya dapat diubah ke "Selesai".`
        );
      }
    } else if (current.status === 'Selesai' || current.status === 'Batal') {
      throw new Error(
        `Pesanan telah berstatus akhir ("${current.status}") dan tidak dapat diubah lagi.`
      );
    }

    const updated: OrderRecord = {
      ...current,
      status: nextStatus,
      guaranteeType: guaranteeType || current.guaranteeType,
      updatedAt: new Date().toISOString(),
    };

    mockOrdersStorage[index] = updated;
    return { ...updated };
  },

  async getDailyRecap(targetDate: string): Promise<DailyRecapSummary> {
    await sleep(SIMULATED_DELAY);
    // Sesuai Scope: 'Disiapkan' adalah kelompok pesanan Booking yang jadwal ambilnya hari ini
    const disiapkanCount = mockOrdersStorage.filter(
      (ord) => ord.status === 'Booking' && ord.pickupDate === targetDate
    ).length;

    const diambilCount = mockOrdersStorage.filter(
      (ord) => ord.status === 'Diambil' && ord.pickupDate === targetDate
    ).length;

    const dikembalikanCount = mockOrdersStorage.filter(
      (ord) => ord.status === 'Dikembalikan' && ord.returnDate === targetDate
    ).length;

    const selesaiCount = mockOrdersStorage.filter(
      (ord) => ord.status === 'Selesai' && ord.returnDate === targetDate
    ).length;

    return {
      date: targetDate,
      disiapkanCount,
      diambilCount,
      dikembalikanCount,
      selesaiCount,
    };
  },

  async getStockOverview(): Promise<StockOverviewMetrics> {
    await sleep(SIMULATED_DELAY);
    const equipmentList = await mockInventoryApi.getEquipment();
    const totalAsset = equipmentList.reduce((acc, eq) => acc + eq.totalStock, 0);

    // Total Sedang Disewa = Jumlah item pada pesanan yang sedang 'Diambil'
    const rentedOrders = mockOrdersStorage.filter((ord) => ord.status === 'Diambil');
    let totalRented = 0;
    rentedOrders.forEach((ord) => {
      ord.items.forEach((item) => {
        totalRented += item.qty;
      });
    });

    const totalReady = Math.max(0, totalAsset - totalRented);

    return {
      totalAsset,
      totalRented,
      totalReady,
    };
  },

  // Reset internal memory (berguna untuk testing)
  _reset(initialData?: OrderRecord[]) {
    if (initialData) {
      mockOrdersStorage = [...initialData];
    }
  },
};
