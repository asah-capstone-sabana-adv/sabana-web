const fs = require('fs');
const path = require('path');
const { pool } = require('../config/database');
const env = require('../config/env');
const { AppError } = require('../utils/response');

const resolveDsOutputsDir = () => {
  if (env.dsOutputsDir) {
    return path.resolve(env.dsOutputsDir);
  }
  return path.resolve(__dirname, '../../ds-outputs');
};

const readDsJsonFile = (filename) => {
  const filePath = path.join(resolveDsOutputsDir(), filename);
  if (!fs.existsSync(filePath)) {
    return null;
  }
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(raw);
  } catch (err) {
    return null;
  }
};

const getJakartaTodayDate = () =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());

const round2 = (v) => Math.round(Number(v || 0) * 100) / 100;

const fetchDbForecast = async (fileForecast) => {
  const [rows] = await pool.query(`
    SELECT
      versi_skema,
      model,
      horizon,
      DATE_FORMAT(pekan_mulai, '%Y-%m-%d') AS minggu,
      unit_ramalan,
      unit_bawah,
      unit_atas,
      pendapatan_ramalan,
      pendapatan_bawah,
      pendapatan_atas,
      dihitung_pada
    FROM forecast_mingguan
    ORDER BY pekan_mulai ASC
    LIMIT 4
  `);

  if (!Array.isArray(rows) || rows.length === 0) {
    return fileForecast;
  }

  return {
    skema_versi: Number(rows[0].versi_skema || 1),
    dibuat_pada: rows[0].dihitung_pada
      ? new Date(rows[0].dihitung_pada).toISOString()
      : new Date().toISOString(),
    sumber_data: fileForecast?.sumber_data || 'database',
    model_unit: rows[0].model,
    model_pendapatan: rows[0].model,
    metrik_holdout: fileForecast?.metrik_holdout,
    minggu: rows.map((r) => ({
      minggu: r.minggu,
      unit: Math.round(Number(r.unit_ramalan || 0)),
      unit_bawah: Math.round(Number(r.unit_bawah || 0)),
      unit_atas: Math.round(Number(r.unit_atas || 0)),
      pendapatan: Math.round(Number(r.pendapatan_ramalan || 0)),
      pendapatan_bawah: Math.round(Number(r.pendapatan_bawah || 0)),
      pendapatan_atas: Math.round(Number(r.pendapatan_atas || 0)),
    })),
    catatan: fileForecast?.catatan,
  };
};

