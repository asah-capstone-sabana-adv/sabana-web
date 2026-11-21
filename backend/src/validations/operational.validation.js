const Joi = require('joi');

const getDailyRecapSchema = {
  query: Joi.object({
    date: Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).optional().messages({
      'string.pattern.base': 'Format tanggal harus YYYY-MM-DD',
    }),
  }),
};

const getStockConditionsSchema = {
  query: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
    item_id: Joi.string().max(20).optional(),
    condition: Joi.string().valid('READY', 'KOTOR', 'DICUCI', 'RUSAK', 'DIPERBAIKI').optional(),
  }),
};

const transitionStockConditionSchema = {
  body: Joi.object({
    item_id: Joi.string().max(20).required().messages({
      'any.required': 'Kode alat (item_id) wajib diisi',
    }),
    from_condition: Joi.string().valid('READY', 'KOTOR', 'DICUCI', 'RUSAK', 'DIPERBAIKI').required().messages({
      'any.required': 'Kondisi asal (from_condition) wajib diisi',
    }),
    to_condition: Joi.string().valid('READY', 'KOTOR', 'DICUCI', 'RUSAK', 'DIPERBAIKI', 'AFKIR').required().messages({
      'any.required': 'Kondisi tujuan (to_condition) wajib diisi',
    }),
    quantity: Joi.number().integer().min(1).required().messages({
      'number.min': 'Jumlah unit minimal 1',
      'any.required': 'Jumlah unit wajib diisi',
    }),
    note: Joi.string().max(255).allow(null, '').optional(),
  }),
};

const getStockConditionHistorySchema = {
  query: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
    item_id: Joi.string().max(20).optional(),
  }),
};

module.exports = {
  getDailyRecapSchema,
  getStockConditionsSchema,
  transitionStockConditionSchema,
  getStockConditionHistorySchema,
};
