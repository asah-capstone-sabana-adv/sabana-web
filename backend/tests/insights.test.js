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

test('insightService.getBusinessInsights prioritizes live TiDB forecast_mingguan and revenue aggregates', async () => {
  const originalQuery = db.pool.query.bind(db.pool);
  const executedSql = [];
  db.pool.query = async (sql) => {
    executedSql.push(sql);
    if (sql.includes('COUNT(ip.id_item) AS frekuensi')) {
      return [[{ nama_alat: 'Kompor Mini Portable Gasmate / Kovar', frekuensi: 3, total_unit: 3 }], []];
    }
    if (sql.includes('FROM pelanggan')) {
      return [[{ asal_wilayah: 'LUAR_JOGJA', total: 120 }, { asal_wilayah: 'JOGJA', total: 289 }], []];
    }
    if (sql.includes('FROM forecast_mingguan')) {
      return [
        [
          {
            versi_skema: 1,
            model: 'Huber (kalender + level)',
            horizon: 1,
            minggu: '2026-12-07',
            unit_ramalan: '45.00',
            unit_bawah: '22.00',
            unit_atas: '61.00',
            pendapatan_ramalan: '710000.00',
            pendapatan_bawah: '310000.00',
            pendapatan_atas: '1210000.00',
            dihitung_pada: '2026-12-07T01:00:00.000Z',
          },
        ],
        [],
      ];
    }
    if (sql.includes('returned_count')) {
      return [
        [
          {
            returned_count: 2519,
            returned_revenue: 119339500,
            returned_units: 7906,
            returned_customers: 405,
            min_pickup: '2024-01-01',
            max_pickup: '2026-12-06',
            valid_count: 2547,
            valid_revenue: 122468500,
            valid_units: 8050,
            valid_customers: 408,
            cancelled_count: 109,
            cancelled_value: 5881500,
          },
        ],
        [],
      ];
    }
    if (sql.includes('GROUP BY k.id_kategori, k.nama_kategori') && sql.includes('SUM(ip.subtotal)')) {
      return [[{ nama_kategori: 'Tenda', pendapatan: 54000000 }], []];
    }
    if (sql.includes('GROUP BY a.id_alat, a.nama_alat') && sql.includes('AS unit_disewa')) {
      return [
        [
          {
            id_alat: 'TND-04',
            nama_alat: 'Tenda Tendaki Borneo / Java 4',
            pendapatan: 14500000,
            unit_disewa: 301,
          },
        ],
        [],
      ];
    }
    if (sql.includes('AS maintenance_units')) {
      return [
        [
          { nama_kategori: 'Tenda', total_stok: 200, maintenance_units: 5, active_out: 40 },
          { nama_kategori: 'Alat Tidur', total_stok: 503, maintenance_units: 2, active_out: 103 },
        ],
        [],
      ];
    }
    return [[], []];
  };

  try {
    const result = await insightService.getBusinessInsights('2026-12');
    assert.equal(result.data_source, 'database');
    assert.equal(result.forecast.minggu.length, 1);
    assert.equal(result.forecast.minggu[0].minggu, '2026-12-07');
    assert.equal(result.forecast.minggu[0].unit, 45);
    assert.equal(result.revenue_recap.sumber_data, 'database');
    assert.equal(result.revenue_recap.pesanan_dikembalikan.jumlah, 2519);
    assert.equal(result.revenue_recap.pesanan_batal.jumlah, 109);
    const popularSql = executedSql.find((q) => q.includes('COUNT(ip.id_item) AS frekuensi'));
    assert.ok(popularSql && popularSql.includes("('DISIAPKAN', 'DIAMBIL', 'DIKEMBALIKAN')"));
    const stockCard = result.insights.find((i) => i.category === 'STOCK_EFFICIENCY');
    assert.ok(stockCard);
    assert.ok(!stockCard.description.includes('di atas 85%'));
    assert.ok(stockCard.description.includes('143 dari 703 unit aktif'));
  } finally {
    db.pool.query = originalQuery;
  }
});
