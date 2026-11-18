const estimateService = require('../services/estimate.service');

const calculateEstimate = async (req, res, next) => {
  try {
    const data = await estimateService.calculateEstimate(req.body);
    return res.status(200).json({
      data,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  calculateEstimate,
};
