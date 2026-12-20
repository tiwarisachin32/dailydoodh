import fs from 'node:fs';
import path from 'node:path';
import type { Request, Response } from 'express';
import { Types } from 'mongoose';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { env } from '../src/config/env.ts';
import {
  CUSTOMER_PORTAL_ACCESS_STATUS,
  CUSTOMER_STATUS,
  SHOP_STATUS,
  SUBSCRIPTION_STATUS,
  USER_ROLES,
} from '../src/constants/domain.ts';
import {
  authenticate,
  requirePasswordChanged,
  requireRoles,
} from '../src/middleware/auth.ts';
import { AuditLogModel } from '../src/models/AuditLog.ts';
import { CustomerModel } from '../src/models/Customer.ts';
import { PlatformSettingsModel } from '../src/models/PlatformSettings.ts';
import { ShopModel } from '../src/models/Shop.ts';
import { ShopSubscriptionModel } from '../src/models/ShopSubscription.ts';
import {
  changeCustomerPassword,
  enableCustomerPortalAccess,
  getCustomerPortalProfile,
  loginCustomerWithCredentials,
  reactivateCustomerPortalAccess,
  resetCustomerPortalPassword,
  suspendCustomerPortalAccess,
} from '../src/services/customerPortalAuthService.ts';
import { hashPassword, verifyPassword } from '../src/utils/password.ts';
import { signAuthToken } from '../src/utils/jwt.ts';
import {
  customerLoginSchema,
  suspendCustomerPortalSchema,
} from '../src/validators/schemas.ts';

function makeChain<T>(loader: () => T) {
  const exec = () => Promise.resolve(loader());
  const chain: Record<string, any> = {
    select: () => chain,
    sort: () => chain,
    limit: () => chain,
    lean: () => exec(),
    then: (onFulfilled: any, onRejected: any) =>
      exec().then(onFulfilled, onRejected),
  };
  return chain;
}

function makeShop(overrides: Record<string, any> = {}) {
  const id = overrides._id ?? new Types.ObjectId();
  return {
    _id: id,
    shopCode: 'SHOPA',
    shopName: 'Sri Lakshmi Dairy',
    mobile: '9876500000',
    whatsappNumber: '9876500000',
    email: 'owner@lakshmidairy.test',
    address: '12 Main Road',
    locality: 'Indiranagar',
    city: 'Bengaluru',
    state: 'Karnataka',
    postalCode: '560038',
    businessOpeningTime: '05:30',
    businessClosingTime: '20:30',
    status: SHOP_STATUS.ACTIVE,
    timezone: 'Asia/Kolkata',
    currency: 'INR',
    billingCycle: 'MONTHLY',
    enabledModules: {
      homeDelivery: true,
      storePickup: false,
      posSales: false,
    },
    ...overrides,
  };
}

function makeSubscription(
  shopId: Types.ObjectId,
  overrides: Record<string, any> = {}
) {
  const now = Date.now();
  return {
    _id: new Types.ObjectId(),
    shopId,
    status: SUBSCRIPTION_STATUS.ACTIVE,
    trialStartDate: new Date(now - 90 * 86400_000),
    trialEndDate: new Date(now - 30 * 86400_000),
    currentPeriodStart: new Date(now - 10 * 86400_000),
    currentPeriodEnd: new Date(now + 20 * 86400_000),
    graceEndsAt: null,
    billingCycle: 'MONTHLY',
    modules: {
      DELIVERY: {
        moduleCode: 'DELIVERY',
        status: 'ACTIVE',
        accessType: 'PAID',
        validFrom: new Date(now - 10 * 86400_000),
        validUntil: new Date(now + 20 * 86400_000),
      },
    },
    selectedModules: ['DELIVERY'],
    activeModules: ['DELIVERY'],
    ...overrides,
  };
}

