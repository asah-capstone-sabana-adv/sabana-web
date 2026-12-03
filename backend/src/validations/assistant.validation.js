const Joi = require('joi');

const askAssistantSchema = {
  body: Joi.object({
    question: Joi.string().trim().min(1).max(500).required().messages({
      'string.empty': 'Pertanyaan asisten wajib diisi',
      'string.min': 'Pertanyaan asisten wajib diisi',
      'string.max': 'Pertanyaan asisten melebihi batas maksimal 500 karakter',
      'any.required': 'Pertanyaan asisten wajib diisi',
    }),
  }),
};

module.exports = {
  askAssistantSchema,
};
