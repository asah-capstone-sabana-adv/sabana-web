const { pool } = require('../config/database');
const { AppError } = require('../utils/response');
const { invalidateCatalogCache } = require('../utils/cache');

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
    id_pesanan: row.id_pesanan,
    sumber_pesanan: row.sumber_pesanan,
    status_sewa: row.status_sewa,
    nama_pelanggan: row.nama_pelanggan,
    no_whatsapp: row.no_whatsapp,
    asal_wilayah: row.asal_wilayah,
    tanggal_ambil: String(row.tanggal_ambil).slice(0, 10),
    tanggal_kembali: String(row.tanggal_kembali).slice(0, 10),
    total_biaya: Math.round(Number(row.total_biaya)),
    total_kuantitas: Number(row.total_quantity || 0),
    jumlah_item: Number(row.items_count || 0),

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
    SELECT
      COALESCE(SUM(CASE WHEN p.status_sewa = 'DIAMBIL' THEN ip.jumlah_sewa ELSE 0 END), 0) AS total_rented,
      COALESCE(SUM(CASE WHEN p.status_sewa = 'DISIAPKAN' THEN ip.jumlah_sewa ELSE 0 END), 0) AS total_prepared
    FROM item_pesanan ip
    JOIN pesanan p ON ip.id_pesanan = p.id_pesanan
    JOIN alat a ON ip.id_alat = a.id_alat
    WHERE p.status_sewa IN ('DIAMBIL', 'DISIAPKAN')
    ${hasActiveCol ? 'AND a.is_active = 1' : ''}
  `;
  const [rentedRows] = await pool.query(queryRented);
  const totalRented = Number(rentedRows[0]?.total_rented || 0);
  const totalPrepared = Number(rentedRows[0]?.total_prepared || 0);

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

  const actualReady = Math.max(0, Number(sums.ready) - totalRented - totalPrepared);

  return {
    total_assets: totalAssets,
    total_rented: totalRented,
    total_prepared: totalPrepared,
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
            id_alat: item.id_alat,
            nama_alat: item.nama_alat,
            kondisi: c.condition,
            jumlah: c.qty,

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
  READY: ['KOTOR', 'RUSAK'],
  KOTOR: ['DICUCI', 'AFKIR'],
  DICUCI: ['READY'],
  RUSAK: ['DIPERBAIKI', 'AFKIR'],
  DIPERBAIKI: ['READY'],
};

let historyTableReady = false;

const ensureStockHistoryTable = async () => {
  if (historyTableReady) return;
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS riwayat_kondisi_stok (
        id_riwayat INT AUTO_INCREMENT PRIMARY KEY,
        id_alat VARCHAR(20) NOT NULL,
        from_condition VARCHAR(20) NOT NULL,
        to_condition VARCHAR(20) NOT NULL,
        quantity INT NOT NULL,
        note VARCHAR(255) NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_riwayat_kondisi_alat (id_alat, created_at)
      )
    `);
    historyTableReady = true;
  } catch (e) {
    // Abaikan jika tidak memiliki izin DDL
  }
};

