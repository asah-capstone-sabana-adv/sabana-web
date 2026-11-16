import test from 'node:test';
import assert from 'node:assert/strict';
import { validateLoginForm, formatRupiah, extractRentalOrderFromChat } from './rentalAuth';

test('validateLoginForm fails on empty fields', () => {
  const result = validateLoginForm('', '');
  assert.equal(result.isValid, false);
  assert.ok(result.errors.email);
  assert.ok(result.errors.password);
});

test('validateLoginForm fails on invalid email', () => {
  const result = validateLoginForm('invalid-email@', 'password123');
  assert.equal(result.isValid, false);
  assert.equal(result.errors.email, 'Format email tidak valid');
});

test('validateLoginForm fails on short password', () => {
  const result = validateLoginForm('admin@sabanaoutdoor.id', '123');
  assert.equal(result.isValid, false);
  assert.equal(result.errors.password, 'Kata sandi minimal 6 karakter');
});

test('validateLoginForm passes with valid credentials', () => {
  const result = validateLoginForm('admin@sabanaoutdoor.id', 'sabana2026!');
  assert.equal(result.isValid, true);
  assert.deepEqual(result.errors, {});
});

test('formatRupiah formats currency correctly', () => {
  const formatted = formatRupiah(150000);
  assert.ok(formatted.includes('150.000'));
});

test('extractRentalOrderFromChat parses sample chat text', () => {
  const sampleChat = `Halo Sabana, saya mau sewa tenda an Rizky Ramadhan, no hp 081234567890`;
  const parsed = extractRentalOrderFromChat(sampleChat);
  assert.ok(parsed);
  assert.equal(parsed.customerName, 'Rizky Ramadhan');
  assert.equal(parsed.phone, '081234567890');
  assert.equal(parsed.durationDays, 3);
  assert.ok(parsed.totalEstimated > 0);
});
