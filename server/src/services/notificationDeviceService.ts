import crypto from 'node:crypto';
import mongoose, { type Types } from 'mongoose';
import { env } from '../config/env.ts';
import {
  DEFAULT_LOCALE,
  NOTIFICATION_DEVICE_PLATFORMS,
  NOTIFICATION_DEVICE_REVOCATION_REASONS,
  NOTIFICATION_DEVICE_REVOKED_TTL_DAYS,
  NOTIFICATION_DEVICE_TOKEN_RETENTION_DAYS,
  NOTIFICATION_DEVICE_TOKEN_STATUS,
  NOTIFICATION_MAX_DEVICES_PER_SUBJECT,
  NOTIFICATION_SUBJECT_TYPES,
  SUPPORTED_LOCALES,
  USER_ROLES,
  type NotificationDevicePlatform,
  type NotificationDeviceRevocationReason,
  type NotificationSubjectType,
  type SupportedLocale,
  type UserRole,
} from '../constants/domain.ts';
import {
  NotificationDeviceTokenModel,
  type INotificationDeviceToken,
} from '../models/index.ts';
import { AppError } from '../utils/errors.ts';
import type { NotificationRecipientContext } from './notificationService.ts';

const DAY_MS = 24 * 60 * 60 * 1000;
const CONTROL_CHARS_PATTERN = /[\u0000-\u001F\u007F]/g;

export interface RegisterNotificationDeviceInput {
  token: string;
  installationId: string;
  platform?: NotificationDevicePlatform;
  language?: SupportedLocale;
  deviceLabel?: string | null;
  appVersion?: string | null;
  nativeSessionId?: string | Types.ObjectId | null;
}

export interface NotificationDeviceDTO {
  _id: string;
  installationId: string;
  tokenFingerprint: string;
  platform: NotificationDevicePlatform;
  language: SupportedLocale;
  deviceLabel: string | null;
  appVersion: string | null;
  status: string;
  lastActiveAt: string;
  createdAt: string;
}

export interface DecryptedActiveDevice {
  _id: Types.ObjectId;
  token: string;
  tokenHash: string;
  language: SupportedLocale;
  installationId: string;
}

function getTokenEncryptionKey(): Buffer {
  const sourceSecret =
    env.fcmTokenEncryptionKey && env.fcmTokenEncryptionKey.length >= 32
      ? env.fcmTokenEncryptionKey
      : env.jwtSecret;
  return crypto
    .createHash('sha256')
    .update(`dailydoodh:fcm-token-enc:v1:${sourceSecret}`)
    .digest();
}

export function hashFcmToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken.trim()).digest('hex');
}

