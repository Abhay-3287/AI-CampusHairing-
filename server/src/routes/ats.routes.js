import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { analyzePublicAts } from '../controllers/ats.controller.js';

const router = Router();

const atsLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: process.env.NODE_ENV === 'production' ? 5 : 15,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    message: 'Too many ATS requests. Please try again after 15 minutes.',
  },
});

router.post('/analyze', atsLimiter, analyzePublicAts);

export default router;
