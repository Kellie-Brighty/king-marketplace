const { db } = require('../config/firebase');
const config = require('../config');
const { successResponse, errorResponse } = require('../utils/responseHandler');

/**
 * Initialize a Paystack payment session for an academic purchase
 */
const initializePayment = async (req, res, next) => {
  try {
    const { resourceId, quantity = 1, notes } = req.body;
    const buyerId = req.user.userId;
    const buyerEmail = req.user.email || 'student@oauife.edu.ng';
    const buyerName = req.user.name || 'Student Buyer';

    if (!resourceId) {
      return errorResponse(res, 'Resource ID is required', 400);
    }

    const resourceDoc = await db.collection('resources').doc(resourceId).get();
    if (!resourceDoc.exists) {
      return errorResponse(res, 'Academic resource not found', 404);
    }

    const resource = resourceDoc.data();

    // Prevent buying own listing
    if (resource.userId === buyerId) {
      return errorResponse(res, 'Cannot purchase your own academic listing', 400);
    }

    // Check store inventory if applicable
    if (resource.sellerType === 'store' && resource.stockQuantity !== undefined && resource.stockQuantity < quantity) {
      return errorResponse(res, `Only ${resource.stockQuantity} item(s) available in store`, 400);
    }

    const totalAmount = (resource.price || 0) * quantity;
    if (totalAmount <= 0) {
      return errorResponse(res, 'Free resources or course swaps do not require payment', 400);
    }

    // Paystack takes amount in Kobo (1 NGN = 100 Kobo)
    const amountInKobo = Math.round(totalAmount * 100);
    const reference = `kng_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;

    // Create the initial transaction record in Firestore
    const newTransaction = {
      buyerId,
      buyerName,
      buyerEmail,
      sellerId: resource.userId,
      storeId: resource.storeId || null,
      resourceId,
      resourceTitle: resource.title,
      sellerType: resource.sellerType || 'student',
      quantity,
      amount: totalAmount,
      transactionType: resource.sellerType === 'store' ? 'store_pickup' : 'purchase',
      notes: notes || '',
      status: 'pending_payment',
      paymentStatus: 'pending',
      paymentMethod: 'paystack',
      paystackReference: reference,
      transactionDate: new Date().toISOString()
    };

    const docRef = await db.collection('transactions').add(newTransaction);
    const orderCode = `KNG-${docRef.id.slice(-6).toUpperCase()}`;

    // Call official Paystack REST API using native Node fetch (zero 3rd-party dependency risk)
    const paystackResponse = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${config.paystack.secretKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        email: buyerEmail,
        amount: amountInKobo,
        reference,
        callback_url: `${config.clientUrl}/?payment_ref=${reference}`,
        metadata: {
          transactionId: docRef.id,
          orderCode,
          resourceId,
          buyerId,
          buyerName,
          sellerId: resource.userId,
          resourceTitle: resource.title,
          custom_fields: [
            {
              display_name: 'Academic Item',
              variable_name: 'academic_item',
              value: resource.title
            },
            {
              display_name: 'Order Pickup Code',
              variable_name: 'order_pickup_code',
              value: orderCode
            }
          ]
        }
      })
    });

    const paystackData = await paystackResponse.json();

    if (!paystackResponse.ok || !paystackData.status) {
      console.error('Paystack initialization failed:', paystackData);
      return errorResponse(res, paystackData.message || 'Payment initialization with Paystack failed', 400);
    }

    return successResponse(
      res,
      {
        transactionId: docRef.id,
        orderCode,
        amount: totalAmount,
        reference,
        authorization_url: paystackData.data.authorization_url,
        access_code: paystackData.data.access_code,
        publicKey: config.paystack.publicKey
      },
      'Paystack payment initialized successfully',
      201
    );
  } catch (error) {
    next(error);
  }
};

/**
 * Verify a Paystack transaction by reference and update order status
 */
const verifyPayment = async (req, res, next) => {
  try {
    const { reference } = req.params;

    if (!reference) {
      return errorResponse(res, 'Payment reference is required', 400);
    }

    // Call official Paystack Verify endpoint
    const verifyResponse = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${config.paystack.secretKey}`,
        'Content-Type': 'application/json'
      }
    });

    const verifyData = await verifyResponse.json();

    if (!verifyResponse.ok || !verifyData.status) {
      return errorResponse(res, verifyData.message || 'Failed to verify transaction with Paystack', 400);
    }

    const { status, amount: paidKobo, channel, paid_at, id: paystackId, metadata } = verifyData.data;

    if (status !== 'success') {
      return errorResponse(res, `Payment was not successful. Status: ${status}`, 400);
    }

    // Locate the transaction record in Firestore
    let transactionDoc = null;
    let transactionId = metadata?.transactionId;

    if (transactionId) {
      const doc = await db.collection('transactions').doc(transactionId).get();
      if (doc.exists) transactionDoc = doc;
    }

    if (!transactionDoc) {
      const snap = await db.collection('transactions').where('paystackReference', '==', reference).limit(1).get();
      if (!snap.empty) {
        transactionDoc = snap.docs[0];
        transactionId = transactionDoc.id;
      }
    }

    if (!transactionDoc) {
      return errorResponse(res, 'Matching order record not found for this payment reference', 404);
    }

    const trans = transactionDoc.data();

    // Security check: verify paid amount matches expected amount in kobo
    const expectedKobo = Math.round(trans.amount * 100);
    if (paidKobo < expectedKobo) {
      return errorResponse(res, 'Payment amount mismatch detected. Please contact support.', 400);
    }

    const orderCode = `KNG-${transactionId.slice(-6).toUpperCase()}`;
    const nextStatus = trans.sellerType === 'store' ? 'pending_pickup' : 'in_progress';

    // Update transaction to paid and active
    const updatePayload = {
      paymentStatus: 'paid',
      status: nextStatus,
      paystackReference: reference,
      paystackTransactionId: paystackId || null,
      paymentMethod: 'paystack',
      channel: channel || 'card',
      paidAt: paid_at || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    await db.collection('transactions').doc(transactionId).update(updatePayload);

    // If store purchase, decrement stock quantity
    if (trans.sellerType === 'store' && trans.resourceId) {
      try {
        const resDoc = await db.collection('resources').doc(trans.resourceId).get();
        if (resDoc.exists) {
          const currentStock = resDoc.data().stockQuantity;
          if (currentStock !== undefined) {
            await resDoc.ref.update({
              stockQuantity: Math.max(0, currentStock - (trans.quantity || 1))
            });
          }
        }
      } catch (stockErr) {
        console.warn('Could not decrement store stock after payment:', stockErr.message);
      }
    }

    // Send real-time notifications to Seller and Buyer (deterministic doc IDs to avoid duplicates)
    try {
      // 1. Seller Notification
      await db.collection('notifications').doc(`pay_seller_${transactionId}`).set({
        userId: trans.sellerId,
        title: 'Payment Received via Paystack! 💳',
        message: `${trans.buyerName || 'A buyer'} paid ₦${Number(trans.amount).toLocaleString()} for "${trans.resourceTitle}". Digital Pickup Code: ${orderCode}`,
        type: 'order',
        read: false,
        metadata: {
          transactionId,
          resourceId: trans.resourceId,
          code: orderCode,
          paymentStatus: 'paid',
          reference
        },
        createdAt: new Date().toISOString()
      }, { merge: true });

      // 2. Buyer Receipt Notification
      await db.collection('notifications').doc(`pay_buyer_${transactionId}`).set({
        userId: trans.buyerId,
        title: 'Payment Confirmed! 🧾',
        message: `Your payment of ₦${Number(trans.amount).toLocaleString()} for "${trans.resourceTitle}" was successful. Show Code: ${orderCode} upon pickup.`,
        type: 'order',
        read: false,
        metadata: {
          transactionId,
          resourceId: trans.resourceId,
          code: orderCode,
          paymentStatus: 'paid',
          reference
        },
        createdAt: new Date().toISOString()
      }, { merge: true });
    } catch (notifErr) {
      console.warn('Real-time payment notification dispatch skipped:', notifErr.message);
    }

    return successResponse(
      res,
      {
        transaction: {
          transactionId,
          ...trans,
          ...updatePayload
        },
        reference,
        orderCode,
        amount: trans.amount,
        status: 'success'
      },
      'Payment verified and confirmed successfully',
      200
    );
  } catch (error) {
    next(error);
  }
};

