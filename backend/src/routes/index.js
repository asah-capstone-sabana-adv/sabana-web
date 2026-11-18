const express = require('express');
const router = express.Router();

const healthRoutes = require('./health.routes');
const authRoutes = require('./auth.routes');
const itemRoutes = require('./item.routes');

// Pasang rute dasar
router.use('/', healthRoutes);

// Pendaftaran rute modul aplikasi
router.use('/auth', authRoutes);
router.use('/items', itemRoutes);

module.exports = router;
