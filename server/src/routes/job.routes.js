import { Router } from 'express';
import { getJobs, getAdminJobs, createJob, updateJob, deactivateJob } from '../controllers/job.controller.js';
import { validateBody, validateQuery } from '../middlewares/validate.middleware.js';
import { verifyToken } from '../middlewares/auth.middleware.js';
import { authorizeRoles } from '../middlewares/rbac.middleware.js';
import { createJobSchema, updateJobSchema, jobQuerySchema } from '../validators/job.validator.js';

const router = Router();

router.get('/', validateQuery(jobQuerySchema), getJobs);
router.get('/admin', verifyToken, authorizeRoles('admin'), validateQuery(jobQuerySchema), getAdminJobs);
router.post('/', verifyToken, authorizeRoles('admin'), validateBody(createJobSchema), createJob);
router.patch('/:id', verifyToken, authorizeRoles('admin'), validateBody(updateJobSchema), updateJob);
router.delete('/:id', verifyToken, authorizeRoles('admin'), deactivateJob);

export default router;
