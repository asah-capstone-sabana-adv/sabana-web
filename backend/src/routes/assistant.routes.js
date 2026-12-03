const express = require('express');
const router = express.Router();
const assistantController = require('../controllers/assistant.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { validate } = require('../middlewares/validate.middleware');
const { askAssistantSchema } = require('../validations/assistant.validation');

router.post('/ask', authenticate, validate(askAssistantSchema), assistantController.askAssistant);

module.exports = router;
