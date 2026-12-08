import api from './api';

export const loginRequest = async ({ email, password }) => {
  const response = await api.post('/v1/auth/login', { email, password });
  return response.data;
};

export const logoutRequest = async () => {
  const response = await api.post('/v1/auth/logout');
  return response.data;
};

export const getCurrentUserRequest = async () => {
  const response = await api.get('/v1/auth/me');
  return response.data;
};
