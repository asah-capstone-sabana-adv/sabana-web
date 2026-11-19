const { pool } = require('../config/database');
const { AppError } = require('../utils/response');

const getJakartaTodayDate = () => {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
};

const formatRecapOrder = (row) => {
  const isOverdue =
    row.status_sewa === 'DIAMBIL' &&
    new Date().toISOString().slice(0, 10) > String(row.tanggal_kembali).slice(0, 10);

  return {
    id: row.id_pesanan,
    source: row.sumber_pesanan,
    status: row.status_sewa,
    customer_name: row.nama_pelanggan,
    customer_phone: row.no_whatsapp,
    customer_origin: row.asal_wilayah,
    pickup_date: String(row.tanggal_ambil).slice(0, 10),
    return_date: String(row.tanggal_kembali).slice(0, 10),
    total_quantity: Number(row.total_quantity || 0),
    items_count: Number(row.items_count || 0),
    total_cost: Math.round(Number(row.total_biaya)),
    is_overdue: isOverdue,
    created_at: new Date(row.tanggal_booking).toISOString(),
  };
};

const getDailyRecap = async (date) => {
  const targetDate = date || getJakartaTodayDate();

  const baseSelect = `
    SELECT 
      p.id_pesanan,
      p.sumber_pesanan,
      p.status_sewa,
      p.tanggal_booking,
      p.tanggal_ambil,
      p.tanggal_kembali,
      p.total_biaya,
      pel.nama_pelanggan,
      pel.no_whatsapp,
      pel.asal_wilayah,
      COALESCE(items_agg.total_quantity, 0) AS total_quantity,
      COALESCE(items_agg.items_count, 0) AS items_count
    FROM pesanan p
    JOIN pelanggan pel ON p.id_pelanggan = pel.id_pelanggan
    LEFT JOIN (
      SELECT id_pesanan, SUM(jumlah_sewa) AS total_quantity, COUNT(id_item) AS items_count
      FROM item_pesanan
      GROUP BY id_pesanan
    ) items_agg ON p.id_pesanan = items_agg.id_pesanan
  `;

  const queryDisiapkan = `
    ${baseSelect}
    WHERE p.tanggal_ambil = ? AND p.status_sewa IN ('DIAJUKAN', 'DISIAPKAN')
    ORDER BY p.tanggal_booking ASC
  `;
  const [disiapkanRows] = await pool.query(queryDisiapkan, [targetDate]);

  const queryDiambil = `
    ${baseSelect}
    WHERE p.tanggal_ambil = ? AND p.status_sewa IN ('DIAMBIL', 'DIKEMBALIKAN')
    ORDER BY p.tanggal_booking ASC
  `;
  const [diambilRows] = await pool.query(queryDiambil, [targetDate]);

  const queryDikembalikan = `
    ${baseSelect}
    WHERE p.tanggal_kembali = ? AND p.status_sewa IN ('DIAMBIL', 'DIKEMBALIKAN')
    ORDER BY p.tanggal_booking ASC
  `;
  const [dikembalikanRows] = await pool.query(queryDikembalikan, [targetDate]);

  const queryTerlambat = `
    ${baseSelect}
    WHERE p.tanggal_kembali < ? AND p.status_sewa = 'DIAMBIL'
    ORDER BY p.tanggal_kembali ASC
  `;
  const [terlambatRows] = await pool.query(queryTerlambat, [targetDate]);

  const disiapkan = disiapkanRows.map(formatRecapOrder);
  const diambil = diambilRows.map(formatRecapOrder);
  const dikembalikan = dikembalikanRows.map(formatRecapOrder);
  const terlambat = terlambatRows.map(formatRecapOrder);

  return {
    date: targetDate,
    summary: {
      total_disiapkan: disiapkan.length,
      total_diambil: diambil.length,
      total_dikembalikan: dikembalikan.length,
      total_terlambat: terlambat.length,
    },
    groups: {
      disiapkan,
      diambil,
      dikembalikan,
      terlambat,
    },
  };
};

const getStockSummary = async () => {
  let hasActiveCol = false;
  try {
    const [cols] = await pool.query('SHOW COLUMNS FROM alat LIKE "is_active"');
    hasActiveCol = cols.length > 0;
  } catch (e) {}

  const activeWhere = hasActiveCol ? 'WHERE is_active = 1' : '';

  const [assetRows] = await pool.query(`SELECT COALESCE(SUM(total_stok), 0) AS total_assets FROM alat ${activeWhere}`);
  const totalAssets = Number(assetRows[0].total_assets);

  const queryRented = `
    SELECT COALESCE(SUM(ip.jumlah_sewa), 0) AS total_rented
    FROM item_pesanan ip
    JOIN pesanan p ON ip.id_pesanan = p.id_pesanan
    WHERE p.status_sewa = 'DIAMBIL'
  `;
  const [rentedRows] = await pool.query(queryRented);
  const totalRented = Number(rentedRows[0].total_rented);

  const queryConditions = `
    SELECT 
      COALESCE(SUM(stok_tersedia), 0) AS ready,
      COALESCE(SUM(stok_kotor), 0) AS dirty,
      COALESCE(SUM(stok_dicuci), 0) AS in_washing,
      COALESCE(SUM(stok_rusak), 0) AS damaged,
      COALESCE(SUM(stok_diperbaiki), 0) AS in_repair
    FROM alat
    ${activeWhere}
  `;
  const [conditionRows] = await pool.query(queryConditions);
  const sums = conditionRows[0];

  const actualReady = Math.max(0, Number(sums.ready) - totalRented);

  return {
    total_assets: totalAssets,
    total_rented: totalRented,
    total_ready: actualReady,
    conditions: {
      ready: actualReady,
      dirty: Number(sums.dirty),
      in_washing: Number(sums.in_washing),
      damaged: Number(sums.damaged),
      in_repair: Number(sums.in_repair),
    },
  };
};

