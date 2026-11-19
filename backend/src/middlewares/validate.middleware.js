const { error } = require('../utils/response');

/**
 * Middleware untuk validasi request payload menggunakan skema Joi
 * Mendukung validasi req.body, req.query, dan req.params
 */
function validate(schema) {
  return (req, res, next) => {
    const validSchema = {};
    if (schema.body) validSchema.body = schema.body;
    if (schema.query) validSchema.query = schema.query;
    if (schema.params) validSchema.params = schema.params;

    const toValidate = {};
    if (schema.body) toValidate.body = req.body;
    if (schema.query) toValidate.query = req.query;
    if (schema.params) toValidate.params = req.params;

    const joiSchema = require('joi').object(validSchema);
    const { error: validationError, value } = joiSchema.validate(toValidate, {
      abortEarly: false,
      stripUnknown: true
    });

    if (validationError) {
      const details = validationError.details.map((item) => {
        // Hapus prefix body./query./params. untuk field name yang bersih
        const cleanField = item.path.slice(1).join('.');
        return {
          field: cleanField || item.path.join('.'),
          code: item.type.toUpperCase().replace(/\./g, '_'),
          message: item.message.replace(/['"]/g, '')
        };
      });

      return error(res, {
        statusCode: 422,
        code: 'VALIDATION_ERROR',
        message: 'Data masukan tidak memenuhi ketentuan validasi',
        details
      });
    }

    // Assign sanitized value kembali ke request
    if (value.body) req.body = value.body;
    if (value.query) req.query = value.query;
    if (value.params) req.params = value.params;

    return next();
  };
}

module.exports = validate;
module.exports.validate = validate;
