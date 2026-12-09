import { Router } from 'express';
import {
  getMyNotifications,
  getMyUnreadNotificationCount,
  readAllMyNotifications,
  readMyNotification,
} from '../controllers/notificationController.js';
import {
  authenticateUser,
  authorizeRoles,
} from '../middleware/authMiddleware.js';

const router = Router();

router.use(authenticateUser);
router.use(authorizeRoles('admin', 'manager', 'driver'));

router.get('/', getMyNotifications);
router.get('/unread-count', getMyUnreadNotificationCount);
router.patch('/read-all', readAllMyNotifications);
router.patch('/:id/read', readMyNotification);

export default router;
