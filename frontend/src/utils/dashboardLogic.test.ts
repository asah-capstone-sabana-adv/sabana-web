import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateRentalDays,
  calculateRentalCosts,
  parseWhatsAppChatAI,
  type RentItem,
} from './dashboardLogic';

test('calculateRentalDays handles standard date range', () => {
  const days = calculateRentalDays('2026-11-12', '2026-11-14');
  assert.equal(days, 2);
});

test('calculateRentalDays returns minimum 1 day for same date', () => {
  const days = calculateRentalDays('2026-11-12', '2026-11-12');
  assert.equal(days, 1);
});

test('calculateRentalCosts calculates subtotal, discount, and total accurately', () => {
  const sampleItems: RentItem[] = [
    { id: '1', name: 'Tenda Dome', qty: 1, pricePerDay: 50000, availableStock: 5 },
    { id: '2', name: 'Carrier', qty: 1, pricePerDay: 50000, availableStock: 3 },
  ];
  // 2 items * 50k = 100k per day. For 3 days = 300k. 5% discount = 15k. Total = 285k.
  const cost = calculateRentalCosts(sampleItems, 3);
  assert.equal(cost.subtotal, 300000);
  assert.equal(cost.discount, 15000);
  assert.equal(cost.total, 285000);
});

test('parseWhatsAppChatAI extracts customer details and warning flag', () => {
  const chat = 'Halo Sabana, mau sewa tenda an Rizky no hp 081234567890';
  const parsed = parseWhatsAppChatAI(chat);
  assert.equal(parsed.customerName, 'Rizky');
  assert.equal(parsed.customerPhone, '081234567890');
  assert.ok(parsed.items.length > 0);
  const matras = parsed.items.find((i) => i.name.includes('Matras'));
  assert.ok(matras?.warning?.includes('Stok Matras Menipis'));
});
