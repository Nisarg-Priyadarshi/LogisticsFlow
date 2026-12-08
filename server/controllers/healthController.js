import { getSystemHealth } from '../services/healthService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const getHealth = (_req, res) => {
  const health = getSystemHealth();

  return sendSuccess(res, {
    statusCode: health.isHealthy ? 200 : 503,
    message: health.isHealthy
      ? 'LogisticsFlow API and database are healthy'
      : 'LogisticsFlow API is running, but database is not connected',
    data: {
      service: health.service,
      environment: health.environment,
      database: health.database,
      timestamp: health.timestamp,
    },
    extra: {
      status: health.isHealthy ? 'ok' : 'degraded',
    },
  });
};
