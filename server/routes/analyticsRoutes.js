import { Router } from 'express';
import {
  exportAnalyticsReport,
  getAnalyticsOverview,
} from '../controllers/analyticsController.js';
import {
  authenticateUser,
  authorizeRoles,
} from '../middleware/authMiddleware.js';

const router = Router();

router.use(authenticateUser);
router.use(authorizeRoles('admin', 'manager'));

router.get('/overview', getAnalyticsOverview);
router.get('/export', exportAnalyticsReport);

export default router;
