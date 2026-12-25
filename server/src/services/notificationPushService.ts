import mongoose, { type Types } from 'mongoose';
import enNotifications from '../../../src/i18n/locales/en-IN/notifications.ts';
import hiNotifications from '../../../src/i18n/locales/hi-IN/notifications.ts';
import teNotifications from '../../../src/i18n/locales/te-IN/notifications.ts';
import {
  ANDROID_NOTIFICATION_CHANNELS,
  CUSTOMER_PORTAL_ACCESS_STATUS,
  CUSTOMER_STATUS,
  DEFAULT_LOCALE,
  NOTIFICATION_CATEGORIES,
  NOTIFICATION_OUTBOX_CHANNELS,
  NOTIFICATION_PRIORITIES,
  NOTIFICATION_PUSH_BODY_MAX_LENGTH,
  NOTIFICATION_PUSH_TITLE_MAX_LENGTH,
  NOTIFICATION_SUBJECT_TYPES,
  SHOP_STATUS,
  SUPPORTED_LOCALES,
  USER_ROLES,
  USER_STATUS,
  type AndroidNotificationChannelId,
  type NotificationCategory,
  type NotificationPriority,
  type NotificationSubjectType,
  type SupportedLocale,
  type UserRole,
} from '../constants/domain.ts';
import {
  CustomerModel,
  NOTIFICATION_OUTBOX_COMPLETED_TTL_DAYS,
  NOTIFICATION_OUTBOX_DEFAULT_MAX_ATTEMPTS,
  NOTIFICATION_OUTBOX_FAILED_TTL_DAYS,
  NOTIFICATION_OUTBOX_STATUS,
  NotificationEventOutboxModel,
  NotificationModel,
  NotificationPreferenceModel,
  ShopModel,
  UserModel,
  type INotification,
  type INotificationQuietHours,
} from '../models/index.ts';
import { isPushDeliveryActive, sendFcmToDevice } from './fcmClientService.ts';
import {
  getDecryptedActiveDevicesForRecipient,
  markDeviceTokenInvalidByHash,
} from './notificationDeviceService.ts';

const DAY_MS = 24 * 60 * 60 * 1000;
const PUSH_OUTBOX_LEASE_MS = 60_000;
const PUSH_BASE_RETRY_DELAY_MS = 30_000;
const PUSH_MAX_RETRY_DELAY_MS = 30 * 60_000;
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const CONTROL_CHARS_PATTERN = /[\u0000-\u001F\u007F]/g;

const LOCALE_TABLES: Record<SupportedLocale, typeof enNotifications> = {
  'en-IN': enNotifications,
  'hi-IN': hiNotifications,
  'te-IN': teNotifications,
};

const SENSITIVE_PUSH_PARAM_SUBSTRINGS = [
  'otp',
  'password',
  'secret',
  'token',
  'credential',
  'jwt',
  'bearer',
  'cookie',
  'pin',
  'cvv',
  'upi',
  'bank',
  'ifsc',
  'address',
  'street',
  'landmark',
  'flat',
  'latitude',
  'longitude',
  'coord',
  'mobile',
  'phone',
  'email',
  'balance',
  'breakdown',
];

const ROLE_ALLOWED_DEEP_LINK_PREFIXES: Record<UserRole, readonly string[]> = {
  [USER_ROLES.SUPER_ADMIN]: ['/admin'],
  [USER_ROLES.SHOP_OWNER]: ['/shop'],
  [USER_ROLES.DELIVERY_EMPLOYEE]: ['/employee'],
  [USER_ROLES.CUSTOMER]: ['/customer'],
};

export interface PushOutboxDispatchResult {
  disabled: boolean;
  claimed: boolean;
  completed: boolean;
  failed: boolean;
  retryScheduled: boolean;
  deferredForQuietHours: boolean;
  sentCount: number;
  skippedDuplicatesCount: number;
  invalidTokensCleaned: number;
  skippedReason?: string;
  errorCode?: string;
}

