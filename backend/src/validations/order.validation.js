const Joi = require('joi');

const getOrdersQuerySchema = {
  query: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
    q: Joi.string().allow('').optional(),
    status: Joi.string().valid('DIAJUKAN', 'DISIAPKAN', 'DIAMBIL', 'DIKEMBALIKAN', 'BATAL').optional(),
    source: Joi.string().valid('KATALOG_ONLINE', 'CHAT_AI', 'OFFLINE_WALKIN').optional(),
    start_date: Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).optional(),
    end_date: Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).optional(),
    is_overdue: Joi.alternatives().try(
      Joi.boolean(),
      Joi.string().valid('true', 'false')
    ).optional(),
    include_details: Joi.alternatives().try(
      Joi.boolean(),
      Joi.string().valid('true', 'false')
    ).optional(),
  }),
};

const orderItemInputSchema = Joi.object({
  item_id: Joi.string().max(20).required().messages({
    'string.empty': 'Kode alat wajib diisi',
    'any.required': 'Kode alat wajib diisi',
  }),
  size: Joi.string().max(20).default('ALL'),
  quantity: Joi.number().integer().min(1).max(999).required().messages({
    'number.base': 'Jumlah sewa harus berupa angka',
    'number.min': 'Jumlah sewa minimal 1 unit',
    'any.required': 'Jumlah sewa wajib diisi',
  }),
  note: Joi.string().max(150).allow(null, '').optional(),
});

const createOrderSchema = {
  body: Joi.object({
    source: Joi.string().valid('KATALOG_ONLINE', 'CHAT_AI', 'OFFLINE_WALKIN').required().messages({
      'any.only': 'Sumber pesanan harus KATALOG_ONLINE, CHAT_AI, atau OFFLINE_WALKIN',
      'any.required': 'Sumber pesanan wajib diisi',
    }),
    customer_name: Joi.string().min(1).max(100).required().messages({
      'string.empty': 'Nama pelanggan wajib diisi',
      'any.required': 'Nama pelanggan wajib diisi',
    }),
    customer_phone: Joi.string().min(5).max(20).required().messages({
      'string.empty': 'Nomor WhatsApp pelanggan wajib diisi',
      'any.required': 'Nomor WhatsApp pelanggan wajib diisi',
    }),
    customer_origin: Joi.string().valid('JOGJA', 'LUAR_JOGJA').default('JOGJA'),
    pickup_date: Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).required().messages({
      'string.pattern.base': 'Format tanggal pengambilan harus YYYY-MM-DD',
      'any.required': 'Tanggal pengambilan wajib diisi',
    }),
    return_date: Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).required().messages({
      'string.pattern.base': 'Format tanggal pengembalian harus YYYY-MM-DD',
      'any.required': 'Tanggal pengembalian wajib diisi',
    }),
    payment_method: Joi.string().valid('TUNAI', 'QRIS', 'TRANSFER').required().messages({
      'any.only': 'Metode pembayaran harus TUNAI, QRIS, atau TRANSFER',
      'any.required': 'Metode pembayaran wajib diisi',
    }),
    notes: Joi.string().max(500).allow(null, '').optional(),
    items: Joi.array().items(orderItemInputSchema).min(1).max(100).required().messages({
      'array.min': 'Pesanan harus memiliki minimal 1 item sewa',
      'any.required': 'Daftar item pesanan wajib diisi',
    }),
  }),
};

const updateOrderSchema = {
  params: Joi.object({
    order_id: Joi.string().max(30).required(),
  }),
  body: Joi.object({
    customer_name: Joi.string().min(1).max(100).optional(),
    customer_phone: Joi.string().min(5).max(20).optional(),
    customer_origin: Joi.string().valid('JOGJA', 'LUAR_JOGJA').optional(),
    pickup_date: Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).optional(),
    return_date: Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).optional(),
    payment_method: Joi.string().valid('TUNAI', 'QRIS', 'TRANSFER').optional(),
    notes: Joi.string().max(500).allow(null, '').optional(),
    items: Joi.array().items(orderItemInputSchema).min(1).max(100).optional(),
  }).min(1),
};

const updateOrderStatusSchema = {
  params: Joi.object({
    order_id: Joi.string().max(30).required(),
  }),
  body: Joi.object({
    status: Joi.string().valid('DIAJUKAN', 'DISIAPKAN', 'DIAMBIL', 'DIKEMBALIKAN', 'BATAL').required().messages({
      'any.required': 'Status pesanan wajib diisi',
    }),
    collateral: Joi.object({
      type: Joi.string().valid('KTP', 'SIM', 'KTM', 'KARTU_PELAJAR').required().messages({
        'any.required': 'Jenis dokumen jaminan wajib diisi',
      }),
      note: Joi.string().max(150).allow(null, '').optional(),
    }).optional(),
    note: Joi.string().max(255).allow(null, '').optional(),
  }),
};

const recordItemConditionsSchema = {
  params: Joi.object({
    order_id: Joi.string().max(30).required(),
  }),
  body: Joi.object({
    records: Joi.array().items(
      Joi.object({
        order_item_id: Joi.number().integer().required().messages({
          'any.required': 'order_item_id wajib diisi',
        }),
        condition: Joi.string().valid('KOTOR', 'RUSAK').required().messages({
          'any.required': 'Kondisi wajib diisi (KOTOR atau RUSAK)',
        }),
        quantity: Joi.number().integer().min(1).required().messages({
          'any.required': 'Jumlah unit kondisi wajib diisi',
        }),
        note: Joi.string().max(150).allow(null, '').optional(),
      })
    ).min(1).required().messages({
      'array.min': 'Minimal satu pencatatan kondisi fisik harus disertakan',
      'any.required': 'Daftar pencatatan kondisi fisik wajib diisi',
    }),
  }),
};

const getOrderByIdSchema = {
  params: Joi.object({
    order_id: Joi.string().max(30).required(),
  }),
};

module.exports = {
  getOrdersQuerySchema,
  createOrderSchema,
  updateOrderSchema,
  updateOrderStatusSchema,
  recordItemConditionsSchema,
  getOrderByIdSchema,
};
