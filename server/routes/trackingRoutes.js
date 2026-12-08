import { Router } from 'express';
import {
  getDeliveryTrackingDetail,
  getTrackedDeliveries,
  updateDeliveryStatus,
} from '../controllers/trackingController.js';
import { authenticateUser, authorizeRoles } from '../middleware/authMiddleware.js';

const router = Router();

router.use(authenticateUser);

router.get(
  '/',
  authorizeRoles('admin', 'manager', 'driver'),
  getTrackedDeliveries
);
router.get(
  '/:deliveryId',
  authorizeRoles('admin', 'manager', 'driver'),
  getDeliveryTrackingDetail
);
router.patch(
  '/:deliveryId/status',
  authorizeRoles('admin', 'manager', 'driver'),
  updateDeliveryStatus
);

export default router;
