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

module.exports = {
  extractChatSchema,
};
