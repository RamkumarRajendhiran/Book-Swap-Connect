const app = require('../server/server');
const { connectDB, isConnected } = require('../server/config/db');

module.exports = async (req, res) => {
  if (!isConnected()) {
    try {
      await connectDB();
    } catch {
      // Allow Express /api/health and /api guard middleware to return structured JSON 503
    }
  }
  return app(req, res);
};
