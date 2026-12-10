import {
  changeUserPassword,
  getSettingsForUser,
  updateGeneralSettings,
  updateUserAppearance,
  updateUserNotifications,
  updateUserProfile,
} from '../services/settingsService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const getSettings = async (req, res, next) => {
  try {
    const data = await getSettingsForUser(req.user._id);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Settings retrieved successfully',
      data,
    });
  } catch (error) {
    return next(error);
  }
};

export const saveGeneralSettings = async (req, res, next) => {
  try {
    const general = await updateGeneralSettings(req.user._id, req.body || {});
    return sendSuccess(res, {
      statusCode: 200,
      message: 'General settings saved successfully',
      data: { general },
    });
  } catch (error) {
    return next(error);
  }
};

export const saveAppearanceSettings = async (req, res, next) => {
  try {
    const result = await updateUserAppearance(req.user._id, req.body || {});
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Appearance preferences saved successfully',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

export const saveNotificationSettings = async (req, res, next) => {
  try {
    const result = await updateUserNotifications(req.user._id, req.body || {});
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Notification preferences saved successfully',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

export const saveAccountProfile = async (req, res, next) => {
  try {
    const result = await updateUserProfile(req.user._id, req.body || {});
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Account profile updated successfully',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

export const saveAccountPassword = async (req, res, next) => {
  try {
    await changeUserPassword(req.user._id, req.body || {});
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Password changed successfully',
    });
  } catch (error) {
    return next(error);
  }
};
