import {
  requestDeliveryOtp,
  resendDeliveryOtp,
  verifyDeliveryOtp,
} from '../services/otpService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const requestOtp = async (req, res, next) => {
  try {
    const result = await requestDeliveryOtp(req.params.deliveryId, req.user);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Delivery OTP generated and emailed to customer.',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

export const resendOtp = async (req, res, next) => {
  try {
    const result = await resendDeliveryOtp(req.params.deliveryId, req.user);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'New delivery OTP generated and emailed to customer.',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

export const verifyOtp = async (req, res, next) => {
  try {
    const result = await verifyDeliveryOtp(
      req.params.deliveryId,
      req.body?.otp,
      req.user
    );
    return sendSuccess(res, {
      statusCode: 200,
      message: 'OTP verified. Delivery marked as delivered.',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};
