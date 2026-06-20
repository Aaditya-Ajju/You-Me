import { Router } from 'express';
import {
  register,
  login,
  logout,
  refreshToken,
  getMe,
} from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import { registerValidation, loginValidation } from '../middleware/validate.js';
import { authLimiter } from '../middleware/rateLimiter.js';

const router = Router();

router.post('/register', authLimiter, ...registerValidation, register);
router.post('/login', authLimiter, ...loginValidation, login);
router.post('/logout', protect, logout);
router.post('/refresh-token', refreshToken);
router.get('/me', protect, getMe);

export default router;
