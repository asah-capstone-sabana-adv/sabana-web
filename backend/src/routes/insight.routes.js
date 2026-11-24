const express = require('express');
const router = express.Router();
const insightController = require('../controllers/insight.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { validate } = require('../middlewares/validate.middleware');
const { getBusinessInsightsSchema } = require('../validations/insight.validation');

router.use(authenticate);

router.get('/business-insight', validate(getBusinessInsightsSchema), insightController.getBusinessInsights);
router.get('/business', validate(getBusinessInsightsSchema), insightController.getBusinessInsights);
router.get('/', validate(getBusinessInsightsSchema), insightController.getBusinessInsights);

module.exports = router;
