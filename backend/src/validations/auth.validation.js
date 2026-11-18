const Joi = require('joi');

const loginSchema = {
  body: Joi.object({
    username: Joi.string().min(3).max(50).required().messages({
      'string.empty': 'Username wajib diisi',
      'string.min': 'Username minimal 3 karakter',
      'string.max': 'Username maksimal 50 karakter',
      'any.required': 'Username wajib diisi',
    }),
    password: Joi.string().min(6).required().messages({
      'string.empty': 'Password wajib diisi',
      'string.min': 'Password minimal 6 karakter',
      'any.required': 'Password wajib diisi',
    }),
  }),
};

module.exports = {
  loginSchema,
};
