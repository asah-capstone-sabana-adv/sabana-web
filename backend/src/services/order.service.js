const { pool } = require('../config/database');
const { AppError } = require('../utils/response');
const { invalidateCatalogCache, invalidateInsightCache } = require('../utils/cache');

let tablesInitialized = false;

const initOrderSupportTables = async () => {
  if (tablesInitialized) return;
  try {
    // Siapkan tabel riwayat status pesanan jika belum tersedia
    await pool.query(`
      CREATE TABLE IF NOT EXISTS riwayat_status (
        id_riwayat INT NOT NULL AUTO_INCREMENT,
        id_pesanan VARCHAR(30) NOT NULL,
        status VARCHAR(20) NOT NULL,
        changed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        changed_by VARCHAR(50) DEFAULT 'pegawai1',
        note VARCHAR(255) DEFAULT NULL,
        PRIMARY KEY (id_riwayat),
        KEY fk_riwayat_pesanan (id_pesanan)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
    `);

    // Pastikan kolom catatan ada pada pesanan
    try {
      const [cols] = await pool.query('SHOW COLUMNS FROM pesanan LIKE "catatan"');
      if (cols.length === 0) {
        await pool.query('ALTER TABLE pesanan ADD COLUMN catatan TEXT NULL');
      }
    } catch (e) {}

    // Pastikan kolom catatan ada pada item_pesanan
    try {
      const [itemCols] = await pool.query('SHOW COLUMNS FROM item_pesanan LIKE "catatan"');
      if (itemCols.length === 0) {
        await pool.query('ALTER TABLE item_pesanan ADD COLUMN catatan VARCHAR(150) NULL');
      }
    } catch (e) {}

    tablesInitialized = true;
  } catch (err) {
    // Abaikan jika tabel atau skema telah siap
  }
};

const calculateRentalDays = (pickupDateStr, returnDateStr) => {
  const p = new Date(`${String(pickupDateStr).slice(0, 10)}T00:00:00Z`);
  const r = new Date(`${String(returnDateStr).slice(0, 10)}T00:00:00Z`);
  const diffTime = r.getTime() - p.getTime();
  const diffDays = Math.round(diffTime / (1000 * 3600 * 24));
  return diffDays + 1;
};

const calculateItemSubtotal = (pricePerDay, price3Day, rentalDays, quantity) => {
  let unitPrice = 0;
  if (rentalDays <= 2) {
    unitPrice = Math.round(Number(pricePerDay));
  } else if (rentalDays === 3) {
    unitPrice =
      price3Day !== null && price3Day !== undefined
        ? Math.round(Number(price3Day))
        : Math.round(Number(pricePerDay) * 1.5);
  } else {
    unitPrice = Math.round((rentalDays / 2) * Number(pricePerDay));
  }
  return unitPrice * quantity;
};

const getJakartaTodayDate = (now = new Date()) => {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
};

const isOrderOverdue = (order, now = new Date()) => {
  if (order.status_sewa !== 'DIAMBIL') return false;
  const today = getJakartaTodayDate(now);
  const returnDate = String(order.tanggal_kembali).slice(0, 10);
  return today > returnDate;
};

const findOrCreateCustomer = async (connection, { name, phone, origin = 'JOGJA' }) => {
  const [existing] = await connection.query(
    'SELECT id_pelanggan, nama_pelanggan FROM pelanggan WHERE no_whatsapp = ? LIMIT 1',
    [phone]
  );

  if (existing && existing.length > 0) {
    const customerId = existing[0].id_pelanggan;
    await connection.query(
      'UPDATE pelanggan SET nama_pelanggan = ?, asal_wilayah = ? WHERE id_pelanggan = ?',
      [name, origin, customerId]
    );
    return customerId;
  }

  const [lastCust] = await connection.query(
    'SELECT id_pelanggan FROM pelanggan WHERE id_pelanggan LIKE "CUST-%" ORDER BY id_pelanggan DESC LIMIT 1'
  );

  let nextNum = 1;
  if (lastCust && lastCust.length > 0) {
    const parts = lastCust[0].id_pelanggan.split('-');
    const parsed = parseInt(parts[1], 10);
    if (!isNaN(parsed)) nextNum = parsed + 1;
  }

  const newCustId = `CUST-${String(nextNum).padStart(4, '0')}`;
  await connection.query(
    'INSERT INTO pelanggan (id_pelanggan, nama_pelanggan, no_whatsapp, asal_wilayah) VALUES (?, ?, ?, ?)',
    [newCustId, name, phone, origin]
  );

  return newCustId;
};

