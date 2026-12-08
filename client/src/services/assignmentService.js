import api from './api';

export const getAssignments = async (params = {}) => {
  const response = await api.get('/v1/assignments', { params });
  return response.data;
};

export const getMyAssignments = async (params = {}) => {
  const response = await api.get('/v1/assignments/my', { params });
  return response.data;
};

export const getDeliveryAssignmentHistory = async (deliveryId) => {
  const response = await api.get(`/v1/assignments/delivery/${deliveryId}/history`);
  return response.data;
};

export const createAssignment = async ({ deliveryId, driverId }) => {
  const response = await api.post('/v1/assignments', { deliveryId, driverId });
  return response.data;
};

export const acceptAssignment = async (assignmentId) => {
  const response = await api.patch(`/v1/assignments/${assignmentId}/accept`);
  return response.data;
};

export const declineAssignment = async (assignmentId, reason = '') => {
  const response = await api.patch(`/v1/assignments/${assignmentId}/decline`, {
    reason,
  });
  return response.data;
};
