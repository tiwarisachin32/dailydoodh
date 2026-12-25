import fs from 'node:fs';
import path from 'node:path';
import mongoose from 'mongoose';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { env } from '../src/config/env.ts';
import {
  CUSTOMER_MILK_REQUEST_TYPES,
  CUSTOMER_PORTAL_ACCESS_STATUS,
  CUSTOMER_STATUS,
  EMPLOYEE_PROFILE_STATUS,
  NOTIFICATION_CATEGORIES,
  NOTIFICATION_PRIORITIES,
  SHOP_STATUS,
  SUBSCRIPTION_STATUS,
  USER_ROLES,
  USER_STATUS,
} from '../src/constants/domain.ts';
import {
  CustomerModel,
  CustomerSubscriptionModel,
  CustomerSubscriptionRevisionModel,
  EmployeeProfileModel,
  NotificationEventOutboxModel,
  NOTIFICATION_OUTBOX_COMPLETED_TTL_DAYS,
  NOTIFICATION_OUTBOX_FAILED_TTL_DAYS,
  NOTIFICATION_OUTBOX_STATUS,
  NotificationModel,
  NotificationPreferenceModel,
  PlatformSettingsModel,
  ShopModel,
  ShopSubscriptionModel,
  TemporaryDeliveryAssignmentModel,
  UserModel,
} from '../src/models/index.ts';
import { createNotificationsBatch } from '../src/services/notificationService.ts';
import {
  BUSINESS_NOTIFICATION_EVENTS,
  dispatchBusinessNotificationEventNow,
  emitCommittedBusinessEvent,
  enqueueBusinessNotificationEvent,
  enqueueBusinessNotificationEventsBatch,
  recoverPendingNotificationEvents,
} from '../src/services/notificationEventService.ts';
import enNotifications from '../../src/i18n/locales/en-IN/notifications.ts';
import hiNotifications from '../../src/i18n/locales/hi-IN/notifications.ts';
import teNotifications from '../../src/i18n/locales/te-IN/notifications.ts';

function mockQueryChain<T>(resolvedValue: T) {
  const chain: Record<string, unknown> = {
    select: () => chain,
    sort: () => chain,
    limit: () => chain,
    session: () => chain,
    lean: () => Promise.resolve(resolvedValue),
    then: (
      onFulfilled?: ((value: T) => unknown) | null,
      onRejected?: ((reason: unknown) => unknown) | null
    ) => Promise.resolve(resolvedValue).then(onFulfilled, onRejected),
  };
  return chain;
}

function collectLeafKeysAndVars(
  obj: Record<string, unknown>,
  prefix = ''
): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (typeof v === 'string') {
      const vars = Array.from(v.matchAll(/\{\{(\w+)\}\}/g))
        .map((m) => m[1])
        .sort();
      out.set(key, vars);
    } else if (v && typeof v === 'object' && !Array.isArray(v)) {
      for (const [ck, cv] of collectLeafKeysAndVars(
        v as Record<string, unknown>,
        key
      )) {
        out.set(ck, cv);
      }
    }
  }
  return out;
}

function makeActiveShop(shopId: mongoose.Types.ObjectId) {
  return {
    _id: shopId,
    shopName: 'Kachnar Dairy',
    shopCode: 'KD001',
    status: SHOP_STATUS.ACTIVE,
    moduleEntitlements: [],
  };
}

function makeActiveSubscription(shopId: mongoose.Types.ObjectId) {
  const now = Date.now();
  return {
    _id: new mongoose.Types.ObjectId(),
    shopId,
    status: SUBSCRIPTION_STATUS.ACTIVE,
    trialStartedAt: null,
    trialEndsAt: null,
    currentPeriodStart: new Date(now - 5 * 86_400_000),
    currentPeriodEnd: new Date(now + 25 * 86_400_000),
    gracePeriodEndsAt: new Date(now + 32 * 86_400_000),
    nextRenewalAt: new Date(now + 25 * 86_400_000),
    customerLimitSnapshot: 500,
    employeeLimitSnapshot: 10,
    monthlyPriceSnapshotPaise: 29900,
    moduleEntitlements: [
      {
        module: 'DELIVERY',
        status: 'ACTIVE',
        source: 'PLAN_INCLUDED',
        effectiveFrom: new Date(now - 30 * 86_400_000),
        expiresAt: null,
      },
      {
        module: 'PICKUP',
        status: 'ACTIVE',
        source: 'PLATFORM_GRANTED',
        effectiveFrom: new Date(now - 30 * 86_400_000),
        expiresAt: null,
      },
    ],
  };
}

