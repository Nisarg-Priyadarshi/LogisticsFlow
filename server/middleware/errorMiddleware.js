import env from '../config/env.js';
import ApiError from '../utils/ApiError.js';
import { sendError } from '../utils/apiResponse.js';

const sanitizeMessage = (message = '') =>
  String(message).replace(/mongodb(\+srv)?:\/\/[^\s]+/gi, '[REDACTED_MONGO_URI]');

export const notFoundHandler = (req, _res, next) => {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
};

export const errorHandler = (err, _req, res, _next) => {
  let statusCode = err.statusCode || 500;
  let message = sanitizeMessage(err.message || 'Internal server error');
  let details = err.details || null;

  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation failed';
    details = Object.values(err.errors).map((item) => ({
      field: item.path,
      message: item.message,
    }));
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid value for ${err.path}`;
  } else if (err.code === 11000) {
    statusCode = 409;
    const duplicateFields = Object.keys(err.keyPattern || {});
    message = duplicateFields.length
      ? `Duplicate value for ${duplicateFields.join(', ')}`
      : 'Duplicate key conflict';
  }

  return sendError(res, {
    statusCode,
    message,
    details:
      details ||
      (env.nodeEnv === 'development' && statusCode === 500
        ? { stack: sanitizeMessage(err.stack) }
        : null),
  });
};