/**
 * Initialize payment for an existing unpaid transaction
 */
const payExistingOrder = async (req, res, next) => {
  try {
    const { transactionId } = req.params;
    const buyerId = req.user.userId;
    const buyerEmail = req.user.email || 'student@oauife.edu.ng';

    const transDoc = await db.collection('transactions').doc(transactionId).get();
    if (!transDoc.exists) {
      return errorResponse(res, 'Transaction not found', 404);
    }

    const trans = transDoc.data();

    if (trans.buyerId !== buyerId) {
      return errorResponse(res, 'Unauthorized to pay for this transaction', 403);
    }

    if (trans.paymentStatus === 'paid') {
      return errorResponse(res, 'This transaction has already been paid', 400);
    }

    const totalAmount = trans.amount || 0;
    if (totalAmount <= 0) {
      return errorResponse(res, 'No payment required for this transaction', 400);
    }

    const amountInKobo = Math.round(totalAmount * 100);
    const reference = `kng_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    const orderCode = `KNG-${transactionId.slice(-6).toUpperCase()}`;

    // Update transaction with new paystack reference
    await transDoc.ref.update({
      paystackReference: reference,
      paymentMethod: 'paystack'
    });

    const paystackResponse = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${config.paystack.secretKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        email: buyerEmail,
        amount: amountInKobo,
        reference,
        callback_url: `${config.clientUrl}/?payment_ref=${reference}`,
        metadata: {
          transactionId,
          orderCode,
          resourceId: trans.resourceId,
          buyerId,
          sellerId: trans.sellerId,
          resourceTitle: trans.resourceTitle
        }
      })
    });

    const paystackData = await paystackResponse.json();

    if (!paystackResponse.ok || !paystackData.status) {
      return errorResponse(res, paystackData.message || 'Failed to initialize payment with Paystack', 400);
    }

    return successResponse(
      res,
      {
        transactionId,
        orderCode,
        amount: totalAmount,
        reference,
        authorization_url: paystackData.data.authorization_url,
        access_code: paystackData.data.access_code,
        publicKey: config.paystack.publicKey
      },
      'Payment initialized for order',
      200
    );
  } catch (error) {
    next(error);
  }
};

/**
 * Get Paystack public configuration for frontend
 */
const getPaymentConfig = (req, res) => {
  return successResponse(
    res,
    {
      publicKey: config.paystack.publicKey
    },
    'Paystack configuration retrieved'
  );
};

module.exports = {
  initializePayment,
  verifyPayment,
  payExistingOrder,
  getPaymentConfig
};
