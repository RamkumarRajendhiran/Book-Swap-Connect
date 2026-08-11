const Swap = require('../models/Swap');
const Book = require('../models/Book');
const { inMemoryStore, isConnected } = require('../config/db');

exports.createSwap = async (req, res) => {
  try {
    const { bookId, ownerId } = req.body;
    const requesterId = req.user.id;

    if (!bookId || !ownerId) return res.status(400).json({ message: 'bookId and ownerId required' });
    if (requesterId === ownerId) return res.status(400).json({ message: 'Cannot request swap for your own book' });

    if (isConnected()) {
      const newSwap = new Swap({ requester: requesterId, owner: ownerId, book: bookId, status: 'pending' });
      await newSwap.save();
      const populated = await Swap.findById(newSwap._id).populate('requester owner book');
      return res.status(201).json(populated);
    } else {
      const targetBook = inMemoryStore.books.find(b => b._id === bookId) || { title: 'Requested Book' };
      const swap = {
        _id: 's_' + Date.now(),
        requester: { _id: requesterId, name: req.user.name || 'User', location: 'Brooklyn, NY' },
        owner: { _id: ownerId, name: 'Book Owner', location: 'Greenwich, NY' },
        book: targetBook,
        status: 'pending',
        createdAt: new Date()
      };
      inMemoryStore.swaps.unshift(swap);
      return res.status(201).json(swap);
    }
  } catch (err) {
    res.status(500).json({ message: 'Error creating swap request' });
  }
};

exports.getMySwaps = async (req, res) => {
  try {
    const userId = req.user.id;
    if (isConnected()) {
      const swaps = await Swap.find({ $or: [{ requester: userId }, { owner: userId }] })
        .populate('requester owner book')
        .sort({ createdAt: -1 });
      return res.json(swaps);
    } else {
      const swaps = inMemoryStore.swaps.filter(
        s => (s.requester && (s.requester._id === userId || s.requester === userId)) ||
             (s.owner && (s.owner._id === userId || s.owner === userId))
      );
      return res.json(swaps);
    }
  } catch (err) {
    res.status(500).json({ message: 'Error fetching swaps' });
  }
};

exports.updateSwapStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    if (!['accepted', 'declined', 'completed'].includes(status)) return res.status(400).json({ message: 'Invalid status' });

    if (isConnected()) {
      const swap = await Swap.findById(id);
      if (!swap) return res.status(404).json({ message: 'Swap not found' });
      swap.status = status;
      await swap.save();
      if (status === 'accepted' || status === 'completed') {
        await Book.findByIdAndUpdate(swap.book, { available: false });
      }
      return res.json(swap);
    } else {
      const swap = inMemoryStore.swaps.find(s => s._id === id);
      if (!swap) return res.status(404).json({ message: 'Swap not found' });
      swap.status = status;
      return res.json(swap);
    }
  } catch (err) {
    res.status(500).json({ message: 'Error updating swap status' });
  }
};
