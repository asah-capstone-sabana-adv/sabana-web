const itemService = require('../services/item.service');
const cache = require('../utils/cache');

const CATEGORIES_TTL_MS = 60 * 1000;

const getItems = async (req, res, next) => {
  try {
    const result = await itemService.getItems(req.query);
    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

const getItemCategories = async (req, res, next) => {
  try {
    const cacheKey = 'items:categories';
    const cached = cache.get(cacheKey);

    res.set('Cache-Control', 'private, max-age=60');
    if (cached !== undefined) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({ data: cached });
    }

    const categories = await itemService.getItemCategories();
    cache.set(cacheKey, categories, CATEGORIES_TTL_MS);
    res.set('X-Cache', 'MISS');
    return res.status(200).json({
      data: categories,
    });
  } catch (error) {
    next(error);
  }
};

const getItemById = async (req, res, next) => {
  try {
    const item = await itemService.getItemById(req.params.item_id);
    return res.status(200).json({
      data: item,
    });
  } catch (error) {
    next(error);
  }
};

const createItem = async (req, res, next) => {
  try {
    const item = await itemService.createItem(req.body);
    return res.status(201).json({
      message: 'Alat berhasil ditambahkan',
      data: item,
    });
  } catch (error) {
    next(error);
  }
};

const updateItem = async (req, res, next) => {
  try {
    const item = await itemService.updateItem(req.params.item_id, req.body);
    return res.status(200).json({
      message: 'Data alat berhasil diperbarui',
      data: item,
    });
  } catch (error) {
    next(error);
  }
};

const deleteItem = async (req, res, next) => {
  try {
    const result = await itemService.deleteItem(req.params.item_id);
    return res.status(200).json({
      message: 'Alat berhasil dinonaktifkan',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getItems,
  getItemCategories,
  getItemById,
  createItem,
  updateItem,
  deleteItem,
};
