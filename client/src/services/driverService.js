import api from './api';

export const getDrivers = async (params = {}) => {
  const response = await api.get('/v1/drivers', { params });
  return response.data;
};

export const getDriverById = async (driverId) => {
  const response = await api.get(`/v1/drivers/${driverId}`);
  return response.data;
};

export const createDriver = async (payload) => {
  const response = await api.post('/v1/drivers', payload);
  return response.data;
};

export const updateDriver = async (driverId, payload) => {
  const response = await api.put(`/v1/drivers/${driverId}`, payload);
  return response.data;
};

export const updateDriverAvailability = async (driverId, availability) => {
  const response = await api.patch(`/v1/drivers/${driverId}/availability`, {
    availability,
  });
  return response.data;
};

export const getMyDriverProfile = async () => {
  const response = await api.get('/v1/drivers/me');
  return response.data;
};

export const updateMyDriverLocation = async ({ latitude, longitude }) => {
  const response = await api.patch('/v1/drivers/me/location', {
    latitude,
    longitude,
  });
  return response.data;
};

export const stopMyDriverLocation = async () => {
  const response = await api.patch('/v1/drivers/me/location/stop');
  return response.data;
};

export const getDriverLocations = async () => {
  const response = await api.get('/v1/drivers/locations');
  return response.data;
};
