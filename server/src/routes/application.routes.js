import { Router } from 'express';

import {
  getApplications,
  createApplication,
  updateApplication,
  deleteApplication,
  downloadApplicationResume,
} from '../controllers/application.controller.js';

import { verifyToken } from '../middlewares/auth.middleware.js';
import { authorizeRoles } from '../middlewares/rbac.middleware.js';
import { uploadResume } from '../middlewares/upload.middleware.js';

const router = Router();

router.use(verifyToken, authorizeRoles('student'));

router.get('/', getApplications);
router.get('/:id/resume', downloadApplicationResume);

router.post('/', uploadResume, createApplication);
router.patch('/:id', uploadResume, updateApplication);

router.delete('/:id', deleteApplication);

export default router;