export function resolveAndroidNotificationChannel(
  category: NotificationCategory,
  priority?: NotificationPriority
): AndroidNotificationChannelId {
  if (
    category === NOTIFICATION_CATEGORIES.SECURITY ||
    priority === NOTIFICATION_PRIORITIES.CRITICAL
  ) {
    return ANDROID_NOTIFICATION_CHANNELS.SECURITY_ALERTS;
  }
  switch (category) {
    case NOTIFICATION_CATEGORIES.DELIVERY:
    case NOTIFICATION_CATEGORIES.SCHEDULE:
      return ANDROID_NOTIFICATION_CHANNELS.MILK_DELIVERY;
    case NOTIFICATION_CATEGORIES.BILLING:
    case NOTIFICATION_CATEGORIES.PAYMENT:
    case NOTIFICATION_CATEGORIES.SUBSCRIPTION:
      return ANDROID_NOTIFICATION_CHANNELS.BILLING_PAYMENTS;
    case NOTIFICATION_CATEGORIES.REQUEST:
    case NOTIFICATION_CATEGORIES.ACCOUNT:
    case NOTIFICATION_CATEGORIES.SYSTEM:
    default:
      return ANDROID_NOTIFICATION_CHANNELS.REQUESTS_UPDATES;
  }
}

function getNestedLocaleString(
  table: Record<string, unknown>,
  dottedKey: string
): string | null {
  const parts = dottedKey.split('.');
  let current: unknown = table;
  for (const part of parts) {
    if (!current || typeof current !== 'object' || !(part in current)) {
      return null;
    }
    current = (current as Record<string, unknown>)[part];
  }
  return typeof current === 'string' ? current : null;
}

function sanitizePushParamValue(key: string, value: unknown): string {
  const normalizedKey = key.toLowerCase();
  for (const forbidden of SENSITIVE_PUSH_PARAM_SUBSTRINGS) {
    if (normalizedKey.includes(forbidden)) {
      return '';
    }
  }
  if (value === null || value === undefined) return '';
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  if (typeof value === 'string') {
    return value.replace(CONTROL_CHARS_PATTERN, ' ').trim().slice(0, 60);
  }
  return '';
}

function interpolateTemplate(
  template: string,
  params: Record<string, unknown> | undefined
): string {
  const safeParams = params ?? {};
  const rendered = template.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_match, key: string) => {
    return sanitizePushParamValue(key, safeParams[key]);
  });
  return rendered.replace(CONTROL_CHARS_PATTERN, ' ').replace(/\s{2,}/g, ' ').trim();
}

function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return `${text.slice(0, Math.max(1, maxLength - 1)).trimEnd()}…`;
}

export function renderLocalizedPushContent(
  locale: SupportedLocale,
  titleKey: string,
  bodyKey: string,
  params?: Record<string, unknown>
): { title: string; body: string } {
  const safeLocale = SUPPORTED_LOCALES.includes(locale) ? locale : DEFAULT_LOCALE;
  const primary = LOCALE_TABLES[safeLocale] as unknown as Record<string, unknown>;
  const fallback = LOCALE_TABLES[DEFAULT_LOCALE] as unknown as Record<string, unknown>;

  const rawTitle =
    getNestedLocaleString(primary, titleKey) ??
    getNestedLocaleString(fallback, titleKey) ??
    enNotifications.fallbackTitle;
  const rawBody =
    getNestedLocaleString(primary, bodyKey) ??
    getNestedLocaleString(fallback, bodyKey) ??
    enNotifications.fallbackBody;

  return {
    title: truncateText(
      interpolateTemplate(rawTitle, params),
      NOTIFICATION_PUSH_TITLE_MAX_LENGTH
    ),
    body: truncateText(
      interpolateTemplate(rawBody, params),
      NOTIFICATION_PUSH_BODY_MAX_LENGTH
    ),
  };
}

