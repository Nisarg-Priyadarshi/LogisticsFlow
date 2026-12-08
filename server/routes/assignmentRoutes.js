import { Router } from 'express';
import {
  acceptAssignment,
  createAssignment,
  declineAssignment,
  getAssignmentHistoryByDelivery,
  getAssignments,
  getAssignmentsByDriver,
  getMyAssignments,
} from '../controllers/assignmentController.js';
import { authenticateUser, authorizeRoles } from '../middleware/authMiddleware.js';

const router = Router();

router.use(authenticateUser);

router.get('/my', authorizeRoles('driver'), getMyAssignments);
router.get('/', authorizeRoles('admin', 'manager'), getAssignments);
router.get(
  '/driver/:driverId',
  authorizeRoles('admin', 'manager', 'driver'),
  getAssignmentsByDriver
);
router.get(
  '/delivery/:deliveryId/history',
  authorizeRoles('admin', 'manager'),
  getAssignmentHistoryByDelivery
);

router.post('/', authorizeRoles('admin', 'manager'), createAssignment);
router.patch('/:assignmentId/accept', authorizeRoles('driver'), acceptAssignment);
router.patch('/:assignmentId/decline', authorizeRoles('driver'), declineAssignment);

export default router;
