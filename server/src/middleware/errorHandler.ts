import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env.ts';
import { AppError } from '../utils/errors.ts';
import { sendError } from '../utils/response.ts';

export function notFoundHandler(_req: Request, res: Response): void {
  sendError(res, 404, 'NOT_FOUND', 'The requested API endpoint was not found.');
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    sendError(res, err.statusCode, err.code, err.message, err.details);
    return;
  }

  // Handle MongoDB duplicate key errors cleanly
  if (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code?: number }).code === 11000
  ) {
    sendError(
      res,
      409,
      'DUPLICATE_RECORD',
      'A record with these unique details already exists.'
    );
    return;
  }

  // Handle Mongoose validation errors
  if (
    typeof err === 'object' &&
    err !== null &&
    'name' in err &&
    (err as { name?: string }).name === 'ValidationError'
  ) {
    sendError(
      res,
      400,
      'VALIDATION_ERROR',
      err instanceof Error ? err.message : 'Database validation failed.'
    );
    return;
  }

  if (!env.isTest) {
    console.error('[DailyDoodh API Error]', err instanceof Error ? err.message : err);
  }

  sendError(
    res,
    500,
    'INTERNAL_SERVER_ERROR',
    'An unexpected server error occurred. Please try again.'
  );
}
