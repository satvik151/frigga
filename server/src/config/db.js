const mongoose = require('mongoose');

async function connectDB(uri) {
  const conn = await mongoose.connect(uri);
  return conn;
}

async function disconnectDB() {
  await mongoose.disconnect();
}

module.exports = { connectDB, disconnectDB };
