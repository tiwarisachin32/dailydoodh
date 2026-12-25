import mongoose, { type ClientSession, type Types } from 'mongoose';
import { env } from '../config/env.ts';
import {
  CUSTOMER_MILK_REQUEST_TYPES,
  CUSTOMER_PORTAL_ACCESS_STATUS,
  CUSTOMER_STATUS,
  CUSTOMER_SUBSCRIPTION_STATUS,
  DEFAULT_GRACE_PERIOD_DAYS,
  EMPLOYEE_PROFILE_STATUS,
  NOTIFICATION_CATEGORIES,
  NOTIFICATION_PRIORITIES,
  NOTIFICATION_SUBJECT_TYPES,
  OPERATIONAL_EXCEPTION_STATUS,
  SHOP_STATUS,
  SUBSCRIPTION_PRICING_MODES,
  TEMPORARY_ASSIGNMENT_STATUS,
  USER_ROLES,
  USER_STATUS,
} from '../constants/domain.ts';
import {
  CustomerModel,
  CustomerSubscriptionModel,
  CustomerSubscriptionRevisionModel,
  EmployeeProfileModel,
  NotificationEventOutboxModel,
  NOTIFICATION_OUTBOX_COMPLETED_TTL_DAYS,
  NOTIFICATION_OUTBOX_DEFAULT_MAX_ATTEMPTS,
  NOTIFICATION_OUTBOX_FAILED_TTL_DAYS,
  NOTIFICATION_OUTBOX_STATUS,
  PlatformSettingsModel,
  ShopModel,
  ShopSubscriptionModel,
  TemporaryDeliveryAssignmentModel,
  UserModel,
  type INotificationEventOutbox,
  type IShop,
} from '../models/index.ts';
import { deriveEffectiveSubscriptionState } from './subscriptionService.ts';
import { resolveShopModuleEntitlements } from './moduleEntitlementService.ts';
import {
  createNotificationsBatch,
  type CreateBatchNotificationItem,
} from './notificationService.ts';

export const BUSINESS_NOTIFICATION_EVENTS = {
  DELIVERY_STOP_COMPLETED: 'DELIVERY_STOP_COMPLETED',
  DELIVERY_STOP_NOT_DELIVERED: 'DELIVERY_STOP_NOT_DELIVERED',
  DELIVERY_STOP_CANCELLED: 'DELIVERY_STOP_CANCELLED',
  PICKUP_STOP_COLLECTED: 'PICKUP_STOP_COLLECTED',
  PICKUP_STOP_NOT_COLLECTED: 'PICKUP_STOP_NOT_COLLECTED',
  PICKUP_STOP_CANCELLED: 'PICKUP_STOP_CANCELLED',
  CUSTOMER_REQUEST_SUBMITTED: 'CUSTOMER_REQUEST_SUBMITTED',
  CUSTOMER_REQUEST_APPROVED: 'CUSTOMER_REQUEST_APPROVED',
  CUSTOMER_REQUEST_REJECTED: 'CUSTOMER_REQUEST_REJECTED',
  INVOICE_ISSUED: 'INVOICE_ISSUED',
  INVOICE_VOIDED: 'INVOICE_VOIDED',
  INVOICE_REISSUED: 'INVOICE_REISSUED',
  PAYMENT_RECORDED: 'PAYMENT_RECORDED',
  PAYMENT_REVERSED: 'PAYMENT_REVERSED',
  REFUND_COMPLETED: 'REFUND_COMPLETED',
  SHOP_HOLIDAY_CHANGED: 'SHOP_HOLIDAY_CHANGED',
  PRODUCT_PRICE_CHANGED: 'PRODUCT_PRICE_CHANGED',
  CUSTOMER_ASSIGNMENT_CHANGED: 'CUSTOMER_ASSIGNMENT_CHANGED',
  EMPLOYEE_LEAVE_CHANGED: 'EMPLOYEE_LEAVE_CHANGED',
  TEMP_COVERAGE_CHANGED: 'TEMP_COVERAGE_CHANGED',
  SHOP_REGISTERED: 'SHOP_REGISTERED',
  SAAS_PAYMENT_SUBMITTED: 'SAAS_PAYMENT_SUBMITTED',
  SAAS_PAYMENT_DECIDED: 'SAAS_PAYMENT_DECIDED',
} as const;

export type BusinessNotificationEventType =
  (typeof BUSINESS_NOTIFICATION_EVENTS)[keyof typeof BUSINESS_NOTIFICATION_EVENTS];

export interface EnqueueBusinessNotificationInput {
  eventId: string;
  eventType: BusinessNotificationEventType;
  shopId: string | Types.ObjectId | null;
  payload: Record<string, unknown>;
  maxAttempts?: number;
}

export interface EnqueueBusinessNotificationResult {
  disabled: boolean;
  enqueued: boolean;
  duplicate: boolean;
  error?: boolean;
}

export interface DispatchEventResult {
  disabled: boolean;
  claimed: boolean;
  completed: boolean;
  failed: boolean;
  retryScheduled: boolean;
  insertedCount: number;
  duplicatesCount: number;
  skippedCount: number;
  errorCode?: string | null;
}

const OUTBOX_LEASE_MS = 60_000;
const RETRY_BACKOFF_SCHEDULE_MS = [10_000, 30_000, 120_000, 600_000];
const CONTROL_CHARS_RE = /[\u0000-\u001F\u007F]/g;
const DAY_MS = 24 * 60 * 60 * 1000;

function toObjectIdOrNull(value: unknown): Types.ObjectId | null {
  if (!value) return null;
  if (value instanceof mongoose.Types.ObjectId) return value;
  if (typeof value === 'string' && mongoose.Types.ObjectId.isValid(value)) {
    return new mongoose.Types.ObjectId(value);
  }
  return null;
}

function toObjectIdList(values: unknown): Types.ObjectId[] {
  if (!Array.isArray(values)) return [];
  const seen = new Set<string>();
  const out: Types.ObjectId[] = [];
  for (const val of values) {
    const id = toObjectIdOrNull(val);
    if (!id) continue;
    const key = String(id);
    if (!seen.has(key)) {
      seen.add(key);
      out.push(id);
    }
  }
  return out;
}

function safeStr(value: unknown, maxLen = 60, fallback = ''): string {
  if (typeof value !== 'string') return fallback;
  const cleaned = value.replace(CONTROL_CHARS_RE, ' ').trim();
  if (!cleaned) return fallback;
  return cleaned.length > maxLen ? `${cleaned.slice(0, maxLen - 1).trim()}…` : cleaned;
}

function safeShift(value: unknown): string {
  const upper = String(value ?? '').toUpperCase();
  if (upper === 'MORNING') return 'Morning';
  if (upper === 'EVENING') return 'Evening';
  if (upper === 'ALL_SHIFTS' || upper === 'BOTH') return 'All shifts';
  return 'Scheduled';
}

function formatPaiseCompact(paise: unknown): string {
  const num = typeof paise === 'number' && Number.isFinite(paise) ? paise : 0;
  const rupees = num / 100;
  if (Number.isInteger(rupees)) {
    return `Rs ${rupees}`;
  }
  return `Rs ${rupees.toFixed(2)}`;
}

function formatRequestTypeLabel(rawType: unknown): string {
  switch (String(rawType ?? '').toUpperCase()) {
    case CUSTOMER_MILK_REQUEST_TYPES.SKIP_DELIVERY:
      return 'Skip delivery';
    case CUSTOMER_MILK_REQUEST_TYPES.QUANTITY_OVERRIDE:
      return 'Quantity change';
    case CUSTOMER_MILK_REQUEST_TYPES.EXTRA_MILK:
      return 'Extra milk';
    case CUSTOMER_MILK_REQUEST_TYPES.VACATION:
      return 'Vacation pause';
    case CUSTOMER_MILK_REQUEST_TYPES.VACATION_RESUME:
      return 'Resume deliveries';
    case CUSTOMER_MILK_REQUEST_TYPES.SUBSCRIPTION_CHANGE:
      return 'Subscription change';
    default:
      return 'Milk request';
  }
}

function getRetryDelayMs(attempts: number): number {
  const idx = Math.min(
    RETRY_BACKOFF_SCHEDULE_MS.length - 1,
    Math.max(0, attempts - 1)
  );
  return RETRY_BACKOFF_SCHEDULE_MS[idx];
}

