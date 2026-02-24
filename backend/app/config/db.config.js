module.exports = {
  // Use MONGO_URL from environment when running in Docker/production,
  // fallback to local MongoDB for development.
  url: process.env.MONGO_URL || "mongodb://localhost:27017/dd_db"
};
