import { Router } from 'express';
import {
  getUserById,
  getUsers,
  updateUser,
  updateUserRole,
  updateUserStatus,
} from '../controllers/userController.js';
import { authenticateUser, authorizeRoles } from '../middleware/authMiddleware.js';

const router = Router();

router.use(authenticateUser);
router.use(authorizeRoles('admin'));

router.get('/', getUsers);
router.get('/:userId', getUserById);
router.put('/:userId', updateUser);
router.patch('/:userId/status', updateUserStatus);
router.patch('/:userId/role', updateUserRole);

export default router;
