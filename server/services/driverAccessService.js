import mongoose from 'mongoose';
import { Assignment, Driver } from '../models/index.js';
import ApiError from '../utils/ApiError.js';

export const validateObjectId = (id, label = 'ID') => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, `Invalid ${label} format.`);
  }
};

export const getAuthenticatedDriverProfile = async (userId) => {
  const driver = await Driver.findOne({ userId });
  if (!driver) {
    throw new ApiError(
      403,
      'Access denied. No driver profile is associated with this account.'
    );
  }
  return driver;
};

export const assertDriverOwnsDriverId = async (user, targetDriverId) => {
  validateObjectId(targetDriverId, 'driverId');

  if (user.role !== 'driver') {
    return null;
  }

  const driver = await getAuthenticatedDriverProfile(user._id);
  if (driver._id.toString() !== targetDriverId.toString()) {
    throw new ApiError(
      403,
      'Access denied. Drivers cannot access another driver’s records.'
    );
  }
  return driver;
};

export const assertDriverAssignedToDelivery = async (user, deliveryId) => {
  validateObjectId(deliveryId, 'deliveryId');

  if (user.role !== 'driver') {
    return null;
  }

  const driver = await getAuthenticatedDriverProfile(user._id);
  const isAssigned = await Assignment.exists({
    deliveryId,
    driverId: driver._id,
    assignmentStatus: { $in: ['assigned', 'accepted', 'completed'] },
  });

  if (!isAssigned) {
    throw new ApiError(
      403,
      'Access denied. You are not assigned to this delivery.'
    );
  }

  return driver;
};
