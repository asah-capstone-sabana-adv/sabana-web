const express = require('express');
const router = express.Router();
const publicController = require('../controllers/public.controller');
const { validate } = require('../middlewares/validate.middleware');
const { publicOrderLimiter } = require('../middlewares/rateLimiter.middleware');
const {
  getPublicItemsSchema,
  createPublicOrderSchema,
} = require('../validations/public.validation');

// Endpoint publik terbuka untuk umum tanpa token autentikasi staf
router.get('/items', validate(getPublicItemsSchema), publicController.getPublicItems);
router.post('/orders', publicOrderLimiter, validate(createPublicOrderSchema), publicController.createPublicOrder);

module.exports = router;
