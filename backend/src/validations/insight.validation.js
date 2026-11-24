const Joi = require('joi');

const getBusinessInsightsSchema = {
  query: Joi.object({
    period: Joi.string()
      .pattern(/^\d{4}-(0[1-9]|1[0-2])$/)
      .optional()
      .messages({
        'string.pattern.base': 'Format periode harus YYYY-MM (contoh: 2026-11)',
      }),
  }),
};

module.exports = {
  getBusinessInsightsSchema,
};
