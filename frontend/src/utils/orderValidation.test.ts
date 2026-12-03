import test from 'node:test';
import assert from 'node:assert/strict';
import type { DetailedStockItem } from '../types/inventory';
import type { BookingDraft } from './dashboardLogic';
import {
  resolveChatItemStock,
  toCreateOrderPayload,
  validateOrderDraft,
} from './orderValidation';

function createStock(overrides: Partial<DetailedStockItem> = {}): DetailedStockItem {
  return {
    id: 'eq-01',
    name: 'Tenda Borneo 4 Person',
    category: 'Tenda Domes',
    brand: 'Naturehike',
    rentalPricePerDay: 45000,
    totalStock: 5,
    stockReady: 3,
    stockPrepared: 0,
    stockInUse: 0,
    stockDirty: 0,
    stockWashing: 0,
    stockDamaged: 0,
    stockRepairing: 0,
    ...overrides,
  };
}

function createDraft(overrides: Partial<BookingDraft> = {}): BookingDraft {
  return {
    customerName: 'Fajar Pratama',
    customerPhone: '0812-9876-5432',
    customerOrigin: 'Sleman',
    pickupDate: '2026-11-17',
    returnDate: '2026-11-18',
    paymentMethod: 'Tunai',
    items: [
      {
        id: 'line-1',
        equipmentId: 'eq-01',
        name: 'Tenda Borneo 4 Person',
        qty: 2,
        pricePerDay: 45000,
        availableStock: 3,
      },
    ],
    ...overrides,
  };
}

test('validateOrderDraft accepts a complete draft and normalizes whitespace', () => {
  const result = validateOrderDraft(
    createDraft({
      customerName: '  Fajar Pratama  ',
      customerPhone: ' 0812-9876-5432 ',
      customerOrigin: ' Sleman ',
    }),
    [createStock()]
  );

  assert.equal(result.valid, true);
  assert.equal(result.errors.length, 0);
  assert.equal(result.data?.customerName, 'Fajar Pratama');
  assert.equal(result.data?.customerPhone, '0812-9876-5432');
  assert.equal(result.data?.customerOrigin, 'Sleman');
});

test('validateOrderDraft rejects missing identity, origin, payment, and dates', () => {
  const result = validateOrderDraft(
    createDraft({
      customerName: '',
      customerPhone: '',
      customerOrigin: '',
      pickupDate: '2026-11-20',
      returnDate: '2026-11-19',
      paymentMethod: undefined,
    }),
    [createStock()]
  );

  assert.equal(result.valid, false);
  assert.ok(result.fieldErrors.customerName);
  assert.ok(result.fieldErrors.customerPhone);
  assert.ok(result.fieldErrors.customerOrigin);
  assert.ok(result.fieldErrors.paymentMethod);
  assert.ok(result.fieldErrors.returnDate);
});

test('validateOrderDraft rejects invalid phone numbers and invalid dates', () => {
  const result = validateOrderDraft(
    createDraft({
      customerPhone: '021-123456',
      pickupDate: '2026-02-31',
      returnDate: 'not-a-date',
    }),
    [createStock()]
  );

  assert.equal(result.valid, false);
  assert.ok(result.fieldErrors.customerPhone);
  assert.ok(result.fieldErrors.pickupDate);
  assert.ok(result.fieldErrors.returnDate);
});

test('validateOrderDraft rejects unresolved items and missing stock', () => {
  const result = validateOrderDraft(
    createDraft({
      items: [
        {
          id: 'line-1',
          name: 'Tenda Tidak Dikenal',
          qty: 1,
          pricePerDay: 0,
          availableStock: 0,
        },
        {
          id: 'line-2',
          equipmentId: 'eq-missing',
          name: 'Carrier Hilang',
          qty: 1,
          pricePerDay: 0,
          availableStock: 0,
        },
      ],
    }),
    [createStock()]
  );

  assert.equal(result.valid, false);
  assert.ok(result.errors.some((message) => message.includes('belum cocok')));
  assert.ok(result.errors.some((message) => message.includes('tidak ditemukan')));
});

