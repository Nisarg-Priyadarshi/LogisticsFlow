import env from '../config/env.js';
import {
  loginUser,
  resetDriverSharingOnLogout,
} from '../services/authService.js';
import { sanitizeUser } from '../utils/authUtils.js';
import { sendSuccess } from '../utils/apiResponse.js';
import {
  getAuthCookieOptions,
  getClearAuthCookieOptions,
} from '../utils/cookieOptions.js';

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    const { token, user } = await loginUser({ email, password });

    res.cookie(env.authCookieName, token, getAuthCookieOptions());

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Login successful',
      data: { user },
    });
  } catch (error) {
    return next(error);
  }
};

export const logout = async (req, res) => {
  const token = req.cookies?.[env.authCookieName];
  await resetDriverSharingOnLogout(token);

  res.clearCookie(env.authCookieName, getClearAuthCookieOptions());

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Logged out successfully',
  });
};

export const getCurrentUser = (req, res) => {
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Authenticated user retrieved',
    data: {
      user: sanitizeUser(req.user),
    },
  });
};