function makeExpiredSubscription(shopId: mongoose.Types.ObjectId) {
  const now = Date.now();
  return {
    ...makeActiveSubscription(shopId),
    status: SUBSCRIPTION_STATUS.EXPIRED,
    currentPeriodStart: new Date(now - 60 * 86_400_000),
    currentPeriodEnd: new Date(now - 30 * 86_400_000),
    gracePeriodEndsAt: new Date(now - 23 * 86_400_000),
    nextRenewalAt: new Date(now - 30 * 86_400_000),
  };
}

describe('Phase 9.7.3 — Business Event Notification Integration', () => {
  const originalFlag = env.enableInAppNotifications;

  beforeEach(() => {
    vi.restoreAllMocks();
    (env as { enableInAppNotifications: boolean }).enableInAppNotifications = true;
  });

  afterEach(() => {
    (env as { enableInAppNotifications: boolean }).enableInAppNotifications =
      originalFlag;
    vi.restoreAllMocks();
  });

  it('keeps rollout flags false by default in configuration files', () => {
    const envExample = fs.readFileSync(
      path.resolve(process.cwd(), '.env.example'),
      'utf8'
    );
    const renderYaml = fs.readFileSync(
      path.resolve(process.cwd(), 'render.yaml'),
      'utf8'
    );
    expect(envExample).toContain('ENABLE_IN_APP_NOTIFICATIONS=false');
    expect(envExample).toContain('ENABLE_PUSH_NOTIFICATIONS=false');
    expect(envExample).toContain('ENABLE_SCHEDULED_REMINDERS=false');
    expect(renderYaml).toContain('ENABLE_IN_APP_NOTIFICATIONS');
    expect(renderYaml).toContain('ENABLE_PUSH_NOTIFICATIONS');
    expect(renderYaml).toContain('ENABLE_SCHEDULED_REMINDERS');
  });

  it('performs zero DB writes when ENABLE_IN_APP_NOTIFICATIONS is false', async () => {
    (env as { enableInAppNotifications: boolean }).enableInAppNotifications = false;
    const createSpy = vi.spyOn(NotificationEventOutboxModel, 'create');
    const insertManySpy = vi.spyOn(NotificationEventOutboxModel, 'insertMany');
    const findSpy = vi.spyOn(NotificationEventOutboxModel, 'find');
    const claimSpy = vi.spyOn(NotificationEventOutboxModel, 'findOneAndUpdate');

    const enq = await enqueueBusinessNotificationEvent({
      eventId: 'del_stop:1:done',
      eventType: BUSINESS_NOTIFICATION_EVENTS.DELIVERY_STOP_COMPLETED,
      shopId: new mongoose.Types.ObjectId(),
      payload: {},
    });
    const batch = await enqueueBusinessNotificationEventsBatch([
      {
        eventId: 'inv_post:1',
        eventType: BUSINESS_NOTIFICATION_EVENTS.INVOICE_ISSUED,
        shopId: new mongoose.Types.ObjectId(),
        payload: {},
      },
    ]);
    await emitCommittedBusinessEvent({
      eventId: 'pay_rec:1',
      eventType: BUSINESS_NOTIFICATION_EVENTS.PAYMENT_RECORDED,
      shopId: new mongoose.Types.ObjectId(),
      payload: {},
    });
    const dispatch = await dispatchBusinessNotificationEventNow('pay_rec:1');
    const recovery = await recoverPendingNotificationEvents({ limit: 10 });

    expect(enq.disabled).toBe(true);
    expect(batch.disabled).toBe(true);
    expect(dispatch.disabled).toBe(true);
    expect(recovery.disabled).toBe(true);
    expect(createSpy).not.toHaveBeenCalled();
    expect(insertManySpy).not.toHaveBeenCalled();
    expect(findSpy).not.toHaveBeenCalled();
    expect(claimSpy).not.toHaveBeenCalled();
  });

  it('validates NotificationEventOutbox schema and storage-efficient indexes', async () => {
    const indexes = NotificationEventOutboxModel.schema.indexes();
    const indexNames = indexes.map(([, opts]) => opts?.name);
    expect(indexNames).toContain('uniq_outbox_event_id');
    expect(indexNames).toContain('idx_outbox_due_lease');
    expect(indexNames).toContain('ttl_outbox_expiry');

    const doc = new NotificationEventOutboxModel({
      eventId: 'inv_post:abc123',
      eventType: BUSINESS_NOTIFICATION_EVENTS.INVOICE_ISSUED,
      shopId: new mongoose.Types.ObjectId(),
      payload: { invoiceId: 'abc123' },
    });
    await expect(doc.validate()).resolves.toBeUndefined();
    expect(doc.status).toBe(NOTIFICATION_OUTBOX_STATUS.PENDING);
    expect(doc.maxAttempts).toBe(5);
  });

  it('treats duplicate outbox eventId as idempotent and swallows transient outbox failures', async () => {
    const createSpy = vi
      .spyOn(NotificationEventOutboxModel, 'create')
      .mockRejectedValueOnce(Object.assign(new Error('dup'), { code: 11000 }))
      .mockRejectedValueOnce(new Error('transient mongo error'));

    const dupRes = await enqueueBusinessNotificationEvent({
      eventId: 'dup-1',
      eventType: BUSINESS_NOTIFICATION_EVENTS.INVOICE_ISSUED,
      shopId: new mongoose.Types.ObjectId(),
      payload: {},
    });
    expect(dupRes).toEqual({
      disabled: false,
      enqueued: false,
      duplicate: true,
    });

    const errRes = await enqueueBusinessNotificationEvent({
      eventId: 'err-1',
      eventType: BUSINESS_NOTIFICATION_EVENTS.INVOICE_ISSUED,
      shopId: new mongoose.Types.ObjectId(),
      payload: {},
    });
    expect(errRes.error).toBe(true);
    expect(errRes.enqueued).toBe(false);
    expect(createSpy).toHaveBeenCalledTimes(2);
  });

  it('retries failed dispatch with bounded backoff and marks FAILED after maxAttempts', async () => {
    const eventId = 'inv_post:retry-test';
    const outboxId = new mongoose.Types.ObjectId();
    const shopId = new mongoose.Types.ObjectId();

    vi.spyOn(NotificationEventOutboxModel, 'findOneAndUpdate')
      .mockReturnValueOnce(
        mockQueryChain({
          _id: outboxId,
          eventId,
          eventType: BUSINESS_NOTIFICATION_EVENTS.INVOICE_ISSUED,
          shopId,
          payload: {
            invoiceId: 'i1',
            customerId: String(new mongoose.Types.ObjectId()),
          },
          attempts: 1,
          maxAttempts: 5,
        }) as never
      )
      .mockReturnValueOnce(
        mockQueryChain({
          _id: outboxId,
          eventId,
          eventType: BUSINESS_NOTIFICATION_EVENTS.INVOICE_ISSUED,
          shopId,
          payload: {
            invoiceId: 'i1',
            customerId: String(new mongoose.Types.ObjectId()),
          },
          attempts: 5,
          maxAttempts: 5,
        }) as never
      );

    vi.spyOn(ShopModel, 'findById').mockRejectedValue(
      new Error('Simulated DB timeout')
    );

    const updateSpy = vi
      .spyOn(NotificationEventOutboxModel, 'updateOne')
      .mockResolvedValue({ modifiedCount: 1 } as never);

    const firstTry = await dispatchBusinessNotificationEventNow(eventId);
    expect(firstTry.retryScheduled).toBe(true);
    expect(firstTry.failed).toBe(false);
    const firstSet = (updateSpy.mock.calls[0]?.[1] as { $set?: Record<string, unknown> })
      ?.$set;
    expect(firstSet?.status).toBe(NOTIFICATION_OUTBOX_STATUS.PENDING);
    expect(firstSet?.nextAttemptAt).toBeInstanceOf(Date);

    const lastTry = await dispatchBusinessNotificationEventNow(eventId);
    expect(lastTry.failed).toBe(true);
    expect(lastTry.retryScheduled).toBe(false);
    const lastSet = (updateSpy.mock.calls[1]?.[1] as { $set?: Record<string, unknown> })
      ?.$set;
    expect(lastSet?.status).toBe(NOTIFICATION_OUTBOX_STATUS.FAILED);
    const ttlDays =
      ((lastSet?.expiresAt as Date).getTime() - Date.now()) / 86_400_000;
    expect(ttlDays).toBeGreaterThan(NOTIFICATION_OUTBOX_FAILED_TTL_DAYS - 1);
  });

  it('batches preferences in a single query, honors opt-out & SECURITY always-on, and ignores duplicate E11000', async () => {
    const shopId = new mongoose.Types.ObjectId();
    const custOptOut = new mongoose.Types.ObjectId();
    const custActive = new mongoose.Types.ObjectId();

    const prefFindSpy = vi
      .spyOn(NotificationPreferenceModel, 'find')
      .mockReturnValue(
        mockQueryChain([
          {
            subjectType: 'CUSTOMER',
            subjectId: custOptOut,
            inAppEnabled: true,
            categories: { DELIVERY: false },
          },
        ]) as never
      );

    const insertManySpy = vi
      .spyOn(NotificationModel, 'insertMany')
      .mockRejectedValueOnce(
        Object.assign(new Error('partial duplicate'), {
          insertedDocs: [{}],
          writeErrors: [{ code: 11000 }],
        })
      );

    const result = await createNotificationsBatch([
      {
        recipientRole: USER_ROLES.CUSTOMER,
        recipientId: custOptOut,
        shopId,
        eventType: 'CUST_DELIVERY_COMPLETED',
        category: NOTIFICATION_CATEGORIES.DELIVERY,
        titleKey: 'events.delivery_completed.title',
        bodyKey: 'events.delivery_completed.body',
        params: { date: '2026-12-24', shift: 'Morning' },
        deepLink: '/customer/calendar',
        dedupeKey: 'del_stop:s1:done:cust:1',
      },
      {
        recipientRole: USER_ROLES.CUSTOMER,
        recipientId: custActive,
        shopId,
        eventType: 'CUST_DELIVERY_COMPLETED',
        category: NOTIFICATION_CATEGORIES.DELIVERY,
        titleKey: 'events.delivery_completed.title',
        bodyKey: 'events.delivery_completed.body',
        params: { date: '2026-12-24', shift: 'Morning' },
        deepLink: '/customer/calendar',
        dedupeKey: 'del_stop:s1:done:cust:2',
      },
      {
        recipientRole: USER_ROLES.CUSTOMER,
        recipientId: custOptOut,
        shopId,
        eventType: 'CUST_PORTAL_ACCESS_SECURITY',
        category: NOTIFICATION_CATEGORIES.SECURITY,
        titleKey: 'events.security_alert.title',
        bodyKey: 'events.security_alert.body',
        deepLink: '/customer/profile',
        dedupeKey: 'sec:s1:cust:1',
      },
      {
        recipientRole: USER_ROLES.CUSTOMER,
        recipientId: custActive,
        shopId,
        eventType: 'CUST_DELIVERY_COMPLETED',
        category: NOTIFICATION_CATEGORIES.DELIVERY,
        titleKey: 'events.delivery_completed.title',
        bodyKey: 'events.delivery_completed.body',
        params: { otp: '123456' }, // forbidden
        deepLink: '/customer/calendar',
        dedupeKey: 'del_stop:bad:1',
      },
      {
        recipientRole: USER_ROLES.CUSTOMER,
        recipientId: custActive,
        shopId,
        eventType: 'CUST_DELIVERY_COMPLETED',
        category: NOTIFICATION_CATEGORIES.DELIVERY,
        titleKey: 'events.delivery_completed.title',
        bodyKey: 'events.delivery_completed.body',
        deepLink: '/admin/settings', // wrong role prefix
        dedupeKey: 'del_stop:bad:2',
      },
    ]);

    expect(prefFindSpy).toHaveBeenCalledTimes(1);
    expect(insertManySpy).toHaveBeenCalledTimes(1);
    expect(result.skippedByPreference).toBe(1);
    expect(result.rejected).toBe(2);
    expect(result.inserted).toBe(1);
    expect(result.duplicates).toBe(1);
  });

  it('targets only STANDARD_RATE active subscribers for PRODUCT_PRICE_CHANGED', async () => {
    const shopId = new mongoose.Types.ObjectId();
    const productId = new mongoose.Types.ObjectId();
    const stdCustId = new mongoose.Types.ObjectId();
    const ineligibleCustId = new mongoose.Types.ObjectId();
    const outboxId = new mongoose.Types.ObjectId();

    vi.spyOn(NotificationEventOutboxModel, 'findOneAndUpdate').mockReturnValue(
      mockQueryChain({
        _id: outboxId,
        eventId: 'price_chg:p1',
        eventType: BUSINESS_NOTIFICATION_EVENTS.PRODUCT_PRICE_CHANGED,
        shopId,
        payload: {
          priceId: 'p1',
          productId: String(productId),
          productName: 'Buffalo Milk',
          pricePerUnitPaise: 7400,
          effectiveFromDate: '2026-12-25',
        },
        attempts: 1,
        maxAttempts: 5,
      }) as never
    );
    vi.spyOn(ShopModel, 'findById').mockReturnValue(
      mockQueryChain(makeActiveShop(shopId)) as never
    );
    vi.spyOn(ShopSubscriptionModel, 'findOne').mockReturnValue(
      mockQueryChain(makeActiveSubscription(shopId)) as never
    );
    vi.spyOn(PlatformSettingsModel, 'findOne').mockReturnValue(
      mockQueryChain({ gracePeriodDays: 7 }) as never
    );

    const revFindSpy = vi
      .spyOn(CustomerSubscriptionRevisionModel, 'find')
      .mockReturnValue(
        mockQueryChain([
          {
            subscriptionId: new mongoose.Types.ObjectId(),
            customerId: stdCustId,
          },
          {
            subscriptionId: new mongoose.Types.ObjectId(),
            customerId: ineligibleCustId,
          },
        ]) as never
      );

    vi.spyOn(CustomerSubscriptionModel, 'find').mockReturnValue(
      mockQueryChain([
        { customerId: stdCustId },
        { customerId: ineligibleCustId },
      ]) as never
    );

    // Only stdCustId has ACTIVE portal access
    vi.spyOn(CustomerModel, 'find').mockReturnValue(
      mockQueryChain([{ _id: stdCustId, fullName: 'Asha' }]) as never
    );
    vi.spyOn(NotificationPreferenceModel, 'find').mockReturnValue(
      mockQueryChain([]) as never
    );
    const insertSpy = vi
      .spyOn(NotificationModel, 'insertMany')
      .mockResolvedValue([{}] as never);
    const updateOutboxSpy = vi
      .spyOn(NotificationEventOutboxModel, 'updateOne')
      .mockResolvedValue({ modifiedCount: 1 } as never);

    const res = await dispatchBusinessNotificationEventNow('price_chg:p1');
    expect(res.completed).toBe(true);
    expect(res.insertedCount).toBe(1);

    // Verify revision filter strictly required STANDARD_RATE & ACTIVE
    expect(revFindSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        pricingMode: 'STANDARD_RATE',
        lifecycleStatus: 'ACTIVE',
      })
    );
    const insertedDocs = insertSpy.mock.calls[0]?.[0] as Array<Record<string, unknown>>;
    expect(insertedDocs).toHaveLength(1);
    expect(String(insertedDocs[0].recipientId)).toBe(String(stdCustId));
    expect(insertedDocs[0].deepLink).toBe('/customer/my-milk');

    const completedSet = (
      updateOutboxSpy.mock.calls[0]?.[1] as { $set?: Record<string, unknown> }
    )?.$set;
    expect(completedSet?.status).toBe(NOTIFICATION_OUTBOX_STATUS.COMPLETED);
    const ttlDays =
      ((completedSet?.expiresAt as Date).getTime() - Date.now()) / 86_400_000;
    expect(ttlDays).toBeLessThanOrEqual(NOTIFICATION_OUTBOX_COMPLETED_TTL_DAYS + 0.1);
  });

  it('notifies customer plus assigned and temporary-coverage employees on approved milk request', async () => {
    const shopId = new mongoose.Types.ObjectId();
    const customerId = new mongoose.Types.ObjectId();
    const origEmpProfileId = new mongoose.Types.ObjectId();
    const origEmpUserId = new mongoose.Types.ObjectId();
    const tempEmpProfileId = new mongoose.Types.ObjectId();
    const tempEmpUserId = new mongoose.Types.ObjectId();

    vi.spyOn(NotificationEventOutboxModel, 'findOneAndUpdate').mockReturnValue(
      mockQueryChain({
        _id: new mongoose.Types.ObjectId(),
        eventId: 'req_app:r1',
        eventType: BUSINESS_NOTIFICATION_EVENTS.CUSTOMER_REQUEST_APPROVED,
        shopId,
        payload: {
          requestId: 'r1',
          customerId: String(customerId),
          customerName: 'Ravi',
          requestType: CUSTOMER_MILK_REQUEST_TYPES.SKIP_DELIVERY,
          startDate: '2026-12-26',
          endDateInclusive: '2026-12-26',
        },
        attempts: 1,
        maxAttempts: 5,
      }) as never
    );
    vi.spyOn(ShopModel, 'findById').mockReturnValue(
      mockQueryChain(makeActiveShop(shopId)) as never
    );
    vi.spyOn(ShopSubscriptionModel, 'findOne').mockReturnValue(
      mockQueryChain(makeActiveSubscription(shopId)) as never
    );
    vi.spyOn(PlatformSettingsModel, 'findOne').mockReturnValue(
      mockQueryChain({ gracePeriodDays: 7 }) as never
    );
    vi.spyOn(CustomerModel, 'find').mockReturnValue(
      mockQueryChain([{ _id: customerId, fullName: 'Ravi' }]) as never
    );
    vi.spyOn(CustomerModel, 'findOne').mockReturnValue(
      mockQueryChain({
        assignedEmployeeId: origEmpProfileId,
        routeId: null,
      }) as never
    );
    vi.spyOn(TemporaryDeliveryAssignmentModel, 'find').mockReturnValue(
      mockQueryChain([{ replacementEmployeeId: tempEmpProfileId }]) as never
    );
    vi.spyOn(EmployeeProfileModel, 'find').mockReturnValue(
      mockQueryChain([
        { _id: origEmpProfileId, userId: origEmpUserId, status: EMPLOYEE_PROFILE_STATUS.ACTIVE },
        { _id: tempEmpProfileId, userId: tempEmpUserId, status: EMPLOYEE_PROFILE_STATUS.ACTIVE },
      ]) as never
    );
    vi.spyOn(UserModel, 'find').mockReturnValue(
      mockQueryChain([
        { _id: origEmpUserId, status: USER_STATUS.ACTIVE },
        { _id: tempEmpUserId, status: USER_STATUS.ACTIVE },
      ]) as never
    );
    vi.spyOn(NotificationPreferenceModel, 'find').mockReturnValue(
      mockQueryChain([]) as never
    );
    const insertSpy = vi
      .spyOn(NotificationModel, 'insertMany')
      .mockResolvedValue([{}, {}, {}] as never);
    vi.spyOn(NotificationEventOutboxModel, 'updateOne').mockResolvedValue({
      modifiedCount: 1,
    } as never);

    const res = await dispatchBusinessNotificationEventNow('req_app:r1');
    expect(res.completed).toBe(true);
    expect(res.insertedCount).toBe(3);

    const insertedDocs = insertSpy.mock.calls[0]?.[0] as Array<Record<string, unknown>>;
    const recipientRoles = insertedDocs.map((d) => d.recipientRole).sort();
    expect(recipientRoles).toEqual([
      USER_ROLES.CUSTOMER,
      USER_ROLES.DELIVERY_EMPLOYEE,
      USER_ROLES.DELIVERY_EMPLOYEE,
    ]);
  });

  it('allows expired-subscription shop owners to receive SaaS payment decisions and customers to receive historical invoice notices', async () => {
    const shopId = new mongoose.Types.ObjectId();
    const ownerId = new mongoose.Types.ObjectId();
    const customerId = new mongoose.Types.ObjectId();

    vi.spyOn(NotificationEventOutboxModel, 'findOneAndUpdate')
      .mockReturnValueOnce(
        mockQueryChain({
          _id: new mongoose.Types.ObjectId(),
          eventId: 'saas_pay_dec:p1:VERIFIED',
          eventType: BUSINESS_NOTIFICATION_EVENTS.SAAS_PAYMENT_DECIDED,
          shopId,
          payload: {
            paymentId: 'p1',
            decision: 'VERIFIED',
            amountPaise: 29900,
          },
          attempts: 1,
          maxAttempts: 5,
        }) as never
      )
      .mockReturnValueOnce(
        mockQueryChain({
          _id: new mongoose.Types.ObjectId(),
          eventId: 'inv_post:inv1',
          eventType: BUSINESS_NOTIFICATION_EVENTS.INVOICE_ISSUED,
          shopId,
          payload: {
            invoiceId: 'inv1',
            customerId: String(customerId),
            invoiceNumber: 'INV-202612-001',
            billingMonth: '2026-12',
          },
          attempts: 1,
          maxAttempts: 5,
        }) as never
      );

    vi.spyOn(UserModel, 'find').mockReturnValue(
      mockQueryChain([{ _id: ownerId }]) as never
    );
    vi.spyOn(ShopModel, 'findById').mockReturnValue(
      mockQueryChain(makeActiveShop(shopId)) as never
    );
    vi.spyOn(ShopSubscriptionModel, 'findOne').mockReturnValue(
      mockQueryChain(makeExpiredSubscription(shopId)) as never
    );
    vi.spyOn(PlatformSettingsModel, 'findOne').mockReturnValue(
      mockQueryChain({ gracePeriodDays: 7 }) as never
    );
    vi.spyOn(CustomerModel, 'find').mockReturnValue(
      mockQueryChain([
        {
          _id: customerId,
          fullName: 'Meera',
          portalAccessStatus: CUSTOMER_PORTAL_ACCESS_STATUS.ACTIVE,
          status: CUSTOMER_STATUS.ACTIVE,
        },
      ]) as never
    );
    vi.spyOn(NotificationPreferenceModel, 'find').mockReturnValue(
      mockQueryChain([]) as never
    );
    const insertSpy = vi
      .spyOn(NotificationModel, 'insertMany')
      .mockResolvedValue([{}] as never);
    vi.spyOn(NotificationEventOutboxModel, 'updateOne').mockResolvedValue({
      modifiedCount: 1,
    } as never);

    const ownerRes = await dispatchBusinessNotificationEventNow(
      'saas_pay_dec:p1:VERIFIED'
    );
    const invRes = await dispatchBusinessNotificationEventNow('inv_post:inv1');

    expect(ownerRes.completed).toBe(true);
    expect(ownerRes.insertedCount).toBe(1);
    expect(invRes.completed).toBe(true);
    expect(invRes.insertedCount).toBe(1);
    expect(insertSpy).toHaveBeenCalledTimes(2);
  });

  it('routes SUPER_ADMIN onboarding events with shopId=null and recovers stale outbox leases', async () => {
    const adminId = new mongoose.Types.ObjectId();
    const outboxId = new mongoose.Types.ObjectId();

    vi.spyOn(NotificationEventOutboxModel, 'find').mockReturnValue(
      mockQueryChain([{ eventId: 'shop_reg:sh1' }]) as never
    );
    vi.spyOn(NotificationEventOutboxModel, 'findOneAndUpdate').mockReturnValue(
      mockQueryChain({
        _id: outboxId,
        eventId: 'shop_reg:sh1',
        eventType: BUSINESS_NOTIFICATION_EVENTS.SHOP_REGISTERED,
        shopId: null,
        payload: { shopId: 'sh1', shopName: 'Sri Milk Depot', shopCode: 'SMD01' },
        attempts: 2,
        maxAttempts: 5,
      }) as never
    );
    vi.spyOn(UserModel, 'find').mockReturnValue(
      mockQueryChain([{ _id: adminId }]) as never
    );
    vi.spyOn(NotificationPreferenceModel, 'find').mockReturnValue(
      mockQueryChain([]) as never
    );
    const insertSpy = vi
      .spyOn(NotificationModel, 'insertMany')
      .mockResolvedValue([{}] as never);
    vi.spyOn(NotificationEventOutboxModel, 'updateOne').mockResolvedValue({
      modifiedCount: 1,
    } as never);

    const recovery = await recoverPendingNotificationEvents({ limit: 10 });
    expect(recovery.scanned).toBe(1);
    expect(recovery.completed).toBe(1);

    const insertedDocs = insertSpy.mock.calls[0]?.[0] as Array<Record<string, unknown>>;
    expect(insertedDocs[0].recipientRole).toBe(USER_ROLES.SUPER_ADMIN);
    expect(insertedDocs[0].shopId).toBeNull();
    expect(insertedDocs[0].priority).toBe(NOTIFICATION_PRIORITIES.NORMAL);
    expect(insertedDocs[0].deepLink).toBe('/admin/shops/sh1');
  });

  it('maintains 100% EN/HI/TE key and interpolation parity for all notification templates', () => {
    const enMap = collectLeafKeysAndVars(
      enNotifications as unknown as Record<string, unknown>
    );
    const hiMap = collectLeafKeysAndVars(
      hiNotifications as unknown as Record<string, unknown>
    );
    const teMap = collectLeafKeysAndVars(
      teNotifications as unknown as Record<string, unknown>
    );

    const enKeys = Array.from(enMap.keys()).sort();
    expect(Array.from(hiMap.keys()).sort()).toEqual(enKeys);
    expect(Array.from(teMap.keys()).sort()).toEqual(enKeys);

    for (const key of enKeys) {
      expect(hiMap.get(key), `HI var mismatch for ${key}`).toEqual(enMap.get(key));
      expect(teMap.get(key), `TE var mismatch for ${key}`).toEqual(enMap.get(key));
    }

    // Ensure every template key referenced in notificationEventService exists in en-IN
    const serviceSource = fs.readFileSync(
      path.resolve(process.cwd(), 'server/src/services/notificationEventService.ts'),
      'utf8'
    );
    const refs = Array.from(
      serviceSource.matchAll(/events\.[a-z0-9_]+\.(?:title|body)/g)
    ).map((m) => m[0]);
    expect(refs.length).toBeGreaterThan(20);
    for (const ref of new Set(refs)) {
      expect(enMap.has(ref), `Missing EN template key: ${ref}`).toBe(true);
    }
  });
});
