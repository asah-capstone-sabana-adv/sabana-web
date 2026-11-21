const { pool } = require('../config/database');

const calculateRentalDays = (pickupDateStr, returnDateStr) => {
  const p = new Date(`${String(pickupDateStr).slice(0, 10)}T00:00:00Z`);
  const r = new Date(`${String(returnDateStr).slice(0, 10)}T00:00:00Z`);
  const diffTime = r.getTime() - p.getTime();
  const diffDays = Math.round(diffTime / (1000 * 3600 * 24));
  return diffDays + 1;
};

const exportOrders = async ({ start_date, end_date }) => {
  const conditions = [];
  const params = [];

  if (start_date) {
    conditions.push('p.tanggal_booking >= ?');
    params.push(`${start_date} 00:00:00`);
  }

  if (end_date) {
    conditions.push('p.tanggal_booking <= ?');
    params.push(`${end_date} 23:59:59`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const orderQuery = `
    SELECT 
      p.id_pesanan,
      p.sumber_pesanan,
      p.status_sewa,
      p.tanggal_booking,
      p.tanggal_ambil,
      p.tanggal_kembali,
      p.total_biaya,
      p.metode_bayar,
      pel.asal_wilayah
    FROM pesanan p
    JOIN pelanggan pel ON p.id_pelanggan = pel.id_pelanggan
    ${whereClause}
    ORDER BY p.tanggal_booking ASC
  `;
  const [orders] = await pool.query(orderQuery, params);

  if (orders.length === 0) {
    return {
      data: [],
      meta: {
        total_records: 0,
        exported_at: new Date().toISOString(),
      },
    };
  }

  const orderIds = orders.map((o) => o.id_pesanan);
  const [items] = await pool.query(
    'SELECT id_pesanan, id_alat, ukuran, jumlah_sewa, subtotal FROM item_pesanan WHERE id_pesanan IN (?)',
    [orderIds]
  );

  const itemMap = new Map();
  items.forEach((item) => {
    if (!itemMap.has(item.id_pesanan)) {
      itemMap.set(item.id_pesanan, []);
    }
    itemMap.get(item.id_pesanan).push({
      id_alat: item.id_alat,
      ukuran: item.ukuran,
      jumlah_sewa: Number(item.jumlah_sewa),
      subtotal: Math.round(Number(item.subtotal)),

      item_id: item.id_alat,
      size: item.ukuran,
      quantity: Number(item.jumlah_sewa),
    });
  });

  const exportedData = orders.map((o) => ({
    id_pesanan: o.id_pesanan,
    sumber_pesanan: o.sumber_pesanan,
    status_sewa: o.status_sewa,
    asal_wilayah: o.asal_wilayah,
    metode_bayar: o.metode_bayar,
    tanggal_ambil: String(o.tanggal_ambil).slice(0, 10),
    tanggal_kembali: String(o.tanggal_kembali).slice(0, 10),
    total_biaya: Math.round(Number(o.total_biaya)),
    item_pesanan: itemMap.get(o.id_pesanan) || [],

    order_id: o.id_pesanan,
    source: o.sumber_pesanan,
    status: o.status_sewa,
    customer_origin: o.asal_wilayah,
    payment_method: o.metode_bayar,
    pickup_date: String(o.tanggal_ambil).slice(0, 10),
    return_date: String(o.tanggal_kembali).slice(0, 10),
    rental_days: calculateRentalDays(o.tanggal_ambil, o.tanggal_kembali),
    total_cost: Math.round(Number(o.total_biaya)),
    created_at: new Date(o.tanggal_booking).toISOString(),
    items: itemMap.get(o.id_pesanan) || [],
  }));

  return {
    data: exportedData,
    meta: {
      total_records: exportedData.length,
      exported_at: new Date().toISOString(),
    },
  };
};

module.exports = {
  exportOrders,
};
