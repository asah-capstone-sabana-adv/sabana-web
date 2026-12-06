/**
 * Dasbor Pemantauan Bisnis (Fitur DS 4.1 dan 4.2).
 *
 * Seluruh angka dihitung langsung dari basis data pada saat diminta, tidak dari berkas
 * ds-outputs, supaya pegawai selalu melihat pesanan dan pengeluaran terbaru.
 *
 * Definisi angka mengikuti rekap Data Science (sabana-data notebook 02 dan 04):
 * - Periode pesanan memakai tanggal_ambil; periode pengeluaran memakai tanggal.
 * - Pesanan sah     = DISIAPKAN, DIAMBIL, DIKEMBALIKAN (sama dengan pipeline stok harian).
 * - Pendapatan      = nilai pesanan DIKEMBALIKAN (uang sudah diterima, alat sudah kembali).
 * - Nilai berjalan  = nilai pesanan DISIAPKAN dan DIAMBIL (belum selesai).
 * - Stok sedang disewa (real-time) = unit pada pesanan DIAMBIL dibagi total_stok alat aktif,
 *   sama dengan GET /overview/stock-summary.
 * - Utilisasi periode = unit-hari tersewa dibagi stok-hari; satu sewa menempati alat dari
 *   tanggal_ambil sampai tanggal_kembali inklusif, sama dengan tabel rekap_harian_stok.
 */
const { pool } = require('../config/database');
const { AppError } = require('../utils/response');

const STATUS_SAH = ['DISIAPKAN', 'DIAMBIL', 'DIKEMBALIKAN'];
const STATUS_SEMUA = ['DIAJUKAN', 'DISIAPKAN', 'DIAMBIL', 'DIKEMBALIKAN', 'BATAL'];
const JENIS_PENGELUARAN = ['LAUNDRY', 'PERBAIKAN', 'PEMBELIAN_ALAT', 'OPERASIONAL', 'LAINNYA'];
const DEFAULT_RANGE_DAYS = 30;
const TOP_ITEMS_LIMIT = 5;

const DAY_MS = 24 * 60 * 60 * 1000;

const getJakartaToday = () =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());

const toUtcDate = (iso) => new Date(`${iso}T00:00:00Z`);
const toIso = (date) => date.toISOString().slice(0, 10);
const addDays = (iso, n) => toIso(new Date(toUtcDate(iso).getTime() + n * DAY_MS));
const daysInclusive = (start, end) => Math.round((toUtcDate(end) - toUtcDate(start)) / DAY_MS) + 1;

const num = (v) => (v === null || v === undefined ? 0 : Number(v));
const round2 = (v) => Math.round(v * 100) / 100;
const percent = (part, whole) => (whole > 0 ? round2((part / whole) * 100) : null);
const deltaPercent = (now, before) => (before > 0 ? round2(((now - before) / before) * 100) : null);

/** Rentang tanggal: bawaan 30 hari terakhir sampai hari ini (WIB). */
const resolveRange = (start, end) => {
  const resolvedEnd = end || (start ? addDays(start, DEFAULT_RANGE_DAYS - 1) : getJakartaToday());
  const resolvedStart = start || addDays(resolvedEnd, -(DEFAULT_RANGE_DAYS - 1));
  if (resolvedStart > resolvedEnd) {
    throw new AppError(422, 'Tanggal mulai tidak boleh setelah tanggal akhir', 'VALIDATION_ERROR', [
      { field: 'start', code: 'DATE_RANGE', message: 'start harus sebelum atau sama dengan end' },
    ]);
  }
  return { start: resolvedStart, end: resolvedEnd, days: daysInclusive(resolvedStart, resolvedEnd) };
};

/** Granularitas tren: harian sampai 45 hari, mingguan sampai 26 pekan, selebihnya bulanan. */
const resolveGranularity = (days) => {
  if (days <= 45) return 'hari';
  if (days <= 182) return 'pekan';
  return 'bulan';
};

const periodKeySql = (column, granularity) => {
  if (granularity === 'hari') return `DATE_FORMAT(${column}, '%Y-%m-%d')`;
  if (granularity === 'pekan') return `DATE_FORMAT(DATE_SUB(${column}, INTERVAL WEEKDAY(${column}) DAY), '%Y-%m-%d')`;
  return `DATE_FORMAT(${column}, '%Y-%m')`;
};

