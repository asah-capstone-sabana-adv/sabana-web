import test from 'node:test';
import assert from 'node:assert/strict';
import { detectSwipeDirection, stepOrderedTab } from './swipeNavigation';

test('detectSwipeDirection recognizes left swipe as next and right swipe as prev', () => {
  assert.equal(
    detectSwipeDirection({ deltaX: -80, deltaY: 10, elapsedMs: 220 }),
    'next'
  );
  assert.equal(
    detectSwipeDirection({ deltaX: 85, deltaY: -12, elapsedMs: 250 }),
    'prev'
  );
});

test('detectSwipeDirection ignores vertical scroll and short/slow jitters', () => {
  assert.equal(
    detectSwipeDirection({ deltaX: -20, deltaY: 5, elapsedMs: 120 }),
    null
  );
  assert.equal(
    detectSwipeDirection({ deltaX: -70, deltaY: 90, elapsedMs: 200 }),
    null
  );
  assert.equal(
    detectSwipeDirection({ deltaX: -60, deltaY: 0, elapsedMs: 1100 }),
    null
  );
  assert.equal(
    detectSwipeDirection({ deltaX: -110, deltaY: 5, elapsedMs: 1100 }),
    'next'
  );
});

test('stepOrderedTab steps forward/backward and clamps at boundaries', () => {
  const tabs = ['beranda', 'pesanan', 'stok', 'profil'] as const;
  assert.equal(stepOrderedTab(tabs, 'beranda', 'next'), 'pesanan');
  assert.equal(stepOrderedTab(tabs, 'beranda', 'prev'), null);
  assert.equal(stepOrderedTab(tabs, 'profil', 'next'), null);
  assert.equal(stepOrderedTab(tabs, 'profil', 'prev'), 'stok');
});
