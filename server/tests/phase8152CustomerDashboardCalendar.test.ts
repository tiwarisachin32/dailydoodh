import fs from 'node:fs';
import path from 'node:path';
import type { Request, Response } from 'express';
import { Types } from 'mongoose';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { env } from '../src/config/env.ts';
import {
  CUSTOMER_DELIVERY_EXCEPTION_TYPES,
  CUSTOMER_PORTAL_ACCESS_STATUS,
  CUSTOMER_STATUS,
  CUSTOMER_SUBSCRIPTION_STATUS,
  DELIVERY_ITEM_SOURCE_TYPES,
  DELIVERY_ITEM_STATUS,
  DELIVERY_RATE_STATUS,
  EXCEPTION_APPLICABLE_SHIFTS,
  EXCEPTION_SCOPE_TYPES,
  FULFILMENT_MODES,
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
  handleGetCustomerPortalCalendar,
  handleGetCustomerPortalDashboard,
  handleGetCustomerPortalSubscriptions,
} from '../src/controllers/customerPortalController.ts';
import { CustomerModel } from '../src/models/Customer.ts';
import { CustomerDeliveryExceptionModel } from '../src/models/CustomerDeliveryException.ts';
import { CustomerStatusHistoryModel } from '../src/models/CustomerStatusHistory.ts';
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
  getCustomerPortalCalendar,
  getCustomerPortalDashboard,
  getCustomerPortalSubscriptions,
  validateCalendarMonthParam,
} from '../src/services/customerPortalDataService.ts';
import { getIstBusinessDateString } from '../src/utils/dateTime.ts';
import { customerPortalCalendarQuerySchema } from '../src/validators/schemas.ts';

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

function getMonthStrings() {
  const todayIst = getIstBusinessDateString();
  const [y, m] = todayIst.split('-').map(Number);
  const currentMonth = `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}`;
  const day = Number(todayIst.slice(8, 10));
  const firstOfMonth = `${currentMonth}-01`;
  const secondOfMonth = `${currentMonth}-02`;
  const thirdOfMonth = `${currentMonth}-03`;
  const fourthOfMonth = `${currentMonth}-04`;
  const fifthOfMonth = `${currentMonth}-05`;
  return {
    todayIst,
    currentMonth,
    day,
    firstOfMonth,
    secondOfMonth,
    thirdOfMonth,
    fourthOfMonth,
    fifthOfMonth,
  };
}

