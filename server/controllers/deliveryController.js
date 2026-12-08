import {
  createDeliveryRecord,
  deleteDeliveryRecord,
  getDeliveryDetailForUser,
  listDeliveriesForUser,
  updateDeliveryRecord,
} from '../services/deliveryService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const createDelivery = async (req, res, next) => {
  try {
    const delivery = await createDeliveryRecord(req.body, req.user);
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Delivery created successfully',
      data: { delivery },
    });
  } catch (error) {
    return next(error);
  }
};

export const getDeliveries = async (req, res, next) => {
  try {
    const result = await listDeliveriesForUser(req.user, req.query);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Deliveries retrieved successfully',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

export const getDeliveryById = async (req, res, next) => {
  try {
    const delivery = await getDeliveryDetailForUser(
      req.params.deliveryId,
      req.user
    );
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Delivery retrieved successfully',
      data: { delivery },
    });
  } catch (error) {
    return next(error);
  }
};

export const updateDelivery = async (req, res, next) => {
  try {
    const delivery = await updateDeliveryRecord(
      req.params.deliveryId,
      req.body,
      req.user
    );
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Delivery updated successfully',
      data: { delivery },
    });
  } catch (error) {
    return next(error);
  }
};

export const deleteDelivery = async (req, res, next) => {
  try {
    const result = await deleteDeliveryRecord(req.params.deliveryId);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Delivery deleted successfully',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};
