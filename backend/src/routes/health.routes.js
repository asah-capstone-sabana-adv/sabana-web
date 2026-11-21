const express = require('express');
const router = express.Router();
const { pool } = require('../config/database');
const { success } = require('../utils/response');

router.get('/', (req, res) => {
  res.status(200).json({
    message: 'Selamat datang di API Sabana Adventure',
    status: 'UP',
    version: '0.2.0',
    health: '/api/v1/health'
  });
});

router.get('/health', async (req, res, next) => {
  try {
    let isDbConnected = false;
    try {
      await pool.query('SELECT 1');
      isDbConnected = true;
    } catch (e) {
      isDbConnected = false;
    }

    const now = new Date().toISOString();

    if (!isDbConnected) {
      return res.status(503).json({
        status: 'DOWN',
        timestamp: now,
        database: 'DISCONNECTED',
        code: 'DATABASE_UNAVAILABLE',
        message: 'Koneksi ke basis data terputus',
      });
    }

    return res.status(200).json({
      status: 'UP',
      timestamp: now,
      database: 'CONNECTED',
      uptime_seconds: Math.floor(process.uptime()),
      version: '0.2.0',
      message: 'Layanan API berjalan dengan baik',
      data: {
        status: 'UP',
        timestamp: now,
        database: 'CONNECTED',
      },
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
