const { db } = require('../config/firebase');
const { successResponse, errorResponse } = require('../utils/responseHandler');

/**
 * Get all notifications for the authenticated user
 */
const getNotifications = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const snapshot = await db.collection('notifications').get();

    const notifications = snapshot.docs
      .map(doc => ({ notificationId: doc.id, id: doc.id, ...doc.data() }))
      .filter(n => n.userId === userId)
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

    return successResponse(res, notifications, 'Notifications retrieved');
  } catch (error) {
    next(error);
  }
};

/**
 * Mark a single notification as read
 */
const markAsRead = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;

    const notifDoc = await db.collection('notifications').doc(id).get();
    if (!notifDoc.exists) {
      return errorResponse(res, 'Notification not found', 404);
    }

    const notif = notifDoc.data();
    if (notif.userId !== userId && req.user.role !== 'administrator') {
      return errorResponse(res, 'Not authorized', 403);
    }

    await db.collection('notifications').doc(id).update({
      read: true,
      updatedAt: new Date().toISOString()
    });

    return successResponse(res, { notificationId: id, read: true }, 'Notification marked as read');
  } catch (error) {
    next(error);
  }
};

/**
 * Mark all notifications as read for authenticated user
 */
const markAllAsRead = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const snapshot = await db.collection('notifications').get();

    const userNotifs = snapshot.docs
      .filter(doc => doc.data().userId === userId && !doc.data().read);

    const updatePromises = userNotifs.map(doc => 
      db.collection('notifications').doc(doc.id).update({
        read: true,
        updatedAt: new Date().toISOString()
      })
    );

    await Promise.all(updatePromises);

    return successResponse(res, { updatedCount: userNotifs.length }, 'All notifications marked as read');
  } catch (error) {
    next(error);
  }
};

/**
 * Clear all notifications for authenticated user
 */
const clearAll = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const snapshot = await db.collection('notifications').get();

    const userNotifs = snapshot.docs
      .filter(doc => doc.data().userId === userId);

    const deletePromises = userNotifs.map(doc => 
      db.collection('notifications').doc(doc.id).delete()
    );

    await Promise.all(deletePromises);

    return successResponse(res, { deletedCount: userNotifs.length }, 'All notifications cleared');
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getNotifications,
  markAsRead,
  markAllAsRead,
  clearAll
};