test('validateOrderDraft blocks aggregate quantities above ready stock', () => {
  const result = validateOrderDraft(
    createDraft({
      items: [
        {
          id: 'line-1',
          equipmentId: 'eq-01',
          variant: 'Hijau',
          name: 'Tenda Borneo 4 Person',
          qty: 2,
          pricePerDay: 45000,
          availableStock: 3,
        },
        {
          id: 'line-2',
          equipmentId: 'eq-01',
          variant: 'Navy',
          name: 'Tenda Borneo 4 Person',
          qty: 2,
          pricePerDay: 45000,
          availableStock: 3,
        },
      ],
    }),
    [createStock({ stockReady: 3 })]
  );

  assert.equal(result.valid, false);
  assert.equal(result.data, undefined);
  assert.ok(result.fieldErrors.items?.includes('hanya 3 unit'));
});

test('validateOrderDraft merges duplicate item and variant lines', () => {
  const result = validateOrderDraft(
    createDraft({
      items: [
        {
          id: 'line-1',
          equipmentId: 'eq-01',
          variant: 'Hijau',
          name: 'Tenda Lama',
          qty: 1,
          pricePerDay: 1,
          availableStock: 0,
        },
        {
          id: 'line-2',
          equipmentId: 'eq-01',
          variant: 'Hijau',
          name: 'Tenda Lama',
          qty: 2,
          pricePerDay: 1,
          availableStock: 0,
        },
      ],
    }),
    [createStock({ stockReady: 3 })]
  );

  assert.equal(result.valid, true);
  assert.equal(result.data?.items.length, 1);
  assert.equal(result.data?.items[0].qty, 3);
  assert.equal(result.data?.items[0].pricePerDay, 45000);
});

test('resolveChatItemStock only trusts exact matches or one candidate', () => {
  const stocks = [createStock(), createStock({ id: 'eq-02', name: 'Carrier' })];

  assert.equal(
    resolveChatItemStock({ rawName: 'tenda', equipmentId: 'eq-01', qty: 1 }, stocks)?.id,
    'eq-01'
  );
  assert.equal(
    resolveChatItemStock(
      {
        rawName: 'tenda',
        qty: 1,
        candidates: [{ itemId: 'eq-02', name: 'Carrier', confidence: 0.9 }],
      },
      stocks
    )?.id,
    'eq-02'
  );
  assert.equal(
    resolveChatItemStock(
      {
        rawName: 'tenda',
        qty: 1,
        candidates: [
          { itemId: 'eq-01', name: 'Tenda', confidence: 0.9 },
          { itemId: 'eq-02', name: 'Carrier', confidence: 0.8 },
        ],
      },
      stocks
    ),
    undefined
  );
});

test('resolveChatItemStock falls back cleanly from local eq-* IDs to real DB item names without mixing tent lamps', () => {
  const realDbStocks = [
    createStock({
      id: 'LMP-01',
      name: 'Lampu Lentera Tenda LED (Exclude Baterai)',
      category: 'Penerangan',
    }),
    createStock({
      id: 'TND-04',
      name: 'Tenda Tendaki Borneo / Java 4',
      category: 'Tenda',
    }),
    createStock({
      id: 'CAR-01',
      name: 'Carrier 60L',
      category: 'Carrier & Tas',
    }),
  ];

  assert.equal(
    resolveChatItemStock(
      {
        equipmentId: 'eq-01',
        rawName: 'Tenda Tendaki Borneo / Java 4',
        matchedName: 'Tenda Tendaki Borneo / Java 4',
        qty: 1,
      },
      realDbStocks
    )?.id,
    'TND-04'
  );

  assert.equal(
    resolveChatItemStock(
      {
        equipmentId: 'eq-02',
        rawName: 'Carrier 60L (Consina Tarebi, Rei Admos, Cotrek)',
        qty: 2,
      },
      realDbStocks
    )?.id,
    'CAR-01'
  );
});

test('toCreateOrderPayload uses validated fields and explicit fallback notes', () => {
  const result = validateOrderDraft(createDraft(), [createStock()]);
  assert.equal(result.valid, true);
  assert.ok(result.data);

  const payload = toCreateOrderPayload(result.data!, {
    source: 'offline-walkin',
    fallbackNotes: 'Transaksi kasir.',
  });

  assert.equal(payload.customerOrigin, 'Sleman');
  assert.equal(payload.paymentMethod, 'Tunai');
  assert.equal(payload.items[0].equipmentId, 'eq-01');
  assert.equal(payload.items[0].qty, 2);
  assert.equal(payload.notes, 'Transaksi kasir.');
  assert.equal(payload.source, 'offline-walkin');
});
