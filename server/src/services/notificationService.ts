import mongoose, { type Types } from 'mongoose';
import { env } from '../config/env.ts';
import {
  ALL_NOTIFICATION_CATEGORIES,
  DEFAULT_LOCALE,
  NOTIFICATION_CATEGORIES,
  NOTIFICATION_DEFAULT_PAGE_LIMIT,
  NOTIFICATION_DEFAULT_RETENTION_DAYS,
  NOTIFICATION_MAX_DEDUPE_KEY_LENGTH,
  NOTIFICATION_MAX_DEEP_LINK_LENGTH,
  NOTIFICATION_MAX_PAGE_LIMIT,
  NOTIFICATION_MAX_PARAMS_BYTES,
  NOTIFICATION_MAX_RETENTION_DAYS,
  NOTIFICATION_PRIORITIES,
  NOTIFICATION_SUBJECT_TYPES,
  SUPPORTED_LOCALES,
  USER_ROLES,
  type NotificationCategory,
  type NotificationPriority,
  type NotificationSubjectType,
  type SupportedLocale,
  type UserRole,
} from '../constants/domain.ts';
import {
  CustomerModel,
  NotificationModel,
  NotificationPreferenceModel,
  UserModel,
  type INotification,
  type INotificationPreference,
  type INotificationQuietHours,
  type NotificationCategoryPreferences,
  type NotificationParams,
} from '../models/index.ts';
import { AppError } from '../utils/errors.ts';
import { triggerPushDispatchForCreatedNotifications } from './notificationPushService.ts';

export interface NotificationRecipientContext {
  recipientType: NotificationSubjectType;
  recipientId: Types.ObjectId;
  recipientRole: UserRole;
  shopId: Types.ObjectId | null;
}

export interface CreateNotificationInput {
  recipientRole: UserRole;
  recipientType?: NotificationSubjectType;
  recipientId: string | Types.ObjectId;
  shopId: string | Types.ObjectId | null;
  eventType: string;
  category: NotificationCategory;
  titleKey: string;
  bodyKey: string;
  params?: Record<string, unknown>;
  priority?: NotificationPriority;
  deepLink?: string | null;
  dedupeKey: string;
  retentionDays?: number;
  respectPreferences?: boolean;
}

export interface CreateNotificationResult {
  created: boolean;
  duplicate: boolean;
  skippedByPreference: boolean;
  notification: NotificationDTO | null;
}

export interface NotificationDTO {
  _id: string;
  eventType: string;
  category: NotificationCategory;
  titleKey: string;
  bodyKey: string;
  params: NotificationParams;
  priority: NotificationPriority;
  deepLink: string | null;
  readAt: string | null;
  createdAt: string;
  expiresAt: string;
}

export interface NotificationPreferenceDTO {
  inAppEnabled: boolean;
  pushEnabled: boolean;
  categories: Record<NotificationCategory, boolean>;
  language: SupportedLocale;
  quietHours: INotificationQuietHours;
  updatedAt: string | null;
}

export interface ListNotificationsQuery {
  unreadOnly?: boolean;
  category?: NotificationCategory;
  limit?: number;
  cursor?: string;
}

export interface ListNotificationsResult {
  items: NotificationDTO[];
  unreadCount: number;
  nextCursor: string | null;
  hasMore: boolean;
}

export interface UpdateNotificationPreferencesInput {
  inAppEnabled?: boolean;
  pushEnabled?: boolean;
  categories?: NotificationCategoryPreferences;
  language?: SupportedLocale;
  quietHours?: Partial<INotificationQuietHours>;
}

const ROLE_ALLOWED_DEEP_LINK_PREFIXES: Record<UserRole, readonly string[]> = {
  [USER_ROLES.SUPER_ADMIN]: ['/admin'],
  [USER_ROLES.SHOP_OWNER]: ['/shop'],
  [USER_ROLES.DELIVERY_EMPLOYEE]: ['/employee'],
  [USER_ROLES.CUSTOMER]: ['/customer'],
};

const FORBIDDEN_PARAM_EXACT_KEYS = new Set([
  'otp',
  'otphash',
  'otpcode',
  'code',
  'pin',
  'mpin',
  'cvv',
  'password',
  'passwd',
  'pwd',
  'passwordhash',
  'token',
  'accesstoken',
  'refreshtoken',
  'idtoken',
  'resettoken',
  'verificationtoken',
  'secret',
  'clientsecret',
  'jwt',
  'cookie',
  'session',
  'sessionid',
  'authorization',
  'auth',
  'apikey',
  'privatekey',
  'upi',
  'upipin',
  'upivpa',
  'vpa',
  'upiid',
  'bankaccount',
  'accountnumber',
  'accountno',
  'ifsc',
  'cardnumber',
  'lat',
  'latitude',
  'lng',
  'lon',
  'longitude',
  'coord',
  'coords',
  'coordinates',
  'geo',
  'geolocation',
  'gps',
  'exactlocation',
  'locationcoords',
  'address',
  'fulladdress',
  'street',
  'pincode',
  'mobile',
  'phone',
  'phonenumber',
  'mobilenumber',
  'email',
  'emailaddress',
]);

const FORBIDDEN_PARAM_SUBSTRINGS = [
  'password',
  'secret',
  'token',
  'otp',
  'privatekey',
  'apikey',
  'latitude',
  'longitude',
  'coordinates',
  'upipin',
  'cardnumber',
  'bankaccount',
];

