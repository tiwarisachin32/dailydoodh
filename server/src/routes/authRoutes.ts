import { Router } from 'express';
import {
  changePassword,
  getCurrentUser,
  login,
  logout,
} from '../controllers/authController.ts';
import { authenticate } from '../middleware/auth.ts';
import { requireDatabase } from '../middleware/dbReady.ts';
import { authRateLimiter } from '../middleware/rateLimit.ts';
import { validateRequest } from '../middleware/validate.ts';
import { asyncHandler } from '../utils/asyncHandler.ts';
import { changePasswordSchema, loginSchema } from '../validators/schemas.ts';

export const authRouter = Router();

authRouter.post(
  '/login',
  authRateLimiter,
  requireDatabase,
  validateRequest({ body: loginSchema }),
  asyncHandler(login)
);

authRouter.post('/logout', asyncHandler(logout));

authRouter.get(
  '/me',
  requireDatabase,
  authenticate,
  asyncHandler(getCurrentUser)
);

authRouter.post(
  '/change-password',
  authRateLimiter,
  requireDatabase,
  authenticate,
  validateRequest({ body: changePasswordSchema }),
  asyncHandler(changePassword)
);
