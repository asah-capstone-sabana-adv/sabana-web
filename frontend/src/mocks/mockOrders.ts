import type {
  DailyRecapDataDTO,
  ItemConditionDTO,
  OrderConditionRecordsInput,
  OrderCreateInput,
  OrderDTO,
  OrderItemDTO,
  OrderStatusDTO,
  OrderStatusUpdateInput,
  OrderSummaryDTO,
  StockSummaryDataDTO,
} from '../api/contracts';
import { mockInventoryApi, mockItemPresentation } from './mockInventory';

const SIMULATED_DELAY = 150;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function nowIso() {
  return new Date().toISOString();
}

export function calculateRentalDays(pickupDate: string, returnDate: string): number {
  try {
    const start = new Date(`${pickupDate}T00:00:00+07:00`).getTime();
    const end = new Date(`${returnDate}T00:00:00+07:00`).getTime();
    const diff = Math.round((end - start) / (1000 * 60 * 60 * 24));
    return Math.max(1, isNaN(diff) ? 1 : diff + 1);
  } catch {
    return 1;
  }
}

export function calculateLineSubtotal(
  pricePerDay: number,
  price3Day: number | null | undefined,
  days: number,
  quantity = 1
): number {
  const daily = Math.max(0, pricePerDay);
  const threeDay = price3Day ?? Math.round(daily * 1.5);
  if (days <= 2) return daily * days * quantity;
  if (days === 3) return threeDay * quantity;
  return Math.round((daily * days) / 2) * quantity;
}

function itemName(itemId: string): string {
  return mockItemPresentation[itemId]?.name || itemId;
}

function orderItem(
  id: number,
  itemId: string,
  quantity: number,
  size = 'ALL',
  subtotal = 0
): OrderItemDTO {
  return {
    id,
    item_id: itemId,
    item_name: itemName(itemId),
    size,
    quantity,
    subtotal,
  };
}

function toSummary(order: OrderDTO): OrderSummaryDTO {
  return {
    id: order.id,
    customer_name: order.customer_name,
    customer_phone: order.customer_phone,
    customer_origin: order.customer_origin,
    pickup_date: order.pickup_date,
    return_date: order.return_date,
    status: order.status,
    source: order.source,
    total_quantity: order.items.reduce((sum, item) => sum + item.quantity, 0),
    items_count: order.items.length,
    total_cost: order.total_cost,
    is_overdue: order.is_overdue,
    created_at: order.created_at,
  };
}

