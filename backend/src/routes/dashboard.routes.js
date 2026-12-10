const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboard.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { validate } = require('../middlewares/validate.middleware');
const { getDashboardSummarySchema } = require('../validations/dashboard.validation');

router.use(authenticate);

router.get('/summary', validate(getDashboardSummarySchema), dashboardController.getDashboardSummary);
router.get(
  '/financial-report.pdf',
  validate(getDashboardSummarySchema),
  dashboardController.getFinancialReportPdf
);

module.exports = router;
