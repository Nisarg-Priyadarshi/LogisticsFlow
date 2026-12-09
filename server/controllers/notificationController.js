import {
  getUnreadNotificationCount,
  listNotificationsForUser,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from '../services/notificationService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const getMyNotifications = async (req, res, next) => {
  try {
    const result = await listNotificationsForUser(req.user._id, req.query);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Notifications retrieved successfully',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

export const getMyUnreadNotificationCount = async (req, res, next) => {
  try {
    const result = await getUnreadNotificationCount(req.user._id);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Unread notification count retrieved successfully',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

export const readMyNotification = async (req, res, next) => {
  try {
    const result = await markNotificationAsRead(req.params.id, req.user._id);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Notification marked as read',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

export const readAllMyNotifications = async (req, res, next) => {
  try {
    const result = await markAllNotificationsAsRead(req.user._id);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'All notifications marked as read',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};