const getStockConditions = async ({ page = 1, limit = 20, item_id, condition }) => {
  let query = `
    SELECT id_alat, nama_alat, total_stok, stok_tersedia, stok_kotor, stok_dicuci, stok_rusak, stok_diperbaiki
    FROM alat
  `;
  const params = [];

  if (item_id) {
    query += ' WHERE id_alat = ?';
    params.push(item_id);
  }

  query += ' ORDER BY id_alat ASC';

  const [items] = await pool.query(query, params);

  const flatList = [];
  const nowIso = new Date().toISOString();

  items.forEach((item) => {
    const listConditions = [
      { condition: 'READY', qty: Number(item.stok_tersedia) },
      { condition: 'KOTOR', qty: Number(item.stok_kotor) },
      { condition: 'DICUCI', qty: Number(item.stok_dicuci) },
      { condition: 'RUSAK', qty: Number(item.stok_rusak) },
      { condition: 'DIPERBAIKI', qty: Number(item.stok_diperbaiki) },
    ];

    listConditions.forEach((c) => {
      if (c.qty > 0) {
        if (!condition || condition === c.condition) {
          flatList.push({
            item_id: item.id_alat,
            name: item.nama_alat,
            condition: c.condition,
            quantity: c.qty,
            updated_at: nowIso,
          });
        }
      }
    });
  });

  const totalItems = flatList.length;
  const startIndex = (page - 1) * limit;
  const paginatedData = flatList.slice(startIndex, startIndex + Number(limit));

  return {
    data: paginatedData,
    pagination: {
      page: Number(page),
      limit: Number(limit),
      total_items: totalItems,
      total_pages: Math.ceil(totalItems / limit) || 1,
    },
  };
};

const VALID_CONDITION_TRANSITIONS = {
  KOTOR: 'DICUCI',
  DICUCI: 'READY',
  RUSAK: 'DIPERBAIKI',
  DIPERBAIKI: 'READY',
};

const transitionStockCondition = async ({ item_id, from_condition, to_condition, quantity, note }) => {
  if (VALID_CONDITION_TRANSITIONS[from_condition] !== to_condition) {
    throw new AppError(
      422,
      `Perpindahan kondisi dari ${from_condition} ke ${to_condition} tidak diizinkan`,
      'INVALID_CONDITION_TRANSITION'
    );
  }

  const [rows] = await pool.query(
    'SELECT id_alat, stok_tersedia, stok_kotor, stok_dicuci, stok_rusak, stok_diperbaiki FROM alat WHERE id_alat = ? LIMIT 1',
    [item_id]
  );

  if (!rows || rows.length === 0) {
    throw new AppError(404, `Alat dengan kode ${item_id} tidak ditemukan`, 'NOT_FOUND');
  }

  const item = rows[0];

  const colMap = {
    KOTOR: 'stok_kotor',
    DICUCI: 'stok_dicuci',
    RUSAK: 'stok_rusak',
    DIPERBAIKI: 'stok_diperbaiki',
    READY: 'stok_tersedia',
  };

  const fromCol = colMap[from_condition];
  const currentFromQty = Number(item[fromCol]);

  if (currentFromQty < quantity) {
    throw new AppError(
      422,
      `Jumlah unit kondisi ${from_condition} (${currentFromQty}) tidak mencukupi untuk dipindahkan sebesar ${quantity}`,
      'INSUFFICIENT_STOCK_FOR_TRANSITION'
    );
  }

  const newFromQty = currentFromQty - quantity;
  let newToQty = 0;

  if (to_condition === 'READY') {
    // Pengurangan stok tidak siap pakai otomatis menaikkan stok_tersedia
    await pool.query(`UPDATE alat SET ${fromCol} = ? WHERE id_alat = ?`, [newFromQty, item_id]);
    const [updatedRows] = await pool.query('SELECT stok_tersedia FROM alat WHERE id_alat = ?', [item_id]);
    newToQty = Number(updatedRows[0].stok_tersedia);
  } else {
    const toCol = colMap[to_condition];
    newToQty = Number(item[toCol]) + quantity;
    await pool.query(
      `UPDATE alat SET ${fromCol} = ?, ${toCol} = ? WHERE id_alat = ?`,
      [newFromQty, newToQty, item_id]
    );
  }

  return {
    item_id,
    from_condition,
    to_condition,
    quantity,
    new_from_quantity: newFromQty,
    new_to_quantity: newToQty,
  };
};

module.exports = {
  getDailyRecap,
  getStockSummary,
  getStockConditions,
  transitionStockCondition,
};
