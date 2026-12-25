import fs from 'node:fs';
import path from 'node:path';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApiApp } from '../src/app.ts';
import { env } from '../src/config/env.ts';
import {
  CUSTOMER_PORTAL_ACCESS_STATUS,
  CUSTOMER_STATUS,
  NOTIFICATION_CATEGORIES,
  NOTIFICATION_DEFAULT_RETENTION_DAYS,
  NOTIFICATION_MAX_RETENTION_DAYS,
  NOTIFICATION_PRIORITIES,
  NOTIFICATION_SUBJECT_TYPES,
  SHOP_STATUS,
  SUBSCRIPTION_STATUS,
  USER_ROLES,
  USER_STATUS,
} from '../src/constants/domain.ts';
import { CustomerModel } from '../src/models/Customer.ts';
import { EmployeeProfileModel } from '../src/models/EmployeeProfile.ts';
import { NotificationModel } from '../src/models/Notification.ts';
import { NotificationPreferenceModel } from '../src/models/NotificationPreference.ts';
import { PlatformSettingsModel } from '../src/models/PlatformSettings.ts';
import { ShopModel } from '../src/models/Shop.ts';
import { ShopSubscriptionModel } from '../src/models/ShopSubscription.ts';
import { UserModel } from '../src/models/User.ts';
import {
  assertInAppNotificationsEnabled,
  createNotification,
  isForbiddenNotificationParamKey,
  isValidSafeDeepLinkForRole,
  sanitizeNotificationParams,
} from '../src/services/notificationService.ts';
import { signAuthToken } from '../src/utils/jwt.ts';
import { isSafeRoleDeepLink } from '../../src/services/notificationsApi.ts';
import notificationsEn from '../../src/i18n/locales/en-IN/notifications.ts';
import notificationsHi from '../../src/i18n/locales/hi-IN/notifications.ts';
import notificationsTe from '../../src/i18n/locales/te-IN/notifications.ts';

const ROOT_DIR = path.resolve(process.cwd());

function readProjectFile(relPath: string): string {
  return fs.readFileSync(path.join(ROOT_DIR, relPath), 'utf8');
}

function flattenEntries(
  obj: Record<string, unknown>,
  prefix = ''
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(obj)) {
    const next = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      Object.assign(out, flattenEntries(value as Record<string, unknown>, next));
    } else {
      out[next] = String(value);
    }
  }
  return out;
}

function extractPlaceholders(value: string): string[] {
  return [...value.matchAll(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g)]
    .map((m) => m[1])
    .sort();
}

function mockQueryChain<T>(result: T) {
  const promise = Promise.resolve(result);
  const chain = {
    select: vi.fn().mockReturnThis(),
    sort: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    populate: vi.fn().mockReturnThis(),
    lean: vi.fn().mockResolvedValue(result),
    exec: vi.fn().mockResolvedValue(result),
    then: promise.then.bind(promise),
    catch: promise.catch.bind(promise),
    finally: promise.finally.bind(promise),
  };
  return chain as unknown;
}