function extractSafeErrorCode(error: unknown): string {
  if (error && typeof error === 'object') {
    const maybeCode = (error as { code?: unknown; name?: unknown }).code;
    if (typeof maybeCode === 'string' && /^[A-Z0-9_]{2,60}$/i.test(maybeCode)) {
      return maybeCode.toUpperCase().slice(0, 60);
    }
    const maybeName = (error as { name?: unknown }).name;
    if (typeof maybeName === 'string' && maybeName.length > 0) {
      return maybeName.replace(/[^A-Za-z0-9_]/g, '_').toUpperCase().slice(0, 60);
    }
  }
  return 'DISPATCH_ERROR';
}

function normalizeEventId(raw: string): string {
  return String(raw ?? '').trim().slice(0, 180);
}

/**
 * Persists a compact durable outbox event when ENABLE_IN_APP_NOTIFICATIONS is enabled.
 * Pass `session` inside MongoDB transactions so rolled-back mutations never emit events.
 * When called outside a transaction, errors are swallowed so business operations never fail.
 */
export async function enqueueBusinessNotificationEvent(
  input: EnqueueBusinessNotificationInput,
  options?: { session?: ClientSession }
): Promise<EnqueueBusinessNotificationResult> {
  if (!env.enableInAppNotifications) {
    return { disabled: true, enqueued: false, duplicate: false };
  }

  const eventId = normalizeEventId(input.eventId);
  if (!eventId) {
    return { disabled: false, enqueued: false, duplicate: false, error: true };
  }

  const shopId =
    input.eventType === BUSINESS_NOTIFICATION_EVENTS.SHOP_REGISTERED ||
    input.eventType === BUSINESS_NOTIFICATION_EVENTS.SAAS_PAYMENT_SUBMITTED
      ? null
      : toObjectIdOrNull(input.shopId);

  const now = new Date();
  const doc = {
    eventId,
    eventType: input.eventType,
    shopId,
    payload: input.payload ?? {},
    status: NOTIFICATION_OUTBOX_STATUS.PENDING,
    attempts: 0,
    maxAttempts: Math.min(
      10,
      Math.max(1, input.maxAttempts ?? NOTIFICATION_OUTBOX_DEFAULT_MAX_ATTEMPTS)
    ),
    nextAttemptAt: now,
    leaseExpiresAt: null,
    lastErrorCode: null,
    processedAt: null,
    createdAt: now,
    expiresAt: new Date(now.getTime() + NOTIFICATION_OUTBOX_FAILED_TTL_DAYS * DAY_MS),
  };

  try {
    if (options?.session) {
      await NotificationEventOutboxModel.create([doc], {
        session: options.session,
      });
    } else {
      await NotificationEventOutboxModel.create(doc);
    }
    return { disabled: false, enqueued: true, duplicate: false };
  } catch (error) {
    const code = (error as { code?: number })?.code;
    if (code === 11000) {
      return { disabled: false, enqueued: false, duplicate: true };
    }
    if (options?.session) {
      // Never abort a financial/operational transaction just because an outbox write failed.
      return { disabled: false, enqueued: false, duplicate: false, error: true };
    }
    return { disabled: false, enqueued: false, duplicate: false, error: true };
  }
}

/**
 * Bulk-inserts outbox rows in a single ordered:false insertMany call.
 * Safe no-op when ENABLE_IN_APP_NOTIFICATIONS is false.
 */
export async function enqueueBusinessNotificationEventsBatch(
  inputs: readonly EnqueueBusinessNotificationInput[]
): Promise<{ disabled: boolean; enqueued: number; duplicates: number }> {
  if (!env.enableInAppNotifications || inputs.length === 0) {
    return {
      disabled: !env.enableInAppNotifications,
      enqueued: 0,
      duplicates: 0,
    };
  }

  const now = new Date();
  const expiresAt = new Date(
    now.getTime() + NOTIFICATION_OUTBOX_FAILED_TTL_DAYS * DAY_MS
  );
  const docs = inputs
    .map((input) => {
      const eventId = normalizeEventId(input.eventId);
      if (!eventId) return null;
      const shopId =
        input.eventType === BUSINESS_NOTIFICATION_EVENTS.SHOP_REGISTERED ||
        input.eventType === BUSINESS_NOTIFICATION_EVENTS.SAAS_PAYMENT_SUBMITTED
          ? null
          : toObjectIdOrNull(input.shopId);
      return {
        eventId,
        eventType: input.eventType,
        shopId,
        payload: input.payload ?? {},
        status: NOTIFICATION_OUTBOX_STATUS.PENDING,
        attempts: 0,
        maxAttempts: Math.min(
          10,
          Math.max(
            1,
            input.maxAttempts ?? NOTIFICATION_OUTBOX_DEFAULT_MAX_ATTEMPTS
          )
        ),
        nextAttemptAt: now,
        leaseExpiresAt: null,
        lastErrorCode: null,
        processedAt: null,
        createdAt: now,
        expiresAt,
      };
    })
    .filter((d): d is NonNullable<typeof d> => d !== null);

  if (docs.length === 0) {
    return { disabled: false, enqueued: 0, duplicates: 0 };
  }

  try {
    const inserted = await NotificationEventOutboxModel.insertMany(docs, {
      ordered: false,
    });
    return {
      disabled: false,
      enqueued: Array.isArray(inserted) ? inserted.length : docs.length,
      duplicates: 0,
    };
  } catch (error) {
    const bulkErr = error as {
      code?: number;
      insertedDocs?: unknown[];
      writeErrors?: Array<{ code?: number }>;
    };
    const writeErrors = Array.isArray(bulkErr?.writeErrors)
      ? bulkErr.writeErrors
      : [];
    const nonDupes = writeErrors.filter((e) => e?.code !== 11000);
    if (bulkErr?.code === 11000 && writeErrors.length === 0) {
      return { disabled: false, enqueued: 0, duplicates: docs.length };
    }
    if (nonDupes.length === 0) {
      const duplicates = writeErrors.length;
      const enqueued =
        bulkErr?.insertedDocs?.length ?? Math.max(0, docs.length - duplicates);
      return { disabled: false, enqueued, duplicates };
    }
    return { disabled: false, enqueued: 0, duplicates: 0 };
  }
}

interface ResolvedShopContext {
  shop: IShop;
  hasActiveHomeDelivery: boolean;
  hasActivePickup: boolean;
  hasActiveSubscriptionModule: boolean;
  hasHistoricalSubscriptionModule: boolean;
  isSuspendedOrInactive: boolean;
}

async function resolveShopContext(
  shopId: Types.ObjectId | null,
  now = new Date()
): Promise<ResolvedShopContext | null> {
  if (!shopId) return null;

  const [shop, subscription, settings] = await Promise.all([
    ShopModel.findById(shopId).lean(),
    ShopSubscriptionModel.findOne({ shopId }).lean(),
    PlatformSettingsModel.findOne({ singletonKey: 'GLOBAL' }).lean(),
  ]);

  if (!shop) return null;

  const subscriptionState = deriveEffectiveSubscriptionState(
    subscription,
    shop.status,
    now,
    settings?.gracePeriodDays ?? DEFAULT_GRACE_PERIOD_DAYS
  );
  const moduleEntitlements = resolveShopModuleEntitlements({
    shop: shop as unknown as IShop,
    subscription,
    subscriptionState,
    now,
  });

  const hasActiveHomeDelivery = moduleEntitlements.canUseHomeDelivery;
  const hasActivePickup = moduleEntitlements.canUseStorePickup;
  const hasActiveSubscriptionModule = hasActiveHomeDelivery || hasActivePickup;
  const hasHistoricalSubscriptionModule =
    hasActiveSubscriptionModule ||
    moduleEntitlements.expiredModules.includes('DELIVERY') ||
    moduleEntitlements.expiredModules.includes('PICKUP') ||
    moduleEntitlements.revokedModules.includes('DELIVERY') ||
    moduleEntitlements.revokedModules.includes('PICKUP');

  return {
    shop: shop as unknown as IShop,
    hasActiveHomeDelivery,
    hasActivePickup,
    hasActiveSubscriptionModule,
    hasHistoricalSubscriptionModule,
    isSuspendedOrInactive:
      shop.status === SHOP_STATUS.SUSPENDED ||
      shop.status === SHOP_STATUS.INACTIVE,
  };
}

