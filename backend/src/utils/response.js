/**
 * Utility untuk standarisasi format respons API JSON
 */

// Respons sukses standar
function success(res, { statusCode = 200, message = 'Operasi berhasil', data = null, pagination = null, meta = null }) {
  const payload = {};
  if (message) payload.message = message;
  if (data !== null) payload.data = data;
  if (pagination) payload.pagination = pagination;
  if (meta) payload.meta = meta;

  return res.status(statusCode).json(payload);
}

// Respons error standar
function error(res, { statusCode = 500, code = 'INTERNAL_ERROR', message = 'Terjadi kesalahan pada server', details = null }) {
  const payload = {
    code,
    message
  };

  if (details && Array.isArray(details) && details.length > 0) {
    payload.details = details;
  }

  return res.status(statusCode).json(payload);
}

// Custom Error Class untuk mempermudah throw di Service Layer
class AppError extends Error {
  constructor(statusCode, message, code = 'INTERNAL_ERROR', details = null) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

module.exports = {
  success,
  error,
  AppError
};
