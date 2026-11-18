const express = require('express');
const router = express.Router();
const exportController = require('../controllers/export.controller');
const { apiKeyOrJwtAuth } = require('../middlewares/apiKey.middleware');

router.use(apiKeyOrJwtAuth);

router.get('/orders', exportController.exportOrders);

module.exports = router;