function makeFixture(options?: {
  subscriptionStatus?: string;
  includePickupModule?: boolean;
}) {
  const { currentMonth, firstOfMonth, secondOfMonth, thirdOfMonth, fourthOfMonth } =
    getMonthStrings();
  const shopId = new Types.ObjectId();
  const otherShopId = new Types.ObjectId();
  const customerId = new Types.ObjectId();
  const otherCustomerId = new Types.ObjectId();
  const employeeId = new Types.ObjectId();
  const cowMilkId = new Types.ObjectId();
  const curdId = new Types.ObjectId();
  const subMorningId = new Types.ObjectId();
  const subEveningId = new Types.ObjectId();
  const subPausedId = new Types.ObjectId();
  const now = Date.now();
  const subStatus = options?.subscriptionStatus ?? SUBSCRIPTION_STATUS.ACTIVE;
  const isExpired = subStatus === SUBSCRIPTION_STATUS.EXPIRED;
  const pickupEnabled = options?.includePickupModule ?? true;

  const shop = {
    _id: shopId,
    shopCode: 'SHP01',
    shopName: 'Fresh Dairy House',
    mobile: '9876543210',
    whatsappNumber: '9876543210',
    email: 'shop@freshdairy.test',
    address: '45 Dairy Lane',
    locality: 'Jayanagar',
    city: 'Bengaluru',
    state: 'Karnataka',
    postalCode: '560011',
    businessOpeningTime: '05:30',
    businessClosingTime: '20:30',
    status: SHOP_STATUS.ACTIVE,
    timezone: 'Asia/Kolkata',
    currency: 'INR',
    billingCycle: 'MONTHLY',
    enabledModules: {
      homeDelivery: true,
      storePickup: pickupEnabled,
      posSales: false,
    },
  };

  const subscription = {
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
      ...(pickupEnabled
        ? {
            PICKUP: {
              moduleCode: 'PICKUP',
              status: 'ACTIVE',
              accessType: 'PAID',
              validFrom: new Date(now - 40 * 86400_000),
              validUntil: isExpired
                ? new Date(now - 10 * 86400_000)
                : new Date(now + 20 * 86400_000),
            },
          }
        : {}),
    },
    selectedModules: pickupEnabled ? ['DELIVERY', 'PICKUP'] : ['DELIVERY'],
    activeModules: pickupEnabled ? ['DELIVERY', 'PICKUP'] : ['DELIVERY'],
  };

  const customer = {
    _id: customerId,
    shopId,
    customerCode: 'CUST-0001',
    fullName: 'Meera Nair',
    mobile: '9123456789',
    whatsappNumber: '9123456789',
    email: 'meera@example.test',
    preferredShift: 'BOTH',
    customerSince: '2025-01-01',
    status: CUSTOMER_STATUS.ACTIVE,
    portalAccessStatus: CUSTOMER_PORTAL_ACCESS_STATUS.ACTIVE,
    portalPasswordHash: '$2a$10$secretHashMustNeverLeak',
    notes: 'INTERNAL OWNER NOTE DO NOT EXPOSE',
  };

  const statusHistory = [
    {
      _id: new Types.ObjectId(),
      shopId,
      customerId,
      previousStatus: null,
      newStatus: CUSTOMER_STATUS.ACTIVE,
      effectiveDate: '2025-01-01',
      changedAt: new Date('2025-01-01T00:00:00Z'),
      createdAt: new Date('2025-01-01T00:00:00Z'),
    },
  ];

  const products = [
    {
      _id: cowMilkId,
      shopId,
      productCode: 'COW-MILK',
      name: 'Cow Milk',
      category: PRODUCT_CATEGORIES.MILK,
      baseUnit: PRODUCT_BASE_UNITS.ML,
      displayUnit: PRODUCT_DISPLAY_UNITS.LITRE,
      status: PRODUCT_STATUS.ACTIVE,
      deactivatedAt: null,
    },
    {
      _id: curdId,
      shopId,
      productCode: 'FRESH-CURD',
      name: 'Fresh Curd',
      category: PRODUCT_CATEGORIES.CURD,
      baseUnit: PRODUCT_BASE_UNITS.GRAM,
      displayUnit: PRODUCT_DISPLAY_UNITS.GRAM,
      status: PRODUCT_STATUS.ACTIVE,
      deactivatedAt: null,
    },
  ];

  const prices = [
    {
      _id: new Types.ObjectId(),
      shopId,
      productId: cowMilkId,
      pricePaise: 6000, // ₹60 per 1000 ml
      pricingQuantityBase: 1000,
      effectiveFromDate: '2025-01-01',
      effectiveToDateExclusive: null,
      status: PRODUCT_PRICE_STATUS.ACTIVE,
    },
    {
      _id: new Types.ObjectId(),
      shopId,
      productId: curdId,
      pricePaise: 8000, // ₹80 per 1000 g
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
      hybridFulfilmentSchedule: null,
      status: CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE,
    },
    {
      _id: subEveningId,
      shopId,
      customerId,
      subscriptionCode: 'SUB-002',
      productId: curdId,
      deliveryShift: SUBSCRIPTION_DELIVERY_SHIFTS.EVENING,
      fulfilmentMode: SUBSCRIPTION_FULFILMENT_MODES.STORE_PICKUP,
      hybridFulfilmentSchedule: null,
      status: CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE,
    },
    {
      _id: subPausedId,
      shopId,
      customerId,
      subscriptionCode: 'SUB-003',
      productId: cowMilkId,
      deliveryShift: SUBSCRIPTION_DELIVERY_SHIFTS.EVENING,
      fulfilmentMode: SUBSCRIPTION_FULFILMENT_MODES.HOME_DELIVERY,
      hybridFulfilmentSchedule: null,
      status: CUSTOMER_SUBSCRIPTION_STATUS.PAUSED,
    },
  ];

  const revisions = [
    {
      _id: new Types.ObjectId(),
      subscriptionId: subMorningId,
      shopId,
      customerId,
      productId: cowMilkId,
      revisionNumber: 1,
      effectiveFromDate: '2025-01-01',
      effectiveToDateExclusive: null,
      lifecycleStatus: CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE,
      quantityBase: 1000, // 1 L
      frequency: SUBSCRIPTION_FREQUENCIES.DAILY,
      selectedWeekdays: [],
      intervalDays: null,
      recurrenceAnchorDate: '2025-01-01',
      deliveryShift: SUBSCRIPTION_DELIVERY_SHIFTS.MORNING,
      fulfilmentMode: SUBSCRIPTION_FULFILMENT_MODES.HOME_DELIVERY,
      pricingMode: SUBSCRIPTION_PRICING_MODES.STANDARD_RATE,
      fixedPricePaise: null,
      fixedPricingQuantityBase: null,
      notes: 'INTERNAL REV NOTE',
    },
    {
      _id: new Types.ObjectId(),
      subscriptionId: subEveningId,
      shopId,
      customerId,
      productId: curdId,
      revisionNumber: 1,
      effectiveFromDate: '2025-01-01',
      effectiveToDateExclusive: null,
      lifecycleStatus: CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE,
      quantityBase: 500, // 500 g
      frequency: SUBSCRIPTION_FREQUENCIES.ALTERNATE_DAYS,
      selectedWeekdays: [],
      intervalDays: null,
      recurrenceAnchorDate: firstOfMonth,
      deliveryShift: SUBSCRIPTION_DELIVERY_SHIFTS.EVENING,
      fulfilmentMode: SUBSCRIPTION_FULFILMENT_MODES.STORE_PICKUP,
      pricingMode: SUBSCRIPTION_PRICING_MODES.CUSTOMER_FIXED_RATE,
      fixedPricePaise: 9000,
      fixedPricingQuantityBase: 1000,
      notes: 'INTERNAL CURD NOTE',
    },
    {
      _id: new Types.ObjectId(),
      subscriptionId: subPausedId,
      shopId,
      customerId,
      productId: cowMilkId,
      revisionNumber: 1,
      effectiveFromDate: '2025-01-01',
      effectiveToDateExclusive: null,
      lifecycleStatus: CUSTOMER_SUBSCRIPTION_STATUS.PAUSED,
      quantityBase: 500,
      frequency: SUBSCRIPTION_FREQUENCIES.DAILY,
      selectedWeekdays: [],
      intervalDays: null,
      recurrenceAnchorDate: '2025-01-01',
      deliveryShift: SUBSCRIPTION_DELIVERY_SHIFTS.EVENING,
      fulfilmentMode: SUBSCRIPTION_FULFILMENT_MODES.HOME_DELIVERY,
      pricingMode: SUBSCRIPTION_PRICING_MODES.STANDARD_RATE,
      fixedPricePaise: null,
      fixedPricingQuantityBase: null,
    },
  ];

  // Actual delivery & pickup items (with internal fields that MUST be excluded from API response)
  const deliveryItems = [
    {
      _id: new Types.ObjectId(),
      shopId,
      customerId,
      deliveryDate: firstOfMonth,
      deliveryShift: SUBSCRIPTION_DELIVERY_SHIFTS.MORNING,
      productId: cowMilkId,
      customerSubscriptionId: subMorningId,
      sourceType: DELIVERY_ITEM_SOURCE_TYPES.RECURRING_SUBSCRIPTION,
      productNameSnapshot: 'Cow Milk',
      baseUnitSnapshot: PRODUCT_BASE_UNITS.ML,
      displayUnitSnapshot: PRODUCT_DISPLAY_UNITS.LITRE,
      scheduledQuantityBase: 1000,
      deliveredQuantityBase: 1000,
      extraQuantityBase: 0,
      pricingModeSnapshot: SUBSCRIPTION_PRICING_MODES.STANDARD_RATE,
      pricePaiseSnapshot: 6000,
      pricingQuantityBaseSnapshot: 1000,
      rateStatus: DELIVERY_RATE_STATUS.RESOLVED,
      estimatedAmountPaise: 6000,
      actualAmountPaise: 6000,
      fulfilmentMode: FULFILMENT_MODES.HOME_DELIVERY,
      status: DELIVERY_ITEM_STATUS.DELIVERED,
      pickupStatus: null,
      notes: 'SECRET STAFF DELIVERY NOTE',
      deliveredBy: employeeId,
      completionReason: 'Left at gate behind blue box',
    },
    {
      _id: new Types.ObjectId(),
      shopId,
      customerId,
      deliveryDate: firstOfMonth,
      deliveryShift: SUBSCRIPTION_DELIVERY_SHIFTS.EVENING,
      productId: curdId,
      customerSubscriptionId: subEveningId,
      sourceType: DELIVERY_ITEM_SOURCE_TYPES.RECURRING_SUBSCRIPTION,
      productNameSnapshot: 'Fresh Curd',
      baseUnitSnapshot: PRODUCT_BASE_UNITS.GRAM,
      displayUnitSnapshot: PRODUCT_DISPLAY_UNITS.GRAM,
      scheduledQuantityBase: 500,
      deliveredQuantityBase: 500,
      extraQuantityBase: 0,
      pricingModeSnapshot: SUBSCRIPTION_PRICING_MODES.CUSTOMER_FIXED_RATE,
      pricePaiseSnapshot: 9000,
      pricingQuantityBaseSnapshot: 1000,
      rateStatus: DELIVERY_RATE_STATUS.RESOLVED,
      estimatedAmountPaise: 4500,
      actualAmountPaise: 4500,
      fulfilmentMode: FULFILMENT_MODES.STORE_PICKUP,
      status: DELIVERY_ITEM_STATUS.DELIVERED,
      pickupStatus: PICKUP_ITEM_STATUS.COLLECTED,
      collectedBy: employeeId,
      notes: 'SECRET PICKUP NOTE',
    },
    {
      _id: new Types.ObjectId(),
      shopId,
      customerId,
      deliveryDate: secondOfMonth,
      deliveryShift: SUBSCRIPTION_DELIVERY_SHIFTS.MORNING,
      productId: cowMilkId,
      customerSubscriptionId: subMorningId,
      sourceType: DELIVERY_ITEM_SOURCE_TYPES.RECURRING_SUBSCRIPTION,
      productNameSnapshot: 'Cow Milk',
      baseUnitSnapshot: PRODUCT_BASE_UNITS.ML,
      displayUnitSnapshot: PRODUCT_DISPLAY_UNITS.LITRE,
      scheduledQuantityBase: 1000,
      deliveredQuantityBase: 500,
      extraQuantityBase: 0,
      pricingModeSnapshot: SUBSCRIPTION_PRICING_MODES.STANDARD_RATE,
      pricePaiseSnapshot: 6000,
      pricingQuantityBaseSnapshot: 1000,
      rateStatus: DELIVERY_RATE_STATUS.RESOLVED,
      estimatedAmountPaise: 6000,
      actualAmountPaise: 3000,
      fulfilmentMode: FULFILMENT_MODES.HOME_DELIVERY,
      status: DELIVERY_ITEM_STATUS.DELIVERED,
      pickupStatus: null,
    },
    // Different customer's record in same shop — must never be returned!
    {
      _id: new Types.ObjectId(),
      shopId,
      customerId: otherCustomerId,
      deliveryDate: firstOfMonth,
      deliveryShift: SUBSCRIPTION_DELIVERY_SHIFTS.MORNING,
      productId: cowMilkId,
      customerSubscriptionId: new Types.ObjectId(),
      sourceType: DELIVERY_ITEM_SOURCE_TYPES.RECURRING_SUBSCRIPTION,
      productNameSnapshot: 'Other Customer Secret Milk',
      baseUnitSnapshot: PRODUCT_BASE_UNITS.ML,
      displayUnitSnapshot: PRODUCT_DISPLAY_UNITS.LITRE,
      scheduledQuantityBase: 5000,
      deliveredQuantityBase: 5000,
      extraQuantityBase: 0,
      pricingModeSnapshot: SUBSCRIPTION_PRICING_MODES.STANDARD_RATE,
      pricePaiseSnapshot: 6000,
      pricingQuantityBaseSnapshot: 1000,
      rateStatus: DELIVERY_RATE_STATUS.RESOLVED,
      estimatedAmountPaise: 30000,
      actualAmountPaise: 30000,
      fulfilmentMode: FULFILMENT_MODES.HOME_DELIVERY,
      status: DELIVERY_ITEM_STATUS.DELIVERED,
      pickupStatus: null,
    },
  ];

  // Vacation on 3rd, Holiday on 4th
  const customerExceptions = [
    {
      _id: new Types.ObjectId(),
      shopId,
      customerId,
      exceptionType: CUSTOMER_DELIVERY_EXCEPTION_TYPES.VACATION,
      scopeType: EXCEPTION_SCOPE_TYPES.ALL_CUSTOMER_SUBSCRIPTIONS,
      startDate: thirdOfMonth,
      endDateInclusive: thirdOfMonth,
      applicableShift: EXCEPTION_APPLICABLE_SHIFTS.ALL_SHIFTS,
      status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
      reason: 'Family trip',
    },
  ];

  const holidays = [
    {
      _id: new Types.ObjectId(),
      shopId,
      title: 'Shop Maintenance',
      startDate: fourthOfMonth,
      endDateInclusive: fourthOfMonth,
      applicableShift: EXCEPTION_APPLICABLE_SHIFTS.ALL_SHIFTS,
      status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
      reason: 'Cleaning',
    },
  ];

  return {
    shopId,
    otherShopId,
    customerId,
    otherCustomerId,
    employeeId,
    cowMilkId,
    curdId,
    subMorningId,
    subEveningId,
    subPausedId,
    currentMonth,
    firstOfMonth,
    secondOfMonth,
    thirdOfMonth,
    fourthOfMonth,
    shop,
    subscription,
    customer,
    statusHistory,
    products,
    prices,
    subscriptions,
    revisions,
    deliveryItems,
    customerExceptions,
    holidays,
  };
}

