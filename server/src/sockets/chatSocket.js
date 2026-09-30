const { db } = require('../config/firebase');

/**
 * Socket.io Real-time Chat Handler
 */
const initChatSocket = (io) => {
  io.on('connection', (socket) => {
    console.log(`🔌 Client connected to Socket.io: ${socket.id}`);

    // Join specific conversation room
    socket.on('join_conversation', ({ conversationId, userId }) => {
      socket.join(conversationId);
      console.log(`👤 User ${userId} joined conversation: ${conversationId}`);
    });

    // Handle real-time incoming chat message
    socket.on('send_message', async (data) => {
      try {
        const { conversationId, senderId, senderName, receiverId, message, resourceId } = data;

        const messageData = {
          conversationId,
          senderId,
          senderName: senderName || 'Student',
          receiverId,
          message,
          sentAt: new Date().toISOString(),
          status: 'delivered'
        };

        // Persist message to database
        await db.collection('messages').add(messageData);

        // Update conversation summary
        const participants = [senderId, receiverId].sort();
        await db.collection('conversations').doc(conversationId).set({
          conversationId,
          participants,
          lastMessage: message,
          resourceId: resourceId || null,
          updatedAt: new Date().toISOString()
        }, { merge: true });

        // Broadcast to everyone in the conversation room
        io.to(conversationId).emit('new_message', messageData);
      } catch (err) {
        console.error('Socket send_message error:', err);
        socket.emit('error', { message: 'Failed to send message via socket' });
      }
    });

    // Handle typing indicators
    socket.on('typing', ({ conversationId, senderName, isTyping }) => {
      socket.to(conversationId).emit('user_typing', { senderName, isTyping });
    });

    socket.on('disconnect', () => {
      console.log(`🔌 Client disconnected: ${socket.id}`);
    });
  });
};

module.exports = {
  initChatSocket
};
