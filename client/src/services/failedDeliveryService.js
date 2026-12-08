import api from './api';

export const getFailedDeliveries = async (params = {}) => {
  const response = await api.get('/v1/failed-deliveries', { params });
  return response.data;
};

export const retryFailedDelivery = async (deliveryId, { driverId, note }) => {
  const response = await api.post(`/v1/failed-deliveries/${deliveryId}/retry`, {
    driverId,
    ...(note !== undefined && { note }),
  });
  return response.data;
};

export const returnFailedDelivery = async (deliveryId, reason) => {
  const response = await api.post(`/v1/failed-deliveries/${deliveryId}/return`, {
    reason,
  });
  return response.data;
};