export function sanitizePushDeepLink(
  rawDeepLink: string | null | undefined,
  role: UserRole
): string {
  const prefixes = ROLE_ALLOWED_DEEP_LINK_PREFIXES[role] ?? [];
  const defaultRoute = prefixes[0] ?? '/';
  if (typeof rawDeepLink !== 'string') return defaultRoute;
  const trimmed = rawDeepLink.trim();
  if (
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.includes('\\') ||
    trimmed.includes('..') ||
    trimmed.includes('://') ||
    CONTROL_CHARS_PATTERN.test(trimmed)
  ) {
    return defaultRoute;
  }
  const pathOnly = trimmed.split('?')[0].split('#')[0];
  const matchesRole = prefixes.some(
    (prefix) => pathOnly === prefix || pathOnly.startsWith(`${prefix}/`)
  );
  if (!matchesRole) {
    return defaultRoute;
  }
  return trimmed.slice(0, 180);
}

function parseHhMmToMinutes(hhMm: string): number | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(hhMm);
  if (!match) return null;
  return Number.parseInt(match[1], 10) * 60 + Number.parseInt(match[2], 10);
}

export function getIstMinutesOfDay(date: Date): number {
  const istDate = new Date(date.getTime() + IST_OFFSET_MS);
  return istDate.getUTCHours() * 60 + istDate.getUTCMinutes();
}

export function isWithinIstQuietHours(
  quietHours: Partial<INotificationQuietHours> | null | undefined,
  now: Date
): boolean {
  if (!quietHours || quietHours.enabled !== true) {
    return false;
  }
  const start = parseHhMmToMinutes(quietHours.startHhMm ?? '');
  const end = parseHhMmToMinutes(quietHours.endHhMm ?? '');
  if (start === null || end === null || start === end) {
    return false;
  }
  const current = getIstMinutesOfDay(now);
  if (start < end) {
    return current >= start && current < end;
  }
  // Overnight quiet window, e.g., 22:00 -> 06:00 IST.
  return current >= start || current < end;
}

export function computeNextIstQuietHoursEnd(
  quietHours: Partial<INotificationQuietHours> | null | undefined,
  now: Date
): Date {
  const end = parseHhMmToMinutes(quietHours?.endHhMm ?? '06:00') ?? 360;
  const current = getIstMinutesOfDay(now);
  const deltaMinutes = end > current ? end - current : 24 * 60 - current + end;
  return new Date(now.getTime() + Math.max(1, deltaMinutes) * 60_000);
}

function buildPushEventId(notificationId: string | Types.ObjectId): string {
  return `push:${String(notificationId)}`;
}

function getPushRetryDelayMs(attempts: number): number {
  const exp = Math.max(0, attempts - 1);
  return Math.min(PUSH_MAX_RETRY_DELAY_MS, PUSH_BASE_RETRY_DELAY_MS * 2 ** exp);
}

async function revalidateRecipientAndShopEligibility(params: {
  shopId: Types.ObjectId | null;
  recipientType: NotificationSubjectType;
  recipientId: Types.ObjectId;
  recipientRole: UserRole;
}): Promise<{ eligible: boolean; reason?: string }> {
  if (params.recipientRole === USER_ROLES.SUPER_ADMIN) {
    return { eligible: false, reason: 'PLATFORM_ADMIN_WEB_ONLY' };
  }
  if (!params.shopId) {
    return { eligible: false, reason: 'MISSING_SHOP_SCOPE' };
  }

  const shop = await ShopModel.findById(params.shopId)
    .select({ status: 1 })
    .lean();
  if (!shop || shop.status !== SHOP_STATUS.ACTIVE) {
    return { eligible: false, reason: 'SHOP_NOT_ACTIVE' };
  }

  if (params.recipientType === NOTIFICATION_SUBJECT_TYPES.CUSTOMER) {
    const customer = await CustomerModel.findOne({
      _id: params.recipientId,
      shopId: params.shopId,
    })
      .select({ status: 1, portalAccessStatus: 1 })
      .lean();
    if (
      !customer ||
      customer.status !== CUSTOMER_STATUS.ACTIVE ||
      customer.portalAccessStatus !== CUSTOMER_PORTAL_ACCESS_STATUS.ACTIVE
    ) {
      return { eligible: false, reason: 'CUSTOMER_NOT_ELIGIBLE' };
    }
    return { eligible: true };
  }

  const user = await UserModel.findOne({
    _id: params.recipientId,
    shopId: params.shopId,
    role: params.recipientRole,
  })
    .select({ status: 1 })
    .lean();
  if (!user || user.status !== USER_STATUS.ACTIVE) {
    return { eligible: false, reason: 'USER_NOT_ACTIVE' };
  }
  return { eligible: true };
}

