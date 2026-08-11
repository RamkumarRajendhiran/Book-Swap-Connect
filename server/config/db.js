const mongoose = require('mongoose');

const inMemoryStore = {
  users: [],
  books: [
    {
      _id: 'b1',
      title: 'The Great Gatsby',
      author: 'F. Scott Fitzgerald',
      genre: 'fiction',
      coverUrl: '',
      available: true,
      owner: { _id: 'u1', name: 'Elena Rostova', location: 'Brooklyn, NY' },
      createdAt: new Date()
    },
    {
      _id: 'b2',
      title: 'Dune',
      author: 'Frank Herbert',
      genre: 'scifi',
      coverUrl: '',
      available: true,
      owner: { _id: 'u2', name: 'Marcus Vance', location: 'Austin, TX' },
      createdAt: new Date()
    },
    {
      _id: 'b3',
      title: 'Atomic Habits',
      author: 'James Clear',
      genre: 'non-fiction',
      coverUrl: '',
      available: true,
      owner: { _id: 'u3', name: 'Sophia Chen', location: 'San Francisco, CA' },
      createdAt: new Date()
    },
    {
      _id: 'b4',
      title: 'Clean Code',
      author: 'Robert C. Martin',
      genre: 'technology',
      coverUrl: '',
      available: true,
      owner: { _id: 'u1', name: 'Elena Rostova', location: 'Brooklyn, NY' },
      createdAt: new Date()
    }
  ],
  swaps: []
};

let isConnected = false;

const connectDB = async () => {
  try {
    const connStr = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/bookswapconnect';
    await mongoose.connect(connStr, { serverSelectionTimeoutMS: 2000 });
    isConnected = true;
    console.log('✅ MongoDB Connected successfully.');
  } catch (err) {
    console.warn('⚠️ MongoDB Local Service not detected. Enabling auto in-memory database mode.');
    isConnected = false;
  }
};

module.exports = { connectDB, inMemoryStore, isConnected: () => isConnected };
