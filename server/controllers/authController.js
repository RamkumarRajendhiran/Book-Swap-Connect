const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { JWT_SECRET } = require('../middleware/authMiddleware');
const { inMemoryStore, isConnected } = require('../config/db');

exports.register = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required' });
    }

    if (isConnected()) {
      let existing = await User.findOne({ email: email.toLowerCase() });
      if (existing) return res.status(400).json({ message: 'User already exists' });

      const newUser = new User({ name, email: email.toLowerCase(), password });
      await newUser.save();

      const token = jwt.sign({ id: newUser._id, name: newUser.name, email: newUser.email }, JWT_SECRET, { expiresIn: '7d' });
      return res.json({ token, user: { id: newUser._id, name: newUser.name, email: newUser.email, location: newUser.location, avatarUrl: newUser.avatarUrl } });
    } else {
      let existing = inMemoryStore.users.find(u => u.email === email.toLowerCase());
      if (existing) return res.status(400).json({ message: 'User already exists' });
      const hashedPassword = await bcrypt.hash(password, 10);
      const user = { _id: 'user_' + Date.now(), name, email: email.toLowerCase(), password: hashedPassword, location: 'Brooklyn, NY', avatarUrl: '' };
      inMemoryStore.users.push(user);
      const token = jwt.sign({ id: user._id, name: user.name, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
      return res.json({ token, user: { id: user._id, name: user.name, email: user.email, location: user.location, avatarUrl: user.avatarUrl } });
    }
  } catch (err) {
    res.status(500).json({ message: 'Server error during registration' });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: 'Email and password required' });

    if (isConnected()) {
      const user = await User.findOne({ email: email.toLowerCase() });
      if (!user) return res.status(400).json({ message: 'Invalid credentials' });
      const isMatch = await user.comparePassword(password);
      if (!isMatch) return res.status(400).json({ message: 'Invalid credentials' });
      const token = jwt.sign({ id: user._id, name: user.name, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
      return res.json({ token, user: { id: user._id, name: user.name, email: user.email, location: user.location, avatarUrl: user.avatarUrl } });
    } else {
      const user = inMemoryStore.users.find(u => u.email === email.toLowerCase());
      if (!user) return res.status(400).json({ message: 'Invalid credentials' });
      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) return res.status(400).json({ message: 'Invalid credentials' });
      const token = jwt.sign({ id: user._id, name: user.name, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
      return res.json({ token, user: { id: user._id, name: user.name, email: user.email, location: user.location, avatarUrl: user.avatarUrl } });
    }
  } catch (err) {
    res.status(500).json({ message: 'Server error during login' });
  }
};

exports.getMe = async (req, res) => {
  try {
    if (isConnected()) {
      const user = await User.findById(req.user.id).select('-password');
      if (!user) return res.status(404).json({ message: 'User not found' });
      return res.json({ id: user._id, name: user.name, email: user.email, location: user.location, avatarUrl: user.avatarUrl });
    } else {
      const user = inMemoryStore.users.find(u => u._id === req.user.id);
      if (!user) return res.json({ id: req.user.id, name: req.user.name || 'Demo User', email: req.user.email, location: 'Brooklyn, NY', avatarUrl: '' });
      return res.json({ id: user._id, name: user.name, email: user.email, location: user.location, avatarUrl: user.avatarUrl });
    }
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};
