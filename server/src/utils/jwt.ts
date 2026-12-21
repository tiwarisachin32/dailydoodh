import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '../config/env.ts';
import type { UserRole } from '../constants/domain.ts';

export const NATIVE_ACCESS_TOKEN_TYP = 'dd_native_access';
const MAX_NATIVE_ACCESS_TTL_MS = 60 * 60 * 1000; // Hard cap: 1 hour
const DEFAULT_NATIVE_ACCESS_TTL_MS = 15 * 60 * 1000; // Default: 15 minutes

export interface AuthTokenPayload {
  sub: string;
  role: UserRole;
  shopId: string | null;
  tokenVersion: number;
}

export interface NativeAccessTokenPayload extends AuthTokenPayload {
  sid: string;
  typ: typeof NATIVE_ACCESS_TOKEN_TYP;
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

  // Strictly prevent native Bearer access tokens from being accepted as web cookies.
  if ((decoded as Record<string, unknown>).typ === NATIVE_ACCESS_TOKEN_TYP) {
    throw new Error('Native access token is not valid for cookie auth');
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

export function getNativeAccessTokenTtlMs(): number {
  const parsed = parseDurationToMs(
    env.nativeAccessTokenExpiresIn,
    DEFAULT_NATIVE_ACCESS_TTL_MS
  );
  return Math.min(MAX_NATIVE_ACCESS_TTL_MS, Math.max(60_000, parsed));
}

export function signNativeAccessToken(
  payload: Omit<NativeAccessTokenPayload, 'typ'>
): { token: string; expiresAt: string; expiresInSeconds: number } {
  const ttlMs = getNativeAccessTokenTtlMs();
  const expiresInSeconds = Math.floor(ttlMs / 1000);
  const fullPayload: NativeAccessTokenPayload = {
    sub: payload.sub,
    role: payload.role,
    shopId: payload.shopId,
    tokenVersion: payload.tokenVersion,
    sid: payload.sid,
    typ: NATIVE_ACCESS_TOKEN_TYP,
  };
  const token = jwt.sign(fullPayload, env.jwtSecret, {
    expiresIn: expiresInSeconds,
  });
  return {
    token,
    expiresAt: new Date(Date.now() + ttlMs).toISOString(),
    expiresInSeconds,
  };
}

export function verifyNativeAccessToken(
  token: string
): NativeAccessTokenPayload {
  const decoded = jwt.verify(token, env.jwtSecret);
  if (
    typeof decoded !== 'object' ||
    decoded === null ||
    typeof decoded.sub !== 'string'
  ) {
    throw new Error('Invalid native access token payload');
  }

  const record = decoded as Record<string, unknown>;
  if (record.typ !== NATIVE_ACCESS_TOKEN_TYP) {
    throw new Error('Token is not a native access token');
  }
  if (typeof record.role !== 'string' || typeof record.sid !== 'string' || !record.sid) {
    throw new Error('Invalid native access token claims');
  }

  const rawTokenVersion = record.tokenVersion;
  const tokenVersion =
    typeof rawTokenVersion === 'number' && Number.isInteger(rawTokenVersion)
      ? rawTokenVersion
      : -1;

  return {
    sub: decoded.sub,
    role: record.role as UserRole,
    shopId: typeof record.shopId === 'string' ? record.shopId : null,
    tokenVersion,
    sid: record.sid,
    typ: NATIVE_ACCESS_TOKEN_TYP,
  };
}
