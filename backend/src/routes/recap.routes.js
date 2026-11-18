const express = require('express');
const router = express.Router();
const operationalController = require('../controllers/operational.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { validate } = require('../middlewares/validate.middleware');
const { getDailyRecapSchema } = require('../validations/operational.validation');

router.use(authenticate);

router.get('/daily', validate(getDailyRecapSchema), operationalController.getDailyRecap);

module.exports = router;
