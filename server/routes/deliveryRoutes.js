import { Router } from 'express';
import {
  createDelivery,
  deleteDelivery,
  getDeliveries,
  getDeliveryById,
  updateDelivery,
} from '../controllers/deliveryController.js';
import {
  getDeliveryTrackingDetail,
  updateDeliveryStatus,
} from '../controllers/trackingController.js';
import {
  requestOtp,
  resendOtp,
  verifyOtp,
} from '../controllers/otpController.js';
import {
  returnDelivery,
  retryDelivery,
} from '../controllers/failedDeliveryController.js';
import { authenticateUser, authorizeRoles } from '../middleware/authMiddleware.js';

const router = Router();

router.use(authenticateUser);

// Backward-compatible driver-scoped alias plus unified role-scoped listing
router.get('/my', authorizeRoles('driver'), getDeliveries);
router.get('/', authorizeRoles('admin', 'manager', 'driver'), getDeliveries);
router.get(
  '/:deliveryId/tracking',
  authorizeRoles('admin', 'manager', 'driver'),
  getDeliveryTrackingDetail
);
router.get(
  '/:deliveryId',
  authorizeRoles('admin', 'manager', 'driver'),
  getDeliveryById
);

router.post('/', authorizeRoles('admin', 'manager'), createDelivery);
router.post('/:deliveryId/retry', authorizeRoles('admin', 'manager'), retryDelivery);
router.post('/:deliveryId/return', authorizeRoles('admin', 'manager'), returnDelivery);
router.post('/:deliveryId/otp/request', authorizeRoles('driver'), requestOtp);
router.post('/:deliveryId/otp/resend', authorizeRoles('driver'), resendOtp);
router.post('/:deliveryId/otp/verify', authorizeRoles('driver'), verifyOtp);
router.patch(
  '/:deliveryId/status',
  authorizeRoles('admin', 'manager', 'driver'),
  updateDeliveryStatus
);
router.put('/:deliveryId', authorizeRoles('admin', 'manager'), updateDelivery);
router.delete(
  '/:deliveryId',
  authorizeRoles('admin', 'manager'),
  deleteDelivery
);

export default router;
