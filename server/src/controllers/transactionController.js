const { db } = require('../config/firebase');
const { successResponse, errorResponse } = require('../utils/responseHandler');

/**
 * Initiate an academic transaction (Purchase, Swap Request, or Store Reservation)
 */
const createTransaction = async (req, res, next) => {
  try {
    const { resourceId, quantity = 1, transactionType = 'purchase', notes } = req.body;
    const buyerId = req.user.userId;

    if (!resourceId) {
      return errorResponse(res, 'Resource ID is required', 400);
    }

    const resourceDoc = await db.collection('resources').doc(resourceId).get();
    if (!resourceDoc.exists) {
      return errorResponse(res, 'Resource not found', 404);
    }

    const resource = resourceDoc.data();

    // Prevent buying own listing
    if (resource.userId === buyerId) {
      return errorResponse(res, 'Cannot initiate a transaction for your own item', 400);
    }

    const totalAmount = (resource.price || 0) * quantity;

    const newTransaction = {
      buyerId,
      buyerName: req.user.name || 'Student Buyer',
      sellerId: resource.userId,
      storeId: resource.storeId || null,
      resourceId,
      resourceTitle: resource.title,
      sellerType: resource.sellerType || 'student',
      quantity,
      amount: totalAmount,
      transactionType, // 'purchase', 'exchange', 'store_pickup'
      notes: notes || '',
      status: resource.sellerType === 'store' ? 'pending_pickup' : 'in_progress',
      transactionDate: new Date().toISOString()
    };

    const docRef = await db.collection('transactions').add(newTransaction);

    // If store purchase, decrement stock quantity
    if (resource.sellerType === 'store' && resource.stockQuantity) {
      const remainingStock = Math.max(0, resource.stockQuantity - quantity);
      await db.collection('resources').doc(resourceId).update({
        stockQuantity: remainingStock
      });
    }

    // Notify seller of incoming order / swap request
    try {
      const code = `KNG-${docRef.id.slice(-6).toUpperCase()}`;
      await db.collection('notifications').doc(`order_${docRef.id}`).set({
        userId: resource.userId,
        title: 'New Order Received! 📦',
        message: `${newTransaction.buyerName} placed an order for "${resource.title}". Digital Code: ${code}`,
        type: 'order',
        read: false,
        metadata: {
          transactionId: docRef.id,
          resourceId,
          buyerId,
          code
        },
        createdAt: new Date().toISOString()
      }, { merge: true });
    } catch (notifErr) {
      console.warn('Could not persist notification for new transaction:', notifErr.message);
    }

    return successResponse(
      res,
      { transactionId: docRef.id, ...newTransaction },
      'Transaction initiated successfully',
      201
    );
  } catch (error) {
    next(error);
  }
};

/**
 * Update transaction / order status
 */
const updateTransactionStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body; // 'ready_for_pickup', 'completed', 'cancelled'

    const transDoc = await db.collection('transactions').doc(id).get();
    if (!transDoc.exists) {
      return errorResponse(res, 'Transaction not found', 404);
    }

    const trans = transDoc.data();
    // Only buyer, seller, or admin can update status
    const userId = req.user.userId;
    if (trans.buyerId !== userId && trans.sellerId !== userId && req.user.role !== 'administrator') {
      return errorResponse(res, 'Not authorized to update this transaction', 403);
    }

    await db.collection('transactions').doc(id).update({
      status,
      updatedAt: new Date().toISOString()
    });

    // If completed and student item, mark resource as sold
    if (status === 'completed' && trans.sellerType === 'student') {
      await db.collection('resources').doc(trans.resourceId).update({
        status: 'sold'
      });
    }

    // Notify the other party about the status update
    try {
      const recipientId = userId === trans.buyerId ? trans.sellerId : trans.buyerId;
      let title = 'Order Update';
      let message = `Order for "${trans.resourceTitle}" status changed to ${status.replace('_', ' ')}.`;

      if (status === 'ready_for_pickup') {
        title = 'Item Ready for Pickup! 📍';
        message = `Your order for "${trans.resourceTitle}" is ready for pickup at campus collection point.`;
      } else if (status === 'completed') {
        title = 'Handshake Confirmed! 🤝';
        message = `Transaction for "${trans.resourceTitle}" has been verified and completed.`;
      } else if (status === 'cancelled') {
        title = 'Order Cancelled ❌';
        message = `The order for "${trans.resourceTitle}" was cancelled.`;
      }

      await db.collection('notifications').add({
        userId: recipientId,
        title,
        message,
        type: 'order',
        read: false,
        metadata: {
          transactionId: id,
          resourceId: trans.resourceId,
          status
        },
        createdAt: new Date().toISOString()
      });
    } catch (notifErr) {
      console.warn('Could not persist notification for transaction update:', notifErr.message);
    }

    return successResponse(res, { transactionId: id, status }, 'Transaction status updated');
  } catch (error) {
    next(error);
  }
};

/**
 * Get all transactions for current user (as buyer or seller)
 */
const getUserTransactions = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const snapshot = await db.collection('transactions').get();

    const userTransactions = snapshot.docs
      .map(doc => ({ transactionId: doc.id, ...doc.data() }))
      .filter(t => t.buyerId === userId || t.sellerId === userId);

    return successResponse(res, userTransactions, 'User transactions retrieved');
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createTransaction,
  updateTransactionStatus,
  getUserTransactions
};
