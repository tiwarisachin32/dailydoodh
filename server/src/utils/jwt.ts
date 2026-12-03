import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '../config/env.ts';
import type { UserRole } from '../constants/domain.ts';

export interface AuthTokenPayload {
  sub: string;
  role: UserRole;
  shopId: string | null;
  tokenVersion: number;
}

const DEFAULT_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

export function parseDurationToMs(
  expiresIn: string,
  fallbackMs: number = DEFAULT_TOKEN_TTL_MS
): number {
  const trimmed = expiresIn.trim().toLowerCase();
  if (!trimmed) return fallbackMs;

  if (/^\d+$/.test(trimmed)) {
    const seconds = Number.parseInt(trimmed, 10);
    return seconds > 0 ? seconds * 1000 : fallbackMs;
  }

  const match = /^(\d+)\s*(ms|s|m|h|d|w)$/.exec(trimmed);
  if (!match) return fallbackMs;

  const amount = Number.parseInt(match[1], 10);
  if (!Number.isFinite(amount) || amount <= 0) return fallbackMs;

  switch (match[2]) {
    case 'ms':
      return amount;
    case 's':
      return amount * 1000;
    case 'm':
      return amount * 60 * 1000;
    case 'h':
      return amount * 60 * 60 * 1000;
    case 'd':
      return amount * 24 * 60 * 60 * 1000;
    case 'w':
      return amount * 7 * 24 * 60 * 60 * 1000;
    default:
      return fallbackMs;
  }
}

export function signAuthToken(payload: AuthTokenPayload): string {
  const options: SignOptions = {
    expiresIn: env.jwtExpiresIn as SignOptions['expiresIn'],
  };
  return jwt.sign(payload, env.jwtSecret, options);
}

export function verifyAuthToken(token: string): AuthTokenPayload {
  const decoded = jwt.verify(token, env.jwtSecret);
  if (
    typeof decoded !== 'object' ||
    decoded === null ||
    typeof decoded.sub !== 'string' ||
    typeof (decoded as Record<string, unknown>).role !== 'string'
  ) {
    throw new Error('Invalid token payload');
  }

  const rawTokenVersion = (decoded as Record<string, unknown>).tokenVersion;
  const tokenVersion =
    typeof rawTokenVersion === 'number' && Number.isInteger(rawTokenVersion)
      ? rawTokenVersion
      : -1;

  return {
    sub: decoded.sub,
    role: (decoded as Record<string, unknown>).role as UserRole,
    shopId:
      typeof (decoded as Record<string, unknown>).shopId === 'string'
        ? ((decoded as Record<string, unknown>).shopId as string)
        : null,
    tokenVersion,
  };
}
