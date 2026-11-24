const express = require('express');
const router = express.Router();
const chatController = require('../controllers/chat.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { validate } = require('../middlewares/validate.middleware');
const { extractChatSchema, getChatHistorySchema } = require('../validations/chat.validation');

router.use(authenticate);

router.get('/', validate(getChatHistorySchema), chatController.getChatExtractionHistory);
router.post('/', validate(extractChatSchema), chatController.extractChatOrder);

module.exports = router;
