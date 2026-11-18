const { pool } = require('../config/database');
const { AppError } = require('../utils/response');

const calculateRentalDays = (pickupDateStr, returnDateStr) => {
  const p = new Date(`${String(pickupDateStr).slice(0, 10)}T00:00:00Z`);
  const r = new Date(`${String(returnDateStr).slice(0, 10)}T00:00:00Z`);
  const diffTime = r.getTime() - p.getTime();
  const diffDays = Math.round(diffTime / (1000 * 3600 * 24));
  return diffDays + 1;
};

const calculateEstimate = async ({ pickup_date, return_date, items }) => {
  if (new Date(return_date) < new Date(pickup_date)) {
    const err = new AppError(422, 'Rentang tanggal sewa tidak logis', 'VALIDATION_ERROR');
    err.details = [
      {
        field: 'return_date',
        code: 'RETURN_BEFORE_PICKUP',
        message: 'Tanggal pengembalian tidak boleh lebih awal daripada tanggal pengambilan',
      },
    ];
    throw err;
  }

  const itemIds = [...new Set(items.map((i) => i.item_id))];
  const [dbItems] = await pool.query(
    'SELECT id_alat, nama_alat, harga_per_hari, harga_3hari FROM alat WHERE id_alat IN (?)',
    [itemIds]
  );

  const dbItemMap = new Map();
  dbItems.forEach((r) => dbItemMap.set(r.id_alat, r));

  const rentalDays = calculateRentalDays(pickup_date, return_date);

  let grandTotal = 0;
  const lines = items.map((item, idx) => {
    const dbItem = dbItemMap.get(item.item_id);
    if (!dbItem) {
      const err = new AppError(422, `Alat dengan kode ${item.item_id} tidak ditemukan`, 'VALIDATION_ERROR');
      err.details = [
        {
          field: `items[${idx}].item_id`,
          code: 'ITEM_NOT_FOUND',
          message: `Alat dengan kode ${item.item_id} tidak ditemukan`,
        },
      ];
      throw err;
    }

    const pricePerDay = Math.round(Number(dbItem.harga_per_hari));
    const price3Day = dbItem.harga_3hari !== null ? Math.round(Number(dbItem.harga_3hari)) : null;

    let unitPrice = 0;
    let rule = 'PAKET_2H1M';

    if (rentalDays <= 2) {
      unitPrice = pricePerDay;
      rule = 'PAKET_2H1M';
    } else if (rentalDays === 3) {
      if (price3Day !== null) {
        unitPrice = price3Day;
        rule = 'PAKET_3H2M';
      } else {
        unitPrice = Math.round(pricePerDay * 1.5);
        rule = 'RUMUS_HARI';
      }
    } else {
      unitPrice = Math.round((rentalDays / 2) * pricePerDay);
      rule = 'RUMUS_HARI';
    }

    const subtotal = unitPrice * item.quantity;
    grandTotal += subtotal;

    return {
      item_id: item.item_id,
      quantity: item.quantity,
      unit_price: unitPrice,
      rule,
      subtotal,
    };
  });

  return {
    is_estimate: true,
    rental_days: rentalDays,
    lines,
    total: grandTotal,
  };
};

module.exports = {
  calculateEstimate,
};
