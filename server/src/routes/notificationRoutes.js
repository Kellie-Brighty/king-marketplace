const express = require('express');
const router = express.Router();
const notificationController = require('../controllers/notificationController');
const { verifyAuth } = require('../middleware/auth');

router.get('/', verifyAuth, notificationController.getNotifications);
router.patch('/mark-all-read', verifyAuth, notificationController.markAllAsRead);
router.patch('/:id/read', verifyAuth, notificationController.markAsRead);
router.delete('/', verifyAuth, notificationController.clearAll);

module.exports = router;
