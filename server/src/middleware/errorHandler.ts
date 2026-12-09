import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env.ts';
import { recordSanitizedRuntimeError } from '../services/runtimeTelemetryService.ts';
import { AppError } from '../utils/errors.ts';
import { sendError } from '../utils/response.ts';

export function notFoundHandler(_req: Request, res: Response): void {
  sendError(res, 404, 'NOT_FOUND', 'The requested API endpoint was not found.');
}

export function redactSensitiveErrorText(raw: string): string {
  return raw
    .replace(/mongodb(\+srv)?:\/\/[^\s]+/gi, '[REDACTED_MONGODB_URI]')
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED_TOKEN]');
}

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (res.headersSent) {
    if (!res.writableEnded && !res.destroyed) {
      res.destroy();
    }
    return;
  }

  if (err instanceof AppError) {
    if (err.statusCode >= 500) {
      recordSanitizedRuntimeError({
        statusCode: err.statusCode,
        code: err.code,
        method: req.method,
        path: req.path,
        message: err.message,
      });
    }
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

  // Handle Mongoose validation errors without exposing schema path internals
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
      'Validation failed. Please verify the submitted fields.'
    );
    return;
  }

  const rawMsg = err instanceof Error ? err.message : String(err);
  recordSanitizedRuntimeError({
    statusCode: 500,
    code: 'INTERNAL_SERVER_ERROR',
    method: req.method,
    path: req.path,
    message: rawMsg,
  });

  if (!env.isTest) {
    console.error('[DailyDoodh API Error]', redactSensitiveErrorText(rawMsg));
  }

  sendError(
    res,
    500,
    'INTERNAL_SERVER_ERROR',
    'An unexpected server error occurred. Please try again.'
  );
}
