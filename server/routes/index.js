import { Router } from 'express';
import healthRoutes from './healthRoutes.js';
import authRoutes from './authRoutes.js';
import dashboardRoutes from './dashboardRoutes.js';
import userRoutes from './userRoutes.js';
import driverRoutes from './driverRoutes.js';
import deliveryRoutes from './deliveryRoutes.js';
import assignmentRoutes from './assignmentRoutes.js';
import trackingRoutes from './trackingRoutes.js';
import failedDeliveryRoutes from './failedDeliveryRoutes.js';
import analyticsRoutes from './analyticsRoutes.js';
import notificationRoutes from './notificationRoutes.js';
import settingsRoutes from './settingsRoutes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/users', userRoutes);
router.use('/drivers', driverRoutes);
router.use('/deliveries', deliveryRoutes);
router.use('/assignments', assignmentRoutes);
router.use('/tracking', trackingRoutes);
router.use('/failed-deliveries', failedDeliveryRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/notifications', notificationRoutes);
router.use('/settings', settingsRoutes);

export default router;
