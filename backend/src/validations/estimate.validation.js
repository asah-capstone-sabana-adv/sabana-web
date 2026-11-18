const Joi = require('joi');

const calculateEstimateSchema = {
  body: Joi.object({
    pickup_date: Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).required().messages({
      'string.pattern.base': 'Format tanggal pengambilan harus YYYY-MM-DD',
      'any.required': 'Tanggal pengambilan wajib diisi',
    }),
    return_date: Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).required().messages({
      'string.pattern.base': 'Format tanggal pengembalian harus YYYY-MM-DD',
      'any.required': 'Tanggal pengembalian wajib diisi',
    }),
    items: Joi.array().items(
      Joi.object({
        item_id: Joi.string().max(20).required().messages({
          'any.required': 'Kode alat wajib diisi',
        }),
        quantity: Joi.number().integer().min(1).max(999).required().messages({
          'number.min': 'Jumlah sewa minimal 1 unit',
          'any.required': 'Jumlah sewa wajib diisi',
        }),
      })
    ).min(1).required().messages({
      'array.min': 'Minimal satu item alat harus disertakan untuk estimasi',
      'any.required': 'Daftar item estimasi wajib diisi',
    }),
  }),
};

module.exports = {
  calculateEstimateSchema,
};
