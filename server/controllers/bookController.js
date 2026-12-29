const Book = require('../models/Book');
const Swap = require('../models/Swap');

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

exports.getBooks = async (req, res, next) => {
  try {
    const { genre, search, available } = req.query;
    const query = {};

    if (genre && genre !== 'all') {
      query.genre = String(genre).toLowerCase().trim();
    }

    if (available === 'true') query.available = true;
    if (available === 'false') query.available = false;

    if (search && String(search).trim()) {
      const regex = new RegExp(escapeRegex(String(search).trim()), 'i');
      query.$or = [{ title: regex }, { author: regex }, { genre: regex }];
    }

    const books = await Book.find(query)
      .populate('owner', 'name avatarUrl')
      .sort({ createdAt: -1 });

    return res.json(books);
  } catch (err) {
    next(err);
  }
};

exports.getMyBooks = async (req, res, next) => {
  try {
    const books = await Book.find({ owner: req.user.id })
      .populate('owner', 'name avatarUrl')
      .sort({ createdAt: -1 });

    return res.json(books);
  } catch (err) {
    next(err);
  }
};

exports.addBook = async (req, res, next) => {
  try {
    const { title, author, genre, condition, description, coverUrl } = req.body;
    if (!title || !String(title).trim()) {
      return res.status(400).json({ message: 'Book title is required' });
    }

    const newBook = new Book({
      owner: req.user.id,
      title: String(title).trim(),
      author: author ? String(author).trim() : 'Unknown Author',
      genre: genre ? String(genre).toLowerCase().trim() : 'fiction',
      condition: condition || 'Good',
      description: description ? String(description).trim() : '',
      coverUrl: coverUrl || '',
      available: true
    });

    await newBook.save();
    await newBook.populate('owner', 'name avatarUrl');
    return res.status(201).json(newBook);
  } catch (err) {
    next(err);
  }
};

exports.updateBook = async (req, res, next) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ message: 'Book not found' });
    }
    if (!book.owner.equals(req.user.id)) {
      return res.status(403).json({ message: 'You can only edit your own books' });
    }

    const { title, author, genre, condition, description, coverUrl, available } = req.body;
    if (title !== undefined) book.title = String(title).trim();
    if (author !== undefined) book.author = String(author).trim() || 'Unknown Author';
    if (genre !== undefined) book.genre = String(genre).toLowerCase().trim();
    if (condition !== undefined) book.condition = condition;
    if (description !== undefined) book.description = String(description).trim();
    if (coverUrl !== undefined) book.coverUrl = coverUrl;
    if (typeof available === 'boolean') book.available = available;

    await book.save();
    await book.populate('owner', 'name avatarUrl');
    return res.json(book);
  } catch (err) {
    next(err);
  }
};

exports.toggleAvailability = async (req, res, next) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ message: 'Book not found' });
    }
    if (!book.owner.equals(req.user.id)) {
      return res.status(403).json({ message: 'You can only update your own books' });
    }

    book.available = !book.available;
    await book.save();
    await book.populate('owner', 'name avatarUrl');
    return res.json(book);
  } catch (err) {
    next(err);
  }
};

exports.deleteBook = async (req, res, next) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ message: 'Book not found' });
    }
    if (!book.owner.equals(req.user.id)) {
      return res.status(403).json({ message: 'You can only delete your own books' });
    }

    await Swap.updateMany(
      { book: book._id, status: 'pending' },
      { $set: { status: 'cancelled' } }
    );
    await book.deleteOne();

    return res.json({ message: 'Book deleted successfully', id: req.params.id });
  } catch (err) {
    next(err);
  }
};
