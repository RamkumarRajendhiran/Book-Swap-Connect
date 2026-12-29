const mongoose = require('mongoose');

let lastError = null;

function isPlaceholderUri(uri) {
  return (
    !uri ||
    uri.includes('<username>') ||
    uri.includes('<password>') ||
    uri.includes('<cluster-url>')
  );
}

function maskMongoUri(uri) {
  if (!uri) return '';
  return uri.replace(/\/\/([^:]+):([^@]+)@/, '//***:***@');
}

const connectDB = async () => {
  const connStr = process.env.MONGO_URI;

  if (isPlaceholderUri(connStr)) {
    const msg =
      'MONGO_URI is not configured for MongoDB Online (Atlas). ' +
      'Copy .env.example to .env and set MONGO_URI=mongodb+srv://...';
    lastError = msg;
    console.error(`❌ ${msg}`);
    throw new Error(msg);
  }

  if (connStr.startsWith('mongodb://127.0.0.1') || connStr.startsWith('mongodb://localhost')) {
    console.warn('⚠️ Detected local MongoDB URI. Configure a mongodb+srv:// Atlas URI for online MongoDB.');
  }

  mongoose.set('strictQuery', true);

  mongoose.connection.on('connected', () => {
    lastError = null;
    console.log(`✅ MongoDB Online connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
  });

  mongoose.connection.on('error', (err) => {
    lastError = err.message;
    console.error('❌ MongoDB connection error:', err.message);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('⚠️ MongoDB disconnected.');
  });

  try {
    await mongoose.connect(connStr, {
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
      maxPoolSize: 10
    });
    return mongoose.connection;
  } catch (err) {
    lastError = err.message;
    console.error('❌ Failed to connect to MongoDB Online:', err.message);
    console.error('   URI:', maskMongoUri(connStr));
    throw err;
  }
};

const isConnected = () => mongoose.connection.readyState === 1;

const getDbStatus = () => ({
  connected: isConnected(),
  readyState: mongoose.connection.readyState,
  host: mongoose.connection.host || null,
  database: mongoose.connection.name || null,
  error: lastError
});

module.exports = { connectDB, isConnected, getDbStatus };
