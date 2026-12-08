import {
  listFailedDeliveries,
  markFailedDeliveryReturned,
  retryFailedDelivery,
} from '../services/failedDeliveryService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const getFailedDeliveries = async (req, res, next) => {
  try {
    const result = await listFailedDeliveries(req.query);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Failed deliveries retrieved successfully',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

export const retryDelivery = async (req, res, next) => {
  try {
    const result = await retryFailedDelivery(
      req.params.deliveryId,
      req.body || {},
      req.user
    );
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Failed delivery retried and reassigned to driver successfully',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

export const returnDelivery = async (req, res, next) => {
  try {
    const result = await markFailedDeliveryReturned(
      req.params.deliveryId,
      req.body?.reason,
      req.user
    );
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Failed delivery marked as returned successfully',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};
