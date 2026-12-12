import test from 'node:test';
import assert from 'node:assert/strict';
import {
  toChatDraftResult,
  toConditionRecords,
  toDetailedStockItem,
  toLoginResult,
  toOrderRecord,
  toPublicDetailedStockItem,
  toPublicItemDTO,
  toStaffUser,
  toStockSummary,
} from './mappers';
import { resolveItemPresentation } from '../data/catalogPresentation';

test('toStaffUser maps contract user fields into the UI model', () => {
  const user = toStaffUser({
    id: 7,
    username: 'pegawai1',
    name: 'Pegawai Toko Jombor',
    role: 'STAFF',
  });

  assert.deepEqual(user, {
    id: '7',
    username: 'pegawai1',
    name: 'Pegawai Toko Jombor',
    role: 'staff',
  });
});

test('toLoginResult maps token and expires_in from the auth contract', () => {
  const result = toLoginResult({
    token: 'jwt-token',
    expires_in: 28800,
    user: {
      id: 7,
      username: 'pegawai1',
      name: 'Pegawai Toko Jombor',
      role: 'STAFF',
    },
  });

  assert.equal(result.token, 'jwt-token');
  assert.equal(result.expiresIn, 28800);
  assert.equal(result.user.username, 'pegawai1');
});

test('toOrderRecord reads nested collateral and status history from the contract', () => {
  const order = toOrderRecord({
    id: 'ORD-1',
    customer_id: 'CUST-1',
    customer_name: 'Budi',
    customer_phone: '081234567890',
    customer_origin: 'JOGJA',
    pickup_date: '2026-11-20',
    return_date: '2026-11-21',
    rental_days: 2,
    payment_method: 'TUNAI',
    collateral: { type: 'KTP', status: 'DITAHAN', note: 'Di brankas' },
    items: [
      {
        id: 1,
        item_id: 'TND-01',
        item_name: 'Tenda',
        size: 'ALL',
        quantity: 1,
        subtotal: 50000,
      },
    ],
    total_cost: 50000,
    status: 'DIAMBIL',
    source: 'OFFLINE_WALKIN',
    is_overdue: false,
    status_history: [
      {
        status: 'DIAMBIL',
        changed_at: '2026-11-20T09:00:00Z',
        changed_by: 'pegawai1',
        note: 'Jaminan diterima',
      },
    ],
    created_at: '2026-11-19T08:00:00Z',
    updated_at: '2026-11-20T09:00:00Z',
  });

  assert.equal(order.customerId, 'CUST-1');
  assert.equal(order.collateralType, 'KTP');
  assert.equal(order.collateralStatus, 'DITAHAN');
  assert.equal(order.guaranteeType, 'KTP');
  assert.equal(order.statusHistory?.[0]?.changedBy, 'pegawai1');
});

test('toConditionRecords only sends order_item_id per contract', () => {
  const records = toConditionRecords([
    {
      equipmentId: 'TND-01',
      orderItemId: 11,
      name: 'Tenda',
      totalQty: 2,
      goodQty: 0,
      dirtyQty: 1,
      damagedQty: 1,
    },
  ]);

  assert.deepEqual(records, [
    { order_item_id: 11, condition: 'KOTOR', quantity: 1 },
    { order_item_id: 11, condition: 'RUSAK', quantity: 1 },
  ]);
  assert.ok(!('item_id' in records[0]));
});

test('toChatDraftResult unwraps the draft and maps candidate objects', () => {
  const draft = toChatDraftResult({
    draft: {
      customer_name: 'Siti',
      pickup_date: '2026-11-29',
      items: [
        {
          raw_name: 'tenda',
          item_id: null,
          matched_name: null,
          quantity: 1,
          confidence: 0.6,
          needs_review: true,
          candidates: [
            { item_id: 'TND-01', name: 'Tenda Dome', confidence: 0.6 },
          ],
        },
      ],
    },
  });

  assert.equal(draft.customerName, 'Siti');
  assert.equal(draft.confidence, 'medium');
  assert.deepEqual(draft.items[0].candidates, [
    { itemId: 'TND-01', name: 'Tenda Dome', confidence: 0.6 },
  ]);
});

test('toDetailedStockItem maps item_id and capacity', () => {
  const item = toDetailedStockItem(
    {
      item_id: 'TND-01',
      name: 'Tenda',
      category: 'Tenda',
      capacity: '4 Orang',
      total_stock: 10,
      available_stock: 8,
      price_per_day: 50000,
      price_3day: 120000,
      is_active: true,
      created_at: '2026-11-01T08:00:00Z',
      updated_at: '2026-11-01T08:00:00Z',
    },
    [
      {
        item_id: 'TND-01',
        name: 'Tenda',
        condition: 'READY',
        quantity: 7,
        updated_at: '2026-11-01T08:00:00Z',
      },
    ]
  );

  assert.equal(item.id, 'TND-01');
  assert.equal(item.stockInUse, 1);
  assert.equal(item.specifications?.capacity, '4 Orang');
});