/** Semua kunci periode di dalam rentang, supaya periode tanpa transaksi tetap tampil bernilai nol. */
const buildPeriodKeys = (start, end, granularity) => {
  const keys = [];
  if (granularity === 'bulan') {
    let cursor = `${start.slice(0, 7)}-01`;
    while (cursor.slice(0, 7) <= end.slice(0, 7)) {
      keys.push(cursor.slice(0, 7));
      const d = toUtcDate(cursor);
      d.setUTCMonth(d.getUTCMonth() + 1);
      cursor = toIso(d);
    }
    return keys;
  }
  let cursor = start;
  if (granularity === 'pekan') {
    const weekday = (toUtcDate(start).getUTCDay() + 6) % 7; // Senin = 0
    cursor = addDays(start, -weekday);
  }
  const step = granularity === 'pekan' ? 7 : 1;
  while (cursor <= end) {
    keys.push(cursor);
    cursor = addDays(cursor, step);
  }
  return keys;
};

/**
 * Nilai per pesanan. Tanpa filter kategori dipakai total_biaya pesanan; dengan filter kategori
 * dipakai subtotal item pada kategori itu saja, dan pesanan tanpa item kategori itu tidak dihitung.
 */
const orderValueJoin = (categoryId) =>
  categoryId
    ? {
        join: `
          JOIN (
            SELECT ip.id_pesanan, SUM(ip.subtotal) AS nilai, SUM(ip.jumlah_sewa) AS unit
            FROM item_pesanan ip
            JOIN alat a ON a.id_alat = ip.id_alat
            WHERE a.id_kategori = ?
            GROUP BY ip.id_pesanan
          ) v ON v.id_pesanan = p.id_pesanan`,
        value: 'v.nilai',
        params: [categoryId],
      }
    : {
        join: `
          LEFT JOIN (
            SELECT id_pesanan, SUM(jumlah_sewa) AS unit
            FROM item_pesanan
            GROUP BY id_pesanan
          ) v ON v.id_pesanan = p.id_pesanan`,
        value: 'p.total_biaya',
        params: [],
      };

const inList = (values) => values.map((v) => `'${v}'`).join(', ');

const fetchOrderMetrics = async ({ start, end, categoryId }) => {
  const ov = orderValueJoin(categoryId);
  const sah = inList(STATUS_SAH);
  const [rows] = await pool.query(
    `
      SELECT
        SUM(p.status_sewa = 'DIAJUKAN') AS n_diajukan,
        SUM(p.status_sewa = 'DISIAPKAN') AS n_disiapkan,
        SUM(p.status_sewa = 'DIAMBIL') AS n_diambil,
        SUM(p.status_sewa = 'DIKEMBALIKAN') AS n_dikembalikan,
        SUM(p.status_sewa = 'BATAL') AS n_batal,
        SUM(CASE WHEN p.status_sewa IN (${sah}) THEN 1 ELSE 0 END) AS n_sah,
        SUM(CASE WHEN p.status_sewa = 'DIKEMBALIKAN' THEN ${ov.value} ELSE 0 END) AS pendapatan,
        SUM(CASE WHEN p.status_sewa IN ('DISIAPKAN', 'DIAMBIL') THEN ${ov.value} ELSE 0 END) AS nilai_berjalan,
        SUM(CASE WHEN p.status_sewa = 'BATAL' THEN ${ov.value} ELSE 0 END) AS nilai_batal,
        SUM(CASE WHEN p.status_sewa IN (${sah}) THEN COALESCE(v.unit, 0) ELSE 0 END) AS unit_sah,
        COUNT(DISTINCT CASE WHEN p.status_sewa IN (${sah}) THEN p.id_pelanggan END) AS pelanggan_unik
      FROM pesanan p
      ${ov.join}
      WHERE p.tanggal_ambil BETWEEN ? AND ?
    `,
    [...ov.params, start, end]
  );
  const r = rows[0] || {};
  const nDikembalikan = num(r.n_dikembalikan);
  const pendapatan = num(r.pendapatan);
  const nSah = num(r.n_sah);
  const nBatal = num(r.n_batal);
  return {
    jumlah_pesanan: nSah,
    pesanan_per_status: {
      DIAJUKAN: num(r.n_diajukan),
      DISIAPKAN: num(r.n_disiapkan),
      DIAMBIL: num(r.n_diambil),
      DIKEMBALIKAN: nDikembalikan,
      BATAL: nBatal,
    },
    tingkat_batal_persen: percent(nBatal, nSah + nBatal),
    unit_disewa: num(r.unit_sah),
    pendapatan: round2(pendapatan),
    nilai_pesanan_berjalan: round2(num(r.nilai_berjalan)),
    nilai_pesanan_batal: round2(num(r.nilai_batal)),
    rata_nilai_pesanan: nDikembalikan > 0 ? round2(pendapatan / nDikembalikan) : null,
    pelanggan_unik: num(r.pelanggan_unik),
  };
};

