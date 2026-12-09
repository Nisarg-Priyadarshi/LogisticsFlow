import {
  createDriverAccountAndProfile,
  getDriverDetailsById,
  getMyDriverProfileDetails,
  listDriverLocationsForMonitoring,
  listDriversWithDetails,
  stopAuthenticatedDriverLocation,
  updateAuthenticatedDriverLocation,
  updateDriverAvailabilityStatus,
  updateDriverDetails,
} from '../services/driverService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const createDriver = async (req, res, next) => {
  try {
    const driver = await createDriverAccountAndProfile(req.body);
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Driver account and profile created successfully',
      data: { driver },
    });
  } catch (error) {
    return next(error);
  }
};

export const getDrivers = async (req, res, next) => {
  try {
    const drivers = await listDriversWithDetails(req.query);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Drivers retrieved successfully',
      data: { drivers },
    });
  } catch (error) {
    return next(error);
  }
};

export const getMyDriverProfile = async (req, res, next) => {
  try {
    const driver = await getMyDriverProfileDetails(req.user._id);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Driver profile retrieved successfully',
      data: { driver },
    });
  } catch (error) {
    return next(error);
  }
};

export const getDriverById = async (req, res, next) => {
  try {
    const driver = await getDriverDetailsById(req.params.driverId, req.user);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Driver retrieved successfully',
      data: { driver },
    });
  } catch (error) {
    return next(error);
  }
};

export const updateDriver = async (req, res, next) => {
  try {
    const driver = await updateDriverDetails(req.params.driverId, req.body);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Driver updated successfully',
      data: { driver },
    });
  } catch (error) {
    return next(error);
  }
};

export const updateDriverAvailability = async (req, res, next) => {
  try {
    const driver = await updateDriverAvailabilityStatus(
      req.params.driverId,
      req.body?.availability
    );
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Driver availability updated successfully',
      data: { driver },
    });
  } catch (error) {
    return next(error);
  }
};

export const updateMyLocation = async (req, res, next) => {
  try {
    const location = await updateAuthenticatedDriverLocation(
      req.user._id,
      req.body || {}
    );
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Driver location updated successfully',
      data: location,
    });
  } catch (error) {
    return next(error);
  }
};

export const stopMyLocation = async (req, res, next) => {
  try {
    const location = await stopAuthenticatedDriverLocation(req.user._id);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Driver location sharing stopped',
      data: location,
    });
  } catch (error) {
    return next(error);
  }
};

export const getDriverLocations = async (_req, res, next) => {
  try {
    const result = await listDriverLocationsForMonitoring();
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Driver locations retrieved successfully',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};
