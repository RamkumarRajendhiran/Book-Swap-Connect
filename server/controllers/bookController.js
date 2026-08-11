const Book = require('../models/Book');
const { inMemoryStore, isConnected } = require('../config/db');

exports.getBooks = async (req, res) => {
  try {
    const { genre, search } = req.query;

    if (isConnected()) {
      let query = {};
      if (genre && genre !== 'all') query.genre = genre.toLowerCase();
      if (search) {
        query.$or = [
          { title: { $regex: search, $options: 'i' } },
          { author: { $regex: search, $options: 'i' } }
        ];
      }
      const books = await Book.find(query).populate('owner', 'name location email avatarUrl').sort({ createdAt: -1 });
      return res.json(books);
    } else {
      let list = [...inMemoryStore.books];
      if (genre && genre !== 'all') list = list.filter(b => b.genre.toLowerCase() === genre.toLowerCase());
      if (search) {
        const s = search.toLowerCase();
        list = list.filter(b => b.title.toLowerCase().includes(s) || b.author.toLowerCase().includes(s));
      }
      return res.json(list);
    }
  } catch (err) {
    res.status(500).json({ message: 'Error fetching books' });
  }
};

exports.getMyBooks = async (req, res) => {
  try {
    const userId = req.user.id;
    if (isConnected()) {
      const books = await Book.find({ owner: userId }).sort({ createdAt: -1 });
      return res.json(books);
    } else {
      const list = inMemoryStore.books.filter(b => b.owner && (b.owner._id === userId || b.owner === userId));
      return res.json(list);
    }
  } catch (err) {
    res.status(500).json({ message: 'Error fetching my books' });
  }
};

exports.addBook = async (req, res) => {
  try {
    const { title, author, genre, coverUrl } = req.body;
    if (!title) return res.status(400).json({ message: 'Title is required' });

    if (isConnected()) {
      const newBook = new Book({
        owner: req.user.id,
        title,
        author: author || 'Unknown Author',
        genre: genre || 'fiction',
        coverUrl: coverUrl || '',
        available: true
      });
      await newBook.save();
      return res.status(201).json(newBook);
    } else {
      const book = {
        _id: 'b_' + Date.now(),
        owner: { _id: req.user.id, name: req.user.name || 'User', location: 'Brooklyn, NY' },
        title,
        author: author || 'Unknown Author',
        genre: genre || 'fiction',
        coverUrl: coverUrl || '',
        available: true,
        createdAt: new Date()
      };
      inMemoryStore.books.unshift(book);
      return res.status(201).json(book);
    }
  } catch (err) {
    res.status(500).json({ message: 'Error adding book' });
  }
};

exports.toggleAvailability = async (req, res) => {
  try {
    const { id } = req.params;
    if (isConnected()) {
      const book = await Book.findById(id);
      if (!book) return res.status(404).json({ message: 'Book not found' });
      book.available = !book.available;
      await book.save();
      return res.json(book);
    } else {
      const book = inMemoryStore.books.find(b => b._id === id);
      if (!book) return res.status(404).json({ message: 'Book not found' });
      book.available = !book.available;
      return res.json(book);
    }
  } catch (err) {
    res.status(500).json({ message: 'Error toggling availability' });
  }
};

exports.deleteBook = async (req, res) => {
  try {
    const { id } = req.params;
    if (isConnected()) {
      await Book.findByIdAndDelete(id);
      return res.json({ message: 'Book deleted' });
    } else {
      const idx = inMemoryStore.books.findIndex(b => b._id === id);
      if (idx !== -1) inMemoryStore.books.splice(idx, 1);
      return res.json({ message: 'Book deleted' });
    }
  } catch (err) {
    res.status(500).json({ message: 'Error deleting book' });
  }
};
