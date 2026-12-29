require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const { connectDB, isConnected, getDbStatus } = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const bookRoutes = require('./routes/bookRoutes');
const swapRoutes = require('./routes/swapRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Ensure MongoDB Online is connected before handling data routes
app.use('/api', (req, res, next) => {
  if (req.path === '/health') return next();
  if (!isConnected()) {
    return res.status(503).json({
      message: 'Database is not connected to MongoDB Online. Please verify MONGO_URI in .env or environment variables.'
    });
  }
  next();
});

app.use('/api/auth', authRoutes);
app.use('/api/books', bookRoutes);
app.use('/api/swaps', swapRoutes);

app.get('/api/health', (req, res) => {
  const db = getDbStatus();
  res.status(db.connected ? 200 : 503).json({
    status: db.connected ? 'ok' : 'degraded',
    service: 'Book Swap Connect 3D — MERN Online API',
    database: db,
    timestamp: new Date().toISOString()
  });
});

// 404 handler for unknown API routes (before SPA fallback)
app.use('/api/*', (req, res) => {
  res.status(404).json({ message: `API route not found: ${req.method} ${req.originalUrl}` });
});

// Serve built React frontend in standalone production mode (Vercel serves dist via CDN)
const distPath = path.join(__dirname, '../dist');
if (process.env.NODE_ENV === 'production' && !process.env.VERCEL && fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('*', (req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

// Global error handler
app.use((err, req, res, next) => {
  console.error('Unhandled server error:', err);
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ message: messages.join(', ') });
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid resource ID format' });
  }
  if (err.code === 11000) {
    return res.status(409).json({ message: 'A record with that unique value already exists' });
  }
  res.status(err.status || 500).json({ message: err.message || 'Internal server error' });
});

async function startServer() {
  try {
    await connectDB();
  } catch (err) {
    console.error('⚠️ Server starting without an active MongoDB Atlas connection. API data routes will return 503 until MONGO_URI is valid.');
  }

  app.listen(PORT, () => {
    console.log(`🚀 Book Swap Connect MERN Server running on http://localhost:${PORT}`);
  });
}

if (require.main === module) {
  startServer();
}

module.exports = app;
