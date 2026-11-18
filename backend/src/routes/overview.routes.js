const express = require('express');
const router = express.Router();
const operationalController = require('../controllers/operational.controller');
const { authenticate } = require('../middlewares/auth.middleware');

router.use(authenticate);

router.get('/stock-summary', operationalController.getStockSummary);

module.exports = router;
