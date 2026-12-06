const dashboardService = require('../services/dashboard.service');
const cache = require('../utils/cache');

// Prefix `insights:` ikut dibersihkan invalidateInsightCache() setiap kali pesanan berubah,
// jadi dasbor tidak pernah menampilkan angka basi setelah pegawai mengubah status pesanan.
const CACHE_PREFIX = 'insights:dashboard:';
const DASHBOARD_TTL_MS = 30 * 1000;

const getDashboardSummary = async (req, res, next) => {
  try {
    const { start = '', end = '', category_id: categoryId = '' } = req.query;
    const cacheKey = `${CACHE_PREFIX}${start}|${end}|${categoryId}`;
    res.set('Cache-Control', 'private, no-cache');

    const cached = cache.get(cacheKey);
    if (cached !== undefined) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({ data: cached });
    }

    const data = await dashboardService.getDashboardSummary(req.query);
    cache.set(cacheKey, data, DASHBOARD_TTL_MS);
    res.set('X-Cache', 'MISS');
    return res.status(200).json({ data });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboardSummary,
};
