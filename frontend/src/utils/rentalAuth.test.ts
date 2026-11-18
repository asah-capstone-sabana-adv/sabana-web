import test from 'node:test';
import assert from 'node:assert/strict';
import { validateLoginForm, formatRupiah, extractRentalOrderFromChat } from './rentalAuth';

test('validateLoginForm fails on empty fields', () => {
  const result = validateLoginForm('', '');
  assert.equal(result.isValid, false);
  assert.ok(result.errors.username);
  assert.ok(result.errors.password);
});

test('validateLoginForm fails on short username', () => {
  const result = validateLoginForm('ab', 'password123');
  assert.equal(result.isValid, false);
  assert.equal(result.errors.username, 'Username minimal 3 karakter');
});

test('validateLoginForm fails on short password', () => {
  const result = validateLoginForm('pegawai1', '123');
  assert.equal(result.isValid, false);
  assert.equal(result.errors.password, 'Kata sandi minimal 6 karakter');
});

test('validateLoginForm passes with valid credentials', () => {
  const result = validateLoginForm('pegawai1', 'sabana2026!');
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
