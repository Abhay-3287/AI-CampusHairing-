import { Router } from 'express';
import { getBatchAnalytics } from '../controllers/analytics.controller.js';
import { verifyToken } from '../middlewares/auth.middleware.js';
import { authorizeRoles } from '../middlewares/rbac.middleware.js';

const router = Router();

router.get('/batch', verifyToken, authorizeRoles('admin'), getBatchAnalytics);

export default router;