const fetchTopItems = async ({ start, end, categoryId }) => {
  const [rows] = await pool.query(
    `
      SELECT a.id_alat, a.nama_alat, k.nama_kategori,
             SUM(ip.jumlah_sewa) AS unit_disewa,
             COUNT(DISTINCT p.id_pesanan) AS jumlah_pesanan,
             SUM(CASE WHEN p.status_sewa = 'DIKEMBALIKAN' THEN ip.subtotal ELSE 0 END) AS pendapatan
      FROM item_pesanan ip
      JOIN pesanan p ON p.id_pesanan = ip.id_pesanan
      JOIN alat a ON a.id_alat = ip.id_alat
      JOIN kategori k ON k.id_kategori = a.id_kategori
      WHERE p.status_sewa IN (${inList(STATUS_SAH)})
        AND p.tanggal_ambil BETWEEN ? AND ?
        ${categoryId ? 'AND a.id_kategori = ?' : ''}
      GROUP BY a.id_alat, a.nama_alat, k.nama_kategori
      ORDER BY unit_disewa DESC, pendapatan DESC, a.id_alat ASC
      LIMIT ${TOP_ITEMS_LIMIT}
    `,
    categoryId ? [start, end, categoryId] : [start, end]
  );
  return rows.map((r) => ({
    id_alat: r.id_alat,
    nama_alat: r.nama_alat,
    kategori: r.nama_kategori,
    unit_disewa: num(r.unit_disewa),
    jumlah_pesanan: num(r.jumlah_pesanan),
    pendapatan: round2(num(r.pendapatan)),
  }));
};

const fetchStockSnapshot = async () => {
  const [rows] = await pool.query(`
    SELECT k.id_kategori, k.nama_kategori,
           COALESCE(SUM(a.total_stok), 0) AS total_stok,
           COALESCE(SUM(r.disewa), 0) AS sedang_disewa,
           COALESCE(SUM(r.disiapkan), 0) AS disiapkan
    FROM alat a
    JOIN kategori k ON k.id_kategori = a.id_kategori
    LEFT JOIN (
      SELECT ip.id_alat,
             SUM(CASE WHEN p.status_sewa = 'DIAMBIL' THEN ip.jumlah_sewa ELSE 0 END) AS disewa,
             SUM(CASE WHEN p.status_sewa = 'DISIAPKAN' THEN ip.jumlah_sewa ELSE 0 END) AS disiapkan
      FROM item_pesanan ip
      JOIN pesanan p ON p.id_pesanan = ip.id_pesanan
      WHERE p.status_sewa IN ('DIAMBIL', 'DISIAPKAN')
      GROUP BY ip.id_alat
    ) r ON r.id_alat = a.id_alat
    WHERE a.is_active = 1
    GROUP BY k.id_kategori, k.nama_kategori
    ORDER BY k.nama_kategori
  `);
  return rows.map((r) => ({
    id_kategori: num(r.id_kategori),
    kategori: r.nama_kategori,
    total_stok: num(r.total_stok),
    sedang_disewa: num(r.sedang_disewa),
    disiapkan: num(r.disiapkan),
    persen_sedang_disewa: percent(num(r.sedang_disewa), num(r.total_stok)),
  }));
};

const fetchUnitDays = async ({ start, end, categoryId }) => {
  const [rows] = await pool.query(
    `
      SELECT COALESCE(SUM(
               ip.jumlah_sewa * (DATEDIFF(LEAST(p.tanggal_kembali, ?), GREATEST(p.tanggal_ambil, ?)) + 1)
             ), 0) AS unit_hari
      FROM item_pesanan ip
      JOIN pesanan p ON p.id_pesanan = ip.id_pesanan
      JOIN alat a ON a.id_alat = ip.id_alat
      WHERE p.status_sewa IN (${inList(STATUS_SAH)})
        AND p.tanggal_ambil <= ?
        AND p.tanggal_kembali >= ?
        AND a.is_active = 1
        ${categoryId ? 'AND a.id_kategori = ?' : ''}
    `,
    categoryId ? [end, start, end, start, categoryId] : [end, start, end, start]
  );
  return num(rows[0]?.unit_hari);
};

