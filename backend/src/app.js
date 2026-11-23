const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const config = require('./config/env');
const apiRoutes = require('./routes');
const { errorHandler, notFoundHandler } = require('./middlewares/error.middleware');

const app = express();

// Security & Logging Middleware
app.set('trust proxy', 1); // Diperlukan saat di-deploy di belakang proxy (Render, Cloudflare, Nginx)
app.use(helmet());
app.use(cors());

if (config.nodeEnv !== 'test') {
  app.use(
    morgan(config.nodeEnv === 'development' ? 'dev' : 'combined', {
      skip: (req) => req.url.startsWith('/socket.io'),
    })
  );
}

// Tangani polling socket.io dari browser/watcher dev agar tidak memicu 404
app.use('/socket.io', (req, res) => res.status(204).end());

// Body Parser Middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Health check root probe
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'UP',
    timestamp: new Date().toISOString()
  });
});

// Daftarkan API router dengan prefix /api/v1
app.use('/api/v1', apiRoutes);

// Penanganan Rute Tidak Ditemukan & Global Error
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