export function encryptFcmToken(rawToken: string): string {
  const key = getTokenEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([
    cipher.update(rawToken.trim(), 'utf8'),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return `v1:${iv.toString('base64url')}:${tag.toString('base64url')}:${encrypted.toString('base64url')}`;
}

export function decryptFcmToken(payload: string): string | null {
  try {
    const parts = payload.split(':');
    if (parts.length !== 4 || parts[0] !== 'v1') {
      return null;
    }
    const [, ivB64, tagB64, dataB64] = parts;
    const key = getTokenEncryptionKey();
    const iv = Buffer.from(ivB64, 'base64url');
    const tag = Buffer.from(tagB64, 'base64url');
    const data = Buffer.from(dataB64, 'base64url');
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
  } catch {
    return null;
  }
}

function sanitizeOptionalLabel(
  raw: string | null | undefined,
  maxLength: number
): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.replace(CONTROL_CHARS_PATTERN, '').trim().slice(0, maxLength);
  return cleaned || null;
}

function normalizeOptionalObjectId(
  value: string | Types.ObjectId | null | undefined
): Types.ObjectId | null {
  if (!value) return null;
  if (value instanceof mongoose.Types.ObjectId) return value;
  if (typeof value === 'string' && mongoose.Types.ObjectId.isValid(value)) {
    return new mongoose.Types.ObjectId(value);
  }
  return null;
}

export function assertPushDevicesEnabledForRecipient(
  recipient: NotificationRecipientContext
): void {
  if (!env.enableInAppNotifications || !env.enablePushNotifications) {
    throw new AppError(
      403,
      'PUSH_NOTIFICATIONS_DISABLED',
      'Push notifications are currently disabled.'
    );
  }

  if (recipient.recipientRole === USER_ROLES.SUPER_ADMIN) {
    throw new AppError(
      403,
      'PLATFORM_ADMIN_WEB_ONLY',
      'Platform Admin push device registration is disabled. Use the web portal.'
    );
  }

  if (!recipient.shopId) {
    throw new AppError(
      403,
      'SHOP_SCOPE_REQUIRED',
      'Push notification device registration requires an active shop account.'
    );
  }
}

function toDeviceDTO(
  doc: Pick<
    INotificationDeviceToken,
    | '_id'
    | 'installationId'
    | 'tokenHash'
    | 'platform'
    | 'language'
    | 'deviceLabel'
    | 'appVersion'
    | 'status'
    | 'lastActiveAt'
    | 'createdAt'
  >
): NotificationDeviceDTO {
  return {
    _id: String(doc._id),
    installationId: doc.installationId,
    tokenFingerprint: doc.tokenHash.slice(0, 8),
    platform: doc.platform,
    language: doc.language,
    deviceLabel: doc.deviceLabel ?? null,
    appVersion: doc.appVersion ?? null,
    status: doc.status,
    lastActiveAt: new Date(doc.lastActiveAt).toISOString(),
    createdAt: new Date(doc.createdAt).toISOString(),
  };
}

/**
 * Registers or rotates an Android FCM device token for the authenticated recipient.
 * - Atomically reassigns shared-device token hashes to the newly authenticated subject.
 * - Marks rotated tokens on the same installation as REVOKED (TOKEN_ROTATED).
 * - Enforces a maximum of 5 active devices per recipient (evicting oldest lastActiveAt).
 */
export async function registerOrRotateDeviceToken(
  recipient: NotificationRecipientContext,
  input: RegisterNotificationDeviceInput
): Promise<{
  device: NotificationDeviceDTO;
  rotatedCount: number;
  evictedCount: number;
}> {
  assertPushDevicesEnabledForRecipient(recipient);

  const rawToken = (input.token ?? '').trim();
  if (rawToken.length < 20 || rawToken.length > 4096 || CONTROL_CHARS_PATTERN.test(rawToken)) {
    throw new AppError(400, 'INVALID_DEVICE_TOKEN', 'Invalid push registration token.');
  }

  const installationId = (input.installationId ?? '').trim();
  if (
    installationId.length < 8 ||
    installationId.length > 128 ||
    !/^[a-zA-Z0-9._-]+$/.test(installationId)
  ) {
    throw new AppError(
      400,
      'INVALID_INSTALLATION_ID',
      'Invalid device installation identifier.'
    );
  }

  const platform: NotificationDevicePlatform =
    input.platform ?? NOTIFICATION_DEVICE_PLATFORMS.ANDROID;
  if (platform !== NOTIFICATION_DEVICE_PLATFORMS.ANDROID) {
    throw new AppError(400, 'UNSUPPORTED_PLATFORM', 'Only Android devices are supported.');
  }

  const language: SupportedLocale =
    input.language && SUPPORTED_LOCALES.includes(input.language)
      ? input.language
      : DEFAULT_LOCALE;
  const deviceLabel = sanitizeOptionalLabel(input.deviceLabel, 80);
  const appVersion = sanitizeOptionalLabel(input.appVersion, 40);
  const nativeSessionId = normalizeOptionalObjectId(input.nativeSessionId);
  const tokenHash = hashFcmToken(rawToken);
  const tokenEncrypted = encryptFcmToken(rawToken);
  const now = new Date();
  const expiresAt = new Date(
    now.getTime() + NOTIFICATION_DEVICE_TOKEN_RETENTION_DAYS * DAY_MS
  );
  const revokedExpiresAt = new Date(
    now.getTime() + NOTIFICATION_DEVICE_REVOKED_TTL_DAYS * DAY_MS
  );

  // Atomic shared-device reassignment + upsert by unique tokenHash.
  const upserted = await NotificationDeviceTokenModel.findOneAndUpdate(
    { tokenHash },
    {
      $set: {
        shopId: recipient.shopId!,
        subjectType: recipient.recipientType,
        subjectId: recipient.recipientId,
        role: recipient.recipientRole,
        installationId,
        nativeSessionId,
        tokenEncrypted,
        platform,
        language,
        deviceLabel,
        appVersion,
        status: NOTIFICATION_DEVICE_TOKEN_STATUS.ACTIVE,
        revokedReason: null,
        revokedAt: null,
        lastErrorCode: null,
        lastActiveAt: now,
        expiresAt,
      },
      $setOnInsert: {
        tokenHash,
      },
    },
    {
      new: true,
      upsert: true,
      setDefaultsOnInsert: true,
      runValidators: true,
    }
  ).lean();

  // Revoke any older active token on the same installation belonging to this recipient (rotation).
  const rotationResult = await NotificationDeviceTokenModel.updateMany(
    {
      subjectType: recipient.recipientType,
      subjectId: recipient.recipientId,
      installationId,
      tokenHash: { $ne: tokenHash },
      status: NOTIFICATION_DEVICE_TOKEN_STATUS.ACTIVE,
    },
    {
      $set: {
        status: NOTIFICATION_DEVICE_TOKEN_STATUS.REVOKED,
        revokedReason: NOTIFICATION_DEVICE_REVOCATION_REASONS.TOKEN_ROTATED,
        revokedAt: now,
        expiresAt: revokedExpiresAt,
      },
    }
  );

  // Enforce max 5 active devices per recipient (keep most recently active 5).
  const activeDevices = await NotificationDeviceTokenModel.find({
    subjectType: recipient.recipientType,
    subjectId: recipient.recipientId,
    status: NOTIFICATION_DEVICE_TOKEN_STATUS.ACTIVE,
  })
    .sort({ lastActiveAt: -1, updatedAt: -1 })
    .select({ _id: 1 })
    .lean();

  let evictedCount = 0;
  if (activeDevices.length > NOTIFICATION_MAX_DEVICES_PER_SUBJECT) {
    const idsToEvict = activeDevices
      .slice(NOTIFICATION_MAX_DEVICES_PER_SUBJECT)
      .map((d) => d._id);
    if (idsToEvict.length > 0) {
      const evictRes = await NotificationDeviceTokenModel.updateMany(
        { _id: { $in: idsToEvict } },
        {
          $set: {
            status: NOTIFICATION_DEVICE_TOKEN_STATUS.REVOKED,
            revokedReason:
              NOTIFICATION_DEVICE_REVOCATION_REASONS.DEVICE_LIMIT_EVICTED,
            revokedAt: now,
            expiresAt: revokedExpiresAt,
          },
        }
      );
      evictedCount = evictRes.modifiedCount ?? idsToEvict.length;
    }
  }

  return {
    device: toDeviceDTO(upserted),
    rotatedCount: rotationResult.modifiedCount ?? 0,
    evictedCount,
  };
}

export async function listActiveDevicesForSubject(
  recipient: NotificationRecipientContext
): Promise<NotificationDeviceDTO[]> {
  assertPushDevicesEnabledForRecipient(recipient);

  const now = new Date();
  const docs = await NotificationDeviceTokenModel.find({
    shopId: recipient.shopId!,
    subjectType: recipient.recipientType,
    subjectId: recipient.recipientId,
    status: NOTIFICATION_DEVICE_TOKEN_STATUS.ACTIVE,
    expiresAt: { $gt: now },
  })
    .sort({ lastActiveAt: -1 })
    .limit(NOTIFICATION_MAX_DEVICES_PER_SUBJECT)
    .select({
      installationId: 1,
      tokenHash: 1,
      platform: 1,
      language: 1,
      deviceLabel: 1,
      appVersion: 1,
      status: 1,
      lastActiveAt: 1,
      createdAt: 1,
    })
    .lean();

  return docs.map((doc) => toDeviceDTO(doc));
}

export async function revokeDeviceTokenForSubject(
  recipient: NotificationRecipientContext,
  idOrHashOrInstallationId: string,
  reason: NotificationDeviceRevocationReason = NOTIFICATION_DEVICE_REVOCATION_REASONS.USER_REMOVED
): Promise<{ revoked: boolean }> {
  if (recipient.recipientRole === USER_ROLES.SUPER_ADMIN || !recipient.shopId) {
    throw new AppError(
      403,
      'PLATFORM_ADMIN_WEB_ONLY',
      'Platform Admin push device operations are disabled.'
    );
  }

  const trimmed = (idOrHashOrInstallationId ?? '').trim();
  if (!trimmed) {
    throw new AppError(400, 'INVALID_DEVICE_ID', 'Device identifier is required.');
  }

  const filter: Record<string, unknown> = {
    shopId: recipient.shopId,
    subjectType: recipient.recipientType,
    subjectId: recipient.recipientId,
    status: NOTIFICATION_DEVICE_TOKEN_STATUS.ACTIVE,
  };

  if (mongoose.Types.ObjectId.isValid(trimmed)) {
    filter.$or = [
      { _id: new mongoose.Types.ObjectId(trimmed) },
      { installationId: trimmed },
    ];
  } else if (/^[a-f0-9]{64}$/i.test(trimmed)) {
    filter.tokenHash = trimmed.toLowerCase();
  } else {
    filter.installationId = trimmed;
  }

  const now = new Date();
  const result = await NotificationDeviceTokenModel.updateMany(filter, {
    $set: {
      status: NOTIFICATION_DEVICE_TOKEN_STATUS.REVOKED,
      revokedReason: reason,
      revokedAt: now,
      expiresAt: new Date(
        now.getTime() + NOTIFICATION_DEVICE_REVOKED_TTL_DAYS * DAY_MS
      ),
    },
  });

  return { revoked: (result.modifiedCount ?? 0) > 0 };
}

/**
 * Best-effort revocation by native session ID (e.g., native logout / refresh family revoke).
 */
export async function revokeDeviceTokensByNativeSessionId(
  nativeSessionId: string | Types.ObjectId,
  reason: NotificationDeviceRevocationReason = NOTIFICATION_DEVICE_REVOCATION_REASONS.SESSION_REVOKED
): Promise<number> {
  if (mongoose.connection.readyState !== 1 && !env.enablePushNotifications) {
    return 0;
  }
  const sessionId = normalizeOptionalObjectId(nativeSessionId);
  if (!sessionId) return 0;
  const now = new Date();
  const res = await NotificationDeviceTokenModel.updateMany(
    {
      nativeSessionId: sessionId,
      status: NOTIFICATION_DEVICE_TOKEN_STATUS.ACTIVE,
    },
    {
      $set: {
        status: NOTIFICATION_DEVICE_TOKEN_STATUS.REVOKED,
        revokedReason: reason,
        revokedAt: now,
        expiresAt: new Date(
          now.getTime() + NOTIFICATION_DEVICE_REVOKED_TTL_DAYS * DAY_MS
        ),
      },
    }
  );
  return res.modifiedCount ?? 0;
}

/**
 * Best-effort revocation of all active device tokens for a subject
 * (password change/reset, deactivation, suspension, logout-all).
 */
export async function revokeAllDeviceTokensForSubject(
  subjectType: NotificationSubjectType,
  subjectId: string | Types.ObjectId,
  reason: NotificationDeviceRevocationReason
): Promise<number> {
  if (mongoose.connection.readyState !== 1 && !env.enablePushNotifications) {
    return 0;
  }
  const objId = normalizeOptionalObjectId(subjectId);
  if (!objId) return 0;
  const now = new Date();
  const res = await NotificationDeviceTokenModel.updateMany(
    {
      subjectType,
      subjectId: objId,
      status: NOTIFICATION_DEVICE_TOKEN_STATUS.ACTIVE,
    },
    {
      $set: {
        status: NOTIFICATION_DEVICE_TOKEN_STATUS.REVOKED,
        revokedReason: reason,
        revokedAt: now,
        expiresAt: new Date(
          now.getTime() + NOTIFICATION_DEVICE_REVOKED_TTL_DAYS * DAY_MS
        ),
      },
    }
  );
  return res.modifiedCount ?? 0;
}

/**
 * Convenience helper for user-based accounts (SHOP_OWNER / DELIVERY_EMPLOYEE).
 */
export async function revokeAllDeviceTokensForUser(
  userId: string | Types.ObjectId,
  reason: NotificationDeviceRevocationReason
): Promise<number> {
  return revokeAllDeviceTokensForSubject(
    NOTIFICATION_SUBJECT_TYPES.USER,
    userId,
    reason
  );
}

/**
 * Convenience helper for customer portal accounts.
 */
export async function revokeAllDeviceTokensForCustomer(
  customerId: string | Types.ObjectId,
  reason: NotificationDeviceRevocationReason
): Promise<number> {
  return revokeAllDeviceTokensForSubject(
    NOTIFICATION_SUBJECT_TYPES.CUSTOMER,
    customerId,
    reason
  );
}

/**
 * Best-effort revocation of all active device tokens in a shop
 * (shop suspension/deactivation).
 */
export async function revokeAllDeviceTokensForShop(
  shopId: string | Types.ObjectId,
  reason: NotificationDeviceRevocationReason
): Promise<number> {
  if (mongoose.connection.readyState !== 1 && !env.enablePushNotifications) {
    return 0;
  }
  const objId = normalizeOptionalObjectId(shopId);
  if (!objId) return 0;
  const now = new Date();
  const res = await NotificationDeviceTokenModel.updateMany(
    {
      shopId: objId,
      status: NOTIFICATION_DEVICE_TOKEN_STATUS.ACTIVE,
    },
    {
      $set: {
        status: NOTIFICATION_DEVICE_TOKEN_STATUS.REVOKED,
        revokedReason: reason,
        revokedAt: now,
        expiresAt: new Date(
          now.getTime() + NOTIFICATION_DEVICE_REVOKED_TTL_DAYS * DAY_MS
        ),
      },
    }
  );
  return res.modifiedCount ?? 0;
}

/**
 * Marks a single token hash INVALID after FCM returns UNREGISTERED / INVALID_ARGUMENT / SENDER_MISMATCH.
 */
export async function markDeviceTokenInvalidByHash(
  tokenHash: string,
  errorCode: string,
  reason: NotificationDeviceRevocationReason
): Promise<void> {
  const now = new Date();
  await NotificationDeviceTokenModel.updateOne(
    { tokenHash },
    {
      $set: {
        status: NOTIFICATION_DEVICE_TOKEN_STATUS.INVALID,
        revokedReason: reason,
        revokedAt: now,
        lastErrorCode: errorCode.slice(0, 80),
        expiresAt: new Date(
          now.getTime() + NOTIFICATION_DEVICE_REVOKED_TTL_DAYS * DAY_MS
        ),
      },
    }
  );
}

/**
 * Internal-only helper for push dispatch worker: loads decrypted active tokens.
 * Never call from HTTP controllers or return tokens in API responses.
 */
export async function getDecryptedActiveDevicesForRecipient(params: {
  shopId: Types.ObjectId;
  subjectType: NotificationSubjectType;
  subjectId: Types.ObjectId;
  role: UserRole;
}): Promise<DecryptedActiveDevice[]> {
  if (params.role === USER_ROLES.SUPER_ADMIN) {
    return [];
  }

  const now = new Date();
  const docs = await NotificationDeviceTokenModel.find({
    shopId: params.shopId,
    subjectType: params.subjectType,
    subjectId: params.subjectId,
    role: params.role,
    status: NOTIFICATION_DEVICE_TOKEN_STATUS.ACTIVE,
    expiresAt: { $gt: now },
  })
    .select('+tokenEncrypted')
    .sort({ lastActiveAt: -1 })
    .limit(NOTIFICATION_MAX_DEVICES_PER_SUBJECT)
    .lean();

  const devices: DecryptedActiveDevice[] = [];
  for (const doc of docs) {
    const token =
      typeof doc.tokenEncrypted === 'string'
        ? decryptFcmToken(doc.tokenEncrypted)
        : null;
    if (!token) {
      await markDeviceTokenInvalidByHash(
        doc.tokenHash,
        'TOKEN_DECRYPT_FAILED',
        NOTIFICATION_DEVICE_REVOCATION_REASONS.FCM_INVALID_ARGUMENT
      ).catch(() => {});
      continue;
    }
    devices.push({
      _id: doc._id,
      token,
      tokenHash: doc.tokenHash,
      language: SUPPORTED_LOCALES.includes(doc.language)
        ? doc.language
        : DEFAULT_LOCALE,
      installationId: doc.installationId,
    });
  }
  return devices;
}