const generateOrderId = async (connection, pickupDateStr) => {
  const d = new Date(pickupDateStr);
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const prefix = `ORD-${year}${month}`;

  const [lastOrder] = await connection.query(
    'SELECT id_pesanan FROM pesanan WHERE id_pesanan LIKE ? ORDER BY id_pesanan DESC LIMIT 1',
    [`${prefix}-%`]
  );

  let nextNum = 1;
  if (lastOrder && lastOrder.length > 0) {
    const parts = lastOrder[0].id_pesanan.split('-');
    const parsed = parseInt(parts[2], 10);
    if (!isNaN(parsed)) nextNum = parsed + 1;
  }

  return `${prefix}-${String(nextNum).padStart(4, '0')}`;
};

const validateOrderItemsAndDates = async (connection, pickupDate, returnDate, items) => {
  if (new Date(returnDate) < new Date(pickupDate)) {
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

  const seenLines = new Set();
  items.forEach((item, idx) => {
    const lineKey = `${item.item_id}_${item.size || 'ALL'}`;
    if (seenLines.has(lineKey)) {
      const err = new AppError(422, 'Terdapat item duplikat pada baris pesanan', 'VALIDATION_ERROR');
      err.details = [
        {
          field: `items[${idx}]`,
          code: 'DUPLICATE_LINE',
          message: `Kombinasi alat ${item.item_id} dengan ukuran ${item.size || 'ALL'} sudah ada pada baris sebelumnya`,
        },
      ];
      throw err;
    }
    seenLines.add(lineKey);
  });

  const itemIds = [...new Set(items.map((i) => i.item_id))];
  const [dbItems] = await connection.query(
    `SELECT id_alat, nama_alat, harga_per_hari, harga_3hari, total_stok, is_active
     FROM alat WHERE id_alat IN (?)`,
    [itemIds]
  );

  const dbItemMap = new Map();
  dbItems.forEach((row) => dbItemMap.set(row.id_alat, row));

  items.forEach((item, idx) => {
    const dbItem = dbItemMap.get(item.item_id);
    if (!dbItem) {
      const err = new AppError(422, 'Alat tidak dapat disewa karena tidak aktif', 'VALIDATION_ERROR');
      err.details = [
        {
          field: `items[${idx}].item_id`,
          code: 'ITEM_INACTIVE',
          message: `Alat dengan kode ${item.item_id} tidak ditemukan`,
        },
      ];
      throw err;
    }
    if (dbItem.is_active === 0 || dbItem.is_active === false) {
      const err = new AppError(422, 'Alat tidak dapat disewa karena tidak aktif', 'VALIDATION_ERROR');
      err.details = [
        {
          field: `items[${idx}].item_id`,
          code: 'ITEM_INACTIVE',
          message: `Alat dengan kode ${item.item_id} sedang dinonaktifkan dari katalog`,
        },
      ];
      throw err;
    }
  });

  return dbItemMap;
};

const resolveChangedBy = (user) => {
  const raw =
    user?.username ||
    user?.email ||
    (user?.id !== undefined && user?.id !== null ? String(user.id) : 'pegawai1');
  return String(raw).trim().slice(0, 50) || 'pegawai1';
};

const getOrders = async ({
  page = 1,
  limit = 20,
  q,
  status,
  source,
  start_date,
  end_date,
  is_overdue,
  include_details,
}) => {
  await initOrderSupportTables();

  const conditions = [];
  const params = [];

  if (status) {
    conditions.push('p.status_sewa = ?');
    params.push(status);
  }

  if (source) {
    conditions.push('p.sumber_pesanan = ?');
    params.push(source);
  }

  if (start_date) {
    conditions.push('p.tanggal_ambil >= ?');
    params.push(start_date);
  }

  if (end_date) {
    conditions.push('p.tanggal_kembali <= ?');
    params.push(end_date);
  }

  if (q) {
    conditions.push(
      '(LOWER(p.id_pesanan) LIKE LOWER(?) OR LOWER(pel.nama_pelanggan) LIKE LOWER(?) OR pel.no_whatsapp LIKE ?)'
    );
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }

  if (is_overdue !== undefined) {
    const overdueBool = String(is_overdue) === 'true';
    const todayJakarta = getJakartaTodayDate();
    if (overdueBool) {
      conditions.push('p.status_sewa = "DIAMBIL" AND p.tanggal_kembali < ?');
      params.push(todayJakarta);
    } else {
      conditions.push('NOT (p.status_sewa = "DIAMBIL" AND p.tanggal_kembali < ?)');
      params.push(todayJakarta);
    }
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const countQuery = `
    SELECT COUNT(*) AS total
    FROM pesanan p
    JOIN pelanggan pel ON p.id_pelanggan = pel.id_pelanggan
    ${whereClause}
  `;
  const [countRows] = await pool.query(countQuery, params);
  const totalItems = countRows[0].total;

  const offset = (page - 1) * limit;
  const selectQuery = `
    SELECT 
      p.id_pesanan,
      p.id_pelanggan,
      p.sumber_pesanan,
      p.status_sewa,
      p.tanggal_booking,
      p.tanggal_ambil,
      p.tanggal_kembali,
      p.total_biaya,
      p.metode_bayar,
      p.catatan,
      pel.nama_pelanggan,
      pel.no_whatsapp,
      pel.asal_wilayah,
      COALESCE(items_agg.total_quantity, 0) AS total_quantity,
      COALESCE(items_agg.items_count, 0) AS items_count,
      status_agg.last_changed_at
    FROM pesanan p
    JOIN pelanggan pel ON p.id_pelanggan = pel.id_pelanggan
    LEFT JOIN (
      SELECT id_pesanan, SUM(jumlah_sewa) AS total_quantity, COUNT(id_item) AS items_count
      FROM item_pesanan
      GROUP BY id_pesanan
    ) items_agg ON p.id_pesanan = items_agg.id_pesanan
    LEFT JOIN (
      SELECT id_pesanan, MAX(changed_at) AS last_changed_at
      FROM riwayat_status
      GROUP BY id_pesanan
    ) status_agg ON p.id_pesanan = status_agg.id_pesanan
    ${whereClause}
    ORDER BY COALESCE(status_agg.last_changed_at, p.tanggal_booking) DESC, p.tanggal_booking DESC
    LIMIT ? OFFSET ?
  `;
  const [rows] = await pool.query(selectQuery, [...params, Number(limit), Number(offset)]);

  const includeDetails = String(include_details) === 'true';

  const itemsByOrder = new Map();
  const collateralByOrder = new Map();
  const historyByOrder = new Map();

  if (includeDetails && rows.length > 0) {
    const orderIds = rows.map((r) => r.id_pesanan);

    const [[allItems], [allCollaterals], [allHistories]] = await Promise.all([
      pool.query(
        `SELECT ip.id_item, ip.id_pesanan, ip.id_alat, ip.ukuran, ip.jumlah_sewa, ip.subtotal, ip.catatan, a.nama_alat
         FROM item_pesanan ip
         JOIN alat a ON ip.id_alat = a.id_alat
         WHERE ip.id_pesanan IN (?)
         ORDER BY ip.id_item ASC`,
        [orderIds]
      ),
      pool.query(
        'SELECT id_pesanan, jenis_identitas, status_titip, catatan_verifikasi FROM jaminan WHERE id_pesanan IN (?)',
        [orderIds]
      ),
      pool.query(
        'SELECT id_pesanan, status, changed_at, changed_by, note FROM riwayat_status WHERE id_pesanan IN (?) ORDER BY id_riwayat ASC',
        [orderIds]
      ),
    ]);

    allItems.forEach((item) => {
      const list = itemsByOrder.get(item.id_pesanan) || [];
      list.push({
        id_item: item.id_item,
        id_pesanan: item.id_pesanan,
        id_alat: item.id_alat,
        nama_alat: item.nama_alat,
        ukuran: item.ukuran,
        jumlah_sewa: Number(item.jumlah_sewa),
        subtotal: Math.round(Number(item.subtotal)),
        catatan: item.catatan || null,
        id: item.id_item,
        item_id: item.id_alat,
        item_name: item.nama_alat,
        size: item.ukuran,
        quantity: Number(item.jumlah_sewa),
        note: item.catatan || null,
      });
      itemsByOrder.set(item.id_pesanan, list);
    });

    allCollaterals.forEach((col) => {
      collateralByOrder.set(col.id_pesanan, {
        type: col.jenis_identitas,
        status: col.status_titip,
        note: col.catatan_verifikasi || null,
      });
    });

    allHistories.forEach((h) => {
      const list = historyByOrder.get(h.id_pesanan) || [];
      list.push({
        status: h.status,
        changed_at: new Date(h.changed_at).toISOString(),
        changed_by: h.changed_by,
        note: h.note,
      });
      historyByOrder.set(h.id_pesanan, list);
    });
  }

  const data = rows.map((r) => {
    const base = {
      id_pesanan: r.id_pesanan,
      id_pelanggan: r.id_pelanggan,
      nama_pelanggan: r.nama_pelanggan,
      no_whatsapp: r.no_whatsapp,
      asal_wilayah: r.asal_wilayah,
      sumber_pesanan: r.sumber_pesanan,
      status_sewa: r.status_sewa,
      tanggal_booking: new Date(r.tanggal_booking).toISOString(),
      tanggal_ambil: String(r.tanggal_ambil).slice(0, 10),
      tanggal_kembali: String(r.tanggal_kembali).slice(0, 10),
      total_biaya: Math.round(Number(r.total_biaya)),
      total_kuantitas: Number(r.total_quantity),
      jumlah_item: Number(r.items_count),

      id: r.id_pesanan,
      source: r.sumber_pesanan,
      status: r.status_sewa,
      customer_name: r.nama_pelanggan,
      customer_phone: r.no_whatsapp,
      customer_origin: r.asal_wilayah,
      pickup_date: String(r.tanggal_ambil).slice(0, 10),
      return_date: String(r.tanggal_kembali).slice(0, 10),
      total_quantity: Number(r.total_quantity),
      items_count: Number(r.items_count),
      total_cost: Math.round(Number(r.total_biaya)),
      is_overdue: isOrderOverdue(r),
      created_at: new Date(r.tanggal_booking).toISOString(),
    };

    if (!includeDetails) {
      return base;
    }

    const items = itemsByOrder.get(r.id_pesanan) || [];
    const collateral = collateralByOrder.get(r.id_pesanan);
    const history = historyByOrder.get(r.id_pesanan) || [
      {
        status: r.status_sewa,
        changed_at: new Date(r.tanggal_booking).toISOString(),
        changed_by: 'pegawai1',
        note: 'Pesanan terdaftar pada sistem',
      },
    ];

    return {
      ...base,
      customer_id: r.id_pelanggan,
      rental_days: calculateRentalDays(r.tanggal_ambil, r.tanggal_kembali),
      metode_bayar: r.metode_bayar,
      payment_method: r.metode_bayar,
      catatan: r.catatan || null,
      notes: r.catatan || null,
      item_pesanan: items,
      items,
      jaminan: collateral,
      collateral,
      riwayat_status: history,
      status_history: history,
    };
  });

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

const getOrderById = async (orderId) => {
  await initOrderSupportTables();

  const queryOrder = `
    SELECT 
      p.*,
      pel.nama_pelanggan,
      pel.no_whatsapp,
      pel.asal_wilayah
    FROM pesanan p
    JOIN pelanggan pel ON p.id_pelanggan = pel.id_pelanggan
    WHERE p.id_pesanan = ?
    LIMIT 1
  `;
  const [orderRows] = await pool.query(queryOrder, [orderId]);

  if (!orderRows || orderRows.length === 0) {
    throw new AppError(404, `Pesanan dengan ID ${orderId} tidak ditemukan`, 'NOT_FOUND');
  }

  const order = orderRows[0];

  const queryItems = `
    SELECT 
      ip.id_item,
      ip.id_alat,
      ip.ukuran,
      ip.jumlah_sewa,
      ip.subtotal,
      ip.catatan,
      a.nama_alat
    FROM item_pesanan ip
    JOIN alat a ON ip.id_alat = a.id_alat
    WHERE ip.id_pesanan = ?
    ORDER BY ip.id_item ASC
  `;
  const [itemRows] = await pool.query(queryItems, [orderId]);

  const [collateralRows] = await pool.query(
    'SELECT jenis_identitas, status_titip, catatan_verifikasi FROM jaminan WHERE id_pesanan = ? LIMIT 1',
    [orderId]
  );

  const [historyRows] = await pool.query(
    'SELECT status, changed_at, changed_by, note FROM riwayat_status WHERE id_pesanan = ? ORDER BY id_riwayat ASC',
    [orderId]
  );

  let statusHistory = historyRows.map((h) => ({
    status: h.status,
    changed_at: new Date(h.changed_at).toISOString(),
    changed_by: h.changed_by,
    note: h.note,
  }));

  if (statusHistory.length === 0) {
    statusHistory = [
      {
        status: order.status_sewa,
        changed_at: new Date(order.tanggal_booking).toISOString(),
        changed_by: 'pegawai1',
        note: 'Pesanan terdaftar pada sistem',
      },
    ];
  }

  let collateralData = undefined;
  if (collateralRows && collateralRows.length > 0) {
    collateralData = {
      type: collateralRows[0].jenis_identitas,
      status: collateralRows[0].status_titip,
      note: collateralRows[0].catatan_verifikasi || null,
    };
  }

  const rentalDays = calculateRentalDays(order.tanggal_ambil, order.tanggal_kembali);

  const items = itemRows.map((item) => ({
    id_item: item.id_item,
    id_pesanan: orderId,
    id_alat: item.id_alat,
    nama_alat: item.nama_alat,
    ukuran: item.ukuran,
    jumlah_sewa: Number(item.jumlah_sewa),
    subtotal: Math.round(Number(item.subtotal)),
    catatan: item.catatan || null,

    id: item.id_item,
    item_id: item.id_alat,
    item_name: item.nama_alat,
    size: item.ukuran,
    quantity: Number(item.jumlah_sewa),
    note: item.catatan || null,
  }));

  return {
    id_pesanan: order.id_pesanan,
    id_pelanggan: order.id_pelanggan,
    nama_pelanggan: order.nama_pelanggan,
    no_whatsapp: order.no_whatsapp,
    asal_wilayah: order.asal_wilayah,
    sumber_pesanan: order.sumber_pesanan,
    status_sewa: order.status_sewa,
    tanggal_booking: new Date(order.tanggal_booking).toISOString(),
    tanggal_ambil: String(order.tanggal_ambil).slice(0, 10),
    tanggal_kembali: String(order.tanggal_kembali).slice(0, 10),
    rental_days: rentalDays,
    total_biaya: Math.round(Number(order.total_biaya)),
    metode_bayar: order.metode_bayar,
    catatan: order.catatan || null,
    item_pesanan: items,
    jaminan: collateralData,
    riwayat_status: statusHistory,

    id: order.id_pesanan,
    customer_id: order.id_pelanggan,
    customer_name: order.nama_pelanggan,
    customer_phone: order.no_whatsapp,
    customer_origin: order.asal_wilayah,
    source: order.sumber_pesanan,
    status: order.status_sewa,
    pickup_date: String(order.tanggal_ambil).slice(0, 10),
    return_date: String(order.tanggal_kembali).slice(0, 10),
    payment_method: order.metode_bayar,
    total_cost: Math.round(Number(order.total_biaya)),
    items,
    notes: order.catatan || null,
    collateral: collateralData,
    is_overdue: isOrderOverdue(order),
    status_history: statusHistory,
    created_at: new Date(order.tanggal_booking).toISOString(),
    updated_at: statusHistory[statusHistory.length - 1].changed_at,
  };
};

const createOrder = async (payload, user = {}) => {
  await initOrderSupportTables();

  const inputItems = payload.items || payload.item_pesanan || [];
  const normalizedItems = inputItems.map((i) => ({
    item_id: i.id_alat || i.item_id,
    id_alat: i.id_alat || i.item_id,
    quantity: Number(i.jumlah_sewa !== undefined ? i.jumlah_sewa : i.quantity),
    size: i.ukuran || i.size || 'ALL',
    note: i.catatan !== undefined ? i.catatan : (i.note || null),
  }));

  const customerName = payload.nama_pelanggan || payload.customer_name;
  const customerPhone = payload.no_whatsapp || payload.customer_phone;
  const customerOrigin = payload.asal_wilayah || payload.customer_origin || 'JOGJA';
  const pickupDate = payload.tanggal_ambil || payload.pickup_date;
  const returnDate = payload.tanggal_kembali || payload.return_date;
  const source = payload.sumber_pesanan || payload.source;
  const paymentMethod = payload.metode_bayar || payload.payment_method;
  const notes = payload.catatan !== undefined ? payload.catatan : payload.notes;

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const dbItemMap = await validateOrderItemsAndDates(
      connection,
      pickupDate,
      returnDate,
      normalizedItems
    );

    const rentalDays = calculateRentalDays(pickupDate, returnDate);

    let totalCost = 0;
    const computedItems = normalizedItems.map((item) => {
      const dbItem = dbItemMap.get(item.item_id);
      const subtotal = calculateItemSubtotal(
        dbItem.harga_per_hari,
        dbItem.harga_3hari,
        rentalDays,
        item.quantity
      );
      totalCost += subtotal;
      return {
        ...item,
        subtotal,
      };
    });

    const customerId = await findOrCreateCustomer(connection, {
      name: customerName,
      phone: customerPhone,
      origin: customerOrigin,
    });

    const orderId = await generateOrderId(connection, pickupDate);

    await connection.query(
      `INSERT INTO pesanan (
        id_pesanan, id_pelanggan, sumber_pesanan, tanggal_booking,
        tanggal_ambil, tanggal_kembali, total_biaya, metode_bayar,
        status_sewa, catatan
      ) VALUES (?, ?, ?, NOW(), ?, ?, ?, ?, 'DIAJUKAN', ?)`,
      [
        orderId,
        customerId,
        source,
        pickupDate,
        returnDate,
        totalCost,
        paymentMethod,
        notes || null,
      ]
    );

    for (const item of computedItems) {
      await connection.query(
        `INSERT INTO item_pesanan (
          id_pesanan, id_alat, jumlah_sewa, ukuran, subtotal, catatan
        ) VALUES (?, ?, ?, ?, ?, ?)`,
        [
          orderId,
          item.item_id,
          item.quantity,
          item.size || 'ALL',
          item.subtotal,
          item.note || null,
        ]
      );
    }

    const changedBy = resolveChangedBy(user);
    const initNote =
      source === 'OFFLINE_WALKIN'
        ? 'Pesanan dibuat via walk-in'
        : 'Pesanan dibuat via draf chat AI';

    await connection.query(
      'INSERT INTO riwayat_status (id_pesanan, status, changed_by, note) VALUES (?, "DIAJUKAN", ?, ?)',
      [orderId, changedBy, initNote]
    );

    await connection.commit();
    invalidateCatalogCache();
    invalidateInsightCache();
    return getOrderById(orderId);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

const updateOrder = async (orderId, payload) => {
  await initOrderSupportTables();

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [orderRows] = await connection.query(
      'SELECT * FROM pesanan WHERE id_pesanan = ? LIMIT 1',
      [orderId]
    );

    if (!orderRows || orderRows.length === 0) {
      throw new AppError(404, `Pesanan dengan ID ${orderId} tidak ditemukan`, 'NOT_FOUND');
    }

    const currentOrder = orderRows[0];
    if (currentOrder.status_sewa !== 'DIAJUKAN') {
      throw new AppError(
        409,
        'Koreksi data pesanan hanya diperbolehkan saat pesanan berstatus DIAJUKAN',
        'ORDER_NOT_EDITABLE'
      );
    }

    const pickupDate = payload.pickup_date || currentOrder.tanggal_ambil;
    const returnDate = payload.return_date || currentOrder.tanggal_kembali;

    let itemsToProcess = payload.items;
    if (!itemsToProcess) {
      const [existingItems] = await connection.query(
        'SELECT id_alat AS item_id, ukuran AS size, jumlah_sewa AS quantity, catatan AS note FROM item_pesanan WHERE id_pesanan = ?',
        [orderId]
      );
      itemsToProcess = existingItems;
    }

    const dbItemMap = await validateOrderItemsAndDates(
      connection,
      pickupDate,
      returnDate,
      itemsToProcess
    );

    const rentalDays = calculateRentalDays(pickupDate, returnDate);

    let totalCost = 0;
    const computedItems = itemsToProcess.map((item) => {
      const dbItem = dbItemMap.get(item.item_id);
      const subtotal = calculateItemSubtotal(
        dbItem.harga_per_hari,
        dbItem.harga_3hari,
        rentalDays,
        item.quantity
      );
      totalCost += subtotal;
      return {
        ...item,
        subtotal,
      };
    });

    if (payload.customer_name || payload.customer_phone || payload.customer_origin) {
      const [custRows] = await connection.query(
        'SELECT * FROM pelanggan WHERE id_pelanggan = ?',
        [currentOrder.id_pelanggan]
      );
      if (custRows.length > 0) {
        const cust = custRows[0];
        await connection.query(
          'UPDATE pelanggan SET nama_pelanggan = ?, no_whatsapp = ?, asal_wilayah = ? WHERE id_pelanggan = ?',
          [
            payload.customer_name || cust.nama_pelanggan,
            payload.customer_phone || cust.no_whatsapp,
            payload.customer_origin || cust.asal_wilayah,
            currentOrder.id_pelanggan,
          ]
        );
      }
    }

    await connection.query(
      `UPDATE pesanan SET
        tanggal_ambil = ?,
        tanggal_kembali = ?,
        total_biaya = ?,
        metode_bayar = ?,
        catatan = ?
       WHERE id_pesanan = ?`,
      [
        pickupDate,
        returnDate,
        totalCost,
        payload.payment_method || currentOrder.metode_bayar,
        payload.notes !== undefined ? payload.notes : currentOrder.catatan,
        orderId,
      ]
    );

    if (payload.items) {
      await connection.query('DELETE FROM item_pesanan WHERE id_pesanan = ?', [orderId]);
      for (const item of computedItems) {
        await connection.query(
          `INSERT INTO item_pesanan (
            id_pesanan, id_alat, jumlah_sewa, ukuran, subtotal, catatan
          ) VALUES (?, ?, ?, ?, ?, ?)`,
          [
            orderId,
            item.item_id,
            item.quantity,
            item.size || 'ALL',
            item.subtotal,
            item.note || null,
          ]
        );
      }
    }

    await connection.commit();
    invalidateCatalogCache();
    invalidateInsightCache();
    return getOrderById(orderId);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

const ALLOWED_TRANSITIONS = {
  DIAJUKAN: ['DISIAPKAN', 'DIAMBIL', 'BATAL'],
  DISIAPKAN: ['DIAMBIL', 'BATAL'],
  DIAMBIL: ['DIKEMBALIKAN'],
  DIKEMBALIKAN: [],
  BATAL: [],
};

const updateOrderStatus = async (orderId, payload, user = {}) => {
  await initOrderSupportTables();

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [orderRows] = await connection.query(
      'SELECT status_sewa FROM pesanan WHERE id_pesanan = ? LIMIT 1',
      [orderId]
    );

    if (!orderRows || orderRows.length === 0) {
      throw new AppError(404, `Pesanan dengan ID ${orderId} tidak ditemukan`, 'NOT_FOUND');
    }

    const currentStatus = orderRows[0].status_sewa;
    const newStatus = payload.status;

    const allowed = ALLOWED_TRANSITIONS[currentStatus] || [];
    if (!allowed.includes(newStatus)) {
      throw new AppError(
        409,
        `Perpindahan status pesanan dari ${currentStatus} ke ${newStatus} tidak diperbolehkan`,
        'INVALID_STATUS_TRANSITION'
      );
    }

    if (newStatus === 'DIAMBIL') {
      if (!payload.collateral || !payload.collateral.type) {
        const err = new AppError(
          422,
          'Jaminan identitas fisik wajib dicatat saat alat diambil penyewa',
          'VALIDATION_ERROR'
        );
        err.details = [
          {
            field: 'collateral.type',
            code: 'COLLATERAL_REQUIRED',
            message: 'Jenis dokumen jaminan wajib diisi saat status diubah menjadi DIAMBIL',
          },
        ];
        throw err;
      }

      await connection.query(
        `INSERT INTO jaminan (id_pesanan, jenis_identitas, status_titip, catatan_verifikasi)
         VALUES (?, ?, 'DITAHAN', ?)
         ON DUPLICATE KEY UPDATE
           jenis_identitas = VALUES(jenis_identitas),
           status_titip = 'DITAHAN',
           catatan_verifikasi = VALUES(catatan_verifikasi)`,
        [orderId, payload.collateral.type, payload.collateral.note || null]
      );
    }

    if (newStatus === 'DIKEMBALIKAN') {
      await connection.query(
        'UPDATE jaminan SET status_titip = "DIKEMBALIKAN" WHERE id_pesanan = ?',
        [orderId]
      );
    }

    await connection.query('UPDATE pesanan SET status_sewa = ? WHERE id_pesanan = ?', [
      newStatus,
      orderId,
    ]);

    const changedBy = resolveChangedBy(user);
    await connection.query(
      'INSERT INTO riwayat_status (id_pesanan, status, changed_by, note) VALUES (?, ?, ?, ?)',
      [orderId, newStatus, changedBy, payload.note || null]
    );

    await connection.commit();
    invalidateCatalogCache();
    invalidateInsightCache();
    return getOrderById(orderId);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

const recordItemConditions = async (orderId, records) => {
  await initOrderSupportTables();

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [orderRows] = await connection.query(
      'SELECT status_sewa FROM pesanan WHERE id_pesanan = ? LIMIT 1',
      [orderId]
    );

    if (!orderRows || orderRows.length === 0) {
      throw new AppError(404, `Pesanan dengan ID ${orderId} tidak ditemukan`, 'NOT_FOUND');
    }

    if (orderRows[0].status_sewa !== 'DIKEMBALIKAN') {
      throw new AppError(
        409,
        'Pencatatan kondisi fisik alat hanya dapat dilakukan saat pesanan berstatus DIKEMBALIKAN',
        'ORDER_NOT_RETURNED'
      );
    }

    for (const record of records) {
      const [itemRows] = await connection.query(
        'SELECT id_item, id_alat, jumlah_sewa, jumlah_kotor, jumlah_rusak FROM item_pesanan WHERE id_item = ? AND id_pesanan = ? LIMIT 1',
        [record.order_item_id, orderId]
      );

      if (!itemRows || itemRows.length === 0) {
        throw new AppError(
          404,
          `Item pesanan dengan ID ${record.order_item_id} tidak ditemukan pada pesanan ini`,
          'NOT_FOUND'
        );
      }

      const item = itemRows[0];
      const alreadyRecorded = Number(item.jumlah_kotor || 0) + Number(item.jumlah_rusak || 0);
      if (alreadyRecorded + record.quantity > Number(item.jumlah_sewa)) {
        throw new AppError(
          422,
          'Total unit kondisi yang dicatat tidak boleh melebihi jumlah sewa pada pesanan',
          'QUANTITY_EXCEEDS_ORDER'
        );
      }

      const [alatRows] = await connection.query(
        'SELECT stok_tersedia FROM alat WHERE id_alat = ? LIMIT 1',
        [item.id_alat]
      );
      if (!alatRows || alatRows.length === 0) {
        throw new AppError(404, `Alat dengan ID ${item.id_alat} tidak ditemukan`, 'NOT_FOUND');
      }
      if (record.quantity > Number(alatRows[0].stok_tersedia || 0)) {
        throw new AppError(
          422,
          'Jumlah unit melebihi stok tersedia saat ini pada inventaris alat',
          'INSUFFICIENT_STOCK'
        );
      }

      // stok_tersedia adalah GENERATED VIRTUAL COLUMN, cukup tambah stok_kotor / stok_rusak
      if (record.condition === 'KOTOR') {
        await connection.query(
          'UPDATE item_pesanan SET jumlah_kotor = jumlah_kotor + ? WHERE id_item = ?',
          [record.quantity, record.order_item_id]
        );
        await connection.query(
          'UPDATE alat SET stok_kotor = stok_kotor + ? WHERE id_alat = ?',
          [record.quantity, item.id_alat]
        );
      } else if (record.condition === 'RUSAK') {
        await connection.query(
          'UPDATE item_pesanan SET jumlah_rusak = jumlah_rusak + ? WHERE id_item = ?',
          [record.quantity, record.order_item_id]
        );
        await connection.query(
          'UPDATE alat SET stok_rusak = stok_rusak + ? WHERE id_alat = ?',
          [record.quantity, item.id_alat]
        );
      }
    }

    await connection.commit();
    invalidateCatalogCache();
    invalidateInsightCache();
    return {
      order_id: orderId,
      records_count: records.length,
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

module.exports = {
  getOrders,
  getOrderById,
  createOrder,
  updateOrder,
  updateOrderStatus,
  recordItemConditions,
  calculateRentalDays,
  isOrderOverdue,
  resolveChangedBy,
  validateOrderItemsAndDates,
};
