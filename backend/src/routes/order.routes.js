const express = require('express');
const router = express.Router();
const orderController = require('../controllers/order.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { validate } = require('../middlewares/validate.middleware');
const {
  getOrdersQuerySchema,
  createOrderSchema,
  updateOrderSchema,
  updateOrderStatusSchema,
  recordItemConditionsSchema,
  getOrderByIdSchema,
} = require('../validations/order.validation');

// Seluruh endpoint pesanan sewa memerlukan autentikasi sesi staf
router.use(authenticate);

router.get('/', validate(getOrdersQuerySchema), orderController.getOrders);
router.post('/', validate(createOrderSchema), orderController.createOrder);

router.get('/:order_id', validate(getOrderByIdSchema), orderController.getOrderById);
router.patch('/:order_id', validate(updateOrderSchema), orderController.updateOrder);
router.patch('/:order_id/status', validate(updateOrderStatusSchema), orderController.updateOrderStatus);
router.post('/:order_id/condition-records', validate(recordItemConditionsSchema), orderController.recordItemConditions);

module.exports = router;
