const express = require('express');
const router = express.Router();
const storeController = require('../controllers/storeController');
const { verifyAuth } = require('../middleware/auth');

router.get('/', storeController.getVerifiedStores);
router.get('/:id', storeController.getStoreById);
router.post('/register', verifyAuth, storeController.registerStore);

module.exports = router;
