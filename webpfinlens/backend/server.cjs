const mongoose = require('mongoose');
const { createApp } = require('./app.cjs');
const connectDB = require('./config/db.cjs');
const { env } = require('./config/env.cjs');

async function startServer() {
  await connectDB(env.MONGODB_URI);
  const app = createApp();
  const server = app.listen(env.PORT, () => {
    console.log(`FinLens API listening on port ${env.PORT}`);
  });

  const shutdown = (signal) => {
    console.log(`${signal} received; shutting down gracefully`);
    server.close(async () => {
      await mongoose.connection.close();
      process.exit(0);
    });
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

startServer().catch((error) => {
  console.error('Unable to start API:', error.message);
  process.exit(1);
});
