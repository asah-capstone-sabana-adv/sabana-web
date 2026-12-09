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
const assistantRoutes = require('./assistant.routes');
const estimateRoutes = require('./estimate.routes');
const exportRoutes = require('./export.routes');
const insightRoutes = require('./insight.routes');
const dashboardRoutes = require('./dashboard.routes');
const publicRoutes = require('./public.routes');
const telegramRoutes = require('./telegram.routes');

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
router.use('/assistant', assistantRoutes);
router.use('/estimates', estimateRoutes);
router.use('/exports', exportRoutes);
router.use('/insights', insightRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/public', publicRoutes);
router.use('/integrations/telegram', telegramRoutes);

module.exports = router;
