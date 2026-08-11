const express = require('express');
const router = express.Router();
const swapController = require('../controllers/swapController');
const { authMiddleware } = require('../middleware/authMiddleware');

router.post('/', authMiddleware, swapController.createSwap);
router.get('/my', authMiddleware, swapController.getMySwaps);
router.patch('/:id/status', authMiddleware, swapController.updateSwapStatus);

module.exports = router;
