const express = require('express');
const router = express.Router();
const chatController = require('../controllers/chatController');
const { verifyAuth } = require('../middleware/auth');

router.get('/conversations', verifyAuth, chatController.getConversations);
router.get('/conversations/:conversationId/messages', verifyAuth, chatController.getMessages);
router.post('/messages', verifyAuth, chatController.sendMessage);

module.exports = router;
