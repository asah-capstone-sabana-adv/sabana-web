const publicService = require('../services/public.service');
const cache = require('../utils/cache');

const PUBLIC_ITEMS_TTL_MS = 60 * 1000;

const getPublicItems = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, category = '' } = req.query;
    const cacheKey = `public:items:${page}:${limit}:${String(category).toLowerCase()}`;
    const cached = cache.get(cacheKey);

    res.set('Cache-Control', 'public, max-age=30');
    if (cached !== undefined) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json(cached);
    }

    const result = await publicService.getPublicItems(req.query);
    cache.set(cacheKey, result, PUBLIC_ITEMS_TTL_MS);
    res.set('X-Cache', 'MISS');
    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

const createPublicOrder = async (req, res, next) => {
  try {
    const data = await publicService.createPublicOrder(req.body);
    return res.status(201).json({
      message: 'Pengajuan pesanan berhasil diterima',
      data,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPublicItems,
  createPublicOrder,
};
