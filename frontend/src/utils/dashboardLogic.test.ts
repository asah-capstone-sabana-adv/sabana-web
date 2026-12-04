import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateRentalDays,
  calculateRentalCosts,
  calculateItemRentalCost,
  getDefaultRentalDates,
  parseWhatsAppChatAI,
  sortOrdersByLatestActivity,
  type RentItem,
} from './dashboardLogic';

test('calculateRentalDays counts calendar days inclusively', () => {
  assert.equal(calculateRentalDays('2026-11-12', '2026-11-14'), 3);
  assert.equal(calculateRentalDays('2026-11-12', '2026-11-12'), 1);
});

test('calculateItemRentalCost follows the contract price tiers', () => {
  const item: RentItem = {
    id: '1',
    name: 'Tenda Dome',
    qty: 1,
    pricePerDay: 50000,
    price3Day: 75000,
    availableStock: 5,
  };

  assert.equal(calculateItemRentalCost(item, 2), 100000);
  assert.equal(calculateItemRentalCost(item, 3), 75000);
  assert.equal(calculateItemRentalCost(item, 4), 100000);
  assert.equal(calculateItemRentalCost({ ...item, qty: 2 }, 4), 200000);
});

test('calculateRentalCosts returns subtotal without a legacy discount', () => {
  const sampleItems: RentItem[] = [
    { id: '1', name: 'Tenda Dome', qty: 1, pricePerDay: 50000, availableStock: 5 },
    { id: '2', name: 'Carrier', qty: 1, pricePerDay: 50000, availableStock: 3 },
  ];
  const cost = calculateRentalCosts(sampleItems, 3);

  assert.equal(cost.subtotal, 150000);
  assert.equal(cost.discount, 0);
  assert.equal(cost.total, 150000);
  assert.equal(cost.rentalDays, 3);
});

test('getDefaultRentalDates starts today and returns the next day', () => {
  const dates = getDefaultRentalDates(new Date(2026, 10, 17, 15, 30));
  assert.deepEqual(dates, {
    pickupDate: '2026-11-17',
    returnDate: '2026-11-18',
  });
});

test('parseWhatsAppChatAI extracts customer details without silent defaults', () => {
  const chat = 'Halo Sabana, mau sewa tenda an Rizky no hp 081234567890';
  const parsed = parseWhatsAppChatAI(chat);
  assert.equal(parsed.customerName, 'Rizky');
  assert.equal(parsed.customerPhone, '081234567890');
  assert.ok(parsed.items.length > 0);
  assert.equal(parsed.paymentMethod, undefined);
  assert.equal(parsed.customerOrigin, undefined);
});

test('parseWhatsAppChatAI leaves missing identity fields empty', () => {
  const parsed = parseWhatsAppChatAI('Mau sewa 2 tenda untuk akhir pekan.');
  assert.equal(parsed.customerName, '');
  assert.equal(parsed.customerPhone, '');
  assert.equal(parsed.guaranteeType, undefined);
});

test('sortOrdersByLatestActivity floats recently updated older bookings to the top', () => {
  const input = [
    {
      id: 'ORD-NEW',
      createdAt: '2026-12-04T09:00:00.000Z',
      updatedAt: '2026-12-04T09:00:00.000Z',
    },
    {
      id: 'ORD-OLD-UPDATED',
      createdAt: '2026-12-01T08:00:00.000Z',
      updatedAt: '2026-12-04T15:10:00.000Z',
    },
    {
      id: 'ORD-OLD',
      createdAt: '2026-12-02T10:00:00.000Z',
      updatedAt: '2026-12-02T10:00:00.000Z',
    },
  ];

  const sorted = sortOrdersByLatestActivity(input);
  assert.deepEqual(
    sorted.map((o) => o.id),
    ['ORD-OLD-UPDATED', 'ORD-NEW', 'ORD-OLD']
  );
  // Does not mutate caller array
  assert.equal(input[0].id, 'ORD-NEW');
});
