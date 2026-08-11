const express = require('express');
const router = express.Router();
const bookController = require('../controllers/bookController');
const { authMiddleware } = require('../middleware/authMiddleware');

router.get('/', bookController.getBooks);
router.get('/my', authMiddleware, bookController.getMyBooks);
router.post('/', authMiddleware, bookController.addBook);
router.patch('/:id/toggle', authMiddleware, bookController.toggleAvailability);
router.delete('/:id', authMiddleware, bookController.deleteBook);

module.exports = router;
