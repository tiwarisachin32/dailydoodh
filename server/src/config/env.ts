import crypto from 'node:crypto';
import dotenv from 'dotenv';

dotenv.config();

const PLACEHOLDER_SECRETS = new Set([
  'changeme',
  'change-me',
  'your-secret-here',
  'jwt-secret',
  'secret',
  'my-secret',
  'supersecret',
  '123456',
  'password',
  'admin123',
]);

function parsePositiveInt(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function normalizeOrigin(rawUrl: string): string | null {
  try {
    return new URL(rawUrl.trim()).origin;
  } catch {
    return null;
  }
}

function parseCorsOrigins(raw: string | undefined, appUrl: string): string[] {
  const entries = (raw ?? '')
    .split(',')
    .map((origin) => normalizeOrigin(origin))
    .filter((origin): origin is string => Boolean(origin));

  const appOrigin = normalizeOrigin(appUrl);
  if (appOrigin && !entries.includes(appOrigin)) {
    entries.push(appOrigin);
  }

  return entries.length > 0 ? entries : ['http://localhost:3000'];
}

export function parseBooleanFlag(raw: string | undefined): boolean {
  return (raw ?? '').trim().toLowerCase() === 'true';
}

export function isWeakSecret(secret: string): boolean {
  const normalized = secret.trim();
  if (normalized.length < 32) return true;
  if (PLACEHOLDER_SECRETS.has(normalized.toLowerCase())) return true;
  return false;
}

const nodeEnv = process.env.NODE_ENV ?? 'development';
const isProduction = nodeEnv === 'production';
const isTest = nodeEnv === 'test';

const configuredJwtSecret = (process.env.JWT_SECRET ?? '').trim();

if (isProduction) {
  if (!configuredJwtSecret || isWeakSecret(configuredJwtSecret)) {
    throw new Error(
      'Invalid production configuration: JWT_SECRET must be set to a strong random string of at least 32 characters.'
    );
  }
  if (!(process.env.MONGODB_URI ?? '').trim()) {
    throw new Error(
      'Invalid production configuration: MONGODB_URI must be configured.'
    );
  }
}

// Ephemeral in-memory fallback for non-production environments when JWT_SECRET is unset.
const runtimeFallbackSecret = crypto.randomBytes(32).toString('hex');

const appUrl = (process.env.APP_URL ?? 'http://localhost:3000').trim();

export const env = {
  nodeEnv,
  isProduction,
  isTest,
  port: parsePositiveInt(process.env.PORT, 3000),
  mongodbUri: (process.env.MONGODB_URI ?? '').trim(),
  mongodbDbName: (process.env.MONGODB_DB_NAME ?? 'dailydoodh').trim() || 'dailydoodh',
  jwtSecret:
    configuredJwtSecret && !isWeakSecret(configuredJwtSecret)
      ? configuredJwtSecret
      : configuredJwtSecret || runtimeFallbackSecret,
  jwtExpiresIn: (process.env.JWT_EXPIRES_IN ?? '1d').trim() || '1d',
  cookieName: (process.env.COOKIE_NAME ?? 'dd_session').trim() || 'dd_session',
  bcryptSaltRounds: parsePositiveInt(process.env.BCRYPT_SALT_ROUNDS, isTest ? 4 : 12),
  appUrl,
  corsOrigins: parseCorsOrigins(process.env.CORS_ORIGINS, appUrl),
  enableAdminBootstrap: parseBooleanFlag(process.env.ENABLE_ADMIN_BOOTSTRAP),
};
