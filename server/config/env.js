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
  smtp: {
    host: (process.env.SMTP_HOST || 'smtp.gmail.com').trim(),
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    user: (process.env.SMTP_USER || '').trim(),
    pass: (process.env.SMTP_PASS || '').trim(),
    from: (process.env.SMTP_FROM || process.env.SMTP_USER || '').trim(),
  },
};

export default env;