describe('Phase 9.7.2 — In-App Notification Foundation', () => {
  const shopId = new mongoose.Types.ObjectId();
  const otherShopId = new mongoose.Types.ObjectId();
  const adminId = new mongoose.Types.ObjectId();
  const ownerId = new mongoose.Types.ObjectId();
  const empId = new mongoose.Types.ObjectId();
  const custId = new mongoose.Types.ObjectId();

  const origFlags = {
    inApp: env.enableInAppNotifications,
    push: env.enablePushNotifications,
    reminders: env.enableScheduledReminders,
    customerPortal: env.enableCustomerPortal,
  };

  function makeAuthCookie(
    userId: mongoose.Types.ObjectId,
    role: string,
    tokenShopId: mongoose.Types.ObjectId | null
  ): string {
    const token = signAuthToken({
      sub: String(userId),
      role: role as (typeof USER_ROLES)[keyof typeof USER_ROLES],
      shopId: tokenShopId ? String(tokenShopId) : null,
      tokenVersion: 1,
    });
    return `${env.cookieName}=${token}`;
  }

  function mockDbReady() {
    vi.spyOn(mongoose.connection, 'readyState', 'get').mockReturnValue(1);
  }

  function makeFakeUser(
    id: mongoose.Types.ObjectId,
    role: (typeof USER_ROLES)[keyof typeof USER_ROLES],
    userShopId: mongoose.Types.ObjectId | null
  ) {
    return {
      _id: id,
      name: `Test ${role}`,
      mobile: '9876543210',
      email: `${role.toLowerCase()}@example.com`,
      role,
      shopId: userShopId,
      status: USER_STATUS.ACTIVE,
      mustChangePassword: false,
      tokenVersion: 1,
      preferredLocale: 'en-IN',
      toJSON() {
        return { ...this };
      },
    };
  }

  function makeFakeShop(id: mongoose.Types.ObjectId) {
    return {
      _id: id,
      shopCode: 'DD01',
      shopName: 'Kachnar Dairy',
      status: SHOP_STATUS.ACTIVE,
      timezone: 'Asia/Kolkata',
      currency: 'INR',
      billingCycle: 'CALENDAR_MONTH',
    };
  }

  function makeExpiredSubscription(id: mongoose.Types.ObjectId) {
    const pastStart = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000);
    const past = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    return {
      _id: new mongoose.Types.ObjectId(),
      shopId: id,
      status: SUBSCRIPTION_STATUS.EXPIRED,
      trialStartedAt: pastStart,
      trialEndsAt: past,
      currentPeriodStart: pastStart,
      currentPeriodEnd: past,
      gracePeriodEndsAt: past,
      nextRenewalAt: past,
      customerLimitSnapshot: 100,
      employeeLimitSnapshot: 3,
      monthlyPriceSnapshotPaise: 9900,
      planCode: 'BASIC',
      moduleEntitlements: [
        {
          module: 'DELIVERY',
          status: 'ACTIVE',
          source: 'PLAN_INCLUDED',
          effectiveFrom: pastStart,
          expiresAt: past,
        },
      ],
    };
  }

  beforeEach(() => {
    vi.restoreAllMocks();
    env.enableInAppNotifications = false;
    env.enablePushNotifications = false;
    env.enableScheduledReminders = false;
    env.enableCustomerPortal = false;
  });

  afterEach(() => {
    env.enableInAppNotifications = origFlags.inApp;
    env.enablePushNotifications = origFlags.push;
    env.enableScheduledReminders = origFlags.reminders;
    env.enableCustomerPortal = origFlags.customerPortal;
    vi.restoreAllMocks();
  });

  it('keeps all three notification rollout flags false by default in config and deployment files', () => {
    const envExample = readProjectFile('.env.example');
    expect(envExample).toContain('ENABLE_IN_APP_NOTIFICATIONS=false');
    expect(envExample).toContain('ENABLE_PUSH_NOTIFICATIONS=false');
    expect(envExample).toContain('ENABLE_SCHEDULED_REMINDERS=false');

    const renderYaml = readProjectFile('render.yaml');
    expect(renderYaml).toMatch(/key:\s*ENABLE_IN_APP_NOTIFICATIONS\s+value:\s*"false"/);
    expect(renderYaml).toMatch(/key:\s*ENABLE_PUSH_NOTIFICATIONS\s+value:\s*"false"/);
    expect(renderYaml).toMatch(/key:\s*ENABLE_SCHEDULED_REMINDERS\s+value:\s*"false"/);

    expect(env.enableInAppNotifications).toBe(false);
    expect(env.enablePushNotifications).toBe(false);
    expect(env.enableScheduledReminders).toBe(false);
  });

  it('exposes inAppNotificationsEnabled: false on /api/health when disabled', async () => {
    const app = createApiApp();
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body?.data?.features?.inAppNotificationsEnabled).toBe(false);
  });

  it('blocks service writes and HTTP endpoints when ENABLE_IN_APP_NOTIFICATIONS is false', async () => {
    expect(() => assertInAppNotificationsEnabled()).toThrow(/disabled/i);

    await expect(
      createNotification({
        recipientRole: USER_ROLES.SHOP_OWNER,
        recipientId: ownerId,
        shopId,
        eventType: 'INVOICE_GENERATED',
        category: NOTIFICATION_CATEGORIES.BILLING,
        titleKey: 'notifications.events.invoice_generated.title',
        bodyKey: 'notifications.events.invoice_generated.body',
        dedupeKey: 'inv:1',
      })
    ).rejects.toMatchObject({ statusCode: 403, code: 'NOTIFICATIONS_DISABLED' });

    mockDbReady();
    vi.spyOn(UserModel, 'findById').mockImplementation((id) => {
      if (String(id) === String(ownerId)) {
        return mockQueryChain(
          makeFakeUser(ownerId, USER_ROLES.SHOP_OWNER, shopId)
        ) as never;
      }
      return mockQueryChain(null) as never;
    });
    vi.spyOn(ShopModel, 'findById').mockReturnValue(
      mockQueryChain(makeFakeShop(shopId)) as never
    );
    vi.spyOn(ShopSubscriptionModel, 'findOne').mockReturnValue(
      mockQueryChain(makeExpiredSubscription(shopId)) as never
    );
    vi.spyOn(PlatformSettingsModel, 'findOne').mockReturnValue(
      mockQueryChain({ gracePeriodDays: 7 }) as never
    );

    const app = createApiApp();
    const res = await request(app)
      .get('/api/shop/notifications')
      .set('Cookie', makeAuthCookie(ownerId, USER_ROLES.SHOP_OWNER, shopId));
    expect(res.status).toBe(403);
    expect(res.body?.error?.code).toBe('NOTIFICATIONS_DISABLED');
  });

  it('defines storage-efficient indexes and TTL retention on Notification and NotificationPreference models', async () => {
    const notifIndexes = NotificationModel.schema.indexes();
    expect(
      notifIndexes.some(
        ([fields, opts]) =>
          fields.recipientType === 1 &&
          fields.recipientId === 1 &&
          fields.dedupeKey === 1 &&
          opts?.unique === true
      )
    ).toBe(true);
    expect(
      notifIndexes.some(
        ([fields]) =>
          fields.shopId === 1 &&
          fields.recipientType === 1 &&
          fields.recipientId === 1 &&
          fields.createdAt === -1 &&
          fields._id === -1
      )
    ).toBe(true);
    expect(
      notifIndexes.some(
        ([fields, opts]) =>
          fields.readAt === 1 &&
          opts?.partialFilterExpression &&
          opts.partialFilterExpression.readAt === null
      )
    ).toBe(true);
    expect(
      notifIndexes.some(
        ([fields, opts]) => fields.expiresAt === 1 && opts?.expireAfterSeconds === 0
      )
    ).toBe(true);

    const prefIndexes = NotificationPreferenceModel.schema.indexes();
    expect(
      prefIndexes.some(
        ([fields, opts]) =>
          fields.subjectType === 1 &&
          fields.subjectId === 1 &&
          opts?.unique === true
      )
    ).toBe(true);

    // shopId null validation: allowed only for SUPER_ADMIN
    const badOwnerDoc = new NotificationModel({
      shopId: null,
      recipientType: NOTIFICATION_SUBJECT_TYPES.USER,
      recipientId: ownerId,
      recipientRole: USER_ROLES.SHOP_OWNER,
      eventType: 'SYSTEM_TEST',
      category: NOTIFICATION_CATEGORIES.SYSTEM,
      titleKey: 'notifications.events.system_welcome.title',
      bodyKey: 'notifications.events.system_welcome.body',
      dedupeKey: 'test:1',
    });
    await expect(badOwnerDoc.validate()).rejects.toMatchObject({
      errors: expect.objectContaining({
        shopId: expect.anything(),
      }),
    });

    const validAdminDoc = new NotificationModel({
      shopId: null,
      recipientType: NOTIFICATION_SUBJECT_TYPES.USER,
      recipientId: adminId,
      recipientRole: USER_ROLES.SUPER_ADMIN,
      eventType: 'SYSTEM_TEST',
      category: NOTIFICATION_CATEGORIES.SYSTEM,
      titleKey: 'notifications.events.system_welcome.title',
      bodyKey: 'notifications.events.system_welcome.body',
      dedupeKey: 'admin:1',
    });
    await expect(validAdminDoc.validate()).resolves.toBeUndefined();
  });

  it('enforces strict role-scoped safe deep-link validation on both server and client', () => {
    const cases: Array<[string, (typeof USER_ROLES)[keyof typeof USER_ROLES], boolean]> = [
      ['/shop/billing', USER_ROLES.SHOP_OWNER, true],
      ['/shop/invoices/abc123', USER_ROLES.SHOP_OWNER, true],
      ['/admin/settings', USER_ROLES.SUPER_ADMIN, true],
      ['/employee/deliveries', USER_ROLES.DELIVERY_EMPLOYEE, true],
      ['/customer/bills?tab=invoices', USER_ROLES.CUSTOMER, true],
      // Cross-role rejections
      ['/admin/settings', USER_ROLES.SHOP_OWNER, false],
      ['/shop/billing', USER_ROLES.CUSTOMER, false],
      ['/customer/bills', USER_ROLES.DELIVERY_EMPLOYEE, false],
      ['/shop/customers', USER_ROLES.DELIVERY_EMPLOYEE, false],
      // External / dangerous schemes & traversal
      ['https://evil.example/phish', USER_ROLES.CUSTOMER, false],
      ['http://localhost:3000/customer', USER_ROLES.CUSTOMER, false],
      ['javascript:alert(1)', USER_ROLES.CUSTOMER, false],
      ['data:text/html,hi', USER_ROLES.CUSTOMER, false],
      ['upi://pay?pa=test@upi', USER_ROLES.CUSTOMER, false],
      ['//evil.example/customer', USER_ROLES.CUSTOMER, false],
      ['/customer/../shop/billing', USER_ROLES.CUSTOMER, false],
      ['/customer/%2e%2e/admin', USER_ROLES.CUSTOMER, false],
      ['/customer\\evil', USER_ROLES.CUSTOMER, false],
      ['/customer/bills#frag', USER_ROLES.CUSTOMER, false],
    ];

    for (const [link, role, expected] of cases) {
      expect(isValidSafeDeepLinkForRole(link, role)).toBe(expected);
      expect(isSafeRoleDeepLink(link, role)).toBe(expected);
    }
  });

  it('sanitizes notification params and rejects OTPs, tokens, secrets, coordinates, PII, and oversize payloads', () => {
    const safe = sanitizeNotificationParams({
      invoiceNumber: 'INV-2026-001',
      month: 'Dec 2026',
      count: 3,
      approved: true,
    });
    expect(safe).toEqual({
      invoiceNumber: 'INV-2026-001',
      month: 'Dec 2026',
      count: 3,
      approved: true,
    });

    const forbiddenKeys = [
      'otp',
      'otpCode',
      'password',
      'refreshToken',
      'secret',
      'jwt',
      'pin',
      'upiVpa',
      'bankAccount',
      'lat',
      'latitude',
      'lng',
      'longitude',
      'coordinates',
      'mobile',
      'email',
      'address',
    ];
    for (const key of forbiddenKeys) {
      expect(isForbiddenNotificationParamKey(key)).toBe(true);
      expect(() => sanitizeNotificationParams({ [key]: 'x' })).toThrow(
        /not allowed/i
      );
    }

    expect(() =>
      sanitizeNotificationParams({ bad: { nested: true } })
    ).toThrow();
    expect(() =>
      sanitizeNotificationParams({ bad: Number.POSITIVE_INFINITY })
    ).toThrow();

    // Exceeding 1 KB limit
    const bigParams: Record<string, string> = {};
    for (let i = 0; i < 12; i += 1) {
      bigParams[`field${i}`] = 'a'.repeat(110);
    }
    expect(() => sanitizeNotificationParams(bigParams)).toThrow(/1024 bytes/i);
  });

  it('validates recipient identity, handles duplicate keys idempotently, clamps retention, and respects preferences', async () => {
    env.enableInAppNotifications = true;

    // Cross-tenant recipient mismatch rejected
    vi.spyOn(UserModel, 'exists').mockResolvedValueOnce(null);
    await expect(
      createNotification({
        recipientRole: USER_ROLES.SHOP_OWNER,
        recipientId: ownerId,
        shopId: otherShopId,
        eventType: 'INVOICE_GENERATED',
        category: NOTIFICATION_CATEGORIES.BILLING,
        titleKey: 'notifications.events.invoice_generated.title',
        bodyKey: 'notifications.events.invoice_generated.body',
        dedupeKey: 'cross:1',
      })
    ).rejects.toMatchObject({ statusCode: 404 });

    // Retention clamped to <= 90 days and default 60 days
    vi.spyOn(UserModel, 'exists').mockResolvedValue({ _id: ownerId } as never);
    vi.spyOn(NotificationPreferenceModel, 'findOne').mockReturnValue(
      mockQueryChain(null) as never
    );

    const createdPayloads: Array<Record<string, unknown>> = [];
    vi.spyOn(NotificationModel, 'create').mockImplementation(
      async (doc: unknown) => {
        const record = doc as Record<string, unknown>;
        createdPayloads.push(record);
        return {
          _id: new mongoose.Types.ObjectId(),
          ...record,
        } as never;
      }
    );

    const resDefault = await createNotification({
      recipientRole: USER_ROLES.SHOP_OWNER,
      recipientId: ownerId,
      shopId,
      eventType: 'INVOICE_GENERATED',
      category: NOTIFICATION_CATEGORIES.BILLING,
      titleKey: 'notifications.events.invoice_generated.title',
      bodyKey: 'notifications.events.invoice_generated.body',
      params: { invoiceNumber: 'INV-1', month: 'Dec' },
      priority: NOTIFICATION_PRIORITIES.HIGH,
      deepLink: '/shop/billing',
      dedupeKey: 'inv:default',
    });
    expect(resDefault.created).toBe(true);
    const defaultCreatedAt = createdPayloads[0].createdAt as Date;
    const defaultExpiresAt = createdPayloads[0].expiresAt as Date;
    expect(
      Math.round(
        (defaultExpiresAt.getTime() - defaultCreatedAt.getTime()) /
          (24 * 60 * 60 * 1000)
      )
    ).toBe(NOTIFICATION_DEFAULT_RETENTION_DAYS);

    await createNotification({
      recipientRole: USER_ROLES.SHOP_OWNER,
      recipientId: ownerId,
      shopId,
      eventType: 'INVOICE_GENERATED',
      category: NOTIFICATION_CATEGORIES.BILLING,
      titleKey: 'notifications.events.invoice_generated.title',
      bodyKey: 'notifications.events.invoice_generated.body',
      dedupeKey: 'inv:clamped',
      retentionDays: 365,
    });
    const clampedCreatedAt = createdPayloads[1].createdAt as Date;
    const clampedExpiresAt = createdPayloads[1].expiresAt as Date;
    expect(
      Math.round(
        (clampedExpiresAt.getTime() - clampedCreatedAt.getTime()) /
          (24 * 60 * 60 * 1000)
      )
    ).toBe(NOTIFICATION_MAX_RETENTION_DAYS);

    // Duplicate key error returns duplicate: true without throwing
    vi.spyOn(NotificationModel, 'create').mockRejectedValueOnce({ code: 11000 });
    vi.spyOn(NotificationModel, 'findOne').mockReturnValueOnce(
      mockQueryChain({
        _id: new mongoose.Types.ObjectId(),
        eventType: 'INVOICE_GENERATED',
        category: NOTIFICATION_CATEGORIES.BILLING,
        titleKey: 'notifications.events.invoice_generated.title',
        bodyKey: 'notifications.events.invoice_generated.body',
        params: {},
        priority: NOTIFICATION_PRIORITIES.NORMAL,
        deepLink: '/shop/billing',
        readAt: null,
        createdAt: new Date(),
        expiresAt: new Date(Date.now() + 86_400_000),
      }) as never
    );
    const dupRes = await createNotification({
      recipientRole: USER_ROLES.SHOP_OWNER,
      recipientId: ownerId,
      shopId,
      eventType: 'INVOICE_GENERATED',
      category: NOTIFICATION_CATEGORIES.BILLING,
      titleKey: 'notifications.events.invoice_generated.title',
      bodyKey: 'notifications.events.invoice_generated.body',
      dedupeKey: 'inv:default',
    });
    expect(dupRes.created).toBe(false);
    expect(dupRes.duplicate).toBe(true);

    // Preference opt-out skips non-security events, but SECURITY always delivers
    vi.spyOn(NotificationPreferenceModel, 'findOne').mockReturnValue(
      mockQueryChain({ inAppEnabled: true, categories: { BILLING: false } }) as never
    );
    const skipped = await createNotification({
      recipientRole: USER_ROLES.SHOP_OWNER,
      recipientId: ownerId,
      shopId,
      eventType: 'INVOICE_GENERATED',
      category: NOTIFICATION_CATEGORIES.BILLING,
      titleKey: 'notifications.events.invoice_generated.title',
      bodyKey: 'notifications.events.invoice_generated.body',
      dedupeKey: 'inv:pref_off',
    });
    expect(skipped.skippedByPreference).toBe(true);
    expect(skipped.created).toBe(false);

    vi.spyOn(NotificationModel, 'create').mockResolvedValueOnce({
      _id: new mongoose.Types.ObjectId(),
      shopId,
      recipientType: NOTIFICATION_SUBJECT_TYPES.USER,
      recipientId: ownerId,
      recipientRole: USER_ROLES.SHOP_OWNER,
      eventType: 'PASSWORD_CHANGED',
      category: NOTIFICATION_CATEGORIES.SECURITY,
      titleKey: 'notifications.events.password_changed.title',
      bodyKey: 'notifications.events.password_changed.body',
      params: {},
      priority: NOTIFICATION_PRIORITIES.HIGH,
      deepLink: '/shop/settings',
      dedupeKey: 'sec:1',
      readAt: null,
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + 86_400_000),
    } as never);
    const secRes = await createNotification({
      recipientRole: USER_ROLES.SHOP_OWNER,
      recipientId: ownerId,
      shopId,
      eventType: 'PASSWORD_CHANGED',
      category: NOTIFICATION_CATEGORIES.SECURITY,
      titleKey: 'notifications.events.password_changed.title',
      bodyKey: 'notifications.events.password_changed.body',
      deepLink: '/shop/settings',
      dedupeKey: 'sec:1',
    });
    expect(secRes.created).toBe(true);
  });

  it('serves authenticated notification endpoints across all roles, preserves expired-subscription access, and rejects public creation or tenant overrides', async () => {
    env.enableInAppNotifications = true;
    env.enableCustomerPortal = true;
    mockDbReady();

    vi.spyOn(UserModel, 'findById').mockImplementation((id) => {
      if (String(id) === String(adminId)) {
        return mockQueryChain(
          makeFakeUser(adminId, USER_ROLES.SUPER_ADMIN, null)
        ) as never;
      }
      if (String(id) === String(ownerId)) {
        return mockQueryChain(
          makeFakeUser(ownerId, USER_ROLES.SHOP_OWNER, shopId)
        ) as never;
      }
      if (String(id) === String(empId)) {
        return mockQueryChain(
          makeFakeUser(empId, USER_ROLES.DELIVERY_EMPLOYEE, shopId)
        ) as never;
      }
      return mockQueryChain(null) as never;
    });
    vi.spyOn(CustomerModel, 'findOne').mockReturnValue(
      mockQueryChain({
        _id: custId,
        shopId,
        customerCode: 'C001',
        name: 'Asha Devi',
        mobile: '9876500001',
        status: CUSTOMER_STATUS.ACTIVE,
        portalAccessStatus: CUSTOMER_PORTAL_ACCESS_STATUS.ACTIVE,
        portalMustChangePassword: false,
        portalTokenVersion: 1,
        preferredLocale: 'en-IN',
      }) as never
    );
    vi.spyOn(ShopModel, 'findById').mockReturnValue(
      mockQueryChain(makeFakeShop(shopId)) as never
    );
    vi.spyOn(ShopSubscriptionModel, 'findOne').mockReturnValue(
      mockQueryChain(makeExpiredSubscription(shopId)) as never
    );
    vi.spyOn(PlatformSettingsModel, 'findOne').mockReturnValue(
      mockQueryChain({ gracePeriodDays: 7 }) as never
    );
    vi.spyOn(EmployeeProfileModel, 'findOne').mockReturnValue(
      mockQueryChain({ status: 'ACTIVE', permissions: {} }) as never
    );

    const app = createApiApp();
    const ownerCookie = makeAuthCookie(ownerId, USER_ROLES.SHOP_OWNER, shopId);
    const empCookie = makeAuthCookie(empId, USER_ROLES.DELIVERY_EMPLOYEE, shopId);
    const adminCookie = makeAuthCookie(adminId, USER_ROLES.SUPER_ADMIN, null);
    const custCookie = makeAuthCookie(custId, USER_ROLES.CUSTOMER, shopId);

    // 1. No public creation endpoint exists on any role router
    for (const [base, cookie] of [
      ['/api/admin/notifications', adminCookie],
      ['/api/shop/notifications', ownerCookie],
      ['/api/employee/notifications', empCookie],
      ['/api/customer/notifications', custCookie],
    ] as const) {
      const postRes = await request(app)
        .post(base)
        .set('Origin', env.appUrl)
        .set('X-Requested-With', 'XMLHttpRequest')
        .set('Cookie', cookie)
        .send({ titleKey: 'x', bodyKey: 'y' });
      expect([404, 405], `Unexpected status ${postRes.status} for POST ${base}: ${JSON.stringify(postRes.body)}`).toContain(postRes.status);
    }

    // 2. Reject client-supplied shopId / recipientId overrides (strict Zod)
    const spoofList = await request(app)
      .get(`/api/shop/notifications?shopId=${otherShopId}`)
      .set('Cookie', ownerCookie);
    expect([400, 403]).toContain(spoofList.status);

    const spoofPrefs = await request(app)
      .patch('/api/shop/notifications/preferences')
      .set('Origin', env.appUrl)
      .set('X-Requested-With', 'XMLHttpRequest')
      .set('Cookie', ownerCookie)
      .send({ recipientId: String(adminId), inAppEnabled: false });
    expect(spoofPrefs.status).toBe(400);

    // 3. Expired shop subscription STILL allows reading & managing notifications
    const notif1 = {
      _id: new mongoose.Types.ObjectId(),
      eventType: 'INVOICE_GENERATED',
      category: NOTIFICATION_CATEGORIES.BILLING,
      titleKey: 'notifications.events.invoice_generated.title',
      bodyKey: 'notifications.events.invoice_generated.body',
      params: { invoiceNumber: 'INV-1', month: 'Dec' },
      priority: NOTIFICATION_PRIORITIES.HIGH,
      deepLink: '/shop/billing',
      readAt: null,
      createdAt: new Date('2026-12-20T05:00:00.000Z'),
      expiresAt: new Date(Date.now() + 86_400_000),
    };
    const notif2 = {
      ...notif1,
      _id: new mongoose.Types.ObjectId(),
      createdAt: new Date('2026-12-19T05:00:00.000Z'),
    };
    vi.spyOn(NotificationModel, 'find').mockReturnValue(
      mockQueryChain([notif1, notif2]) as never
    );
    vi.spyOn(NotificationModel, 'countDocuments').mockResolvedValue(2);

    const listRes = await request(app)
      .get('/api/shop/notifications?limit=1')
      .set('Cookie', ownerCookie);
    expect(listRes.status).toBe(200);
    expect(listRes.body?.data?.items).toHaveLength(1);
    expect(listRes.body?.data?.hasMore).toBe(true);
    expect(listRes.body?.data?.nextCursor).toBeTruthy();
    expect(listRes.body?.data?.unreadCount).toBe(2);

    const empCountRes = await request(app)
      .get('/api/employee/notifications/unread-count')
      .set('Cookie', empCookie);
    expect(empCountRes.status).toBe(200);
    expect(empCountRes.body?.data?.unreadCount).toBe(2);

    // 4. Cross-recipient mark-read returns 404 without leaking existence
    const otherNotifId = new mongoose.Types.ObjectId();
    vi.spyOn(NotificationModel, 'findOne').mockReturnValueOnce(
      mockQueryChain(null) as never
    );
    const crossReadRes = await request(app)
      .patch(`/api/shop/notifications/${otherNotifId}/read`)
      .set('Origin', env.appUrl)
      .set('X-Requested-With', 'XMLHttpRequest')
      .set('Cookie', ownerCookie);
    expect(crossReadRes.status).toBe(404);
    expect(crossReadRes.body?.error?.code).toBe('NOTIFICATION_NOT_FOUND');

    // 5. Mark all read scopes strictly to authenticated recipient
    const updateManySpy = vi
      .spyOn(NotificationModel, 'updateMany')
      .mockResolvedValueOnce({ modifiedCount: 2 } as never);
    vi.spyOn(NotificationModel, 'countDocuments').mockResolvedValueOnce(0);
    const readAllRes = await request(app)
      .post('/api/shop/notifications/read-all')
      .set('Origin', env.appUrl)
      .set('X-Requested-With', 'XMLHttpRequest')
      .set('Cookie', ownerCookie)
      .send({});
    expect(readAllRes.status).toBe(200);
    expect(readAllRes.body?.data?.modifiedCount).toBe(2);
    expect(updateManySpy).toHaveBeenCalledWith(
      expect.objectContaining({
        shopId,
        recipientType: NOTIFICATION_SUBJECT_TYPES.USER,
        recipientId: ownerId,
        readAt: null,
      }),
      expect.any(Object)
    );

    // 6. Sparse preferences: GET returns defaults without writing to MongoDB
    const upsertSpy = vi.spyOn(NotificationPreferenceModel, 'findOneAndUpdate');
    vi.spyOn(NotificationPreferenceModel, 'findOne').mockReturnValueOnce(
      mockQueryChain(null) as never
    );
    const getPrefsRes = await request(app)
      .get('/api/customer/notifications/preferences')
      .set('Cookie', custCookie);
    expect(getPrefsRes.status).toBe(200);
    expect(getPrefsRes.body?.data?.inAppEnabled).toBe(true);
    expect(getPrefsRes.body?.data?.updatedAt).toBeNull();
    expect(upsertSpy).not.toHaveBeenCalled();

    // PATCH persists strictly under authenticated subject
    upsertSpy.mockReturnValueOnce(
      mockQueryChain({
        inAppEnabled: true,
        categories: { BILLING: false },
        language: 'hi-IN',
        quietHours: { enabled: true, startHhMm: '22:00', endHhMm: '06:00' },
        updatedAt: new Date(),
      }) as never
    );
    const patchPrefsRes = await request(app)
      .patch('/api/customer/notifications/preferences')
      .set('Origin', env.appUrl)
      .set('X-Requested-With', 'XMLHttpRequest')
      .set('Cookie', custCookie)
      .send({
        categories: { BILLING: false },
        language: 'hi-IN',
        quietHours: { enabled: true, startHhMm: '22:00', endHhMm: '06:00' },
      });
    expect(patchPrefsRes.status).toBe(200);
    expect(patchPrefsRes.body?.data?.categories?.BILLING).toBe(false);
    expect(upsertSpy).toHaveBeenCalledWith(
      { subjectType: NOTIFICATION_SUBJECT_TYPES.CUSTOMER, subjectId: custId },
      expect.any(Object),
      expect.objectContaining({ upsert: true })
    );
  });

  it('maintains 100% EN/HI/TE notification key and placeholder parity', () => {
    const enMap = flattenEntries(notificationsEn as unknown as Record<string, unknown>);
    const hiMap = flattenEntries(notificationsHi as unknown as Record<string, unknown>);
    const teMap = flattenEntries(notificationsTe as unknown as Record<string, unknown>);

    const enKeys = Object.keys(enMap).sort();
    expect(Object.keys(hiMap).sort()).toEqual(enKeys);
    expect(Object.keys(teMap).sort()).toEqual(enKeys);

    for (const key of enKeys) {
      expect(hiMap[key].trim().length).toBeGreaterThan(0);
      expect(teMap[key].trim().length).toBeGreaterThan(0);
      const enVars = extractPlaceholders(enMap[key]);
      expect(extractPlaceholders(hiMap[key])).toEqual(enVars);
      expect(extractPlaceholders(teMap[key])).toEqual(enVars);
    }
  });

  it('enforces safe UI rendering, session-scoped cache keys, and records Phase 9.7.1A decisions in docs', () => {
    const hookSrc = readProjectFile('src/hooks/useNotifications.ts');
    expect(hookSrc).toContain('refetchIntervalInBackground: false');
    expect(hookSrc).toContain('useOnlineStatus');
    expect(hookSrc).toContain('visibilitychange');
    expect(hookSrc).toContain("'notifications', userId ?? 'anon', role ?? 'none'");

    const centerSrc = readProjectFile('src/components/notifications/NotificationCenter.tsx');
    expect(centerSrc).toContain('!user || !inAppNotificationsEnabled');
    expect(centerSrc).toContain('isSafeRoleDeepLink');
    expect(centerSrc).not.toContain('dangerouslySetInnerHTML');

    const prefsSrc = readProjectFile('src/components/notifications/NotificationPreferencesCard.tsx');
    expect(prefsSrc).toContain('!user || !inAppNotificationsEnabled');
    expect(prefsSrc).not.toContain('dangerouslySetInnerHTML');

    const authCtxSrc = readProjectFile('src/features/auth/AuthContext.tsx');
    expect(authCtxSrc).toContain('setInAppNotificationsEnabled(false)');
    expect(authCtxSrc).toContain('queryClient.clear()');

    for (const docPath of [
      'docs/NOTIFICATION_EVENT_MATRIX.md',
      'docs/NOTIFICATION_IMPLEMENTATION_ROADMAP.md',
      'docs/PLAY_STORE_RELEASE_READINESS.md',
      'docs/IN_APP_NOTIFICATION_FOUNDATION.md',
    ]) {
      const content = readProjectFile(docPath).toLowerCase();
      expect(content).toContain('hmac');
      expect(content).toContain('configurable');
      expect(content).toContain('serviceability');
    }
  });
});
