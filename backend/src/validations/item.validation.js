const Joi = require('joi');

const getItemsQuerySchema = {
  query: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
    q: Joi.string().allow('').optional(),
    category: Joi.string().max(50).optional(),
    is_active: Joi.alternatives().try(
      Joi.boolean(),
      Joi.string().valid('true', 'false')
    ).optional(),
  }),
};

const createItemSchema = {
  body: Joi.object({
    item_id: Joi.string().max(20).optional(),
    name: Joi.string().min(1).max(100).required().messages({
      'string.empty': 'Nama alat wajib diisi',
      'any.required': 'Nama alat wajib diisi',
    }),
    category: Joi.string().min(1).max(50).required().messages({
      'string.empty': 'Kategori alat wajib diisi',
      'any.required': 'Kategori alat wajib diisi',
    }),
    capacity: Joi.string().max(30).allow(null, '').optional(),
    price_per_day: Joi.number().integer().min(0).required().messages({
      'number.base': 'Tarif sewa per hari harus berupa angka',
      'number.min': 'Tarif sewa tidak boleh bernilai negatif',
      'any.required': 'Tarif sewa per hari wajib diisi',
    }),
    price_3day: Joi.number().integer().min(0).allow(null).optional(),
    total_stock: Joi.number().integer().min(0).required().messages({
      'number.base': 'Total stok harus berupa angka',
      'number.min': 'Total stok tidak boleh bernilai negatif',
      'any.required': 'Total stok wajib diisi',
    }),
  }),
};

const updateItemSchema = {
  params: Joi.object({
    item_id: Joi.string().max(20).required(),
  }),
  body: Joi.object({
    name: Joi.string().min(1).max(100).optional(),
    category: Joi.string().min(1).max(50).optional(),
    capacity: Joi.string().max(30).allow(null, '').optional(),
    price_per_day: Joi.number().integer().min(0).optional(),
    price_3day: Joi.number().integer().min(0).allow(null).optional(),
    total_stock: Joi.number().integer().min(0).optional(),
    is_active: Joi.boolean().optional(),
  }).min(1),
};

const getItemByIdSchema = {
  params: Joi.object({
    item_id: Joi.string().max(20).required(),
  }),
};

module.exports = {
  getItemsQuerySchema,
  createItemSchema,
  updateItemSchema,
  getItemByIdSchema,
};
