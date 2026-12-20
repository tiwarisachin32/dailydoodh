import { Router } from 'express';
import {
  changePassword,
  customerLogin,
  getCurrentUser,
  login,
  logout,
  updateUserPreferences,
} from '../controllers/authController.ts';
import { authenticate } from '../middleware/auth.ts';
import { requireDatabase } from '../middleware/dbReady.ts';
import { authRateLimiter } from '../middleware/rateLimit.ts';
import { validateRequest } from '../middleware/validate.ts';
import { asyncHandler } from '../utils/asyncHandler.ts';
import {
  changePasswordSchema,
  customerLoginSchema,
  loginSchema,
  updateUserPreferencesSchema,
} from '../validators/schemas.ts';

export const authRouter = Router();

authRouter.post(
  '/login',
  authRateLimiter,
  requireDatabase,
  validateRequest({ body: loginSchema }),
  asyncHandler(login)
);

authRouter.post(
  '/customer/login',
  authRateLimiter,
  requireDatabase,
  validateRequest({ body: customerLoginSchema }),
  asyncHandler(customerLogin)
);

authRouter.post('/logout', asyncHandler(logout));

authRouter.get(
  '/me',
  requireDatabase,
  authenticate,
  asyncHandler(getCurrentUser)
);

authRouter.patch(
  '/preferences',
  requireDatabase,
  authenticate,
  validateRequest({ body: updateUserPreferencesSchema }),
  asyncHandler(updateUserPreferences)
);

authRouter.post(
  '/change-password',
  authRateLimiter,
  requireDatabase,
  authenticate,
  validateRequest({ body: changePasswordSchema }),
  asyncHandler(changePassword)
);

