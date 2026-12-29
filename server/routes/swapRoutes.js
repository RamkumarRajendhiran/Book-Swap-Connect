const express = require('express');
const router = express.Router();
const swapController = require('../controllers/swapController');
const { authMiddleware, validateObjectId } = require('../middleware/authMiddleware');

router.post('/', authMiddleware, swapController.createSwap);
router.get('/my', authMiddleware, swapController.getMySwaps);
router.get('/stats', authMiddleware, swapController.getSwapStats);
router.patch('/:id/status', authMiddleware, validateObjectId('id'), swapController.updateSwapStatus);
router.patch('/:id/location', authMiddleware, validateObjectId('id'), swapController.updateSwapLocation);

module.exports = router;
