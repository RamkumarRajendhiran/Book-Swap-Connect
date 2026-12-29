const express = require('express');
const router = express.Router();
const bookController = require('../controllers/bookController');
const { authMiddleware, validateObjectId } = require('../middleware/authMiddleware');

router.get('/', bookController.getBooks);
router.get('/my', authMiddleware, bookController.getMyBooks);
router.post('/', authMiddleware, bookController.addBook);
router.put('/:id', authMiddleware, validateObjectId('id'), bookController.updateBook);
router.patch('/:id/toggle', authMiddleware, validateObjectId('id'), bookController.toggleAvailability);
router.delete('/:id', authMiddleware, validateObjectId('id'), bookController.deleteBook);

module.exports = router;