/**
 * Enqueues durable FCM_PUSH jobs into NotificationEventOutbox for newly inserted
 * in-app notification documents. Strictly a no-op when push is disabled or FCM is
 * unconfigured — zero push jobs accumulate.
 */
export async function enqueuePushJobsForNotifications(
  notifications: ReadonlyArray<Pick<INotification, '_id' | 'shopId' | 'recipientRole' | 'eventType' | 'category'>>
): Promise<{ enqueued: number; eventIds: string[] }> {
  if (!isPushDeliveryActive() || notifications.length === 0) {
    return { enqueued: 0, eventIds: [] };
  }

  const now = new Date();
  const expiresAt = new Date(
    now.getTime() + NOTIFICATION_OUTBOX_FAILED_TTL_DAYS * DAY_MS
  );
  const docs: Array<Record<string, unknown>> = [];
  const eventIds: string[] = [];

  for (const notif of notifications) {
    if (notif.recipientRole === USER_ROLES.SUPER_ADMIN || !notif.shopId) {
      continue;
    }
    const eventId = buildPushEventId(notif._id);
    eventIds.push(eventId);
    docs.push({
      eventId,
      eventType: notif.eventType,
      channel: NOTIFICATION_OUTBOX_CHANNELS.FCM_PUSH,
      shopId: notif.shopId,
      payload: {
        notificationId: String(notif._id),
      },
      sentTokenHashes: [],
      status: NOTIFICATION_OUTBOX_STATUS.PENDING,
      attempts: 0,
      maxAttempts: NOTIFICATION_OUTBOX_DEFAULT_MAX_ATTEMPTS,
      nextAttemptAt: now,
      leaseExpiresAt: null,
      lastErrorCode: null,
      processedAt: null,
      createdAt: now,
      expiresAt,
    });
  }

  if (docs.length === 0) {
    return { enqueued: 0, eventIds: [] };
  }

  try {
    await NotificationEventOutboxModel.insertMany(docs, { ordered: false });
  } catch (error) {
    const bulkErr = error as {
      code?: number;
      writeErrors?: Array<{ code?: number }>;
    };
    const writeErrors = Array.isArray(bulkErr?.writeErrors)
      ? bulkErr.writeErrors
      : [];
    const nonDuplicateErrors = writeErrors.filter((e) => e?.code !== 11000);
    if (nonDuplicateErrors.length > 0 && bulkErr?.code !== 11000) {
      throw error;
    }
  }

  return { enqueued: docs.length, eventIds };
}

/**
 * Triggers best-effort background push enqueue & immediate dispatch for newly
 * inserted in-app notifications. Never throws into business or in-app flows.
 */
export function triggerPushDispatchForCreatedNotifications(
  notifications: ReadonlyArray<Pick<INotification, '_id' | 'shopId' | 'recipientRole' | 'eventType' | 'category'>>
): void {
  if (!isPushDeliveryActive() || notifications.length === 0) {
    return;
  }
  void enqueuePushJobsForNotifications(notifications)
    .then(async ({ eventIds }) => {
      for (const eventId of eventIds) {
        await dispatchPushOutboxEventNow(eventId).catch(() => {});
      }
    })
    .catch(() => {
      // Never break in-app notification creation or committed business workflows.
    });
}

async function markPushOutboxCompleted(
  id: Types.ObjectId,
  lastErrorCode: string | null = null
): Promise<void> {
  const completedAt = new Date();
  await NotificationEventOutboxModel.updateOne(
    { _id: id },
    {
      $set: {
        status: NOTIFICATION_OUTBOX_STATUS.COMPLETED,
        processedAt: completedAt,
        leaseExpiresAt: null,
        lastErrorCode,
        expiresAt: new Date(
          completedAt.getTime() + NOTIFICATION_OUTBOX_COMPLETED_TTL_DAYS * DAY_MS
        ),
      },
    }
  );
}

