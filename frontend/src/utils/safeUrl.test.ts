import test from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeImageUrl } from './safeUrl';

test('sanitizeImageUrl allows safe root-relative asset paths', () => {
  assert.equal(
    sanitizeImageUrl('/assets/products/carrier_catalog.jpg'),
    '/assets/products/carrier_catalog.jpg'
  );
});

test('sanitizeImageUrl allows valid https URLs from database', () => {
  assert.equal(
    sanitizeImageUrl('https://cdn.sabana-adventure.com/items/tenda-4p.jpg'),
    'https://cdn.sabana-adventure.com/items/tenda-4p.jpg'
  );
});

test('sanitizeImageUrl rejects unsafe protocols and traversal paths', () => {
  const fallback = '/assets/products/tenda_catalog.jpg';
  assert.equal(sanitizeImageUrl('javascript:alert(1)', fallback), fallback);
  assert.equal(sanitizeImageUrl('data:text/html,<script>alert(1)</script>', fallback), fallback);
  assert.equal(sanitizeImageUrl('http://insecure.example.com/a.jpg', fallback), fallback);
  assert.equal(sanitizeImageUrl('//evil.example.com/a.jpg', fallback), fallback);
  assert.equal(sanitizeImageUrl('/assets/../secret.jpg', fallback), fallback);
  assert.equal(sanitizeImageUrl('   ', fallback), fallback);
  assert.equal(sanitizeImageUrl(null, fallback), fallback);
});