function wireMocks(fx: ReturnType<typeof makeFixture>) {
  vi.spyOn(ShopModel, 'findById').mockImplementation((id: any) =>
    makeChain(() => (String(id) === String(fx.shopId) ? fx.shop : null)) as any
  );
  vi.spyOn(ShopSubscriptionModel, 'findOne').mockImplementation((q: any) =>
    makeChain(() =>
      String(q?.shopId) === String(fx.shopId) ? fx.subscription : null
    ) as any
  );
  vi.spyOn(PlatformSettingsModel, 'findOne').mockImplementation(() =>
    makeChain(() => ({ singletonKey: 'GLOBAL', gracePeriodDays: 7 })) as any
  );
  vi.spyOn(CustomerModel, 'findOne').mockImplementation((q: any) =>
    makeChain(() =>
      String(q?._id) === String(fx.customerId) &&
      String(q?.shopId) === String(fx.shopId)
        ? fx.customer
        : null
    ) as any
  );
  vi.spyOn(CustomerStatusHistoryModel, 'find').mockImplementation((q: any) =>
    makeChain(() =>
      String(q?.shopId) === String(fx.shopId) &&
      String(q?.customerId) === String(fx.customerId)
        ? fx.statusHistory
        : []
    ) as any
  );
  vi.spyOn(CustomerSubscriptionModel, 'find').mockImplementation((q: any) =>
    makeChain(() =>
      fx.subscriptions.filter(
        (s) =>
          String(s.shopId) === String(q?.shopId) &&
          String(s.customerId) === String(q?.customerId)
      )
    ) as any
  );
  vi.spyOn(CustomerSubscriptionRevisionModel, 'find').mockImplementation(
    (q: any) =>
      makeChain(() =>
        fx.revisions.filter((r) => {
          if (String(r.shopId) !== String(q?.shopId)) return false;
          if (q?.customerId && String(r.customerId) !== String(q.customerId))
            return false;
          if (q?.subscriptionId?.$in) {
            const set = new Set(q.subscriptionId.$in.map(String));
            return set.has(String(r.subscriptionId));
          }
          return true;
        })
      ) as any
  );
  vi.spyOn(ProductModel, 'find').mockImplementation((q: any) =>
    makeChain(() =>
      fx.products.filter((p) => String(p.shopId) === String(q?.shopId))
    ) as any
  );
  vi.spyOn(ProductPriceModel, 'find').mockImplementation((q: any) =>
    makeChain(() =>
      fx.prices.filter((pr) => String(pr.shopId) === String(q?.shopId))
    ) as any
  );
  vi.spyOn(CustomerDeliveryExceptionModel, 'find').mockImplementation((q: any) =>
    makeChain(() =>
      fx.customerExceptions.filter((ex) => {
        if (String(ex.shopId) !== String(q?.shopId)) return false;
        if (String(ex.customerId) !== String(q?.customerId)) return false;
        if (q?.exceptionType && ex.exceptionType !== q.exceptionType)
          return false;
        return true;
      })
    ) as any
  );
  vi.spyOn(ShopHolidayModel, 'find').mockImplementation((q: any) =>
    makeChain(() =>
      fx.holidays.filter((h) => String(h.shopId) === String(q?.shopId))
    ) as any
  );
  vi.spyOn(DeliveryItemModel, 'find').mockImplementation((q: any) =>
    makeChain(() =>
      fx.deliveryItems.filter((item) => {
        if (String(item.shopId) !== String(q?.shopId)) return false;
        if (String(item.customerId) !== String(q?.customerId)) return false;
        if (q?.deliveryDate?.$gte && item.deliveryDate < q.deliveryDate.$gte)
          return false;
        if (q?.deliveryDate?.$lte && item.deliveryDate > q.deliveryDate.$lte)
          return false;
        return true;
      })
    ) as any
  );
}

