const express = require('express');
const router = express.Router();
const categoryController = require('../controllers/categoryController');
const { verifyAuth } = require('../middleware/auth');
const { requireAdmin } = require('../middleware/roleCheck');

router.get('/', categoryController.getCategories);
router.post('/', verifyAuth, requireAdmin, categoryController.createCategory);
router.delete('/:id', verifyAuth, requireAdmin, categoryController.deleteCategory);

module.exports = router;
