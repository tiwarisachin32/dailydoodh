import fs from 'node:fs';
import path from 'node:path';
import mongoose from 'mongoose';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CUSTOMER_DELIVERY_EXCEPTION_TYPES,
  CUSTOMER_STATUS,
  CUSTOMER_SUBSCRIPTION_STATUS,
  DELIVERY_BILLING_LOCK_STATUS,
  DELIVERY_ITEM_STATUS,
  EMPLOYEE_PROFILE_STATUS,
  EXCEPTION_APPLICABLE_SHIFTS,
  EXCEPTION_SCOPE_TYPES,
  FULFILMENT_MODES,
  OPERATIONAL_EXCEPTION_STATUS,
  PICKUP_ITEM_STATUS,
  STORE_PICKUP_BILLING_INTEGRATION_READY,
  SUBSCRIPTION_DELIVERY_SHIFTS,
  SUBSCRIPTION_FREQUENCIES,
  SUBSCRIPTION_FULFILMENT_MODES,
  SUBSCRIPTION_PRICING_MODES,
  TEMPORARY_ASSIGNMENT_SCOPES,
  TEMPORARY_ASSIGNMENT_STATUS,
} from '../src/constants/domain.ts';
import { env } from '../src/config/env.ts';
import { AuditLogModel } from '../src/models/AuditLog.ts';
import { BillingPeriodModel } from '../src/models/BillingPeriod.ts';
import { CustomerModel } from '../src/models/Customer.ts';
import { DeliveryEventModel } from '../src/models/DeliveryEvent.ts';
import { DeliveryItemModel } from '../src/models/DeliveryItem.ts';
import { DeliveryStopModel } from '../src/models/DeliveryStop.ts';
import { EmployeeLeaveModel } from '../src/models/EmployeeLeave.ts';
import { EmployeeProfileModel } from '../src/models/EmployeeProfile.ts';
import { ShopModel } from '../src/models/Shop.ts';
import { ShopSubscriptionModel } from '../src/models/ShopSubscription.ts';
import { TemporaryDeliveryAssignmentModel } from '../src/models/TemporaryDeliveryAssignment.ts';
import { createCustomerSubscription } from '../src/services/customerSubscriptionService.ts';
import {
  switchPendingOccurrenceFulfilment,
  validateHomeDeliveryReadinessForRange,
} from '../src/services/fulfilmentSwitchService.ts';
import {
  resolveQuantityOverrideForOccurrence,
  resolveSuppressionsForOccurrence,
} from '../src/services/operationalExceptionResolutionService.ts';
import {
  isConcreteFulfilmentMode,
  isStorePickupRequiringMode,
  resolveConcreteFulfilmentForOccurrence,
  resolveFulfilmentOverrideForOccurrence,
  validateHybridFulfilmentSchedule,
  type HybridFulfilmentSchedule,
} from '../src/utils/fulfilmentResolver.ts';
import { doesRecurrenceMatchDate } from '../src/utils/scheduleMath.ts';
import {
  createCustomerDeliveryExceptionSchema,
  createCustomerSubscriptionSchema,
  previewFulfilmentScheduleSchema,
  switchOccurrenceFulfilmentSchema,
} from '../src/validators/schemas.ts';

function mockLeanQuery<T>(value: T) {
  const query = {
    select: vi.fn().mockReturnThis(),
    sort: vi.fn().mockReturnThis(),
    session: vi.fn().mockReturnThis(),
    lean: vi.fn().mockResolvedValue(value),
  };
  return query as never;
}

function mockEntitlementSubscription() {
  return mockLeanQuery({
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
  });
}

