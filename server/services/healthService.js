import env from '../config/env.js';
import { getDatabaseName, getDatabaseStatus } from '../config/db.js';

export const getSystemHealth = () => {
  const dbStatus = getDatabaseStatus();
  const dbName = getDatabaseName();

  return {
    isHealthy: dbStatus === 'connected',
    service: 'LogisticsFlow API',
    environment: env.nodeEnv,
    database: {
      status: dbStatus,
      name: dbName,
    },
    timestamp: new Date().toISOString(),
  };
};
