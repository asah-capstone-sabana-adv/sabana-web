const express = require('express');
const router = express.Router();
const estimateController = require('../controllers/estimate.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { validate } = require('../middlewares/validate.middleware');
const { calculateEstimateSchema } = require('../validations/estimate.validation');

router.use(authenticate);

router.post('/', validate(calculateEstimateSchema), estimateController.calculateEstimate);

module.exports = router;