function makeCustomerDoc(
  shopId: Types.ObjectId,
  overrides: Record<string, any> = {}
) {
  const doc: Record<string, any> = {
    _id: new Types.ObjectId(),
    shopId,
    customerCode: 'CUST-0001',
    fullName: 'Anita Sharma',
    mobile: '9876543210',
    whatsappNumber: '9876543210',
    email: 'anita@example.test',
    addressLine1: 'Flat 4B, Green Park',
    addressLine2: null,
    flatNumber: '4B',
    buildingName: 'Green Park',
    locality: 'Indiranagar',
    landmark: 'Near Metro',
    city: 'Bengaluru',
    state: 'Karnataka',
    postalCode: '560038',
    preferredShift: 'MORNING',
    customerSince: '2026-01-15',
    status: CUSTOMER_STATUS.ACTIVE,
    portalAccessStatus: CUSTOMER_PORTAL_ACCESS_STATUS.NOT_ENABLED,
    portalPasswordHash: null,
    portalMustChangePassword: false,
    portalTokenVersion: 0,
    portalEnabledAt: null,
    portalEnabledBy: null,
    portalActivatedAt: null,
    portalLastLoginAt: null,
    portalSuspendedAt: null,
    portalSuspendedBy: null,
    portalSuspendedReason: null,
    portalPreferredLocale: 'en-IN',
    createdAt: new Date('2026-01-15T06:00:00Z'),
    updatedAt: new Date('2026-01-15T06:00:00Z'),
    ...overrides,
  };
  doc.save = vi.fn().mockImplementation(async () => doc);
  return doc;
}

function flattenKeys(
  obj: Record<string, any>,
  prefix = ''
): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, val] of Object.entries(obj)) {
    const nextKey = prefix ? `${prefix}.${key}` : key;
    if (val && typeof val === 'object' && !Array.isArray(val)) {
      Object.assign(result, flattenKeys(val, nextKey));
    } else {
      result[nextKey] = String(val);
    }
  }
  return result;
}

function extractPlaceholders(text: string): string[] {
  const matches = text.match(/\{\{[^}]+\}\}/g) ?? [];
  return Array.from(new Set(matches)).sort();
}

function runMiddleware(
  mw: (req: Request, res: Response, next: (err?: any) => void) => any,
  req: Partial<Request>
): Promise<any> {
  return new Promise((resolve) => {
    const headers: Record<string, string> = {};
    const res = {
      setHeader: (k: string, v: string) => {
        headers[k] = v;
      },
    } as unknown as Response;
    mw(req as Request, res, (err?: any) => resolve(err ?? null));
  });
}