const transitionStockCondition = async ({ item_id, from_condition, to_condition, quantity, note }) => {
  const allowedTargets = VALID_CONDITION_TRANSITIONS[from_condition] || [];
  if (!allowedTargets.includes(to_condition)) {
    throw new AppError(
      422,
      `Perpindahan kondisi dari ${from_condition} ke ${to_condition} tidak diizinkan`,
      'INVALID_CONDITION_TRANSITION'
    );
  }

  await ensureStockHistoryTable();

  const colMap = {
    KOTOR: 'stok_kotor',
    DICUCI: 'stok_dicuci',
    RUSAK: 'stok_rusak',
    DIPERBAIKI: 'stok_diperbaiki',
    READY: 'stok_tersedia',
  };

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [rows] = await connection.query(
      'SELECT id_alat, total_stok, stok_tersedia, stok_kotor, stok_dicuci, stok_rusak, stok_diperbaiki FROM alat WHERE id_alat = ? LIMIT 1 FOR UPDATE',
      [item_id]
    );

    if (!rows || rows.length === 0) {
      throw new AppError(404, `Alat dengan kode ${item_id} tidak ditemukan`, 'NOT_FOUND');
    }

    const item = rows[0];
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

    if (to_condition === 'AFKIR') {
      const newTotalStock = Math.max(0, Number(item.total_stok) - quantity);
      await connection.query(
        `UPDATE alat SET ${fromCol} = ?, total_stok = ? WHERE id_alat = ?`,
        [newFromQty, newTotalStock, item_id]
      );
      newToQty = newTotalStock;
    } else if (to_condition === 'READY') {
      // stok_tersedia adalah GENERATED VIRTUAL COLUMN, cukup kurangi stok kondisi asal
      await connection.query(
        `UPDATE alat SET ${fromCol} = ? WHERE id_alat = ?`,
        [newFromQty, item_id]
      );
      const [updatedRows] = await connection.query(
        'SELECT stok_tersedia FROM alat WHERE id_alat = ? LIMIT 1',
        [item_id]
      );
      newToQty = Number(updatedRows[0].stok_tersedia);
    } else if (from_condition === 'READY') {
      // stok_tersedia adalah GENERATED VIRTUAL COLUMN, cukup tambah stok kondisi tujuan
      const toCol = colMap[to_condition];
      newToQty = Number(item[toCol]) + quantity;
      await connection.query(
        `UPDATE alat SET ${toCol} = ? WHERE id_alat = ?`,
        [newToQty, item_id]
      );
    } else {
      const toCol = colMap[to_condition];
      newToQty = Number(item[toCol]) + quantity;
      await connection.query(
        `UPDATE alat SET ${fromCol} = ?, ${toCol} = ? WHERE id_alat = ?`,
        [newFromQty, newToQty, item_id]
      );
    }

    if (historyTableReady) {
      await connection.query(
        `INSERT INTO riwayat_kondisi_stok (id_alat, from_condition, to_condition, quantity, note)
         VALUES (?, ?, ?, ?, ?)`,
        [item_id, from_condition, to_condition, quantity, note || null]
      );
    }

    await connection.commit();
    invalidateCatalogCache();

    return {
      item_id,
      from_condition,
      to_condition,
      quantity,
      new_from_quantity: newFromQty,
      new_to_quantity: newToQty,
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

const getStockConditionHistory = async ({ page = 1, limit = 20, item_id }) => {
  await ensureStockHistoryTable();

  if (!historyTableReady) {
    return {
      data: [],
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total_items: 0,
        total_pages: 1,
      },
    };
  }

  const pageNum = Math.max(1, Number(page));
  const limitNum = Math.max(1, Number(limit));
  const offset = (pageNum - 1) * limitNum;

  const whereClause = item_id ? 'WHERE r.id_alat = ?' : '';
  const filterParams = item_id ? [item_id] : [];

  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total FROM riwayat_kondisi_stok r ${whereClause}`,
    filterParams
  );
  const totalItems = Number(countRows[0]?.total || 0);

  const [rows] = await pool.query(
    `SELECT r.id_riwayat, r.id_alat, a.nama_alat, r.from_condition, r.to_condition, r.quantity, r.note, r.created_at
     FROM riwayat_kondisi_stok r
     LEFT JOIN alat a ON r.id_alat = a.id_alat
     ${whereClause}
     ORDER BY r.created_at DESC, r.id_riwayat DESC
     LIMIT ? OFFSET ?`,
    [...filterParams, limitNum, offset]
  );

  return {
    data: rows.map((r) => ({
      id: r.id_riwayat,
      item_id: r.id_alat,
      name: r.nama_alat || r.id_alat,
      from_condition: r.from_condition,
      to_condition: r.to_condition,
      quantity: Number(r.quantity),
      note: r.note || null,
      created_at: new Date(r.created_at).toISOString(),
    })),
    pagination: {
      page: pageNum,
      limit: limitNum,
      total_items: totalItems,
      total_pages: Math.ceil(totalItems / limitNum) || 1,
    },
  };
};

module.exports = {
  getDailyRecap,
  getStockSummary,
  getStockConditions,
  transitionStockCondition,
  getStockConditionHistory,
};
