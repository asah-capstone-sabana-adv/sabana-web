import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateRentalDays,
  calculateRentalCosts,
  calculateItemRentalCost,
  parseWhatsAppChatAI,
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

test('parseWhatsAppChatAI extracts customer details and warning flag', () => {
  const chat = 'Halo Sabana, mau sewa tenda an Rizky no hp 081234567890';
  const parsed = parseWhatsAppChatAI(chat);
  assert.equal(parsed.customerName, 'Rizky');
  assert.equal(parsed.customerPhone, '081234567890');
  assert.ok(parsed.items.length > 0);
  const matras = parsed.items.find((item) => item.name.includes('Matras'));
  assert.ok(matras?.warning?.includes('Stok Matras Menipis'));
});
