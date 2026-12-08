import api from './api';

export const getTrackedDeliveries = async (params = {}) => {
  const response = await api.get('/v1/tracking', { params });
  return response.data;
};

export const getDeliveryTrackingDetail = async (deliveryId) => {
  const response = await api.get(`/v1/tracking/${deliveryId}`);
  return response.data;
};

export const updateDeliveryStatus = async (
  deliveryId,
  { status, reason, note }
) => {
  const response = await api.patch(`/v1/deliveries/${deliveryId}/status`, {
    status,
    ...(reason !== undefined && { reason }),
    ...(note !== undefined && { note }),
  });
  return response.data;
};

export const requestDeliveryOtp = async (deliveryId) => {
  const response = await api.post(`/v1/deliveries/${deliveryId}/otp/request`);
  return response.data;
};

export const resendDeliveryOtp = async (deliveryId) => {
  const response = await api.post(`/v1/deliveries/${deliveryId}/otp/resend`);
  return response.data;
};

export const verifyDeliveryOtp = async (deliveryId, otp) => {
  const response = await api.post(`/v1/deliveries/${deliveryId}/otp/verify`, {
    otp,
  });
  return response.data;
};
