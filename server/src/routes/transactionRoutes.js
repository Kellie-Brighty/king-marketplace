const express = require('express');
const router = express.Router();
const transactionController = require('../controllers/transactionController');
const { verifyAuth } = require('../middleware/auth');

router.post('/', verifyAuth, transactionController.createTransaction);
router.get('/my-transactions', verifyAuth, transactionController.getUserTransactions);
router.patch('/:id/status', verifyAuth, transactionController.updateTransactionStatus);

module.exports = router;
