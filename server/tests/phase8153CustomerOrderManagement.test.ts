import fs from 'node:fs';
import path from 'node:path';
import type { Request, Response } from 'express';
import { Types } from 'mongoose';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { env } from '../src/config/env.ts';
import {
  CUSTOMER_DELIVERY_EXCEPTION_TYPES,
  CUSTOMER_MILK_REQUEST_STATUS,
  CUSTOMER_MILK_REQUEST_TYPES,
  CUSTOMER_PORTAL_ACCESS_STATUS,
  CUSTOMER_STATUS,
  CUSTOMER_SUBSCRIPTION_STATUS,
  DELIVERY_BILLING_LOCK_STATUS,
  DELIVERY_ITEM_STATUS,
  EXCEPTION_APPLICABLE_SHIFTS,
  OPERATIONAL_EXCEPTION_STATUS,
  PICKUP_ITEM_STATUS,
  PRODUCT_BASE_UNITS,
  PRODUCT_CATEGORIES,
  PRODUCT_DISPLAY_UNITS,
  PRODUCT_PRICE_STATUS,
  PRODUCT_STATUS,
  SHOP_STATUS,
  SUBSCRIPTION_DELIVERY_SHIFTS,
  SUBSCRIPTION_FREQUENCIES,
  SUBSCRIPTION_FULFILMENT_MODES,
  SUBSCRIPTION_PRICING_MODES,
  SUBSCRIPTION_STATUS,
  USER_ROLES,
} from '../src/constants/domain.ts';
import {
  handleCancelCustomerMilkRequest,
  handleListCustomerMilkRequests,
  handlePreviewCustomerMilkRequest,
  handleSubmitCustomerMilkRequest,
} from '../src/controllers/customerPortalController.ts';
import { AuditLogModel } from '../src/models/AuditLog.ts';
import { CustomerModel } from '../src/models/Customer.ts';
import { CustomerDeliveryExceptionModel } from '../src/models/CustomerDeliveryException.ts';
import { CustomerMilkRequestModel } from '../src/models/CustomerMilkRequest.ts';
import { CustomerSubscriptionModel } from '../src/models/CustomerSubscription.ts';
import { CustomerSubscriptionRevisionModel } from '../src/models/CustomerSubscriptionRevision.ts';
import { DeliveryItemModel } from '../src/models/DeliveryItem.ts';
import { PlatformSettingsModel } from '../src/models/PlatformSettings.ts';
import { ProductModel } from '../src/models/Product.ts';
import { ProductPriceModel } from '../src/models/ProductPrice.ts';
import { ShopModel } from '../src/models/Shop.ts';
import { ShopHolidayModel } from '../src/models/ShopHoliday.ts';
import { ShopSubscriptionModel } from '../src/models/ShopSubscription.ts';
import {
  cancelCustomerMilkRequest,
  getCustomerMilkRequestOptions,
  listCustomerMilkRequests,
  previewCustomerMilkRequest,
  submitCustomerMilkRequest,
} from '../src/services/customerMilkRequestService.ts';
import {
  addDaysToBusinessDate,
  getIstBusinessDateString,
} from '../src/utils/dateTime.ts';
import {
  customerMilkRequestListQuerySchema,
  customerMilkRequestSubmitSchema,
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

function makeFixture(options?: {
  subscriptionStatus?: string;
  customerStatus?: string;
  shopStatus?: string;
}) {
  const todayIst = getIstBusinessDateString();
  const tomorrowIst = addDaysToBusinessDate(todayIst, 1);
  const plus2 = addDaysToBusinessDate(todayIst, 2);
  const plus3 = addDaysToBusinessDate(todayIst, 3);
  const plus5 = addDaysToBusinessDate(todayIst, 5);
  const plus6 = addDaysToBusinessDate(todayIst, 6);
  const plus10 = addDaysToBusinessDate(todayIst, 10);
  const yesterdayIst = addDaysToBusinessDate(todayIst, -1);

  const shopId = new Types.ObjectId();
  const otherShopId = new Types.ObjectId();
  const customerId = new Types.ObjectId();
  const otherCustomerId = new Types.ObjectId();
  const cowMilkId = new Types.ObjectId();
  const curdId = new Types.ObjectId();
  const subMorningId = new Types.ObjectId();
  const subOtherCustomerId = new Types.ObjectId();
  const vacationId = new Types.ObjectId();
  const now = Date.now();
  const subStatus = options?.subscriptionStatus ?? SUBSCRIPTION_STATUS.ACTIVE;
  const isExpired = subStatus === SUBSCRIPTION_STATUS.EXPIRED;

  const shop = {
    _id: shopId,
    shopCode: 'SHP01',
    shopName: 'Fresh Dairy House',
    status: options?.shopStatus ?? SHOP_STATUS.ACTIVE,
    timezone: 'Asia/Kolkata',
    currency: 'INR',
    billingCycle: 'MONTHLY',
    enabledModules: {
      homeDelivery: true,
      storePickup: true,
      posSales: false,
    },
  };

  const shopSubscription = {
    _id: new Types.ObjectId(),
    shopId,
    status: subStatus,
    trialStartDate: new Date(now - 90 * 86400_000),
    trialEndDate: new Date(now - 60 * 86400_000),
    currentPeriodStart: new Date(now - 40 * 86400_000),
    currentPeriodEnd: isExpired
      ? new Date(now - 10 * 86400_000)
      : new Date(now + 20 * 86400_000),
    graceEndsAt: isExpired ? new Date(now - 2 * 86400_000) : null,
    billingCycle: 'MONTHLY',
    modules: {
      DELIVERY: {
        moduleCode: 'DELIVERY',
        status: 'ACTIVE',
        accessType: 'PAID',
        validFrom: new Date(now - 40 * 86400_000),
        validUntil: isExpired
          ? new Date(now - 10 * 86400_000)
          : new Date(now + 20 * 86400_000),
      },
    },
    selectedModules: ['DELIVERY'],
    activeModules: ['DELIVERY'],
  };

  const customer = {
    _id: customerId,
    shopId,
    customerCode: 'CUST-0001',
    fullName: 'Meera Nair',
    status: options?.customerStatus ?? CUSTOMER_STATUS.ACTIVE,
    preferredShift: 'MORNING',
    portalAccessStatus: CUSTOMER_PORTAL_ACCESS_STATUS.ACTIVE,
  };

  const products = [
    {
      _id: cowMilkId,
      shopId,
      name: 'Cow Milk',
      category: PRODUCT_CATEGORIES.MILK,
      baseUnit: PRODUCT_BASE_UNITS.ML,
      displayUnit: PRODUCT_DISPLAY_UNITS.LITRE,
      minimumQuantityBase: 500,
      quantityStepBase: 250,
      status: PRODUCT_STATUS.ACTIVE,
      availableForSubscriptions: true,
    },
    {
      _id: curdId,
      shopId,
      name: 'Fresh Curd',
      category: PRODUCT_CATEGORIES.CURD,
      baseUnit: PRODUCT_BASE_UNITS.GRAM,
      displayUnit: PRODUCT_DISPLAY_UNITS.GRAM,
      minimumQuantityBase: 250,
      quantityStepBase: 250,
      status: PRODUCT_STATUS.ACTIVE,
      availableForSubscriptions: true,
    },
  ];

  const prices = [
    {
      _id: new Types.ObjectId(),
      shopId,
      productId: cowMilkId,
      pricePaise: 6000, // ₹60 / L
      pricingQuantityBase: 1000,
      effectiveFromDate: '2025-01-01',
      effectiveToDateExclusive: null,
      status: PRODUCT_PRICE_STATUS.ACTIVE,
    },
    {
      _id: new Types.ObjectId(),
      shopId,
      productId: curdId,
      pricePaise: 8000, // ₹80 / kg
      pricingQuantityBase: 1000,
      effectiveFromDate: '2025-01-01',
      effectiveToDateExclusive: null,
      status: PRODUCT_PRICE_STATUS.ACTIVE,
    },
  ];

  const subscriptions = [
    {
      _id: subMorningId,
      shopId,
      customerId,
      subscriptionCode: 'SUB-001',
      productId: cowMilkId,
      deliveryShift: SUBSCRIPTION_DELIVERY_SHIFTS.MORNING,
      fulfilmentMode: SUBSCRIPTION_FULFILMENT_MODES.HOME_DELIVERY,
      status: CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE,
    },
    {
      _id: subOtherCustomerId,
      shopId,
      customerId: otherCustomerId,
      subscriptionCode: 'SUB-OTHER',
      productId: cowMilkId,
      deliveryShift: SUBSCRIPTION_DELIVERY_SHIFTS.MORNING,
      fulfilmentMode: SUBSCRIPTION_FULFILMENT_MODES.HOME_DELIVERY,
      status: CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE,
    },
  ];

  const revisions = [
    {
      _id: new Types.ObjectId(),
      shopId,
      customerId,
      subscriptionId: subMorningId,
      revisionNumber: 1,
      effectiveFromDate: '2025-01-01',
      effectiveToDateExclusive: null,
      lifecycleStatus: CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE,
      quantityBase: 1000,
      frequency: SUBSCRIPTION_FREQUENCIES.DAILY,
      selectedWeekdays: [],
      intervalDays: null,
      recurrenceAnchorDate: '2025-01-01',
      deliveryShift: SUBSCRIPTION_DELIVERY_SHIFTS.MORNING,
      pricingMode: SUBSCRIPTION_PRICING_MODES.STANDARD_RATE,
      fixedPricePaise: null,
      fixedPricingQuantityBase: null,
    },
  ];

  const deliveryItems: any[] = [];
  const exceptions: any[] = [
    {
      _id: vacationId,
      shopId,
      customerId,
      exceptionType: CUSTOMER_DELIVERY_EXCEPTION_TYPES.VACATION,
      status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
      startDate: plus5,
      endDateInclusive: plus10,
      applicableShift: EXCEPTION_APPLICABLE_SHIFTS.ALL_SHIFTS,
    },
  ];
  const holidays: any[] = [];
  const requests: any[] = [];
  const auditLogs: any[] = [];

  return {
    todayIst,
    tomorrowIst,
    plus2,
    plus3,
    plus5,
    plus6,
    plus10,
    yesterdayIst,
    shopId,
    otherShopId,
    customerId,
    otherCustomerId,
    cowMilkId,
    curdId,
    subMorningId,
    subOtherCustomerId,
    vacationId,
    shop,
    shopSubscription,
    customer,
    products,
    prices,
    subscriptions,
    revisions,
    deliveryItems,
    exceptions,
    holidays,
    requests,
    auditLogs,
  };
}

function matchesFilter(doc: any, filter: Record<string, any> = {}): boolean {
  for (const [k, v] of Object.entries(filter)) {
    const val = doc[k];
    if (v && typeof v === 'object' && !(v instanceof Types.ObjectId) && !Array.isArray(v)) {
      if ('$in' in v) {
        const list = (v.$in as any[]).map((x) => String(x));
        if (!list.includes(String(val))) return false;
        continue;
      }
      if ('$lte' in v && !(val <= v.$lte)) return false;
      if ('$gte' in v && !(val >= v.$gte)) return false;
      continue;
    }
    if (String(val ?? '') !== String(v ?? '')) return false;
  }
  return true;
}

function wireMocks(f: ReturnType<typeof makeFixture>) {
  vi.spyOn(PlatformSettingsModel, 'findOne').mockImplementation(() =>
    makeChain(() => ({
      key: 'default',
      featureFlags: { enableCustomerPortal: true },
    })) as any
  );
  vi.spyOn(ShopSubscriptionModel, 'findOne').mockImplementation((q: any) =>
    makeChain(() =>
      String(q?.shopId) === String(f.shopId) ? f.shopSubscription : null
    ) as any
  );
  vi.spyOn(ShopModel, 'findById').mockImplementation((id: any) =>
    makeChain(() => (String(id) === String(f.shopId) ? f.shop : null)) as any
  );
  vi.spyOn(CustomerModel, 'findOne').mockImplementation((q: any) =>
    makeChain(() =>
      matchesFilter(f.customer, q) ? f.customer : null
    ) as any
  );
  vi.spyOn(ProductModel, 'findOne').mockImplementation((q: any) =>
    makeChain(() => f.products.find((p) => matchesFilter(p, q)) ?? null) as any
  );
  vi.spyOn(ProductModel, 'find').mockImplementation((q: any) =>
    makeChain(() => f.products.filter((p) => matchesFilter(p, q))) as any
  );
  vi.spyOn(ProductPriceModel, 'find').mockImplementation((q: any) =>
    makeChain(() => f.prices.filter((p) => matchesFilter(p, q))) as any
  );
  vi.spyOn(CustomerSubscriptionModel, 'findOne').mockImplementation((q: any) =>
    makeChain(
      () => f.subscriptions.find((s) => matchesFilter(s, q)) ?? null
    ) as any
  );
  vi.spyOn(CustomerSubscriptionModel, 'find').mockImplementation((q: any) =>
    makeChain(() => f.subscriptions.filter((s) => matchesFilter(s, q))) as any
  );
  vi.spyOn(CustomerSubscriptionRevisionModel, 'find').mockImplementation(
    (q: any) =>
      makeChain(() => f.revisions.filter((r) => matchesFilter(r, q))) as any
  );
  vi.spyOn(DeliveryItemModel, 'find').mockImplementation((q: any) =>
    makeChain(() => f.deliveryItems.filter((d) => matchesFilter(d, q))) as any
  );
  vi.spyOn(CustomerDeliveryExceptionModel, 'find').mockImplementation(
    (q: any) =>
      makeChain(() => f.exceptions.filter((e) => matchesFilter(e, q))) as any
  );
  vi.spyOn(CustomerDeliveryExceptionModel, 'findOne').mockImplementation(
    (q: any) =>
      makeChain(
        () => f.exceptions.find((e) => matchesFilter(e, q)) ?? null
      ) as any
  );
  vi.spyOn(ShopHolidayModel, 'find').mockImplementation((q: any) =>
    makeChain(() => f.holidays.filter((h) => matchesFilter(h, q))) as any
  );

  vi.spyOn(CustomerMilkRequestModel, 'find').mockImplementation((q: any) =>
    makeChain(() => f.requests.filter((r) => matchesFilter(r, q))) as any
  );
  vi.spyOn(CustomerMilkRequestModel, 'findOne').mockImplementation((q: any) => {
    const found = f.requests.find((r) => matchesFilter(r, q)) ?? null;
    if (found && !found.save) {
      found.save = async () => found;
    }
    return makeChain(() => found) as any;
  });
  vi.spyOn(CustomerMilkRequestModel, 'create').mockImplementation(
    async (doc: any) => {
      if (
        doc.idempotencyKey &&
        f.requests.some(
          (r) =>
            String(r.shopId) === String(doc.shopId) &&
            String(r.customerId) === String(doc.customerId) &&
            r.idempotencyKey === doc.idempotencyKey
        )
      ) {
        const dup: any = new Error('E11000 duplicate key');
        dup.code = 11000;
        throw dup;
      }
      const created = {
        ...doc,
        _id: new Types.ObjectId(),
        createdAt: new Date(),
        updatedAt: new Date(),
        save: async function () {
          return this;
        },
      };
      f.requests.push(created);
      return created as any;
    }
  );
  vi.spyOn(AuditLogModel, 'create').mockImplementation(async (doc: any) => {
    f.auditLogs.push(doc);
    return doc as any;
  });
}

describe('Phase 8.15.3 — Customer Milk Order Management', () => {
  const originalPortalFlag = env.enableCustomerPortal;

  beforeEach(() => {
    (env as any).enableCustomerPortal = true;
  });

  afterEach(() => {
    (env as any).enableCustomerPortal = originalPortalFlag;
    vi.restoreAllMocks();
  });

  it('blocks request endpoints when ENABLE_CUSTOMER_PORTAL is false', async () => {
    (env as any).enableCustomerPortal = false;
    const f = makeFixture();
    wireMocks(f);

    await expect(
      listCustomerMilkRequests(String(f.customerId), String(f.shopId))
    ).rejects.toMatchObject({ statusCode: 403, code: 'CUSTOMER_PORTAL_DISABLED' });
  });

  it('rejects client-controlled price, amount, status, customerId, or shopId via strict Zod schemas', () => {
    const valid = {
      requestType: CUSTOMER_MILK_REQUEST_TYPES.QUANTITY_OVERRIDE,
      customerSubscriptionId: String(new Types.ObjectId()),
      startDate: '2026-12-20',
      requestedQuantityBase: 1500,
    };
    expect(customerMilkRequestSubmitSchema.safeParse(valid).success).toBe(true);

    for (const forbidden of [
      { estimatedAmountPaise: 100 },
      { estimatedDeltaAmountPaise: -5000 },
      { estimatedUnitPricePaise: 1 },
      { status: 'APPROVED' },
      { customerId: String(new Types.ObjectId()) },
      { shopId: String(new Types.ObjectId()) },
    ]) {
      expect(
        customerMilkRequestSubmitSchema.safeParse({ ...valid, ...forbidden })
          .success
      ).toBe(false);
    }

    expect(
      customerMilkRequestListQuerySchema.safeParse({ status: 'PENDING', limit: '25' })
        .success
    ).toBe(true);
    expect(
      customerMilkRequestListQuerySchema.safeParse({ status: 'INVALID' }).success
    ).toBe(false);
  });

  it('submits all 6 request types as PENDING with server-authoritative pricing and zero mutation to operational/financial models', async () => {
    const f = makeFixture();
    wireMocks(f);

    const deliverySaveSpy = vi.spyOn(DeliveryItemModel, 'updateOne');
    const exceptionCreateSpy = vi.spyOn(CustomerDeliveryExceptionModel, 'create');
    const subUpdateSpy = vi.spyOn(CustomerSubscriptionModel, 'updateOne');

    // 1. SKIP_DELIVERY (tomorrow, 1000ml @ ₹60/L -> delta -₹60)
    const skip = await submitCustomerMilkRequest(
      String(f.customerId),
      String(f.shopId),
      {
        requestType: CUSTOMER_MILK_REQUEST_TYPES.SKIP_DELIVERY,
        customerSubscriptionId: String(f.subMorningId),
        startDate: f.tomorrowIst,
      }
    );
    expect(skip.request.status).toBe(CUSTOMER_MILK_REQUEST_STATUS.PENDING);
    expect(skip.request.currentQuantityBase).toBe(1000);
    expect(skip.request.estimatedAmountPaise).toBe(0);
    expect(skip.request.estimatedDeltaAmountPaise).toBe(-6000);

    // 2. QUANTITY_OVERRIDE (plus2, 1000ml -> 1500ml @ ₹60/L -> ₹90, delta +₹30)
    const qty = await submitCustomerMilkRequest(
      String(f.customerId),
      String(f.shopId),
      {
        requestType: CUSTOMER_MILK_REQUEST_TYPES.QUANTITY_OVERRIDE,
        customerSubscriptionId: String(f.subMorningId),
        startDate: f.plus2,
        requestedQuantityBase: 1500,
      }
    );
    expect(qty.request.status).toBe(CUSTOMER_MILK_REQUEST_STATUS.PENDING);
    expect(qty.request.estimatedAmountPaise).toBe(9000);
    expect(qty.request.estimatedDeltaAmountPaise).toBe(3000);

    // 3. EXTRA_MILK (plus2, 500g Fresh Curd @ ₹80/kg -> ₹40)
    const extra = await submitCustomerMilkRequest(
      String(f.customerId),
      String(f.shopId),
      {
        requestType: CUSTOMER_MILK_REQUEST_TYPES.EXTRA_MILK,
        productId: String(f.curdId),
        startDate: f.plus2,
        applicableShift: EXCEPTION_APPLICABLE_SHIFTS.EVENING,
        extraQuantityBase: 500,
      }
    );
    expect(extra.request.status).toBe(CUSTOMER_MILK_REQUEST_STATUS.PENDING);
    expect(extra.request.estimatedAmountPaise).toBe(4000);
    expect(extra.request.estimatedDeltaAmountPaise).toBe(4000);

    // 4. VACATION (plus3..plus3 — non-overlapping with existing plus5..plus10)
    const vac = await submitCustomerMilkRequest(
      String(f.customerId),
      String(f.shopId),
      {
        requestType: CUSTOMER_MILK_REQUEST_TYPES.VACATION,
        startDate: f.plus3,
        endDateInclusive: f.plus3,
        applicableShift: EXCEPTION_APPLICABLE_SHIFTS.ALL_SHIFTS,
      }
    );
    expect(vac.request.status).toBe(CUSTOMER_MILK_REQUEST_STATUS.PENDING);

    // 5. VACATION_RESUME (existing vacation plus5..plus10, resume on plus6)
    const resume = await submitCustomerMilkRequest(
      String(f.customerId),
      String(f.shopId),
      {
        requestType: CUSTOMER_MILK_REQUEST_TYPES.VACATION_RESUME,
        targetExceptionId: String(f.vacationId),
        startDate: f.plus6,
      }
    );
    expect(resume.request.status).toBe(CUSTOMER_MILK_REQUEST_STATUS.PENDING);

    // 6. SUBSCRIPTION_CHANGE (1000ml -> 1250ml -> +₹15 per occurrence)
    const change = await submitCustomerMilkRequest(
      String(f.customerId),
      String(f.shopId),
      {
        requestType: CUSTOMER_MILK_REQUEST_TYPES.SUBSCRIPTION_CHANGE,
        customerSubscriptionId: String(f.subMorningId),
        startDate: f.tomorrowIst,
        requestedSubscriptionChanges: {
          quantityBase: 1250,
          deliveryShift: SUBSCRIPTION_DELIVERY_SHIFTS.EVENING,
        },
      }
    );
    expect(change.request.status).toBe(CUSTOMER_MILK_REQUEST_STATUS.PENDING);
    expect(change.request.estimatedAmountPaise).toBe(7500);
    expect(change.request.estimatedDeltaAmountPaise).toBe(1500);

    expect(f.auditLogs.length).toBe(6);
    expect(deliverySaveSpy).not.toHaveBeenCalled();
    expect(exceptionCreateSpy).not.toHaveBeenCalled();
    expect(subUpdateSpy).not.toHaveBeenCalled();
  });

  it('supports idempotencyKey replay without creating duplicate requests', async () => {
    const f = makeFixture();
    wireMocks(f);

    const payload = {
      requestType: CUSTOMER_MILK_REQUEST_TYPES.SKIP_DELIVERY,
      customerSubscriptionId: String(f.subMorningId),
      startDate: f.tomorrowIst,
      idempotencyKey: 'idem-key-001',
    };

    const first = await submitCustomerMilkRequest(
      String(f.customerId),
      String(f.shopId),
      payload
    );
    const second = await submitCustomerMilkRequest(
      String(f.customerId),
      String(f.shopId),
      payload
    );

    expect(first.replayed).toBe(false);
    expect(second.replayed).toBe(true);
    expect(second.request._id).toBe(first.request._id);
    expect(f.requests).toHaveLength(1);
  });

  it('prevents duplicate and conflicting pending requests', async () => {
    const f = makeFixture();
    wireMocks(f);

    await submitCustomerMilkRequest(String(f.customerId), String(f.shopId), {
      requestType: CUSTOMER_MILK_REQUEST_TYPES.SKIP_DELIVERY,
      customerSubscriptionId: String(f.subMorningId),
      startDate: f.tomorrowIst,
    });

    // Duplicate SKIP
    await expect(
      submitCustomerMilkRequest(String(f.customerId), String(f.shopId), {
        requestType: CUSTOMER_MILK_REQUEST_TYPES.SKIP_DELIVERY,
        customerSubscriptionId: String(f.subMorningId),
        startDate: f.tomorrowIst,
      })
    ).rejects.toMatchObject({ statusCode: 409, code: 'DUPLICATE_PENDING_REQUEST' });

    // Conflicting QUANTITY_OVERRIDE on same skipped date/subscription
    await expect(
      submitCustomerMilkRequest(String(f.customerId), String(f.shopId), {
        requestType: CUSTOMER_MILK_REQUEST_TYPES.QUANTITY_OVERRIDE,
        customerSubscriptionId: String(f.subMorningId),
        startDate: f.tomorrowIst,
        requestedQuantityBase: 1500,
      })
    ).rejects.toMatchObject({ statusCode: 409, code: 'CONFLICTING_PENDING_REQUEST' });

    // Overlapping VACATION with existing scheduled vacation (plus5..plus10)
    await expect(
      submitCustomerMilkRequest(String(f.customerId), String(f.shopId), {
        requestType: CUSTOMER_MILK_REQUEST_TYPES.VACATION,
        startDate: f.plus6,
        endDateInclusive: f.plus10,
      })
    ).rejects.toMatchObject({ statusCode: 409, code: 'OVERLAPPING_VACATION' });
  });

  it('rejects historical, completed, collected, cancelled, and invoice-locked occurrences', async () => {
    const f = makeFixture();
    wireMocks(f);

    // Historical date
    await expect(
      previewCustomerMilkRequest(String(f.customerId), String(f.shopId), {
        requestType: CUSTOMER_MILK_REQUEST_TYPES.SKIP_DELIVERY,
        customerSubscriptionId: String(f.subMorningId),
        startDate: f.yesterdayIst,
      })
    ).rejects.toMatchObject({ statusCode: 400, code: 'HISTORICAL_DATE_NOT_ALLOWED' });

    // Completed delivery
    f.deliveryItems.push({
      _id: new Types.ObjectId(),
      shopId: f.shopId,
      customerId: f.customerId,
      customerSubscriptionId: f.subMorningId,
      deliveryDate: f.todayIst,
      deliveryShift: SUBSCRIPTION_DELIVERY_SHIFTS.MORNING,
      status: DELIVERY_ITEM_STATUS.DELIVERED,
      billingLockStatus: DELIVERY_BILLING_LOCK_STATUS.UNLOCKED,
    });
    await expect(
      previewCustomerMilkRequest(String(f.customerId), String(f.shopId), {
        requestType: CUSTOMER_MILK_REQUEST_TYPES.SKIP_DELIVERY,
        customerSubscriptionId: String(f.subMorningId),
        startDate: f.todayIst,
      })
    ).rejects.toMatchObject({ statusCode: 409, code: 'OCCURRENCE_ALREADY_FINALIZED' });

    // Invoice-locked pickup occurrence
    f.deliveryItems.push({
      _id: new Types.ObjectId(),
      shopId: f.shopId,
      customerId: f.customerId,
      customerSubscriptionId: f.subMorningId,
      deliveryDate: f.tomorrowIst,
      deliveryShift: SUBSCRIPTION_DELIVERY_SHIFTS.MORNING,
      pickupStatus: PICKUP_ITEM_STATUS.COLLECTED,
      billingLockStatus: DELIVERY_BILLING_LOCK_STATUS.LOCKED,
    });
    await expect(
      previewCustomerMilkRequest(String(f.customerId), String(f.shopId), {
        requestType: CUSTOMER_MILK_REQUEST_TYPES.QUANTITY_OVERRIDE,
        customerSubscriptionId: String(f.subMorningId),
        startDate: f.tomorrowIst,
        requestedQuantityBase: 1500,
      })
    ).rejects.toMatchObject({ statusCode: 409, code: 'OCCURRENCE_INVOICE_LOCKED' });
  });

  it('enforces product minimum and step quantity rules', async () => {
    const f = makeFixture();
    wireMocks(f);

    // Below minimum (min is 500ml)
    await expect(
      previewCustomerMilkRequest(String(f.customerId), String(f.shopId), {
        requestType: CUSTOMER_MILK_REQUEST_TYPES.QUANTITY_OVERRIDE,
        customerSubscriptionId: String(f.subMorningId),
        startDate: f.tomorrowIst,
        requestedQuantityBase: 250,
      })
    ).rejects.toMatchObject({ statusCode: 400 });

    // Invalid step (step is 250ml)
    await expect(
      previewCustomerMilkRequest(String(f.customerId), String(f.shopId), {
        requestType: CUSTOMER_MILK_REQUEST_TYPES.EXTRA_MILK,
        customerSubscriptionId: String(f.subMorningId),
        startDate: f.tomorrowIst,
        extraQuantityBase: 600,
      })
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  it('enforces customer ownership and tenant isolation via controller req.auth', async () => {
    const f = makeFixture();
    wireMocks(f);

    // Cannot target another customer's subscription
    await expect(
      submitCustomerMilkRequest(String(f.customerId), String(f.shopId), {
        requestType: CUSTOMER_MILK_REQUEST_TYPES.SKIP_DELIVERY,
        customerSubscriptionId: String(f.subOtherCustomerId),
        startDate: f.tomorrowIst,
      })
    ).rejects.toMatchObject({ statusCode: 404, code: 'SUBSCRIPTION_NOT_FOUND' });

    // Controller ignores any spoofed identity and strictly uses req.auth / req.tenantShopId
    const sent: any = {};
    const res = {
      status(code: number) {
        sent.status = code;
        return this;
      },
      json(body: any) {
        sent.body = body;
        return this;
      },
    } as unknown as Response;

    const req = {
      auth: { user: { _id: f.customerId, role: USER_ROLES.CUSTOMER } },
      tenantShopId: String(f.shopId),
      body: {
        requestType: CUSTOMER_MILK_REQUEST_TYPES.SKIP_DELIVERY,
        customerSubscriptionId: String(f.subMorningId),
        startDate: f.tomorrowIst,
      },
    } as unknown as Request;

    await handleSubmitCustomerMilkRequest(req, res);
    expect(sent.status).toBe(201);
    expect(String(f.requests[0].customerId)).toBe(String(f.customerId));
    expect(String(f.requests[0].shopId)).toBe(String(f.shopId));

    // Preview handler works with zero writes
    const previewSent: any = {};
    await handlePreviewCustomerMilkRequest(
      {
        ...req,
        body: {
          requestType: CUSTOMER_MILK_REQUEST_TYPES.QUANTITY_OVERRIDE,
          customerSubscriptionId: String(f.subMorningId),
          startDate: f.plus2,
          requestedQuantityBase: 1500,
        },
      } as unknown as Request,
      {
        status(code: number) {
          previewSent.status = code;
          return this;
        },
        json(body: any) {
          previewSent.body = body;
          return this;
        },
      } as unknown as Response
    );
    expect(previewSent.status).toBe(200);
    expect(f.requests).toHaveLength(1);
    expect(previewSent.body.data.preview.estimatedDeltaAmountPaise).toBe(3000);

    // Cancel handler & list handler
    const cancelSent: any = {};
    await handleCancelCustomerMilkRequest(
      {
        auth: req.auth,
        tenantShopId: req.tenantShopId,
        params: { id: String(f.requests[0]._id) },
      } as unknown as Request,
      {
        status(code: number) {
          cancelSent.status = code;
          return this;
        },
        json(body: any) {
          cancelSent.body = body;
          return this;
        },
      } as unknown as Response
    );
    expect(cancelSent.status).toBe(200);
    expect(cancelSent.body.data.request.status).toBe(
      CUSTOMER_MILK_REQUEST_STATUS.CANCELLED
    );

    const listSent: any = {};
    await handleListCustomerMilkRequests(
      {
        auth: req.auth,
        tenantShopId: req.tenantShopId,
        validatedQuery: { status: 'ALL', limit: 50 },
      } as unknown as Request,
      {
        status(code: number) {
          listSent.status = code;
          return this;
        },
        json(body: any) {
          listSent.body = body;
          return this;
        },
      } as unknown as Response
    );
    expect(listSent.status).toBe(200);
    expect(listSent.body.data.counts.cancelled).toBe(1);
  });

  it('keeps expired shops read-only and blocks inactive customers from submitting requests', async () => {
    const expiredFixture = makeFixture({
      subscriptionStatus: SUBSCRIPTION_STATUS.EXPIRED,
    });
    wireMocks(expiredFixture);

    const list = await listCustomerMilkRequests(
      String(expiredFixture.customerId),
      String(expiredFixture.shopId)
    );
    expect(list.canSubmitRequests).toBe(false);
    expect(list.subscriptionState.isReadOnly).toBe(true);

    const opts = await getCustomerMilkRequestOptions(
      String(expiredFixture.customerId),
      String(expiredFixture.shopId)
    );
    expect(opts.canSubmitRequests).toBe(false);

    await expect(
      submitCustomerMilkRequest(
        String(expiredFixture.customerId),
        String(expiredFixture.shopId),
        {
          requestType: CUSTOMER_MILK_REQUEST_TYPES.SKIP_DELIVERY,
          customerSubscriptionId: String(expiredFixture.subMorningId),
          startDate: expiredFixture.tomorrowIst,
        }
      )
    ).rejects.toMatchObject({ statusCode: 403, code: 'SHOP_READ_ONLY' });

    vi.restoreAllMocks();
    const inactiveCustomerFixture = makeFixture({
      customerStatus: CUSTOMER_STATUS.PAUSED,
    });
    wireMocks(inactiveCustomerFixture);

    await expect(
      submitCustomerMilkRequest(
        String(inactiveCustomerFixture.customerId),
        String(inactiveCustomerFixture.shopId),
        {
          requestType: CUSTOMER_MILK_REQUEST_TYPES.SKIP_DELIVERY,
          customerSubscriptionId: String(inactiveCustomerFixture.subMorningId),
          startDate: inactiveCustomerFixture.tomorrowIst,
        }
      )
    ).rejects.toMatchObject({ statusCode: 403, code: 'CUSTOMER_INACTIVE' });
  });

  it('allows cancelling only PENDING requests owned by the customer', async () => {
    const f = makeFixture();
    wireMocks(f);

    const { request } = await submitCustomerMilkRequest(
      String(f.customerId),
      String(f.shopId),
      {
        requestType: CUSTOMER_MILK_REQUEST_TYPES.SKIP_DELIVERY,
        customerSubscriptionId: String(f.subMorningId),
        startDate: f.tomorrowIst,
      }
    );

    const cancelled = await cancelCustomerMilkRequest(
      String(f.customerId),
      String(f.shopId),
      request._id
    );
    expect(cancelled.request.status).toBe(CUSTOMER_MILK_REQUEST_STATUS.CANCELLED);

    // Cancelling again is rejected
    await expect(
      cancelCustomerMilkRequest(
        String(f.customerId),
        String(f.shopId),
        request._id
      )
    ).rejects.toMatchObject({ statusCode: 409, code: 'REQUEST_NOT_CANCELLABLE' });
  });

  it('preserves 5 primary CustomerShell nav items with Bills enabled in Phase 8.15.5', () => {
    const shellPath = path.resolve(
      process.cwd(),
      'src/layouts/CustomerShell.tsx'
    );
    const src = fs.readFileSync(shellPath, 'utf8');
    const implementedCount = (src.match(/implemented:\s*true/g) ?? []).length;
    expect(implementedCount).toBe(5);
    expect(src).toMatch(/to:\s*'\/customer\/bills'[\s\S]*?implemented:\s*true/);
  });
});
