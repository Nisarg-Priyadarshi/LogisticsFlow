import api from './api';

export const getDeliveries = async (params = {}) => {
  const response = await api.get('/v1/deliveries', { params });
  return response.data;
};

export const getDeliveryById = async (deliveryId) => {
  const response = await api.get(`/v1/deliveries/${deliveryId}`);
  return response.data;
};

export const createDelivery = async (payload) => {
  const response = await api.post('/v1/deliveries', payload);
  return response.data;
};

export const updateDelivery = async (deliveryId, payload) => {
  const response = await api.put(`/v1/deliveries/${deliveryId}`, payload);
  return response.data;
};

export const deleteDelivery = async (deliveryId) => {
  const response = await api.delete(`/v1/deliveries/${deliveryId}`);
  return response.data;
};