test('toStockSummary tolerates null conditions', () => {
  const summary = toStockSummary({
    total_assets: 10,
    total_rented: 2,
    total_ready: 8,
    conditions: null,
  });

  assert.deepEqual(summary, {
    totalAsset: 10,
    totalRented: 2,
    totalReady: 8,
    totalDirty: 0,
    totalWashing: 0,
    totalDamaged: 0,
    totalRepairing: 0,
  });
});

test('toPublicItemDTO strips internal stock fields', () => {
  const publicItem = toPublicItemDTO({
    item_id: 'TND-01',
    name: 'Tenda',
    category: 'Tenda',
    capacity: '4 Orang',
    total_stock: 10,
    available_stock: 8,
    price_per_day: 50000,
    price_3day: 120000,
    is_active: true,
    created_at: '2026-11-01T08:00:00Z',
    updated_at: '2026-11-01T08:00:00Z',
  });

  assert.deepEqual(publicItem, {
    item_id: 'TND-01',
    name: 'Tenda',
    category: 'Tenda',
    capacity: '4 Orang',
    price_per_day: 50000,
    price_3day: 120000,
    available_stock: 8,
  });
  assert.ok(!('total_stock' in publicItem));
  assert.ok(!('is_active' in publicItem));
});

test('toPublicDetailedStockItem enriches PublicItemDTO with catalogPresentation metadata', () => {
  const dto = {
    item_id: 'TND-04',
    name: 'Tenda Tendaki Borneo / Java 4',
    category: 'Tenda',
    capacity: '4 Orang',
    price_per_day: 40000,
    price_3day: 60000,
    available_stock: 9,
  };
  const presentation = resolveItemPresentation(dto);
  const detailed = toPublicDetailedStockItem(dto, presentation);

  assert.equal(detailed.id, 'TND-04');
  assert.equal(detailed.stockReady, 9);
  assert.equal(detailed.imageUrl, '/assets/products/tenda_catalog.jpg');
  assert.equal(detailed.brand, 'Tendaki');
  assert.ok((detailed.variants?.length ?? 0) > 0);
});

test('toChatDraftResult marks empty draft as low, preserves null quantity, flags, warnings, and caps 3 sorted candidates', () => {
  const emptyDraft = toChatDraftResult(
    {
      draft: {
        customer_name: null,
        customer_phone: null,
        warnings: ['Tidak ditemukan daftar barang sewa'],
        items: [],
      },
    },
    'req-empty-12345'
  );
  assert.equal(emptyDraft.confidence, 'low');
  assert.deepEqual(emptyDraft.warnings, ['Tidak ditemukan daftar barang sewa']);
  assert.equal(emptyDraft.customerPhone, undefined);
  assert.equal(emptyDraft.requestId, 'req-empty-12345');

  const partialDraft = toChatDraftResult({
    draft: {
      customer_name: 'Rani',
      customer_phone: null,
      warnings: ['Durasi sewa diasumsikan 1 hari'],
      items: [
        {
          raw_name: 'tenda',
          item_id: null,
          matched_name: null,
          quantity: null,
          confidence: 0.45,
          needs_review: false,
          flags: ['QUANTITY_MISSING'],
          candidates: [
            { item_id: 'TND-03', name: 'Tenda Kapasitas 2', confidence: 0.4 },
            { item_id: 'TND-01', name: 'Tenda Borneo 4', confidence: 0.85 },
            { item_id: 'TND-02', name: 'Tenda Arpenaz', confidence: 0.65 },
            { item_id: 'TND-04', name: 'Tenda Lain', confidence: 0.2 },
          ],
        },
      ],
    },
  });

  assert.equal(partialDraft.confidence, 'medium');
  assert.equal(partialDraft.items[0].qty, null);
  assert.deepEqual(partialDraft.items[0].flags, ['QUANTITY_MISSING']);
  assert.deepEqual(partialDraft.warnings, ['Durasi sewa diasumsikan 1 hari']);
  assert.deepEqual(partialDraft.items[0].candidates, [
    { itemId: 'TND-01', name: 'Tenda Borneo 4', confidence: 0.85 },
    { itemId: 'TND-02', name: 'Tenda Arpenaz', confidence: 0.65 },
    { itemId: 'TND-03', name: 'Tenda Kapasitas 2', confidence: 0.4 },
  ]);
});

test('toChatDraftResult maps customer_city to customerOrigin and translates AI warning codes', () => {
  const result = toChatDraftResult({
    draft: {
      customer_name: 'Rudi Hartono',
      customer_phone: '08784156268',
      customer_city: 'Solo',
      warnings: ['LLM_SKIPPED', 'ITEMS_NOT_EXTRACTED', 'Peringatan kustom'],
      items: [],
    },
  });

  assert.equal(result.customerOrigin, 'Solo');
  assert.deepEqual(result.warnings, [
    'Chat tidak terbaca otomatis, cek manual',
    'Barang belum terbaca dari chat',
    'Peringatan kustom',
  ]);
});
