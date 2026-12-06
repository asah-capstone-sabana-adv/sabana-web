const test = require('node:test');
const assert = require('node:assert/strict');

process.env.NODE_ENV = 'test';

const db = require('../src/config/database');
const dashboardService = require('../src/services/dashboard.service');
const { getDashboardSummarySchema } = require('../src/validations/dashboard.validation');

const { resolveRange, resolveGranularity, buildPeriodKeys } = dashboardService._internal;

// Pool tiruan: setiap query dicocokkan berdasarkan potongan SQL yang khas.
const fakeQuery = (calls) => async (sql, params = []) => {
  calls.push({ sql, params });
  if (sql.includes('FROM kategori ORDER BY')) {
    return [[{ id_kategori: 1, nama_kategori: 'Alat Tidur' }, { id_kategori: 8, nama_kategori: 'Tenda' }], []];
  }
  if (sql.includes('AS pesanan_awal')) {
    return [[{ pesanan_awal: '2024-01-01', pesanan_akhir: '2026-11-12', pengeluaran_awal: '2024-01-01', pengeluaran_akhir: '2026-11-13' }], []];
  }
  if (sql.includes('AS n_diajukan')) {
    const isCurrent = params.includes('2026-10-01');
    return [[{
      n_diajukan: '1', n_disiapkan: '1', n_diambil: '2', n_dikembalikan: isCurrent ? '10' : '8', n_batal: '1',
      n_sah: isCurrent ? '13' : '10', pendapatan: isCurrent ? '500000.00' : '400000.00',
      nilai_berjalan: '90000.00', nilai_batal: '20000.00', unit_sah: isCurrent ? '30' : '24', pelanggan_unik: '12',
    }], []];
  }
  if (sql.includes('AS unit_disewa') && sql.includes('LIMIT')) {
    return [[{ id_alat: 'TND-04', nama_alat: 'Tenda Tendaki Borneo / Java 4', nama_kategori: 'Tenda', unit_disewa: '7', jumlah_pesanan: 6, pendapatan: '280000.00' }], []];
  }
  if (sql.includes('AS sedang_disewa')) {
    return [[
      { id_kategori: 1, nama_kategori: 'Alat Tidur', total_stok: '100', sedang_disewa: '5', disiapkan: '1' },
      { id_kategori: 8, nama_kategori: 'Tenda', total_stok: '50', sedang_disewa: '10', disiapkan: '0' },
    ], []];
  }
  if (sql.includes('AS unit_hari')) {
    return [[{ unit_hari: '93' }], []];
  }
  if (sql.includes('AS periode') && sql.includes('FROM pesanan')) {
    return [[{ periode: '2026-10-02', jumlah_pesanan: '3', pendapatan: '150000.00' }], []];
  }
  if (sql.includes('AS periode') && sql.includes('FROM pengeluaran')) {
    return [[{ periode: '2026-10-05', pengeluaran: '75000.00' }], []];
  }
  if (sql.includes('GROUP BY pg.jenis')) {
    return [[
      { jenis: 'LAUNDRY', jumlah_transaksi: 2, total: '150000.00' },
      { jenis: 'OPERASIONAL', jumlah_transaksi: 1, total: '50000.00' },
    ], []];
  }
  return [[], []];
};

const withFakePool = async (fn) => {
  const original = db.pool.query;
  const calls = [];
  db.pool.query = fakeQuery(calls);
  try {
    await fn(calls);
  } finally {
    db.pool.query = original;
  }
};

test('resolveRange memakai 30 hari terakhir saat filter kosong', () => {
  const r = resolveRange(undefined, '2026-10-31');
  assert.equal(r.start, '2026-10-02');
  assert.equal(r.days, 30);
  assert.throws(() => resolveRange('2026-10-31', '2026-10-01'), /tidak boleh setelah/);
});