const fetchTrend = async ({ start, end, categoryId, granularity }) => {
  const ov = orderValueJoin(categoryId);
  const orderKey = periodKeySql('p.tanggal_ambil', granularity);
  const [orderRows] = await pool.query(
    `
      SELECT ${orderKey} AS periode,
             SUM(CASE WHEN p.status_sewa IN (${inList(STATUS_SAH)}) THEN 1 ELSE 0 END) AS jumlah_pesanan,
             SUM(CASE WHEN p.status_sewa = 'DIKEMBALIKAN' THEN ${ov.value} ELSE 0 END) AS pendapatan
      FROM pesanan p
      ${ov.join}
      WHERE p.tanggal_ambil BETWEEN ? AND ?
      GROUP BY periode
    `,
    [...ov.params, start, end]
  );

  const expenseKey = periodKeySql('pg.tanggal', granularity);
  const [expenseRows] = await pool.query(
    `
      SELECT ${expenseKey} AS periode, SUM(pg.nominal) AS pengeluaran
      FROM pengeluaran pg
      ${categoryId ? 'JOIN alat a ON a.id_alat = pg.id_alat AND a.id_kategori = ?' : ''}
      WHERE pg.tanggal BETWEEN ? AND ?
      GROUP BY periode
    `,
    categoryId ? [categoryId, start, end] : [start, end]
  );

  const byKey = new Map();
  for (const key of buildPeriodKeys(start, end, granularity)) {
    byKey.set(key, { periode: key, jumlah_pesanan: 0, pendapatan: 0, pengeluaran: 0 });
  }
  for (const r of orderRows) {
    const row = byKey.get(r.periode);
    if (row) {
      row.jumlah_pesanan = num(r.jumlah_pesanan);
      row.pendapatan = round2(num(r.pendapatan));
    }
  }
  for (const r of expenseRows) {
    const row = byKey.get(r.periode);
    if (row) row.pengeluaran = round2(num(r.pengeluaran));
  }
  return Array.from(byKey.values());
};

const fetchExpenses = async ({ start, end, categoryId }) => {
  const [rows] = await pool.query(
    `
      SELECT pg.jenis, COUNT(*) AS jumlah_transaksi, SUM(pg.nominal) AS total
      FROM pengeluaran pg
      ${categoryId ? 'JOIN alat a ON a.id_alat = pg.id_alat AND a.id_kategori = ?' : ''}
      WHERE pg.tanggal BETWEEN ? AND ?
      GROUP BY pg.jenis
    `,
    categoryId ? [categoryId, start, end] : [start, end]
  );
  const byJenis = new Map(rows.map((r) => [r.jenis, r]));
  const total = rows.reduce((acc, r) => acc + num(r.total), 0);
  const perJenis = JENIS_PENGELUARAN.map((jenis) => {
    const r = byJenis.get(jenis);
    const nominal = round2(num(r?.total));
    return {
      jenis,
      jumlah_transaksi: num(r?.jumlah_transaksi),
      total: nominal,
      porsi_persen: percent(nominal, total),
    };
  }).sort((a, b) => b.total - a.total);
  return {
    total: round2(total),
    jumlah_transaksi: rows.reduce((acc, r) => acc + num(r.jumlah_transaksi), 0),
    per_jenis: perJenis,
  };
};

const fetchFilterOptions = async () => {
  const [categories] = await pool.query(
    'SELECT id_kategori, nama_kategori FROM kategori ORDER BY nama_kategori'
  );
  const [ranges] = await pool.query(`
    SELECT
      (SELECT DATE_FORMAT(MIN(tanggal_ambil), '%Y-%m-%d') FROM pesanan) AS pesanan_awal,
      (SELECT DATE_FORMAT(MAX(tanggal_ambil), '%Y-%m-%d') FROM pesanan) AS pesanan_akhir,
      (SELECT DATE_FORMAT(MAX(tanggal_ambil), '%Y-%m-%d') FROM pesanan
        WHERE status_sewa IN (${inList(STATUS_SAH)})) AS pesanan_sah_akhir,
      (SELECT DATE_FORMAT(MIN(tanggal), '%Y-%m-%d') FROM pengeluaran) AS pengeluaran_awal,
      (SELECT DATE_FORMAT(MAX(tanggal), '%Y-%m-%d') FROM pengeluaran) AS pengeluaran_akhir
  `);
  const r = ranges[0] || {};
  return {
    kategori: categories.map((c) => ({ id: num(c.id_kategori), nama: c.nama_kategori })),
    rentang_data: {
      pesanan_awal: r.pesanan_awal || null,
      pesanan_akhir: r.pesanan_akhir || null,
      pesanan_sah_akhir: r.pesanan_sah_akhir || null,
      pengeluaran_awal: r.pengeluaran_awal || null,
      pengeluaran_akhir: r.pengeluaran_akhir || null,
    },
  };
};

