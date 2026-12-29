const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Book = require('../models/Book');
const Swap = require('../models/Swap');
const { JWT_SECRET } = require('../middleware/authMiddleware');

function signToken(user) {
  return jwt.sign(
    { id: user._id.toString(), name: user.name, email: user.email },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

function formatUserResponse(user) {
  return {
    id: user._id,
    _id: user._id,
    name: user.name,
    email: user.email,
    bio: user.bio || '',
    location: user.location || 'Not specified',
    avatarUrl: user.avatarUrl || '',
    createdAt: user.createdAt
  };
}

exports.register = async (req, res, next) => {
  try {
    const { name, email, password, location } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }

    const newUser = new User({
      name: String(name).trim(),
      email: normalizedEmail,
      password,
      location: location ? String(location).trim() : 'Not specified'
    });
    await newUser.save();

    const token = signToken(newUser);
    return res.status(201).json({ token, user: formatUserResponse(newUser) });
  } catch (err) {
    next(err);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail }).select('+password');
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const token = signToken(user);
    return res.json({ token, user: formatUserResponse(user) });
  } catch (err) {
    next(err);
  }
};

exports.getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User account not found' });
    }

    const [booksCount, completedSwapsCount, activeSwapsCount, pendingIncomingCount, outgoingRequestsCount] =
      await Promise.all([
        Book.countDocuments({ owner: user._id }),
        Swap.countDocuments({
          $or: [{ owner: user._id }, { requester: user._id }],
          status: 'completed'
        }),
        Swap.countDocuments({
          $or: [{ owner: user._id }, { requester: user._id }],
          status: 'accepted'
        }),
        Swap.countDocuments({ owner: user._id, status: 'pending' }),
        Swap.countDocuments({ requester: user._id, status: 'pending' })
      ]);

    return res.json({
      ...formatUserResponse(user),
      stats: {
        booksCount,
        completedSwapsCount,
        activeSwapsCount,
        pendingIncomingCount,
        outgoingRequestsCount
      }
    });
  } catch (err) {
    next(err);
  }
};

exports.updateProfile = async (req, res, next) => {
  try {
    const { name, bio, location, avatarUrl } = req.body;
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User account not found' });
    }

    if (name !== undefined) {
      const trimmed = String(name).trim();
      if (trimmed.length < 2) {
        return res.status(400).json({ message: 'Display name must be at least 2 characters' });
      }
      user.name = trimmed;
    }
    if (bio !== undefined) user.bio = String(bio).trim();
    if (location !== undefined) user.location = String(location).trim() || 'Not specified';
    if (avatarUrl !== undefined) user.avatarUrl = String(avatarUrl);

    await user.save();

    const token = signToken(user);
    return res.json({ token, user: formatUserResponse(user) });
  } catch (err) {
    next(err);
  }
};
