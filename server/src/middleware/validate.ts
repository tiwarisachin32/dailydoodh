import type { NextFunction, Request, Response } from 'express';
import type { ZodType } from 'zod';
import { AppError } from '../utils/errors.ts';
import { hasDollarKey } from '../utils/sanitize.ts';

interface ValidationSchemas {
  body?: ZodType;
  query?: ZodType;
  params?: ZodType;
}

export function validateRequest(schemas: ValidationSchemas) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      if (hasDollarKey(req.body) || hasDollarKey(req.query)) {
        throw new AppError(
          400,
          'INVALID_INPUT_KEYS',
          'Request payload contains disallowed field characters.'
        );
      }

      if (schemas.params) {
        const parsedParams = schemas.params.safeParse(req.params);
        if (!parsedParams.success) {
          throw new AppError(
            400,
            'VALIDATION_ERROR',
            parsedParams.error.issues[0]?.message ?? 'Invalid route parameters.',
            parsedParams.error.flatten()
          );
        }
        req.params = parsedParams.data as Record<string, string>;
      }

      if (schemas.query) {
        const parsedQuery = schemas.query.safeParse(req.query);
        if (!parsedQuery.success) {
          throw new AppError(
            400,
            'VALIDATION_ERROR',
            parsedQuery.error.issues[0]?.message ?? 'Invalid query parameters.',
            parsedQuery.error.flatten()
          );
        }
        (req as Request & { validatedQuery?: unknown }).validatedQuery =
          parsedQuery.data;
      }

      if (schemas.body) {
        const parsedBody = schemas.body.safeParse(req.body);
        if (!parsedBody.success) {
          throw new AppError(
            400,
            'VALIDATION_ERROR',
            parsedBody.error.issues[0]?.message ?? 'Invalid request body.',
            parsedBody.error.flatten()
          );
        }
        req.body = parsedBody.data;
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}
