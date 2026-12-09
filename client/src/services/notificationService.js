import api from './api';

export const getNotifications = async (params = {}) => {
  const response = await api.get('/v1/notifications', { params });
  return response.data;
};

export const getUnreadNotificationCount = async () => {
  const response = await api.get('/v1/notifications/unread-count');
  return response.data;
};

export const markNotificationRead = async (notificationId) => {
  const response = await api.patch(`/v1/notifications/${notificationId}/read`);
  return response.data;
};

export const markAllNotificationsRead = async () => {
  const response = await api.patch('/v1/notifications/read-all');
  return response.data;
};
