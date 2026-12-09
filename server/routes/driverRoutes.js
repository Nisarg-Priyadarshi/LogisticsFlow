import { Router } from 'express';
import {
  createDriver,
  getDriverById,
  getDriverLocations,
  getDrivers,
  getMyDriverProfile,
  stopMyLocation,
  updateDriver,
  updateDriverAvailability,
  updateMyLocation,
} from '../controllers/driverController.js';
import { authenticateUser, authorizeRoles } from '../middleware/authMiddleware.js';

const router = Router();

router.use(authenticateUser);

router.get('/me', authorizeRoles('driver'), getMyDriverProfile);
router.patch('/me/location', authorizeRoles('driver'), updateMyLocation);
router.patch('/me/location/stop', authorizeRoles('driver'), stopMyLocation);
router.get('/locations', authorizeRoles('admin', 'manager'), getDriverLocations);
router.get('/', authorizeRoles('admin', 'manager'), getDrivers);
router.get('/:driverId', authorizeRoles('admin', 'manager', 'driver'), getDriverById);

router.post('/', authorizeRoles('admin', 'manager'), createDriver);
router.put('/:driverId', authorizeRoles('admin', 'manager'), updateDriver);
router.patch(
  '/:driverId/availability',
  authorizeRoles('admin', 'manager'),
  updateDriverAvailability
);

export default router;
