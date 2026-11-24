const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const config = require('./config/env');
const apiRoutes = require('./routes');
const { AppError } = require('./utils/response');
const { errorHandler, notFoundHandler } = require('./middlewares/error.middleware');
const { globalLimiter } = require('./middlewares/rateLimiter.middleware');

const app = express();

// Security & Logging Middleware
app.set('trust proxy', 1);
app.use(helmet());

// Konfigurasi Cross-Origin Resource Sharing (CORS)
const configuredOrigins = [
  'https://sabana-adventure.vercel.app',
  ...(config.cors.allowedOrigins
    ? config.cors.allowedOrigins.split(',').map((origin) => origin.trim()).filter(Boolean)
    : []),
];

const localDevOrigins = [
  'http://localhost:5173',
  'http://localhost:4173',
  'http://localhost:3000',
  'http://127.0.0.1:5173',
];

app.use(
  cors({
    origin: (origin, callback) => {
      // Non-browser request (misal: health check internal, server-side call)
      if (!origin) {
        return callback(null, true);
      }

      // Normalisasi origin (menghilangkan trailing slash jika dikirim oleh klien tertentu)
      const sanitizedOrigin = origin.replace(/\/+$/, '');

      // Lingkungan pengujian dan pengembangan lokal
      if (config.nodeEnv !== 'production' && localDevOrigins.includes(sanitizedOrigin)) {
        return callback(null, true);
      }

      // Verifikasi domain frontend yang terdaftar secara eksplisit
      if (configuredOrigins.some((allowed) => allowed.replace(/\/+$/, '') === sanitizedOrigin)) {
        return callback(null, true);
      }

      // Izinkan subdomain vercel.app resmi project
      if (/^https:\/\/([a-zA-Z0-9-]+\.)*vercel\.app$/.test(sanitizedOrigin)) {
        return callback(null, true);
      }

      return callback(
        new AppError(403, 'Akses lintas-domain tidak diizinkan oleh kebijakan CORS', 'CORS_FORBIDDEN')
      );
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    credentials: true,
  })
);

if (config.nodeEnv !== 'test') {
  app.use(
    morgan(config.nodeEnv === 'development' ? 'dev' : 'combined', {
      skip: (req) => req.url.startsWith('/socket.io'),
    })
  );
}

// Tangani polling socket.io dari browser/watcher dev agar tidak memicu 404
app.use('/socket.io', (req, res) => res.status(204).end());

// Body Parser Middleware (dibatasi 1mb untuk mencegah serangan DoS payload besar pada API teks)
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Health check root probe
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'UP',
    timestamp: new Date().toISOString()
  });
});

// Daftarkan API router dengan prefix /api/v1 dan rate limiter global
app.use('/api/v1', globalLimiter, apiRoutes);

// Penanganan Rute Tidak Ditemukan & Global Error
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
