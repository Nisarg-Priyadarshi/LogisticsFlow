import { Router } from 'express';
import {
  getCurrentUser,
  login,
  logout,
} from '../controllers/authController.js';
import { authenticateUser } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/login', login);
router.post('/logout', logout);
router.get('/me', authenticateUser, getCurrentUser);

export default router;