async function resolveActiveSuperAdminIds(): Promise<Types.ObjectId[]> {
  const admins = await UserModel.find({
    role: USER_ROLES.SUPER_ADMIN,
    status: USER_STATUS.ACTIVE,
  })
    .select({ _id: 1 })
    .lean();
  return admins.map((a) => a._id);
}

async function resolveActiveShopOwnerIds(
  shopId: Types.ObjectId
): Promise<Types.ObjectId[]> {
  const owners = await UserModel.find({
    shopId,
    role: USER_ROLES.SHOP_OWNER,
    status: USER_STATUS.ACTIVE,
  })
    .select({ _id: 1 })
    .lean();
  return owners.map((o) => o._id);
}

async function resolveActiveEmployeeUserIdsFromProfileIds(
  shopId: Types.ObjectId,
  profileIds: readonly Types.ObjectId[]
): Promise<Array<{ profileId: Types.ObjectId; userId: Types.ObjectId }>> {
  if (profileIds.length === 0) return [];
  const profiles = await EmployeeProfileModel.find({
    _id: { $in: [...profileIds] },
    shopId,
    status: EMPLOYEE_PROFILE_STATUS.ACTIVE,
  })
    .select({ _id: 1, userId: 1 })
    .lean();
  if (profiles.length === 0) return [];

  const candidateUserIds = profiles.map((p) => p.userId).filter(Boolean);
  const activeUsers = await UserModel.find({
    _id: { $in: candidateUserIds },
    shopId,
    role: USER_ROLES.DELIVERY_EMPLOYEE,
    status: USER_STATUS.ACTIVE,
  })
    .select({ _id: 1 })
    .lean();

  const activeUserIdSet = new Set(activeUsers.map((u) => String(u._id)));
  return profiles
    .filter((p) => p.userId && activeUserIdSet.has(String(p.userId)))
    .map((p) => ({ profileId: p._id, userId: p.userId }));
}

async function resolveAllActiveDeliveryEmployeeUserIds(
  shopId: Types.ObjectId
): Promise<Types.ObjectId[]> {
  const profiles = await EmployeeProfileModel.find({
    shopId,
    status: EMPLOYEE_PROFILE_STATUS.ACTIVE,
  })
    .select({ userId: 1 })
    .lean();
  if (profiles.length === 0) return [];
  const activeUsers = await UserModel.find({
    _id: { $in: profiles.map((p) => p.userId).filter(Boolean) },
    shopId,
    role: USER_ROLES.DELIVERY_EMPLOYEE,
    status: USER_STATUS.ACTIVE,
  })
    .select({ _id: 1 })
    .lean();
  return activeUsers.map((u) => u._id);
}

async function resolveEligibleCustomersByIds(
  shopCtx: ResolvedShopContext,
  customerIds: readonly Types.ObjectId[],
  options: {
    requireActiveModule: boolean;
    allowHistoricalAccess: boolean;
    allowNonActiveCustomer?: boolean;
  }
): Promise<Array<{ _id: Types.ObjectId; fullName: string }>> {
  if (customerIds.length === 0) return [];
  if (shopCtx.isSuspendedOrInactive && !options.allowHistoricalAccess) {
    return [];
  }
  if (options.requireActiveModule && !shopCtx.hasActiveSubscriptionModule) {
    return [];
  }
  if (!options.requireActiveModule && !shopCtx.hasHistoricalSubscriptionModule) {
    return [];
  }

  const filter: Record<string, unknown> = {
    _id: { $in: [...customerIds] },
    shopId: shopCtx.shop._id,
    portalAccessStatus: CUSTOMER_PORTAL_ACCESS_STATUS.ACTIVE,
  };
  if (!options.allowNonActiveCustomer) {
    filter.status = { $in: [CUSTOMER_STATUS.ACTIVE, CUSTOMER_STATUS.PAUSED] };
  }

  const customers = await CustomerModel.find(filter)
    .select({ _id: 1, fullName: 1 })
    .lean();
  return customers.map((c) => ({ _id: c._id, fullName: c.fullName }));
}

async function resolveAffectedEmployeeProfileIdsForCustomer(
  shopId: Types.ObjectId,
  customerId: Types.ObjectId,
  startDate: string | null,
  endDateInclusive: string | null
): Promise<Types.ObjectId[]> {
  const customer = await CustomerModel.findOne({ _id: customerId, shopId })
    .select({ assignedEmployeeId: 1, routeId: 1 })
    .lean();
  if (!customer) return [];

  const profileIdSet = new Set<string>();
  const profileIds: Types.ObjectId[] = [];
  const addId = (id: Types.ObjectId | null | undefined) => {
    if (!id) return;
    const key = String(id);
    if (!profileIdSet.has(key)) {
      profileIdSet.add(key);
      profileIds.push(id);
    }
  };

  addId(customer.assignedEmployeeId ?? null);

  if (startDate) {
    const windowEnd = endDateInclusive || startDate;
    const orClauses: Record<string, unknown>[] = [{ customerId }];
    if (customer.routeId) {
      orClauses.push({ routeId: customer.routeId });
    }
    if (customer.assignedEmployeeId) {
      orClauses.push({ originalEmployeeId: customer.assignedEmployeeId });
    }

    const tempAssignments = await TemporaryDeliveryAssignmentModel.find({
      shopId,
      status: TEMPORARY_ASSIGNMENT_STATUS.ACTIVE,
      startDate: { $lte: windowEnd },
      endDateInclusive: { $gte: startDate },
      $or: orClauses,
    })
      .select({ replacementEmployeeId: 1 })
      .lean();

    for (const assignment of tempAssignments) {
      addId(assignment.replacementEmployeeId ?? null);
    }
  }

  return profileIds;
}

async function resolveStandardRateSubscriberCustomerIds(
  shopId: Types.ObjectId,
  productId: Types.ObjectId,
  effectiveDate: string
): Promise<Types.ObjectId[]> {
  const revisions = await CustomerSubscriptionRevisionModel.find({
    shopId,
    productId,
    lifecycleStatus: CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE,
    pricingMode: SUBSCRIPTION_PRICING_MODES.STANDARD_RATE,
    effectiveFromDate: { $lte: effectiveDate },
    $or: [
      { effectiveToDateExclusive: null },
      { effectiveToDateExclusive: { $exists: false } },
      { effectiveToDateExclusive: { $gt: effectiveDate } },
    ],
  })
    .select({ subscriptionId: 1, customerId: 1 })
    .lean();

  if (revisions.length === 0) return [];

  const subIds = Array.from(
    new Set(revisions.map((r) => String(r.subscriptionId)))
  ).map((id) => new mongoose.Types.ObjectId(id));

  const activeSubs = await CustomerSubscriptionModel.find({
    _id: { $in: subIds },
    shopId,
    status: CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE,
  })
    .select({ customerId: 1 })
    .lean();

  const seen = new Set<string>();
  const customerIds: Types.ObjectId[] = [];
  for (const sub of activeSubs) {
    const key = String(sub.customerId);
    if (!seen.has(key)) {
      seen.add(key);
      customerIds.push(sub.customerId);
    }
  }
  return customerIds;
}

