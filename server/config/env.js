import dotenv from 'dotenv';

dotenv.config();

const nodeEnv = process.env.NODE_ENV || 'development';
const gpsStaleMinutes = Number(process.env.GPS_STALE_THRESHOLD_MINUTES) || 5;

const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv,
  isProduction: nodeEnv === 'production',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  mongoUri: (process.env.MONGO_URI || '').trim(),
  mongoDbName: 'LogisticsFlow',
  jwtSecret: (process.env.JWT_SECRET || '').trim(),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  authCookieName: 'logisticsflow_token',
  gpsStaleThresholdMinutes: gpsStaleMinutes,
  gpsStaleThresholdMs: gpsStaleMinutes * 60 * 1000,
};

export default env;
