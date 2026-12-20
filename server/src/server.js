const env = require('./config/env');
const { connectDB } = require('./config/db');
const app = require('./app');

async function startServer() {
  try {
    await connectDB(env.mongodbUri);
    console.log('Connected to MongoDB');
    app.listen(env.port, () => {
      console.log(`SpendWise server running on port ${env.port} (${env.nodeEnv})`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

startServer();
