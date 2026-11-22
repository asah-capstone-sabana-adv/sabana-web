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
