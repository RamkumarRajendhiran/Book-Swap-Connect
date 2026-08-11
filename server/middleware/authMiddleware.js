const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET || 'book_swap_connect_jwt_secret_key_2026';

const authMiddleware = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1] || req.headers['x-auth-token'];
  if (!token) return res.status(401).json({ message: 'No authorization token provided' });

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
};

module.exports = { authMiddleware, JWT_SECRET };
