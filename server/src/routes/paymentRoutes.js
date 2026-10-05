const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const { verifyAuth } = require('../middleware/auth');

// Public route to fetch Paystack public configuration
router.get('/config', paymentController.getPaymentConfig);

// Protected payment routes
router.post('/initialize', verifyAuth, paymentController.initializePayment);
router.get('/verify/:reference', verifyAuth, paymentController.verifyPayment);
router.post('/pay-order/:transactionId', verifyAuth, paymentController.payExistingOrder);

module.exports = router;
