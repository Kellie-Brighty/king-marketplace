const { db } = require('../config/firebase');
const { successResponse, errorResponse } = require('../utils/responseHandler');

/**
 * Onboard / Register an External Store or Campus Vendor
 */
const registerStore = async (req, res, next) => {
  try {
    const { storeName, description, campusLocation, phone, whatsapp, logoUrl } = req.body;

    if (!storeName || !campusLocation) {
      return errorResponse(res, 'Store name and campus pickup location are required', 400);
    }

    const newStore = {
      userId: req.user.userId,
      storeName,
      description: description || '',
      campusLocation,
      phone: phone || req.user.phone || '',
      whatsapp: whatsapp || '',
      logoUrl: logoUrl || '',
      verificationStatus: 'verified', // Set to 'verified' for immediate demo / 'pending' for admin review
      rating: 5.0,
      reviewCount: 0,
      createdAt: new Date().toISOString()
    };

    const docRef = await db.collection('stores').add(newStore);
    const storeId = docRef.id;

    // Update user record with store role & storeId
    await db.collection('users').doc(req.user.userId).update({
      role: 'store',
      storeId
    });

    return successResponse(res, { storeId, ...newStore }, 'Store registered successfully', 201);
  } catch (error) {
    next(error);
  }
};

/**
 * Get all verified campus stores
 */
const getVerifiedStores = async (req, res, next) => {
  try {
    const snapshot = await db.collection('stores').get();
    const stores = snapshot.docs
      .map(doc => ({ storeId: doc.id, ...doc.data() }))
      .filter(s => s.verificationStatus === 'verified');

    return successResponse(res, stores, 'Verified campus stores retrieved');
  } catch (error) {
    next(error);
  }
};

/**
 * Get a specific store's public profile and live catalog
 */
const getStoreById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const storeDoc = await db.collection('stores').doc(id).get();

    if (!storeDoc.exists) {
      return errorResponse(res, 'Store not found', 404);
    }

    const store = { storeId: storeDoc.id, ...storeDoc.data() };

    // Fetch store inventory from resources collection
    const resourcesSnapshot = await db.collection('resources').get();
    const inventory = resourcesSnapshot.docs
      .map(doc => ({ resourceId: doc.id, ...doc.data() }))
      .filter(r => r.storeId === id && r.status === 'approved');

    return successResponse(res, { store, inventory }, 'Store profile and inventory loaded');
  } catch (error) {
    next(error);
  }
};

module.exports = {
  registerStore,
  getVerifiedStores,
  getStoreById
};
