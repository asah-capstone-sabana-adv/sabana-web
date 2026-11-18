const express = require('express');
const router = express.Router();

const healthRoutes = require('./health.routes');

// Pasang rute dasar
router.use('/', healthRoutes);

// Pendaftaran rute modul aplikasi:
// router.use('/auth', authRoutes);
// router.use('/items', itemRoutes);
// router.use('/orders', orderRoutes);
// router.use('/recaps', recapRoutes);
// router.use('/overview', overviewRoutes);
// router.use('/stock', stockRoutes);

module.exports = router;
