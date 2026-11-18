const express = require('express');
const router = express.Router();
const operationalController = require('../controllers/operational.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { validate } = require('../middlewares/validate.middleware');
const {
  getStockConditionsSchema,
  transitionStockConditionSchema,
} = require('../validations/operational.validation');

router.use(authenticate);

router.get('/', validate(getStockConditionsSchema), operationalController.getStockConditions);
router.post('/transitions', validate(transitionStockConditionSchema), operationalController.transitionStockCondition);

module.exports = router;
