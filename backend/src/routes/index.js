const express = require('express');
const router = express.Router();

const healthRoutes = require('./health.routes');
const authRoutes = require('./auth.routes');
const itemRoutes = require('./item.routes');
const orderRoutes = require('./order.routes');
const recapRoutes = require('./recap.routes');
const overviewRoutes = require('./overview.routes');
const stockRoutes = require('./stock.routes');
const chatRoutes = require('./chat.routes');

// Pasang rute dasar
router.use('/', healthRoutes);

// Pendaftaran rute modul aplikasi
router.use('/auth', authRoutes);
router.use('/items', itemRoutes);
router.use('/orders', orderRoutes);
router.use('/recaps', recapRoutes);
router.use('/overview', overviewRoutes);
router.use('/stock-conditions', stockRoutes);
router.use('/chat-extractions', chatRoutes);

module.exports = router;
