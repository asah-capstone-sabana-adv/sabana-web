import test from 'node:test';
import assert from 'node:assert/strict';
import { exportsApi } from './exports';

process.env.VITE_USE_MOCK = 'true';

test('exportsApi.exportOrders returns anonymized order records and meta', async () => {
  const result = await exportsApi.exportOrders();
  assert.ok(Array.isArray(result.data));
  assert.equal(typeof result.meta.total_records, 'number');
  assert.equal(result.meta.total_records, result.data.length);
  assert.ok(result.meta.exported_at.length > 0);
  if (result.data.length > 0) {
    const first = result.data[0] as unknown as Record<string, unknown>;
    assert.ok('id_pesanan' in first);
    assert.ok('asal_wilayah' in first);
    assert.ok(!('customerName' in first));
    assert.ok(!('whatsapp' in first));
  }
});