async function resolveAndBuildNotificationsForEvent(
  event: Pick<INotificationEventOutbox, 'eventId' | 'eventType' | 'shopId' | 'payload'>
): Promise<CreateBatchNotificationItem[]> {
  const payload = (event.payload ?? {}) as Record<string, unknown>;
  const items: CreateBatchNotificationItem[] = [];

  switch (event.eventType) {
    case BUSINESS_NOTIFICATION_EVENTS.SHOP_REGISTERED: {
      const shopIdStr = safeStr(payload.shopId, 40);
      const shopName = safeStr(payload.shopName, 60, 'New shop');
      const shopCode = safeStr(payload.shopCode, 24);
      const adminIds = await resolveActiveSuperAdminIds();
      for (const adminId of adminIds) {
        items.push({
          recipientRole: USER_ROLES.SUPER_ADMIN,
          recipientType: NOTIFICATION_SUBJECT_TYPES.USER,
          recipientId: adminId,
          shopId: null,
          eventType: 'ADMIN_SHOP_REGISTERED',
          category: NOTIFICATION_CATEGORIES.SYSTEM,
          titleKey: 'events.admin_shop_registered.title',
          bodyKey: 'events.admin_shop_registered.body',
          params: shopCode ? { shopName, shopCode } : { shopName },
          priority: NOTIFICATION_PRIORITIES.NORMAL,
          deepLink: shopIdStr ? `/admin/shops/${shopIdStr}` : '/admin/shops',
          dedupeKey: `admin:shop_reg:${shopIdStr}:${String(adminId)}`,
        });
      }
      return items;
    }

    case BUSINESS_NOTIFICATION_EVENTS.SAAS_PAYMENT_SUBMITTED: {
      const paymentId = safeStr(payload.paymentId, 40);
      const shopName = safeStr(payload.shopName, 60, 'Shop');
      const amount = formatPaiseCompact(payload.amountPaise);
      const adminIds = await resolveActiveSuperAdminIds();
      for (const adminId of adminIds) {
        items.push({
          recipientRole: USER_ROLES.SUPER_ADMIN,
          recipientType: NOTIFICATION_SUBJECT_TYPES.USER,
          recipientId: adminId,
          shopId: null,
          eventType: 'ADMIN_SAAS_PAYMENT_SUBMITTED',
          category: NOTIFICATION_CATEGORIES.SUBSCRIPTION,
          titleKey: 'events.admin_saas_payment_submitted.title',
          bodyKey: 'events.admin_saas_payment_submitted.body',
          params: { shopName, amount },
          priority: NOTIFICATION_PRIORITIES.HIGH,
          deepLink: '/admin/subscription-payments',
          dedupeKey: `admin:saas_pay_sub:${paymentId}:${String(adminId)}`,
        });
      }
      return items;
    }

    case BUSINESS_NOTIFICATION_EVENTS.SAAS_PAYMENT_DECIDED: {
      const shopId = toObjectIdOrNull(event.shopId);
      if (!shopId) return items;
      const paymentId = safeStr(payload.paymentId, 40);
      const decision = String(payload.decision ?? '').toUpperCase();
      const isApproved = decision === 'VERIFIED' || decision === 'APPROVED';
      const amount = formatPaiseCompact(payload.amountPaise);
      const ownerIds = await resolveActiveShopOwnerIds(shopId);
      for (const ownerId of ownerIds) {
        items.push({
          recipientRole: USER_ROLES.SHOP_OWNER,
          recipientType: NOTIFICATION_SUBJECT_TYPES.USER,
          recipientId: ownerId,
          shopId,
          eventType: isApproved
            ? 'OWNER_SAAS_PAYMENT_VERIFIED'
            : 'OWNER_SAAS_PAYMENT_REJECTED',
          category: NOTIFICATION_CATEGORIES.SUBSCRIPTION,
          titleKey: isApproved
            ? 'events.owner_saas_payment_verified.title'
            : 'events.owner_saas_payment_rejected.title',
          bodyKey: isApproved
            ? 'events.owner_saas_payment_verified.body'
            : 'events.owner_saas_payment_rejected.body',
          params: { amount },
          priority: NOTIFICATION_PRIORITIES.HIGH,
          deepLink: '/shop/subscription',
          dedupeKey: `${isApproved ? 'saas_ver' : 'saas_rej'}:${paymentId}:owner:${String(ownerId)}`,
        });
      }
      return items;
    }

    case BUSINESS_NOTIFICATION_EVENTS.DELIVERY_STOP_COMPLETED:
    case BUSINESS_NOTIFICATION_EVENTS.DELIVERY_STOP_NOT_DELIVERED:
    case BUSINESS_NOTIFICATION_EVENTS.DELIVERY_STOP_CANCELLED: {
      const shopCtx = await resolveShopContext(event.shopId);
      const customerId = toObjectIdOrNull(payload.customerId);
      if (!shopCtx || !customerId || !shopCtx.hasActiveHomeDelivery) {
        return items;
      }
      const eligible = await resolveEligibleCustomersByIds(
        shopCtx,
        [customerId],
        { requireActiveModule: true, allowHistoricalAccess: false }
      );
      if (eligible.length === 0) return items;

      const stopKey = safeStr(payload.stopId, 40) || safeStr(payload.businessDate, 12);
      const date = safeStr(payload.businessDate, 16);
      const shift = safeShift(payload.shift);
      const isCompleted =
        event.eventType === BUSINESS_NOTIFICATION_EVENTS.DELIVERY_STOP_COMPLETED;
      const isCancelled =
        event.eventType === BUSINESS_NOTIFICATION_EVENTS.DELIVERY_STOP_CANCELLED;
      const statusSuffix = isCompleted
        ? 'done'
        : isCancelled
          ? 'cxl'
          : 'miss';

      items.push({
        recipientRole: USER_ROLES.CUSTOMER,
        recipientType: NOTIFICATION_SUBJECT_TYPES.CUSTOMER,
        recipientId: customerId,
        shopId: shopCtx.shop._id,
        eventType: isCompleted
          ? 'CUST_DELIVERY_COMPLETED'
          : 'CUST_DELIVERY_NOT_DELIVERED',
        category: NOTIFICATION_CATEGORIES.DELIVERY,
        titleKey: isCompleted
          ? 'events.delivery_completed.title'
          : isCancelled
            ? 'events.delivery_cancelled.title'
            : 'events.delivery_missed.title',
        bodyKey: isCompleted
          ? 'events.delivery_completed.body'
          : isCancelled
            ? 'events.delivery_cancelled.body'
            : 'events.delivery_missed.body',
        params: { date, shift },
        priority: isCompleted
          ? NOTIFICATION_PRIORITIES.NORMAL
          : NOTIFICATION_PRIORITIES.HIGH,
        deepLink: '/customer/calendar',
        dedupeKey: `del_stop:${stopKey}:${statusSuffix}:cust:${String(customerId)}`,
      });
      return items;
    }

    case BUSINESS_NOTIFICATION_EVENTS.PICKUP_STOP_COLLECTED:
    case BUSINESS_NOTIFICATION_EVENTS.PICKUP_STOP_NOT_COLLECTED:
    case BUSINESS_NOTIFICATION_EVENTS.PICKUP_STOP_CANCELLED: {
      const shopCtx = await resolveShopContext(event.shopId);
      const customerId = toObjectIdOrNull(payload.customerId);
      if (!shopCtx || !customerId || !shopCtx.hasActivePickup) {
        return items;
      }
      const eligible = await resolveEligibleCustomersByIds(
        shopCtx,
        [customerId],
        { requireActiveModule: true, allowHistoricalAccess: false }
      );
      if (eligible.length === 0) return items;

      const stopKey = safeStr(payload.stopId, 40) || safeStr(payload.businessDate, 12);
      const date = safeStr(payload.businessDate, 16);
      const shift = safeShift(payload.shift);
      const isCollected =
        event.eventType === BUSINESS_NOTIFICATION_EVENTS.PICKUP_STOP_COLLECTED;
      const isCancelled =
        event.eventType === BUSINESS_NOTIFICATION_EVENTS.PICKUP_STOP_CANCELLED;
      const statusSuffix = isCollected
        ? 'done'
        : isCancelled
          ? 'cxl'
          : 'miss';

      items.push({
        recipientRole: USER_ROLES.CUSTOMER,
        recipientType: NOTIFICATION_SUBJECT_TYPES.CUSTOMER,
        recipientId: customerId,
        shopId: shopCtx.shop._id,
        eventType: isCollected
          ? 'CUST_PICKUP_COLLECTED'
          : 'CUST_PICKUP_NOT_COLLECTED',
        category: NOTIFICATION_CATEGORIES.DELIVERY,
        titleKey: isCollected
          ? 'events.pickup_completed.title'
          : isCancelled
            ? 'events.pickup_cancelled.title'
            : 'events.pickup_missed.title',
        bodyKey: isCollected
          ? 'events.pickup_completed.body'
          : isCancelled
            ? 'events.pickup_cancelled.body'
            : 'events.pickup_missed.body',
        params: { date, shift },
        priority: isCollected
          ? NOTIFICATION_PRIORITIES.NORMAL
          : NOTIFICATION_PRIORITIES.HIGH,
        deepLink: '/customer/calendar',
        dedupeKey: `pk_stop:${stopKey}:${statusSuffix}:cust:${String(customerId)}`,
      });
      return items;
    }

    case BUSINESS_NOTIFICATION_EVENTS.CUSTOMER_REQUEST_SUBMITTED: {
      const shopCtx = await resolveShopContext(event.shopId);
      if (!shopCtx || shopCtx.isSuspendedOrInactive) return items;
      const requestId = safeStr(payload.requestId, 40);
      const customerIdStr = safeStr(payload.customerId, 40);
      const customerName = safeStr(payload.customerName, 60, 'Customer');
      const requestType = formatRequestTypeLabel(payload.requestType);
      const ownerIds = await resolveActiveShopOwnerIds(shopCtx.shop._id);
      for (const ownerId of ownerIds) {
        items.push({
          recipientRole: USER_ROLES.SHOP_OWNER,
          recipientType: NOTIFICATION_SUBJECT_TYPES.USER,
          recipientId: ownerId,
          shopId: shopCtx.shop._id,
          eventType: 'OWNER_CUSTOMER_REQUEST_SUBMITTED',
          category: NOTIFICATION_CATEGORIES.REQUEST,
          titleKey: 'events.request_submitted.title',
          bodyKey: 'events.request_submitted.body',
          params: { customerName, requestType },
          priority: NOTIFICATION_PRIORITIES.HIGH,
          deepLink: customerIdStr
            ? `/shop/customers/${customerIdStr}`
            : '/shop/customers',
          dedupeKey: `req_sub:${requestId}:owner:${String(ownerId)}`,
        });
      }
      return items;
    }

    case BUSINESS_NOTIFICATION_EVENTS.CUSTOMER_REQUEST_APPROVED: {
      const shopCtx = await resolveShopContext(event.shopId);
      const customerId = toObjectIdOrNull(payload.customerId);
      if (!shopCtx || !customerId) return items;

      const requestId = safeStr(payload.requestId, 40);
      const requestType = formatRequestTypeLabel(payload.requestType);
      const startDate = safeStr(payload.startDate, 16) || null;
      const endDate = safeStr(payload.endDateInclusive, 16) || startDate;
      const date = startDate ?? 'upcoming';

      const [eligibleCustomers, employeeProfileIds] = await Promise.all([
        resolveEligibleCustomersByIds(shopCtx, [customerId], {
          requireActiveModule: false,
          allowHistoricalAccess: true,
        }),
        resolveAffectedEmployeeProfileIdsForCustomer(
          shopCtx.shop._id,
          customerId,
          startDate,
          endDate
        ),
      ]);

      if (eligibleCustomers.length > 0) {
        items.push({
          recipientRole: USER_ROLES.CUSTOMER,
          recipientType: NOTIFICATION_SUBJECT_TYPES.CUSTOMER,
          recipientId: customerId,
          shopId: shopCtx.shop._id,
          eventType: 'CUST_REQUEST_APPROVED',
          category: NOTIFICATION_CATEGORIES.REQUEST,
          titleKey: 'events.request_approved.title',
          bodyKey: 'events.request_approved.body',
          params: { requestType, date },
          priority: NOTIFICATION_PRIORITIES.HIGH,
          deepLink: '/customer/my-milk',
          dedupeKey: `req_app:${requestId}:cust:${String(customerId)}`,
        });
      }

      if (
        shopCtx.hasActiveSubscriptionModule &&
        !shopCtx.isSuspendedOrInactive &&
        employeeProfileIds.length > 0
      ) {
        const shouldNotifyEmployees = [
          CUSTOMER_MILK_REQUEST_TYPES.SKIP_DELIVERY,
          CUSTOMER_MILK_REQUEST_TYPES.VACATION,
          CUSTOMER_MILK_REQUEST_TYPES.VACATION_RESUME,
          CUSTOMER_MILK_REQUEST_TYPES.QUANTITY_OVERRIDE,
          CUSTOMER_MILK_REQUEST_TYPES.EXTRA_MILK,
          CUSTOMER_MILK_REQUEST_TYPES.SUBSCRIPTION_CHANGE,
        ].includes(
          String(payload.requestType ?? '') as (typeof CUSTOMER_MILK_REQUEST_TYPES)[keyof typeof CUSTOMER_MILK_REQUEST_TYPES]
        );

        if (shouldNotifyEmployees) {
          const activeEmployees =
            await resolveActiveEmployeeUserIdsFromProfileIds(
              shopCtx.shop._id,
              employeeProfileIds
            );
          const customerName = safeStr(payload.customerName, 50, 'Customer');
          for (const emp of activeEmployees) {
            items.push({
              recipientRole: USER_ROLES.DELIVERY_EMPLOYEE,
              recipientType: NOTIFICATION_SUBJECT_TYPES.USER,
              recipientId: emp.userId,
              shopId: shopCtx.shop._id,
              eventType: 'EMP_CUSTOMER_CHANGE_APPLIED',
              category: NOTIFICATION_CATEGORIES.DELIVERY,
              titleKey: 'events.emp_customer_change_applied.title',
              bodyKey: 'events.emp_customer_change_applied.body',
              params: { customerName, requestType, date },
              priority: NOTIFICATION_PRIORITIES.HIGH,
              deepLink: '/employee/deliveries',
              dedupeKey: `req_app_emp:${requestId}:${String(emp.userId)}`,
            });
          }
        }
      }
      return items;
    }

    case BUSINESS_NOTIFICATION_EVENTS.CUSTOMER_REQUEST_REJECTED: {
      const shopCtx = await resolveShopContext(event.shopId);
      const customerId = toObjectIdOrNull(payload.customerId);
      if (!shopCtx || !customerId) return items;

      const eligible = await resolveEligibleCustomersByIds(
        shopCtx,
        [customerId],
        { requireActiveModule: false, allowHistoricalAccess: true }
      );
      if (eligible.length === 0) return items;

      const requestId = safeStr(payload.requestId, 40);
      const requestType = formatRequestTypeLabel(payload.requestType);
      const date = safeStr(payload.startDate, 16) || 'upcoming';

      items.push({
        recipientRole: USER_ROLES.CUSTOMER,
        recipientType: NOTIFICATION_SUBJECT_TYPES.CUSTOMER,
        recipientId: customerId,
        shopId: shopCtx.shop._id,
        eventType: 'CUST_REQUEST_REJECTED',
        category: NOTIFICATION_CATEGORIES.REQUEST,
        titleKey: 'events.request_rejected.title',
        bodyKey: 'events.request_rejected.body',
        params: { requestType, date },
        priority: NOTIFICATION_PRIORITIES.HIGH,
        deepLink: '/customer/my-milk',
        dedupeKey: `req_rej:${requestId}:cust:${String(customerId)}`,
      });
      return items;
    }

    case BUSINESS_NOTIFICATION_EVENTS.INVOICE_ISSUED:
    case BUSINESS_NOTIFICATION_EVENTS.INVOICE_VOIDED:
    case BUSINESS_NOTIFICATION_EVENTS.INVOICE_REISSUED: {
      const shopCtx = await resolveShopContext(event.shopId);
      const customerId = toObjectIdOrNull(payload.customerId);
      if (!shopCtx || !customerId) return items;

      const eligible = await resolveEligibleCustomersByIds(
        shopCtx,
        [customerId],
        {
          requireActiveModule: false,
          allowHistoricalAccess: true,
          allowNonActiveCustomer: true,
        }
      );
      if (eligible.length === 0) return items;

      const invoiceId = safeStr(payload.invoiceId, 40);
      const invoiceNumber = safeStr(payload.invoiceNumber, 40, 'Invoice');
      const month = safeStr(payload.billingMonth, 20, 'billing period');

      const isVoided =
        event.eventType === BUSINESS_NOTIFICATION_EVENTS.INVOICE_VOIDED;
      const isReissued =
        event.eventType === BUSINESS_NOTIFICATION_EVENTS.INVOICE_REISSUED;

      items.push({
        recipientRole: USER_ROLES.CUSTOMER,
        recipientType: NOTIFICATION_SUBJECT_TYPES.CUSTOMER,
        recipientId: customerId,
        shopId: shopCtx.shop._id,
        eventType: isVoided
          ? 'CUST_INVOICE_VOIDED'
          : isReissued
            ? 'CUST_INVOICE_REISSUED'
            : 'CUST_INVOICE_ISSUED',
        category: NOTIFICATION_CATEGORIES.BILLING,
        titleKey: isVoided
          ? 'events.invoice_voided.title'
          : isReissued
            ? 'events.invoice_reissued.title'
            : 'events.invoice_generated.title',
        bodyKey: isVoided
          ? 'events.invoice_voided.body'
          : isReissued
            ? 'events.invoice_reissued.body'
            : 'events.invoice_generated.body',
        params: { invoiceNumber, month },
        priority: NOTIFICATION_PRIORITIES.HIGH,
        deepLink: '/customer/bills',
        dedupeKey: `${isVoided ? 'inv_void' : isReissued ? 'inv_reissue' : 'inv_post'}:${invoiceId}:cust:${String(customerId)}`,
      });
      return items;
    }

    case BUSINESS_NOTIFICATION_EVENTS.PAYMENT_RECORDED:
    case BUSINESS_NOTIFICATION_EVENTS.PAYMENT_REVERSED: {
      const shopCtx = await resolveShopContext(event.shopId);
      const customerId = toObjectIdOrNull(payload.customerId);
      if (!shopCtx || !customerId) return items;

      const eligible = await resolveEligibleCustomersByIds(
        shopCtx,
        [customerId],
        {
          requireActiveModule: false,
          allowHistoricalAccess: true,
          allowNonActiveCustomer: true,
        }
      );
      if (eligible.length === 0) return items;

      const paymentId = safeStr(payload.paymentId, 40);
      const receiptNumber = safeStr(payload.receiptNumber, 40, 'Receipt');
      const amount = formatPaiseCompact(payload.amountPaise);
      const isReversed =
        event.eventType === BUSINESS_NOTIFICATION_EVENTS.PAYMENT_REVERSED;

      items.push({
        recipientRole: USER_ROLES.CUSTOMER,
        recipientType: NOTIFICATION_SUBJECT_TYPES.CUSTOMER,
        recipientId: customerId,
        shopId: shopCtx.shop._id,
        eventType: isReversed ? 'CUST_PAYMENT_REVERSED' : 'CUST_PAYMENT_RECORDED',
        category: NOTIFICATION_CATEGORIES.PAYMENT,
        titleKey: isReversed
          ? 'events.payment_reversed.title'
          : 'events.payment_received.title',
        bodyKey: isReversed
          ? 'events.payment_reversed.body'
          : 'events.payment_received.body',
        params: { receiptNumber, amount },
        priority: NOTIFICATION_PRIORITIES.HIGH,
        deepLink: '/customer/bills',
        dedupeKey: `${isReversed ? 'pay_rev' : 'pay_rec'}:${paymentId}:cust:${String(customerId)}`,
      });
      return items;
    }

    case BUSINESS_NOTIFICATION_EVENTS.REFUND_COMPLETED: {
      const shopCtx = await resolveShopContext(event.shopId);
      const customerId = toObjectIdOrNull(payload.customerId);
      if (!shopCtx || !customerId) return items;

      const eligible = await resolveEligibleCustomersByIds(
        shopCtx,
        [customerId],
        {
          requireActiveModule: false,
          allowHistoricalAccess: true,
          allowNonActiveCustomer: true,
        }
      );
      if (eligible.length === 0) return items;

      const refundId = safeStr(payload.refundId, 40);
      const amount = formatPaiseCompact(payload.amountPaise);

      items.push({
        recipientRole: USER_ROLES.CUSTOMER,
        recipientType: NOTIFICATION_SUBJECT_TYPES.CUSTOMER,
        recipientId: customerId,
        shopId: shopCtx.shop._id,
        eventType: 'CUST_REFUND_RECORDED',
        category: NOTIFICATION_CATEGORIES.PAYMENT,
        titleKey: 'events.refund_recorded.title',
        bodyKey: 'events.refund_recorded.body',
        params: { amount },
        priority: NOTIFICATION_PRIORITIES.NORMAL,
        deepLink: '/customer/bills',
        dedupeKey: `ref_rec:${refundId}:cust:${String(customerId)}`,
      });
      return items;
    }

    case BUSINESS_NOTIFICATION_EVENTS.SHOP_HOLIDAY_CHANGED: {
      const shopCtx = await resolveShopContext(event.shopId);
      if (!shopCtx || shopCtx.isSuspendedOrInactive || !shopCtx.hasActiveSubscriptionModule) {
        return items;
      }

      const holidayId = safeStr(payload.holidayId, 40);
      const action = String(payload.action ?? 'CREATED').toUpperCase();
      const version =
        typeof payload.version === 'number' && Number.isFinite(payload.version)
          ? Math.round(payload.version)
          : 1;
      const date = safeStr(payload.startDate, 16);
      const shopName = safeStr(shopCtx.shop.shopName, 50, 'Your dairy shop');
      const isCancelled = action === OPERATIONAL_EXCEPTION_STATUS.CANCELLED;
      const isUpdated = action === 'UPDATED';

      const customerTitleKey = isCancelled
        ? 'events.shop_holiday_cancelled.title'
        : isUpdated
          ? 'events.shop_holiday_updated.title'
          : 'events.shop_holiday.title';
      const customerBodyKey = isCancelled
        ? 'events.shop_holiday_cancelled.body'
        : isUpdated
          ? 'events.shop_holiday_updated.body'
          : 'events.shop_holiday.body';

      const [subscribedCustomerIds, employeeUserIds] = await Promise.all([
        CustomerSubscriptionModel.distinct('customerId', {
          shopId: shopCtx.shop._id,
          status: CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE,
        }),
        resolveAllActiveDeliveryEmployeeUserIds(shopCtx.shop._id),
      ]);

      const eligibleCustomers = await resolveEligibleCustomersByIds(
        shopCtx,
        subscribedCustomerIds as Types.ObjectId[],
        { requireActiveModule: true, allowHistoricalAccess: false }
      );

      const actionTag = isCancelled ? 'cxl' : isUpdated ? `upd_v${version}` : 'new';

      for (const customer of eligibleCustomers) {
        items.push({
          recipientRole: USER_ROLES.CUSTOMER,
          recipientType: NOTIFICATION_SUBJECT_TYPES.CUSTOMER,
          recipientId: customer._id,
          shopId: shopCtx.shop._id,
          eventType: 'CUST_SHOP_HOLIDAY_NOTICE',
          category: NOTIFICATION_CATEGORIES.SCHEDULE,
          titleKey: customerTitleKey,
          bodyKey: customerBodyKey,
          params: { shopName, date },
          priority: NOTIFICATION_PRIORITIES.NORMAL,
          deepLink: '/customer/calendar',
          dedupeKey: `holiday:${holidayId}:${actionTag}:cust:${String(customer._id)}`,
        });
      }

      for (const userId of employeeUserIds) {
        items.push({
          recipientRole: USER_ROLES.DELIVERY_EMPLOYEE,
          recipientType: NOTIFICATION_SUBJECT_TYPES.USER,
          recipientId: userId,
          shopId: shopCtx.shop._id,
          eventType: 'EMP_SHOP_HOLIDAY_SCHEDULED',
          category: NOTIFICATION_CATEGORIES.SCHEDULE,
          titleKey: isCancelled
            ? 'events.emp_holiday_cancelled.title'
            : isUpdated
              ? 'events.emp_holiday_updated.title'
              : 'events.emp_holiday_scheduled.title',
          bodyKey: isCancelled
            ? 'events.emp_holiday_cancelled.body'
            : isUpdated
              ? 'events.emp_holiday_updated.body'
              : 'events.emp_holiday_scheduled.body',
          params: { date },
          priority: NOTIFICATION_PRIORITIES.NORMAL,
          deepLink: '/employee/deliveries',
          dedupeKey: `holiday:${holidayId}:${actionTag}:emp:${String(userId)}`,
        });
      }
      return items;
    }

    case BUSINESS_NOTIFICATION_EVENTS.PRODUCT_PRICE_CHANGED: {
      const shopCtx = await resolveShopContext(event.shopId);
      const productId = toObjectIdOrNull(payload.productId);
      if (
        !shopCtx ||
        !productId ||
        shopCtx.isSuspendedOrInactive ||
        !shopCtx.hasActiveSubscriptionModule
      ) {
        return items;
      }

      const priceId = safeStr(payload.priceId, 40);
      const productName = safeStr(payload.productName, 50, 'Product');
      const effectiveDate = safeStr(payload.effectiveFromDate, 16);
      const newRate = formatPaiseCompact(payload.pricePerUnitPaise);
      if (!effectiveDate) return items;

      const standardRateCustomerIds =
        await resolveStandardRateSubscriberCustomerIds(
          shopCtx.shop._id,
          productId,
          effectiveDate
        );

      const eligibleCustomers = await resolveEligibleCustomersByIds(
        shopCtx,
        standardRateCustomerIds,
        { requireActiveModule: true, allowHistoricalAccess: false }
      );

      for (const customer of eligibleCustomers) {
        items.push({
          recipientRole: USER_ROLES.CUSTOMER,
          recipientType: NOTIFICATION_SUBJECT_TYPES.CUSTOMER,
          recipientId: customer._id,
          shopId: shopCtx.shop._id,
          eventType: 'CUST_PRODUCT_PRICE_CHANGED',
          category: NOTIFICATION_CATEGORIES.BILLING,
          titleKey: 'events.product_price_changed.title',
          bodyKey: 'events.product_price_changed.body',
          params: { productName, newRate, effectiveDate },
          priority: NOTIFICATION_PRIORITIES.NORMAL,
          deepLink: '/customer/my-milk',
          dedupeKey: `price_chg:${priceId}:cust:${String(customer._id)}`,
        });
      }
      return items;
    }

    case BUSINESS_NOTIFICATION_EVENTS.CUSTOMER_ASSIGNMENT_CHANGED: {
      const shopCtx = await resolveShopContext(event.shopId);
      if (!shopCtx || shopCtx.isSuspendedOrInactive || !shopCtx.hasActiveHomeDelivery) {
        return items;
      }

      const assignmentKey = safeStr(payload.assignmentKey, 60) || event.eventId;
      const addedProfileIds = toObjectIdList(payload.addedEmployeeProfileIds);
      const removedProfileIds = toObjectIdList(payload.removedEmployeeProfileIds);
      const count =
        typeof payload.customerCount === 'number' && Number.isFinite(payload.customerCount)
          ? Math.max(1, Math.round(payload.customerCount))
          : 1;

      const allProfileIds = Array.from(
        new Set([...addedProfileIds, ...removedProfileIds].map(String))
      ).map((id) => new mongoose.Types.ObjectId(id));

      const activeEmployees = await resolveActiveEmployeeUserIdsFromProfileIds(
        shopCtx.shop._id,
        allProfileIds
      );
      const userByProfile = new Map(
        activeEmployees.map((e) => [String(e.profileId), e.userId])
      );

      for (const profileId of addedProfileIds) {
        const userId = userByProfile.get(String(profileId));
        if (!userId) continue;
        items.push({
          recipientRole: USER_ROLES.DELIVERY_EMPLOYEE,
          recipientType: NOTIFICATION_SUBJECT_TYPES.USER,
          recipientId: userId,
          shopId: shopCtx.shop._id,
          eventType: 'EMP_CUSTOMER_ASSIGNED',
          category: NOTIFICATION_CATEGORIES.DELIVERY,
          titleKey: 'events.emp_customer_assigned.title',
          bodyKey: 'events.emp_customer_assigned.body',
          params: { count },
          priority: NOTIFICATION_PRIORITIES.HIGH,
          deepLink: '/employee/deliveries',
          dedupeKey: `assign:${assignmentKey}:add:${String(userId)}`,
        });
      }

      for (const profileId of removedProfileIds) {
        const userId = userByProfile.get(String(profileId));
        if (!userId) continue;
        items.push({
          recipientRole: USER_ROLES.DELIVERY_EMPLOYEE,
          recipientType: NOTIFICATION_SUBJECT_TYPES.USER,
          recipientId: userId,
          shopId: shopCtx.shop._id,
          eventType: 'EMP_CUSTOMER_UNASSIGNED',
          category: NOTIFICATION_CATEGORIES.DELIVERY,
          titleKey: 'events.emp_customer_unassigned.title',
          bodyKey: 'events.emp_customer_unassigned.body',
          params: { count },
          priority: NOTIFICATION_PRIORITIES.NORMAL,
          deepLink: '/employee/deliveries',
          dedupeKey: `assign:${assignmentKey}:rem:${String(userId)}`,
        });
      }
      return items;
    }

    case BUSINESS_NOTIFICATION_EVENTS.EMPLOYEE_LEAVE_CHANGED: {
      const shopCtx = await resolveShopContext(event.shopId);
      const employeeProfileId = toObjectIdOrNull(payload.employeeProfileId);
      if (!shopCtx || !employeeProfileId || shopCtx.isSuspendedOrInactive) {
        return items;
      }
      const activeEmployees = await resolveActiveEmployeeUserIdsFromProfileIds(
        shopCtx.shop._id,
        [employeeProfileId]
      );
      if (activeEmployees.length === 0) return items;

      const leaveId = safeStr(payload.leaveId, 40);
      const action = String(payload.action ?? 'CREATED').toUpperCase();
      const version =
        typeof payload.version === 'number' && Number.isFinite(payload.version)
          ? Math.round(payload.version)
          : 1;
      const startDate = safeStr(payload.startDate, 16);
      const endDate = safeStr(payload.endDateInclusive, 16) || startDate;
      const isCancelled = action === 'CANCELLED';
      const isUpdated = action === 'UPDATED';
      const userId = activeEmployees[0].userId;

      items.push({
        recipientRole: USER_ROLES.DELIVERY_EMPLOYEE,
        recipientType: NOTIFICATION_SUBJECT_TYPES.USER,
        recipientId: userId,
        shopId: shopCtx.shop._id,
        eventType: 'EMP_LEAVE_RECORDED',
        category: NOTIFICATION_CATEGORIES.SCHEDULE,
        titleKey: isCancelled
          ? 'events.emp_leave_cancelled.title'
          : isUpdated
            ? 'events.emp_leave_updated.title'
            : 'events.emp_leave_recorded.title',
        bodyKey: isCancelled
          ? 'events.emp_leave_cancelled.body'
          : isUpdated
            ? 'events.emp_leave_updated.body'
            : 'events.emp_leave_recorded.body',
        params: { startDate, endDate },
        priority: NOTIFICATION_PRIORITIES.NORMAL,
        deepLink: '/employee/profile',
        dedupeKey: `leave:${leaveId}:${isCancelled ? 'cxl' : isUpdated ? `upd_v${version}` : 'new'}:${String(userId)}`,
      });
      return items;
    }

    case BUSINESS_NOTIFICATION_EVENTS.TEMP_COVERAGE_CHANGED: {
      const shopCtx = await resolveShopContext(event.shopId);
      if (!shopCtx || shopCtx.isSuspendedOrInactive || !shopCtx.hasActiveHomeDelivery) {
        return items;
      }

      const assignmentId = safeStr(payload.assignmentId, 40);
      const action = String(payload.action ?? 'CREATED').toUpperCase();
      const version =
        typeof payload.version === 'number' && Number.isFinite(payload.version)
          ? Math.round(payload.version)
          : 1;
      const startDate = safeStr(payload.startDate, 16);
      const endDate = safeStr(payload.endDateInclusive, 16) || startDate;
      const isCancelled = action === 'CANCELLED';
      const isUpdated = action === 'UPDATED';

      const targetProfileIds = toObjectIdList([
        payload.replacementEmployeeId,
        payload.previousReplacementEmployeeId,
      ]);
      if (targetProfileIds.length === 0) return items;

      const activeEmployees = await resolveActiveEmployeeUserIdsFromProfileIds(
        shopCtx.shop._id,
        targetProfileIds
      );
      const userByProfile = new Map(
        activeEmployees.map((e) => [String(e.profileId), e.userId])
      );

      const newId = toObjectIdOrNull(payload.replacementEmployeeId);
      const prevId = toObjectIdOrNull(payload.previousReplacementEmployeeId);
      const actionTag = isCancelled
        ? 'cxl'
        : isUpdated
          ? `upd_v${version}`
          : 'new';

      if (newId) {
        const userId = userByProfile.get(String(newId));
        if (userId) {
          items.push({
            recipientRole: USER_ROLES.DELIVERY_EMPLOYEE,
            recipientType: NOTIFICATION_SUBJECT_TYPES.USER,
            recipientId: userId,
            shopId: shopCtx.shop._id,
            eventType: isCancelled
              ? 'EMP_TEMP_ASSIGNMENT_CANCELLED'
              : 'EMP_TEMP_ASSIGNMENT_CREATED',
            category: NOTIFICATION_CATEGORIES.DELIVERY,
            titleKey: isCancelled
              ? 'events.emp_temp_coverage_cancelled.title'
              : isUpdated
                ? 'events.emp_temp_coverage_updated.title'
                : 'events.emp_temp_coverage_created.title',
            bodyKey: isCancelled
              ? 'events.emp_temp_coverage_cancelled.body'
              : isUpdated
                ? 'events.emp_temp_coverage_updated.body'
                : 'events.emp_temp_coverage_created.body',
            params: { startDate, endDate },
            priority: isCancelled
              ? NOTIFICATION_PRIORITIES.NORMAL
              : NOTIFICATION_PRIORITIES.HIGH,
            deepLink: '/employee/deliveries',
            dedupeKey: `tmp_cov:${assignmentId}:${actionTag}:${String(userId)}`,
          });
        }
      }

      if (prevId && String(prevId) !== String(newId ?? '')) {
        const prevUserId = userByProfile.get(String(prevId));
        if (prevUserId) {
          items.push({
            recipientRole: USER_ROLES.DELIVERY_EMPLOYEE,
            recipientType: NOTIFICATION_SUBJECT_TYPES.USER,
            recipientId: prevUserId,
            shopId: shopCtx.shop._id,
            eventType: 'EMP_TEMP_ASSIGNMENT_CANCELLED',
            category: NOTIFICATION_CATEGORIES.DELIVERY,
            titleKey: 'events.emp_temp_coverage_cancelled.title',
            bodyKey: 'events.emp_temp_coverage_cancelled.body',
            params: { startDate, endDate },
            priority: NOTIFICATION_PRIORITIES.NORMAL,
            deepLink: '/employee/deliveries',
            dedupeKey: `tmp_cov:${assignmentId}:rem_v${version}:${String(prevUserId)}`,
          });
        }
      }
      return items;
    }

    default:
      return items;
  }
}

