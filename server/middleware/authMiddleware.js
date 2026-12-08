import env from '../config/env.js';
import { User } from '../models/index.js';
import ApiError from '../utils/ApiError.js';
import { verifyAuthToken } from '../utils/authUtils.js';

export const authenticateUser = async (req, _res, next) => {
  try {
    const token = req.cookies?.[env.authCookieName];

    if (!token) {
      return next(new ApiError(401, 'Authentication required. Please log in.'));
    }

    let decoded;
    try {
      decoded = verifyAuthToken(token);
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        return next(new ApiError(401, 'Session expired. Please log in again.'));
      }
      return next(new ApiError(401, 'Invalid authentication session.'));
    }

    const user = await User.findById(decoded.sub);
    if (!user) {
      return next(new ApiError(401, 'Authenticated user account not found.'));
    }

    if (!user.isActive) {
      return next(
        new ApiError(403, 'Account is inactive. Please contact an administrator.')
      );
    }

    req.user = user;
    return next();
  } catch (error) {
    return next(error);
  }
};

export const authorizeRoles = (...allowedRoles) => {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required.'));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new ApiError(403, 'Access denied. You do not have permission for this resource.')
      );
    }

    return next();
  };
};
