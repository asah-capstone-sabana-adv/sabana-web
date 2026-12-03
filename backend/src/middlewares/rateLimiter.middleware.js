const rateLimit = require('express-rate-limit');
const { error } = require('../utils/response');

/**
 * Standard handler saat rate limit terlampaui
 */
const createLimitHandler = (message) => (req, res) => {
  return error(res, {
    statusCode: 429,
    code: 'RATE_LIMIT_EXCEEDED',
    message,
  });
};

/**
 * Rate limiter umum untuk seluruh rute API
 * Dirancang agar aman untuk beberapa perangkat pegawai pada 1 jaringan Wi-Fi toko saat jam ramai
 * (maksimal 2000 request per 15 menit per IP), sekaligus tetap menahan lonjakan spam/DoS.
 */
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 2000,
  standardHeaders: true,
  legacyHeaders: false,
  handler: createLimitHandler('Terlalu banyak permintaan dari alamat IP ini. Silakan coba beberapa saat lagi.'),
  skip: (req) => req.method === 'OPTIONS' || req.path === '/health',
});

/**
 * Rate limiter ketat untuk Auth Login
 * Mencegah brute force password (maksimal 10 percobaan gagal per 15 menit per IP).
 * Login yang berhasil tidak mengurangi kuota agar staf di Wi-Fi toko yang sama tidak ikut terblokir.
 */
const authLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  handler: createLimitHandler('Terlalu banyak percobaan login yang gagal. Silakan coba lagi setelah 15 menit.'),
});

/**
 * Rate limiter untuk Public Order (Checkout tanpa login)
 * Mencegah bot spamming order fiktif (maksimal 10 pesanan per 10 menit per IP).
 */
const publicOrderLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler: createLimitHandler('Terlalu banyak pembuatan pesanan dalam waktu singkat. Silakan tunggu 10 menit sebelum mencoba lagi.'),
});

module.exports = {
  globalLimiter,
  authLoginLimiter,
  publicOrderLimiter,
};