const getDashboardSummary = async ({ start, end, category_id: categoryIdRaw } = {}) => {
  const range = resolveRange(start, end);
  const categoryId = categoryIdRaw ? Number(categoryIdRaw) : null;

  const options = await fetchFilterOptions();
  const category = categoryId ? options.kategori.find((k) => k.id === categoryId) : null;
  if (categoryId && !category) {
    throw new AppError(404, `Kategori dengan id ${categoryId} tidak ditemukan`, 'CATEGORY_NOT_FOUND');
  }

  const prevEnd = addDays(range.start, -1);
  const prevStart = addDays(prevEnd, -(range.days - 1));
  const granularity = resolveGranularity(range.days);
  const scope = { start: range.start, end: range.end, categoryId };

  const [current, previous, topItems, stockRows, unitDays, trend, expenses] = await Promise.all([
    fetchOrderMetrics(scope),
    fetchOrderMetrics({ start: prevStart, end: prevEnd, categoryId }),
    fetchTopItems(scope),
    fetchStockSnapshot(),
    fetchUnitDays(scope),
    fetchTrend({ ...scope, granularity }),
    fetchExpenses(scope),
  ]);

  const stockScope = categoryId ? stockRows.filter((r) => r.id_kategori === categoryId) : stockRows;
  const totalStok = stockScope.reduce((acc, r) => acc + r.total_stok, 0);
  const sedangDisewa = stockScope.reduce((acc, r) => acc + r.sedang_disewa, 0);
  const disiapkan = stockScope.reduce((acc, r) => acc + r.disiapkan, 0);

  const laba = round2(current.pendapatan - expenses.total);
  const catatanKeuangan = [
    'Pendapatan dihitung dari pesanan DIKEMBALIKAN; pesanan yang masih berjalan ditampilkan terpisah.',
    'Laba operasional kotor belum dikurangi gaji pegawai, sewa tempat, pajak, dan penyusutan alat.',
  ];
  if (categoryId) {
    catatanKeuangan.push(
      'Dengan filter kategori, pengeluaran hanya mencakup biaya yang tercatat pada alat kategori ini (laundry, perbaikan, pembelian alat). Biaya toko umum tidak ikut.'
    );
  }

  return {
    filter: {
      start: range.start,
      end: range.end,
      jumlah_hari: range.days,
      kategori_id: categoryId,
      kategori_nama: category ? category.nama : null,
      granularitas_tren: granularity,
    },
    opsi_filter: options,
    ringkasan: current,
    pembanding: {
      start: prevStart,
      end: prevEnd,
      jumlah_pesanan: previous.jumlah_pesanan,
      pendapatan: previous.pendapatan,
      unit_disewa: previous.unit_disewa,
      perubahan_persen: {
        jumlah_pesanan: deltaPercent(current.jumlah_pesanan, previous.jumlah_pesanan),
        pendapatan: deltaPercent(current.pendapatan, previous.pendapatan),
        unit_disewa: deltaPercent(current.unit_disewa, previous.unit_disewa),
      },
    },
    alat_terlaris: topItems,
    stok: {
      total_stok: totalStok,
      sedang_disewa: sedangDisewa,
      persen_sedang_disewa: percent(sedangDisewa, totalStok),
      disiapkan_untuk_diambil: disiapkan,
      utilisasi_periode_persen: percent(unitDays, totalStok * range.days),
      unit_hari_tersewa: unitDays,
      per_kategori: categoryId ? stockScope : stockRows,
      dihitung_pada: new Date().toISOString(),
    },
    tren: trend,
    keuangan: {
      pendapatan: current.pendapatan,
      pengeluaran: expenses.total,
      jumlah_transaksi_pengeluaran: expenses.jumlah_transaksi,
      pengeluaran_per_jenis: expenses.per_jenis,
      laba_operasional_kotor: laba,
      rasio_biaya_persen: percent(expenses.total, current.pendapatan),
      cakupan_pengeluaran: categoryId ? 'biaya_alat_kategori' : 'semua',
      catatan: catatanKeuangan,
    },
    sumber_data: 'database',
    dibuat_pada: new Date().toISOString(),
  };
};

module.exports = {
  getDashboardSummary,
  // diekspor untuk pengujian unit
  _internal: { resolveRange, resolveGranularity, buildPeriodKeys, addDays, daysInclusive },
};
