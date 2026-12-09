import api from './api';

export const getUsers = async (params = {}) => {
  const response = await api.get('/v1/users', { params });
  return response.data;
};

export const getUserById = async (userId) => {
  const response = await api.get(`/v1/users/${userId}`);
  return response.data;
};

export const updateUser = async (userId, payload) => {
  const response = await api.put(`/v1/users/${userId}`, payload);
  return response.data;
};

export const updateUserStatus = async (userId, isActive) => {
  const response = await api.patch(`/v1/users/${userId}/status`, { isActive });
  return response.data;
};

export const updateUserRole = async (userId, role) => {
  const response = await api.patch(`/v1/users/${userId}/role`, { role });
  return response.data;
};
