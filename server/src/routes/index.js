const express = require('express');
const router = express.Router();

const authRoutes = require('./authRoutes');
const categoryRoutes = require('./categoryRoutes');
const resourceRoutes = require('./resourceRoutes');
const storeRoutes = require('./storeRoutes');
const transactionRoutes = require('./transactionRoutes');
const chatRoutes = require('./chatRoutes');
const adminRoutes = require('./adminRoutes');
const notificationRoutes = require('./notificationRoutes');
const paymentRoutes = require('./paymentRoutes');

// Health Check
router.get('/health', (req, res) => {
  res.json({
    status: 'online',
    system: 'Academic E-Commerce API',
    version: '1.0.0',
    timestamp: new Date().toISOString()
  });
});

// API v1 Routes
router.use('/auth', authRoutes);
router.use('/categories', categoryRoutes);
router.use('/resources', resourceRoutes);
router.use('/stores', storeRoutes);
router.use('/transactions', transactionRoutes);
router.use('/chat', chatRoutes);
router.use('/notifications', notificationRoutes);
router.use('/payments', paymentRoutes);
router.use('/admin', adminRoutes);

module.exports = router;
