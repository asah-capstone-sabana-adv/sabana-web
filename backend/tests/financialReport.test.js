const test = require('node:test');
const assert = require('node:assert/strict');

process.env.NODE_ENV = 'test';

const db = require('../src/config/database');
const dashboardService = require('../src/services/dashboard.service');
const financialReportService = require('../src/services/financialReport.service');
const { renderFinancialReportPdf, _internal: pdf } = require('../src/utils/financialReportPdf');

const SUMMARY = {
  filter: {
    start: '2026-10-01',
    end: '2026-10-03',
    jumlah_hari: 3,
    kategori_id: null,
    kategori_nama: null,
    granularitas_tren: 'hari',
  },
  ringkasan: {
    jumlah_pesanan: 4,
    pesanan_per_status: { DIAJUKAN: 1, DISIAPKAN: 1, DIAMBIL: 0, DIKEMBALIKAN: 3, BATAL: 1 },
    tingkat_batal_persen: 20,
    unit_disewa: 9,
    pendapatan: 300000,
    nilai_pesanan_berjalan: 50000,
    nilai_pesanan_batal: 20000,
    rata_nilai_pesanan: 100000,
    pelanggan_unik: 4,
  },
  pembanding: {
    start: '2026-09-28',
    end: '2026-09-30',
    jumlah_pesanan: 2,
    pendapatan: 200000,
    unit_disewa: 5,
    perubahan_persen: { jumlah_pesanan: 100, pendapatan: 50, unit_disewa: 80 },
  },
  tren: [
    { periode: '2026-10-01', jumlah_pesanan: 2, pendapatan: 200000, pengeluaran: 50000 },
    { periode: '2026-10-02', jumlah_pesanan: 1, pendapatan: 100000, pengeluaran: 0 },
    { periode: '2026-10-03', jumlah_pesanan: 1, pendapatan: 0, pengeluaran: 400000 },
  ],
  keuangan: {
    pendapatan: 300000,
    pengeluaran: 450000,
    jumlah_transaksi_pengeluaran: 2,
    pengeluaran_per_jenis: [
      { jenis: 'PEMBELIAN_ALAT', jumlah_transaksi: 1, total: 400000, porsi_persen: 88.89 },
      { jenis: 'LAUNDRY', jumlah_transaksi: 1, total: 50000, porsi_persen: 11.11 },
      { jenis: 'PERBAIKAN', jumlah_transaksi: 0, total: 0, porsi_persen: 0 },
    ],
    laba_operasional_kotor: -150000,
    rasio_biaya_persen: 150,
    cakupan_pengeluaran: 'semua',
    catatan: ['Pendapatan dihitung dari pesanan DIKEMBALIKAN.'],
  },
  dibuat_pada: '2026-12-08T09:00:00.000Z',
};

const withStubs = async ({ expenseRows }, fn) => {
  const originalSummary = dashboardService.getDashboardSummary;
  const originalQuery = db.pool.query;
  const calls = [];
  dashboardService.getDashboardSummary = async (query) => {
    calls.push({ summary: query });
    return SUMMARY;
  };
  db.pool.query = async (sql, params = []) => {
    calls.push({ sql, params });
    if (sql.includes('FROM item_pesanan ip')) {
      return [[
        { id_kategori: 1, nama_kategori: 'Tenda', jumlah_pesanan: 2, unit_disewa: '5', pendapatan: '225000.00' },
        { id_kategori: 2, nama_kategori: 'Alat Tidur', jumlah_pesanan: 1, unit_disewa: '4', pendapatan: '75000.00' },
      ], []];
    }
    if (sql.includes('GROUP BY k.nama_kategori')) {
      return [[
        { nama_kategori: 'Tenda', jumlah_transaksi: 1, total: '400000.00' },
        { nama_kategori: null, jumlah_transaksi: 1, total: '50000.00' },
      ], []];
    }
    if (sql.includes('ORDER BY pg.tanggal ASC')) {
      return [expenseRows, []];
    }
    throw new Error(`Query tak terduga: ${sql}`);
  };
  try {
    return await fn(calls);
  } finally {
    dashboardService.getDashboardSummary = originalSummary;
    db.pool.query = originalQuery;
  }
};

