const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { verifyAuth } = require('../middleware/auth');
const { requireAdmin } = require('../middleware/roleCheck');

// All admin routes require authentication and administrator role
router.use(verifyAuth, requireAdmin);

router.get('/stats', adminController.getPlatformStats);
router.get('/stores', adminController.getAllStores);
router.patch('/stores/:storeId/verification', adminController.reviewStoreVerification);
router.get('/resources', adminController.getAllResourcesForModeration);
router.patch('/resources/:resourceId/moderation', adminController.moderateResource);
router.get('/users', adminController.getAllUsers);
router.patch('/users/:userId/role', adminController.updateUserRole);

module.exports = router;
