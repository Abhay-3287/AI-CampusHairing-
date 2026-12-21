import { Router } from 'express';
import {
  startInterview,
  submitAnswer,
  getMyInterviews,
  getInterviewById,
} from '../controllers/interview.controller.js';
import { verifyToken } from '../middlewares/auth.middleware.js';
import { validateBody } from '../middlewares/validate.middleware.js';
import { startInterviewSchema, submitAnswerSchema } from '../validators/interview.validator.js';

const router = Router();

router.use(verifyToken);

router.post('/', validateBody(startInterviewSchema), startInterview);
router.get('/my', getMyInterviews);
router.get('/:id', getInterviewById);
router.post('/:id/answer', validateBody(submitAnswerSchema), submitAnswer);

export default router;
