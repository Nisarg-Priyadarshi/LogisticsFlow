import { Router } from 'express';
import { getDashboardStats } from '../controllers/dashboardController.js';
import { authenticateUser, authorizeRoles } from '../middleware/authMiddleware.js';

const router = Router();

router.use(authenticateUser);
router.get(
  '/stats',
  authorizeRoles('admin', 'manager', 'driver'),
  getDashboardStats
);

export default router;
