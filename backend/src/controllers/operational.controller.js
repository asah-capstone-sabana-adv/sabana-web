const operationalService = require('../services/operational.service');

const getDailyRecap = async (req, res, next) => {
  try {
    const recap = await operationalService.getDailyRecap(req.query.date);
    return res.status(200).json({
      data: recap,
    });
  } catch (error) {
    next(error);
  }
};

const getStockSummary = async (req, res, next) => {
  try {
    const summary = await operationalService.getStockSummary();
    return res.status(200).json({
      data: summary,
    });
  } catch (error) {
    next(error);
  }
};

const getStockConditions = async (req, res, next) => {
  try {
    const result = await operationalService.getStockConditions(req.query);
    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

const transitionStockCondition = async (req, res, next) => {
  try {
    const result = await operationalService.transitionStockCondition(req.body);
    return res.status(200).json({
      message: 'Transisi kondisi alat berhasil disimpan',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const getStockConditionHistory = async (req, res, next) => {
  try {
    const result = await operationalService.getStockConditionHistory(req.query);
    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDailyRecap,
  getStockSummary,
  getStockConditions,
  transitionStockCondition,
  getStockConditionHistory,
};
