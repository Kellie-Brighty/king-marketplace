const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { verifyAuth } = require('../middleware/auth');

router.post('/sync', verifyAuth, authController.syncProfile);
router.get('/me', verifyAuth, authController.getProfile);
router.post('/claim-admin', verifyAuth, authController.claimAdminRole);
router.get('/admin-whitelist', authController.getAdminWhitelist);

module.exports = router;
