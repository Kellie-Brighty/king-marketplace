const { db } = require('../config/firebase');
const { successResponse, errorResponse } = require('../utils/responseHandler');

/**
 * Get platform metrics and analytics
 */
const getPlatformStats = async (req, res, next) => {
  try {
    const [usersSnap, resourcesSnap, storesSnap, transSnap] = await Promise.all([
      db.collection('users').get(),
      db.collection('resources').get(),
      db.collection('stores').get(),
      db.collection('transactions').get()
    ]);

    const users = usersSnap.docs.map(d => d.data());
    const resources = resourcesSnap.docs.map(d => d.data());
    const stores = storesSnap.docs.map(d => d.data());
    const transactions = transSnap.docs.map(d => d.data());

    const totalVolume = transactions.reduce((acc, t) => acc + (t.amount || 0), 0);

    const stats = {
      totalUsers: users.length,
      studentCount: users.filter(u => u.role === 'student').length,
      storeCount: stores.length,
      adminCount: users.filter(u => u.role === 'administrator').length,
      verifiedStores: stores.filter(s => s.verificationStatus === 'verified').length,
      pendingStoreVerifications: stores.filter(s => s.verificationStatus === 'pending').length,
      totalListings: resources.length,
      pendingListings: resources.filter(r => r.status === 'pending').length,
      approvedListings: resources.filter(r => r.status === 'approved').length,
      peerListings: resources.filter(r => r.sellerType === 'student').length,
      storeListings: resources.filter(r => r.sellerType === 'store').length,
      totalTransactions: transactions.length,
      grossMerchandiseValue: totalVolume
    };

    return successResponse(res, stats, 'Platform analytics retrieved');
  } catch (error) {
    next(error);
  }
};

/**
 * Get all stores for admin management (including pending & rejected)
 */
const getAllStores = async (req, res, next) => {
  try {
    const snapshot = await db.collection('stores').get();
    const stores = snapshot.docs.map(doc => ({ storeId: doc.id, ...doc.data() }));
    return successResponse(res, stores, 'All stores retrieved');
  } catch (error) {
    next(error);
  }
};

/**
 * Review and update store verification status (Approve / Reject)
 */
const reviewStoreVerification = async (req, res, next) => {
  try {
    const { storeId } = req.params;
    const { verificationStatus } = req.body; // 'verified' | 'rejected'

    if (!['verified', 'rejected', 'pending'].includes(verificationStatus)) {
      return errorResponse(res, 'Invalid verification status', 400);
    }

    const storeRef = db.collection('stores').doc(storeId);
    const storeDoc = await storeRef.get();

    if (!storeDoc.exists) {
      return errorResponse(res, 'Store not found', 404);
    }

    await storeRef.update({
      verificationStatus,
      reviewedAt: new Date().toISOString()
    });

    return successResponse(res, { storeId, verificationStatus }, `Store verification status updated to ${verificationStatus}`);
  } catch (error) {
    next(error);
  }
};

/**
 * Get all resources for the admin moderation queue
 */
const getAllResourcesForModeration = async (req, res, next) => {
  try {
    const snapshot = await db.collection('resources').get();
    const resources = snapshot.docs.map(doc => ({ resourceId: doc.id, ...doc.data() }));
    return successResponse(res, resources, 'All resources retrieved for moderation');
  } catch (error) {
    next(error);
  }
};

/**
 * Moderate a resource listing (Approve / Reject)
 */
const moderateResource = async (req, res, next) => {
  try {
    const { resourceId } = req.params;
    const { status } = req.body; // 'approved' | 'rejected' | 'pending'

    const resRef = db.collection('resources').doc(resourceId);
    const doc = await resRef.get();

    if (!doc.exists) {
      return errorResponse(res, 'Resource not found', 404);
    }

    await resRef.update({
      status,
      moderatedAt: new Date().toISOString()
    });

    return successResponse(res, { resourceId, status }, `Resource status updated to ${status}`);
  } catch (error) {
    next(error);
  }
};

/**
 * Get all registered users for admin oversight
 */
const getAllUsers = async (req, res, next) => {
  try {
    const snapshot = await db.collection('users').get();
    const users = snapshot.docs.map(d => ({ userId: d.id, ...d.data() }));

    return successResponse(res, users, 'Users retrieved');
  } catch (error) {
    next(error);
  }
};

/**
 * Update user role (e.g. elevate to administrator)
 */
const updateUserRole = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { role } = req.body;

    if (!['student', 'store', 'administrator'].includes(role)) {
      return errorResponse(res, 'Invalid role specified', 400);
    }

    const userRef = db.collection('users').doc(userId);
    const userDoc = await userRef.get();

    if (!userDoc.exists) {
      return errorResponse(res, 'User not found', 404);
    }

    await userRef.update({
      role,
      updatedAt: new Date().toISOString()
    });

    return successResponse(res, { userId, role }, `User role updated to ${role}`);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPlatformStats,
  getAllStores,
  reviewStoreVerification,
  getAllResourcesForModeration,
  moderateResource,
  getAllUsers,
  updateUserRole
};