/**
 * Atomically claims and dispatches a single FCM_PUSH outbox job.
 * - Revalidates recipient, shop, and customer portal eligibility.
 * - Respects pushEnabled, category preferences, and IST quiet hours (SECURITY always on).
 * - Deduplicates per device token hash across retries.
 * - Cleans up invalid FCM tokens on UNREGISTERED / INVALID_ARGUMENT / SENDER_MISMATCH.
 * - Uses bounded exponential backoff for retryable failures.
 */
export async function dispatchPushOutboxEventNow(
  eventId: string
): Promise<PushOutboxDispatchResult> {
  if (!isPushDeliveryActive()) {
    return {
      disabled: true,
      claimed: false,
      completed: false,
      failed: false,
      retryScheduled: false,
      deferredForQuietHours: false,
      sentCount: 0,
      skippedDuplicatesCount: 0,
      invalidTokensCleaned: 0,
    };
  }

  const now = new Date();
  const leaseExpiresAt = new Date(now.getTime() + PUSH_OUTBOX_LEASE_MS);

  const claimed = await NotificationEventOutboxModel.findOneAndUpdate(
    {
      eventId,
      channel: NOTIFICATION_OUTBOX_CHANNELS.FCM_PUSH,
      $or: [
        {
          status: NOTIFICATION_OUTBOX_STATUS.PENDING,
          nextAttemptAt: { $lte: now },
        },
        {
          status: NOTIFICATION_OUTBOX_STATUS.PROCESSING,
          leaseExpiresAt: { $lte: now },
        },
      ],
    },
    {
      $set: {
        status: NOTIFICATION_OUTBOX_STATUS.PROCESSING,
        leaseExpiresAt,
      },
      $inc: { attempts: 1 },
    },
    { new: true }
  ).lean();

  if (!claimed) {
    return {
      disabled: false,
      claimed: false,
      completed: false,
      failed: false,
      retryScheduled: false,
      deferredForQuietHours: false,
      sentCount: 0,
      skippedDuplicatesCount: 0,
      invalidTokensCleaned: 0,
    };
  }

  try {
    const rawNotificationId = (claimed.payload as { notificationId?: unknown } | null)
      ?.notificationId;
    if (
      typeof rawNotificationId !== 'string' ||
      !mongoose.Types.ObjectId.isValid(rawNotificationId)
    ) {
      await markPushOutboxCompleted(claimed._id, 'INVALID_NOTIFICATION_ID');
      return {
        disabled: false,
        claimed: true,
        completed: true,
        failed: false,
        retryScheduled: false,
        deferredForQuietHours: false,
        sentCount: 0,
        skippedDuplicatesCount: 0,
        invalidTokensCleaned: 0,
        skippedReason: 'INVALID_NOTIFICATION_ID',
      };
    }

    const notification = await NotificationModel.findOne({
      _id: new mongoose.Types.ObjectId(rawNotificationId),
      expiresAt: { $gt: now },
    }).lean();

    if (!notification) {
      await markPushOutboxCompleted(claimed._id, 'NOTIFICATION_EXPIRED');
      return {
        disabled: false,
        claimed: true,
        completed: true,
        failed: false,
        retryScheduled: false,
        deferredForQuietHours: false,
        sentCount: 0,
        skippedDuplicatesCount: 0,
        invalidTokensCleaned: 0,
        skippedReason: 'NOTIFICATION_EXPIRED',
      };
    }

    const eligibility = await revalidateRecipientAndShopEligibility({
      shopId: notification.shopId,
      recipientType: notification.recipientType,
      recipientId: notification.recipientId,
      recipientRole: notification.recipientRole,
    });
    if (!eligibility.eligible) {
      await markPushOutboxCompleted(claimed._id, eligibility.reason ?? 'INELIGIBLE');
      return {
        disabled: false,
        claimed: true,
        completed: true,
        failed: false,
        retryScheduled: false,
        deferredForQuietHours: false,
        sentCount: 0,
        skippedDuplicatesCount: 0,
        invalidTokensCleaned: 0,
        skippedReason: eligibility.reason,
      };
    }

    const isSecurityOrCritical =
      notification.category === NOTIFICATION_CATEGORIES.SECURITY ||
      notification.priority === NOTIFICATION_PRIORITIES.CRITICAL;

    const preference = await NotificationPreferenceModel.findOne({
      subjectType: notification.recipientType,
      subjectId: notification.recipientId,
    })
      .select({
        pushEnabled: 1,
        categories: 1,
        language: 1,
        quietHours: 1,
      })
      .lean();

    if (!isSecurityOrCritical && preference) {
      if (
        preference.pushEnabled === false ||
        preference.categories?.[notification.category] === false
      ) {
        await markPushOutboxCompleted(claimed._id, 'PREFERENCE_DISABLED');
        return {
          disabled: false,
          claimed: true,
          completed: true,
          failed: false,
          retryScheduled: false,
          deferredForQuietHours: false,
          sentCount: 0,
          skippedDuplicatesCount: 0,
          invalidTokensCleaned: 0,
          skippedReason: 'PREFERENCE_DISABLED',
        };
      }

      if (isWithinIstQuietHours(preference.quietHours, now)) {
        const resumeAt = computeNextIstQuietHoursEnd(preference.quietHours, now);
        // Defer cleanly without counting against failure retry budget.
        await NotificationEventOutboxModel.updateOne(
          { _id: claimed._id },
          {
            $set: {
              status: NOTIFICATION_OUTBOX_STATUS.PENDING,
              leaseExpiresAt: null,
              lastErrorCode: 'QUIET_HOURS_DEFERRED',
              nextAttemptAt: resumeAt,
            },
            $inc: { attempts: -1 },
          }
        );
        return {
          disabled: false,
          claimed: true,
          completed: false,
          failed: false,
          retryScheduled: false,
          deferredForQuietHours: true,
          sentCount: 0,
          skippedDuplicatesCount: 0,
          invalidTokensCleaned: 0,
          skippedReason: 'QUIET_HOURS_DEFERRED',
        };
      }
    }

    const devices = await getDecryptedActiveDevicesForRecipient({
      shopId: notification.shopId!,
      subjectType: notification.recipientType,
      subjectId: notification.recipientId,
      role: notification.recipientRole,
    });

    if (devices.length === 0) {
      await markPushOutboxCompleted(claimed._id, 'NO_ACTIVE_DEVICES');
      return {
        disabled: false,
        claimed: true,
        completed: true,
        failed: false,
        retryScheduled: false,
        deferredForQuietHours: false,
        sentCount: 0,
        skippedDuplicatesCount: 0,
        invalidTokensCleaned: 0,
        skippedReason: 'NO_ACTIVE_DEVICES',
      };
    }

    const alreadySent = new Set<string>(claimed.sentTokenHashes ?? []);
    const channelId = resolveAndroidNotificationChannel(
      notification.category,
      notification.priority
    );
    const deepLink = sanitizePushDeepLink(
      notification.deepLink,
      notification.recipientRole
    );
    const fcmPriority: 'high' | 'normal' =
      isSecurityOrCritical || notification.priority === NOTIFICATION_PRIORITIES.HIGH
        ? 'high'
        : 'normal';
    const prefLocale: SupportedLocale =
      preference?.language && SUPPORTED_LOCALES.includes(preference.language)
        ? preference.language
        : DEFAULT_LOCALE;

    const newlySentHashes: string[] = [];
    let sentCount = 0;
    let skippedDuplicatesCount = 0;
    let invalidTokensCleaned = 0;
    let retryableErrorCode: string | null = null;
    let permanentErrorCode: string | null = null;

    for (const device of devices) {
      if (alreadySent.has(device.tokenHash)) {
        skippedDuplicatesCount += 1;
        continue;
      }

      const targetLocale = device.language || prefLocale;
      const { title, body } = renderLocalizedPushContent(
        targetLocale,
        notification.titleKey,
        notification.bodyKey,
        notification.params as Record<string, unknown> | undefined
      );

      const outcome = await sendFcmToDevice({
        token: device.token,
        title,
        body,
        channelId,
        collapseTag: notification.dedupeKey,
        priority: fcmPriority,
        data: {
          notificationId: String(notification._id),
          eventType: notification.eventType,
          category: notification.category,
          priority: notification.priority,
          channelId,
          deepLink,
          role: notification.recipientRole,
        },
      });

      if (outcome.status === 'SENT') {
        sentCount += 1;
        newlySentHashes.push(device.tokenHash);
      } else if (outcome.status === 'INVALID_TOKEN') {
        invalidTokensCleaned += 1;
        await markDeviceTokenInvalidByHash(
          device.tokenHash,
          outcome.errorCode,
          outcome.revocationReason
        ).catch(() => {});
      } else if (outcome.status === 'RETRYABLE_FAILURE') {
        retryableErrorCode = outcome.errorCode;
      } else if (
        outcome.status === 'PERMANENT_FAILURE' ||
        outcome.status === 'UNCONFIGURED'
      ) {
        permanentErrorCode = outcome.errorCode;
      }
    }

    if (newlySentHashes.length > 0) {
      await NotificationEventOutboxModel.updateOne(
        { _id: claimed._id },
        {
          $addToSet: {
            sentTokenHashes: { $each: newlySentHashes },
          },
        }
      );
    }

    if (retryableErrorCode) {
      const attempts = claimed.attempts ?? 1;
      const maxAttempts =
        claimed.maxAttempts ?? NOTIFICATION_OUTBOX_DEFAULT_MAX_ATTEMPTS;
      const failAt = new Date();
      if (attempts >= maxAttempts) {
        await NotificationEventOutboxModel.updateOne(
          { _id: claimed._id },
          {
            $set: {
              status: NOTIFICATION_OUTBOX_STATUS.FAILED,
              leaseExpiresAt: null,
              lastErrorCode: retryableErrorCode,
              expiresAt: new Date(
                failAt.getTime() + NOTIFICATION_OUTBOX_FAILED_TTL_DAYS * DAY_MS
              ),
            },
          }
        );
        return {
          disabled: false,
          claimed: true,
          completed: false,
          failed: true,
          retryScheduled: false,
          deferredForQuietHours: false,
          sentCount,
          skippedDuplicatesCount,
          invalidTokensCleaned,
          errorCode: retryableErrorCode,
        };
      }

      await NotificationEventOutboxModel.updateOne(
        { _id: claimed._id },
        {
          $set: {
            status: NOTIFICATION_OUTBOX_STATUS.PENDING,
            leaseExpiresAt: null,
            lastErrorCode: retryableErrorCode,
            nextAttemptAt: new Date(
              failAt.getTime() + getPushRetryDelayMs(attempts)
            ),
          },
        }
      );
      return {
        disabled: false,
        claimed: true,
        completed: false,
        failed: false,
        retryScheduled: true,
        deferredForQuietHours: false,
        sentCount,
        skippedDuplicatesCount,
        invalidTokensCleaned,
        errorCode: retryableErrorCode,
      };
    }

    if (sentCount === 0 && invalidTokensCleaned === 0 && permanentErrorCode) {
      await NotificationEventOutboxModel.updateOne(
        { _id: claimed._id },
        {
          $set: {
            status: NOTIFICATION_OUTBOX_STATUS.FAILED,
            leaseExpiresAt: null,
            lastErrorCode: permanentErrorCode,
            expiresAt: new Date(
              Date.now() + NOTIFICATION_OUTBOX_FAILED_TTL_DAYS * DAY_MS
            ),
          },
        }
      );
      return {
        disabled: false,
        claimed: true,
        completed: false,
        failed: true,
        retryScheduled: false,
        deferredForQuietHours: false,
        sentCount,
        skippedDuplicatesCount,
        invalidTokensCleaned,
        errorCode: permanentErrorCode,
      };
    }

    await markPushOutboxCompleted(claimed._id, permanentErrorCode);
    return {
      disabled: false,
      claimed: true,
      completed: true,
      failed: false,
      retryScheduled: false,
      deferredForQuietHours: false,
      sentCount,
      skippedDuplicatesCount,
      invalidTokensCleaned,
      ...(permanentErrorCode ? { errorCode: permanentErrorCode } : {}),
    };
  } catch (error) {
    const rawCode =
      (error as { code?: unknown } | null)?.code ?? 'PUSH_DISPATCH_ERROR';
    const errorCode = String(rawCode).slice(0, 80);
    const attempts = claimed.attempts ?? 1;
    const maxAttempts =
      claimed.maxAttempts ?? NOTIFICATION_OUTBOX_DEFAULT_MAX_ATTEMPTS;
    const failureAt = new Date();

    if (attempts >= maxAttempts) {
      await NotificationEventOutboxModel.updateOne(
        { _id: claimed._id },
        {
          $set: {
            status: NOTIFICATION_OUTBOX_STATUS.FAILED,
            leaseExpiresAt: null,
            lastErrorCode: errorCode,
            expiresAt: new Date(
              failureAt.getTime() + NOTIFICATION_OUTBOX_FAILED_TTL_DAYS * DAY_MS
            ),
          },
        }
      );
      return {
        disabled: false,
        claimed: true,
        completed: false,
        failed: true,
        retryScheduled: false,
        deferredForQuietHours: false,
        sentCount: 0,
        skippedDuplicatesCount: 0,
        invalidTokensCleaned: 0,
        errorCode,
      };
    }

    await NotificationEventOutboxModel.updateOne(
      { _id: claimed._id },
      {
        $set: {
          status: NOTIFICATION_OUTBOX_STATUS.PENDING,
          leaseExpiresAt: null,
          lastErrorCode: errorCode,
          nextAttemptAt: new Date(
            failureAt.getTime() + getPushRetryDelayMs(attempts)
          ),
        },
      }
    );
    return {
      disabled: false,
      claimed: true,
      completed: false,
      failed: false,
      retryScheduled: true,
      deferredForQuietHours: false,
      sentCount: 0,
      skippedDuplicatesCount: 0,
      invalidTokensCleaned: 0,
      errorCode,
    };
  }
}

