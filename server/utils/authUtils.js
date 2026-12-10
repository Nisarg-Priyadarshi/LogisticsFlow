import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import ApiError from './ApiError.js';

const BCRYPT_SALT_ROUNDS = 12;

export const hashPassword = async (plainPassword) => {
  return bcrypt.hash(plainPassword, BCRYPT_SALT_ROUNDS);
};

export const comparePassword = async (plainPassword, passwordHash) => {
  return bcrypt.compare(plainPassword, passwordHash);
};

export const signAuthToken = (user) => {
  if (!env.jwtSecret) {
    throw new ApiError(500, 'JWT_SECRET is not configured on the server.');
  }

  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
    },
    env.jwtSecret,
    {
      expiresIn: env.jwtExpiresIn,
    }
  );
};

export const verifyAuthToken = (token) => {
  if (!env.jwtSecret) {
    throw new ApiError(500, 'JWT_SECRET is not configured on the server.');
  }

  return jwt.verify(token, env.jwtSecret);
};

export const normalizeUserPreferences = (preferences = {}) => {
  const appearance = preferences?.appearance || {};
  const notifications = preferences?.notifications || {};

  return {
    appearance: {
      theme: appearance.theme === 'dark' ? 'dark' : 'light',
      sidebarCollapsed: Boolean(appearance.sidebarCollapsed),
    },
    notifications: {
      newAssignments: notifications.newAssignments !== false,
      assignmentResponses: notifications.assignmentResponses !== false,
      deliveryStatusUpdates: notifications.deliveryStatusUpdates !== false,
      failedDeliveries: notifications.failedDeliveries !== false,
      successfulDeliveries: notifications.successfulDeliveries !== false,
      returnedDeliveries: notifications.returnedDeliveries !== false,
    },
  };
};

export const sanitizeUser = (user) => {
  if (!user) return null;

  return {
    id: user._id?.toString ? user._id.toString() : user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone,
    isActive: user.isActive,
    preferences: normalizeUserPreferences(user.preferences),
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
};
