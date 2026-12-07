const test = require('node:test');
const assert = require('node:assert/strict');

process.env.NODE_ENV = 'test';

const db = require('../src/config/database');
const insightService = require('../src/services/insight.service');

test('insightService.getBusinessInsights loads DS outputs', async () => {
  const originalQuery = db.pool.query.bind(db.pool);
  db.pool.query = async (sql) => {
    if (sql.includes('FROM item_pesanan')) {
      return [[{ nama_alat: 'Tenda Tendaki Borneo / Java 4', frekuensi: 10, total_unit: 20 }], []];
    }
    if (sql.includes('FROM pelanggan')) {
      return [[{ asal_wilayah: 'LUAR_JOGJA', total: 6 }, { asal_wilayah: 'JOGJA', total: 4 }], []];
    }
    return [[], []];
  };

  try {
    const result = await insightService.getBusinessInsights('2026-11');
    assert.equal(result.period, '2026-11');
    assert.equal(result.data_source, 'sintetis');
    assert.ok(Array.isArray(result.insights));
    assert.ok(result.forecast);
    assert.equal(result.forecast.minggu.length, 4);
    assert.ok(result.revenue_recap);
    assert.equal(result.revenue_recap.alat_teratas.id_alat, 'TND-04');
  } finally {
    db.pool.query = originalQuery;
  }
});
