const Joi = require('joi');

const getPublicItemsSchema = {
  query: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
    category: Joi.string().max(50).optional(),
  }),
};

const createPublicOrderSchema = {
  body: Joi.object({
    customer_name: Joi.string().min(1).max(100).required().messages({
      'any.required': 'Nama pelanggan wajib diisi',
    }),
    customer_phone: Joi.string().min(5).max(20).required().messages({
      'any.required': 'Nomor WhatsApp wajib diisi',
    }),
    customer_origin: Joi.string().valid('JOGJA', 'LUAR_JOGJA').default('JOGJA'),
    pickup_date: Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).required().messages({
      'any.required': 'Tanggal pengambilan wajib diisi',
    }),
    return_date: Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).required().messages({
      'any.required': 'Tanggal pengembalian wajib diisi',
    }),
    payment_method: Joi.string().valid('TUNAI', 'QRIS', 'TRANSFER').required().messages({
      'any.required': 'Metode pembayaran wajib diisi',
    }),
    notes: Joi.string().max(500).allow(null, '').optional(),
    items: Joi.array().items(
      Joi.object({
        item_id: Joi.string().max(20).required().messages({
          'any.required': 'Kode alat wajib diisi',
        }),
        size: Joi.string().max(20).default('ALL'),
        quantity: Joi.number().integer().min(1).max(999).required().messages({
          'any.required': 'Jumlah sewa wajib diisi',
        }),
        note: Joi.string().max(150).allow(null, '').optional(),
      })
    ).min(1).required().messages({
      'any.required': 'Daftar item sewa wajib diisi',
    }),
  }),
};

module.exports = {
  getPublicItemsSchema,
  createPublicOrderSchema,
};