let mockOrdersStorage: OrderDTO[] = [
  {
    id: 'ord-101',
    customer_id: 'CUST-101',
    customer_name: 'Dimas Wicaksono',
    customer_phone: '081234567890',
    customer_origin: 'JOGJA',
    pickup_date: '2026-11-16',
    return_date: '2026-11-18',
    rental_days: 3,
    payment_method: 'TRANSFER',
    items: [
      orderItem(101, 'eq-01', 1, 'Hijau Forest - 4P', 67500),
      orderItem(102, 'eq-05', 2, '200x100cm', 28000),
    ],
    total_cost: 95500,
    status: 'DIAJUKAN',
    source: 'CHAT_AI',
    notes: 'Jemput sore jam 16.00 WIB untuk trip ke Merbabu via Suwanting.',
    is_overdue: false,
    status_history: [
      {
        status: 'DIAJUKAN',
        changed_at: '2026-11-15T10:00:00Z',
        changed_by: 'sistem',
      },
    ],
    created_at: '2026-11-15T10:00:00Z',
    updated_at: '2026-11-15T10:00:00Z',
  },
  {
    id: 'ord-102',
    customer_id: 'CUST-102',
    customer_name: 'Rian Hidayat',
    customer_phone: '085712345678',
    customer_origin: 'JOGJA',
    pickup_date: '2026-11-15',
    return_date: '2026-11-17',
    rental_days: 3,
    payment_method: 'TUNAI',
    collateral: {
      type: 'KTP',
      status: 'DITAHAN',
      note: 'KTP asli ditahan di brankas toko.',
    },
    items: [
      orderItem(201, 'eq-02', 1, '60+10L - Navy', 75000),
      orderItem(202, 'eq-04', 1, 'Size L - Abu-abu', 30000),
    ],
    total_cost: 105000,
    status: 'DIAMBIL',
    source: 'OFFLINE_WALKIN',
    notes: 'Jaminan KTP dititipkan di brankas toko.',
    is_overdue: false,
    status_history: [
      {
        status: 'DIAJUKAN',
        changed_at: '2026-11-15T09:30:00Z',
        changed_by: 'sistem',
      },
      {
        status: 'DIAMBIL',
        changed_at: '2026-11-15T14:15:00Z',
        changed_by: 'pegawai1',
        note: 'Alat diserahkan dan jaminan KTP diterima.',
      },
    ],
    created_at: '2026-11-15T09:30:00Z',
    updated_at: '2026-11-15T14:15:00Z',
  },
  {
    id: 'ord-103',
    customer_id: 'CUST-103',
    customer_name: 'Siti Sarah Rahmawati',
    customer_phone: '081398765432',
    customer_origin: 'JOGJA',
    pickup_date: '2026-11-13',
    return_date: '2026-11-15',
    rental_days: 3,
    payment_method: 'QRIS',
    collateral: {
      type: 'SIM',
      status: 'DIKEMBALIKAN',
      note: 'SIM dikembalikan setelah pemeriksaan alat.',
    },
    items: [
      orderItem(301, 'eq-03', 1, 'ALL', 22500),
      orderItem(302, 'eq-10', 1, 'Set 2-3 Orang', 30000),
    ],
    total_cost: 52500,
    status: 'DIKEMBALIKAN',
    source: 'OFFLINE_WALKIN',
    notes: 'Sudah dicek fisik di meja resepsionis.',
    is_overdue: false,
    status_history: [
      {
        status: 'DIAJUKAN',
        changed_at: '2026-11-13T11:00:00Z',
        changed_by: 'sistem',
      },
      {
        status: 'DIAMBIL',
        changed_at: '2026-11-13T13:00:00Z',
        changed_by: 'pegawai1',
      },
      {
        status: 'DIKEMBALIKAN',
        changed_at: '2026-11-15T10:00:00Z',
        changed_by: 'pegawai1',
      },
    ],
    created_at: '2026-11-13T11:00:00Z',
    updated_at: '2026-11-15T10:00:00Z',
  },
  {
    id: 'ord-104',
    customer_id: 'CUST-104',
    customer_name: 'Bagus Pratama',
    customer_phone: '082133445566',
    customer_origin: 'LUAR_JOGJA',
    pickup_date: '2026-11-16',
    return_date: '2026-11-17',
    rental_days: 2,
    payment_method: 'TRANSFER',
    items: [orderItem(401, 'eq-01', 1, 'Hijau Forest - 4P', 90000)],
    total_cost: 90000,
    status: 'DISIAPKAN',
    source: 'CHAT_AI',
    notes: 'Alat sudah dicek dan siap di rak pengambilan.',
    is_overdue: false,
    status_history: [
      {
        status: 'DIAJUKAN',
        changed_at: '2026-11-15T08:00:00Z',
        changed_by: 'sistem',
      },
      {
        status: 'DISIAPKAN',
        changed_at: '2026-11-15T17:00:00Z',
        changed_by: 'pegawai1',
        note: 'Barang sudah disiapkan staf.',
      },
    ],
    created_at: '2026-11-15T08:00:00Z',
    updated_at: '2026-11-15T17:00:00Z',
  },
  {
    id: 'ord-105',
    customer_id: 'CUST-105',
    customer_name: 'Fajar Nugroho',
    customer_phone: '087811223344',
    customer_origin: 'JOGJA',
    pickup_date: '2026-11-14',
    return_date: '2026-11-15',
    rental_days: 2,
    payment_method: 'TUNAI',
    items: [orderItem(501, 'eq-02', 1, '60+10L - Hitam', 100000)],
    total_cost: 100000,
    status: 'BATAL',
    source: 'CHAT_AI',
    notes: 'Dibatalkan oleh pelanggan via WA karena cuaca buruk di gunung.',
    is_overdue: false,
    status_history: [
      {
        status: 'DIAJUKAN',
        changed_at: '2026-11-13T14:00:00Z',
        changed_by: 'sistem',
      },
      {
        status: 'BATAL',
        changed_at: '2026-11-14T08:00:00Z',
        changed_by: 'pegawai1',
        note: 'Dibatalkan pelanggan.',
      },
    ],
    created_at: '2026-11-13T14:00:00Z',
    updated_at: '2026-11-14T08:00:00Z',
  },
];

