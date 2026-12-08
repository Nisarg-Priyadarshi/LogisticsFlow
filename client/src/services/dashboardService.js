import api from './api';

export const getDashboardStats = async () => {
  const response = await api.get('/v1/dashboard/stats');
  return response.data;
};