const fetchDbRevenueRecap = async () => {
  const [orderAggRows] = await pool.query(`
    SELECT
      SUM(CASE WHEN p.status_sewa = 'DIKEMBALIKAN' THEN 1 ELSE 0 END) AS returned_count,
      SUM(CASE WHEN p.status_sewa = 'DIKEMBALIKAN' THEN p.total_biaya ELSE 0 END) AS returned_revenue,
      SUM(CASE WHEN p.status_sewa = 'DIKEMBALIKAN' THEN COALESCE(u.units, 0) ELSE 0 END) AS returned_units,
      COUNT(DISTINCT CASE WHEN p.status_sewa = 'DIKEMBALIKAN' THEN p.id_pelanggan END) AS returned_customers,
      DATE_FORMAT(MIN(CASE WHEN p.status_sewa = 'DIKEMBALIKAN' THEN p.tanggal_ambil END), '%Y-%m-%d') AS min_pickup,
      DATE_FORMAT(MAX(CASE WHEN p.status_sewa = 'DIKEMBALIKAN' THEN p.tanggal_ambil END), '%Y-%m-%d') AS max_pickup,
      SUM(CASE WHEN p.status_sewa IN ('DISIAPKAN', 'DIAMBIL', 'DIKEMBALIKAN') THEN 1 ELSE 0 END) AS valid_count,
      SUM(CASE WHEN p.status_sewa IN ('DISIAPKAN', 'DIAMBIL', 'DIKEMBALIKAN') THEN p.total_biaya ELSE 0 END) AS valid_revenue,
      SUM(CASE WHEN p.status_sewa IN ('DISIAPKAN', 'DIAMBIL', 'DIKEMBALIKAN') THEN COALESCE(u.units, 0) ELSE 0 END) AS valid_units,
      COUNT(DISTINCT CASE WHEN p.status_sewa IN ('DISIAPKAN', 'DIAMBIL', 'DIKEMBALIKAN') THEN p.id_pelanggan END) AS valid_customers,
      SUM(CASE WHEN p.status_sewa = 'BATAL' THEN 1 ELSE 0 END) AS cancelled_count,
      SUM(CASE WHEN p.status_sewa = 'BATAL' THEN p.total_biaya ELSE 0 END) AS cancelled_value
    FROM pesanan p
    LEFT JOIN (
      SELECT id_pesanan, SUM(jumlah_sewa) AS units
      FROM item_pesanan
      GROUP BY id_pesanan
    ) u ON u.id_pesanan = p.id_pesanan
  `);

  const agg = orderAggRows?.[0];
  const returnedCount = Number(agg?.returned_count || 0);
  if (returnedCount <= 0) {
    return null;
  }

  const returnedRevenue = round2(agg.returned_revenue);
  const validCount = Number(agg.valid_count || 0);
  const validRevenue = round2(agg.valid_revenue);

  const [[topCatRows], [topItemRows]] = await Promise.all([
    pool.query(`
      SELECT k.nama_kategori, SUM(ip.subtotal) AS pendapatan
      FROM item_pesanan ip
      JOIN pesanan p ON p.id_pesanan = ip.id_pesanan
      JOIN alat a ON a.id_alat = ip.id_alat
      JOIN kategori k ON k.id_kategori = a.id_kategori
      WHERE p.status_sewa = 'DIKEMBALIKAN'
      GROUP BY k.id_kategori, k.nama_kategori
      ORDER BY pendapatan DESC, k.nama_kategori ASC
      LIMIT 1
    `),
    pool.query(`
      SELECT
        a.id_alat,
        a.nama_alat,
        SUM(ip.subtotal) AS pendapatan,
        SUM(ip.jumlah_sewa) AS unit_disewa
      FROM item_pesanan ip
      JOIN pesanan p ON p.id_pesanan = ip.id_pesanan
      JOIN alat a ON a.id_alat = ip.id_alat
      WHERE p.status_sewa = 'DIKEMBALIKAN'
      GROUP BY a.id_alat, a.nama_alat
      ORDER BY unit_disewa DESC, pendapatan DESC, a.id_alat ASC
      LIMIT 1
    `),
  ]);

  const topCat = topCatRows?.[0];
  const topItem = topItemRows?.[0];

  return {
    sumber_data: 'database',
    batas_historis: getJakartaTodayDate(),
    rentang_tanggal_ambil: {
      mulai: agg.min_pickup || getJakartaTodayDate(),
      akhir: agg.max_pickup || getJakartaTodayDate(),
    },
    dasar_rekap: 'pesanan DIKEMBALIKAN',
    pesanan_dikembalikan: {
      jumlah: returnedCount,
      pendapatan: returnedRevenue,
      unit_disewa: Number(agg.returned_units || 0),
      pelanggan_unik: Number(agg.returned_customers || 0),
      rata_nilai_pesanan: round2(returnedRevenue / returnedCount),
    },
    pesanan_sah_non_batal: {
      jumlah: validCount,
      pendapatan: validRevenue,
      unit_disewa: Number(agg.valid_units || 0),
      pelanggan_unik: Number(agg.valid_customers || 0),
      rata_nilai_pesanan: validCount > 0 ? round2(validRevenue / validCount) : 0,
    },
    pesanan_batal: {
      jumlah: Number(agg.cancelled_count || 0),
      nilai_dikeluarkan: round2(agg.cancelled_value),
    },
    kategori_teratas: topCat?.nama_kategori || 'Tenda',
    alat_teratas: {
      id_alat: topItem?.id_alat || 'TND-04',
      nama_alat: topItem?.nama_alat || 'Tenda Tendaki Borneo / Java 4',
      pendapatan: round2(topItem?.pendapatan),
      unit_disewa: Number(topItem?.unit_disewa || 0),
    },
  };
};