function findOrder(id: string): OrderDTO {
  const order = mockOrdersStorage.find((entry) => entry.id === id);
  if (!order) throw new Error(`Pesanan dengan ID "${id}" tidak ditemukan.`);
  return order;
}

function canTransition(current: OrderStatusDTO, next: OrderStatusDTO): boolean {
  if (current === next) return true;
  if (current === 'DIAJUKAN') {
    return next === 'DISIAPKAN' || next === 'DIAMBIL' || next === 'BATAL';
  }
  if (current === 'DISIAPKAN') {
    return next === 'DIAMBIL' || next === 'BATAL';
  }
  if (current === 'DIAMBIL') return next === 'DIKEMBALIKAN';
  return false;
}

function pushStatusHistory(
  order: OrderDTO,
  status: OrderStatusDTO,
  note?: string | null
) {
  const changedAt = nowIso();
  order.status = status;
  order.updated_at = changedAt;
  order.status_history.push({
    status,
    changed_at: changedAt,
    changed_by: 'pegawai1',
    note,
  });
}

export const mockOrdersApi = {
  async getOrders(params?: {
    status?: OrderStatusDTO;
    q?: string;
    source?: OrderDTO['source'];
    start_date?: string;
    end_date?: string;
    is_overdue?: boolean;
    limit?: number;
  }): Promise<OrderSummaryDTO[]> {
    await sleep(SIMULATED_DELAY);
    let list = [...mockOrdersStorage];

    if (params?.status) {
      list = list.filter((order) => order.status === params.status);
    }
    if (params?.source) {
      list = list.filter((order) => order.source === params.source);
    }
    if (params?.start_date) {
      list = list.filter((order) => order.pickup_date >= params.start_date!);
    }
    if (params?.end_date) {
      list = list.filter((order) => order.return_date <= params.end_date!);
    }
    if (typeof params?.is_overdue === 'boolean') {
      list = list.filter((order) => order.is_overdue === params.is_overdue);
    }
    if (params?.q?.trim()) {
      const query = params.q.toLowerCase().trim();
      list = list.filter(
        (order) =>
          order.id.toLowerCase().includes(query) ||
          order.customer_name.toLowerCase().includes(query) ||
          order.customer_phone.includes(query)
      );
    }
    if (params?.limit) {
      list = list.slice(0, params.limit);
    }
    return list.map(toSummary);
  },

  async getOrderById(id: string): Promise<OrderDTO | null> {
    await sleep(SIMULATED_DELAY);
    const order = mockOrdersStorage.find((entry) => entry.id === id);
    return order ? structuredClone(order) : null;
  },

  async createOrder(payload: OrderCreateInput): Promise<OrderDTO> {
    await sleep(SIMULATED_DELAY);
    if (!payload.customer_name?.trim()) throw new Error('Nama pelanggan wajib diisi.');
    if (!payload.customer_phone?.trim()) throw new Error('Nomor WhatsApp wajib diisi.');
    if (!payload.items?.length) throw new Error('Minimal harus memilih 1 alat sewa.');

    const rentalDays = calculateRentalDays(payload.pickup_date, payload.return_date);
    const items: OrderItemDTO[] = [];

    for (const [index, input] of payload.items.entries()) {
      const item = await mockInventoryApi.getItemById(input.item_id);
      if (!item) throw new Error(`Alat ${input.item_id} tidak ditemukan.`);
      if (input.quantity < 1) throw new Error('Jumlah item minimal 1.');
      const subtotal = calculateLineSubtotal(
        item.price_per_day,
        item.price_3day,
        rentalDays,
        input.quantity
      );
      items.push({
        id: Date.now() + index,
        item_id: item.item_id,
        item_name: item.name,
        size: input.size || 'ALL',
        quantity: input.quantity,
        subtotal,
        note: input.note,
      });
    }

    const duplicate = new Set<string>();
    for (const item of items) {
      const key = `${item.item_id}::${item.size}`;
      if (duplicate.has(key)) {
        throw new Error('DUPLICATE_LINE: kombinasi item dan ukuran tidak boleh duplikat.');
      }
      duplicate.add(key);
    }

    const totalCost = items.reduce((sum, item) => sum + item.subtotal, 0);
    const now = nowIso();
    const order: OrderDTO = {
      id: `ord-${Date.now().toString(36)}`,
      customer_id: `CUST-${Date.now().toString(36)}`,
      customer_name: payload.customer_name.trim(),
      customer_phone: payload.customer_phone.trim(),
      customer_origin: payload.customer_origin,
      pickup_date: payload.pickup_date,
      return_date: payload.return_date,
      rental_days: rentalDays,
      payment_method: payload.payment_method,
      items,
      total_cost: totalCost,
      status: 'DIAJUKAN',
      source: payload.source || 'OFFLINE_WALKIN',
      notes: payload.notes?.trim() || undefined,
      is_overdue: false,
      status_history: [
        {
          status: 'DIAJUKAN',
          changed_at: now,
          changed_by: 'sistem',
          note:
            payload.source === 'KATALOG_ONLINE'
              ? 'Pesanan dibuat dari katalog publik.'
              : undefined,
        },
      ],
      created_at: now,
      updated_at: now,
    };

    mockOrdersStorage.unshift(order);
    return structuredClone(order);
  },

  async updateOrderStatus(
    id: string,
    payload: OrderStatusUpdateInput
  ): Promise<OrderDTO> {
    await sleep(SIMULATED_DELAY);
    const order = findOrder(id);
    if (
      payload.status === 'BATAL' &&
      order.status !== 'DIAJUKAN' &&
      order.status !== 'DISIAPKAN'
    ) {
      throw new Error(
        `Pesanan tidak dapat dibatalkan karena sudah berstatus "${order.status}". Pembatalan hanya diperbolehkan dari status "Diajukan" atau "Disiapkan".`
      );
    }

    if (!canTransition(order.status, payload.status)) {
      throw new Error(
        `Transisi status ${order.status} ke ${payload.status} tidak valid.`
      );
    }

    if (
      (order.status === 'DIAJUKAN' || order.status === 'DISIAPKAN') &&
      payload.status === 'BATAL'
    ) {
      pushStatusHistory(order, 'BATAL', payload.note);
      return structuredClone(order);
    }

    if (order.status === 'DIAJUKAN' && payload.status === 'DISIAPKAN') {
      pushStatusHistory(order, 'DISIAPKAN', payload.note);
      return structuredClone(order);
    }

    if (
      (order.status === 'DIAJUKAN' || order.status === 'DISIAPKAN') &&
      payload.status === 'DIAMBIL'
    ) {
      if (!payload.collateral?.type) {
        throw new Error('Jenis jaminan wajib dicatat saat status pesanan Diambil.');
      }
      for (const item of order.items) {
        await mockInventoryApi.takeForRental(item.item_id, item.quantity);
      }
      order.collateral = {
        type: payload.collateral.type,
        status: 'DITAHAN',
        note: payload.collateral.note,
      };
      pushStatusHistory(order, 'DIAMBIL', payload.note);
      return structuredClone(order);
    }

    if (order.status === 'DIAMBIL' && payload.status === 'DIKEMBALIKAN') {
      for (const item of order.items) {
        await mockInventoryApi.returnForRental(item.item_id, item.quantity, 0, 0);
      }
      if (order.collateral) {
        order.collateral.status = 'DIKEMBALIKAN';
      }
      pushStatusHistory(order, 'DIKEMBALIKAN', payload.note);
      return structuredClone(order);
    }

    throw new Error(`Transisi status ${order.status} ke ${payload.status} tidak valid.`);
  },

  async addConditionRecords(
    id: string,
    payload: OrderConditionRecordsInput
  ): Promise<OrderDTO> {
    await sleep(SIMULATED_DELAY);
    const order = findOrder(id);
    if (order.status !== 'DIKEMBALIKAN') {
      throw new Error('ORDER_NOT_RETURNED: pesanan belum berstatus Dikembalikan.');
    }

    for (const record of payload.records) {
      const line = order.items.find((item) => item.id === record.order_item_id);
      if (!line) throw new Error('Baris pesanan tidak ditemukan.');
      if (record.quantity > line.quantity) {
        throw new Error('QUANTITY_EXCEEDS_ORDER: jumlah kondisi melebihi jumlah sewa.');
      }
      if (record.condition !== 'KOTOR' && record.condition !== 'RUSAK') {
        throw new Error('Kondisi pengembalian hanya boleh KOTOR atau RUSAK.');
      }
      await mockInventoryApi.transitionStockCondition({
        item_id: line.item_id,
        from_condition: 'READY',
        to_condition: record.condition,
        quantity: record.quantity,
        note: record.note,
      });
    }

    order.updated_at = nowIso();
    return structuredClone(order);
  },

  async getDailyRecap(targetDate: string): Promise<DailyRecapDataDTO> {
    await sleep(SIMULATED_DELAY);
    const disiapkan = mockOrdersStorage.filter(
      (order) =>
        (order.status === 'DIAJUKAN' || order.status === 'DISIAPKAN') &&
        order.pickup_date <= targetDate
    );
    const diambil = mockOrdersStorage.filter(
      (order) =>
        (order.status === 'DIAMBIL' || order.status === 'DIKEMBALIKAN') &&
        order.pickup_date === targetDate
    );
    const dikembalikan = mockOrdersStorage.filter(
      (order) =>
        (order.status === 'DIAMBIL' || order.status === 'DIKEMBALIKAN') &&
        order.return_date === targetDate
    );
    const terlambat = mockOrdersStorage.filter(
      (order) => order.status === 'DIAMBIL' && order.return_date < targetDate
    );

    return {
      date: targetDate,
      summary: {
        total_disiapkan: disiapkan.length,
        total_diambil: diambil.length,
        total_dikembalikan: dikembalikan.length,
        total_terlambat: terlambat.length,
      },
      groups: {
        disiapkan: disiapkan.map(toSummary),
        diambil: diambil.map(toSummary),
        dikembalikan: dikembalikan.map(toSummary),
        terlambat: terlambat.map(toSummary),
      },
    };
  },

  async getStockOverview(): Promise<StockSummaryDataDTO> {
    await sleep(SIMULATED_DELAY);
    const items = await mockInventoryApi.getItems();
    const conditions = await mockInventoryApi.getStockConditions();
    const totalAssets = items.reduce((sum, item) => sum + item.total_stock, 0);
    const totalRented = mockOrdersStorage
      .filter((order) => order.status === 'DIAMBIL')
      .reduce(
        (sum, order) =>
          sum + order.items.reduce((orderSum, item) => orderSum + item.quantity, 0),
        0
      );
    const quantityFor = (condition: ItemConditionDTO) =>
      conditions
        .filter((entry) => entry.condition === condition)
        .reduce((sum, entry) => sum + entry.quantity, 0);

    return {
      total_assets: totalAssets,
      total_rented: totalRented,
      total_ready: quantityFor('READY'),
      conditions: {
        ready: quantityFor('READY'),
        dirty: quantityFor('KOTOR'),
        in_washing: quantityFor('DICUCI'),
        damaged: quantityFor('RUSAK'),
        in_repair: quantityFor('DIPERBAIKI'),
      },
    };
  },

  // Reset internal memory (berguna untuk testing)
  _reset(initialData?: OrderDTO[]) {
    if (initialData) mockOrdersStorage = structuredClone(initialData);
  },
};
