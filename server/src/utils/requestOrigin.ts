import type { Request } from 'express';
import { env } from '../config/env.ts';

function firstHeaderValue(value: string | string[] | undefined): string | null {
  if (typeof value === 'string') {
    const first = value.split(',')[0]?.trim();
    return first || null;
  }
  if (Array.isArray(value) && value.length > 0) {
    const first = value[0]?.split(',')[0]?.trim();
    return first || null;
  }
  return null;
}

export function isFromTrustedProxy(req: Request): boolean {
  const remoteAddr = req.socket?.remoteAddress;
  if (!remoteAddr) return false;

  const trustProxyFn = req.app?.get('trust proxy fn') as
    | ((addr: string, i: number) => boolean)
    | undefined;
  if (typeof trustProxyFn !== 'function') {
    return false;
  }

  return trustProxyFn(remoteAddr, 0);
}

export function isTrustedHttpsRequest(req: Request): boolean {
  if (env.isProduction) return true;
  if (req.secure || req.protocol === 'https') return true;

  if (isFromTrustedProxy(req)) {
    const forwardedProto = firstHeaderValue(req.headers['x-forwarded-proto']);
    if (forwardedProto?.toLowerCase() === 'https') {
      return true;
    }
  }

  return false;
}

/**
 * Resolves the effective request origin while only honoring forwarded headers
 * when the connection originates from a trusted reverse proxy.
 */
export function resolveRequestOrigin(req: Request): string | null {
  const trustedProxy = isFromTrustedProxy(req);

  const rawProto = trustedProxy
    ? firstHeaderValue(req.headers['x-forwarded-proto'])?.toLowerCase() ??
      req.protocol
    : req.protocol;
  const proto = rawProto === 'https' ? 'https' : 'http';

  const host = trustedProxy
    ? firstHeaderValue(req.headers['x-forwarded-host']) ??
      firstHeaderValue(req.headers.host)
    : firstHeaderValue(req.headers.host);

  return host ? `${proto}://${host}` : null;
}