/**
 * Recovers due PENDING and stale-lease PROCESSING FCM_PUSH outbox jobs in bounded batches.
 */
export async function recoverPendingPushNotificationEvents(options?: {
  limit?: number;
}): Promise<{
  disabled: boolean;
  scanned: number;
  completed: number;
  retried: number;
  deferred: number;
  failed: number;
  sentCount: number;
  invalidTokensCleaned: number;
}> {
  if (!isPushDeliveryActive()) {
    return {
      disabled: true,
      scanned: 0,
      completed: 0,
      retried: 0,
      deferred: 0,
      failed: 0,
      sentCount: 0,
      invalidTokensCleaned: 0,
    };
  }

  const limit = Math.min(100, Math.max(1, options?.limit ?? 25));
  const now = new Date();

  const dueEvents = await NotificationEventOutboxModel.find({
    channel: NOTIFICATION_OUTBOX_CHANNELS.FCM_PUSH,
    $or: [
      {
        status: NOTIFICATION_OUTBOX_STATUS.PENDING,
        nextAttemptAt: { $lte: now },
      },
      {
        status: NOTIFICATION_OUTBOX_STATUS.PROCESSING,
        leaseExpiresAt: { $lte: now },
      },
    ],
  })
    .sort({ nextAttemptAt: 1, createdAt: 1 })
    .limit(limit)
    .select({ eventId: 1 })
    .lean();

  let completed = 0;
  let retried = 0;
  let deferred = 0;
  let failed = 0;
  let sentCount = 0;
  let invalidTokensCleaned = 0;

  for (const row of dueEvents) {
    const res = await dispatchPushOutboxEventNow(row.eventId);
    if (res.completed) completed += 1;
    else if (res.retryScheduled) retried += 1;
    else if (res.deferredForQuietHours) deferred += 1;
    else if (res.failed) failed += 1;
    sentCount += res.sentCount;
    invalidTokensCleaned += res.invalidTokensCleaned;
  }

  return {
    disabled: false,
    scanned: dueEvents.length,
    completed,
    retried,
    deferred,
    failed,
    sentCount,
    invalidTokensCleaned,
  };
}
