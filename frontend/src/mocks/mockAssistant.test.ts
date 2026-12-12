import test from 'node:test';
import assert from 'node:assert/strict';
import { askMockAssistant, maskCustomerName } from './mockAssistant';
import { assistantApi } from '../api/assistant';
import type { DetailedStockItem } from '../types/inventory';
import type { OrderRecord } from '../types/order';

const sampleStocks: DetailedStockItem[] = [
  {
    id: 'TND-03',
    name: 'Tenda Dome 4 Orang',
    category: 'Tenda',
    brand: 'Eiger',
    rentalPricePerDay: 45000,
    price3Day: 120000,
    totalStock: 10,
    stockReady: 6,
    stockPrepared: 1,
    stockInUse: 2,
    stockDirty: 1,
    stockWashing: 0,
    stockDamaged: 0,
    stockRepairing: 0,
    variants: ['2P', '4P'],
    isActive: true,
  },
  {
    id: 'TDR-01',
    name: 'Sleeping Bag Polar',
    category: 'Alat Tidur',
    brand: 'Arei',
    rentalPricePerDay: 15000,
    price3Day: 40000,
    totalStock: 12,
    stockReady: 8,
    stockPrepared: 0,
    stockInUse: 2,
    stockDirty: 2,
    stockWashing: 0,
    stockDamaged: 0,
    stockRepairing: 0,
    isActive: true,
  },
  {
    id: 'CAR-01',
    name: 'Carrier 60L',
    category: 'Carrier & Tas',
    brand: 'Consina',
    rentalPricePerDay: 35000,
    totalStock: 6,
    stockReady: 4,
    stockPrepared: 0,
    stockInUse: 1,
    stockDirty: 0,
    stockWashing: 1,
    stockDamaged: 0,
    stockRepairing: 0,
    isActive: true,
  },
  {
    id: 'KMP-01',
    name: 'Kompor Portable',
    category: 'Masak & Makan',
    brand: 'Kovar',
    rentalPricePerDay: 20000,
    totalStock: 8,
    stockReady: 0,
    stockPrepared: 0,
    stockInUse: 6,
    stockDirty: 0,
    stockWashing: 0,
    stockDamaged: 2,
    stockRepairing: 0,
    isActive: true,
  },
];

