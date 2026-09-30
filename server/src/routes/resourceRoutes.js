const express = require('express');
const router = express.Router();
const resourceController = require('../controllers/resourceController');
const { verifyAuth, optionalAuth } = require('../middleware/auth');

router.get('/', optionalAuth, resourceController.getResources);
router.get('/:id', optionalAuth, resourceController.getResourceById);
router.post('/', verifyAuth, resourceController.createResource);
router.put('/:id', verifyAuth, resourceController.updateResource);
router.delete('/:id', verifyAuth, resourceController.deleteResource);

module.exports = router;
