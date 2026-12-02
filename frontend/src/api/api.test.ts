import test from 'node:test';
import assert from 'node:assert/strict';
import { authApi } from './auth';
import { inventoryApi } from './inventory';
import { ordersApi, selectOrderSummaryTargets } from './orders';
import { chatApi } from './chat';
import { publicApi } from './public';
import { mockOrdersApi } from '../mocks/mockOrders';
import {
  isMockAuth,
  isMockChat,
  isMockInventory,
  isMockMode,
  isMockOrders,
  isMockPublic,
} from './env';

// api.test.ts menguji perilaku modul mock fallback secara offline.
// Default produksi di env.ts sekarang false (real API), sehingga suite ini mengaktifkan mock secara eksplisit.
process.env.VITE_USE_MOCK = 'true';

test('authApi.login succeeds with valid staff credentials', async () => {
  const result = await authApi.login({
    username: 'pegawai1',
    password: 'sabana2026!',
  });
  assert.equal(result.user.role, 'staff');
  assert.equal(result.user.username, 'pegawai1');
  assert.ok(result.token.length > 0);
  assert.ok((result.expiresIn ?? 0) > 0);
});

test('authApi.login rejects invalid credentials', async () => {
  await assert.rejects(
    async () => {
      await authApi.login({
        username: 'salah',
        password: 'wrongpassword',
      });
    },
    {
      message: /Username atau kata sandi salah/,
    }
  );
});

test('inventoryApi.getEquipment returns items and filters by category', async () => {
  const all = await inventoryApi.getEquipment();
  assert.ok(all.length >= 10);

  const tendaOnly = await inventoryApi.getEquipment({ category: 'Tenda' });
  assert.ok(tendaOnly.length > 0);
  assert.ok(tendaOnly.every((item) => item.category === 'Tenda'));
});

test('inventory status tabs produce distinct demo stock sets', async () => {
  const stocks = await inventoryApi.getDetailedStocks();
  const idsFor = (predicate: (stock: (typeof stocks)[number]) => boolean) =>
    stocks.filter(predicate).map((stock) => stock.id);

  const ready = idsFor((stock) => stock.stockReady > 0);
  const inUse = idsFor((stock) => stock.stockInUse > 0);
  const maintenance = idsFor(
    (stock) =>
      stock.stockDirty +
        stock.stockWashing +
        stock.stockDamaged +
        stock.stockRepairing >
      0
  );

  assert.ok(ready.length > 0 && ready.length < stocks.length);
  assert.ok(inUse.length > 0 && inUse.length < stocks.length);
  assert.ok(maintenance.length > 0 && maintenance.length < stocks.length);
  assert.equal(
    new Set([ready.join('|'), inUse.join('|'), maintenance.join('|')]).size,
    3
  );
});

test('ordersApi.getOrders returns orders adhering strictly to 5 statuses', async () => {
  const orders = await ordersApi.getOrders();
  assert.ok(orders.length >= 5);
  const validStatuses = ['Diajukan', 'Disiapkan', 'Diambil', 'Dikembalikan', 'Batal'];
  for (const ord of orders) {
    assert.ok(validStatuses.includes(ord.status));
  }
});

test('ordersApi.createOrder creates order directly with status Diajukan', async () => {
  const newOrder = await ordersApi.createOrder({
    customerName: 'Ahmad Na\'im',
    customerPhone: '081299887766',
    customerOrigin: 'Sleman',
    pickupDate: '2026-11-20',
    returnDate: '2026-11-22',
    paymentMethod: 'Transfer',
    items: [{ equipmentId: 'eq-01', qty: 2 }],
    notes: 'Uji coba pesanan walk-in baru',
    source: 'offline-walkin',
  });

  assert.equal(newOrder.status, 'Diajukan');
  assert.equal(newOrder.customerName, 'Ahmad Na\'im');
  assert.equal(newOrder.rentalDays, 3);
  assert.ok(newOrder.totalAmount > 0);
  assert.ok(newOrder.receiptCode.length > 0);
});

