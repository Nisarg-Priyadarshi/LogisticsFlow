import { Router } from 'express';
import {
  getSettings,
  saveAccountPassword,
  saveAccountProfile,
  saveAppearanceSettings,
  saveGeneralSettings,
  saveNotificationSettings,
} from '../controllers/settingsController.js';
import {
  authenticateUser,
  authorizeRoles,
} from '../middleware/authMiddleware.js';

const router = Router();

router.use(authenticateUser);
router.use(authorizeRoles('admin', 'manager', 'driver'));

router.get('/', getSettings);
router.put('/general', authorizeRoles('admin'), saveGeneralSettings);
router.put('/appearance', saveAppearanceSettings);
router.put('/notifications', saveNotificationSettings);
router.put('/profile', saveAccountProfile);
router.put('/password', saveAccountPassword);

export default router;