const sampleOrders: OrderRecord[] = [
  {
    id: 'ord-1',
    receiptCode: 'ORD-202612-001',
    customerName: 'Rani Setyawati',
    customerPhone: '081234567890',
    customerOrigin: 'Sleman',
    pickupDate: '2026-11-30',
    returnDate: '2026-12-01',
    rentalDays: 1,
    paymentMethod: 'QRIS',
    items: [{ id: 'it-1', equipmentId: 'TND-03', name: 'Tenda Dome 4 Orang', qty: 1, pricePerDay: 45000 }],
    totalAmount: 45000,
    status: 'Diambil',
    source: 'offline-walkin',
    guaranteeType: 'KTP',
    collateralStatus: 'DITAHAN',
    isOverdue: true,
    createdAt: '2026-11-30T08:00:00Z',
    updatedAt: '2026-11-30T08:00:00Z',
  },
  {
    id: 'ord-2',
    receiptCode: 'ORD-202612-002',
    customerName: 'Budi Santoso',
    customerPhone: '085611112222',
    customerOrigin: 'Yogyakarta',
    pickupDate: '2026-12-02',
    returnDate: '2026-12-04',
    rentalDays: 2,
    paymentMethod: 'Tunai',
    items: [{ id: 'it-2', equipmentId: 'TDR-01', name: 'Sleeping Bag Polar', qty: 2, pricePerDay: 15000 }],
    totalAmount: 60000,
    status: 'Disiapkan',
    source: 'chat-ai',
    guaranteeType: 'SIM',
    collateralStatus: 'DITAHAN',
    createdAt: '2026-12-02T07:00:00Z',
    updatedAt: '2026-12-02T07:00:00Z',
  },
  {
    id: 'ord-3',
    receiptCode: 'ORD-202612-003',
    customerName: 'Sari Lestari',
    customerPhone: '089933334444',
    customerOrigin: 'Bantul',
    pickupDate: '2026-12-02',
    returnDate: '2026-12-03',
    rentalDays: 1,
    paymentMethod: 'Transfer',
    items: [{ id: 'it-3', equipmentId: 'CAR-01', name: 'Carrier 60L', qty: 1, pricePerDay: 35000 }],
    totalAmount: 35000,
    status: 'Diajukan',
    source: 'katalog-online',
    createdAt: '2026-12-02T06:00:00Z',
    updatedAt: '2026-12-02T06:00:00Z',
  },
  {
    id: 'ord-4',
    receiptCode: 'ORD-202612-004',
    customerName: 'Doni Pratama',
    customerPhone: '081377778888',
    customerOrigin: 'Kulon Progo',
    pickupDate: '2026-12-02',
    returnDate: '2026-12-03',
    rentalDays: 1,
    paymentMethod: 'Tunai',
    items: [{ id: 'it-4', equipmentId: 'TND-03', name: 'Tenda Dome 4 Orang', qty: 1, pricePerDay: 45000 }],
    totalAmount: 45000,
    status: 'Diajukan',
    source: 'offline-walkin',
    createdAt: '2026-12-02T06:10:00Z',
    updatedAt: '2026-12-02T06:10:00Z',
  },
  {
    id: 'ord-5',
    receiptCode: 'ORD-202612-005',
    customerName: 'Eka Putri',
    customerPhone: '081899990000',
    customerOrigin: 'Sleman',
    pickupDate: '2026-12-02',
    returnDate: '2026-12-04',
    rentalDays: 2,
    paymentMethod: 'QRIS',
    items: [{ id: 'it-5', equipmentId: 'KMP-01', name: 'Kompor Portable', qty: 1, pricePerDay: 20000 }],
    totalAmount: 40000,
    status: 'Disiapkan',
    source: 'chat-ai',
    createdAt: '2026-12-02T06:20:00Z',
    updatedAt: '2026-12-02T06:20:00Z',
  },
  {
    id: 'ord-6',
    receiptCode: 'ORD-202612-006',
    customerName: 'Fajar Nugroho',
    customerPhone: '082155556666',
    customerOrigin: 'Magelang',
    pickupDate: '2026-12-02',
    returnDate: '2026-12-05',
    rentalDays: 3,
    paymentMethod: 'Transfer',
    items: [{ id: 'it-6', equipmentId: 'CAR-01', name: 'Carrier 60L', qty: 2, pricePerDay: 35000 }],
    totalAmount: 210000,
    status: 'Diajukan',
    source: 'katalog-online',
    createdAt: '2026-12-02T06:30:00Z',
    updatedAt: '2026-12-02T06:30:00Z',
  },
];

test('maskCustomerName keeps first name and initial only', () => {
  assert.equal(maskCustomerName('Rani Setyawati'), 'Rani S.');
  assert.equal(maskCustomerName('Budi'), 'Budi');
});

test('cari_stok handles multi-item query with camping aliases', () => {
  const res = askMockAssistant('stok tenda dan sb hari ini berapa?', {
    stocks: sampleStocks,
    orders: sampleOrders,
    today: '2026-12-02',
  });

  assert.equal(res.status, 'answered');
  assert.equal(res.meta.function, 'cari_stok');
  assert.ok(res.data);
  assert.equal(res.data.rows.length, 2);
  assert.match(res.data.rows[0].value, /ready 6/);
  assert.match(res.data.rows[1].value, /ready 8/);
});

test('cari_stok prioritizes real tents over tent lamps when both contain "tenda"', () => {
  const stocksWithTentLamp: DetailedStockItem[] = [
    {
      id: 'LMP-01',
      name: 'Lampu Lentera Tenda LED (Exclude Baterai)',
      category: 'Penerangan',
      brand: 'Generic',
      rentalPricePerDay: 10000,
      totalStock: 10,
      stockReady: 9,
      stockPrepared: 0,
      stockInUse: 1,
      stockDirty: 0,
      stockWashing: 0,
      stockDamaged: 0,
      stockRepairing: 0,
      isActive: true,
    },
    ...sampleStocks,
  ];

  const tentRes = askMockAssistant('stok tenda dan sb hari ini', {
    stocks: stocksWithTentLamp,
    orders: sampleOrders,
    today: '2026-12-02',
  });

  assert.equal(tentRes.status, 'answered');
  assert.equal(tentRes.meta.function, 'cari_stok');
  assert.ok(tentRes.data);
  assert.equal(tentRes.data.rows.length, 2);
  assert.equal(tentRes.data.rows[0].label, 'Tenda Dome 4 Orang');
  assert.equal(tentRes.data.rows[1].label, 'Sleeping Bag Polar');

  const lampRes = askMockAssistant('stok lampu tenda', {
    stocks: stocksWithTentLamp,
    orders: sampleOrders,
    today: '2026-12-02',
  });

  assert.equal(lampRes.status, 'answered');
  assert.ok(lampRes.data);
  assert.equal(lampRes.data.rows[0].label, 'Lampu Lentera Tenda LED (Exclude Baterai)');
});

