const { error, AppError } = require('../utils/response');

/**
 * Global Error Handling Middleware
 */
function errorHandler(err, req, res, next) {
  // Tangani AppError kustom
  if (err instanceof AppError) {
    return error(res, {
      statusCode: err.statusCode,
      code: err.code,
      message: err.message,
      details: err.details
    });
  }

  // Tangani kesalahan parsing format JSON (Bad Request)
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return error(res, {
      statusCode: 400,
      code: 'INVALID_JSON',
      message: 'Format payload JSON tidak valid'
    });
  }

  // Tangani kesalahan koneksi database MySQL
  if (err.code === 'ECONNREFUSED' || err.code === 'PROTOCOL_CONNECTION_LOST') {
    return error(res, {
      statusCode: 503,
      code: 'DATABASE_UNAVAILABLE',
      message: 'Koneksi ke basis data gagal atau terputus'
    });
  }

  // Log error tidak terduga untuk keperluan debugging internal
  console.error('[Unhandled Error]:', err);

  return error(res, {
    statusCode: 500,
    code: 'INTERNAL_SERVER_ERROR',
    message: 'Terjadi kesalahan internal pada server'
  });
}

// Middleware untuk rute yang tidak ditemukan (404 Not Found)
function notFoundHandler(req, res) {
  return error(res, {
    statusCode: 404,
    code: 'NOT_FOUND',
    message: `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan`
  });
}

module.exports = {
  errorHandler,
  notFoundHandler
};
