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
    let dbStatus = 'disconnected';
    try {
      await pool.query('SELECT 1');
      dbStatus = 'connected';
    } catch (e) {
      dbStatus = 'error';
    }

    return success(res, {
      message: 'Layanan API berjalan dengan baik',
      data: {
        status: 'UP',
        timestamp: new Date().toISOString(),
        uptime_seconds: Math.floor(process.uptime()),
        database: dbStatus,
        version: '0.2.0'
      }
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
