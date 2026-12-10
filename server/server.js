import mongoose from 'mongoose';
import app from './app.js';
import env from './config/env.js';
import { connectDB } from './config/db.js';
import { verifySmtpConnection } from './services/emailService.js';
import './models/index.js';

const startServer = async () => {
  try {
    await connectDB();

    const server = app.listen(env.port, () => {
      console.log(`LogisticsFlow server running on http://localhost:${env.port}`);
      verifySmtpConnection({ silentIfUnconfigured: true });
    });

    const shutdown = async (signal) => {
      console.log(`${signal} received. Closing server gracefully...`);
      server.close(async () => {
        await mongoose.connection.close();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
};

startServer();
