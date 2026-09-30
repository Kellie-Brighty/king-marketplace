const { db } = require('../config/firebase');
const { successResponse, errorResponse } = require('../utils/responseHandler');

/**
 * Get all active academic categories
 */
const getCategories = async (req, res, next) => {
  try {
    const snapshot = await db.collection('categories').get();
    const categories = snapshot.docs.map(doc => ({
      categoryId: doc.id,
      ...doc.data()
    }));

    return successResponse(res, categories, 'Categories retrieved successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * Admin: Create a new academic category
 */
const createCategory = async (req, res, next) => {
  try {
    const { categoryName, description } = req.body;

    if (!categoryName) {
      return errorResponse(res, 'Category name is required', 400);
    }

    const autoId = 'cat_' + categoryName.toLowerCase().replace(/[^a-z0-9]/g, '_');
    const newCategory = {
      categoryId: autoId,
      categoryName,
      description: description || '',
      createdAt: new Date().toISOString()
    };

    await db.collection('categories').doc(autoId).set(newCategory);
    return successResponse(res, newCategory, 'Category created successfully', 201);
  } catch (error) {
    next(error);
  }
};

/**
 * Admin: Delete an academic category
 */
const deleteCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    await db.collection('categories').doc(id).delete();
    return successResponse(res, { categoryId: id }, 'Category deleted successfully');
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCategories,
  createCategory,
  deleteCategory
};