test('ordersApi.updateOrderStatus enforces 5-status lifecycle and cancel rule', async () => {
  // Buat pesanan baru untuk ditransisikan
  const order = await ordersApi.createOrder({
    customerName: 'Test Lifecycle',
    customerPhone: '0812345678',
    customerOrigin: 'Jogja',
    pickupDate: '2026-11-20',
    returnDate: '2026-11-21',
    paymentMethod: 'Tunai',
    items: [{ equipmentId: 'eq-03', qty: 1 }],
  });
  assert.equal(order.status, 'Diajukan');

  // Transisi ke Disiapkan
  const prepared = await ordersApi.updateOrderStatus(order.id, {
    status: 'Disiapkan',
  });
  assert.equal(prepared.status, 'Disiapkan');

  // Gagal ubah ke Diambil tanpa jenis jaminan
  await assert.rejects(
    async () => {
      await ordersApi.updateOrderStatus(order.id, { status: 'Diambil' });
    },
    {
      message: /Jenis jaminan wajib dicatat/,
    }
  );

  // Berhasil ubah ke Diambil dengan jenis jaminan KTP
  const taken = await ordersApi.updateOrderStatus(order.id, {
    status: 'Diambil',
    guaranteeType: 'KTP',
  });
  assert.equal(taken.status, 'Diambil');
  assert.equal(taken.guaranteeType, 'KTP');

  // ATURAN KRUSIAL: Batal dari status Diambil harus DITOLAK
  await assert.rejects(
    async () => {
      await ordersApi.updateOrderStatus(order.id, { status: 'Batal' });
    },
    {
      message: /Pembatalan hanya diperbolehkan dari status "Diajukan" atau "Disiapkan"/,
    }
  );

  // Transisi ke Dikembalikan (terminal)
  const returned = await ordersApi.updateOrderStatus(order.id, {
    status: 'Dikembalikan',
  });
  assert.equal(returned.status, 'Dikembalikan');
});

test('ordersApi.getStockOverview and getDailyRecap calculate metrics', async () => {
  const overview = await ordersApi.getStockOverview();
  assert.ok(overview.totalAsset > 0);
  assert.ok(overview.totalRented >= 0);
  assert.ok(overview.totalReady > 0);
  assert.ok(overview.totalReady <= overview.totalAsset);

  const recap = await ordersApi.getDailyRecap('2026-11-16');
  assert.equal(recap.date, '2026-11-16');
  assert.ok(typeof recap.disiapkanCount === 'number');
});

test('chatApi.extractChat extracts details from sample chat', async () => {
  const sampleChat = `
    Halo Sabana Adventure, saya Rian dari Sleman (085712345678).
    Mau sewa tenda 2 buah sama carrier 1 buat tanggal 2026-11-25 sampai 2026-11-27.
    Makasih mas!
  `;
  const draft = await chatApi.extractChat(sampleChat);
  assert.equal(draft.customerOrigin, 'Sleman');
  assert.ok(draft.items.length >= 2);
  assert.equal(draft.pickupDate, '2026-11-25');
  assert.equal(draft.returnDate, '2026-11-27');
});

test('publicApi.getItems returns PublicItemDTO without internal stock fields', async () => {
  const items = await publicApi.getItems();
  assert.ok(items.length > 0);
  assert.ok(!('is_active' in items[0]));
  assert.ok(!('total_stock' in items[0]));
  assert.equal(typeof items[0].item_id, 'string');
});

test('publicApi.createOrder accepts payment_method from the catalog checkout', async () => {
  const created = await publicApi.createOrder({
    customer_name: 'Ahmad Dahlan',
    customer_phone: '081298765432',
    customer_origin: 'JOGJA',
    pickup_date: '2026-12-05',
    return_date: '2026-12-06',
    payment_method: 'QRIS',
    items: [{ item_id: 'eq-01', size: 'ALL', quantity: 1 }],
  });

  assert.equal(created.status, 'DIAJUKAN');
  assert.ok(created.id.length > 0);

  const order = await mockOrdersApi.getOrderById(created.id);
  assert.equal(order?.payment_method, 'QRIS');
  assert.equal(order?.source, 'KATALOG_ONLINE');
});

