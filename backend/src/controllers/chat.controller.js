const chatService = require('../services/chat.service');

const extractChatOrder = async (req, res, next) => {
  try {
    const data = await chatService.extractChatOrder(req.body.chat_text, req.user?.id ?? null);
    return res.status(200).json({
      data,
    });
  } catch (error) {
    next(error);
  }
};

const getChatExtractionHistory = async (req, res, next) => {
  try {
    const result = await chatService.getChatExtractionHistory({
      ...req.query,
      userId: req.user?.id ?? null,
    });
    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  extractChatOrder,
  getChatExtractionHistory,
};
