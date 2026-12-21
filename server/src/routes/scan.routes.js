import { Router } from 'express';
import { createScan, createTextScan, getMyScans } from '../controllers/scan.controller.js';
import { verifyToken } from '../middlewares/auth.middleware.js';
import { uploadResume } from '../middlewares/upload.middleware.js';
import { validateBody } from '../middlewares/validate.middleware.js';
import { createScanSchema, createTextScanSchema } from '../validators/scan.validator.js';

const router = Router();

router.post('/', verifyToken, uploadResume, validateBody(createScanSchema), createScan);
router.post('/text', verifyToken, validateBody(createTextScanSchema), createTextScan);
router.get('/my', verifyToken, getMyScans);

export default router;