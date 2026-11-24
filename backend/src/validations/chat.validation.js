const Joi = require('joi');

const extractChatSchema = {
  body: Joi.object({
    chat_text: Joi.string().min(10).max(8000).required().messages({
      'string.empty': 'Teks chat wajib diisi',
      'string.min': 'Teks chat terlalu pendek untuk dianalisis (minimal 10 karakter)',
      'string.max': 'Teks chat melebihi batas maksimal 8000 karakter',
      'any.required': 'Teks chat wajib diisi',
    }),
  }),
};

const getChatHistorySchema = {
  query: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
  }),
};

module.exports = {
  extractChatSchema,
  getChatHistorySchema,
};
