import { Driver, User } from '../models/index.js';
import ApiError from '../utils/ApiError.js';
import {
  comparePassword,
  sanitizeUser,
  signAuthToken,
  verifyAuthToken,
} from '../utils/authUtils.js';

const EMAIL_REGEX = /^\S+@\S+\.\S+$/;

export const loginUser = async ({ email, password }) => {
  if (typeof email !== 'string' || typeof password !== 'string') {
    throw new ApiError(400, 'Email and password are required.');
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) {
    throw new ApiError(400, 'Please provide a valid email address.');
  }

  if (!password) {
    throw new ApiError(400, 'Password is required.');
  }

  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const isPasswordValid = await comparePassword(password, user.passwordHash);
  if (!isPasswordValid) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  if (!user.isActive) {
    throw new ApiError(
      403,
      'Your account is inactive. Please contact an administrator.'
    );
  }

  if (user.role === 'driver') {
    await Driver.updateOne(
      { userId: user._id, isLocationSharingEnabled: true },
      { $set: { isLocationSharingEnabled: false } }
    );
  }

  const token = signAuthToken(user);

  return {
    token,
    user: sanitizeUser(user),
  };
};

export const resetDriverSharingOnLogout = async (token) => {
  if (!token) return;
  try {
    const decoded = verifyAuthToken(token);
    if (decoded?.role === 'driver' && decoded?.sub) {
      await Driver.updateOne(
        { userId: decoded.sub, isLocationSharingEnabled: true },
        { $set: { isLocationSharingEnabled: false } }
      );
    }
  } catch {
    // Allow logout to proceed even if session token is expired or invalid
  }
};
