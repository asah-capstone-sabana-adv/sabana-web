const insightService = require('../services/insight.service');
const cache = require('../utils/cache');

const INSIGHTS_TTL_MS = 5 * 60 * 1000;

const getBusinessInsights = async (req, res, next) => {
  try {
    const cacheKey = `insights:${req.query.period || 'default'}`;
    const cached = cache.get(cacheKey);

    res.set('Cache-Control', 'private, max-age=60');
    if (cached !== undefined) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({ data: cached });
    }

    const data = await insightService.getBusinessInsights(req.query.period);
    cache.set(cacheKey, data, INSIGHTS_TTL_MS);
    res.set('X-Cache', 'MISS');
    return res.status(200).json({
      data,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getBusinessInsights,
};
