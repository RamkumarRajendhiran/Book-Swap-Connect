const mongoose = require('mongoose');
const Swap = require('../models/Swap');
const Book = require('../models/Book');
const User = require('../models/User');

function sanitizeSwapForResponse(swapDoc) {
  const swap = swapDoc.toObject ? swapDoc.toObject({ virtuals: true }) : { ...swapDoc };
  const revealPrivateDetails = swap.status === 'accepted' || swap.status === 'completed';

  const sanitizeParty = (party) => {
    if (!party || typeof party !== 'object') return party;
    const base = {
      _id: party._id,
      id: party._id,
      name: party.name,
      avatarUrl: party.avatarUrl || ''
    };
    if (revealPrivateDetails) {
      base.email = party.email;
      base.location = party.location;
    }
    return base;
  };

  swap.id = swap._id;
  swap.requester = sanitizeParty(swap.requester);
  swap.owner = sanitizeParty(swap.owner);

  if (!revealPrivateDetails) {
    swap.ownerLocation = '';
    swap.requesterLocation = '';
  }

  return swap;
}

const POPULATE_FIELDS = [
  { path: 'requester', select: 'name email location avatarUrl' },
  { path: 'owner', select: 'name email location avatarUrl' },
  { path: 'book', select: 'title author genre condition coverUrl available' }
];

exports.createSwap = async (req, res, next) => {
  try {
    const { bookId, message, requesterLocation } = req.body;
    const requesterId = req.user.id;

    if (!bookId || !mongoose.Types.ObjectId.isValid(bookId)) {
      return res.status(400).json({ message: 'A valid bookId is required' });
    }

    const book = await Book.findById(bookId);
    if (!book) {
      return res.status(404).json({ message: 'Requested book not found' });
    }
    if (!book.available) {
      return res.status(400).json({ message: 'This book is currently unavailable for swapping' });
    }
    if (book.owner.equals(requesterId)) {
      return res.status(400).json({ message: 'You cannot request a swap for your own book' });
    }

    const existingSwap = await Swap.findOne({
      book: book._id,
      requester: requesterId,
      status: { $in: ['pending', 'accepted'] }
    });
    if (existingSwap) {
      return res.status(409).json({ message: 'You already have an active swap request for this book' });
    }

    const requesterUser = await User.findById(requesterId).select('location');
    const resolvedLocation =
      (requesterLocation && String(requesterLocation).trim()) ||
      (requesterUser?.location && requesterUser.location !== 'Not specified' ? requesterUser.location : '');

    const newSwap = new Swap({
      requester: requesterId,
      owner: book.owner,
      book: book._id,
      message: message ? String(message).trim() : '',
      requesterLocation: resolvedLocation,
      status: 'pending'
    });

    await newSwap.save();
    await newSwap.populate(POPULATE_FIELDS);
    return res.status(201).json(sanitizeSwapForResponse(newSwap));
  } catch (err) {
    next(err);
  }
};

exports.getMySwaps = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const swaps = await Swap.find({
      $or: [{ requester: userId }, { owner: userId }]
    })
      .populate(POPULATE_FIELDS)
      .sort({ createdAt: -1 });

    return res.json(swaps.map(sanitizeSwapForResponse));
  } catch (err) {
    next(err);
  }
};

exports.getSwapStats = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const [pendingIncoming, pendingOutgoing, accepted, completed] = await Promise.all([
      Swap.countDocuments({ owner: userId, status: 'pending' }),
      Swap.countDocuments({ requester: userId, status: 'pending' }),
      Swap.countDocuments({ $or: [{ owner: userId }, { requester: userId }], status: 'accepted' }),
      Swap.countDocuments({ $or: [{ owner: userId }, { requester: userId }], status: 'completed' })
    ]);

    return res.json({ pendingIncoming, pendingOutgoing, accepted, completed });
  } catch (err) {
    next(err);
  }
};

exports.updateSwapStatus = async (req, res, next) => {
  try {
    const { status, location } = req.body;
    const allowedStatuses = ['accepted', 'declined', 'completed', 'cancelled'];
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid swap status' });
    }

    const swap = await Swap.findById(req.params.id);
    if (!swap) {
      return res.status(404).json({ message: 'Swap request not found' });
    }

    const userId = req.user.id;
    const isOwner = swap.owner.equals(userId);
    const isRequester = swap.requester.equals(userId);

    if (!isOwner && !isRequester) {
      return res.status(403).json({ message: 'You are not authorized to update this swap' });
    }

    if (status === 'accepted' || status === 'declined') {
      if (!isOwner) {
        return res.status(403).json({ message: 'Only the book owner can accept or decline requests' });
      }
      if (swap.status !== 'pending') {
        return res.status(400).json({ message: `Cannot ${status} a swap that is already ${swap.status}` });
      }
    } else if (status === 'cancelled') {
      if (swap.status === 'pending' && !isRequester) {
        return res.status(403).json({ message: 'Only the requester can cancel a pending request' });
      }
      if (!['pending', 'accepted'].includes(swap.status)) {
        return res.status(400).json({ message: 'Only pending or accepted swaps can be cancelled' });
      }
    } else if (status === 'completed') {
      if (swap.status !== 'accepted') {
        return res.status(400).json({ message: 'Only accepted swaps can be marked as completed' });
      }
    }

    const previousStatus = swap.status;
    swap.status = status;

    if (status === 'accepted') {
      const ownerUser = await User.findById(swap.owner).select('location');
      swap.acceptedAt = new Date();
      swap.ownerLocation =
        (location && String(location).trim()) ||
        swap.ownerLocation ||
        ownerUser?.location ||
        'Local Reader Area';

      if (swap.book) {
        await Book.findByIdAndUpdate(swap.book, { available: false });
        await Swap.updateMany(
          { book: swap.book, status: 'pending', _id: { $ne: swap._id } },
          { $set: { status: 'declined' } }
        );
      }
    } else if (status === 'completed') {
      swap.completedAt = new Date();
    } else if (status === 'cancelled' && previousStatus === 'accepted' && swap.book) {
      await Book.findByIdAndUpdate(swap.book, { available: true });
    }

    await swap.save();
    await swap.populate(POPULATE_FIELDS);
    return res.json(sanitizeSwapForResponse(swap));
  } catch (err) {
    next(err);
  }
};

exports.updateSwapLocation = async (req, res, next) => {
  try {
    const { location } = req.body;
    if (!location || !String(location).trim()) {
      return res.status(400).json({ message: 'A city or area location is required' });
    }

    const swap = await Swap.findById(req.params.id);
    if (!swap) {
      return res.status(404).json({ message: 'Swap not found' });
    }

    const userId = req.user.id;
    const isOwner = swap.owner.equals(userId);
    const isRequester = swap.requester.equals(userId);

    if (!isOwner && !isRequester) {
      return res.status(403).json({ message: 'You are not authorized to update this swap location' });
    }
    if (swap.status !== 'accepted') {
      return res.status(400).json({ message: 'Location sharing is only available on accepted swaps' });
    }

    const cleanLocation = String(location).trim();
    if (isOwner) swap.ownerLocation = cleanLocation;
    if (isRequester) swap.requesterLocation = cleanLocation;

    await swap.save();
    await swap.populate(POPULATE_FIELDS);
    return res.json(sanitizeSwapForResponse(swap));
  } catch (err) {
    next(err);
  }
};
