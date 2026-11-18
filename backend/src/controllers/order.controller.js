const orderService = require('../services/order.service');

const getOrders = async (req, res, next) => {
  try {
    const result = await orderService.getOrders(req.query);
    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

const getOrderById = async (req, res, next) => {
  try {
    const order = await orderService.getOrderById(req.params.order_id);
    return res.status(200).json({
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

const createOrder = async (req, res, next) => {
  try {
    const order = await orderService.createOrder(req.body, req.user);
    return res.status(201).json({
      message: 'Pesanan berhasil dibuat',
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

const updateOrder = async (req, res, next) => {
  try {
    const order = await orderService.updateOrder(req.params.order_id, req.body);
    return res.status(200).json({
      message: 'Data pesanan berhasil diperbarui',
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

const updateOrderStatus = async (req, res, next) => {
  try {
    const order = await orderService.updateOrderStatus(req.params.order_id, req.body, req.user);
    return res.status(200).json({
      message: 'Status pesanan berhasil diperbarui',
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

const recordItemConditions = async (req, res, next) => {
  try {
    const result = await orderService.recordItemConditions(req.params.order_id, req.body.records);
    return res.status(201).json({
      message: 'Kondisi fisik alat berhasil dicatat',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getOrders,
  getOrderById,
  createOrder,
  updateOrder,
  updateOrderStatus,
  recordItemConditions,
};