const fetchStockEfficiencyStats = async () => {
  const [rows] = await pool.query(`
    SELECT
      k.nama_kategori,
      COALESCE(SUM(a.total_stok), 0) AS total_stok,
      COALESCE(SUM(a.stok_kotor + a.stok_dicuci + a.stok_rusak + a.stok_diperbaiki), 0) AS maintenance_units,
      COALESCE(SUM(r.active_out), 0) AS active_out
    FROM alat a
    JOIN kategori k ON k.id_kategori = a.id_kategori
    LEFT JOIN (
      SELECT ip.id_alat, SUM(ip.jumlah_sewa) AS active_out
      FROM item_pesanan ip
      JOIN pesanan p ON p.id_pesanan = ip.id_pesanan
      WHERE p.status_sewa IN ('DISIAPKAN', 'DIAMBIL')
      GROUP BY ip.id_alat
    ) r ON r.id_alat = a.id_alat
    WHERE a.is_active = 1
    GROUP BY k.id_kategori, k.nama_kategori
  `);

  if (!Array.isArray(rows) || rows.length === 0) {
    return null;
  }

  let totalStock = 0;
  let totalOut = 0;
  let totalMaintenance = 0;
  let busiestCategory = null;
  let busiestRate = -1;

  for (const row of rows) {
    const catStock = Number(row.total_stok || 0);
    const catOut = Number(row.active_out || 0);
    const catMaint = Number(row.maintenance_units || 0);
    totalStock += catStock;
    totalOut += catOut;
    totalMaintenance += catMaint;

    const rate = catStock > 0 ? catOut / catStock : 0;
    if (catOut > 0 && rate > busiestRate) {
      busiestRate = rate;
      busiestCategory = {
        name: row.nama_kategori,
        out: catOut,
        total: catStock,
        pct: Math.round(rate * 100),
      };
    }
  }

  if (totalStock <= 0) {
    return null;
  }

  return {
    totalStock,
    totalOut,
    totalMaintenance,
    activeUtilPct: Math.round((totalOut / totalStock) * 1000) / 10,
    busiestCategory,
  };
};

