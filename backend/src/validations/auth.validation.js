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

const updateProfileSchema = {
  body: Joi.object({
    name: Joi.string().trim().min(2).max(100).required().messages({
      'string.empty': 'Nama wajib diisi',
      'string.min': 'Nama minimal 2 karakter',
      'string.max': 'Nama maksimal 100 karakter',
      'any.required': 'Nama wajib diisi',
    }),
  }),
};

module.exports = {
  loginSchema,
  updateProfileSchema,
};