describe('Phase 8.15.1 — Customer Authentication and Account Linking', () => {
  const originalEnableCustomerPortal = env.enableCustomerPortal;
  const originalSaltRounds = env.bcryptSaltRounds;

  beforeEach(() => {
    (env as any).bcryptSaltRounds = 4;
    (env as any).enableCustomerPortal = true;
    vi.spyOn(AuditLogModel, 'create').mockResolvedValue({} as any);
    vi.spyOn(PlatformSettingsModel, 'findOne').mockReturnValue(
      makeChain(() => ({ singletonKey: 'GLOBAL', gracePeriodDays: 7 })) as any
    );
  });

  afterEach(() => {
    (env as any).enableCustomerPortal = originalEnableCustomerPortal;
    (env as any).bcryptSaltRounds = originalSaltRounds;
    vi.restoreAllMocks();
  });

  it('defaults ENABLE_CUSTOMER_PORTAL=false in .env.example and blocks portal flows when disabled while allowing emergency suspension', async () => {
    const envExample = fs.readFileSync(
      path.resolve(process.cwd(), '.env.example'),
      'utf8'
    );
    expect(envExample).toContain('ENABLE_CUSTOMER_PORTAL=false');
    expect(envExample).toContain('ENABLE_ADMIN_BOOTSTRAP=false');
    expect(envExample).toContain('ENABLE_STORE_PICKUP_SUBSCRIPTIONS=false');
    expect(envExample).toContain('ENABLE_POS_SALES=false');

    (env as any).enableCustomerPortal = false;

    const shop = makeShop();
    const customer = makeCustomerDoc(shop._id, {
      portalAccessStatus: CUSTOMER_PORTAL_ACCESS_STATUS.ACTIVE,
      portalPasswordHash: await hashPassword('StrongPass@123'),
      portalTokenVersion: 2,
    });
    const actorId = new Types.ObjectId();

    vi.spyOn(ShopModel, 'findById').mockResolvedValue(shop as any);
    vi.spyOn(CustomerModel, 'findOne').mockImplementation(() =>
      makeChain(() => customer) as any
    );
    vi.spyOn(ShopSubscriptionModel, 'findOne').mockReturnValue(
      makeChain(() => makeSubscription(shop._id)) as any
    );

    await expect(
      loginCustomerWithCredentials(shop.shopCode, customer.mobile, 'StrongPass@123')
    ).rejects.toMatchObject({ statusCode: 403, code: 'CUSTOMER_PORTAL_DISABLED' });

    await expect(
      enableCustomerPortalAccess(String(shop._id), String(customer._id), actorId)
    ).rejects.toMatchObject({ statusCode: 403, code: 'CUSTOMER_PORTAL_DISABLED' });

    await expect(
      getCustomerPortalProfile(String(customer._id), String(shop._id))
    ).rejects.toMatchObject({ statusCode: 403, code: 'CUSTOMER_PORTAL_DISABLED' });

    const customerToken = signAuthToken({
      sub: String(customer._id),
      role: USER_ROLES.CUSTOMER,
      shopId: String(shop._id),
      tokenVersion: customer.portalTokenVersion,
    });
    const authErr = await runMiddleware(authenticate, {
      cookies: { [env.cookieName]: customerToken },
    } as Partial<Request>);
    expect(authErr).toMatchObject({
      statusCode: 403,
      code: 'CUSTOMER_PORTAL_DISABLED',
    });

    // Safety kill-switch: Shop Owner can still suspend even when rollout flag is off
    const suspended = await suspendCustomerPortalAccess(
      String(shop._id),
      String(customer._id),
      actorId,
      'Lost phone'
    );
    expect(suspended.portalAccessStatus).toBe(
      CUSTOMER_PORTAL_ACCESS_STATUS.SUSPENDED
    );
    expect(customer.portalTokenVersion).toBe(3);
    expect(customer.portalSuspendedReason).toBe('Lost phone');
  });

  it('validates login and suspension schemas strictly', () => {
    expect(
      customerLoginSchema.safeParse({
        shopCode: 'shopa',
        mobile: '9876543210',
        password: 'TempPassword1!',
      }).success
    ).toBe(true);

    expect(
      customerLoginSchema.safeParse({
        shopCode: 'SHOPA',
        mobile: '9876543210',
        password: 'x',
        extraField: true,
      }).success
    ).toBe(false);

    expect(
      suspendCustomerPortalSchema.safeParse({ reason: 'Account paused' }).success
    ).toBe(true);
    expect(
      suspendCustomerPortalSchema.safeParse({ reason: 'ok', sneaky: 1 }).success
    ).toBe(false);
  });

  it('strips portalPasswordHash from CustomerModel toJSON and toObject outputs', () => {
    const shopId = new Types.ObjectId();
    const modelDoc = new CustomerModel({
      shopId,
      customerCode: 'CUST-9999',
      fullName: 'Privacy Test',
      mobile: '9876543210',
      addressLine1: '10 Park Road',
      city: 'Hyderabad',
      state: 'Telangana',
      preferredShift: 'MORNING',
      customerSince: '2026-04-01',
      status: CUSTOMER_STATUS.ACTIVE,
      portalAccessStatus: CUSTOMER_PORTAL_ACCESS_STATUS.ACTIVATION_PENDING,
      portalPasswordHash: '$2b$10$secretHashMustNeverLeakInSerialization',
      portalMustChangePassword: true,
      portalTokenVersion: 1,
    });

    const json = modelDoc.toJSON() as Record<string, any>;
    const obj = modelDoc.toObject() as Record<string, any>;

    expect(json).not.toHaveProperty('portalPasswordHash');
    expect(json).not.toHaveProperty('__v');
    expect(obj).not.toHaveProperty('portalPasswordHash');
    expect(obj).not.toHaveProperty('__v');
    expect(json.portalAccessStatus).toBe(
      CUSTOMER_PORTAL_ACCESS_STATUS.ACTIVATION_PENDING
    );
  });

  it('enables owner-assisted activation once, blocks duplicate enable and duplicate portal mobile in same shop', async () => {
    const shop = makeShop();
    const ownerId = new Types.ObjectId();
    const customer = makeCustomerDoc(shop._id);
    const sibling = makeCustomerDoc(shop._id, {
      customerCode: 'CUST-0002',
      portalAccessStatus: CUSTOMER_PORTAL_ACCESS_STATUS.ACTIVE,
    });

    vi.spyOn(ShopModel, 'findById').mockResolvedValue(shop as any);
    vi.spyOn(ShopSubscriptionModel, 'findOne').mockReturnValue(
      makeChain(() => makeSubscription(shop._id)) as any
    );

    // Enable fails if another customer in same shop already uses this mobile for portal login
    vi.spyOn(CustomerModel, 'findOne').mockImplementation(((filter: any) => {
      if (filter._id && typeof filter._id === 'object' && '$ne' in filter._id) {
        return makeChain(() => sibling);
      }
      return makeChain(() => customer);
    }) as any);

    await expect(
      enableCustomerPortalAccess(String(shop._id), String(customer._id), ownerId)
    ).rejects.toMatchObject({
      statusCode: 409,
      code: 'PORTAL_MOBILE_ALREADY_LINKED',
    });

    // When no duplicate sibling exists, atomic enable succeeds with hashed temp password
    let enableCalled = false;
    vi.spyOn(CustomerModel, 'findOne').mockImplementation(((filter: any) => {
      if (filter._id && typeof filter._id === 'object' && '$ne' in filter._id) {
        return makeChain(() => null);
      }
      return makeChain(() => customer);
    }) as any);
    vi.spyOn(CustomerModel, 'findOneAndUpdate').mockImplementation((async (
      _filter: any,
      update: any
    ) => {
      if (enableCalled) return null;
      enableCalled = true;
      Object.assign(customer, update.$set);
      customer.portalTokenVersion =
        (customer.portalTokenVersion ?? 0) + (update.$inc?.portalTokenVersion ?? 0);
      return customer;
    }) as any);

    const enabled = await enableCustomerPortalAccess(
      String(shop._id),
      String(customer._id),
      ownerId
    );
    expect(enabled.temporaryPassword.length).toBeGreaterThanOrEqual(8);
    expect(enabled.access.portalAccessStatus).toBe(
      CUSTOMER_PORTAL_ACCESS_STATUS.ACTIVATION_PENDING
    );
    expect(enabled.access.mustChangePassword).toBe(true);
    expect(customer.portalPasswordHash).not.toBe(enabled.temporaryPassword);
    expect(
      await verifyPassword(enabled.temporaryPassword, customer.portalPasswordHash)
    ).toBe(true);
    expect(customer.portalTokenVersion).toBe(1);
    expect(enabled.access).not.toHaveProperty('portalPasswordHash');
    expect(enabled.access).not.toHaveProperty('temporaryPassword');

    // Duplicate enable rejected
    await expect(
      enableCustomerPortalAccess(String(shop._id), String(customer._id), ownerId)
    ).rejects.toMatchObject({
      statusCode: 409,
      code: 'PORTAL_ALREADY_ENABLED',
    });

    // Concurrent enable race hitting Mongo partial unique index E11000 translates cleanly to 409
    const raceCustomer = makeCustomerDoc(shop._id);
    vi.spyOn(CustomerModel, 'findOne').mockImplementation(((filter: any) => {
      if (filter._id && typeof filter._id === 'object' && '$ne' in filter._id) {
        return makeChain(() => null);
      }
      return makeChain(() => raceCustomer);
    }) as any);
    vi.spyOn(CustomerModel, 'findOneAndUpdate').mockRejectedValue({ code: 11000 });
    await expect(
      enableCustomerPortalAccess(String(shop._id), String(raceCustomer._id), ownerId)
    ).rejects.toMatchObject({
      statusCode: 409,
      code: 'PORTAL_MOBILE_ALREADY_LINKED',
    });
  });

  it('defines database-enforced partial unique index per shop for enabled portal mobiles and blocks inactive customers across all auth paths', async () => {
    const indexes = CustomerModel.schema.indexes();
    const portalUniqueIdx = indexes.find(
      ([fields, opts]) =>
        fields.shopId === 1 &&
        fields.mobile === 1 &&
        opts?.unique === true &&
        opts?.name === 'unique_enabled_portal_mobile_per_shop'
    );
    expect(portalUniqueIdx).toBeDefined();
    expect(portalUniqueIdx?.[1]?.partialFilterExpression).toEqual({
      portalAccessStatus: {
        $in: [
          CUSTOMER_PORTAL_ACCESS_STATUS.ACTIVATION_PENDING,
          CUSTOMER_PORTAL_ACCESS_STATUS.ACTIVE,
          CUSTOMER_PORTAL_ACCESS_STATUS.SUSPENDED,
        ],
      },
    });

    // Inactive customer blocked on login, authenticate, reset, and reactivate
    const shop = makeShop();
    const ownerId = new Types.ObjectId();
    const inactiveCustomer = makeCustomerDoc(shop._id, {
      status: CUSTOMER_STATUS.INACTIVE,
      portalAccessStatus: CUSTOMER_PORTAL_ACCESS_STATUS.ACTIVE,
      portalPasswordHash: await hashPassword('ValidPass@123'),
      portalTokenVersion: 2,
    });
    vi.spyOn(ShopModel, 'findOne').mockResolvedValue(shop as any);
    vi.spyOn(ShopModel, 'findById').mockResolvedValue(shop as any);
    vi.spyOn(CustomerModel, 'findOne').mockImplementation(() =>
      makeChain(() => inactiveCustomer) as any
    );
    vi.spyOn(ShopSubscriptionModel, 'findOne').mockReturnValue(
      makeChain(() => makeSubscription(shop._id)) as any
    );

    await expect(
      loginCustomerWithCredentials(shop.shopCode, inactiveCustomer.mobile, 'ValidPass@123')
    ).rejects.toMatchObject({ statusCode: 403, code: 'CUSTOMER_INACTIVE' });

    const token = signAuthToken({
      sub: String(inactiveCustomer._id),
      role: USER_ROLES.CUSTOMER,
      shopId: String(shop._id),
      tokenVersion: inactiveCustomer.portalTokenVersion,
    });
    expect(
      await runMiddleware(authenticate, {
        cookies: { [env.cookieName]: token },
      } as Partial<Request>)
    ).toMatchObject({ statusCode: 403, code: 'CUSTOMER_INACTIVE' });

    await expect(
      resetCustomerPortalPassword(
        String(shop._id),
        String(inactiveCustomer._id),
        ownerId
      )
    ).rejects.toMatchObject({ statusCode: 400, code: 'CUSTOMER_INACTIVE' });

    inactiveCustomer.portalAccessStatus = CUSTOMER_PORTAL_ACCESS_STATUS.SUSPENDED;
    await expect(
      reactivateCustomerPortalAccess(
        String(shop._id),
        String(inactiveCustomer._id),
        ownerId
      )
    ).rejects.toMatchObject({ statusCode: 400, code: 'CUSTOMER_INACTIVE' });

    // Customer CSV export must never expose portal credentials or hashes
    const csvSource = fs.readFileSync(
      path.resolve(process.cwd(), 'server/src/services/customerService.ts'),
      'utf8'
    );
    const exportSection = csvSource.slice(csvSource.indexOf('export async function exportCustomersCsv'));
    expect(exportSection).not.toContain('portalPasswordHash');
    expect(exportSection).not.toContain('temporaryPassword');
  });

  it('handles reset password, suspend, and reactivate while revoking sessions and preserving customer data', async () => {
    const shop = makeShop();
    const ownerId = new Types.ObjectId();
    const customer = makeCustomerDoc(shop._id, {
      fullName: 'Preserved Name',
      addressLine1: 'Preserved Address',
      portalAccessStatus: CUSTOMER_PORTAL_ACCESS_STATUS.ACTIVE,
      portalPasswordHash: await hashPassword('OldStrong@123'),
      portalMustChangePassword: false,
      portalTokenVersion: 1,
    });

    vi.spyOn(ShopModel, 'findById').mockResolvedValue(shop as any);
    vi.spyOn(ShopSubscriptionModel, 'findOne').mockReturnValue(
      makeChain(() => makeSubscription(shop._id)) as any
    );
    vi.spyOn(CustomerModel, 'findOne').mockImplementation(() =>
      makeChain(() => customer) as any
    );

    const reset = await resetCustomerPortalPassword(
      String(shop._id),
      String(customer._id),
      ownerId
    );
    expect(customer.portalTokenVersion).toBe(2);
    expect(customer.portalMustChangePassword).toBe(true);
    expect(reset.access.portalAccessStatus).toBe(
      CUSTOMER_PORTAL_ACCESS_STATUS.ACTIVATION_PENDING
    );
    expect(
      await verifyPassword(reset.temporaryPassword, customer.portalPasswordHash)
    ).toBe(true);

    const suspended = await suspendCustomerPortalAccess(
      String(shop._id),
      String(customer._id),
      ownerId,
      'Requested pause'
    );
    expect(suspended.portalAccessStatus).toBe(
      CUSTOMER_PORTAL_ACCESS_STATUS.SUSPENDED
    );
    expect(customer.portalTokenVersion).toBe(3);
    // Customer identity & records remain completely intact
    expect(customer.fullName).toBe('Preserved Name');
    expect(customer.addressLine1).toBe('Preserved Address');
    expect(customer.status).toBe(CUSTOMER_STATUS.ACTIVE);

    const reactivated = await reactivateCustomerPortalAccess(
      String(shop._id),
      String(customer._id),
      ownerId
    );
    // Since portalMustChangePassword was true, reactivation returns to ACTIVATION_PENDING
    expect(reactivated.portalAccessStatus).toBe(
      CUSTOMER_PORTAL_ACCESS_STATUS.ACTIVATION_PENDING
    );
    expect(customer.portalTokenVersion).toBe(4);
    expect(customer.portalSuspendedReason).toBeNull();
  });

  it('enforces multi-shop isolation and generic 401 errors on unknown shop, missing/not-enabled customer, or wrong password', async () => {
    const shopA = makeShop({ shopCode: 'SHOPA', shopName: 'Shop Alpha' });
    const shopB = makeShop({ shopCode: 'SHOPB', shopName: 'Shop Beta' });
    const passwordHashA = await hashPassword('AlphaPass@123');
    const passwordHashB = await hashPassword('BetaPass@123');
    const sharedMobile = '9876543210';

    const customerA = makeCustomerDoc(shopA._id, {
      customerCode: 'A-001',
      mobile: sharedMobile,
      portalAccessStatus: CUSTOMER_PORTAL_ACCESS_STATUS.ACTIVE,
      portalPasswordHash: passwordHashA,
      portalTokenVersion: 1,
    });
    const customerB = makeCustomerDoc(shopB._id, {
      customerCode: 'B-001',
      mobile: sharedMobile,
      portalAccessStatus: CUSTOMER_PORTAL_ACCESS_STATUS.ACTIVE,
      portalPasswordHash: passwordHashB,
      portalTokenVersion: 5,
    });
    const notEnabledCustomer = makeCustomerDoc(shopA._id, {
      customerCode: 'A-002',
      mobile: '9876500099',
      portalAccessStatus: CUSTOMER_PORTAL_ACCESS_STATUS.NOT_ENABLED,
      portalPasswordHash: null,
    });

    const shops = [shopA, shopB];
    const customers = [customerA, customerB, notEnabledCustomer];

    vi.spyOn(ShopModel, 'findOne').mockImplementation(
      ((filter: any) =>
        Promise.resolve(
          shops.find((s) => s.shopCode === filter.shopCode) ?? null
        )) as any
    );
    vi.spyOn(CustomerModel, 'findOne').mockImplementation(((filter: any) =>
      makeChain(() => {
        return (
          customers.find((c) => {
            if (String(c.shopId) !== String(filter.shopId)) return false;
            if (filter.mobile && c.mobile !== filter.mobile) return false;
            if (filter.portalAccessStatus?.$in) {
              return filter.portalAccessStatus.$in.includes(c.portalAccessStatus);
            }
            return true;
          }) ?? null
        );
      })) as any);
    vi.spyOn(ShopSubscriptionModel, 'findOne').mockImplementation(((filter: any) =>
      makeChain(() => makeSubscription(filter.shopId))) as any);

    // Same mobile authenticates cleanly to Shop A vs Shop B independently
    const loginA = await loginCustomerWithCredentials(
      'shopa',
      sharedMobile,
      'AlphaPass@123'
    );
    expect(loginA.user.shopId).toBe(String(shopA._id));
    expect(loginA.user.customerCode).toBe('A-001');

    const loginB = await loginCustomerWithCredentials(
      'SHOPB',
      sharedMobile,
      'BetaPass@123'
    );
    expect(loginB.user.shopId).toBe(String(shopB._id));
    expect(loginB.user.customerCode).toBe('B-001');

    // Cross-shop password mismatch returns identical generic 401
    await expect(
      loginCustomerWithCredentials('SHOPA', sharedMobile, 'BetaPass@123')
    ).rejects.toMatchObject({ statusCode: 401, code: 'INVALID_CREDENTIALS' });

    // Unknown shop code, unknown mobile, and not-enabled account all return identical generic 401
    await expect(
      loginCustomerWithCredentials('NOPE99', sharedMobile, 'AlphaPass@123')
    ).rejects.toMatchObject({ statusCode: 401, code: 'INVALID_CREDENTIALS' });
    await expect(
      loginCustomerWithCredentials('SHOPA', '9000000001', 'AlphaPass@123')
    ).rejects.toMatchObject({ statusCode: 401, code: 'INVALID_CREDENTIALS' });
    await expect(
      loginCustomerWithCredentials('SHOPA', '9876500099', 'AlphaPass@123')
    ).rejects.toMatchObject({ statusCode: 401, code: 'INVALID_CREDENTIALS' });
  });

  it('completes mandatory first-login password change, transitions to ACTIVE, and invalidates old tokens', async () => {
    const shop = makeShop();
    const tempPass = 'TempPass@99';
    const customer = makeCustomerDoc(shop._id, {
      portalAccessStatus: CUSTOMER_PORTAL_ACCESS_STATUS.ACTIVATION_PENDING,
      portalPasswordHash: await hashPassword(tempPass),
      portalMustChangePassword: true,
      portalTokenVersion: 1,
    });

    vi.spyOn(ShopModel, 'findById').mockResolvedValue(shop as any);
    vi.spyOn(ShopSubscriptionModel, 'findOne').mockReturnValue(
      makeChain(() => makeSubscription(shop._id)) as any
    );
    vi.spyOn(CustomerModel, 'findOne').mockImplementation(() =>
      makeChain(() => customer) as any
    );

    const oldToken = signAuthToken({
      sub: String(customer._id),
      role: USER_ROLES.CUSTOMER,
      shopId: String(shop._id),
      tokenVersion: 1,
    });

    // Must-change-password gate blocks portal endpoints before change
    const reqPending: Partial<Request> = {
      cookies: { [env.cookieName]: oldToken },
    };
    expect(await runMiddleware(authenticate, reqPending)).toBeNull();
    expect(await runMiddleware(requirePasswordChanged, reqPending)).toMatchObject({
      statusCode: 403,
      code: 'PASSWORD_CHANGE_REQUIRED',
    });

    const changed = await changeCustomerPassword(
      String(customer._id),
      String(shop._id),
      tempPass,
      'MyNewStrong@2026'
    );
    expect(changed.user.portalAccessStatus).toBe(
      CUSTOMER_PORTAL_ACCESS_STATUS.ACTIVE
    );
    expect(changed.user.mustChangePassword).toBe(false);
    expect(customer.portalActivatedAt).toBeInstanceOf(Date);
    expect(customer.portalTokenVersion).toBe(2);

    // Old token is now rejected because portalTokenVersion bumped
    const staleErr = await runMiddleware(authenticate, {
      cookies: { [env.cookieName]: oldToken },
    } as Partial<Request>);
    expect(staleErr).toMatchObject({
      statusCode: 401,
      code: 'SESSION_INVALIDATED',
    });

    // New token passes authenticate + requirePasswordChanged + requireRoles(CUSTOMER)
    const reqFresh: Partial<Request> = {
      cookies: { [env.cookieName]: changed.token },
    };
    expect(await runMiddleware(authenticate, reqFresh)).toBeNull();
    expect(await runMiddleware(requirePasswordChanged, reqFresh)).toBeNull();
    expect(await runMiddleware(requireRoles(USER_ROLES.CUSTOMER), reqFresh)).toBeNull();

    // Role isolation: CUSTOMER is strictly denied staff/admin roles
    expect(
      await runMiddleware(requireRoles(USER_ROLES.SUPER_ADMIN), reqFresh)
    ).toMatchObject({ statusCode: 403, code: 'FORBIDDEN_ROLE' });
    expect(
      await runMiddleware(requireRoles(USER_ROLES.SHOP_OWNER), reqFresh)
    ).toMatchObject({ statusCode: 403, code: 'FORBIDDEN_ROLE' });
    expect(
      await runMiddleware(requireRoles(USER_ROLES.DELIVERY_EMPLOYEE), reqFresh)
    ).toMatchObject({ statusCode: 403, code: 'FORBIDDEN_ROLE' });
    // Staff principal is strictly denied CUSTOMER role
    const staffReq = {
      auth: { user: { role: USER_ROLES.SHOP_OWNER }, shop },
    } as unknown as Partial<Request>;
    expect(
      await runMiddleware(requireRoles(USER_ROLES.CUSTOMER), staffReq)
    ).toMatchObject({ statusCode: 403, code: 'FORBIDDEN_ROLE' });
  });

  it('allows read-only customer profile access during an expired shop subscription with zero mutation permissions', async () => {
    const shop = makeShop();
    const customer = makeCustomerDoc(shop._id, {
      portalAccessStatus: CUSTOMER_PORTAL_ACCESS_STATUS.ACTIVE,
      portalPasswordHash: await hashPassword('StrongPass@123'),
    });
    const now = Date.now();
    const expiredSub = makeSubscription(shop._id, {
      status: SUBSCRIPTION_STATUS.EXPIRED,
      currentPeriodStart: new Date(now - 60 * 86400_000),
      currentPeriodEnd: new Date(now - 30 * 86400_000),
      graceEndsAt: new Date(now - 23 * 86400_000),
      modules: {
        DELIVERY: {
          moduleCode: 'DELIVERY',
          status: 'EXPIRED',
          accessType: 'PAID',
          validFrom: new Date(now - 60 * 86400_000),
          validUntil: new Date(now - 30 * 86400_000),
        },
      },
      activeModules: [],
    });

    vi.spyOn(ShopModel, 'findById').mockResolvedValue(shop as any);
    vi.spyOn(CustomerModel, 'findOne').mockImplementation(() =>
      makeChain(() => customer) as any
    );
    vi.spyOn(ShopSubscriptionModel, 'findOne').mockReturnValue(
      makeChain(() => expiredSub) as any
    );

    const profile = await getCustomerPortalProfile(
      String(customer._id),
      String(shop._id)
    );
    expect(profile.customer.customerCode).toBe(customer.customerCode);
    expect(profile.shop.shopCode).toBe(shop.shopCode);
    expect(profile.subscriptionState.isReadOnly).toBe(true);
    expect(profile.permissions.canModifyOrders).toBe(false);
    expect(profile.permissions.canSubmitPayments).toBe(false);
    expect(profile.permissions.readOnlyHistoricalAccess).toBe(true);
    expect(profile.customer).not.toHaveProperty('portalPasswordHash');
  });

  it('maintains 100% EN / HI / TE key and placeholder parity for Phase 8.15.1 namespaces and docs exist', async () => {
    const repoRoot = path.resolve(process.cwd());
    expect(
      fs.existsSync(path.join(repoRoot, 'docs/CUSTOMER_AUTHENTICATION.md'))
    ).toBe(true);

    const namespaces = ['nav.ts', 'auth.ts', 'shopSections/customers.ts'];
    for (const rel of namespaces) {
      const enMod = await import(
        path.join(repoRoot, 'src/i18n/locales/en-IN', rel)
      );
      const hiMod = await import(
        path.join(repoRoot, 'src/i18n/locales/hi-IN', rel)
      );
      const teMod = await import(
        path.join(repoRoot, 'src/i18n/locales/te-IN', rel)
      );

      const enFlat = flattenKeys(enMod.default);
      const hiFlat = flattenKeys(hiMod.default);
      const teFlat = flattenKeys(teMod.default);

      const enKeys = Object.keys(enFlat).sort();
      expect(Object.keys(hiFlat).sort(), `${rel} hi-IN keys`).toEqual(enKeys);
      expect(Object.keys(teFlat).sort(), `${rel} te-IN keys`).toEqual(enKeys);

      for (const k of enKeys) {
        const expectedVars = extractPlaceholders(enFlat[k]);
        expect(
          extractPlaceholders(hiFlat[k]),
          `${rel} hi-IN vars for ${k}`
        ).toEqual(expectedVars);
        expect(
          extractPlaceholders(teFlat[k]),
          `${rel} te-IN vars for ${k}`
        ).toEqual(expectedVars);
      }
    }
  });
});
