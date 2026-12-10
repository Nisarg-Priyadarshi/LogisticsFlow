import api from './api';

export const getSettingsRequest = async () => {
  const response = await api.get('/v1/settings');
  return response.data;
};

export const updateGeneralSettingsRequest = async (payload) => {
  const response = await api.put('/v1/settings/general', payload);
  return response.data;
};

export const updateAppearanceSettingsRequest = async (payload) => {
  const response = await api.put('/v1/settings/appearance', payload);
  return response.data;
};

export const updateNotificationSettingsRequest = async (payload) => {
  const response = await api.put('/v1/settings/notifications', payload);
  return response.data;
};

export const updateAccountProfileRequest = async (payload) => {
  const response = await api.put('/v1/settings/profile', payload);
  return response.data;
};

export const changeAccountPasswordRequest = async (payload) => {
  const response = await api.put('/v1/settings/password', payload);
  return response.data;
};
