const publicService = require('../services/public.service');

const getPublicItems = async (req, res, next) => {
  try {
    const result = await publicService.getPublicItems(req.query);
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
