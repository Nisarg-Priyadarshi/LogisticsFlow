import {
  getTrackingDetailForUser,
  listTrackedDeliveriesForUser,
  updateDeliveryStatusWorkflow,
} from '../services/trackingService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const getTrackedDeliveries = async (req, res, next) => {
  try {
    const result = await listTrackedDeliveriesForUser(req.user, req.query);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Tracked deliveries retrieved successfully',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

export const getDeliveryTrackingDetail = async (req, res, next) => {
  try {
    const result = await getTrackingDetailForUser(
      req.params.deliveryId,
      req.user
    );
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Delivery tracking details retrieved successfully',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

export const updateDeliveryStatus = async (req, res, next) => {
  try {
    const result = await updateDeliveryStatusWorkflow(
      req.params.deliveryId,
      req.body || {},
      req.user
    );
    return sendSuccess(res, {
      statusCode: 200,
      message: `Delivery status updated to "${result.delivery.status}"`,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};
