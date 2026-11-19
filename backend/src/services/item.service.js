const { pool } = require('../config/database');
const { AppError } = require('../utils/response');

let columnsChecked = false;
let hasIsActiveColumn = false;
let hasCreatedAtColumn = false;
let hasUpdatedAtColumn = false;

const ensureTableColumns = async () => {
  if (columnsChecked) return;
  try {
    const [columns] = await pool.query('SHOW COLUMNS FROM alat');
    const colNames = columns.map((col) => col.Field.toLowerCase());
    hasIsActiveColumn = colNames.includes('is_active');
    hasCreatedAtColumn = colNames.includes('created_at');
    hasUpdatedAtColumn = colNames.includes('updated_at');

    if (!hasIsActiveColumn) {
      try {
        await pool.query('ALTER TABLE alat ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1');
        hasIsActiveColumn = true;
      } catch (e) {
        // Abaikan jika tidak memiliki izin DDL
      }
    }
    if (!hasCreatedAtColumn) {
      try {
        await pool.query('ALTER TABLE alat ADD COLUMN created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP');
        hasCreatedAtColumn = true;
      } catch (e) {}
    }
    if (!hasUpdatedAtColumn) {
      try {
        await pool.query('ALTER TABLE alat ADD COLUMN updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP');
        hasUpdatedAtColumn = true;
      } catch (e) {}
    }
    columnsChecked = true;
  } catch (err) {
    // Penanganan fallback saat tabel belum siap
  }
};

const formatItem = (row) => ({
  item_id: row.id_alat,
  name: row.nama_alat,
  category: row.nama_kategori,
  capacity: row.kapasitas_unit ?? null,
  price_per_day: Math.round(Number(row.harga_per_hari)),
  price_3day: row.harga_3hari !== null ? Math.round(Number(row.harga_3hari)) : null,
  total_stock: Number(row.total_stok),
  available_stock: Number(row.stok_tersedia !== undefined && row.stok_tersedia !== null ? row.stok_tersedia : row.total_stok),
  is_active: row.is_active !== undefined ? Boolean(row.is_active) : true,
  created_at: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
  updated_at: row.updated_at ? new Date(row.updated_at).toISOString() : new Date().toISOString(),
});

const getItemCategories = async () => {
  const query = 'SELECT id_kategori, nama_kategori FROM kategori ORDER BY id_kategori ASC';
  const [rows] = await pool.query(query);
  return rows.map((r) => r.nama_kategori);
};

const findOrCreateCategory = async (categoryName) => {
  const findQuery = 'SELECT id_kategori FROM kategori WHERE LOWER(nama_kategori) = LOWER(?) LIMIT 1';
  const [rows] = await pool.query(findQuery, [categoryName]);

  if (rows && rows.length > 0) {
    return rows[0].id_kategori;
  }

  const insertQuery = 'INSERT INTO kategori (nama_kategori) VALUES (?)';
  const [result] = await pool.query(insertQuery, [categoryName]);
  return result.insertId;
};

const generateNextItemId = async (categoryName) => {
  const prefix = categoryName.trim().substring(0, 3).toUpperCase();
  const query = 'SELECT id_alat FROM alat WHERE id_alat LIKE ? ORDER BY id_alat DESC LIMIT 1';
  const [rows] = await pool.query(query, [`${prefix}-%`]);

  if (!rows || rows.length === 0) {
    return `${prefix}-01`;
  }

  const lastId = rows[0].id_alat;
  const parts = lastId.split('-');
  const lastNumber = parseInt(parts[1], 10);
  const nextNum = isNaN(lastNumber) ? 1 : lastNumber + 1;
  const padded = String(nextNum).padStart(2, '0');
  return `${prefix}-${padded}`;
};