const SAFE_PARAM_KEY_PATTERN = /^[a-zA-Z][a-zA-Z0-9_]{0,39}$/;
const TEMPLATE_KEY_PATTERN = /^[a-zA-Z0-9_.:-]{3,120}$/;
const EVENT_TYPE_PATTERN = /^[A-Z0-9_]{3,80}$/;
const HH_MM_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const CONTROL_CHARS_PATTERN = /[\u0000-\u001F\u007F]/;

export const DEFAULT_QUIET_HOURS: INotificationQuietHours = {
  enabled: false,
  startHhMm: '22:00',
  endHhMm: '06:00',
};

export function buildDefaultCategoryPreferences(): Record<
  NotificationCategory,
  boolean
> {
  return ALL_NOTIFICATION_CATEGORIES.reduce(
    (acc, category) => {
      acc[category] = true;
      return acc;
    },
    {} as Record<NotificationCategory, boolean>
  );
}

export function assertInAppNotificationsEnabled(): void {
  if (!env.enableInAppNotifications) {
    throw new AppError(
      403,
      'NOTIFICATIONS_DISABLED',
      'In-app notifications are currently disabled.'
    );
  }
}

export function toObjectId(
  value: string | Types.ObjectId,
  label: string
): Types.ObjectId {
  if (value instanceof mongoose.Types.ObjectId) {
    return value;
  }
  if (typeof value === 'string' && mongoose.Types.ObjectId.isValid(value)) {
    return new mongoose.Types.ObjectId(value);
  }
  throw new AppError(400, 'INVALID_ID', `Invalid ${label}.`);
}

export function buildRecipientContextFromAuth(auth: {
  user: {
    _id: Types.ObjectId | string;
    role: UserRole;
    shopId?: Types.ObjectId | string | null;
  };
}): NotificationRecipientContext {
  const recipientRole = auth.user.role;
  const recipientType: NotificationSubjectType =
    recipientRole === USER_ROLES.CUSTOMER
      ? NOTIFICATION_SUBJECT_TYPES.CUSTOMER
      : NOTIFICATION_SUBJECT_TYPES.USER;
  const recipientId = toObjectId(auth.user._id, 'recipient ID');

  if (recipientRole === USER_ROLES.SUPER_ADMIN) {
    return {
      recipientType,
      recipientId,
      recipientRole,
      shopId: null,
    };
  }

  if (!auth.user.shopId) {
    throw new AppError(
      403,
      'TENANT_SCOPE_REQUIRED',
      'Shop scope is required for notifications.'
    );
  }

  return {
    recipientType,
    recipientId,
    recipientRole,
    shopId: toObjectId(auth.user.shopId, 'shop ID'),
  };
}