const expense = (i) => ({
  tanggal: '2026-10-01',
  jenis: 'LAUNDRY',
  id_alat: 'TND-04',
  nama_alat: 'Tenda Tendaki Borneo / Java 4',
  keterangan: `Laundry ke-${i}`,
  nominal: '50000.00',
});

test('getFinancialReport menyusun rincian kategori, porsi, dan biaya toko umum', async () => {
  await withStubs({ expenseRows: [expense(1)] }, async (calls) => {
    const report = await financialReportService.getFinancialReport({ start: '2026-10-01', end: '2026-10-03' });

    assert.deepEqual(calls[0].summary, { start: '2026-10-01', end: '2026-10-03' });
    assert.equal(report.keuangan.pengeluaran, 450000);
    assert.deepEqual(report.pendapatan_per_kategori.map((r) => [r.kategori, r.pendapatan, r.porsi_persen]), [
      ['Tenda', 225000, 75],
      ['Alat Tidur', 75000, 25],
    ]);
    assert.equal(report.pengeluaran_per_kategori[1].kategori, 'Biaya toko umum');
    assert.equal(report.transaksi_pengeluaran.baris[0].nominal, 50000);
    assert.equal(report.transaksi_pengeluaran.terpotong, false);

    // Rentang dari ringkasan dipakai untuk query tambahan.
    const itemQuery = calls.find((c) => c.sql && c.sql.includes('FROM item_pesanan ip'));
    assert.deepEqual(itemQuery.params, ['2026-10-01', '2026-10-03']);
  });
});

test('daftar transaksi ditandai terpotong bila melebihi batas baris', async () => {
  const rows = Array.from({ length: financialReportService.MAX_EXPENSE_ROWS + 1 }, (_, i) => expense(i));
  await withStubs({ expenseRows: rows }, async () => {
    const report = await financialReportService.getFinancialReport({});
    assert.equal(report.transaksi_pengeluaran.baris.length, financialReportService.MAX_EXPENSE_ROWS);
    assert.equal(report.transaksi_pengeluaran.terpotong, true);
  });
});

test('renderFinancialReportPdf menghasilkan PDF valid, banyak halaman bila transaksi panjang', async () => {
  const rows = Array.from({ length: 120 }, (_, i) => expense(i));
  await withStubs({ expenseRows: rows }, async () => {
    const report = await financialReportService.getFinancialReport({});
    const buffer = await renderFinancialReportPdf(report, { printedAt: new Date('2026-12-08T07:05:00Z') });

    assert.ok(Buffer.isBuffer(buffer));
    assert.equal(buffer.subarray(0, 5).toString(), '%PDF-');
    const pages = (buffer.toString('latin1').match(/\/Type \/Page\b/g) || []).length;
    assert.ok(pages >= 3, `jumlah halaman ${pages}`);
  });
});

test('nama berkas laporan memuat rentang dan kategori', () => {
  assert.equal(
    financialReportService.buildReportFilename({ start: '2026-10-01', end: '2026-10-31', kategori_nama: null }),
    'laporan-keuangan-sabana_2026-10-01_2026-10-31.pdf'
  );
  assert.equal(
    financialReportService.buildReportFilename({ start: '2025-06-01', end: '2025-08-31', kategori_nama: 'Carrier & Tas' }),
    'laporan-keuangan-sabana_2025-06-01_2025-08-31_carrier-tas.pdf'
  );
});

test('format angka laporan', () => {
  assert.equal(pdf.rupiah(3879500), 'Rp3.879.500');
  assert.equal(pdf.rupiah(-150000), '-Rp150.000');
  assert.equal(pdf.persen(37.14), '37,1%');
  assert.equal(pdf.persen(null), '-');
  assert.equal(pdf.labelPeriode('2026-10', 'bulan'), 'Okt 2026');
  assert.equal(pdf.labelPeriode('2026-10-05', 'pekan'), 'Pekan 5 Okt 2026');
  assert.equal(pdf.labelSumbuY(2500000), '2,5jt');
  assert.equal(pdf.niceCeil(4_300_000), 5_000_000);
  assert.equal(pdf.waktuCetakWib(new Date('2026-12-08T07:05:00Z')), '8 Desember 2026 14.05 WIB');
});
