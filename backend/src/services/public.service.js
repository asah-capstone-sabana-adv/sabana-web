const { pool } = require('../config/database');
const orderService = require('./order.service');
const telegramService = require('./telegram.service');

const getPublicItems = async ({ page = 1, limit = 20, category }) => {
  let hasActiveCol = false;
  try {
    const [cols] = await pool.query('SHOW COLUMNS FROM alat LIKE "is_active"');
    hasActiveCol = cols.length > 0;
  } catch (e) {}

  const conditions = [];
  const params = [];

  if (hasActiveCol) {
    conditions.push('a.is_active = 1');
  }

  if (category) {
    conditions.push('LOWER(k.nama_kategori) = LOWER(?)');
    params.push(category);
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
    SELECT 
      a.id_alat,
      a.id_kategori,
      a.nama_alat,
      a.gambar_url,
      k.nama_kategori,
      a.kapasitas_unit,
      a.harga_per_hari,
      a.harga_3hari,
      a.stok_tersedia,
      a.total_stok
    FROM alat a
    JOIN kategori k ON a.id_kategori = k.id_kategori
    ${whereClause}
    ORDER BY a.id_alat ASC
    LIMIT ? OFFSET ?
  `;
  const [items] = await pool.query(selectQuery, [...params, Number(limit), Number(offset)]);

  const data = items.map((r) => ({
    id_alat: r.id_alat,
    id_kategori: r.id_kategori,
    nama_alat: r.nama_alat,
    gambar_url: r.gambar_url || null,
    nama_kategori: r.nama_kategori,
    kapasitas_unit: r.kapasitas_unit || null,
    harga_per_hari: Math.round(Number(r.harga_per_hari)),
    harga_3hari: r.harga_3hari !== null ? Math.round(Number(r.harga_3hari)) : null,
    stok_tersedia: Number(r.stok_tersedia !== undefined && r.stok_tersedia !== null ? r.stok_tersedia : r.total_stok),
    total_stok: Number(r.total_stok),

    item_id: r.id_alat,
    name: r.nama_alat,
    image_url: r.gambar_url || null,
    category: r.nama_kategori,
    capacity: r.kapasitas_unit || null,
    price_per_day: Math.round(Number(r.harga_per_hari)),
    price_3day: r.harga_3hari !== null ? Math.round(Number(r.harga_3hari)) : null,
    available_stock: Number(r.stok_tersedia !== undefined && r.stok_tersedia !== null ? r.stok_tersedia : r.total_stok),
  }));

  return {
    data,
    pagination: {
      page: Number(page),
      limit: Number(limit),
      total_items: totalItems,
      total_pages: Math.ceil(totalItems / limit) || 1,
    },
  };
};

const createPublicOrder = async (payload) => {
  const fullOrder = await orderService.createOrder(
    {
      ...payload,
      source: 'KATALOG_ONLINE',
    },
    { username: 'pelanggan_online' }
  );

  // Kirim notifikasi Telegram secara non-blocking agar tidak menghambat respons pelanggan
  void telegramService.notifyNewPublicOrder(fullOrder);

  return {
    id_pesanan: fullOrder.id_pesanan || fullOrder.id,
    id: fullOrder.id,
    status_sewa: fullOrder.status_sewa || 'DIAJUKAN',
    status: 'DIAJUKAN',
  };
};

module.exports = {
  getPublicItems,
  createPublicOrder,
};