/**
 * Atomically claims a single outbox event by eventId and dispatches it.
 * Safe against concurrent workers, retries, and stale leases.
 */
export async function dispatchBusinessNotificationEventNow(
  eventId: string
): Promise<DispatchEventResult> {
  if (!env.enableInAppNotifications) {
    return {
      disabled: true,
      claimed: false,
      completed: false,
      failed: false,
      retryScheduled: false,
      insertedCount: 0,
      duplicatesCount: 0,
      skippedCount: 0,
    };
  }

  const normalizedId = normalizeEventId(eventId);
  if (!normalizedId) {
    return {
      disabled: false,
      claimed: false,
      completed: false,
      failed: false,
      retryScheduled: false,
      insertedCount: 0,
      duplicatesCount: 0,
      skippedCount: 0,
    };
  }

  const now = new Date();
  const leaseExpiresAt = new Date(now.getTime() + OUTBOX_LEASE_MS);

  const claimed = await NotificationEventOutboxModel.findOneAndUpdate(
    {
      eventId: normalizedId,
      channel: { $ne: 'FCM_PUSH' },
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
      insertedCount: 0,
      duplicatesCount: 0,
      skippedCount: 0,
    };
  }

  try {
    const notifications = await resolveAndBuildNotificationsForEvent(claimed);
    const batchResult =
      notifications.length > 0
        ? await createNotificationsBatch(notifications)
        : { inserted: 0, duplicates: 0, skippedByPreference: 0, rejected: 0, attempted: 0 };

    const completedAt = new Date();
    await NotificationEventOutboxModel.updateOne(
      { _id: claimed._id },
      {
        $set: {
          status: NOTIFICATION_OUTBOX_STATUS.COMPLETED,
          processedAt: completedAt,
          leaseExpiresAt: null,
          lastErrorCode: null,
          expiresAt: new Date(
            completedAt.getTime() + NOTIFICATION_OUTBOX_COMPLETED_TTL_DAYS * DAY_MS
          ),
        },
      }
    );

    return {
      disabled: false,
      claimed: true,
      completed: true,
      failed: false,
      retryScheduled: false,
      insertedCount: batchResult.inserted,
      duplicatesCount: batchResult.duplicates,
      skippedCount: batchResult.skippedByPreference,
    };
  } catch (error) {
    const errorCode = extractSafeErrorCode(error);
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
        insertedCount: 0,
        duplicatesCount: 0,
        skippedCount: 0,
        errorCode,
      };
    }

    const delayMs = getRetryDelayMs(attempts);
    await NotificationEventOutboxModel.updateOne(
      { _id: claimed._id },
      {
        $set: {
          status: NOTIFICATION_OUTBOX_STATUS.PENDING,
          leaseExpiresAt: null,
          lastErrorCode: errorCode,
          nextAttemptAt: new Date(failureAt.getTime() + delayMs),
        },
      }
    );

    return {
      disabled: false,
      claimed: true,
      completed: false,
      failed: false,
      retryScheduled: true,
      insertedCount: 0,
      duplicatesCount: 0,
      skippedCount: 0,
      errorCode,
    };
  }
}

