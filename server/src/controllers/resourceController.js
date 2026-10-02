const { db } = require('../config/firebase');
const { successResponse, errorResponse } = require('../utils/responseHandler');

/**
 * Browse resources with search, category, type, and seller filtering
 */
const getResources = async (req, res, next) => {
  try {
    const {
      search,
      categoryId,
      resourceType, // 'sell', 'exchange', 'share'
      sellerType,   // 'student', 'store'
      userId,
      minPrice,
      maxPrice,
      status
    } = req.query;

    const snapshot = await db.collection('resources').get();
    let resources = snapshot.docs.map(doc => ({
      resourceId: doc.id,
      ...doc.data()
    }));

    // Filter by specific user if requested (e.g. for User Dashboard)
    if (userId) {
      resources = resources.filter(r => r.userId === userId);
    }

    // Filter by status (default: approved for public marketplace, but if userId is passed without status, show all owned items)
    if (status && status !== 'all') {
      resources = resources.filter(r => r.status === status);
    } else if (!status && !userId) {
      resources = resources.filter(r => r.status === 'approved');
    }

    // Category filter
    if (categoryId) {
      resources = resources.filter(r => r.categoryId === categoryId);
    }

    // Resource Type filter (sell, exchange, share)
    if (resourceType) {
      resources = resources.filter(r => r.resourceType === resourceType);
    }

    // Seller Type filter (student vs store)
    if (sellerType) {
      resources = resources.filter(r => r.sellerType === sellerType);
    }

    // Price range filters
    if (minPrice !== undefined && minPrice !== '') {
      resources = resources.filter(r => (r.price || 0) >= parseFloat(minPrice));
    }
    if (maxPrice !== undefined && maxPrice !== '') {
      resources = resources.filter(r => (r.price || 0) <= parseFloat(maxPrice));
    }

    // Keyword search (title, description, exchange preference)
    if (search && search.trim() !== '') {
      const q = search.toLowerCase().trim();
      resources = resources.filter(r =>
        (r.title && r.title.toLowerCase().includes(q)) ||
        (r.description && r.description.toLowerCase().includes(q)) ||
        (r.exchangePreference && r.exchangePreference.toLowerCase().includes(q))
      );
    }

    return successResponse(res, resources, `Found ${resources.length} academic resources`);
  } catch (error) {
    next(error);
  }
};

/**
 * Get single resource details
 */
const getResourceById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const doc = await db.collection('resources').doc(id).get();

    if (!doc.exists) {
      return errorResponse(res, 'Academic resource not found', 404);
    }

    const resource = { resourceId: doc.id, ...doc.data() };

    // Fetch seller information
    if (resource.userId) {
      const userDoc = await db.collection('users').doc(resource.userId).get();
      if (userDoc.exists) {
        const u = userDoc.data();
        resource.seller = {
          name: u.name,
          department: u.department,
          phone: u.phone,
          role: u.role
        };
      }
    }

    // If store, fetch store details
    if (resource.storeId) {
      const storeDoc = await db.collection('stores').doc(resource.storeId).get();
      if (storeDoc.exists) {
        resource.store = storeDoc.data();
      }
    }

    return successResponse(res, resource, 'Resource details retrieved');
  } catch (error) {
    next(error);
  }
};

/**
 * Create a new academic resource listing (Student or Store)
 */
const createResource = async (req, res, next) => {
  try {
    const {
      title,
      description,
      categoryId,
      categoryName,
      price,
      resourceType = 'sell', // 'sell', 'exchange', 'share'
      exchangePreference,
      condition = 'Used - Good',
      stockQuantity = 1,
      campusPickupLocation
    } = req.body;

    if (!title || !categoryId) {
      return errorResponse(res, 'Title and Category are required', 400);
    }

    const isStore = req.user.role === 'store';
    const initialStatus = 'approved'; // Can also be set to 'pending' if strict admin moderation is enforced

    const newResource = {
      userId: req.user.userId,
      sellerType: isStore ? 'store' : 'student',
      storeId: req.user.storeId || null,
      categoryId,
      categoryName: categoryName || 'Academic Resource',
      title,
      description: description || '',
      price: resourceType === 'sell' ? (parseFloat(price) || 0) : 0,
      resourceType,
      exchangePreference: resourceType === 'exchange' ? exchangePreference : null,
      condition: isStore ? (condition || 'New') : condition,
      stockQuantity: isStore ? (parseInt(stockQuantity, 10) || 1) : 1,
      campusPickupLocation: campusPickupLocation || null,
      imageUrl: req.body.imageUrl || null,
      status: initialStatus,
      createdAt: new Date().toISOString()
    };

    const docRef = await db.collection('resources').add(newResource);
    return successResponse(res, { resourceId: docRef.id, ...newResource }, 'Academic resource listed successfully', 201);
  } catch (error) {
    next(error);
  }
};

/**
 * Update an existing resource listing
 */
const updateResource = async (req, res, next) => {
  try {
    const { id } = req.params;
    const docRef = db.collection('resources').doc(id);
    const existing = await docRef.get();

    if (!existing.exists) {
      return errorResponse(res, 'Resource not found', 404);
    }

    const data = existing.data();
    // Only owner or admin can edit
    if (data.userId !== req.user.userId && req.user.role !== 'administrator') {
      return errorResponse(res, 'Not authorized to edit this listing', 403);
    }

    await docRef.update({
      ...req.body,
      updatedAt: new Date().toISOString()
    });

    const updatedDoc = await docRef.get();
    return successResponse(res, { resourceId: id, ...updatedDoc.data() }, 'Resource updated successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * Delete / Archive resource listing
 */
const deleteResource = async (req, res, next) => {
  try {
    const { id } = req.params;
    const docRef = db.collection('resources').doc(id);
    const existing = await docRef.get();

    if (!existing.exists) {
      return errorResponse(res, 'Resource not found', 404);
    }

    const data = existing.data();
    if (data.userId !== req.user.userId && req.user.role !== 'administrator') {
      return errorResponse(res, 'Not authorized to delete this listing', 403);
    }

    await docRef.delete();
    return successResponse(res, null, 'Resource removed successfully');
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getResources,
  getResourceById,
  createResource,
  updateResource,
  deleteResource
};