const getItems = async ({ page = 1, limit = 20, q, category, is_active }) => {
  await ensureTableColumns();

  const conditions = [];
  const params = [];

  if (category) {
    conditions.push('LOWER(k.nama_kategori) = LOWER(?)');
    params.push(category);
  }

  if (q) {
    conditions.push('(LOWER(a.nama_alat) LIKE LOWER(?) OR LOWER(a.id_alat) LIKE LOWER(?))');
    params.push(`%${q}%`, `%${q}%`);
  }

  if (hasIsActiveColumn && is_active !== undefined) {
    const activeVal = String(is_active) === 'true' ? 1 : 0;
    conditions.push('a.is_active = ?');
    params.push(activeVal);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const countQuery = `
    SELECT COUNT(*) AS total
    FROM alat a
    JOIN kategori k ON a.id_kategori = k.id_kategori
    ${whereClause}
  `;
  const [countRows] = await pool.query(countQuery, params);
  const totalItems = countRows[0].total;

  const offset = (page - 1) * limit;
  const selectQuery = `
    SELECT a.*, k.nama_kategori
    FROM alat a
    JOIN kategori k ON a.id_kategori = k.id_kategori
    ${whereClause}
    ORDER BY a.id_alat ASC
    LIMIT ? OFFSET ?
  `;
  const [items] = await pool.query(selectQuery, [...params, Number(limit), Number(offset)]);

  let catalogVersion = new Date().toISOString();
  if (hasUpdatedAtColumn) {
    const [versionRows] = await pool.query('SELECT MAX(updated_at) AS latest_update FROM alat');
    if (versionRows && versionRows[0].latest_update) {
      catalogVersion = new Date(versionRows[0].latest_update).toISOString();
    }
  }

  return {
    data: items.map(formatItem),
    pagination: {
      page: Number(page),
      limit: Number(limit),
      total_items: totalItems,
      total_pages: Math.ceil(totalItems / limit) || 1,
    },
    meta: {
      catalog_version: catalogVersion,
    },
  };
};

const getItemById = async (itemId) => {
  await ensureTableColumns();

  const query = `
    SELECT a.*, k.nama_kategori
    FROM alat a
    JOIN kategori k ON a.id_kategori = k.id_kategori
    WHERE a.id_alat = ?
    LIMIT 1
  `;
  const [rows] = await pool.query(query, [itemId]);

  if (!rows || rows.length === 0) {
    throw new AppError(404, `Alat dengan kode ${itemId} tidak ditemukan`, 'NOT_FOUND');
  }

  return formatItem(rows[0]);
};

const createItem = async (payload) => {
  await ensureTableColumns();

  const categoryId = await findOrCreateCategory(payload.category);

  let itemId = payload.item_id ? payload.item_id.trim() : null;

  if (itemId) {
    const [existing] = await pool.query('SELECT id_alat FROM alat WHERE id_alat = ? LIMIT 1', [itemId]);
    if (existing && existing.length > 0) {
      throw new AppError(409, `Alat dengan kode ${itemId} sudah ada`, 'ITEM_ALREADY_EXISTS');
    }
  } else {
    itemId = await generateNextItemId(payload.category);
  }

  const insertQuery = `
    INSERT INTO alat (id_alat, id_kategori, nama_alat, kapasitas_unit, harga_per_hari, harga_3hari, total_stok)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `;
  await pool.query(insertQuery, [
    itemId,
    categoryId,
    payload.name,
    payload.capacity || null,
    payload.price_per_day,
    payload.price_3day !== undefined ? payload.price_3day : null,
    payload.total_stock,
  ]);

  return getItemById(itemId);
};

const updateItem = async (itemId, payload) => {
  await ensureTableColumns();

  const [existingRows] = await pool.query(
    'SELECT stok_kotor, stok_dicuci, stok_rusak, stok_diperbaiki FROM alat WHERE id_alat = ? LIMIT 1',
    [itemId]
  );

  if (!existingRows || existingRows.length === 0) {
    throw new AppError(404, `Alat dengan kode ${itemId} tidak ditemukan`, 'NOT_FOUND');
  }

  const existing = existingRows[0];

  if (payload.total_stock !== undefined) {
    const notReady =
      Number(existing.stok_kotor) +
      Number(existing.stok_dicuci) +
      Number(existing.stok_rusak) +
      Number(existing.stok_diperbaiki);

    if (payload.total_stock < notReady) {
      const err = new AppError(
        422,
        'Total stok tidak boleh lebih kecil dari unit alat yang sedang dalam kondisi kotor/rusak/perbaikan',
        'VALIDATION_ERROR'
      );
      err.details = [
        {
          field: 'total_stock',
          code: 'OUT_OF_RANGE',
          message: `Total stok minimal adalah ${notReady} unit karena saat ini ada unit yang sedang tidak siap pakai`,
        },
      ];
      throw err;
    }
  }

  const updates = [];
  const params = [];

  if (payload.name !== undefined) {
    updates.push('nama_alat = ?');
    params.push(payload.name);
  }

  if (payload.category !== undefined) {
    const categoryId = await findOrCreateCategory(payload.category);
    updates.push('id_kategori = ?');
    params.push(categoryId);
  }

  if (payload.capacity !== undefined) {
    updates.push('kapasitas_unit = ?');
    params.push(payload.capacity);
  }

  if (payload.price_per_day !== undefined) {
    updates.push('harga_per_hari = ?');
    params.push(payload.price_per_day);
  }

  if (payload.price_3day !== undefined) {
    updates.push('harga_3hari = ?');
    params.push(payload.price_3day);
  }

  if (payload.total_stock !== undefined) {
    updates.push('total_stok = ?');
    params.push(payload.total_stock);
  }

  if (payload.is_active !== undefined && hasIsActiveColumn) {
    updates.push('is_active = ?');
    params.push(payload.is_active ? 1 : 0);
  }

  if (updates.length > 0) {
    const updateQuery = `UPDATE alat SET ${updates.join(', ')} WHERE id_alat = ?`;
    await pool.query(updateQuery, [...params, itemId]);
  }

  return getItemById(itemId);
};

const deleteItem = async (itemId) => {
  await ensureTableColumns();

  await getItemById(itemId);

  if (hasIsActiveColumn) {
    await pool.query('UPDATE alat SET is_active = 0 WHERE id_alat = ?', [itemId]);
  }

  return {
    item_id: itemId,
    is_active: false,
  };
};

module.exports = {
  getItemCategories,
  getItems,
  getItemById,
  createItem,
  updateItem,
  deleteItem,
};
