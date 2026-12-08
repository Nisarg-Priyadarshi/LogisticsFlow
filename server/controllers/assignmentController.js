import {
  acceptAssignmentByDriver,
  createDeliveryAssignment,
  declineAssignmentByDriver,
  getDeliveryAssignmentHistory,
  listAllAssignments,
  listDriverAssignments,
} from '../services/assignmentService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const createAssignment = async (req, res, next) => {
  try {
    const assignment = await createDeliveryAssignment(req.body || {}, req.user);
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Delivery assigned to driver successfully',
      data: { assignment },
    });
  } catch (error) {
    return next(error);
  }
};

export const getAssignments = async (req, res, next) => {
  try {
    const assignments = await listAllAssignments(req.query);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Assignments retrieved successfully',
      data: { assignments },
    });
  } catch (error) {
    return next(error);
  }
};

export const getMyAssignments = async (req, res, next) => {
  try {
    const assignments = await listDriverAssignments(req.user, null, req.query);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Driver assignments retrieved successfully',
      data: { assignments },
    });
  } catch (error) {
    return next(error);
  }
};

export const getAssignmentsByDriver = async (req, res, next) => {
  try {
    const assignments = await listDriverAssignments(
      req.user,
      req.params.driverId,
      req.query
    );
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Driver assignments retrieved successfully',
      data: { assignments },
    });
  } catch (error) {
    return next(error);
  }
};

export const getAssignmentHistoryByDelivery = async (req, res, next) => {
  try {
    const history = await getDeliveryAssignmentHistory(req.params.deliveryId);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Delivery assignment history retrieved successfully',
      data: { history },
    });
  } catch (error) {
    return next(error);
  }
};

export const acceptAssignment = async (req, res, next) => {
  try {
    const assignment = await acceptAssignmentByDriver(
      req.params.assignmentId,
      req.user
    );
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Assignment accepted successfully',
      data: { assignment },
    });
  } catch (error) {
    return next(error);
  }
};

export const declineAssignment = async (req, res, next) => {
  try {
    const assignment = await declineAssignmentByDriver(
      req.params.assignmentId,
      req.body?.reason,
      req.user
    );
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Assignment declined successfully',
      data: { assignment },
    });
  } catch (error) {
    return next(error);
  }
};
