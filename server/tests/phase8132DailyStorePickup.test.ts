import mongoose from 'mongoose';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CUSTOMER_DELIVERY_EXCEPTION_TYPES,
  CUSTOMER_STATUS,
  CUSTOMER_SUBSCRIPTION_STATUS,
  DELIVERY_BILLING_LOCK_STATUS,
  DELIVERY_ITEM_SOURCE_TYPES,
  DELIVERY_ITEM_STATUS,
  DELIVERY_RATE_STATUS,
  DELIVERY_UNDO_WINDOW_MINUTES,
  FULFILMENT_MODES,
  OPERATIONAL_EXCEPTION_STATUS,
  PICKUP_ITEM_STATUS,
  PICKUP_STOP_STATUS,
  PRODUCT_STATUS,
  STORE_PICKUP_BILLING_INTEGRATION_READY,
  SUBSCRIPTION_DELIVERY_SHIFTS,
  SUBSCRIPTION_PRICING_MODES,
  USER_ROLES,
} from '../src/constants/domain.ts';
import { AuditLogModel } from '../src/models/AuditLog.ts';
import { BillingPeriodModel } from '../src/models/BillingPeriod.ts';
import { CustomerModel } from '../src/models/Customer.ts';
import { CustomerDeliveryExceptionModel } from '../src/models/CustomerDeliveryException.ts';
import { CustomerStatusHistoryModel } from '../src/models/CustomerStatusHistory.ts';
import { CustomerSubscriptionModel } from '../src/models/CustomerSubscription.ts';
import { CustomerSubscriptionRevisionModel } from '../src/models/CustomerSubscriptionRevision.ts';
import { DeliveryEventModel } from '../src/models/DeliveryEvent.ts';
import { DeliveryItemModel } from '../src/models/DeliveryItem.ts';
import { DeliveryOperationRequestModel } from '../src/models/DeliveryOperationRequest.ts';
import { DeliveryStopModel } from '../src/models/DeliveryStop.ts';
import { ProductModel } from '../src/models/Product.ts';
import { ProductPriceModel } from '../src/models/ProductPrice.ts';
import { ShopModel } from '../src/models/Shop.ts';
import { ShopHolidayModel } from '../src/models/ShopHoliday.ts';
import { ShopSubscriptionModel } from '../src/models/ShopSubscription.ts';
import { UserModel } from '../src/models/User.ts';
import { createCustomerSubscription, updateCustomerSubscription } from '../src/services/customerSubscriptionService.ts';
import {
  addExtraPickupItem,
  cancelPickupItem,
  confirmPickupItem,
  generateDailyPickups,
  getPickupItemHistory,
  listDailyPickups,
  markPickupItemNotCollected,
  undoPickupItem,
} from '../src/services/pickupService.ts';
import {
  derivePickupStopStatus,
  isStorePickupSubscriptionActivationAllowed,
  mapPickupConfirmationStatuses,
  resolveFulfilmentMode,
  resolvePickupItemStatus,
} from '../src/utils/pickupMath.ts';
import { buildPermissionsForResponsibility } from '../src/utils/permissions.ts';
import {
  addExtraPickupItemSchema,
  confirmPickupItemSchema,
} from '../src/validators/schemas.ts';

function mockChain<T>(value: T) {
  const chain: Record<string, unknown> = {
    sort: () => chain,
    select: () => chain,
    session: () => chain,
    skip: () => chain,
    limit: () => chain,
    lean: async () => value,
    then: (resolve: (v: T) => unknown, reject?: (e: unknown) => unknown) =>
      Promise.resolve(value).then(resolve, reject),
  };
  return chain;
}

function stubNoTransaction() {
  vi.spyOn(mongoose, 'startSession').mockResolvedValue({
    withTransaction: async (fn: () => Promise<unknown>) => fn(),
    endSession: async () => undefined,
    inTransaction: () => false,
  } as unknown as mongoose.ClientSession);
}

function stubOpenBillingAndNoReplay() {
  vi.spyOn(BillingPeriodModel, 'findOne').mockReturnValue(mockChain(null) as never);
  vi.spyOn(DeliveryOperationRequestModel, 'findOne').mockReturnValue(
    mockChain(null) as never
  );
  vi.spyOn(DeliveryOperationRequestModel, 'create').mockResolvedValue(
    [] as never
  );
  vi.spyOn(AuditLogModel, 'create').mockResolvedValue([] as never);
  vi.spyOn(DeliveryEventModel, 'create').mockResolvedValue([] as never);
  vi.spyOn(ShopSubscriptionModel, 'findOne').mockReturnValue(
    mockChain({
      status: 'ACTIVE',
      moduleEntitlements: [
        {
          module: 'DELIVERY',
          status: 'ACTIVE',
          source: 'PLATFORM_GRANTED',
          effectiveFrom: new Date('2025-01-01T00:00:00Z'),
          expiresAt: null,
          isComplimentary: false,
          reason: null,
        },
        {
          module: 'PICKUP',
          status: 'ACTIVE',
          source: 'PLATFORM_GRANTED',
          effectiveFrom: new Date('2025-01-01T00:00:00Z'),
          expiresAt: null,
          isComplimentary: false,
          reason: null,
        },
      ],
    }) as never
  );
}

