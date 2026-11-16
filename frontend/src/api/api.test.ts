import test from 'node:test';
import assert from 'node:assert/strict';
import { authApi } from './auth';
import { inventoryApi } from './inventory';
import { ordersApi } from './orders';
import { chatApi } from './chat';
import { mockOrdersApi } from '../mocks/mockOrders';

test('authApi.login succeeds with valid staff credentials', async () => {
  const result = await authApi.login({
    email: 'admin@sabanaoutdoor.id',
    password: 'sabana2026!',
  });
  assert.equal(result.user.role, 'staff');
  assert.ok(result.token.length > 0);
});

test('authApi.login rejects invalid credentials', async () => {
  await assert.rejects(
    async () => {
      await authApi.login({
        email: 'salah@sabanaoutdoor.id',
        password: 'wrongpassword',
      });
    },
    {
      message: /Email atau kata sandi salah/,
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

test('ordersApi.getOrders returns orders adhering strictly to 5 statuses', async () => {
  const orders = await ordersApi.getOrders();
  assert.ok(orders.length >= 5);
  const validStatuses = ['Booking', 'Diambil', 'Dikembalikan', 'Selesai', 'Batal'];
  for (const ord of orders) {
    assert.ok(validStatuses.includes(ord.status));
  }
});

test('ordersApi.createOrder creates order directly with status Booking', async () => {
  const newOrder = await ordersApi.createOrder({
    customerName: 'Ahmad Na\'im',
    customerPhone: '081299887766',
    customerOrigin: 'Sleman',
    pickupDate: '2026-11-20',
    returnDate: '2026-11-22',
    paymentMethod: 'Transfer',
    items: [{ equipmentId: 'eq-01', qty: 2 }],
    notes: 'Uji coba pesanan walk-in baru',
    source: 'walk-in',
  });

  assert.equal(newOrder.status, 'Booking');
  assert.equal(newOrder.customerName, 'Ahmad Na\'im');
  assert.equal(newOrder.rentalDays, 2);
  assert.ok(newOrder.totalAmount > 0);
  assert.ok(newOrder.receiptCode.startsWith('SB-2026-'));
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
  assert.equal(order.status, 'Booking');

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
      message: /Pembatalan hanya diperbolehkan dari status "Booking"/,
    }
  );

  // Transisi ke Dikembalikan
  const returned = await ordersApi.updateOrderStatus(order.id, {
    status: 'Dikembalikan',
  });
  assert.equal(returned.status, 'Dikembalikan');

  // Transisi ke Selesai
  const finished = await ordersApi.updateOrderStatus(order.id, {
    status: 'Selesai',
  });
  assert.equal(finished.status, 'Selesai');
});

test('ordersApi.getStockOverview and getDailyRecap calculate metrics', async () => {
  const overview = await ordersApi.getStockOverview();
  assert.ok(overview.totalAsset > 0);
  assert.ok(overview.totalRented >= 0);
  assert.equal(overview.totalReady, overview.totalAsset - overview.totalRented);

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
