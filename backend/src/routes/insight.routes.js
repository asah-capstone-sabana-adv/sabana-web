const express = require('express');
const router = express.Router();
const insightController = require('../controllers/insight.controller');
const { authenticate } = require('../middlewares/auth.middleware');

router.use(authenticate);

router.get('/business-insight', insightController.getBusinessInsights);

module.exports = router;