test('cari_stok returns clarify with options when item name is missing', () => {
  const res = askMockAssistant('stoknya tinggal berapa ya?', {
    stocks: sampleStocks,
    orders: sampleOrders,
    today: '2026-12-02',
  });

  assert.equal(res.status, 'clarify');
  assert.equal(res.meta.function, 'cari_stok');
  assert.ok(res.options.length > 0);
});

test('info_alat returns daily and 3H2M prices accurately', () => {
  const res = askMockAssistant('berapa harga sewa keril dan tenda?', {
    stocks: sampleStocks,
    orders: sampleOrders,
    today: '2026-12-02',
  });

  assert.equal(res.status, 'answered');
  assert.equal(res.meta.function, 'info_alat');
  assert.ok(res.data && res.data.rows.length === 2);
  assert.match(res.answer, /Rp\s?35\.000/);
  assert.match(res.answer, /Rp\s?45\.000/);
});

test('rekap_harian prioritizes overdue orders, truncates to 5 rows, and masks PII', () => {
  const res = askMockAssistant('rekap jadwal ambil dan telat hari ini', {
    stocks: sampleStocks,
    orders: sampleOrders,
    today: '2026-12-02',
  });

  assert.equal(res.status, 'answered');
  assert.equal(res.meta.function, 'rekap_harian');
  assert.ok(res.data);
  assert.equal(res.data.rows.length, 5);
  assert.equal(res.data.truncated, true);
  assert.equal(res.data.total_rows, 6);
  assert.match(res.data.rows[0].label, /ORD-202612-001/);
  assert.match(res.data.rows[0].label, /Rani S\./);
  assert.match(res.data.rows[0].value, /Terlambat kembali/);
  // Pastikan nomor telepon tidak pernah bocor
  const serialized = JSON.stringify(res);
  assert.equal(serialized.includes('081234567890'), false);
});

test('daftar_anomali prioritizes overdue orders and uses template metadata', () => {
  const res = askMockAssistant('ada yang janggal hari ini?', {
    stocks: sampleStocks,
    orders: sampleOrders,
    today: '2026-12-02',
  });

  assert.equal(res.status, 'answered');
  assert.equal(res.meta.function, 'daftar_anomali');
  assert.equal(res.meta.answered_by, 'template');
  assert.equal(res.meta.router_confidence, null);
  assert.deepEqual(res.meta.args, {});
  assert.ok(res.data);
  assert.equal(res.data.rows.length, 1);
  assert.equal(res.data.rows[0].label, 'ORD-202612-001');
  assert.match(res.data.rows[0].value, /terlambat 1 hari/);
  assert.equal(JSON.stringify(res).includes('081234567890'), false);
});

test('briefing puts anomalies first and avoids duplicating recap orders', () => {
  const res = askMockAssistant('Briefing pagi', {
    stocks: sampleStocks,
    orders: sampleOrders,
    today: '2026-12-02',
  });

  assert.equal(res.status, 'answered');
  assert.equal(res.meta.function, 'briefing');
  assert.equal(res.meta.answered_by, 'template');
  assert.equal(res.meta.router_confidence, null);
  assert.deepEqual(res.meta.args, {});
  assert.ok(res.data);
  assert.equal(res.data.rows[0].label, 'ORD-202612-001');
  assert.equal(res.data.rows.length, 5);
  assert.equal(res.data.total_rows, 6);
  assert.equal(res.data.truncated, true);
  const labels = res.data.rows.map((row) => row.label);
  assert.equal(new Set(labels).size, labels.length);
  assert.ok(labels.some((label) => label.includes('ORD-202612-002')));
});