test('granularitas tren mengikuti panjang rentang', () => {
  assert.equal(resolveGranularity(31), 'hari');
  assert.equal(resolveGranularity(90), 'pekan');
  assert.equal(resolveGranularity(365), 'bulan');
  assert.deepEqual(buildPeriodKeys('2026-10-30', '2026-11-02', 'hari'), ['2026-10-30', '2026-10-31', '2026-11-01', '2026-11-02']);
  assert.deepEqual(buildPeriodKeys('2026-10-01', '2026-10-14', 'pekan'), ['2026-09-28', '2026-10-05', '2026-10-12']);
  assert.deepEqual(buildPeriodKeys('2025-11-15', '2026-02-01', 'bulan'), ['2025-11', '2025-12', '2026-01', '2026-02']);
});

test('getDashboardSummary menghitung ringkasan, stok, pembanding, dan keuangan', async () => {
  await withFakePool(async () => {
    const d = await dashboardService.getDashboardSummary({ start: '2026-10-01', end: '2026-10-31' });

    assert.equal(d.filter.jumlah_hari, 31);
    assert.equal(d.filter.granularitas_tren, 'hari');
    assert.equal(d.ringkasan.jumlah_pesanan, 13);
    assert.equal(d.ringkasan.pendapatan, 500000);
    assert.equal(d.ringkasan.rata_nilai_pesanan, 50000);
    assert.equal(d.ringkasan.tingkat_batal_persen, 7.14);

    assert.equal(d.pembanding.start, '2026-08-31');
    assert.equal(d.pembanding.end, '2026-09-30');
    assert.equal(d.pembanding.perubahan_persen.pendapatan, 25);

    assert.equal(d.stok.total_stok, 150);
    assert.equal(d.stok.sedang_disewa, 15);
    assert.equal(d.stok.persen_sedang_disewa, 10);
    assert.equal(d.stok.utilisasi_periode_persen, 2); // 93 / (150 x 31)

    assert.equal(d.tren.length, 31);
    assert.equal(d.tren[1].jumlah_pesanan, 3);
    assert.equal(d.tren[4].pengeluaran, 75000);

    assert.equal(d.keuangan.pengeluaran, 200000);
    assert.equal(d.keuangan.laba_operasional_kotor, 300000);
    assert.equal(d.keuangan.rasio_biaya_persen, 40);
    assert.equal(d.keuangan.pengeluaran_per_jenis.length, 5);
    assert.equal(d.keuangan.pengeluaran_per_jenis[0].jenis, 'LAUNDRY');
    assert.equal(d.keuangan.cakupan_pengeluaran, 'semua');
    assert.equal(d.alat_terlaris[0].unit_disewa, 7);
  });
});

test('filter kategori membatasi stok dan pengeluaran ke kategori itu', async () => {
  await withFakePool(async (calls) => {
    const d = await dashboardService.getDashboardSummary({ start: '2026-10-01', end: '2026-10-31', category_id: 8 });
    assert.equal(d.filter.kategori_nama, 'Tenda');
    assert.equal(d.stok.total_stok, 50);
    assert.equal(d.stok.persen_sedang_disewa, 20);
    assert.equal(d.stok.per_kategori.length, 1);
    assert.equal(d.keuangan.cakupan_pengeluaran, 'biaya_alat_kategori');
    const expenseCall = calls.find((c) => c.sql.includes('GROUP BY pg.jenis'));
    assert.deepEqual(expenseCall.params, [8, '2026-10-01', '2026-10-31']);
  });
});

test('kategori yang tidak ada ditolak dengan 404', async () => {
  await withFakePool(async () => {
    await assert.rejects(
      () => dashboardService.getDashboardSummary({ category_id: 99 }),
      (err) => err.statusCode === 404 && err.code === 'CATEGORY_NOT_FOUND'
    );
  });
});

test('validasi query dasbor', () => {
  const schema = getDashboardSummarySchema.query;
  assert.equal(schema.validate({ start: '2026-10-01', end: '2026-10-31', category_id: '8' }).error, undefined);
  assert.ok(schema.validate({ start: '2026-10-31', end: '2026-10-01' }).error);
  assert.ok(schema.validate({ start: '2026-13-01' }).error);
  assert.ok(schema.validate({ category_id: 'tenda' }).error);
  assert.ok(schema.validate({ start: '2020-01-01', end: '2026-01-01' }).error);
});