describe('Phase 8.13.2 — Daily Store Pickup Management', () => {
  const shopId = new mongoose.Types.ObjectId();
  const otherShopId = new mongoose.Types.ObjectId();
  const ownerUserId = new mongoose.Types.ObjectId();
  const empUserId = new mongoose.Types.ObjectId();
  const otherEmpUserId = new mongoose.Types.ObjectId();
  const customerId = new mongoose.Types.ObjectId();
  const productId = new mongoose.Types.ObjectId();
  const subId = new mongoose.Types.ObjectId();
  const revId = new mongoose.Types.ObjectId();
  const stopId = new mongoose.Types.ObjectId();
  const itemId = new mongoose.Types.ObjectId();

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // -------------------------------------------------------------------------
  // 1. Pure domain math & safety gates
  // -------------------------------------------------------------------------
  it('defaults legacy records without fulfilmentMode to HOME_DELIVERY', () => {
    expect(resolveFulfilmentMode(undefined)).toBe(FULFILMENT_MODES.HOME_DELIVERY);
    expect(resolveFulfilmentMode(null)).toBe(FULFILMENT_MODES.HOME_DELIVERY);
    expect(resolveFulfilmentMode('HOME_DELIVERY')).toBe(
      FULFILMENT_MODES.HOME_DELIVERY
    );
    expect(resolveFulfilmentMode('STORE_PICKUP')).toBe(
      FULFILMENT_MODES.STORE_PICKUP
    );
  });

  it('enforces env flag and shop opt-in for STORE_PICKUP subscription activation once Phase 8.13.4 billing is ready', () => {
    expect(STORE_PICKUP_BILLING_INTEGRATION_READY).toBe(true);
    expect(isStorePickupSubscriptionActivationAllowed(true, true)).toBe(true);
    expect(isStorePickupSubscriptionActivationAllowed(false, true)).toBe(false);
    expect(isStorePickupSubscriptionActivationAllowed(true, false)).toBe(false);
  });

  it('maps confirmation quantities to COLLECTED / PARTIALLY_COLLECTED and derives stop statuses', () => {
    expect(mapPickupConfirmationStatuses(1000, 1000)).toEqual({
      pickupStatus: PICKUP_ITEM_STATUS.COLLECTED,
      deliveryItemStatus: DELIVERY_ITEM_STATUS.DELIVERED,
    });
    expect(mapPickupConfirmationStatuses(1000, 500)).toEqual({
      pickupStatus: PICKUP_ITEM_STATUS.PARTIALLY_COLLECTED,
      deliveryItemStatus: DELIVERY_ITEM_STATUS.DELIVERED,
    });
    expect(
      resolvePickupItemStatus({
        status: DELIVERY_ITEM_STATUS.DELIVERED,
        scheduledQuantityBase: 1000,
        deliveredQuantityBase: 500,
      })
    ).toBe(PICKUP_ITEM_STATUS.PARTIALLY_COLLECTED);

    expect(
      derivePickupStopStatus([
        PICKUP_ITEM_STATUS.COLLECTED,
        PICKUP_ITEM_STATUS.COLLECTED,
      ]).pickupStatus
    ).toBe(PICKUP_STOP_STATUS.COLLECTED);
    expect(
      derivePickupStopStatus([
        PICKUP_ITEM_STATUS.COLLECTED,
        PICKUP_ITEM_STATUS.PENDING,
      ]).pickupStatus
    ).toBe(PICKUP_STOP_STATUS.PARTIALLY_COLLECTED);
    expect(
      derivePickupStopStatus([PICKUP_ITEM_STATUS.NOT_COLLECTED]).pickupStatus
    ).toBe(PICKUP_STOP_STATUS.NOT_COLLECTED);
    expect(
      derivePickupStopStatus([PICKUP_ITEM_STATUS.CANCELLED]).pickupStatus
    ).toBe(PICKUP_STOP_STATUS.CANCELLED);
  });

  it('rejects negative quantities and client-supplied price fields via strict Zod schemas', () => {
    expect(
      confirmPickupItemSchema.safeParse({ actualQuantityBase: 0 }).success
    ).toBe(false);
    expect(
      confirmPickupItemSchema.safeParse({ extraQuantityBase: -100 }).success
    ).toBe(false);
    expect(
      confirmPickupItemSchema.safeParse({
        actualQuantityBase: 500,
        pricePaiseSnapshot: 100,
      }).success
    ).toBe(false);
    expect(
      addExtraPickupItemSchema.safeParse({
        productId: String(productId),
        quantityBase: 500,
        operationId: 'op-12345',
        actualAmountPaise: 50,
      }).success
    ).toBe(false);
  });

  it('blocks creating or switching a subscription to STORE_PICKUP with 409 STORE_PICKUP_ACTIVATION_GATED', async () => {
    vi.spyOn(ShopModel, 'findById').mockReturnValue(
      mockChain({ storePickupSettings: { enabled: true } }) as never
    );
    vi.spyOn(ShopSubscriptionModel, 'findOne').mockReturnValue(
      mockChain({
        status: 'ACTIVE',
        moduleEntitlements: [
          {
            module: 'DELIVERY',
            status: 'ACTIVE',
            source: 'PLATFORM_GRANTED',
            effectiveFrom: new Date('2025-01-01T00:00:00Z'),
            expiresAt: null,
            isComplimentary: false,
            reason: null,
          },
          {
            module: 'PICKUP',
            status: 'ACTIVE',
            source: 'PLATFORM_GRANTED',
            effectiveFrom: new Date('2025-01-01T00:00:00Z'),
            expiresAt: null,
            isComplimentary: false,
            reason: null,
          },
        ],
      }) as never
    );

    await expect(
      createCustomerSubscription(shopId, String(customerId), ownerUserId, {
        productId: String(productId),
        quantityBase: 1000,
        frequency: 'DAILY',
        deliveryShift: SUBSCRIPTION_DELIVERY_SHIFTS.MORNING,
        fulfilmentMode: FULFILMENT_MODES.STORE_PICKUP,
        pricingMode: SUBSCRIPTION_PRICING_MODES.STANDARD_RATE,
      })
    ).rejects.toMatchObject({
      statusCode: 409,
      code: 'STORE_PICKUP_ACTIVATION_GATED',
    });

    await expect(
      updateCustomerSubscription(shopId, String(subId), ownerUserId, {
        fulfilmentMode: FULFILMENT_MODES.STORE_PICKUP,
      })
    ).rejects.toMatchObject({
      statusCode: 409,
      code: 'STORE_PICKUP_ACTIVATION_GATED',
    });
  });

  // -------------------------------------------------------------------------
  // 2. Daily pickup generation: recurrence, shift, exceptions, conflict safety
  // -------------------------------------------------------------------------
  function setupGenerationFixtures(overrides?: {
    targetDate?: string;
    fulfilmentMode?: 'HOME_DELIVERY' | 'STORE_PICKUP';
    holidays?: unknown[];
    customerExceptions?: unknown[];
    existingItems?: unknown[];
    existingStops?: unknown[];
  }) {
    const createdStops: unknown[] = [];
    const createdItems: unknown[] = [];
    stubNoTransaction();
    stubOpenBillingAndNoReplay();

    vi.spyOn(ShopModel, 'findById').mockReturnValue(
      mockChain({
        storePickupSettings: {
          enabled: true,
          morningPickupEnabled: true,
          eveningPickupEnabled: true,
        },
      }) as never
    );
    vi.spyOn(CustomerModel, 'find').mockReturnValue(
      mockChain([
        {
          _id: customerId,
          customerCode: 'CUST-001',
          fullName: 'Asha Devi',
          mobile: '9876543210',
          status: CUSTOMER_STATUS.ACTIVE,
          addressLine1: 'MG Road',
          assignedEmployeeId: null,
          routeId: null,
        },
      ]) as never
    );
    vi.spyOn(CustomerStatusHistoryModel, 'find').mockReturnValue(
      mockChain([
        {
          customerId,
          newStatus: CUSTOMER_STATUS.ACTIVE,
          effectiveDate: '2026-01-01',
        },
      ]) as never
    );
    vi.spyOn(CustomerSubscriptionModel, 'find').mockReturnValue(
      mockChain([
        {
          _id: subId,
          customerId,
          productId,
          deliveryShift: SUBSCRIPTION_DELIVERY_SHIFTS.MORNING,
          fulfilmentMode: overrides?.fulfilmentMode ?? FULFILMENT_MODES.STORE_PICKUP,
          status: CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE,
        },
      ]) as never
    );
    vi.spyOn(CustomerSubscriptionRevisionModel, 'find').mockReturnValue(
      mockChain([
        {
          _id: revId,
          subscriptionId: subId,
          revisionNumber: 1,
          effectiveFromDate: '2026-01-01',
          effectiveToDateExclusive: null,
          lifecycleStatus: CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE,
          fulfilmentMode: overrides?.fulfilmentMode ?? FULFILMENT_MODES.STORE_PICKUP,
          quantityBase: 1000,
          frequency: 'DAILY',
          selectedWeekdays: [],
          intervalDays: null,
          recurrenceAnchorDate: '2026-01-01',
          deliveryShift: SUBSCRIPTION_DELIVERY_SHIFTS.MORNING,
          pricingMode: SUBSCRIPTION_PRICING_MODES.STANDARD_RATE,
        },
      ]) as never
    );
    vi.spyOn(ShopHolidayModel, 'find').mockReturnValue(
      mockChain(overrides?.holidays ?? []) as never
    );
    vi.spyOn(CustomerDeliveryExceptionModel, 'find').mockReturnValue(
      mockChain(overrides?.customerExceptions ?? []) as never
    );
    vi.spyOn(ProductModel, 'find').mockReturnValue(
      mockChain([
        {
          _id: productId,
          name: 'Buffalo Milk',
          baseUnit: 'ML',
          displayUnit: 'LITRE',
          pricingQuantityBase: 1000,
          status: PRODUCT_STATUS.ACTIVE,
        },
      ]) as never
    );
    vi.spyOn(ProductPriceModel, 'find').mockReturnValue(
      mockChain([
        {
          _id: new mongoose.Types.ObjectId(),
          productId,
          pricePaise: 7000,
          pricingQuantityBase: 1000,
          effectiveFromDate: '2026-01-01',
          effectiveToDateExclusive: null,
          status: 'ACTIVE',
        },
      ]) as never
    );
    vi.spyOn(DeliveryItemModel, 'find').mockReturnValue(
      mockChain(overrides?.existingItems ?? []) as never
    );
    vi.spyOn(DeliveryStopModel, 'find').mockReturnValue(
      mockChain(overrides?.existingStops ?? []) as never
    );
    vi.spyOn(DeliveryStopModel, 'create').mockImplementation(async (docs: unknown) => {
      const doc = {
        _id: stopId,
        ...(Array.isArray(docs) ? docs[0] : (docs as object)),
      };
      createdStops.push(doc);
      return [doc] as never;
    });
    vi.spyOn(DeliveryItemModel, 'create').mockImplementation(async (docs: unknown) => {
      const doc = {
        _id: itemId,
        ...(Array.isArray(docs) ? docs[0] : (docs as object)),
      };
      createdItems.push(doc);
      return [doc] as never;
    });

    return { createdStops, createdItems };
  }

  it('generates STORE_PICKUP stop/item without requiring route or employee assignment', async () => {
    const { createdStops, createdItems } = setupGenerationFixtures();
    const res = await generateDailyPickups({
      shopId,
      actorUserId: ownerUserId,
      actorRole: USER_ROLES.SHOP_OWNER,
      date: '2026-06-15',
      shift: 'MORNING',
    });

    expect(res.createdStops).toBe(1);
    expect(res.createdItems).toBe(1);
    const stop = createdStops[0] as Record<string, unknown>;
    expect(stop.fulfilmentMode).toBe(FULFILMENT_MODES.STORE_PICKUP);
    expect(stop.assignedEmployeeId).toBeNull();
    expect(stop.routeId).toBeNull();
    const item = createdItems[0] as Record<string, unknown>;
    expect(item.occurrenceKey).toBe(`REC:${String(subId)}:2026-06-15:MORNING`);
    expect(item.estimatedAmountPaise).toBe(7000);
    expect(item.actualAmountPaise).toBe(0);
  });

  it('skips HOME_DELIVERY subscriptions, shop holidays, customer vacations, and applies quantity overrides', async () => {
    setupGenerationFixtures({ fulfilmentMode: FULFILMENT_MODES.HOME_DELIVERY });
    const homeRes = await generateDailyPickups({
      shopId,
      actorUserId: ownerUserId,
      actorRole: USER_ROLES.SHOP_OWNER,
      date: '2026-06-15',
    });
    expect(homeRes.totalEligible).toBe(0);

    vi.restoreAllMocks();
    setupGenerationFixtures({
      holidays: [
        {
          _id: new mongoose.Types.ObjectId(),
          status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
          scopeType: 'ALL_SHOP',
          applicableShift: 'ALL_SHIFTS',
          startDate: '2026-06-15',
          endDateInclusive: '2026-06-15',
          reason: 'Festival holiday',
        },
      ],
    });
    const holidayRes = await generateDailyPickups({
      shopId,
      actorUserId: ownerUserId,
      actorRole: USER_ROLES.SHOP_OWNER,
      date: '2026-06-15',
    });
    expect(holidayRes.skippedSuppressed).toBe(1);
    expect(holidayRes.createdItems).toBe(0);

    vi.restoreAllMocks();
    setupGenerationFixtures({
      customerExceptions: [
        {
          _id: new mongoose.Types.ObjectId(),
          customerId,
          scopeType: 'ALL_CUSTOMER_SUBSCRIPTIONS',
          customerSubscriptionId: null,
          exceptionType: CUSTOMER_DELIVERY_EXCEPTION_TYPES.VACATION,
          status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
          applicableShift: 'ALL_SHIFTS',
          startDate: '2026-06-14',
          endDateInclusive: '2026-06-16',
          reason: 'Out of town',
        },
      ],
    });
    const vacationRes = await generateDailyPickups({
      shopId,
      actorUserId: ownerUserId,
      actorRole: USER_ROLES.SHOP_OWNER,
      date: '2026-06-15',
    });
    expect(vacationRes.skippedSuppressed).toBe(1);

    vi.restoreAllMocks();
    const { createdItems } = setupGenerationFixtures({
      customerExceptions: [
        {
          _id: new mongoose.Types.ObjectId(),
          customerId,
          scopeType: 'SPECIFIC_SUBSCRIPTION',
          customerSubscriptionId: subId,
          exceptionType: CUSTOMER_DELIVERY_EXCEPTION_TYPES.QUANTITY_OVERRIDE,
          status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
          applicableShift: 'MORNING',
          startDate: '2026-06-15',
          endDateInclusive: '2026-06-15',
          overrideQuantityBase: 1500,
          reason: 'Guests visiting',
        },
      ],
    });
    const overrideRes = await generateDailyPickups({
      shopId,
      actorUserId: ownerUserId,
      actorRole: USER_ROLES.SHOP_OWNER,
      date: '2026-06-15',
    });
    expect(overrideRes.createdItems).toBe(1);
    expect((createdItems[0] as Record<string, unknown>).scheduledQuantityBase).toBe(
      1500
    );
    expect((createdItems[0] as Record<string, unknown>).estimatedAmountPaise).toBe(
      10500
    );
  });

  it('prevents duplicate pickups, simultaneous home delivery conflict, and hybrid stops', async () => {
    const occKey = `REC:${String(subId)}:2026-06-15:MORNING`;
    setupGenerationFixtures({
      existingItems: [{ occurrenceKey: occKey, fulfilmentMode: 'HOME_DELIVERY' }],
    });
    const conflictRes = await generateDailyPickups({
      shopId,
      actorUserId: ownerUserId,
      actorRole: USER_ROLES.SHOP_OWNER,
      date: '2026-06-15',
    });
    expect(conflictRes.skippedHomeDeliveryConflict).toBe(1);
    expect(conflictRes.createdItems).toBe(0);

    vi.restoreAllMocks();
    setupGenerationFixtures({
      existingItems: [{ occurrenceKey: occKey, fulfilmentMode: 'STORE_PICKUP' }],
    });
    const dupRes = await generateDailyPickups({
      shopId,
      actorUserId: ownerUserId,
      actorRole: USER_ROLES.SHOP_OWNER,
      date: '2026-06-15',
    });
    expect(dupRes.skippedExisting).toBe(1);
    expect(dupRes.createdItems).toBe(0);

    vi.restoreAllMocks();
    setupGenerationFixtures({
      existingStops: [
        {
          _id: stopId,
          customerId,
          deliveryShift: 'MORNING',
          fulfilmentMode: 'HOME_DELIVERY',
        },
      ],
    });
    vi.spyOn(DeliveryStopModel, 'findOneAndUpdate').mockReturnValue(
      mockChain({
        _id: stopId,
        customerId,
        deliveryShift: 'MORNING',
        fulfilmentMode: 'HOME_DELIVERY',
        hasMixedFulfilment: true,
        pickupStatus: PICKUP_STOP_STATUS.PENDING,
      }) as never
    );
    const hybridRes = await generateDailyPickups({
      shopId,
      actorUserId: ownerUserId,
      actorRole: USER_ROLES.SHOP_OWNER,
      date: '2026-06-15',
    });
    expect(hybridRes.skippedHybridConflict).toBe(0);
    expect(hybridRes.attachedToMixedStops).toBe(1);
    expect(hybridRes.createdItems).toBe(1);
  });

  // -------------------------------------------------------------------------
  // 3. Confirmation, partial quantity, concurrency, locking, permissions
  // -------------------------------------------------------------------------
  function makePendingPickupItem(extra?: Record<string, unknown>) {
    return {
      _id: itemId,
      shopId,
      deliveryStopId: stopId,
      customerId,
      deliveryDate: '2026-06-15',
      deliveryShift: SUBSCRIPTION_DELIVERY_SHIFTS.MORNING,
      fulfilmentMode: FULFILMENT_MODES.STORE_PICKUP,
      sourceType: DELIVERY_ITEM_SOURCE_TYPES.RECURRING_SUBSCRIPTION,
      subscriptionId: subId,
      productId,
      productNameSnapshot: 'Buffalo Milk',
      baseUnitSnapshot: 'ML',
      displayUnitSnapshot: 'LITRE',
      occurrenceKey: `REC:${String(subId)}:2026-06-15:MORNING`,
      scheduledQuantityBase: 1000,
      deliveredQuantityBase: 0,
      extraQuantityBase: 0,
      pricingModeSnapshot: SUBSCRIPTION_PRICING_MODES.STANDARD_RATE,
      pricePaiseSnapshot: 7000,
      pricingQuantityBaseSnapshot: 1000,
      rateStatus: DELIVERY_RATE_STATUS.RESOLVED,
      estimatedAmountPaise: 7000,
      actualAmountPaise: 0,
      status: DELIVERY_ITEM_STATUS.PENDING,
      pickupStatus: PICKUP_ITEM_STATUS.PENDING,
      previousPickupStatus: null,
      billingLockStatus: DELIVERY_BILLING_LOCK_STATUS.UNLOCKED,
      lockedInvoiceId: null,
      version: 1,
      ...extra,
    };
  }

  it('confirms partial pickup for actual collected quantity only and strips pricing for employees', async () => {
    stubNoTransaction();
    stubOpenBillingAndNoReplay();
    const pending = makePendingPickupItem();

    vi.spyOn(DeliveryItemModel, 'findOne').mockReturnValue(
      mockChain(pending) as never
    );
    let capturedSet: Record<string, unknown> = {};
    vi.spyOn(DeliveryItemModel, 'findOneAndUpdate').mockImplementation(((
      _q: unknown,
      update: unknown
    ) => {
      capturedSet = (update as { $set: Record<string, unknown> }).$set;
      return Promise.resolve({ ...pending, ...capturedSet, version: 2 });
    }) as never);
    vi.spyOn(DeliveryItemModel, 'find').mockReturnValue(
      mockChain([{ ...pending, pickupStatus: PICKUP_ITEM_STATUS.PARTIALLY_COLLECTED }]) as never
    );
    vi.spyOn(DeliveryStopModel, 'findOne').mockReturnValue(
      mockChain({
        _id: stopId,
        fulfilmentMode: FULFILMENT_MODES.STORE_PICKUP,
        hasMixedFulfilment: false,
      }) as never
    );
    vi.spyOn(DeliveryStopModel, 'findOneAndUpdate').mockResolvedValue({
      _id: stopId,
      pickupStatus: PICKUP_STOP_STATUS.PARTIALLY_COLLECTED,
    } as never);
    vi.spyOn(UserModel, 'findById').mockReturnValue(
      mockChain({ name: 'Ravi Counter' }) as never
    );

    const empPerms = buildPermissionsForResponsibility('STORE_PICKUP_ONLY');
    const result = await confirmPickupItem({
      shopId,
      itemId: String(itemId),
      actorUserId: empUserId,
      actorRole: USER_ROLES.DELIVERY_EMPLOYEE,
      employeePermissions: empPerms,
      actualQuantityBase: 500,
      extraQuantityBase: 0,
      includePricing: false,
      idempotencyKey: 'confirm-op-1',
    });

    expect(capturedSet.pickupStatus).toBe(PICKUP_ITEM_STATUS.PARTIALLY_COLLECTED);
    expect(capturedSet.deliveredQuantityBase).toBe(500);
    expect(capturedSet.actualAmountPaise).toBe(3500);

    const serialized = result.item as Record<string, unknown>;
    expect(serialized.pickupStatus).toBe(PICKUP_ITEM_STATUS.PARTIALLY_COLLECTED);
    expect(serialized.pricePaiseSnapshot).toBeUndefined();
    expect(serialized.actualAmountPaise).toBeUndefined();
    expect(serialized.estimatedAmountPaise).toBeUndefined();
  });

  it('enforces granular employee permissions on quantity adjustment, extra quantity, and not-collected', async () => {
    stubNoTransaction();
    stubOpenBillingAndNoReplay();
    const pending = makePendingPickupItem();
    vi.spyOn(DeliveryItemModel, 'findOne').mockReturnValue(
      mockChain(pending) as never
    );

    const confirmOnlyPerms = {
      ...buildPermissionsForResponsibility('STORE_PICKUP_ONLY'),
      canAdjustPickupQuantity: false,
      canAddExtraPickupItems: false,
      canMarkPickupNotCollected: false,
    };

    await expect(
      confirmPickupItem({
        shopId,
        itemId: String(itemId),
        actorUserId: empUserId,
        actorRole: USER_ROLES.DELIVERY_EMPLOYEE,
        employeePermissions: confirmOnlyPerms,
        actualQuantityBase: 500,
        includePricing: false,
      })
    ).rejects.toMatchObject({ statusCode: 403, code: 'PICKUP_QUANTITY_ADJUST_DENIED' });

    await expect(
      confirmPickupItem({
        shopId,
        itemId: String(itemId),
        actorUserId: empUserId,
        actorRole: USER_ROLES.DELIVERY_EMPLOYEE,
        employeePermissions: confirmOnlyPerms,
        actualQuantityBase: 1000,
        extraQuantityBase: 250,
        includePricing: false,
      })
    ).rejects.toMatchObject({ statusCode: 403, code: 'PICKUP_EXTRA_ITEM_DENIED' });

    await expect(
      markPickupItemNotCollected({
        shopId,
        itemId: String(itemId),
        actorUserId: empUserId,
        actorRole: USER_ROLES.DELIVERY_EMPLOYEE,
        employeePermissions: confirmOnlyPerms,
        includePricing: false,
      })
    ).rejects.toMatchObject({ statusCode: 403, code: 'PICKUP_NOT_COLLECTED_DENIED' });

    await expect(
      cancelPickupItem({
        shopId,
        itemId: String(itemId),
        actorUserId: empUserId,
        actorRole: USER_ROLES.DELIVERY_EMPLOYEE,
      })
    ).rejects.toMatchObject({ statusCode: 403, code: 'PICKUP_CANCEL_OWNER_ONLY' });
  });

  it('blocks duplicate confirmation, concurrent modification, locked items, and cross-shop access', async () => {
    stubNoTransaction();
    stubOpenBillingAndNoReplay();

    // Locked item
    vi.spyOn(DeliveryItemModel, 'findOne').mockReturnValueOnce(
      mockChain(
        makePendingPickupItem({
          billingLockStatus: DELIVERY_BILLING_LOCK_STATUS.LOCKED,
        })
      ) as never
    );
    await expect(
      confirmPickupItem({
        shopId,
        itemId: String(itemId),
        actorUserId: ownerUserId,
        actorRole: USER_ROLES.SHOP_OWNER,
        includePricing: true,
      })
    ).rejects.toMatchObject({ statusCode: 409, code: 'PICKUP_ITEM_LOCKED' });

    // Already processed
    vi.spyOn(DeliveryItemModel, 'findOne').mockReturnValueOnce(
      mockChain(
        makePendingPickupItem({
          status: DELIVERY_ITEM_STATUS.DELIVERED,
          pickupStatus: PICKUP_ITEM_STATUS.COLLECTED,
        })
      ) as never
    );
    await expect(
      confirmPickupItem({
        shopId,
        itemId: String(itemId),
        actorUserId: ownerUserId,
        actorRole: USER_ROLES.SHOP_OWNER,
        includePricing: true,
      })
    ).rejects.toMatchObject({ statusCode: 409, code: 'PICKUP_ALREADY_PROCESSED' });

    // Atomic findOneAndUpdate returns null (race lost)
    vi.spyOn(DeliveryItemModel, 'findOne').mockReturnValueOnce(
      mockChain(makePendingPickupItem()) as never
    );
    vi.spyOn(DeliveryItemModel, 'findOneAndUpdate').mockResolvedValueOnce(
      null as never
    );
    await expect(
      confirmPickupItem({
        shopId,
        itemId: String(itemId),
        actorUserId: ownerUserId,
        actorRole: USER_ROLES.SHOP_OWNER,
        includePricing: true,
      })
    ).rejects.toMatchObject({
      statusCode: 409,
      code: 'PICKUP_CONCURRENT_MODIFICATION',
    });

    // Cross-shop isolation -> 404
    vi.spyOn(DeliveryItemModel, 'findOne').mockReturnValueOnce(
      mockChain(null) as never
    );
    await expect(
      getPickupItemHistory({
        shopId: otherShopId,
        itemId: String(itemId),
        includePricing: false,
      })
    ).rejects.toMatchObject({ statusCode: 404, code: 'PICKUP_ITEM_NOT_FOUND' });
  });

  it('enforces undo eligibility (own within window vs expired or other actor vs shop owner)', async () => {
    stubNoTransaction();
    stubOpenBillingAndNoReplay();
    const empPerms = buildPermissionsForResponsibility('STORE_PICKUP_ONLY');

    // Another employee's confirmation -> 403
    vi.spyOn(DeliveryItemModel, 'findOne').mockReturnValueOnce(
      mockChain(
        makePendingPickupItem({
          status: DELIVERY_ITEM_STATUS.DELIVERED,
          pickupStatus: PICKUP_ITEM_STATUS.COLLECTED,
          collectedBy: otherEmpUserId,
          collectedAt: new Date(),
        })
      ) as never
    );
    await expect(
      undoPickupItem({
        shopId,
        itemId: String(itemId),
        actorUserId: empUserId,
        actorRole: USER_ROLES.DELIVERY_EMPLOYEE,
        employeePermissions: empPerms,
        includePricing: false,
      })
    ).rejects.toMatchObject({ statusCode: 403, code: 'PICKUP_UNDO_NOT_ALLOWED' });

    // Expired confirmation -> 403 for employee
    const expiredDate = new Date(
      Date.now() - (DELIVERY_UNDO_WINDOW_MINUTES + 5) * 60 * 1000
    );
    vi.spyOn(DeliveryItemModel, 'findOne').mockReturnValueOnce(
      mockChain(
        makePendingPickupItem({
          status: DELIVERY_ITEM_STATUS.DELIVERED,
          pickupStatus: PICKUP_ITEM_STATUS.COLLECTED,
          collectedBy: empUserId,
          collectedAt: expiredDate,
        })
      ) as never
    );
    await expect(
      undoPickupItem({
        shopId,
        itemId: String(itemId),
        actorUserId: empUserId,
        actorRole: USER_ROLES.DELIVERY_EMPLOYEE,
        employeePermissions: empPerms,
        includePricing: false,
      })
    ).rejects.toMatchObject({ statusCode: 403, code: 'PICKUP_UNDO_NOT_ALLOWED' });

    // Shop owner can undo expired unlocked item
    const expiredItem = makePendingPickupItem({
      status: DELIVERY_ITEM_STATUS.DELIVERED,
      pickupStatus: PICKUP_ITEM_STATUS.COLLECTED,
      deliveredQuantityBase: 1000,
      collectedBy: empUserId,
      collectedAt: expiredDate,
    });
    vi.spyOn(DeliveryItemModel, 'findOne').mockReturnValueOnce(
      mockChain(expiredItem) as never
    );
    vi.spyOn(DeliveryItemModel, 'findOneAndUpdate').mockResolvedValueOnce({
      ...expiredItem,
      status: DELIVERY_ITEM_STATUS.PENDING,
      pickupStatus: PICKUP_ITEM_STATUS.PENDING,
      previousPickupStatus: PICKUP_ITEM_STATUS.COLLECTED,
      deliveredQuantityBase: 0,
      actualAmountPaise: 0,
      collectedAt: null,
      collectedBy: null,
      version: 2,
    } as never);
    vi.spyOn(DeliveryItemModel, 'find').mockReturnValueOnce(
      mockChain([makePendingPickupItem()]) as never
    );
    vi.spyOn(DeliveryStopModel, 'findOne').mockReturnValueOnce(
      mockChain({
        _id: stopId,
        fulfilmentMode: FULFILMENT_MODES.STORE_PICKUP,
        hasMixedFulfilment: false,
      }) as never
    );
    vi.spyOn(DeliveryStopModel, 'findOneAndUpdate').mockResolvedValueOnce({
      _id: stopId,
      pickupStatus: PICKUP_STOP_STATUS.PENDING,
    } as never);

    const undone = await undoPickupItem({
      shopId,
      itemId: String(itemId),
      actorUserId: ownerUserId,
      actorRole: USER_ROLES.SHOP_OWNER,
      includePricing: true,
    });
    expect((undone.item as Record<string, unknown>).pickupStatus).toBe(
      PICKUP_ITEM_STATUS.PENDING
    );
    expect((undone.item as Record<string, unknown>).previousPickupStatus).toBe(
      PICKUP_ITEM_STATUS.COLLECTED
    );
  });

  it('adds extra pickup item computing price strictly server-side and hides price for employee', async () => {
    stubNoTransaction();
    stubOpenBillingAndNoReplay();
    vi.spyOn(DeliveryStopModel, 'findOne').mockReturnValue(
      mockChain({
        _id: stopId,
        shopId,
        customerId,
        deliveryDate: '2026-06-15',
        deliveryShift: 'MORNING',
        fulfilmentMode: FULFILMENT_MODES.STORE_PICKUP,
      }) as never
    );
    vi.spyOn(ProductModel, 'findOne').mockReturnValue(
      mockChain({
        _id: productId,
        name: 'Curd',
        baseUnit: 'GRAM',
        displayUnit: 'KG',
        pricingQuantityBase: 1000,
        status: PRODUCT_STATUS.ACTIVE,
      }) as never
    );
    vi.spyOn(ProductPriceModel, 'find').mockReturnValue(
      mockChain([
        {
          _id: new mongoose.Types.ObjectId(),
          productId,
          pricePaise: 8000,
          pricingQuantityBase: 1000,
          effectiveFromDate: '2026-01-01',
          effectiveToDateExclusive: null,
          status: 'ACTIVE',
        },
      ]) as never
    );
    let storedDoc: Record<string, unknown> = {};
    vi.spyOn(DeliveryItemModel, 'create').mockImplementation(async (docs: unknown) => {
      storedDoc = {
        _id: new mongoose.Types.ObjectId(),
        ...(Array.isArray(docs) ? docs[0] : (docs as object)),
      };
      return [storedDoc] as never;
    });
    vi.spyOn(DeliveryItemModel, 'find').mockReturnValue(
      mockChain([{ pickupStatus: PICKUP_ITEM_STATUS.COLLECTED, status: 'DELIVERED', scheduledQuantityBase: 500, deliveredQuantityBase: 500 }]) as never
    );
    vi.spyOn(DeliveryStopModel, 'findOneAndUpdate').mockResolvedValue({
      _id: stopId,
      pickupStatus: PICKUP_STOP_STATUS.COLLECTED,
    } as never);
    vi.spyOn(UserModel, 'findById').mockReturnValue(
      mockChain({ name: 'Ravi' }) as never
    );

    const empPerms = buildPermissionsForResponsibility('STORE_PICKUP_ONLY');
    const res = await addExtraPickupItem({
      shopId,
      stopId: String(stopId),
      actorUserId: empUserId,
      actorRole: USER_ROLES.DELIVERY_EMPLOYEE,
      employeePermissions: empPerms,
      productId: String(productId),
      quantityBase: 500,
      markCollectedNow: true,
      includePricing: false,
      operationId: 'extra-op-1',
    });

    expect(storedDoc.actualAmountPaise).toBe(4000);
    expect((res.item as Record<string, unknown>).actualAmountPaise).toBeUndefined();
    expect((res.item as Record<string, unknown>).pricePaiseSnapshot).toBeUndefined();
  });

  it('strips financial metadata from employee pickup queue list and history responses', async () => {
    vi.spyOn(DeliveryStopModel, 'find').mockReturnValue(
      mockChain([
        {
          _id: stopId,
          shopId,
          customerId,
          customerNameSnapshot: 'Asha Devi',
          customerMobileSnapshot: '9876543210',
          deliveryDate: '2026-06-15',
          deliveryShift: 'MORNING',
          fulfilmentMode: FULFILMENT_MODES.STORE_PICKUP,
          pickupStatus: PICKUP_STOP_STATUS.PENDING,
          status: 'PENDING',
          version: 1,
        },
      ]) as never
    );
    vi.spyOn(DeliveryItemModel, 'find').mockReturnValue(
      mockChain([makePendingPickupItem()]) as never
    );
    vi.spyOn(CustomerModel, 'find').mockReturnValue(
      mockChain([{ _id: customerId, customerCode: 'CUST-001' }]) as never
    );
    vi.spyOn(ShopModel, 'findById').mockReturnValue(mockChain(null) as never);

    const list = await listDailyPickups({
      shopId,
      date: '2026-06-15',
      page: 1,
      limit: 20,
      includePricing: false,
      actorUserId: empUserId,
      actorRole: USER_ROLES.DELIVERY_EMPLOYEE,
      employeePermissions: buildPermissionsForResponsibility('STORE_PICKUP_ONLY'),
    });
    expect(list.summary.scheduledCount).toBe(1);
    expect(list.summary.pendingCount).toBe(1);
    const firstItem = (list.stops[0].items as Array<Record<string, unknown>>)[0];
    expect(firstItem.pricePaiseSnapshot).toBeUndefined();
    expect(firstItem.estimatedAmountPaise).toBeUndefined();

    // History stripping
    vi.spyOn(DeliveryItemModel, 'findOne').mockReturnValue(
      mockChain(makePendingPickupItem()) as never
    );
    vi.spyOn(DeliveryEventModel, 'find').mockReturnValue(
      mockChain([
        {
          _id: new mongoose.Types.ObjectId(),
          eventType: 'PICKUP_CONFIRMED',
          businessDate: '2026-06-15',
          actorUserId: empUserId,
          actorRole: USER_ROLES.DELIVERY_EMPLOYEE,
          previousValues: { pickupStatus: 'PENDING' },
          newValues: { pickupStatus: 'COLLECTED', actualAmountPaise: 7000 },
          reason: null,
          createdAt: new Date(),
        },
      ]) as never
    );
    vi.spyOn(UserModel, 'find').mockReturnValue(
      mockChain([{ _id: empUserId, name: 'Ravi' }]) as never
    );

    const history = await getPickupItemHistory({
      shopId,
      itemId: String(itemId),
      includePricing: false,
    });
    expect(history.events[0].newValues).toEqual({ pickupStatus: 'COLLECTED' });
  });
});