test('hybrid mock flags allow real auth while keeping items, orders, chat, and public in mock mode', () => {
  const prevGlobal = process.env.VITE_USE_MOCK;
  const prevAuth = process.env.VITE_USE_MOCK_AUTH;
  const prevItems = process.env.VITE_USE_MOCK_ITEMS;

  try {
    process.env.VITE_USE_MOCK = 'true';
    process.env.VITE_USE_MOCK_AUTH = 'false';
    delete process.env.VITE_USE_MOCK_ITEMS;

    assert.equal(isMockAuth(), false);
    assert.equal(isMockInventory(), true);
    assert.equal(isMockOrders(), true);
    assert.equal(isMockChat(), true);
    assert.equal(isMockPublic(), true);
  } finally {
    if (prevGlobal === undefined) delete process.env.VITE_USE_MOCK;
    else process.env.VITE_USE_MOCK = prevGlobal;

    if (prevAuth === undefined) delete process.env.VITE_USE_MOCK_AUTH;
    else process.env.VITE_USE_MOCK_AUTH = prevAuth;

    if (prevItems === undefined) delete process.env.VITE_USE_MOCK_ITEMS;
    else process.env.VITE_USE_MOCK_ITEMS = prevItems;
  }
});

test('chatApi.extractChat extracts customer name cleanly and supports 2x item quantities', async () => {
  const result = await chatApi.extractChat(
    'Halo admin Sabana Adventure, saya mau sewa untuk Trip Gunung Prau.\nNama: Fajar Pratama\nWA: 081298765432\nAsal: Sleman\nAmbil 2026-11-12 kembali 2026-11-14\nAlat: 1x Tenda, 2x Carrier, 2x Matras'
  );

  assert.equal(result.customerName, 'Fajar Pratama');
  assert.equal(result.customerPhone, '081298765432');
  assert.equal(result.customerOrigin, 'Sleman');

  const carrier = result.items.find((item) => item.equipmentId === 'eq-02');
  const matras = result.items.find((item) => item.equipmentId === 'eq-05');
  assert.equal(carrier?.qty, 2);
  assert.equal(matras?.qty, 2);
});

test('isMockMode defaults to false (real API) when VITE_USE_MOCK is unset', () => {
  const prevGlobal = process.env.VITE_USE_MOCK;
  try {
    delete process.env.VITE_USE_MOCK;
    assert.equal(isMockMode(), false);
  } finally {
    if (prevGlobal === undefined) delete process.env.VITE_USE_MOCK;
    else process.env.VITE_USE_MOCK = prevGlobal;
  }
});

test('selectOrderSummaryTargets keeps all active orders plus recent DIKEMBALIKAN and BATAL quotas', () => {
  const makeSummary = (
    id: string,
    status: 'DIAJUKAN' | 'DISIAPKAN' | 'DIAMBIL' | 'DIKEMBALIKAN' | 'BATAL'
  ) => ({
    id,
    customer_name: 'Pelanggan',
    customer_phone: '081234567890',
    customer_origin: 'JOGJA' as const,
    pickup_date: '2026-12-02',
    return_date: '2026-12-03',
    total_quantity: 1,
    items_count: 1,
    total_cost: 45000,
    status,
    source: 'OFFLINE_WALKIN' as const,
    is_overdue: false,
    created_at: '2026-12-02T10:00:00Z',
  });

  const summaries = [
    ...Array.from({ length: 24 }, (_, i) => makeSummary(`aj-${i}`, 'DIAJUKAN')),
    ...Array.from({ length: 5 }, (_, i) => makeSummary(`siap-${i}`, 'DISIAPKAN')),
    ...Array.from({ length: 5 }, (_, i) => makeSummary(`ambil-${i}`, 'DIAMBIL')),
    ...Array.from({ length: 20 }, (_, i) => makeSummary(`kembali-${i}`, 'DIKEMBALIKAN')),
    ...Array.from({ length: 8 }, (_, i) => makeSummary(`batal-${i}`, 'BATAL')),
  ];

  const selected = selectOrderSummaryTargets(summaries);
  const countByStatus = (target: string) =>
    selected.filter((entry) => entry.status === target).length;

  assert.equal(countByStatus('DIAJUKAN'), 24);
  assert.equal(countByStatus('DISIAPKAN'), 5);
  assert.equal(countByStatus('DIAMBIL'), 5);
  assert.equal(countByStatus('DIKEMBALIKAN'), 15);
  assert.equal(countByStatus('BATAL'), 8);
  assert.equal(selected.length, 57);
});
