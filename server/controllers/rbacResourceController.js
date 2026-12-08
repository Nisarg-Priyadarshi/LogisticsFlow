import { Assignment, Delivery, Driver, User } from '../models/index.js';
import {
  assertDriverAssignedToDelivery,
  assertDriverOwnsDriverId,
  getAuthenticatedDriverProfile,
  validateObjectId,
} from '../services/driverAccessService.js';
import ApiError from '../utils/ApiError.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const listUsers = async (_req, res, next) => {
  try {
    const users = await User.find().select('-passwordHash').sort({ createdAt: -1 });
    return sendSuccess(res, {
      message: 'Users retrieved successfully',
      data: { users },
    });
  } catch (error) {
    return next(error);
  }
};

export const listDrivers = async (_req, res, next) => {
  try {
    const drivers = await Driver.find()
      .populate('userId', 'name email phone role isActive')
      .sort({ createdAt: -1 });
    return sendSuccess(res, {
      message: 'Drivers retrieved successfully',
      data: { drivers },
    });
  } catch (error) {
    return next(error);
  }
};

export const getMyDriverProfile = async (req, res, next) => {
  try {
    const driver = await getAuthenticatedDriverProfile(req.user._id);
    return sendSuccess(res, {
      message: 'Driver profile retrieved successfully',
      data: { driver },
    });
  } catch (error) {
    return next(error);
  }
};

export const getDriverById = async (req, res, next) => {
  try {
    const { driverId } = req.params;
    await assertDriverOwnsDriverId(req.user, driverId);

    const driver = await Driver.findById(driverId).populate(
      'userId',
      'name email phone role isActive'
    );
    if (!driver) {
      return next(new ApiError(404, 'Driver not found.'));
    }

    return sendSuccess(res, {
      message: 'Driver retrieved successfully',
      data: { driver },
    });
  } catch (error) {
    return next(error);
  }
};

export const listDeliveries = async (_req, res, next) => {
  try {
    const deliveries = await Delivery.find().sort({ createdAt: -1 });
    return sendSuccess(res, {
      message: 'Deliveries retrieved successfully',
      data: { deliveries },
    });
  } catch (error) {
    return next(error);
  }
};

export const listMyDeliveries = async (req, res, next) => {
  try {
    const driver = await getAuthenticatedDriverProfile(req.user._id);
    const assignments = await Assignment.find({
      driverId: driver._id,
      assignmentStatus: { $in: ['assigned', 'accepted', 'completed'] },
    }).select('deliveryId');

    const deliveryIds = assignments.map((item) => item.deliveryId);
    const deliveries = await Delivery.find({ _id: { $in: deliveryIds } }).sort({
      createdAt: -1,
    });

    return sendSuccess(res, {
      message: 'Assigned deliveries retrieved successfully',
      data: { deliveries },
    });
  } catch (error) {
    return next(error);
  }
};

export const getDeliveryById = async (req, res, next) => {
  try {
    const { deliveryId } = req.params;
    await assertDriverAssignedToDelivery(req.user, deliveryId);

    const delivery = await Delivery.findById(deliveryId);
    if (!delivery) {
      return next(new ApiError(404, 'Delivery not found.'));
    }

    return sendSuccess(res, {
      message: 'Delivery retrieved successfully',
      data: { delivery },
    });
  } catch (error) {
    return next(error);
  }
};

export const listAssignments = async (_req, res, next) => {
  try {
    const assignments = await Assignment.find().sort({ assignedAt: -1 });
    return sendSuccess(res, {
      message: 'Assignments retrieved successfully',
      data: { assignments },
    });
  } catch (error) {
    return next(error);
  }
};

export const listMyAssignments = async (req, res, next) => {
  try {
    const driver = await getAuthenticatedDriverProfile(req.user._id);
    const assignments = await Assignment.find({ driverId: driver._id }).sort({
      assignedAt: -1,
    });

    return sendSuccess(res, {
      message: 'Driver assignments retrieved successfully',
      data: { assignments },
    });
  } catch (error) {
    return next(error);
  }
};

export const listAssignmentsByDriver = async (req, res, next) => {
  try {
    const { driverId } = req.params;
    await assertDriverOwnsDriverId(req.user, driverId);
    validateObjectId(driverId, 'driverId');

    const assignments = await Assignment.find({ driverId }).sort({
      assignedAt: -1,
    });

    return sendSuccess(res, {
      message: 'Driver assignments retrieved successfully',
      data: { assignments },
    });
  } catch (error) {
    return next(error);
  }
};
