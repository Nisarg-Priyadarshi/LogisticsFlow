import mongoose from 'mongoose';
import env from './env.js';

const sanitizeDatabaseError = (message = '') =>
  message.replace(/mongodb(\+srv)?:\/\/[^\s]+/gi, '[REDACTED_MONGO_URI]');

export const connectDB = async () => {
  if (!env.mongoUri) {
    throw new Error(
      'MONGO_URI is missing in server/.env. Set your MongoDB Atlas connection string before starting the server.'
    );
  }

  try {
    const conn = await mongoose.connect(process.env.MONGO_URI, {
      dbName: 'LogisticsFlow',
    });

    const activeDb = conn.connection.name;
    if (activeDb !== 'LogisticsFlow') {
      throw new Error(
        `Connected to unexpected database "${activeDb}". Expected "LogisticsFlow".`
      );
    }

    console.log(`MongoDB Atlas connected (database: ${activeDb})`);
    return conn;
  } catch (error) {
    const safeMessage = sanitizeDatabaseError(error.message);
    console.error(`MongoDB connection failed: ${safeMessage}`);
    throw new Error(`Database connection failed: ${safeMessage}`);
  }
};

export const getDatabaseStatus = () => {
  if (!env.mongoUri) {
    return 'not_configured';
  }

  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };

  return states[mongoose.connection.readyState] || 'unknown';
};

export const getDatabaseName = () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection.name || env.mongoDbName;
  }
  return null;
};