const getBusinessInsights = async (periodQuery) => {
  const period = periodQuery || new Date().toISOString().slice(0, 7);

  const fileForecast = readDsJsonFile('forecast.json');
  const fileRevenueRecap = readDsJsonFile('ringkasan_rekap_pendapatan.json');

  let topItems = [];
  let originStats = [];
  let forecast = fileForecast;
  let revenueRecap = fileRevenueRecap;
  let stockStats = null;
  let dbFailed = false;

  try {
    // Ambil data agregasi riil dari TiDB untuk memperkaya & memutakhirkan insight Data Science
    const [periodTopItems] = await pool.query(
      `
        SELECT a.nama_alat, COUNT(ip.id_item) AS frekuensi, SUM(ip.jumlah_sewa) AS total_unit
        FROM item_pesanan ip
        JOIN pesanan p ON ip.id_pesanan = p.id_pesanan
        JOIN alat a ON ip.id_alat = a.id_alat
        WHERE p.status_sewa IN ('DISIAPKAN', 'DIAMBIL', 'DIKEMBALIKAN')
          AND DATE_FORMAT(p.tanggal_ambil, '%Y-%m') = ?
        GROUP BY ip.id_alat, a.nama_alat
        ORDER BY total_unit DESC
        LIMIT 3
      `,
      [period]
    );

    if (periodTopItems && periodTopItems.length > 0) {
      topItems = periodTopItems;
    } else {
      const [allTimeTopItems] = await pool.query(`
        SELECT a.nama_alat, COUNT(ip.id_item) AS frekuensi, SUM(ip.jumlah_sewa) AS total_unit
        FROM item_pesanan ip
        JOIN pesanan p ON ip.id_pesanan = p.id_pesanan
        JOIN alat a ON ip.id_alat = a.id_alat
        WHERE p.status_sewa IN ('DISIAPKAN', 'DIAMBIL', 'DIKEMBALIKAN')
        GROUP BY ip.id_alat, a.nama_alat
        ORDER BY total_unit DESC
        LIMIT 3
      `);
      topItems = allTimeTopItems || [];
    }

    const [originRows] = await pool.query(`
      SELECT asal_wilayah, COUNT(*) AS total
      FROM pelanggan
      GROUP BY asal_wilayah
    `);
    originStats = originRows || [];

    const [dbForecast, dbRecap, dbStockStats] = await Promise.all([
      fetchDbForecast(fileForecast),
      fetchDbRevenueRecap(),
      fetchStockEfficiencyStats(),
    ]);

    if (dbForecast) forecast = dbForecast;
    if (dbRecap) revenueRecap = dbRecap;
    if (dbStockStats) stockStats = dbStockStats;
  } catch (error) {
    dbFailed = true;
  }

  if (dbFailed && !forecast && !revenueRecap) {
    throw new AppError(
      503,
      'Layanan analitik dan rekomendasi Data Science sedang tidak dapat diakses. Silakan coba beberapa saat lagi.',
      'DATA_SCIENCE_UNAVAILABLE'
    );
  }

  let topItemName = revenueRecap?.alat_teratas?.nama_alat || 'Tenda Dome Kapasitas 4 Orang';
  if (topItems && topItems.length > 0) {
    topItemName = topItems[0].nama_alat;
  }

  let luarJogjaPercent = 62;
  const totalCustomers = originStats.reduce((acc, curr) => acc + Number(curr.total), 0);
  if (totalCustomers > 0) {
    const luarJogja = originStats.find((s) => s.asal_wilayah === 'LUAR_JOGJA');
    if (luarJogja) {
      luarJogjaPercent = Math.round((Number(luarJogja.total) / totalCustomers) * 100);
    }
  }

  const stockEfficiencyInsight = stockStats
    ? {
        category: 'STOCK_EFFICIENCY',
        title: 'Kesiapan & Utilisasi Armada Aktif',
        description: stockStats.busiestCategory
          ? `Saat ini ${stockStats.activeUtilPct}% armada (${stockStats.totalOut} dari ${stockStats.totalStock} unit aktif) sedang disiapkan atau disewa, dengan ${stockStats.totalMaintenance} unit dalam perawatan. Utilisasi tertinggi pada ${stockStats.busiestCategory.name} (${stockStats.busiestCategory.pct}%).`
          : `Saat ini ${stockStats.activeUtilPct}% armada (${stockStats.totalOut} dari ${stockStats.totalStock} unit aktif) sedang disiapkan atau disewa, dengan ${stockStats.totalMaintenance} unit dalam perawatan.`,
        recommendation:
          stockStats.totalMaintenance > 0
            ? `Prioritaskan penyelesaian cuci dan servis ${stockStats.totalMaintenance} unit perawatan agar kapasitas sewa kembali optimal.`
            : 'Seluruh unit perawatan bersih; pantau stok kategori terpadat untuk persiapan jadwal pengambilan berikutnya.',
      }
    : {
        category: 'STOCK_EFFICIENCY',
        title: 'Efisiensi Kapasitas Armada Sewa',
        description:
          'Pantau perbandingan unit siap sewa, unit sedang disiapkan/diambil, dan unit perawatan secara berkala.',
        recommendation:
          'Prioritaskan penyelesaian cuci dan servis sebelum puncak pengambilan akhir pekan.',
      };

  const insights = [
    {
      category: 'POPULAR_ITEMS',
      title: `${topItemName} Paling Diminati`,
      description: `Penyewaan ${topItemName} memiliki tingkat pemesanan unit sah tertinggi pada periode operasional toko.`,
      recommendation: `Pertimbangkan untuk menambah stok unit ${topItemName} menjelang musim liburan dan akhir pekan.`,
    },
    {
      category: 'CUSTOMER_DEMOGRAPHY',
      title: 'Porsi Pelanggan Luar Wilayah',
      description: `Sebanyak ${luarJogjaPercent}% penyewa terdaftar berdomisili dari kategori luar daerah.`,
      recommendation: 'Optimalkan promosi paket sewa 3H2M untuk mengakomodasi kebutuhan pendaki luar daerah.',
    },
    stockEfficiencyInsight,
  ];

  return {
    period,
    generated_at: new Date().toISOString(),
    data_source:
      revenueRecap?.sumber_data === 'database'
        ? 'database'
        : forecast?.sumber_data || revenueRecap?.sumber_data || 'database',
    insights,
    forecast,
    revenue_recap: revenueRecap,
  };
};

module.exports = {
  getBusinessInsights,
};
