import { Router } from 'express';
import {
  getFailedDeliveries,
  retryDelivery,
  returnDelivery,
} from '../controllers/failedDeliveryController.js';
import { authenticateUser, authorizeRoles } from '../middleware/authMiddleware.js';

const router = Router();

router.use(authenticateUser);
router.use(authorizeRoles('admin', 'manager'));

router.get('/', getFailedDeliveries);
router.post('/:deliveryId/retry', retryDelivery);
router.post('/:deliveryId/return', returnDelivery);

export default router;