/**
 * Convenience post-commit emitter: persists to durable outbox and triggers immediate
 * asynchronous dispatch without ever blocking or throwing into the caller.
 */
export async function emitCommittedBusinessEvent(
  input: EnqueueBusinessNotificationInput
): Promise<void> {
  if (!env.enableInAppNotifications) return;
  try {
    const result = await enqueueBusinessNotificationEvent(input);
    if (result.enqueued || result.duplicate) {
      void dispatchBusinessNotificationEventNow(input.eventId).catch(() => {
        // Outbox retains PENDING event for later recovery; never fail caller.
      });
    }
  } catch {
    // Never propagate notification failures to committed business workflows.
  }
}

/**
 * Trigger immediate best-effort dispatch after a MongoDB transaction commits.
 */
export function triggerOutboxDispatchAfterCommit(eventId: string): void {
  if (!env.enableInAppNotifications || !eventId) return;
  void dispatchBusinessNotificationEventNow(eventId).catch(() => {
    // Durable outbox retains the event for retry/recovery.
  });
}

/**
 * Bulk post-commit enqueue + bounded immediate dispatch for bulk operations
 * (e.g., bulk monthly billing or bulk customer assignment).
 */
export async function emitCommittedBusinessEventsBatch(
  inputs: readonly EnqueueBusinessNotificationInput[],
  options?: { concurrency?: number }
): Promise<void> {
  if (!env.enableInAppNotifications || inputs.length === 0) return;
  try {
    await enqueueBusinessNotificationEventsBatch(inputs);
    const concurrency = Math.min(8, Math.max(1, options?.concurrency ?? 4));
    const eventIds = Array.from(
      new Set(inputs.map((i) => normalizeEventId(i.eventId)).filter(Boolean))
    );
    let cursor = 0;
    const workers = Array.from(
      { length: Math.min(concurrency, eventIds.length) },
      async () => {
        while (cursor < eventIds.length) {
          const idx = cursor;
          cursor += 1;
          const id = eventIds[idx];
          if (id) {
            await dispatchBusinessNotificationEventNow(id).catch(() => {});
          }
        }
      }
    );
    void Promise.allSettled(workers);
  } catch {
    // Never break committed bulk operations.
  }
}

/**
 * Recovers due PENDING and stale-lease PROCESSING outbox events in bounded batches.
 * Intended for safe startup recovery or explicit maintenance/test runs.
 */
export async function recoverPendingNotificationEvents(options?: {
  limit?: number;
}): Promise<{
  disabled: boolean;
  scanned: number;
  completed: number;
  retried: number;
  failed: number;
}> {
  if (!env.enableInAppNotifications) {
    return {
      disabled: true,
      scanned: 0,
      completed: 0,
      retried: 0,
      failed: 0,
    };
  }

  const limit = Math.min(100, Math.max(1, options?.limit ?? 25));
  const now = new Date();

  const dueEvents = await NotificationEventOutboxModel.find({
    channel: { $ne: 'FCM_PUSH' },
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
  let failed = 0;

  for (const row of dueEvents) {
    const res = await dispatchBusinessNotificationEventNow(row.eventId);
    if (res.completed) completed += 1;
    else if (res.retryScheduled) retried += 1;
    else if (res.failed) failed += 1;
  }

  return {
    disabled: false,
    scanned: dueEvents.length,
    completed,
    retried,
    failed,
  };
}
