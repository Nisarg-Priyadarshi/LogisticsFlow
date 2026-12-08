import { Router } from 'express';
import { listUsers } from '../controllers/rbacResourceController.js';
import { authenticateUser, authorizeRoles } from '../middleware/authMiddleware.js';
import { createPlaceholderRouterHandler } from '../middleware/placeholderMiddleware.js';

const router = Router();

router.use(authenticateUser);
router.use(authorizeRoles('admin'));

router.get('/', listUsers);
router.use(createPlaceholderRouterHandler('Users'));

export default router;
