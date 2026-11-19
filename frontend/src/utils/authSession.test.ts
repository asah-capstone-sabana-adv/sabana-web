import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isSessionExpired,
  normalizeStoredUser,
  updateSessionUserName,
} from './authSession';

test('isSessionExpired treats a missing expiry as active', () => {
  assert.equal(isSessionExpired(undefined, 1000), false);
});

test('isSessionExpired detects sessions at or past the expiry timestamp', () => {
  assert.equal(isSessionExpired(1000, 999), false);
  assert.equal(isSessionExpired(1000, 1000), true);
  assert.equal(isSessionExpired(1000, 1001), true);
});

test('normalizeStoredUser migrates legacy email-only sessions', () => {
  const user = normalizeStoredUser({
    id: 'usr-jombor-01',
    email: 'admin@sabanaoutdoor.id',
    name: 'Pegawai Toko',
    role: 'staff',
  });

  assert.ok(user);
  assert.equal(user.username, 'admin@sabanaoutdoor.id');
  assert.equal(user.email, 'admin@sabanaoutdoor.id');
});

test('normalizeStoredUser rejects missing data', () => {
  assert.equal(normalizeStoredUser(null), null);
});

test('updateSessionUserName rejects names shorter than 2 characters', () => {
  assert.equal(updateSessionUserName('A'), null);
  assert.equal(updateSessionUserName('   '), null);
});
