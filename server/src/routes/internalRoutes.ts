import crypto from 'node:crypto';
import { Router, type NextFunction, type Request, type Response } from 'express';
import { env } from '../config/env.ts';
import { requireDatabase } from '../middleware/dbReady.ts';
import { validateRequest } from '../middleware/validate.ts';
import { recoverPendingNotificationEvents } from '../services/notificationEventService.ts';
import { recoverPendingPushNotificationEvents } from '../services/notificationPushService.ts';
import { asyncHandler } from '../utils/asyncHandler.ts';
import { AppError } from '../utils/errors.ts';
import { sendSuccess } from '../utils/response.ts';
import { internalNotificationDispatchSchema } from '../validators/schemas.ts';

export const internalRouter = Router();

function requireCronSecret(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  const configured = env.notificationCronSecret;
  if (!configured || configured.length < 24) {
    next(
      new AppError(
        403,
        'INTERNAL_DISPATCH_DISABLED',
        'Internal notification dispatch endpoint is not enabled.'
      )
    );
    return;
  }

  const header = req.headers['x-cron-secret'];
  const provided = typeof header === 'string' ? header.trim() : '';
  if (!provided) {
    next(new AppError(401, 'UNAUTHORIZED', 'Missing dispatch authorization.'));
    return;
  }

  const expectedBuf = Buffer.from(configured, 'utf8');
  const providedBuf = Buffer.from(provided, 'utf8');
  if (
    expectedBuf.length !== providedBuf.length ||
    !crypto.timingSafeEqual(expectedBuf, providedBuf)
  ) {
    next(new AppError(401, 'UNAUTHORIZED', 'Invalid dispatch authorization.'));
    return;
  }

  next();
}

internalRouter.post(
  '/notifications/dispatch',
  requireCronSecret,
  requireDatabase,
  validateRequest({ body: internalNotificationDispatchSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const { limit } = (req.body ?? {}) as { limit?: number };
    const safeLimit = Math.min(100, Math.max(1, limit ?? 25));

    const [inApp, push] = await Promise.all([
      recoverPendingNotificationEvents({ limit: safeLimit }),
      recoverPendingPushNotificationEvents({ limit: safeLimit }),
    ]);

    sendSuccess(res, { inApp, push });
  })
);
