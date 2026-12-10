/**
 * Data Laporan Keuangan Sewa (rekap pendapatan dan pengeluaran) untuk diunduh sebagai PDF.
 *
 * Angka ringkasan, tren per periode, dan pengeluaran per jenis diambil dari
 * dashboardService.getDashboardSummary sehingga laporan selalu sama dengan Dasbor Pemantauan
 * untuk filter yang sama. Laporan menambahkan rincian per kategori dan daftar transaksi
 * pengeluaran yang tidak ditampilkan di dasbor.
 */
const { pool } = require('../config/database');
const dashboardService = require('./dashboard.service');

/**
 * Batas baris daftar transaksi pengeluaran agar PDF tetap ringan (sekitar 30 halaman).
 * Rentang maksimum dasbor (3 tahun) saat ini berisi sekitar 600 transaksi.
 */
const MAX_EXPENSE_ROWS = 1000;
const LABEL_BIAYA_UMUM = 'Biaya toko umum';

const num = (v) => (v === null || v === undefined ? 0 : Number(v));
const round2 = (v) => Math.round(v * 100) / 100;
const percent = (part, whole) => (whole > 0 ? round2((part / whole) * 100) : null);

const withShare = (rows, key) => {
  const total = rows.reduce((acc, r) => acc + r[key], 0);
  return rows.map((r) => ({ ...r, porsi_persen: percent(r[key], total) }));
};

/** Pendapatan pesanan DIKEMBALIKAN per kategori alat (Σ subtotal item). */
const fetchRevenueByCategory = async ({ start, end, categoryId }) => {
  const [rows] = await pool.query(
    `
      SELECT k.id_kategori, k.nama_kategori,
             COUNT(DISTINCT p.id_pesanan) AS jumlah_pesanan,
             SUM(ip.jumlah_sewa) AS unit_disewa,
             SUM(ip.subtotal) AS pendapatan
      FROM item_pesanan ip
      JOIN pesanan p ON p.id_pesanan = ip.id_pesanan
      JOIN alat a ON a.id_alat = ip.id_alat
      JOIN kategori k ON k.id_kategori = a.id_kategori
      WHERE p.status_sewa = 'DIKEMBALIKAN'
        AND p.tanggal_ambil BETWEEN ? AND ?
        ${categoryId ? 'AND a.id_kategori = ?' : ''}
      GROUP BY k.id_kategori, k.nama_kategori
      ORDER BY pendapatan DESC, k.nama_kategori ASC
    `,
    categoryId ? [start, end, categoryId] : [start, end]
  );
  return withShare(
    rows.map((r) => ({
      kategori: r.nama_kategori,
      jumlah_pesanan: num(r.jumlah_pesanan),
      unit_disewa: num(r.unit_disewa),
      pendapatan: round2(num(r.pendapatan)),
    })),
    'pendapatan'
  );
};

/** Pengeluaran per kategori alat; biaya tanpa id_alat dikelompokkan sebagai biaya toko umum. */
const fetchExpenseByCategory = async ({ start, end, categoryId }) => {
  const [rows] = await pool.query(
    `
      SELECT k.nama_kategori, COUNT(*) AS jumlah_transaksi, SUM(pg.nominal) AS total
      FROM pengeluaran pg
      LEFT JOIN alat a ON a.id_alat = pg.id_alat
      LEFT JOIN kategori k ON k.id_kategori = a.id_kategori
      WHERE pg.tanggal BETWEEN ? AND ?
        ${categoryId ? 'AND a.id_kategori = ?' : ''}
      GROUP BY k.nama_kategori
      ORDER BY total DESC
    `,
    categoryId ? [start, end, categoryId] : [start, end]
  );
  return withShare(
    rows.map((r) => ({
      kategori: r.nama_kategori || LABEL_BIAYA_UMUM,
      jumlah_transaksi: num(r.jumlah_transaksi),
      total: round2(num(r.total)),
    })),
    'total'
  );
};

/** Daftar transaksi pengeluaran urut tanggal, dibatasi MAX_EXPENSE_ROWS baris. */
const fetchExpenseTransactions = async ({ start, end, categoryId }) => {
  const [rows] = await pool.query(
    `
      SELECT DATE_FORMAT(pg.tanggal, '%Y-%m-%d') AS tanggal, pg.jenis, pg.id_alat, a.nama_alat,
             pg.keterangan, pg.nominal
      FROM pengeluaran pg
      LEFT JOIN alat a ON a.id_alat = pg.id_alat
      WHERE pg.tanggal BETWEEN ? AND ?
        ${categoryId ? 'AND a.id_kategori = ?' : ''}
      ORDER BY pg.tanggal ASC, pg.id_pengeluaran ASC
      LIMIT ${MAX_EXPENSE_ROWS + 1}
    `,
    categoryId ? [start, end, categoryId] : [start, end]
  );
  return {
    baris: rows.slice(0, MAX_EXPENSE_ROWS).map((r) => ({
      tanggal: r.tanggal,
      jenis: r.jenis,
      id_alat: r.id_alat || null,
      nama_alat: r.nama_alat || null,
      keterangan: r.keterangan || '',
      nominal: round2(num(r.nominal)),
    })),
    terpotong: rows.length > MAX_EXPENSE_ROWS,
  };
};

const getFinancialReport = async (query = {}) => {
  // Validasi rentang dan kategori (404) ikut dari ringkasan dasbor.
  const summary = await dashboardService.getDashboardSummary(query);
  const scope = {
    start: summary.filter.start,
    end: summary.filter.end,
    categoryId: summary.filter.kategori_id,
  };

  const [pendapatanPerKategori, pengeluaranPerKategori, transaksiPengeluaran] = await Promise.all([
    fetchRevenueByCategory(scope),
    fetchExpenseByCategory(scope),
    fetchExpenseTransactions(scope),
  ]);

  return {
    filter: summary.filter,
    ringkasan: summary.ringkasan,
    pembanding: summary.pembanding,
    keuangan: summary.keuangan,
    tren: summary.tren,
    pendapatan_per_kategori: pendapatanPerKategori,
    pengeluaran_per_kategori: pengeluaranPerKategori,
    transaksi_pengeluaran: transaksiPengeluaran,
    dibuat_pada: summary.dibuat_pada,
  };
};

/** Nama berkas unduhan, mis. laporan-keuangan-sabana_2026-10-01_2026-10-31_tenda.pdf */
const buildReportFilename = (filter) => {
  const slug = filter.kategori_nama
    ? `_${filter.kategori_nama.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`
    : '';
  return `laporan-keuangan-sabana_${filter.start}_${filter.end}${slug}.pdf`;
};

module.exports = {
  getFinancialReport,
  buildReportFilename,
  MAX_EXPENSE_ROWS,
};