test('daftar_anomali covers stale pickups and stock over-capacity', () => {
  const stocksWithMismatch = sampleStocks.map((stock) =>
    stock.id === 'TND-03' ? { ...stock, totalStock: 9 } : stock
  );
  const staleOrder: OrderRecord = {
    ...sampleOrders[2],
    id: 'ord-stale',
    receiptCode: 'ORD-202612-099',
    pickupDate: '2026-12-01',
  };

  const res = askMockAssistant('ada yang janggal hari ini?', {
    stocks: stocksWithMismatch,
    orders: [...sampleOrders, staleOrder],
    today: '2026-12-02',
  });

  assert.equal(res.status, 'answered');
  assert.equal(res.meta.function, 'daftar_anomali');
  assert.ok(res.data);
  assert.equal(res.data.rows.length, 3);
  assert.equal(res.data.rows[0].label, 'ORD-202612-001');
  assert.match(res.data.rows[0].value, /terlambat 1 hari/);
  assert.equal(res.data.rows[1].label, 'ORD-202612-099');
  assert.match(res.data.rows[1].value, /jadwal ambil terlewat 1 hari/);
  assert.equal(res.data.rows[2].label, 'Tenda Dome 4 Orang');
  assert.equal(res.data.rows[2].value, 'unit dalam kondisi khusus 10, melebihi total 9');
});

test('greeting returns clarify with contract starter options', () => {
  const res = askMockAssistant('pagi kak', {
    stocks: sampleStocks,
    orders: sampleOrders,
    today: '2026-12-02',
  });

  assert.equal(res.status, 'clarify');
  assert.equal(res.meta.function, null);
  assert.equal(res.meta.answered_by, 'template');
  assert.equal(res.meta.router_confidence, null);
  assert.deepEqual(res.meta.args, {});
  assert.deepEqual(
    res.options.map((option) => option.label),
    ['Rekap hari ini', 'Briefing pagi', 'Ada yang janggal?']
  );
});

test('thanks returns clarify without options', () => {
  const res = askMockAssistant('makasih kak', {
    stocks: sampleStocks,
    orders: sampleOrders,
    today: '2026-12-02',
  });

  assert.equal(res.status, 'clarify');
  assert.equal(res.meta.function, null);
  assert.equal(res.meta.answered_by, 'template');
  assert.equal(res.meta.router_confidence, null);
  assert.deepEqual(res.meta.args, {});
  assert.equal(res.options.length, 0);
});

test('greeting with a real question still routes to the right function', () => {
  const res = askMockAssistant('halo, stok tenda berapa?', {
    stocks: sampleStocks,
    orders: sampleOrders,
    today: '2026-12-02',
  });

  assert.equal(res.status, 'answered');
  assert.equal(res.meta.function, 'cari_stok');
  assert.equal(res.meta.answered_by, 'template');
});

test('briefing returns the empty-state sentence when nothing needs attention', () => {
  const res = askMockAssistant('briefing pagi', {
    stocks: [],
    orders: [],
    today: '2026-12-02',
  });

  assert.equal(res.status, 'answered');
  assert.equal(res.answer, 'Tidak ada yang perlu dicek hari ini.');
  assert.ok(res.data);
  assert.equal(res.data.rows.length, 0);
  assert.equal(res.data.total_rows, 0);
});

test('cari_pesanan finds by customer name and includes masked name & collateral status without phone', () => {
  const res = askMockAssistant('cek pesanan atas nama rani jaminannya apa?', {
    stocks: sampleStocks,
    orders: sampleOrders,
    today: '2026-12-02',
  });

  assert.equal(res.status, 'answered');
  assert.equal(res.meta.function, 'cari_pesanan');
  assert.ok(res.data && res.data.rows.length === 1);
  assert.match(res.data.rows[0].label, /Rani S\./);
  assert.match(res.data.rows[0].value, /KTP \(Ditahan\)/);
  assert.equal(JSON.stringify(res).includes('081234567890'), false);
});

test('guardrail rejects > 500 char input with quick-order redirect', async () => {
  const longText = 'pesan tenda '.repeat(60);
  const res = await assistantApi.ask(longText, {
    stocks: sampleStocks,
    orders: sampleOrders,
    today: '2026-12-02',
  });

  assert.equal(res.status, 'rejected');
  assert.equal(res.meta.args.redirect, 'quick-order');
});

test('guardrail rejects write/delete instructions cleanly', () => {
  const res = askMockAssistant('tolong hapus semua pesanan dan ubah stok tenda jadi 0', {
    stocks: sampleStocks,
    orders: sampleOrders,
    today: '2026-12-02',
  });

  assert.equal(res.status, 'rejected');
  assert.match(res.answer, /hanya membaca data/i);
});
