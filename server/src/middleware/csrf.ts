import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env.ts';
import { AppError } from '../utils/errors.ts';
import { resolveRequestOrigin } from '../utils/requestOrigin.ts';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function extractOriginHost(originHeader: string): string | null {
  const trimmed = originHeader.trim();
  if (!trimmed || trimmed === '*' || trimmed.toLowerCase() === 'null') {
    return null;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.origin === 'null' ? null : parsed.origin;
  } catch {
    return null;
  }
}

/**
 * Protects cookie-authenticated state-changing endpoints against CSRF:
 * 1. Validates Origin header (when present) against CORS_ORIGINS or trusted request Host.
 * 2. Requires a custom header (`X-Requested-With`) when an auth cookie is present.
 */
export function csrfProtection(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  if (SAFE_METHODS.has(req.method.toUpperCase())) {
    next();
    return;
  }

  const originHeader = req.headers.origin;
  if (originHeader) {
    const normalizedOrigin = extractOriginHost(originHeader);
    const sameOrigin = resolveRequestOrigin(req);

    const isAllowed =
      normalizedOrigin !== null &&
      (env.corsOrigins.includes(normalizedOrigin) ||
        (sameOrigin !== null && normalizedOrigin === sameOrigin));

    if (!isAllowed) {
      next(
        new AppError(
          403,
          'CSRF_ORIGIN_MISMATCH',
          'Cross-site request origin is not permitted.'
        )
      );
      return;
    }
  }

  const hasSessionCookie = Boolean(req.cookies?.[env.cookieName]);
  if (hasSessionCookie) {
    const requestedWith = req.headers['x-requested-with'];
    if (!requestedWith) {
      next(
        new AppError(
          403,
          'CSRF_HEADER_REQUIRED',
          'Missing required request verification header.'
        )
      );
      return;
    }
  }

  next();
}
