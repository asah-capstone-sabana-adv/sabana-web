const Joi = require('joi');

const getItemsQuerySchema = {
  query: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
    q: Joi.string().allow('').optional(),
    category: Joi.string().max(50).optional(),
    id_kategori: Joi.number().integer().min(1).optional(),
    is_active: Joi.alternatives().try(
      Joi.boolean(),
      Joi.string().valid('true', 'false')
    ).optional(),
  }),
};

const createItemSchema = {
  body: Joi.object({
    id_alat: Joi.string().max(20).optional(),
    item_id: Joi.string().max(20).optional(),
    nama_alat: Joi.string().min(1).max(100).optional(),
    name: Joi.string().min(1).max(100).optional(),
    id_kategori: Joi.number().integer().min(1).optional(),
    category: Joi.string().min(1).max(50).optional(),
    nama_kategori: Joi.string().min(1).max(50).optional(),
    kapasitas_unit: Joi.string().max(30).allow(null, '').optional(),
    capacity: Joi.string().max(30).allow(null, '').optional(),
    gambar_url: Joi.string().max(255).allow(null, '').optional(),
    image_url: Joi.string().max(255).allow(null, '').optional(),
    harga_per_hari: Joi.number().integer().min(0).optional(),
    price_per_day: Joi.number().integer().min(0).optional(),
    harga_3hari: Joi.number().integer().min(0).allow(null).optional(),
    price_3day: Joi.number().integer().min(0).allow(null).optional(),
    total_stok: Joi.number().integer().min(0).optional(),
    total_stock: Joi.number().integer().min(0).optional(),
  })
    .or('nama_alat', 'name')
    .or('category', 'nama_kategori', 'id_kategori')
    .or('harga_per_hari', 'price_per_day')
    .or('total_stok', 'total_stock'),
};

const updateItemSchema = {
  params: Joi.object({
    item_id: Joi.string().max(20).required(),
  }),
  body: Joi.object({
    nama_alat: Joi.string().min(1).max(100).optional(),
    name: Joi.string().min(1).max(100).optional(),
    id_kategori: Joi.number().integer().min(1).optional(),
    category: Joi.string().min(1).max(50).optional(),
    nama_kategori: Joi.string().min(1).max(50).optional(),
    kapasitas_unit: Joi.string().max(30).allow(null, '').optional(),
    capacity: Joi.string().max(30).allow(null, '').optional(),
    gambar_url: Joi.string().max(255).allow(null, '').optional(),
    image_url: Joi.string().max(255).allow(null, '').optional(),
    harga_per_hari: Joi.number().integer().min(0).optional(),
    price_per_day: Joi.number().integer().min(0).optional(),
    harga_3hari: Joi.number().integer().min(0).allow(null).optional(),
    price_3day: Joi.number().integer().min(0).allow(null).optional(),
    total_stok: Joi.number().integer().min(0).optional(),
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
