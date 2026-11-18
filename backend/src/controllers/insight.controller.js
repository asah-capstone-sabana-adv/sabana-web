const insightService = require('../services/insight.service');

const getBusinessInsights = async (req, res, next) => {
  try {
    const data = await insightService.getBusinessInsights(req.query.period);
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
