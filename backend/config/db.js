const mongoose = require("mongoose");

let cachedPromise = null;

const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/skill_exchange";

  try {
    if (!cachedPromise) {
      cachedPromise = mongoose.connect(uri);
    }
    const conn = await cachedPromise;
    console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
    return conn;
  } catch (error) {
    cachedPromise = null;
    console.error("MongoDB connection error:", error.message);
    if (process.env.VERCEL) {
      throw error;
    }
    process.exit(1);
  }
};

module.exports = connectDB;