describe('Phase 8.15.2 — Customer Dashboard, My Milk & Milk Calendar', () => {
  const originalPortalFlag = env.enableCustomerPortal;

  beforeEach(() => {
    (env as any).enableCustomerPortal = true;
  });

  afterEach(() => {
    (env as any).enableCustomerPortal = originalPortalFlag;
    vi.restoreAllMocks();
  });

  it('1. enforces ENABLE_CUSTOMER_PORTAL rollout gate on dashboard, subscriptions, and calendar', async () => {
    (env as any).enableCustomerPortal = false;
    const fx = makeFixture();
    wireMocks(fx);

    await expect(
      getCustomerPortalDashboard(String(fx.customerId), String(fx.shopId))
    ).rejects.toMatchObject({ statusCode: 403, code: 'CUSTOMER_PORTAL_DISABLED' });
    await expect(
      getCustomerPortalSubscriptions(String(fx.customerId), String(fx.shopId))
    ).rejects.toMatchObject({ statusCode: 403, code: 'CUSTOMER_PORTAL_DISABLED' });
    await expect(
      getCustomerPortalCalendar(String(fx.customerId), String(fx.shopId), fx.currentMonth)
    ).rejects.toMatchObject({ statusCode: 403, code: 'CUSTOMER_PORTAL_DISABLED' });
  });

  it('2. validates bounded calendar month parameter and rejects spoofed query keys', () => {
    expect(customerPortalCalendarQuerySchema.safeParse({ month: '2026-12' }).success).toBe(true);
    expect(customerPortalCalendarQuerySchema.safeParse({}).success).toBe(true);
    expect(customerPortalCalendarQuerySchema.safeParse({ month: '2026-13' }).success).toBe(false);
    expect(customerPortalCalendarQuerySchema.safeParse({ month: '2026-00' }).success).toBe(false);
    expect(customerPortalCalendarQuerySchema.safeParse({ month: 'invalid' }).success).toBe(false);
    expect(
      customerPortalCalendarQuerySchema.safeParse({
        month: '2026-12',
        customerId: String(new Types.ObjectId()),
      }).success
    ).toBe(false);
    expect(
      customerPortalCalendarQuerySchema.safeParse({
        month: '2026-12',
        shopId: String(new Types.ObjectId()),
      }).success
    ).toBe(false);

    expect(() => validateCalendarMonthParam('2020-01', '2026-12-19')).toThrow(
      /within 24 months/
    );
    expect(() => validateCalendarMonthParam('2029-01', '2026-12-19')).toThrow(
      /within 24 months/
    );
    expect(validateCalendarMonthParam('2026-12', '2026-12-19')).toBe('2026-12');
  });

  it('3. computes unit-safe dashboard summary, actual vs projected separation, and zero DB writes', async () => {
    const fx = makeFixture();
    wireMocks(fx);

    const createSpy = vi.spyOn(DeliveryItemModel, 'create');
    const updateOneSpy = vi.spyOn(DeliveryItemModel, 'updateOne');
    const insertManySpy = vi.spyOn(DeliveryItemModel, 'insertMany');

    const dashboard = await getCustomerPortalDashboard(
      String(fx.customerId),
      String(fx.shopId)
    );

    expect(createSpy).not.toHaveBeenCalled();
    expect(updateOneSpy).not.toHaveBeenCalled();
    expect(insertManySpy).not.toHaveBeenCalled();

    // Customer & shop safe headers
    expect(dashboard.customer.fullName).toBe('Meera Nair');
    expect(dashboard.shop.shopName).toBe('Fresh Dairy House');
    expect((dashboard.customer as any).portalPasswordHash).toBeUndefined();
    expect((dashboard.customer as any).notes).toBeUndefined();

    // Per-product unit-safe totals: 1000+500 ml = 1500 ml Cow Milk, 500 g Fresh Curd
    const cowSummary = dashboard.currentMonth.summary.fulfilledByProduct.find(
      (p) => p.productName === 'Cow Milk'
    );
    const curdSummary = dashboard.currentMonth.summary.fulfilledByProduct.find(
      (p) => p.productName === 'Fresh Curd'
    );
    expect(cowSummary?.deliveredQuantityBase).toBe(1500);
    expect(cowSummary?.collectedQuantityBase).toBe(0);
    expect(cowSummary?.actualChargesPaise).toBe(9000); // ₹60 + ₹30
    expect(curdSummary?.collectedQuantityBase).toBe(500);
    expect(curdSummary?.deliveredQuantityBase).toBe(0);
    expect(curdSummary?.actualChargesPaise).toBe(4500); // ₹45

    // Breakdown by unit keeps ML and GRAM separate — never combined!
    expect(dashboard.currentMonth.summary.breakdownByUnit.map((u) => u.baseUnit)).toEqual([
      'GRAM',
      'ML',
    ]);
    // Actual charges = ₹90 + ₹45 = ₹135 (13500 paise)
    expect(dashboard.currentMonth.summary.actualChargesPaise).toBe(13500);
    expect(dashboard.currentMonth.summary.chargesLabel).toBe(
      'PROVISIONAL_ACTUAL_NOT_FINAL_INVOICE'
    );

    // Active subscriptions exclude paused
    expect(dashboard.subscriptionCounts).toEqual({
      active: 2,
      paused: 1,
      stopped: 0,
      total: 3,
    });
    expect(dashboard.permissions).toEqual({
      canModifyOrders: false,
      canSubmitPayments: false,
      readOnlyHistoricalAccess: false,
    });
  });

  it('4. merges actual delivery/pickup/partial/vacation/holiday records cleanly on monthly calendar', async () => {
    const fx = makeFixture();
    wireMocks(fx);

    const cal = await getCustomerPortalCalendar(
      String(fx.customerId),
      String(fx.shopId),
      fx.currentMonth
    );

    const day1 = cal.days.find((d) => d.date === fx.firstOfMonth)!;
    const day2 = cal.days.find((d) => d.date === fx.secondOfMonth)!;
    const day3 = cal.days.find((d) => d.date === fx.thirdOfMonth)!;
    const day4 = cal.days.find((d) => d.date === fx.fourthOfMonth)!;

    // Day 1 has both actual MORNING delivery (DELIVERED) and EVENING pickup (COLLECTED)
    expect(day1.hasActualRecords).toBe(true);
    expect(day1.lines).toHaveLength(2);
    expect(day1.lines[0].deliveryShift).toBe('MORNING');
    expect(day1.lines[0].status).toBe('DELIVERED');
    expect(day1.lines[0].recordKind).toBe('ACTUAL');
    expect(day1.lines[1].deliveryShift).toBe('EVENING');
    expect(day1.lines[1].status).toBe('COLLECTED');
    expect(day1.lines[1].fulfilmentMode).toBe('STORE_PICKUP');

    // Day 2 has partial fulfilment (500 / 1000 ml)
    const partialLine = day2.lines.find((l) => l.productName === 'Cow Milk')!;
    expect(partialLine.status).toBe('PARTIALLY_FULFILLED');
    expect(partialLine.scheduledQuantityBase).toBe(1000);
    expect(partialLine.actualQuantityBase).toBe(500);
    expect(day2.dayStatus).toBe('PARTIALLY_FULFILLED');

    // Day 3 is vacation, Day 4 is shop holiday
    expect(day3.dayStatus).toBe('VACATION');
    expect(day4.dayStatus).toBe('HOLIDAY');

    // No internal employee IDs, notes, completionReason, or other customer rows leak
    const serialized = JSON.stringify(cal);
    expect(serialized).not.toContain('SECRET STAFF DELIVERY NOTE');
    expect(serialized).not.toContain('SECRET PICKUP NOTE');
    expect(serialized).not.toContain('Left at gate behind blue box');
    expect(serialized).not.toContain('Other Customer Secret Milk');
    expect(serialized).not.toContain(String(fx.employeeId));
    expect(serialized).not.toContain('secretHashMustNeverLeak');
  });

  it('5. returns read-only subscriptions with effective pricing and no internal notes', async () => {
    const fx = makeFixture();
    wireMocks(fx);

    const result = await getCustomerPortalSubscriptions(
      String(fx.customerId),
      String(fx.shopId)
    );

    expect(result.subscriptions).toHaveLength(3);
    // Active morning first, then active evening, then paused
    expect(result.subscriptions.map((s) => s.subscriptionCode)).toEqual([
      'SUB-001',
      'SUB-002',
      'SUB-003',
    ]);
    expect(result.subscriptions[0].effectivePricePaise).toBe(6000);
    expect(result.subscriptions[0].pricingMode).toBe('STANDARD_RATE');
    expect(result.subscriptions[1].effectivePricePaise).toBe(9000);
    expect(result.subscriptions[1].pricingMode).toBe('CUSTOMER_FIXED_RATE');
    expect(result.subscriptions[1].fulfilmentMode).toBe('STORE_PICKUP');
    expect(result.subscriptions[1].frequency).toBe('ALTERNATE_DAYS');

    const serialized = JSON.stringify(result);
    expect(serialized).not.toContain('INTERNAL REV NOTE');
    expect(serialized).not.toContain('INTERNAL CURD NOTE');
  });

  it('6. preserves read-only historical access when shop subscription is EXPIRED', async () => {
    const fx = makeFixture({ subscriptionStatus: SUBSCRIPTION_STATUS.EXPIRED });
    wireMocks(fx);

    const dashboard = await getCustomerPortalDashboard(
      String(fx.customerId),
      String(fx.shopId)
    );
    expect(dashboard.subscriptionState.isReadOnly).toBe(true);
    expect(dashboard.permissions.readOnlyHistoricalAccess).toBe(true);
    expect(dashboard.permissions.canModifyOrders).toBe(false);
    expect(dashboard.permissions.canSubmitPayments).toBe(false);

    const cal = await getCustomerPortalCalendar(
      String(fx.customerId),
      String(fx.shopId),
      fx.currentMonth
    );
    expect(cal.subscriptionState.isReadOnly).toBe(true);
  });

  it('7. isolates customers strictly to req.auth user and req.tenantShopId', async () => {
    const fx = makeFixture();
    wireMocks(fx);

    // Cross-shop request rejected
    await expect(
      getCustomerPortalDashboard(String(fx.customerId), String(fx.otherShopId))
    ).rejects.toMatchObject({ statusCode: 404 });

    // Cross-customer request rejected
    await expect(
      getCustomerPortalCalendar(
        String(fx.otherCustomerId),
        String(fx.shopId),
        fx.currentMonth
      )
    ).rejects.toMatchObject({ statusCode: 404 });

    // Controllers ignore spoofed params/query/body
    const makeRes = () => {
      const res: Record<string, any> = { statusCode: 200, body: null };
      res.status = (code: number) => {
        res.statusCode = code;
        return res;
      };
      res.json = (payload: any) => {
        res.body = payload;
        return res;
      };
      return res;
    };

    const req = {
      auth: { user: { _id: fx.customerId, role: USER_ROLES.CUSTOMER } },
      tenantShopId: String(fx.shopId),
      query: { customerId: String(fx.otherCustomerId), shopId: String(fx.otherShopId) },
      validatedQuery: { month: fx.currentMonth },
    } as unknown as Request;

    const dashRes = makeRes();
    await handleGetCustomerPortalDashboard(req, dashRes as unknown as Response);
    expect(dashRes.body.data.customer._id).toBe(String(fx.customerId));

    const subsRes = makeRes();
    await handleGetCustomerPortalSubscriptions(req, subsRes as unknown as Response);
    expect(subsRes.body.data.customer._id).toBe(String(fx.customerId));

    const calRes = makeRes();
    await handleGetCustomerPortalCalendar(req, calRes as unknown as Response);
    expect(calRes.body.data.customer._id).toBe(String(fx.customerId));
  });

  it('8. enables only Home, My Milk, Calendar, and Profile in CustomerShell (Bills stays hidden)', () => {
    const repoRoot = path.resolve(import.meta.dirname, '../..');
    const shellSource = fs.readFileSync(
      path.join(repoRoot, 'src/layouts/CustomerShell.tsx'),
      'utf8'
    );
    expect(shellSource).toMatch(/to:\s*'\/customer'[\s\S]*?implemented:\s*true/);
    expect(shellSource).toMatch(
      /to:\s*'\/customer\/my-milk'[\s\S]*?implemented:\s*true/
    );
    expect(shellSource).toMatch(
      /to:\s*'\/customer\/calendar'[\s\S]*?implemented:\s*true/
    );
    expect(shellSource).toMatch(
      /to:\s*'\/customer\/bills'[\s\S]*?implemented:\s*true/
    );
    expect(shellSource).toMatch(
      /to:\s*'\/customer\/profile'[\s\S]*?implemented:\s*true/
    );
    expect(shellSource).toContain('grid-cols-5');
  });

  it('9. keeps English, Hindi, and Telugu customer portal auth translation keys in parity', async () => {
    const en = (await import('../../src/i18n/locales/en-IN/auth.ts')).default;
    const hi = (await import('../../src/i18n/locales/hi-IN/auth.ts')).default;
    const te = (await import('../../src/i18n/locales/te-IN/auth.ts')).default;

    const flatten = (obj: Record<string, unknown>, prefix = ''): string[] => {
      const keys: string[] = [];
      for (const [k, v] of Object.entries(obj)) {
        const next = prefix ? `${prefix}.${k}` : k;
        if (v && typeof v === 'object') {
          keys.push(...flatten(v as Record<string, unknown>, next));
        } else {
          keys.push(next);
        }
      }
      return keys.sort();
    };

    const enKeys = flatten(en.customerPortal as unknown as Record<string, unknown>);
    const hiKeys = flatten(hi.customerPortal as unknown as Record<string, unknown>);
    const teKeys = flatten(te.customerPortal as unknown as Record<string, unknown>);

    expect(hiKeys).toEqual(enKeys);
    expect(teKeys).toEqual(enKeys);
  });
});
