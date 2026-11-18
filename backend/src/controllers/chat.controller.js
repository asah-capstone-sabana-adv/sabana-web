const chatService = require('../services/chat.service');

const extractChatOrder = async (req, res, next) => {
  try {
    const data = await chatService.extractChatOrder(req.body.chat_text);
    return res.status(200).json({
      data,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  extractChatOrder,
};
