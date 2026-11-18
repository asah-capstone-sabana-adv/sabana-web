const exportService = require('../services/export.service');

const exportOrders = async (req, res, next) => {
  try {
    const result = await exportService.exportOrders(req.query);
    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  exportOrders,
};
