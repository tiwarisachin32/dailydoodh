import type { NextFunction, Request, Response } from 'express';
import { isDatabaseConnected } from '../config/database.ts';
import {
  getManagedBootstrapStatus,
  getRuntimeFoundationStatus,
} from '../services/bootstrapService.ts';
import { AppError } from '../utils/errors.ts';

export function requireDatabase(
  _req: Request,
  _res: Response,
  next: NextFunction
): void {
  const foundation = getRuntimeFoundationStatus();
  const bootstrap = getManagedBootstrapStatus();

  if (bootstrap.enabled && bootstrap.inProgress) {
    next(
      new AppError(
        503,
        'BOOTSTRAP_IN_PROGRESS',
        'Server initialization is in progress. Please retry shortly.'
      )
    );
    return;
  }

  if (bootstrap.enabled && bootstrap.failed) {
    next(
      new AppError(
        503,
        'BOOTSTRAP_FAILED',
        'Managed runtime bootstrap did not complete. Check server configuration and logs.'
      )
    );
    return;
  }

  if (foundation.inProgress) {
    next(
      new AppError(
        503,
        'FOUNDATION_IN_PROGRESS',
        'Database startup checks are still completing. Please retry shortly.'
      )
    );
    return;
  }

  if (foundation.checked && foundation.failed) {
    next(
      new AppError(
        503,
        'FOUNDATION_FAILED',
        foundation.failureReason ||
          'Database foundation verification failed. Check server configuration and logs.'
      )
    );
    return;
  }

  if (!isDatabaseConnected()) {
    next(
      new AppError(
        503,
        'DATABASE_NOT_CONNECTED',
        'MongoDB database is not connected. Configure MONGODB_URI and restart the server.'
      )
    );
    return;
  }

  next();
}
