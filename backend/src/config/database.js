const mongoose = require('mongoose');

let cachedPromise = null;

async function connectToDB() {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (cachedPromise) {
    return cachedPromise;
  }

  const uri = process.env.MONGODB_URI || process.env.MongoDB_URI;
  if (!uri) {
    throw new Error("MongoDB connection string (MONGODB_URI) is missing in environment variables.");
  }

  cachedPromise = mongoose.connect(uri).then((conn) => {
    console.log('connected to MongoDB');
    return conn;
  }).catch((error) => {
    cachedPromise = null;
    console.error('Error connecting to MongoDB:', error);
    throw error;
  });

  return cachedPromise;
}

module.exports = connectToDB;