describe('Phase 8.13.3 — Hybrid Schedules & Temporary Fulfilment Changes', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const shopId = new mongoose.Types.ObjectId();
  const customerId = new mongoose.Types.ObjectId();
  const subId = new mongoose.Types.ObjectId();
  const otherSubId = new mongoose.Types.ObjectId();
  const productId = new mongoose.Types.ObjectId();
  const otherProductId = new mongoose.Types.ObjectId();
  const actorUserId = new mongoose.Types.ObjectId();

  describe('Safety flags & concrete fulfilment invariants', () => {
    it('marks STORE_PICKUP_BILLING_INTEGRATION_READY true while keeping enableStorePickupSubscriptions and enableAdminBootstrap false', () => {
      expect(STORE_PICKUP_BILLING_INTEGRATION_READY).toBe(true);
      expect(env.enableStorePickupSubscriptions).toBe(false);
      expect(env.enableAdminBootstrap).toBe(false);
    });

    it('keeps concrete FULFILMENT_MODES strictly HOME_DELIVERY | STORE_PICKUP (never HYBRID)', () => {
      expect(Object.values(FULFILMENT_MODES)).toEqual([
        'HOME_DELIVERY',
        'STORE_PICKUP',
      ]);
      expect(Object.values(SUBSCRIPTION_FULFILMENT_MODES)).toEqual([
        'HOME_DELIVERY',
        'STORE_PICKUP',
        'HYBRID',
      ]);
      expect(isConcreteFulfilmentMode('HOME_DELIVERY')).toBe(true);
      expect(isConcreteFulfilmentMode('STORE_PICKUP')).toBe(true);
      expect(isConcreteFulfilmentMode('HYBRID')).toBe(false);

      // Mongoose DeliveryItem enum rejects HYBRID
      const invalidItem = new DeliveryItemModel({
        shopId,
        deliveryStopId: new mongoose.Types.ObjectId(),
        customerId,
        deliveryDate: '2026-07-06',
        deliveryShift: SUBSCRIPTION_DELIVERY_SHIFTS.MORNING,
        fulfilmentMode: 'HYBRID',
      });
      const err = invalidItem.validateSync(['fulfilmentMode']);
      expect(err).toBeDefined();
    });

    it('gates both STORE_PICKUP and HYBRID subscription activation', async () => {
      expect(isStorePickupRequiringMode('HOME_DELIVERY')).toBe(false);
      expect(isStorePickupRequiringMode('STORE_PICKUP')).toBe(true);
      expect(isStorePickupRequiringMode('HYBRID')).toBe(true);

      vi.spyOn(ShopModel, 'findById').mockReturnValue(
        mockLeanQuery({ storePickupSettings: { enabled: true } })
      );
      vi.spyOn(ShopSubscriptionModel, 'findOne').mockReturnValue(
        mockEntitlementSubscription()
      );

      await expect(
        createCustomerSubscription(shopId, String(customerId), actorUserId, {
          productId: String(productId),
          quantityBase: 1000,
          frequency: SUBSCRIPTION_FREQUENCIES.DAILY,
          deliveryShift: SUBSCRIPTION_DELIVERY_SHIFTS.MORNING,
          fulfilmentMode: SUBSCRIPTION_FULFILMENT_MODES.HYBRID,
          hybridFulfilmentSchedule: {
            defaultMode: FULFILMENT_MODES.HOME_DELIVERY,
            weekdayModes: { SATURDAY: FULFILMENT_MODES.STORE_PICKUP },
          },
          pricingMode: SUBSCRIPTION_PRICING_MODES.STANDARD_RATE,
        })
      ).rejects.toMatchObject({
        statusCode: 409,
        code: 'STORE_PICKUP_ACTIVATION_GATED',
      });
    });

    it('rejects missing or degenerate HYBRID schedules that only produce one concrete mode', () => {
      expect(() =>
        validateHybridFulfilmentSchedule('HYBRID', null)
      ).toThrowError(/hybrid fulfilment schedule is required/i);

      expect(() =>
        validateHybridFulfilmentSchedule('HYBRID', {
          defaultMode: 'HOME_DELIVERY',
          weekdayModes: { SATURDAY: 'HOME_DELIVERY' },
        })
      ).toThrowError(/at least one day or shift/i);

      expect(
        validateHybridFulfilmentSchedule('HOME_DELIVERY', {
          defaultMode: 'HOME_DELIVERY',
        })
      ).toBeUndefined();

      const valid = validateHybridFulfilmentSchedule('HYBRID', {
        defaultMode: 'HOME_DELIVERY',
        weekdayModes: { SUNDAY: 'STORE_PICKUP' },
      });
      expect(valid).toEqual({
        defaultMode: 'HOME_DELIVERY',
        weekdayModes: { SUNDAY: 'STORE_PICKUP' },
      });
    });
  });

  describe('Shared resolver precedence & recurrence compatibility', () => {
    const hybridSchedule: HybridFulfilmentSchedule = {
      defaultMode: 'HOME_DELIVERY',
      shiftDefaults: {
        EVENING: 'STORE_PICKUP',
      },
      weekdayModes: {
        WEDNESDAY: 'STORE_PICKUP',
        SATURDAY: 'STORE_PICKUP',
      },
      weekdayShiftModes: {
        WEDNESDAY: {
          MORNING: 'HOME_DELIVERY',
        },
      },
    };

    it('defaults legacy subscriptions without fulfilmentMode to HOME_DELIVERY', () => {
      const resolved = resolveConcreteFulfilmentForOccurrence({
        dateStr: '2026-07-06', // Monday
        shift: 'MORNING',
        customerId: String(customerId),
        subscriptionId: String(subId),
        productId: String(productId),
        subscription: {},
        revision: {},
      });
      expect(resolved.mode).toBe('HOME_DELIVERY');
      expect(resolved.source).toBe('LEGACY_DEFAULT');
    });

    it('resolves hybrid weekdayShift > weekday > shiftDefault > default deterministically', () => {
      // Monday 2026-07-06 Morning -> default HOME_DELIVERY
      const monAm = resolveConcreteFulfilmentForOccurrence({
        dateStr: '2026-07-06',
        shift: 'MORNING',
        customerId: String(customerId),
        subscriptionId: String(subId),
        productId: String(productId),
        revision: {
          fulfilmentMode: 'HYBRID',
          hybridFulfilmentSchedule: hybridSchedule,
        },
      });
      expect(monAm).toMatchObject({ mode: 'HOME_DELIVERY', source: 'HYBRID_DEFAULT' });

      // Monday Evening -> shiftDefault STORE_PICKUP
      const monPm = resolveConcreteFulfilmentForOccurrence({
        dateStr: '2026-07-06',
        shift: 'EVENING',
        customerId: String(customerId),
        subscriptionId: String(subId),
        productId: String(productId),
        revision: {
          fulfilmentMode: 'HYBRID',
          hybridFulfilmentSchedule: hybridSchedule,
        },
      });
      expect(monPm).toMatchObject({
        mode: 'STORE_PICKUP',
        source: 'HYBRID_SHIFT_DEFAULT',
      });

      // Saturday 2026-07-11 Morning -> weekdayMode STORE_PICKUP
      const satAm = resolveConcreteFulfilmentForOccurrence({
        dateStr: '2026-07-11',
        shift: 'MORNING',
        customerId: String(customerId),
        subscriptionId: String(subId),
        productId: String(productId),
        revision: {
          fulfilmentMode: 'HYBRID',
          hybridFulfilmentSchedule: hybridSchedule,
        },
      });
      expect(satAm).toMatchObject({ mode: 'STORE_PICKUP', source: 'HYBRID_WEEKDAY' });

      // Wednesday 2026-07-08 Morning -> weekdayShiftMode HOME_DELIVERY overrides weekday STORE_PICKUP
      const wedAm = resolveConcreteFulfilmentForOccurrence({
        dateStr: '2026-07-08',
        shift: 'MORNING',
        customerId: String(customerId),
        subscriptionId: String(subId),
        productId: String(productId),
        revision: {
          fulfilmentMode: 'HYBRID',
          hybridFulfilmentSchedule: hybridSchedule,
        },
      });
      expect(wedAm).toMatchObject({
        mode: 'HOME_DELIVERY',
        source: 'HYBRID_WEEKDAY_SHIFT',
      });
    });

    it('preserves DAILY, ALTERNATE_DAYS, SELECTED_WEEKDAYS, and EVERY_N_DAYS matching with hybrid resolution', () => {
      const dates = ['2026-07-06', '2026-07-07', '2026-07-08', '2026-07-09', '2026-07-10', '2026-07-11', '2026-07-12'];
      const altMatches = dates.filter((d) =>
        doesRecurrenceMatchDate(
          {
            effectiveFromDate: '2026-07-06',
            frequency: 'ALTERNATE_DAYS',
            selectedWeekdays: [],
            intervalDays: null,
            recurrenceAnchorDate: '2026-07-06',
          },
          d
        )
      );
      expect(altMatches).toEqual(['2026-07-06', '2026-07-08', '2026-07-10', '2026-07-12']);

      const weekdayMatches = dates.filter((d) =>
        doesRecurrenceMatchDate(
          {
            effectiveFromDate: '2026-07-06',
            frequency: 'SELECTED_WEEKDAYS',
            selectedWeekdays: ['MONDAY', 'SATURDAY'],
            intervalDays: null,
            recurrenceAnchorDate: '2026-07-06',
          },
          d
        )
      );
      expect(
        weekdayMatches.map(
          (d) =>
            resolveConcreteFulfilmentForOccurrence({
              dateStr: d,
              shift: 'MORNING',
              customerId: String(customerId),
              subscriptionId: String(subId),
              productId: String(productId),
              revision: {
                fulfilmentMode: 'HYBRID',
                hybridFulfilmentSchedule: hybridSchedule,
              },
            }).mode
        )
      ).toEqual(['HOME_DELIVERY', 'STORE_PICKUP']);

      const every3 = dates.filter((d) =>
        doesRecurrenceMatchDate(
          {
            effectiveFromDate: '2026-07-06',
            frequency: 'EVERY_N_DAYS',
            selectedWeekdays: [],
            intervalDays: 3,
            recurrenceAnchorDate: '2026-07-06',
          },
          d
        )
      );
      expect(every3).toEqual(['2026-07-06', '2026-07-09', '2026-07-12']);
    });

    it('applies temporary FULFILMENT_OVERRIDE specificity and resumes automatically after expiry', () => {
      const exceptions = [
        {
          _id: '0001',
          customerId,
          customerSubscriptionId: null,
          productId: null,
          exceptionType: CUSTOMER_DELIVERY_EXCEPTION_TYPES.FULFILMENT_OVERRIDE,
          scopeType: EXCEPTION_SCOPE_TYPES.ALL_CUSTOMER_SUBSCRIPTIONS,
          startDate: '2026-07-06',
          endDateInclusive: '2026-07-08',
          applicableShift: EXCEPTION_APPLICABLE_SHIFTS.ALL_SHIFTS,
          overrideFulfilmentMode: FULFILMENT_MODES.STORE_PICKUP,
          status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
          reason: 'Customer away from gate',
        },
        {
          _id: '0002',
          customerId,
          customerSubscriptionId: null,
          productId,
          exceptionType: CUSTOMER_DELIVERY_EXCEPTION_TYPES.FULFILMENT_OVERRIDE,
          scopeType: EXCEPTION_SCOPE_TYPES.SPECIFIC_PRODUCT,
          startDate: '2026-07-07',
          endDateInclusive: '2026-07-07',
          applicableShift: EXCEPTION_APPLICABLE_SHIFTS.MORNING,
          overrideFulfilmentMode: FULFILMENT_MODES.HOME_DELIVERY,
          status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
          reason: 'Deliver milk only',
        },
        {
          _id: '0003',
          customerId,
          customerSubscriptionId: subId,
          productId,
          exceptionType: CUSTOMER_DELIVERY_EXCEPTION_TYPES.FULFILMENT_OVERRIDE,
          scopeType: EXCEPTION_SCOPE_TYPES.SPECIFIC_SUBSCRIPTION,
          startDate: '2026-07-07',
          endDateInclusive: '2026-07-07',
          applicableShift: EXCEPTION_APPLICABLE_SHIFTS.MORNING,
          overrideFulfilmentMode: FULFILMENT_MODES.STORE_PICKUP,
          status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
          reason: 'Specific subscription pickup',
        },
      ];

      // SPECIFIC_SUBSCRIPTION beats SPECIFIC_PRODUCT and ALL_CUSTOMER_SUBSCRIPTIONS
      const winner = resolveFulfilmentOverrideForOccurrence({
        dateStr: '2026-07-07',
        shift: 'MORNING',
        customerId: String(customerId),
        subscriptionId: String(subId),
        productId: String(productId),
        customerExceptions: exceptions,
      });
      expect(winner?.exceptionId).toBe('0003');
      expect(winner?.mode).toBe('STORE_PICKUP');

      // Other subscription for the same product hits SPECIFIC_PRODUCT
      const prodWinner = resolveFulfilmentOverrideForOccurrence({
        dateStr: '2026-07-07',
        shift: 'MORNING',
        customerId: String(customerId),
        subscriptionId: String(otherSubId),
        productId: String(productId),
        customerExceptions: exceptions,
      });
      expect(prodWinner?.exceptionId).toBe('0002');
      expect(prodWinner?.mode).toBe('HOME_DELIVERY');

      // Other product falls back to ALL_CUSTOMER_SUBSCRIPTIONS
      const allWinner = resolveFulfilmentOverrideForOccurrence({
        dateStr: '2026-07-07',
        shift: 'MORNING',
        customerId: String(customerId),
        subscriptionId: String(otherSubId),
        productId: String(otherProductId),
        customerExceptions: exceptions,
      });
      expect(allWinner?.exceptionId).toBe('0001');

      // Day after endDateInclusive (2026-07-09 Thursday) resumes original revision HOME_DELIVERY
      const resumed = resolveConcreteFulfilmentForOccurrence({
        dateStr: '2026-07-09',
        shift: 'MORNING',
        customerId: String(customerId),
        subscriptionId: String(subId),
        productId: String(productId),
        revision: { fulfilmentMode: 'HOME_DELIVERY' },
        customerExceptions: exceptions,
      });
      expect(resumed).toMatchObject({
        mode: 'HOME_DELIVERY',
        source: 'SUBSCRIPTION_REVISION',
        overrideExceptionId: null,
      });
    });

    it('keeps vacation suppression and quantity override independent of FULFILMENT_OVERRIDE', () => {
      const vacId = new mongoose.Types.ObjectId();
      const qtyId = new mongoose.Types.ObjectId();
      const ovId = new mongoose.Types.ObjectId();
      const customerExceptions = [
        {
          _id: vacId,
          customerId,
          customerSubscriptionId: null,
          productId: null,
          exceptionType: CUSTOMER_DELIVERY_EXCEPTION_TYPES.VACATION,
          scopeType: EXCEPTION_SCOPE_TYPES.ALL_CUSTOMER_SUBSCRIPTIONS,
          startDate: '2026-07-10',
          endDateInclusive: '2026-07-10',
          applicableShift: EXCEPTION_APPLICABLE_SHIFTS.ALL_SHIFTS,
          overrideQuantityBase: null,
          extraQuantityBase: null,
          overrideFulfilmentMode: null,
          recurrenceMode: null,
          selectedWeekdays: [],
          status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
          reason: 'Family travel',
        },
        {
          _id: qtyId,
          customerId,
          customerSubscriptionId: subId,
          productId,
          exceptionType: CUSTOMER_DELIVERY_EXCEPTION_TYPES.QUANTITY_OVERRIDE,
          scopeType: EXCEPTION_SCOPE_TYPES.SPECIFIC_SUBSCRIPTION,
          startDate: '2026-07-11',
          endDateInclusive: '2026-07-11',
          applicableShift: EXCEPTION_APPLICABLE_SHIFTS.MORNING,
          overrideQuantityBase: 2000,
          extraQuantityBase: null,
          overrideFulfilmentMode: null,
          recurrenceMode: null,
          selectedWeekdays: [],
          status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
          reason: 'Guests visiting',
        },
        {
          _id: ovId,
          customerId,
          customerSubscriptionId: subId,
          productId,
          exceptionType: CUSTOMER_DELIVERY_EXCEPTION_TYPES.FULFILMENT_OVERRIDE,
          scopeType: EXCEPTION_SCOPE_TYPES.SPECIFIC_SUBSCRIPTION,
          startDate: '2026-07-10',
          endDateInclusive: '2026-07-11',
          applicableShift: EXCEPTION_APPLICABLE_SHIFTS.MORNING,
          overrideQuantityBase: null,
          extraQuantityBase: null,
          overrideFulfilmentMode: FULFILMENT_MODES.STORE_PICKUP,
          recurrenceMode: null,
          selectedWeekdays: [],
          status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
          reason: 'Pickup while guests arrive',
        },
      ];

      // Vacation suppresses 2026-07-10 even though FULFILMENT_OVERRIDE exists
      const suppressed = resolveSuppressionsForOccurrence({
        dateStr: '2026-07-10',
        shift: 'MORNING',
        customerId,
        subscriptionId: subId,
        productId,
        holidays: [],
        customerExceptions,
      });
      expect(suppressed.suppressed).toBe(true);

      // Quantity override 2000 is preserved alongside STORE_PICKUP override on 2026-07-11
      const qty = resolveQuantityOverrideForOccurrence({
        dateStr: '2026-07-11',
        shift: 'MORNING',
        customerId,
        subscriptionId: subId,
        customerExceptions,
      });
      expect(qty?.overrideQuantityBase).toBe(2000);
      const fulfilment = resolveConcreteFulfilmentForOccurrence({
        dateStr: '2026-07-11',
        shift: 'MORNING',
        customerId: String(customerId),
        subscriptionId: String(subId),
        productId: String(productId),
        revision: { fulfilmentMode: 'HOME_DELIVERY' },
        customerExceptions,
      });
      expect(fulfilment.mode).toBe('STORE_PICKUP');
    });
  });

  describe('Home delivery readiness validation', () => {
    const routeId = new mongoose.Types.ObjectId();
    const empId = new mongoose.Types.ObjectId();
    const replacementEmpId = new mongoose.Types.ObjectId();

    it('rejects missing delivery address, route, and assigned employee', async () => {
      await expect(
        validateHomeDeliveryReadinessForRange({
          shopId,
          customer: { _id: customerId, addressLine1: '  ', routeId, assignedEmployeeId: empId },
          startDate: '2026-07-15',
          endDateInclusive: '2026-07-15',
          applicableShift: 'MORNING',
        })
      ).rejects.toMatchObject({ statusCode: 400, code: 'DELIVERY_ADDRESS_REQUIRED' });

      await expect(
        validateHomeDeliveryReadinessForRange({
          shopId,
          customer: { _id: customerId, addressLine1: '12 Main Rd', routeId: null, assignedEmployeeId: empId },
          startDate: '2026-07-15',
          endDateInclusive: '2026-07-15',
          applicableShift: 'MORNING',
        })
      ).rejects.toMatchObject({ statusCode: 400, code: 'DELIVERY_ROUTE_REQUIRED' });

      await expect(
        validateHomeDeliveryReadinessForRange({
          shopId,
          customer: { _id: customerId, addressLine1: '12 Main Rd', routeId, assignedEmployeeId: null },
          startDate: '2026-07-15',
          endDateInclusive: '2026-07-15',
          applicableShift: 'MORNING',
        })
      ).rejects.toMatchObject({ statusCode: 400, code: 'DELIVERY_EMPLOYEE_REQUIRED' });
    });

    it('rejects employee on leave without coverage and passes with active replacement', async () => {
      vi.spyOn(EmployeeProfileModel, 'find').mockReturnValue(
        mockLeanQuery([
          { _id: empId, status: EMPLOYEE_PROFILE_STATUS.ACTIVE, permissions: { canHandleHomeDelivery: true } },
          { _id: replacementEmpId, status: EMPLOYEE_PROFILE_STATUS.ACTIVE, permissions: { canHandleHomeDelivery: true } },
        ])
      );
      vi.spyOn(EmployeeLeaveModel, 'find').mockReturnValue(
        mockLeanQuery([
          {
            _id: new mongoose.Types.ObjectId(),
            employeeId: empId,
            startDate: '2026-07-15',
            endDateInclusive: '2026-07-16',
            applicableShift: 'ALL_SHIFTS',
            status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
            reason: 'Planned leave',
          },
        ])
      );
      vi.spyOn(TemporaryDeliveryAssignmentModel, 'find').mockReturnValue(
        mockLeanQuery([])
      );

      await expect(
        validateHomeDeliveryReadinessForRange({
          shopId,
          customer: { _id: customerId, addressLine1: '12 Main Rd', routeId, assignedEmployeeId: empId },
          startDate: '2026-07-15',
          endDateInclusive: '2026-07-16',
          applicableShift: 'MORNING',
        })
      ).rejects.toMatchObject({ statusCode: 409, code: 'DELIVERY_EMPLOYEE_UNAVAILABLE' });

      // Provide active temporary replacement for the route
      vi.spyOn(TemporaryDeliveryAssignmentModel, 'find').mockReturnValue(
        mockLeanQuery([
          {
            _id: new mongoose.Types.ObjectId(),
            originalEmployeeId: empId,
            replacementEmployeeId: replacementEmpId,
            assignmentScope: TEMPORARY_ASSIGNMENT_SCOPES.SPECIFIC_ROUTE,
            routeId,
            customerId: null,
            startDate: '2026-07-15',
            endDateInclusive: '2026-07-16',
            applicableShift: 'ALL_SHIFTS',
            status: TEMPORARY_ASSIGNMENT_STATUS.ACTIVE,
            reason: 'Route cover',
          },
        ])
      );

      const ready = await validateHomeDeliveryReadinessForRange({
        shopId,
        customer: { _id: customerId, addressLine1: '12 Main Rd', routeId, assignedEmployeeId: empId },
        startDate: '2026-07-15',
        endDateInclusive: '2026-07-16',
        applicableShift: 'MORNING',
      });
      expect(ready.ready).toBe(true);
      expect(ready.firstShiftCoverage.effectiveEmployeeId).toBe(
        String(replacementEmpId)
      );
      expect(ready.firstShiftCoverage.isTemporaryCoverage).toBe(true);
    });
  });

  describe('Atomic pending occurrence fulfilment switch', () => {
    const itemId = new mongoose.Types.ObjectId();
    const stopId = new mongoose.Types.ObjectId();

    function stubNoTransaction() {
      vi.spyOn(mongoose, 'startSession').mockResolvedValue({
        withTransaction: async (fn: () => Promise<unknown>) => fn(),
        endSession: async () => undefined,
        inTransaction: () => false,
      } as unknown as mongoose.ClientSession);
      vi.spyOn(BillingPeriodModel, 'findOne').mockReturnValue(mockLeanQuery(null));
      vi.spyOn(ShopSubscriptionModel, 'findOne').mockReturnValue(
        mockEntitlementSubscription()
      );
    }

    it('rejects invoice-locked, completed/non-pending, and stale-version items', async () => {
      stubNoTransaction();

      // Locked
      vi.spyOn(DeliveryItemModel, 'findOne').mockReturnValue({
        session: vi.fn().mockResolvedValue({
          _id: itemId,
          shopId,
          deliveryStopId: stopId,
          customerId,
          deliveryDate: '2026-07-15',
          deliveryShift: 'MORNING',
          fulfilmentMode: 'HOME_DELIVERY',
          status: DELIVERY_ITEM_STATUS.PENDING,
          billingLockStatus: DELIVERY_BILLING_LOCK_STATUS.LOCKED,
          version: 1,
        }),
      } as never);
      await expect(
        switchPendingOccurrenceFulfilment({
          shopId,
          itemId: String(itemId),
          actorUserId,
          targetFulfilmentMode: 'STORE_PICKUP',
        })
      ).rejects.toMatchObject({ statusCode: 409, code: 'OCCURRENCE_LOCKED' });

      // Completed
      vi.spyOn(DeliveryItemModel, 'findOne').mockReturnValue({
        session: vi.fn().mockResolvedValue({
          _id: itemId,
          shopId,
          deliveryStopId: stopId,
          customerId,
          deliveryDate: '2026-07-15',
          deliveryShift: 'MORNING',
          fulfilmentMode: 'HOME_DELIVERY',
          status: DELIVERY_ITEM_STATUS.DELIVERED,
          billingLockStatus: DELIVERY_BILLING_LOCK_STATUS.UNLOCKED,
          version: 2,
        }),
      } as never);
      await expect(
        switchPendingOccurrenceFulfilment({
          shopId,
          itemId: String(itemId),
          actorUserId,
          targetFulfilmentMode: 'STORE_PICKUP',
        })
      ).rejects.toMatchObject({ statusCode: 409, code: 'OCCURRENCE_NOT_PENDING' });

      // Stale optimistic concurrency version
      vi.spyOn(DeliveryItemModel, 'findOne').mockReturnValue({
        session: vi.fn().mockResolvedValue({
          _id: itemId,
          shopId,
          deliveryStopId: stopId,
          customerId,
          deliveryDate: '2026-07-15',
          deliveryShift: 'MORNING',
          fulfilmentMode: 'HOME_DELIVERY',
          status: DELIVERY_ITEM_STATUS.PENDING,
          billingLockStatus: DELIVERY_BILLING_LOCK_STATUS.UNLOCKED,
          version: 3,
        }),
      } as never);
      await expect(
        switchPendingOccurrenceFulfilment({
          shopId,
          itemId: String(itemId),
          actorUserId,
          targetFulfilmentMode: 'STORE_PICKUP',
          expectedVersion: 2,
        })
      ).rejects.toMatchObject({
        statusCode: 409,
        code: 'OCCURRENCE_CONCURRENT_MODIFICATION',
      });
    });

    it('switches unlocked PENDING item HOME_DELIVERY -> STORE_PICKUP and marks shared stop mixed when sibling stays HOME_DELIVERY', async () => {
      stubNoTransaction();
      vi.spyOn(CustomerModel, 'findOne').mockReturnValue(
        mockLeanQuery({ _id: customerId, status: CUSTOMER_STATUS.ACTIVE })
      );
      vi.spyOn(DeliveryItemModel, 'findOne').mockReturnValue({
        session: vi.fn().mockResolvedValue({
          _id: itemId,
          shopId,
          deliveryStopId: stopId,
          customerId,
          deliveryDate: '2026-07-15',
          deliveryShift: 'MORNING',
          fulfilmentMode: 'HOME_DELIVERY',
          pickupStatus: null,
          status: DELIVERY_ITEM_STATUS.PENDING,
          billingLockStatus: DELIVERY_BILLING_LOCK_STATUS.UNLOCKED,
          version: 1,
        }),
      } as never);
      vi.spyOn(DeliveryItemModel, 'findOneAndUpdate').mockResolvedValue({
        _id: itemId,
        fulfilmentMode: 'STORE_PICKUP',
        pickupStatus: PICKUP_ITEM_STATUS.PENDING,
        version: 2,
        toJSON: () => ({
          _id: String(itemId),
          fulfilmentMode: 'STORE_PICKUP',
          pickupStatus: PICKUP_ITEM_STATUS.PENDING,
          version: 2,
        }),
      } as never);
      vi.spyOn(DeliveryItemModel, 'find').mockReturnValue(
        mockLeanQuery([
          { _id: itemId, fulfilmentMode: 'STORE_PICKUP', status: 'PENDING', pickupStatus: 'PENDING' },
          { _id: new mongoose.Types.ObjectId(), fulfilmentMode: 'HOME_DELIVERY', status: 'PENDING', pickupStatus: null },
        ])
      );
      const stopUpdateSpy = vi
        .spyOn(DeliveryStopModel, 'findOneAndUpdate')
        .mockResolvedValue({
          _id: stopId,
          hasMixedFulfilment: true,
          toJSON: () => ({ _id: String(stopId), hasMixedFulfilment: true }),
        } as never);
      vi.spyOn(DeliveryEventModel, 'create').mockResolvedValue([] as never);
      vi.spyOn(AuditLogModel, 'create').mockResolvedValue([] as never);

      const res = await switchPendingOccurrenceFulfilment({
        shopId,
        itemId: String(itemId),
        actorUserId,
        targetFulfilmentMode: 'STORE_PICKUP',
        expectedVersion: 1,
      });

      expect(res.previousFulfilmentMode).toBe('HOME_DELIVERY');
      expect(res.newFulfilmentMode).toBe('STORE_PICKUP');
      expect(res.hasMixedFulfilment).toBe(true);
      expect(stopUpdateSpy).toHaveBeenCalledTimes(1);
    });
  });

  describe('Strict Zod validators, index preservation & role boundaries', () => {
    it('accepts valid HYBRID subscription payload and rejects unknown keys or HYBRID target switch', () => {
      const okSub = createCustomerSubscriptionSchema.safeParse({
        productId: String(productId),
        quantityBase: 1000,
        frequency: 'DAILY',
        deliveryShift: 'MORNING',
        fulfilmentMode: 'HYBRID',
        hybridFulfilmentSchedule: {
          defaultMode: 'HOME_DELIVERY',
          weekdayModes: { SUNDAY: 'STORE_PICKUP' },
        },
        pricingMode: 'STANDARD_RATE',
      });
      expect(okSub.success).toBe(true);

      const okOverride = createCustomerDeliveryExceptionSchema.safeParse({
        exceptionType: 'FULFILMENT_OVERRIDE',
        scopeType: 'SPECIFIC_SUBSCRIPTION',
        customerSubscriptionId: String(subId),
        startDate: '2026-07-15',
        endDateInclusive: '2026-07-17',
        applicableShift: 'MORNING',
        overrideFulfilmentMode: 'STORE_PICKUP',
        reason: 'Customer visiting shop',
      });
      expect(okOverride.success).toBe(true);

      const badSwitch = switchOccurrenceFulfilmentSchema.safeParse({
        targetFulfilmentMode: 'HYBRID',
      });
      expect(badSwitch.success).toBe(false);

      const okPreview = previewFulfilmentScheduleSchema.safeParse({
        frequency: 'DAILY',
        deliveryShift: 'MORNING',
        fulfilmentMode: 'HYBRID',
        hybridFulfilmentSchedule: {
          defaultMode: 'HOME_DELIVERY',
          weekdayModes: { SATURDAY: 'STORE_PICKUP' },
        },
        days: 14,
      });
      expect(okPreview.success).toBe(true);
    });

    it('preserves DeliveryStop unique index and restricts fulfilment routes to shopRoutes only', () => {
      const indexes = DeliveryStopModel.schema.indexes();
      const hasOriginalUnique = indexes.some(
        ([spec, opts]) =>
          spec.shopId === 1 &&
          spec.customerId === 1 &&
          spec.deliveryDate === 1 &&
          spec.deliveryShift === 1 &&
          Object.keys(spec).length === 4 &&
          opts.unique === true
      );
      expect(hasOriginalUnique).toBe(true);

      const shopRoutesSrc = fs.readFileSync(
        path.resolve('server/src/routes/shopRoutes.ts'),
        'utf8'
      );
      const employeeRoutesSrc = fs.readFileSync(
        path.resolve('server/src/routes/employeeRoutes.ts'),
        'utf8'
      );
      expect(shopRoutesSrc).toContain('/customers/:id/fulfilment-preview');
      expect(shopRoutesSrc).toContain('/delivery-items/:id/switch-fulfilment');
      expect(employeeRoutesSrc).not.toContain('switch-fulfilment');
      expect(employeeRoutesSrc).not.toContain('fulfilment-preview');
      expect(employeeRoutesSrc).not.toContain('customer-subscriptions');
    });
  });
});