export function isValidSafeDeepLinkForRole(
  rawLink: string | null | undefined,
  role: UserRole
): boolean {
  if (rawLink === null || rawLink === undefined) return true;
  if (typeof rawLink !== 'string') return false;
  const trimmed = rawLink.trim();
  if (!trimmed) return true;
  if (trimmed.length > NOTIFICATION_MAX_DEEP_LINK_LENGTH) return false;
  if (CONTROL_CHARS_PATTERN.test(trimmed)) return false;
  if (/\s/.test(trimmed)) return false;
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return false;
  if (trimmed.includes('\\') || trimmed.includes('#')) return false;

  const lower = trimmed.toLowerCase();
  if (
    lower.includes('http:') ||
    lower.includes('https:') ||
    lower.includes('javascript:') ||
    lower.includes('data:') ||
    lower.includes('vbscript:') ||
    lower.includes('file:') ||
    lower.includes('upi:') ||
    lower.includes('mailto:') ||
    lower.includes('tel:')
  ) {
    return false;
  }

  let decoded = trimmed;
  try {
    decoded = decodeURIComponent(trimmed);
  } catch {
    return false;
  }

  if (
    decoded.includes('..') ||
    decoded.includes('\\') ||
    CONTROL_CHARS_PATTERN.test(decoded) ||
    !decoded.startsWith('/') ||
    decoded.startsWith('//')
  ) {
    return false;
  }

  const pathname = decoded.split('?')[0];
  if (pathname.includes(':')) return false;

  const allowedPrefixes = ROLE_ALLOWED_DEEP_LINK_PREFIXES[role] ?? [];
  return allowedPrefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export function normalizeNotificationDeepLink(
  rawLink: string | null | undefined,
  role: UserRole
): string | null {
  if (rawLink === null || rawLink === undefined) return null;
  if (typeof rawLink !== 'string') {
    throw new AppError(
      400,
      'INVALID_NOTIFICATION_DEEP_LINK',
      'Notification navigation target must be a string path.'
    );
  }
  const trimmed = rawLink.trim();
  if (!trimmed) return null;

  if (!isValidSafeDeepLinkForRole(trimmed, role)) {
    throw new AppError(
      400,
      'INVALID_NOTIFICATION_DEEP_LINK',
      'Notification navigation target is not allowed for this recipient role.'
    );
  }

  return trimmed;
}

export function isForbiddenNotificationParamKey(key: string): boolean {
  const normalized = key.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (FORBIDDEN_PARAM_EXACT_KEYS.has(normalized)) return true;
  return FORBIDDEN_PARAM_SUBSTRINGS.some((fragment) =>
    normalized.includes(fragment)
  );
}

export function sanitizeNotificationParams(
  rawParams: Record<string, unknown> | undefined
): NotificationParams {
  if (rawParams === undefined) {
    return {};
  }
  if (
    typeof rawParams !== 'object' ||
    rawParams === null ||
    Array.isArray(rawParams)
  ) {
    throw new AppError(
      400,
      'INVALID_NOTIFICATION_PARAMS',
      'Notification parameters must be a plain key-value object.'
    );
  }

  const entries = Object.entries(rawParams);
  if (entries.length > 16) {
    throw new AppError(
      400,
      'INVALID_NOTIFICATION_PARAMS',
      'Notification parameters exceed maximum allowed field count.'
    );
  }

  const sanitized: NotificationParams = {};
  for (const [key, value] of entries) {
    if (!SAFE_PARAM_KEY_PATTERN.test(key)) {
      throw new AppError(
        400,
        'INVALID_NOTIFICATION_PARAMS',
        `Notification parameter key "${key}" is invalid.`
      );
    }
    if (isForbiddenNotificationParamKey(key)) {
      throw new AppError(
        400,
        'FORBIDDEN_NOTIFICATION_PARAM',
        `Sensitive parameter key "${key}" is not allowed in notifications.`
      );
    }
    if (typeof value === 'string') {
      if (CONTROL_CHARS_PATTERN.test(value)) {
        throw new AppError(
          400,
          'INVALID_NOTIFICATION_PARAMS',
          `Notification parameter "${key}" contains disallowed control characters.`
        );
      }
      if (value.length > 120) {
        throw new AppError(
          400,
          'INVALID_NOTIFICATION_PARAMS',
          `Notification parameter "${key}" exceeds 120 characters.`
        );
      }
      sanitized[key] = value.trim();
    } else if (typeof value === 'number') {
      if (!Number.isFinite(value)) {
        throw new AppError(
          400,
          'INVALID_NOTIFICATION_PARAMS',
          `Notification parameter "${key}" must be a finite number.`
        );
      }
      sanitized[key] = value;
    } else if (typeof value === 'boolean') {
      sanitized[key] = value;
    } else {
      throw new AppError(
        400,
        'INVALID_NOTIFICATION_PARAMS',
        `Notification parameter "${key}" must be a string, number, or boolean.`
      );
    }
  }

  const byteLength = Buffer.byteLength(JSON.stringify(sanitized), 'utf8');
  if (byteLength > NOTIFICATION_MAX_PARAMS_BYTES) {
    throw new AppError(
      400,
      'NOTIFICATION_PARAMS_TOO_LARGE',
      `Notification parameters exceed ${NOTIFICATION_MAX_PARAMS_BYTES} bytes.`
    );
  }

  return sanitized;
}

function toNotificationDTO(
  doc: Pick<
    INotification,
    | '_id'
    | 'eventType'
    | 'category'
    | 'titleKey'
    | 'bodyKey'
    | 'params'
    | 'priority'
    | 'deepLink'
    | 'readAt'
    | 'createdAt'
    | 'expiresAt'
  >
): NotificationDTO {
  return {
    _id: String(doc._id),
    eventType: doc.eventType,
    category: doc.category,
    titleKey: doc.titleKey,
    bodyKey: doc.bodyKey,
    params: (doc.params ?? {}) as NotificationParams,
    priority: doc.priority,
    deepLink: doc.deepLink ?? null,
    readAt: doc.readAt ? new Date(doc.readAt).toISOString() : null,
    createdAt: new Date(doc.createdAt).toISOString(),
    expiresAt: new Date(doc.expiresAt).toISOString(),
  };
}

function toPreferenceDTO(
  doc: Pick<
    INotificationPreference,
    'inAppEnabled' | 'pushEnabled' | 'categories' | 'language' | 'quietHours' | 'updatedAt'
  > | null
): NotificationPreferenceDTO {
  const defaultCategories = buildDefaultCategoryPreferences();
  if (!doc) {
    return {
      inAppEnabled: true,
      pushEnabled: true,
      categories: defaultCategories,
      language: DEFAULT_LOCALE,
      quietHours: { ...DEFAULT_QUIET_HOURS },
      updatedAt: null,
    };
  }

  const mergedCategories: Record<NotificationCategory, boolean> = {
    ...defaultCategories,
  };
  for (const category of ALL_NOTIFICATION_CATEGORIES) {
    const storedVal = doc.categories?.[category];
    if (typeof storedVal === 'boolean') {
      mergedCategories[category] = storedVal;
    }
  }

  return {
    inAppEnabled: doc.inAppEnabled !== false,
    pushEnabled: doc.pushEnabled !== false,
    categories: mergedCategories,
    language: SUPPORTED_LOCALES.includes(doc.language)
      ? doc.language
      : DEFAULT_LOCALE,
    quietHours: {
      enabled: doc.quietHours?.enabled === true,
      startHhMm:
        doc.quietHours?.startHhMm && HH_MM_PATTERN.test(doc.quietHours.startHhMm)
          ? doc.quietHours.startHhMm
          : DEFAULT_QUIET_HOURS.startHhMm,
      endHhMm:
        doc.quietHours?.endHhMm && HH_MM_PATTERN.test(doc.quietHours.endHhMm)
          ? doc.quietHours.endHhMm
          : DEFAULT_QUIET_HOURS.endHhMm,
    },
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : null,
  };
}

function encodeCursor(createdAt: Date, id: Types.ObjectId | string): string {
  return Buffer.from(
    JSON.stringify({ t: createdAt.toISOString(), id: String(id) }),
    'utf8'
  ).toString('base64url');
}

function decodeCursor(
  rawCursor: string
): { createdAt: Date; id: Types.ObjectId } {
  try {
    const decoded = JSON.parse(
      Buffer.from(rawCursor, 'base64url').toString('utf8')
    ) as { t?: unknown; id?: unknown };
    if (typeof decoded.t !== 'string' || typeof decoded.id !== 'string') {
      throw new Error('Malformed cursor payload');
    }
    const createdAt = new Date(decoded.t);
    if (
      Number.isNaN(createdAt.getTime()) ||
      !mongoose.Types.ObjectId.isValid(decoded.id)
    ) {
      throw new Error('Invalid cursor values');
    }
    return {
      createdAt,
      id: new mongoose.Types.ObjectId(decoded.id),
    };
  } catch {
    throw new AppError(
      400,
      'INVALID_CURSOR',
      'Invalid notification pagination cursor.'
    );
  }
}

async function verifyRecipientIdentity(
  recipientType: NotificationSubjectType,
  recipientId: Types.ObjectId,
  recipientRole: UserRole,
  shopId: Types.ObjectId | null
): Promise<void> {
  if (recipientRole === USER_ROLES.CUSTOMER) {
    if (recipientType !== NOTIFICATION_SUBJECT_TYPES.CUSTOMER || !shopId) {
      throw new AppError(
        400,
        'INVALID_NOTIFICATION_RECIPIENT',
        'Customer notifications require recipientType CUSTOMER and a valid shopId.'
      );
    }
    const customerExists = await CustomerModel.exists({
      _id: recipientId,
      shopId,
    });
    if (!customerExists) {
      throw new AppError(
        404,
        'NOTIFICATION_RECIPIENT_NOT_FOUND',
        'Target customer recipient was not found in the specified shop.'
      );
    }
    return;
  }

  if (recipientType !== NOTIFICATION_SUBJECT_TYPES.USER) {
    throw new AppError(
      400,
      'INVALID_NOTIFICATION_RECIPIENT',
      'Staff notifications require recipientType USER.'
    );
  }

  if (recipientRole === USER_ROLES.SUPER_ADMIN) {
    if (shopId !== null) {
      throw new AppError(
        400,
        'INVALID_NOTIFICATION_RECIPIENT',
        'SUPER_ADMIN notifications must have shopId set to null.'
      );
    }
    const adminExists = await UserModel.exists({
      _id: recipientId,
      role: USER_ROLES.SUPER_ADMIN,
    });
    if (!adminExists) {
      throw new AppError(
        404,
        'NOTIFICATION_RECIPIENT_NOT_FOUND',
        'Target Super Admin recipient was not found.'
      );
    }
    return;
  }

  if (!shopId) {
    throw new AppError(
      400,
      'INVALID_NOTIFICATION_RECIPIENT',
      'Shop staff notifications require a valid shopId.'
    );
  }

  const userExists = await UserModel.exists({
    _id: recipientId,
    role: recipientRole,
    shopId,
  });
  if (!userExists) {
    throw new AppError(
      404,
      'NOTIFICATION_RECIPIENT_NOT_FOUND',
      'Target staff recipient was not found in the specified shop.'
    );
  }
}

/**
 * Internal-only notification creation primitive.
 * There is intentionally NO public HTTP route that invokes this function.
 */
export async function createNotification(
  input: CreateNotificationInput
): Promise<CreateNotificationResult> {
  assertInAppNotificationsEnabled();

  const recipientType: NotificationSubjectType =
    input.recipientType ??
    (input.recipientRole === USER_ROLES.CUSTOMER
      ? NOTIFICATION_SUBJECT_TYPES.CUSTOMER
      : NOTIFICATION_SUBJECT_TYPES.USER);

  const recipientId = toObjectId(input.recipientId, 'recipient ID');
  const shopId =
    input.recipientRole === USER_ROLES.SUPER_ADMIN
      ? null
      : input.shopId
        ? toObjectId(input.shopId, 'shop ID')
        : null;

  await verifyRecipientIdentity(
    recipientType,
    recipientId,
    input.recipientRole,
    shopId
  );

  const eventType = String(input.eventType ?? '').trim().toUpperCase();
  if (!EVENT_TYPE_PATTERN.test(eventType)) {
    throw new AppError(
      400,
      'INVALID_NOTIFICATION_EVENT_TYPE',
      'Notification eventType must be 3–80 uppercase alphanumeric/underscore characters.'
    );
  }

  if (!ALL_NOTIFICATION_CATEGORIES.includes(input.category)) {
    throw new AppError(
      400,
      'INVALID_NOTIFICATION_CATEGORY',
      'Unsupported notification category.'
    );
  }

  const titleKey = String(input.titleKey ?? '').trim();
  const bodyKey = String(input.bodyKey ?? '').trim();
  if (!TEMPLATE_KEY_PATTERN.test(titleKey) || !TEMPLATE_KEY_PATTERN.test(bodyKey)) {
    throw new AppError(
      400,
      'INVALID_NOTIFICATION_TEMPLATE_KEY',
      'Notification template keys must be safe dot-delimited identifiers.'
    );
  }

  const dedupeKey = String(input.dedupeKey ?? '').trim();
  if (
    !dedupeKey ||
    dedupeKey.length > NOTIFICATION_MAX_DEDUPE_KEY_LENGTH ||
    CONTROL_CHARS_PATTERN.test(dedupeKey)
  ) {
    throw new AppError(
      400,
      'INVALID_NOTIFICATION_DEDUPE_KEY',
      'Notification dedupeKey is required and must be bounded.'
    );
  }

  const params = sanitizeNotificationParams(input.params);
  const deepLink = normalizeNotificationDeepLink(
    input.deepLink,
    input.recipientRole
  );
  const priority: NotificationPriority =
    input.priority ?? NOTIFICATION_PRIORITIES.NORMAL;

  const shouldRespectPrefs =
    input.respectPreferences !== false &&
    input.category !== NOTIFICATION_CATEGORIES.SECURITY;

  if (shouldRespectPrefs) {
    const prefDoc = await NotificationPreferenceModel.findOne({
      subjectType: recipientType,
      subjectId: recipientId,
    })
      .select({ inAppEnabled: 1, categories: 1 })
      .lean();
    if (prefDoc) {
      const categoryEnabled = prefDoc.categories?.[input.category];
      if (prefDoc.inAppEnabled === false || categoryEnabled === false) {
        return {
          created: false,
          duplicate: false,
          skippedByPreference: true,
          notification: null,
        };
      }
    }
  }

  const requestedRetentionDays =
    typeof input.retentionDays === 'number' &&
    Number.isFinite(input.retentionDays)
      ? Math.round(input.retentionDays)
      : NOTIFICATION_DEFAULT_RETENTION_DAYS;
  const retentionDays = Math.min(
    NOTIFICATION_MAX_RETENTION_DAYS,
    Math.max(1, requestedRetentionDays)
  );
  const createdAt = new Date();
  const expiresAt = new Date(
    createdAt.getTime() + retentionDays * 24 * 60 * 60 * 1000
  );

  try {
    const created = await NotificationModel.create({
      shopId,
      recipientType,
      recipientId,
      recipientRole: input.recipientRole,
      eventType,
      category: input.category,
      titleKey,
      bodyKey,
      params,
      priority,
      deepLink,
      dedupeKey,
      readAt: null,
      createdAt,
      expiresAt,
    });

    triggerPushDispatchForCreatedNotifications([created]);

    return {
      created: true,
      duplicate: false,
      skippedByPreference: false,
      notification: toNotificationDTO(created),
    };
  } catch (error) {
    const mongoError = error as { code?: number };
    if (mongoError?.code === 11000) {
      const existing = await NotificationModel.findOne({
        recipientType,
        recipientId,
        dedupeKey,
      })
        .select({
          eventType: 1,
          category: 1,
          titleKey: 1,
          bodyKey: 1,
          params: 1,
          priority: 1,
          deepLink: 1,
          readAt: 1,
          createdAt: 1,
          expiresAt: 1,
        })
        .lean();
      return {
        created: false,
        duplicate: true,
        skippedByPreference: false,
        notification: existing ? toNotificationDTO(existing) : null,
      };
    }
    throw error;
  }
}

export async function getUnreadCountForRecipient(
  recipient: NotificationRecipientContext
): Promise<number> {
  assertInAppNotificationsEnabled();

  return NotificationModel.countDocuments({
    shopId: recipient.shopId,
    recipientType: recipient.recipientType,
    recipientId: recipient.recipientId,
    readAt: null,
    expiresAt: { $gt: new Date() },
  });
}

export async function listNotificationsForRecipient(
  recipient: NotificationRecipientContext,
  query: ListNotificationsQuery = {}
): Promise<ListNotificationsResult> {
  assertInAppNotificationsEnabled();

  const limit = Math.min(
    NOTIFICATION_MAX_PAGE_LIMIT,
    Math.max(1, query.limit ?? NOTIFICATION_DEFAULT_PAGE_LIMIT)
  );
  const now = new Date();

  const filter: Record<string, unknown> = {
    shopId: recipient.shopId,
    recipientType: recipient.recipientType,
    recipientId: recipient.recipientId,
    expiresAt: { $gt: now },
  };

  if (query.unreadOnly) {
    filter.readAt = null;
  }

  if (query.category) {
    filter.category = query.category;
  }

  if (query.cursor) {
    const parsed = decodeCursor(query.cursor);
    filter.$or = [
      { createdAt: { $lt: parsed.createdAt } },
      { createdAt: parsed.createdAt, _id: { $lt: parsed.id } },
    ];
  }

  const [docs, unreadCount] = await Promise.all([
    NotificationModel.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .limit(limit + 1)
      .select({
        eventType: 1,
        category: 1,
        titleKey: 1,
        bodyKey: 1,
        params: 1,
        priority: 1,
        deepLink: 1,
        readAt: 1,
        createdAt: 1,
        expiresAt: 1,
      })
      .lean(),
    getUnreadCountForRecipient(recipient),
  ]);

  const hasMore = docs.length > limit;
  const pageDocs = hasMore ? docs.slice(0, limit) : docs;
  const lastDoc = pageDocs[pageDocs.length - 1];
  const nextCursor =
    hasMore && lastDoc ? encodeCursor(new Date(lastDoc.createdAt), lastDoc._id) : null;

  return {
    items: pageDocs.map(toNotificationDTO),
    unreadCount,
    nextCursor,
    hasMore,
  };
}

export async function markNotificationReadForRecipient(
  recipient: NotificationRecipientContext,
  notificationId: string
): Promise<{ notification: NotificationDTO; unreadCount: number }> {
  assertInAppNotificationsEnabled();

  const id = toObjectId(notificationId, 'notification ID');
  const now = new Date();

  const existing = await NotificationModel.findOne({
    _id: id,
    shopId: recipient.shopId,
    recipientType: recipient.recipientType,
    recipientId: recipient.recipientId,
    expiresAt: { $gt: now },
  })
    .select({
      eventType: 1,
      category: 1,
      titleKey: 1,
      bodyKey: 1,
      params: 1,
      priority: 1,
      deepLink: 1,
      readAt: 1,
      createdAt: 1,
      expiresAt: 1,
    });

  if (!existing) {
    throw new AppError(
      404,
      'NOTIFICATION_NOT_FOUND',
      'Notification not found.'
    );
  }

  if (!existing.readAt) {
    existing.readAt = now;
    await existing.save();
  }

  const unreadCount = await getUnreadCountForRecipient(recipient);
  return {
    notification: toNotificationDTO(existing),
    unreadCount,
  };
}

export async function markAllNotificationsReadForRecipient(
  recipient: NotificationRecipientContext,
  category?: NotificationCategory
): Promise<{ modifiedCount: number; unreadCount: number }> {
  assertInAppNotificationsEnabled();

  const now = new Date();
  const filter: Record<string, unknown> = {
    shopId: recipient.shopId,
    recipientType: recipient.recipientType,
    recipientId: recipient.recipientId,
    readAt: null,
    expiresAt: { $gt: now },
  };

  if (category) {
    filter.category = category;
  }

  const result = await NotificationModel.updateMany(filter, {
    $set: { readAt: now },
  });

  const unreadCount = await getUnreadCountForRecipient(recipient);
  return {
    modifiedCount: result.modifiedCount ?? 0,
    unreadCount,
  };
}

export async function getNotificationPreferencesForRecipient(
  recipient: NotificationRecipientContext
): Promise<NotificationPreferenceDTO> {
  assertInAppNotificationsEnabled();

  const doc = await NotificationPreferenceModel.findOne({
    subjectType: recipient.recipientType,
    subjectId: recipient.recipientId,
  })
    .select({
      inAppEnabled: 1,
      pushEnabled: 1,
      categories: 1,
      language: 1,
      quietHours: 1,
      updatedAt: 1,
    })
    .lean();

  return toPreferenceDTO(doc);
}

export async function updateNotificationPreferencesForRecipient(
  recipient: NotificationRecipientContext,
  input: UpdateNotificationPreferencesInput
): Promise<NotificationPreferenceDTO> {
  assertInAppNotificationsEnabled();

  const setPatch: Record<string, unknown> = {
    shopId: recipient.shopId,
  };

  if (typeof input.inAppEnabled === 'boolean') {
    setPatch.inAppEnabled = input.inAppEnabled;
  }

  if (typeof input.pushEnabled === 'boolean') {
    setPatch.pushEnabled = input.pushEnabled;
  }

  if (input.language !== undefined) {
    if (!SUPPORTED_LOCALES.includes(input.language)) {
      throw new AppError(400, 'INVALID_LOCALE', 'Unsupported language locale.');
    }
    setPatch.language = input.language;
  }

  if (input.categories) {
    for (const [key, value] of Object.entries(input.categories)) {
      if (
        ALL_NOTIFICATION_CATEGORIES.includes(key as NotificationCategory) &&
        typeof value === 'boolean'
      ) {
        setPatch[`categories.${key}`] = value;
      }
    }
  }

  if (input.quietHours) {
    if (typeof input.quietHours.enabled === 'boolean') {
      setPatch['quietHours.enabled'] = input.quietHours.enabled;
    }
    if (input.quietHours.startHhMm !== undefined) {
      if (!HH_MM_PATTERN.test(input.quietHours.startHhMm)) {
        throw new AppError(
          400,
          'INVALID_QUIET_HOURS',
          'Quiet hours start time must use HH:mm (24-hour IST) format.'
        );
      }
      setPatch['quietHours.startHhMm'] = input.quietHours.startHhMm;
    }
    if (input.quietHours.endHhMm !== undefined) {
      if (!HH_MM_PATTERN.test(input.quietHours.endHhMm)) {
        throw new AppError(
          400,
          'INVALID_QUIET_HOURS',
          'Quiet hours end time must use HH:mm (24-hour IST) format.'
        );
      }
      setPatch['quietHours.endHhMm'] = input.quietHours.endHhMm;
    }
  }

  const updated = await NotificationPreferenceModel.findOneAndUpdate(
    {
      subjectType: recipient.recipientType,
      subjectId: recipient.recipientId,
    },
    {
      $set: setPatch,
      $setOnInsert: {
        subjectType: recipient.recipientType,
        subjectId: recipient.recipientId,
      },
    },
    {
      new: true,
      upsert: true,
      setDefaultsOnInsert: true,
      runValidators: true,
    }
  ).lean();

  return toPreferenceDTO(updated);
}

export interface CreateBatchNotificationItem {
  recipientRole: UserRole;
  recipientType?: NotificationSubjectType;
  recipientId: string | Types.ObjectId;
  shopId: string | Types.ObjectId | null;
  eventType: string;
  category: NotificationCategory;
  titleKey: string;
  bodyKey: string;
  params?: Record<string, unknown>;
  priority?: NotificationPriority;
  deepLink?: string | null;
  dedupeKey: string;
  retentionDays?: number;
  respectPreferences?: boolean;
}

export interface CreateNotificationsBatchResult {
  attempted: number;
  inserted: number;
  duplicates: number;
  skippedByPreference: number;
  rejected: number;
}

/**
 * Internal-only bulk notification creator.
 * Loads preferences in a single query and inserts via ordered:false insertMany
 * so duplicates (E11000) are skipped without failing the batch.
 */
export async function createNotificationsBatch(
  inputs: readonly CreateBatchNotificationItem[]
): Promise<CreateNotificationsBatchResult> {
  assertInAppNotificationsEnabled();

  if (inputs.length === 0) {
    return {
      attempted: 0,
      inserted: 0,
      duplicates: 0,
      skippedByPreference: 0,
      rejected: 0,
    };
  }

  const normalized: Array<{
    shopId: Types.ObjectId | null;
    recipientType: NotificationSubjectType;
    recipientId: Types.ObjectId;
    recipientRole: UserRole;
    eventType: string;
    category: NotificationCategory;
    titleKey: string;
    bodyKey: string;
    params: NotificationParams;
    priority: NotificationPriority;
    deepLink: string | null;
    dedupeKey: string;
    createdAt: Date;
    expiresAt: Date;
    respectPreferences: boolean;
  }> = [];

  let rejected = 0;
  const now = new Date();

  for (const input of inputs) {
    try {
      const recipientType: NotificationSubjectType =
        input.recipientType ??
        (input.recipientRole === USER_ROLES.CUSTOMER
          ? NOTIFICATION_SUBJECT_TYPES.CUSTOMER
          : NOTIFICATION_SUBJECT_TYPES.USER);
      const recipientId = toObjectId(input.recipientId, 'recipient ID');
      const shopId =
        input.recipientRole === USER_ROLES.SUPER_ADMIN
          ? null
          : input.shopId
            ? toObjectId(input.shopId, 'shop ID')
            : null;
      if (input.recipientRole !== USER_ROLES.SUPER_ADMIN && !shopId) {
        rejected += 1;
        continue;
      }

      const eventType = String(input.eventType ?? '').trim().toUpperCase();
      if (!EVENT_TYPE_PATTERN.test(eventType)) {
        rejected += 1;
        continue;
      }
      if (!ALL_NOTIFICATION_CATEGORIES.includes(input.category)) {
        rejected += 1;
        continue;
      }
      const titleKey = String(input.titleKey ?? '').trim();
      const bodyKey = String(input.bodyKey ?? '').trim();
      if (
        !TEMPLATE_KEY_PATTERN.test(titleKey) ||
        !TEMPLATE_KEY_PATTERN.test(bodyKey)
      ) {
        rejected += 1;
        continue;
      }
      const dedupeKey = String(input.dedupeKey ?? '').trim();
      if (
        !dedupeKey ||
        dedupeKey.length > NOTIFICATION_MAX_DEDUPE_KEY_LENGTH ||
        CONTROL_CHARS_PATTERN.test(dedupeKey)
      ) {
        rejected += 1;
        continue;
      }

      const params = sanitizeNotificationParams(input.params);
      const deepLink = normalizeNotificationDeepLink(
        input.deepLink,
        input.recipientRole
      );
      const requestedRetention =
        typeof input.retentionDays === 'number' &&
        Number.isFinite(input.retentionDays)
          ? Math.round(input.retentionDays)
          : NOTIFICATION_DEFAULT_RETENTION_DAYS;
      const retentionDays = Math.min(
        NOTIFICATION_MAX_RETENTION_DAYS,
        Math.max(1, requestedRetention)
      );

      normalized.push({
        shopId,
        recipientType,
        recipientId,
        recipientRole: input.recipientRole,
        eventType,
        category: input.category,
        titleKey,
        bodyKey,
        params,
        priority: input.priority ?? NOTIFICATION_PRIORITIES.NORMAL,
        deepLink,
        dedupeKey,
        createdAt: now,
        expiresAt: new Date(now.getTime() + retentionDays * 24 * 60 * 60 * 1000),
        respectPreferences:
          input.respectPreferences !== false &&
          input.category !== NOTIFICATION_CATEGORIES.SECURITY,
      });
    } catch {
      rejected += 1;
    }
  }

  if (normalized.length === 0) {
    return {
      attempted: inputs.length,
      inserted: 0,
      duplicates: 0,
      skippedByPreference: 0,
      rejected,
    };
  }

  // Single batched preference fetch (no N+1 queries)
  const prefLookupKeys = new Map<
    string,
    { subjectType: NotificationSubjectType; subjectId: Types.ObjectId }
  >();
  for (const item of normalized) {
    if (!item.respectPreferences) continue;
    const key = `${item.recipientType}:${String(item.recipientId)}`;
    if (!prefLookupKeys.has(key)) {
      prefLookupKeys.set(key, {
        subjectType: item.recipientType,
        subjectId: item.recipientId,
      });
    }
  }

  const prefsMap = new Map<
    string,
    {
      inAppEnabled?: boolean;
      categories?: Partial<Record<NotificationCategory, boolean>>;
    }
  >();

  if (prefLookupKeys.size > 0) {
    const userIds: Types.ObjectId[] = [];
    const customerIds: Types.ObjectId[] = [];
    for (const ref of prefLookupKeys.values()) {
      if (ref.subjectType === NOTIFICATION_SUBJECT_TYPES.CUSTOMER) {
        customerIds.push(ref.subjectId);
      } else {
        userIds.push(ref.subjectId);
      }
    }
    const orClauses: Record<string, unknown>[] = [];
    if (userIds.length > 0) {
      orClauses.push({
        subjectType: NOTIFICATION_SUBJECT_TYPES.USER,
        subjectId: { $in: userIds },
      });
    }
    if (customerIds.length > 0) {
      orClauses.push({
        subjectType: NOTIFICATION_SUBJECT_TYPES.CUSTOMER,
        subjectId: { $in: customerIds },
      });
    }
    const prefDocs = await NotificationPreferenceModel.find(
      orClauses.length === 1 ? orClauses[0] : { $or: orClauses }
    )
      .select({ subjectType: 1, subjectId: 1, inAppEnabled: 1, categories: 1 })
      .lean();
    for (const doc of prefDocs) {
      prefsMap.set(`${doc.subjectType}:${String(doc.subjectId)}`, {
        inAppEnabled: doc.inAppEnabled,
        categories: doc.categories,
      });
    }
  }

  const docsToInsert: Array<{
    shopId: Types.ObjectId | null;
    recipientType: NotificationSubjectType;
    recipientId: Types.ObjectId;
    recipientRole: UserRole;
    eventType: string;
    category: NotificationCategory;
    titleKey: string;
    bodyKey: string;
    params: NotificationParams;
    priority: NotificationPriority;
    deepLink: string | null;
    dedupeKey: string;
    readAt: null;
    createdAt: Date;
    expiresAt: Date;
  }> = [];

  let skippedByPreference = 0;
  for (const item of normalized) {
    if (item.respectPreferences) {
      const pref = prefsMap.get(
        `${item.recipientType}:${String(item.recipientId)}`
      );
      if (pref) {
        if (
          pref.inAppEnabled === false ||
          pref.categories?.[item.category] === false
        ) {
          skippedByPreference += 1;
          continue;
        }
      }
    }
    docsToInsert.push({
      shopId: item.shopId,
      recipientType: item.recipientType,
      recipientId: item.recipientId,
      recipientRole: item.recipientRole,
      eventType: item.eventType,
      category: item.category,
      titleKey: item.titleKey,
      bodyKey: item.bodyKey,
      params: item.params,
      priority: item.priority,
      deepLink: item.deepLink,
      dedupeKey: item.dedupeKey,
      readAt: null,
      createdAt: item.createdAt,
      expiresAt: item.expiresAt,
    });
  }

  if (docsToInsert.length === 0) {
    return {
      attempted: inputs.length,
      inserted: 0,
      duplicates: 0,
      skippedByPreference,
      rejected,
    };
  }

  let inserted = 0;
  let duplicates = 0;
  let insertedDocsForPush: Array<Pick<INotification, '_id' | 'shopId' | 'recipientRole' | 'eventType' | 'category'>> = [];
  try {
    const result = await NotificationModel.insertMany(docsToInsert, {
      ordered: false,
    });
    inserted = Array.isArray(result) ? result.length : docsToInsert.length;
    if (Array.isArray(result)) {
      insertedDocsForPush = result as Array<
        Pick<INotification, '_id' | 'shopId' | 'recipientRole' | 'eventType' | 'category'>
      >;
    }
  } catch (error) {
    const bulkErr = error as {
      code?: number;
      insertedDocs?: unknown[];
      writeErrors?: Array<{ code?: number }>;
      result?: { nInserted?: number };
    };
    const writeErrors = Array.isArray(bulkErr?.writeErrors)
      ? bulkErr.writeErrors
      : [];
    const nonDuplicateErrors = writeErrors.filter((e) => e?.code !== 11000);
    if (bulkErr?.code === 11000 && writeErrors.length === 0) {
      duplicates = docsToInsert.length;
    } else if (nonDuplicateErrors.length === 0 && writeErrors.length > 0) {
      duplicates = writeErrors.length;
      inserted =
        bulkErr?.insertedDocs?.length ??
        bulkErr?.result?.nInserted ??
        Math.max(0, docsToInsert.length - duplicates);
      if (Array.isArray(bulkErr?.insertedDocs)) {
        insertedDocsForPush = bulkErr.insertedDocs as Array<
          Pick<INotification, '_id' | 'shopId' | 'recipientRole' | 'eventType' | 'category'>
        >;
      }
    } else {
      throw error;
    }
  }

  if (insertedDocsForPush.length > 0) {
    triggerPushDispatchForCreatedNotifications(insertedDocsForPush);
  }

  return {
    attempted: inputs.length,
    inserted,
    duplicates,
    skippedByPreference,
    rejected,
  };
}

