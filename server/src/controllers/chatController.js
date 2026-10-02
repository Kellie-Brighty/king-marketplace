const { db } = require('../config/firebase');
const { successResponse, errorResponse } = require('../utils/responseHandler');

/**
 * Get all conversations for the authenticated user
 */
const getConversations = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const snapshot = await db.collection('conversations').get();

    const userConversations = snapshot.docs
      .map(doc => ({ conversationId: doc.id, ...doc.data() }))
      .filter(c => c.participants && c.participants.includes(userId))
      .sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0));

    return successResponse(res, userConversations, 'Conversations retrieved');
  } catch (error) {
    next(error);
  }
};

/**
 * Get messages inside conversations/{conversationId}/messages
 */
const getMessages = async (req, res, next) => {
  try {
    const { conversationId } = req.params;
    
    // In live Firestore, subcollection query: db.collection('conversations').doc(conversationId).collection('messages')
    // In our dual-mode compatibility layer:
    let messages = [];
    if (db.collection('conversations').doc(conversationId).collection) {
      const snap = await db.collection('conversations').doc(conversationId).collection('messages').orderBy('sentAt', 'asc').get();
      messages = snap.docs.map(doc => ({ messageId: doc.id, ...doc.data() }));
    } else {
      const snap = await db.collection('messages').get();
      messages = snap.docs
        .map(doc => ({ messageId: doc.id, ...doc.data() }))
        .filter(m => m.conversationId === conversationId)
        .sort((a, b) => new Date(a.sentAt) - new Date(b.sentAt));
    }

    return successResponse(res, messages, 'Messages retrieved');
  } catch (error) {
    next(error);
  }
};

/**
 * Send a message and update conversation preview
 */
const sendMessage = async (req, res, next) => {
  try {
    const { recipientId, message, resourceId, resourceTitle } = req.body;
    const senderId = req.user.userId;

    if (!recipientId || !message) {
      return errorResponse(res, 'Recipient ID and message content are required', 400);
    }

    const participants = [senderId, recipientId].sort();
    const convId = `conv_${participants[0]}_${participants[1]}`;

    // Top-level conversation document
    await db.collection('conversations').doc(convId).set({
      conversationId: convId,
      participants,
      lastMessage: message,
      resourceId: resourceId || null,
      resourceTitle: resourceTitle || null,
      updatedAt: new Date().toISOString()
    }, { merge: true });

    // Message payload conforming to Chapter 3 spec
    const newMessage = {
      conversationId: convId,
      senderId,
      senderName: req.user.name || 'User',
      receiverId: recipientId,
      message,
      sentAt: new Date().toISOString(),
      status: 'delivered'
    };

    let messageId;
    if (db.collection('conversations').doc(convId).collection) {
      const ref = await db.collection('conversations').doc(convId).collection('messages').add(newMessage);
      messageId = ref.id;
    } else {
      const ref = await db.collection('messages').add(newMessage);
      messageId = ref.id;
    }

    // Push notification to message recipient
    try {
      const senderDisplayName = req.user.name || 'Campus Peer';
      await db.collection('notifications').add({
        userId: recipientId,
        title: `New Message from ${senderDisplayName} 💬`,
        message: message.length > 80 ? message.slice(0, 77) + '...' : message,
        type: 'message',
        read: false,
        metadata: {
          conversationId: convId,
          senderId,
          senderName: senderDisplayName,
          resourceId: resourceId || null,
          resourceTitle: resourceTitle || null
        },
        createdAt: new Date().toISOString()
      });
    } catch (notifErr) {
      console.warn('Could not persist message notification:', notifErr.message);
    }

    return successResponse(res, { messageId, ...newMessage }, 'Message sent successfully', 201);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getConversations,
  getMessages,
  sendMessage
};
