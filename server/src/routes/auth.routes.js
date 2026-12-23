import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import {
  register,
  login,
  logout,
  getProfile,
  verify,
  refresh,
  googleLogin,
  getSession,
} from '../controllers/auth.controller.js';
import { validateBody } from '../middlewares/validate.middleware.js';
import { verifyToken } from '../middlewares/auth.middleware.js';
import { registerSchema, loginSchema, googleLoginSchema } from '../validators/auth.validator.js';

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: process.env.NODE_ENV === 'production' ? 5 : 30,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Too many authentication attempts. Please try again later.' },
});

router.post('/register', authLimiter, validateBody(registerSchema), register);
router.post('/login', authLimiter, validateBody(loginSchema), login);
router.post('/google', authLimiter, validateBody(googleLoginSchema), googleLogin);
router.post('/refresh', refresh);
router.post('/logout', logout);
router.get('/session', getSession);
router.get('/profile', verifyToken, getProfile);
router.get('/verify', verifyToken, verify);
router.get('/me', verifyToken, getProfile);

export default router;
