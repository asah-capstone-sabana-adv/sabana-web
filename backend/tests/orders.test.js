const test = require('node:test');
const assert = require('node:assert/strict');

process.env.NODE_ENV = 'test';

const { pool } = require('../src/config/database');
const orderService = require('../src/services/order.service');

test('orderService.getOrders performs case-insensitive search on id_pesanan and nama_pelanggan', async () => {
  const originalQuery = pool.query;
  const capturedQueries = [];

  pool.query = async (sql, params = []) => {
    capturedQueries.push({ sql, params });
    if (sql.includes('COUNT(*)')) {
      return [[{ total: 1 }]];
    }
    return [
      [
        {
          id_pesanan: 'ORD-202612-0001',
          sumber_pesanan: 'CHAT_AI',
          status_sewa: 'DIAJUKAN',
          nama_pelanggan: 'Budi Santoso',
          no_whatsapp: '081234567890',
          asal_wilayah: 'JOGJA',
          metode_bayar: 'TRANSFER',
          catatan: null,
          tanggal_booking: new Date('2026-12-06T02:00:00Z'),
          tanggal_ambil: '2026-12-07',
          tanggal_kembali: '2026-12-09',
          total_quantity: 2,
          items_count: 1,
          total_biaya: 100000,
          is_overdue: 0,
        },
      ],
    ];
  };

  try {
    const result = await orderService.getOrders({ q: 'budi' });

    const orderQueries = capturedQueries.filter((entry) => entry.sql.includes('FROM pesanan p'));
    assert.equal(orderQueries.length, 2);
    for (const entry of orderQueries) {
      assert.match(
        entry.sql,
        /LOWER\(p\.id_pesanan\)\s+LIKE\s+LOWER\(\?\)\s+OR\s+LOWER\(pel\.nama_pelanggan\)\s+LIKE\s+LOWER\(\?\)\s+OR\s+pel\.no_whatsapp\s+LIKE\s+\?/
      );
      assert.deepEqual(entry.params.slice(0, 3), ['%budi%', '%budi%', '%budi%']);
    }

    assert.equal(result.pagination.total_items, 1);
    assert.equal(result.data[0].customer_name, 'Budi Santoso');

    const listQuery = orderQueries.find((entry) => !entry.sql.includes('COUNT(*)'));
    assert.ok(listQuery);
    assert.match(listQuery.sql, /MAX\(changed_at\)\s+AS\s+last_changed_at/);
    assert.match(
      listQuery.sql,
      /ORDER BY COALESCE\(status_agg\.last_changed_at,\s*p\.tanggal_booking\) DESC/
    );
  } finally {
    pool.query = originalQuery;
  }
});

test('orderService.resolveChangedBy prefers username, falls back to email or id from JWT payload', () => {
  assert.equal(
    orderService.resolveChangedBy({ id: 7, email: 'kasir2@sabana.id', role: 'PEGAWAI' }),
    'kasir2@sabana.id'
  );
  assert.equal(orderService.resolveChangedBy({ id: 9, role: 'PEGAWAI' }), '9');
  assert.equal(orderService.resolveChangedBy({ username: 'admin_toko', email: 'a@b.c' }), 'admin_toko');
  assert.equal(orderService.resolveChangedBy(null), 'pegawai1');
  assert.equal(orderService.resolveChangedBy({ email: 'a'.repeat(70) }).length, 50);
});

test('orderService.validateOrderItemsAndDates selects is_active and rejects inactive items', async () => {
  let capturedSql = '';
  const fakeConnection = {
    query: async (sql) => {
      capturedSql = sql;
      return [
        [
          {
            id_alat: 'TND-01',
            nama_alat: 'Tenda 4P',
            harga_per_hari: 35000,
            harga_3hari: 90000,
            total_stok: 5,
            is_active: 0,
          },
        ],
      ];
    },
  };

  await assert.rejects(
    () =>
      orderService.validateOrderItemsAndDates(
        fakeConnection,
        '2026-12-20',
        '2026-12-22',
        [{ item_id: 'TND-01', quantity: 1, size: 'ALL' }]
      ),
    (err) => {
      assert.equal(err.statusCode, 422);
      assert.equal(err.code, 'VALIDATION_ERROR');
      assert.equal(err.details?.[0]?.code, 'ITEM_INACTIVE');
      return true;
    }
  );

  assert.match(capturedSql, /\bis_active\b/);
  assert.doesNotMatch(capturedSql, /information_schema\.columns/i);
});

test('orderService.isOrderOverdue evaluates dates in Asia/Jakarta (WIB) timezone', () => {
  // 2026-12-18 18:00 UTC = 2026-12-19 01:00 WIB
  const earlyMorningWib = new Date('2026-12-18T18:00:00Z');
  assert.equal(
    orderService.isOrderOverdue(
      { status_sewa: 'DIAMBIL', tanggal_kembali: '2026-12-18' },
      earlyMorningWib
    ),
    true
  );
  assert.equal(
    orderService.isOrderOverdue(
      { status_sewa: 'DIAMBIL', tanggal_kembali: '2026-12-19' },
      earlyMorningWib
    ),
    false
  );
  assert.equal(
    orderService.isOrderOverdue(
      { status_sewa: 'DIKEMBALIKAN', tanggal_kembali: '2026-12-18' },
      earlyMorningWib
    ),
    false
  );
});
