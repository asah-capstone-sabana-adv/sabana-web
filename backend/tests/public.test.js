const test = require('node:test');
const assert = require('node:assert/strict');

process.env.NODE_ENV = 'test';

const db = require('../src/config/database');
const publicService = require('../src/services/public.service');

test('publicService.getPublicItems deducts committed DISIAPKAN and DIAMBIL stock', async () => {
  const originalQuery = db.pool.query.bind(db.pool);
  const queries = [];

  db.pool.query = async (sql) => {
    queries.push(sql);
    if (sql.includes('SHOW COLUMNS FROM alat LIKE "is_active"')) {
      return [[{ Field: 'is_active' }], []];
    }
    if (sql.includes('SELECT COUNT(*) AS total')) {
      return [[{ total: 1 }], []];
    }
    if (sql.includes('AS effective_available_stock')) {
      return [
        [
          {
            id_alat: 'AKS-01',
            id_kategori: 8,
            nama_alat: 'Trekking Pole Forclaz / Naturehike',
            gambar_url: '/assets/products/trekking_pole.jpg',
            nama_kategori: 'Furnitur & Aksesori',
            kapasitas_unit: null,
            harga_per_hari: 12000,
            harga_3hari: 18000,
            stok_tersedia: 13,
            total_stok: 16,
            effective_available_stock: 10,
          },
        ],
        [],
      ];
    }
    return [[], []];
  };

  try {
    const res = await publicService.getPublicItems({ page: 1, limit: 100 });
    assert.equal(res.data.length, 1);
    assert.equal(res.data[0].stok_tersedia, 10);
    assert.equal(res.data[0].available_stock, 10);
    assert.equal(res.data[0].total_stok, 16);
    const selectSql = queries.find((sql) => sql.includes('AS effective_available_stock'));
    assert.ok(selectSql && selectSql.includes("('DISIAPKAN', 'DIAMBIL')"));
  } finally {
    db.pool.query = originalQuery;
  }
});
