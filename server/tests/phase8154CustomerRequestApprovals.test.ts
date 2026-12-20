import fs from 'node:fs';
import path from 'node:path';
import { Types } from 'mongoose';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { env } from '../src/config/env.ts';
import {
  CUSTOMER_MILK_REQUEST_STATUS,
  CUSTOMER_MILK_REQUEST_TYPES,
  CUSTOMER_REQUEST_APPROVAL_MODES,
  CUSTOMER_REQUEST_APPROVAL_SOURCES,
  CUSTOMER_STATUS,
  DELIVERY_BILLING_LOCK_STATUS,
  DELIVERY_ITEM_STATUS,
  EXCEPTION_APPLICABLE_SHIFTS,
  SHOP_STATUS,
  SUBSCRIPTION_STATUS,
  USER_ROLES,
} from '../src/constants/domain.ts';
import { AuditLogModel } from '../src/models/AuditLog.ts';
import { CustomerModel } from '../src/models/Customer.ts';
import { CustomerDeliveryExceptionModel } from '../src/models/CustomerDeliveryException.ts';
import { CustomerMilkRequestModel } from '../src/models/CustomerMilkRequest.ts';
import { DeliveryItemModel } from '../src/models/DeliveryItem.ts';
import { InvoiceModel } from '../src/models/Invoice.ts';
import { CustomerLedgerEntryModel } from '../src/models/CustomerLedgerEntry.ts';
import { CustomerPaymentModel } from '../src/models/CustomerPayment.ts';
import { PlatformSettingsModel } from '../src/models/PlatformSettings.ts';
import { ProductModel } from '../src/models/Product.ts';
import { ShopModel } from '../src/models/Shop.ts';
import { ShopSubscriptionModel } from '../src/models/ShopSubscription.ts';
import * as exceptionService from '../src/services/customerDeliveryExceptionService.ts';
import {
  approveAndApplyCustomerMilkRequest,
  listShopCustomerRequests,
  rejectCustomerMilkRequest,
} from '../src/services/customerRequestApprovalService.ts';
import {
  DEFAULT_EVENING_CUTOFF,
  DEFAULT_MORNING_CUTOFF,
  RECOMMENDED_APPROVAL_MODES,
  computeShiftCutoffInstantIst,
  evaluateCutoffForOccurrenceRange,
  evaluateRequestAutoApproval,
  resolveEffectiveCustomerRequestPolicy,
  updateShopCustomerRequestPolicy,
} from '../src/services/customerRequestPolicyService.ts';
import * as subscriptionService from '../src/services/customerSubscriptionService.ts';
import {
  addDaysToBusinessDate,
  fromIstDateParts,
  getIstBusinessDateString,
} from '../src/utils/dateTime.ts';
import {
  approveCustomerMilkRequestSchema,
  rejectCustomerMilkRequestSchema,
  updateCustomerRequestPolicySchema,
} from '../src/validators/schemas.ts';

function makeChain<T>(loader: () => T) {
  const exec = () => Promise.resolve(loader());
  const chain: Record<string, any> = {
    select: () => chain,
    sort: () => chain,
    skip: () => chain,
    limit: () => chain,
    lean: () => exec(),
    then: (onFulfilled: any, onRejected: any) =>
      exec().then(onFulfilled, onRejected),
  };
  return chain;
}

describe('Phase 8.15.4 — Customer Request Approvals and Cutoff Policies', () => {
  const originalPortalFlag = env.enableCustomerPortal;

  beforeEach(() => {
    env.enableCustomerPortal = true;
    vi.restoreAllMocks();
  });

  afterEach(() => {
    env.enableCustomerPortal = originalPortalFlag;
    vi.restoreAllMocks();
  });

  it('keeps existing shops without explicit policy activation strictly manual', () => {
    const resolvedUndefined = resolveEffectiveCustomerRequestPolicy(undefined);
    expect(resolvedUndefined.policyEnabled).toBe(false);
    expect(resolvedUndefined.approvalModes).toEqual(RECOMMENDED_APPROVAL_MODES);
    expect(resolvedUndefined.morningCutoff).toEqual(DEFAULT_MORNING_CUTOFF);
    expect(resolvedUndefined.eveningCutoff).toEqual(DEFAULT_EVENING_CUTOFF);
    expect(resolvedUndefined.applyToPickupSchedules).toBe(true);
    expect(resolvedUndefined.allowOwnerLateApproval).toBe(true);

    const beforeCutoff = fromIstDateParts({
      year: 2026,
      month: 5,
      day: 10,
      hour: 19,
      minute: 0,
      second: 0,
      millisecond: 0,
    });
    const evalResult = evaluateRequestAutoApproval({
      policy: resolvedUndefined,
      requestType: CUSTOMER_MILK_REQUEST_TYPES.SKIP_DELIVERY,
      startDate: '2026-05-11',
      endDateInclusive: '2026-05-11',
      applicableShift: EXCEPTION_APPLICABLE_SHIFTS.MORNING,
      now: beforeCutoff,
    });
    expect(evalResult.eligibleForAutoApproval).toBe(false);
    expect(evalResult.reason).toBe('POLICY_NOT_ENABLED');
  });

  it('evaluates Asia/Kolkata shift cutoffs accurately at boundaries and across multi-day ranges', () => {
    const policy = resolveEffectiveCustomerRequestPolicy({
      policyEnabled: true,
      approvalModes: RECOMMENDED_APPROVAL_MODES,
      morningCutoff: { daysBefore: 1, timeHhMm: '20:00' },
      eveningCutoff: { daysBefore: 0, timeHhMm: '12:00' },
      applyToPickupSchedules: true,
      allowOwnerLateApproval: true,
    });

    // Morning cutoff for 2026-05-11 is 2026-05-10 20:00 IST
    const morningCutoff = computeShiftCutoffInstantIst(
      '2026-05-11',
      policy.morningCutoff,
      '20:00'
    );
    expect(morningCutoff.getTime()).toBe(
      fromIstDateParts({
        year: 2026,
        month: 5,
        day: 10,
        hour: 20,
        minute: 0,
        second: 0,
        millisecond: 0,
      }).getTime()
    );

    const exactBeforeMorning = fromIstDateParts({
      year: 2026,
      month: 5,
      day: 10,
      hour: 20,
      minute: 0,
      second: 0,
      millisecond: 0,
    });
    const oneSecAfterMorning = new Date(exactBeforeMorning.getTime() + 1000);

    expect(
      evaluateCutoffForOccurrenceRange({
        startDate: '2026-05-11',
        applicableShift: EXCEPTION_APPLICABLE_SHIFTS.MORNING,
        policy,
        now: exactBeforeMorning,
      }).isAfterCutoff
    ).toBe(false);

    expect(
      evaluateCutoffForOccurrenceRange({
        startDate: '2026-05-11',
        applicableShift: EXCEPTION_APPLICABLE_SHIFTS.MORNING,
        policy,
        now: oneSecAfterMorning,
      }).isAfterCutoff
    ).toBe(true);

    // Evening cutoff for 2026-05-11 is 2026-05-11 12:00 IST
    const exactEvening = fromIstDateParts({
      year: 2026,
      month: 5,
      day: 11,
      hour: 12,
      minute: 0,
      second: 0,
      millisecond: 0,
    });
    expect(
      evaluateCutoffForOccurrenceRange({
        startDate: '2026-05-11',
        applicableShift: EXCEPTION_APPLICABLE_SHIFTS.EVENING,
        policy,
        now: exactEvening,
      }).isAfterCutoff
    ).toBe(false);
    expect(
      evaluateCutoffForOccurrenceRange({
        startDate: '2026-05-11',
        applicableShift: EXCEPTION_APPLICABLE_SHIFTS.EVENING,
        policy,
        now: new Date(exactEvening.getTime() + 1000),
      }).isAfterCutoff
    ).toBe(true);

    // ALL_SHIFTS uses the earliest deadline (morning prev day 20:00 IST)
    const allShiftsEval = evaluateCutoffForOccurrenceRange({
      startDate: '2026-05-11',
      endDateInclusive: '2026-05-13',
      applicableShift: EXCEPTION_APPLICABLE_SHIFTS.ALL_SHIFTS,
      policy,
      now: oneSecAfterMorning,
    });
    expect(allShiftsEval.isAfterCutoff).toBe(true);
    expect(allShiftsEval.lateDates).toEqual(['2026-05-11']);
    expect(allShiftsEval.checkedDatesCount).toBe(3);
    expect(allShiftsEval.appliesToPickup).toBe(true);
  });

  it('auto-approves only eligible request types before cutoff when policyEnabled is true', () => {
    const policy = resolveEffectiveCustomerRequestPolicy({
      policyEnabled: true,
      approvalModes: RECOMMENDED_APPROVAL_MODES,
      morningCutoff: { daysBefore: 1, timeHhMm: '20:00' },
      eveningCutoff: { daysBefore: 0, timeHhMm: '12:00' },
      applyToPickupSchedules: true,
      allowOwnerLateApproval: true,
    });
    const before = fromIstDateParts({
      year: 2026,
      month: 5,
      day: 10,
      hour: 18,
      minute: 0,
      second: 0,
      millisecond: 0,
    });
    const after = fromIstDateParts({
      year: 2026,
      month: 5,
      day: 10,
      hour: 21,
      minute: 0,
      second: 0,
      millisecond: 0,
    });

    // Auto-eligible before cutoff
    expect(
      evaluateRequestAutoApproval({
        policy,
        requestType: CUSTOMER_MILK_REQUEST_TYPES.SKIP_DELIVERY,
        startDate: '2026-05-11',
        applicableShift: EXCEPTION_APPLICABLE_SHIFTS.MORNING,
        now: before,
      }).eligibleForAutoApproval
    ).toBe(true);

    expect(
      evaluateRequestAutoApproval({
        policy,
        requestType: CUSTOMER_MILK_REQUEST_TYPES.QUANTITY_OVERRIDE,
        startDate: '2026-05-11',
        applicableShift: EXCEPTION_APPLICABLE_SHIFTS.MORNING,
        currentQuantityBase: 1000,
        requestedQuantityBase: 500,
        now: before,
      }).eligibleForAutoApproval
    ).toBe(true);

    expect(
      evaluateRequestAutoApproval({
        policy,
        requestType: CUSTOMER_MILK_REQUEST_TYPES.VACATION,
        startDate: '2026-05-11',
        endDateInclusive: '2026-05-14',
        applicableShift: EXCEPTION_APPLICABLE_SHIFTS.ALL_SHIFTS,
        now: before,
      }).eligibleForAutoApproval
    ).toBe(true);

    // Late skip never auto-approved
    const lateSkip = evaluateRequestAutoApproval({
      policy,
      requestType: CUSTOMER_MILK_REQUEST_TYPES.SKIP_DELIVERY,
      startDate: '2026-05-11',
      applicableShift: EXCEPTION_APPLICABLE_SHIFTS.MORNING,
      now: after,
    });
    expect(lateSkip.eligibleForAutoApproval).toBe(false);
    expect(lateSkip.reason).toBe('AFTER_CUTOFF');

    // Manual-only types
    expect(
      evaluateRequestAutoApproval({
        policy,
        requestType: CUSTOMER_MILK_REQUEST_TYPES.QUANTITY_OVERRIDE,
        startDate: '2026-05-11',
        applicableShift: EXCEPTION_APPLICABLE_SHIFTS.MORNING,
        currentQuantityBase: 1000,
        requestedQuantityBase: 1500,
        now: before,
      }).eligibleForAutoApproval
    ).toBe(false);

    expect(
      evaluateRequestAutoApproval({
        policy,
        requestType: CUSTOMER_MILK_REQUEST_TYPES.EXTRA_MILK,
        startDate: '2026-05-11',
        applicableShift: EXCEPTION_APPLICABLE_SHIFTS.MORNING,
        now: before,
      }).eligibleForAutoApproval
    ).toBe(false);

    expect(
      evaluateRequestAutoApproval({
        policy,
        requestType: CUSTOMER_MILK_REQUEST_TYPES.VACATION_RESUME,
        startDate: '2026-05-12',
        applicableShift: EXCEPTION_APPLICABLE_SHIFTS.ALL_SHIFTS,
        now: before,
      }).eligibleForAutoApproval
    ).toBe(false);

    expect(
      evaluateRequestAutoApproval({
        policy,
        requestType: CUSTOMER_MILK_REQUEST_TYPES.SUBSCRIPTION_CHANGE,
        startDate: '2026-05-12',
        applicableShift: EXCEPTION_APPLICABLE_SHIFTS.MORNING,
        now: before,
      }).eligibleForAutoApproval
    ).toBe(false);
  });

  function setupApprovalMocks(options?: {
    requestType?: (typeof CUSTOMER_MILK_REQUEST_TYPES)[keyof typeof CUSTOMER_MILK_REQUEST_TYPES];
    status?: string;
    allowOwnerLateApproval?: boolean;
    startDate?: string;
    endDateInclusive?: string;
    applicableShift?: (typeof EXCEPTION_APPLICABLE_SHIFTS)[keyof typeof EXCEPTION_APPLICABLE_SHIFTS];
    deliveryItems?: Array<Record<string, unknown>>;
    claimSucceeds?: boolean;
    requestedSubscriptionChanges?: Record<string, unknown> | null;
  }) {
    const shopId = new Types.ObjectId();
    const ownerId = new Types.ObjectId();
    const customerId = new Types.ObjectId();
    const subscriptionId = new Types.ObjectId();
    const productId = new Types.ObjectId();
    const requestId = new Types.ObjectId();
    const todayIst = getIstBusinessDateString();
    const startDate = options?.startDate ?? addDaysToBusinessDate(todayIst, 2);
    const endDateInclusive = options?.endDateInclusive ?? startDate;

    const reqState: Record<string, any> = {
      _id: requestId,
      shopId,
      customerId,
      requestCode: 'REQ-TEST01',
      requestType:
        options?.requestType ?? CUSTOMER_MILK_REQUEST_TYPES.SKIP_DELIVERY,
      status: options?.status ?? CUSTOMER_MILK_REQUEST_STATUS.PENDING,
      customerSubscriptionId: subscriptionId,
      productId,
      productNameSnapshot: 'Cow Milk',
      targetExceptionId: null,
      startDate,
      endDateInclusive,
      applicableShift:
        options?.applicableShift ?? EXCEPTION_APPLICABLE_SHIFTS.MORNING,
      currentQuantityBase: 1000,
      requestedQuantityBase: 500,
      extraQuantityBase: null,
      requestedSubscriptionChanges: options?.requestedSubscriptionChanges ?? null,
      estimatedUnitPricePaise: 6000,
      estimatedPricingQuantityBase: 1000,
      estimatedAmountPaise: 0,
      estimatedDeltaAmountPaise: -6000,
      reason: 'Travelling',
      rejectionReason: null,
      approvalSource: null,
      policyRuleKey: null,
      cutoffDeadlineAt: null,
      isLateRequest: false,
      ownerOverrideLate: false,
      appliedEntityType: null,
      appliedEntityId: null,
      applicationError: null,
      applicationAttempts: 0,
      submittedAt: new Date(),
      version: 1,
    };

    vi.spyOn(ShopModel, 'findById').mockImplementation(() =>
      makeChain(() => ({
        _id: shopId,
        status: SHOP_STATUS.ACTIVE,
        enabledModules: { homeDelivery: true, storePickup: true, posSales: false },
        customerRequestPolicy: {
          policyEnabled: true,
          approvalModes: RECOMMENDED_APPROVAL_MODES,
          morningCutoff: DEFAULT_MORNING_CUTOFF,
          eveningCutoff: DEFAULT_EVENING_CUTOFF,
          applyToPickupSchedules: true,
          allowOwnerLateApproval: options?.allowOwnerLateApproval ?? true,
        },
      })) as any
    );

    vi.spyOn(ShopSubscriptionModel, 'findOne').mockImplementation(() => {
      const nowMs = Date.now();
      return makeChain(() => ({
        _id: new Types.ObjectId(),
        shopId,
        status: SUBSCRIPTION_STATUS.ACTIVE,
        trialStartDate: new Date(nowMs - 90 * 86400_000),
        trialEndDate: new Date(nowMs - 60 * 86400_000),
        currentPeriodStart: new Date(nowMs - 40 * 86400_000),
        currentPeriodEnd: new Date(nowMs + 20 * 86400_000),
        graceEndsAt: null,
        billingCycle: 'MONTHLY',
        modules: {
          DELIVERY: {
            moduleCode: 'DELIVERY',
            status: 'ACTIVE',
            accessType: 'PAID',
            validFrom: new Date(nowMs - 40 * 86400_000),
            validUntil: new Date(nowMs + 20 * 86400_000),
          },
        },
        selectedModules: ['DELIVERY'],
        activeModules: ['DELIVERY'],
      })) as any;
    });

    vi.spyOn(PlatformSettingsModel, 'findOne').mockImplementation(() =>
      makeChain(() => ({ graceDays: 3 })) as any
    );

    vi.spyOn(CustomerModel, 'findOne').mockImplementation(() =>
      makeChain(() => ({
        _id: customerId,
        shopId,
        fullName: 'Ramesh Kumar',
        customerCode: 'CUST-001',
        mobile: '9876543210',
        status: CUSTOMER_STATUS.ACTIVE,
      })) as any
    );

    vi.spyOn(ProductModel, 'findOne').mockImplementation(() =>
      makeChain(() => ({
        _id: productId,
        name: 'Cow Milk',
        baseUnit: 'ML',
        displayUnit: 'L',
      })) as any
    );

    vi.spyOn(DeliveryItemModel, 'find').mockImplementation(() =>
      makeChain(() => options?.deliveryItems ?? []) as any
    );

    vi.spyOn(CustomerMilkRequestModel, 'findOne').mockImplementation(() =>
      makeChain(() => reqState) as any
    );

    const findOneAndUpdateSpy = vi
      .spyOn(CustomerMilkRequestModel, 'findOneAndUpdate')
      .mockImplementation((filter: any, update: any) => {
        if (options?.claimSucceeds === false) {
          return Promise.resolve(null) as any;
        }
        if (filter.status && filter.status !== reqState.status) {
          return Promise.resolve(null) as any;
        }
        if (update.$set) {
          Object.assign(reqState, update.$set);
        }
        if (update.$inc?.version) {
          reqState.version += update.$inc.version;
        }
        if (update.$inc?.applicationAttempts) {
          reqState.applicationAttempts += update.$inc.applicationAttempts;
        }
        return Promise.resolve({ ...reqState }) as any;
      });

    const auditSpy = vi
      .spyOn(AuditLogModel, 'create')
      .mockResolvedValue([] as any);

    const invoiceSpy = vi.spyOn(InvoiceModel, 'create');
    const ledgerSpy = vi.spyOn(CustomerLedgerEntryModel, 'create');
    const paymentSpy = vi.spyOn(CustomerPaymentModel, 'create');

    return {
      shopId: String(shopId),
      ownerId: String(ownerId),
      customerId: String(customerId),
      subscriptionId: String(subscriptionId),
      requestId: String(requestId),
      reqState,
      findOneAndUpdateSpy,
      auditSpy,
      invoiceSpy,
      ledgerSpy,
      paymentSpy,
    };
  }

  it('manually approves and applies a skip request via customerDeliveryExceptionService with no direct financial mutations', async () => {
    const ctx = setupApprovalMocks({
      requestType: CUSTOMER_MILK_REQUEST_TYPES.SKIP_DELIVERY,
    });
    const createdExId = new Types.ObjectId();
    const exSpy = vi
      .spyOn(exceptionService, 'createCustomerDeliveryException')
      .mockResolvedValue({
        exception: { _id: createdExId },
        reconciliation: null,
      } as any);

    const result = await approveAndApplyCustomerMilkRequest({
      shopId: ctx.shopId,
      requestId: ctx.requestId,
      actorUserId: ctx.ownerId,
      actorRole: USER_ROLES.SHOP_OWNER,
      approvalSource: CUSTOMER_REQUEST_APPROVAL_SOURCES.MANUAL,
    });

    expect(exSpy).toHaveBeenCalledTimes(1);
    expect(exSpy.mock.calls[0][0].input.idempotencyKey).toBe(
      `creq-apply-${ctx.requestId}`
    );
    expect(result.request.status).toBe(CUSTOMER_MILK_REQUEST_STATUS.APPLIED);
    expect(result.request.appliedEntityType).toBe('CustomerDeliveryException');
    expect(result.request.appliedEntityId).toBe(String(createdExId));
    expect(ctx.invoiceSpy).not.toHaveBeenCalled();
    expect(ctx.ledgerSpy).not.toHaveBeenCalled();
    expect(ctx.paymentSpy).not.toHaveBeenCalled();
  });

  it('rolls back APPROVED -> PENDING with sanitized error when operational apply fails', async () => {
    const ctx = setupApprovalMocks({
      requestType: CUSTOMER_MILK_REQUEST_TYPES.SKIP_DELIVERY,
    });
    vi.spyOn(
      exceptionService,
      'createCustomerDeliveryException'
    ).mockRejectedValue(new Error('Overlapping vacation exception already exists.'));

    await expect(
      approveAndApplyCustomerMilkRequest({
        shopId: ctx.shopId,
        requestId: ctx.requestId,
        actorUserId: ctx.ownerId,
        actorRole: USER_ROLES.SHOP_OWNER,
        approvalSource: CUSTOMER_REQUEST_APPROVAL_SOURCES.MANUAL,
      })
    ).rejects.toThrow(/Overlapping vacation exception/);

    expect(ctx.reqState.status).toBe(CUSTOMER_MILK_REQUEST_STATUS.PENDING);
    expect(ctx.reqState.applicationError).toContain('Overlapping vacation exception');
    expect(ctx.reqState.appliedAt).toBeFalsy();
  });

  it('prevents duplicate/concurrent approvals via conditional claim lock', async () => {
    const ctx = setupApprovalMocks({
      claimSucceeds: false,
    });
    const exSpy = vi.spyOn(exceptionService, 'createCustomerDeliveryException');

    await expect(
      approveAndApplyCustomerMilkRequest({
        shopId: ctx.shopId,
        requestId: ctx.requestId,
        actorUserId: ctx.ownerId,
        actorRole: USER_ROLES.SHOP_OWNER,
        approvalSource: CUSTOMER_REQUEST_APPROVAL_SOURCES.MANUAL,
      })
    ).rejects.toMatchObject({ code: 'REQUEST_ALREADY_PROCESSED' });

    expect(exSpy).not.toHaveBeenCalled();
  });

  it('blocks approval of invoice-locked or finalized occurrences', async () => {
    const ctx = setupApprovalMocks({
      deliveryItems: [
        {
          deliveryShift: 'MORNING',
          billingLockStatus: DELIVERY_BILLING_LOCK_STATUS.LOCKED,
          status: DELIVERY_ITEM_STATUS.DELIVERED,
        },
      ],
    });
    const exSpy = vi.spyOn(exceptionService, 'createCustomerDeliveryException');

    await expect(
      approveAndApplyCustomerMilkRequest({
        shopId: ctx.shopId,
        requestId: ctx.requestId,
        actorUserId: ctx.ownerId,
        actorRole: USER_ROLES.SHOP_OWNER,
        approvalSource: CUSTOMER_REQUEST_APPROVAL_SOURCES.MANUAL,
      })
    ).rejects.toMatchObject({ code: 'OCCURRENCE_INVOICE_LOCKED' });

    expect(exSpy).not.toHaveBeenCalled();
  });

  it('handles late manual approval according to allowOwnerLateApproval setting', async () => {
    const todayIst = getIstBusinessDateString();
    const blockedCtx = setupApprovalMocks({
      startDate: todayIst,
      applicableShift: EXCEPTION_APPLICABLE_SHIFTS.MORNING,
      allowOwnerLateApproval: false,
    });
    const lateNow = fromIstDateParts({
      year: Number(todayIst.slice(0, 4)),
      month: Number(todayIst.slice(5, 7)),
      day: Number(todayIst.slice(8, 10)),
      hour: 6,
      minute: 0,
      second: 0,
      millisecond: 0,
    });

    await expect(
      approveAndApplyCustomerMilkRequest({
        shopId: blockedCtx.shopId,
        requestId: blockedCtx.requestId,
        actorUserId: blockedCtx.ownerId,
        actorRole: USER_ROLES.SHOP_OWNER,
        approvalSource: CUSTOMER_REQUEST_APPROVAL_SOURCES.MANUAL,
        now: lateNow,
      })
    ).rejects.toMatchObject({ code: 'LATE_APPROVAL_DISABLED' });

    const allowedCtx = setupApprovalMocks({
      startDate: todayIst,
      applicableShift: EXCEPTION_APPLICABLE_SHIFTS.MORNING,
      allowOwnerLateApproval: true,
    });
    vi.spyOn(
      exceptionService,
      'createCustomerDeliveryException'
    ).mockResolvedValue({
      exception: { _id: new Types.ObjectId() },
      reconciliation: null,
    } as any);

    const res = await approveAndApplyCustomerMilkRequest({
      shopId: allowedCtx.shopId,
      requestId: allowedCtx.requestId,
      actorUserId: allowedCtx.ownerId,
      actorRole: USER_ROLES.SHOP_OWNER,
      approvalSource: CUSTOMER_REQUEST_APPROVAL_SOURCES.MANUAL,
      now: lateNow,
    });
    expect(res.request.status).toBe(CUSTOMER_MILK_REQUEST_STATUS.APPLIED);
    expect(res.request.isLateRequest).toBe(true);
    expect(res.request.ownerOverrideLate).toBe(true);
  });

  it('applies permanent subscription changes via customerSubscriptionService', async () => {
    const ctx = setupApprovalMocks({
      requestType: CUSTOMER_MILK_REQUEST_TYPES.SUBSCRIPTION_CHANGE,
      requestedSubscriptionChanges: { quantityBase: 1500 },
    });
    const subSpy = vi
      .spyOn(subscriptionService, 'updateCustomerSubscription')
      .mockResolvedValue({
        subscription: { _id: new Types.ObjectId(ctx.subscriptionId) },
        revision: { _id: new Types.ObjectId() },
      } as any);

    const res = await approveAndApplyCustomerMilkRequest({
      shopId: ctx.shopId,
      requestId: ctx.requestId,
      actorUserId: ctx.ownerId,
      actorRole: USER_ROLES.SHOP_OWNER,
      approvalSource: CUSTOMER_REQUEST_APPROVAL_SOURCES.MANUAL,
    });
    expect(subSpy).toHaveBeenCalledTimes(1);
    expect(res.request.status).toBe(CUSTOMER_MILK_REQUEST_STATUS.APPLIED);
    expect(res.request.appliedEntityType).toBe('CustomerSubscription');
  });

  it('rejects a pending request with a required reason and performs zero operational mutation', async () => {
    const ctx = setupApprovalMocks();
    const exSpy = vi.spyOn(exceptionService, 'createCustomerDeliveryException');

    const res = await rejectCustomerMilkRequest({
      shopId: ctx.shopId,
      requestId: ctx.requestId,
      actorUserId: ctx.ownerId,
      rejectionReason: 'Stock already packed for this route.',
    });
    expect(res.request.status).toBe(CUSTOMER_MILK_REQUEST_STATUS.REJECTED);
    expect(res.request.rejectionReason).toBe(
      'Stock already packed for this route.'
    );
    expect(exSpy).not.toHaveBeenCalled();
    expect(ctx.invoiceSpy).not.toHaveBeenCalled();
    expect(ctx.ledgerSpy).not.toHaveBeenCalled();
  });

  it('validates rollout gate, Zod schemas, policy updates, and route/nav invariants', async () => {
    env.enableCustomerPortal = false;
    await expect(listShopCustomerRequests(String(new Types.ObjectId()))).rejects.toMatchObject({
      code: 'CUSTOMER_PORTAL_DISABLED',
    });

    env.enableCustomerPortal = true;
    expect(
      rejectCustomerMilkRequestSchema.safeParse({ rejectionReason: '   ' }).success
    ).toBe(false);
    expect(
      approveCustomerMilkRequestSchema.safeParse({ note: 'Approved' }).success
    ).toBe(true);
    expect(
      updateCustomerRequestPolicySchema.safeParse({
        policyEnabled: true,
        approvalModes: RECOMMENDED_APPROVAL_MODES,
        morningCutoff: { daysBefore: 1, timeHhMm: '20:00' },
        eveningCutoff: { daysBefore: 0, timeHhMm: '12:00' },
        applyToPickupSchedules: true,
        allowOwnerLateApproval: true,
      }).success
    ).toBe(true);
    expect(
      updateCustomerRequestPolicySchema.safeParse({
        policyEnabled: true,
        approvalModes: RECOMMENDED_APPROVAL_MODES,
        morningCutoff: { daysBefore: 1, timeHhMm: '25:99' },
        eveningCutoff: { daysBefore: 0, timeHhMm: '12:00' },
        applyToPickupSchedules: true,
        allowOwnerLateApproval: true,
      }).success
    ).toBe(false);

    // Ensure policy update saves and logs audit event
    const shopDoc: any = {
      _id: new Types.ObjectId(),
      status: SHOP_STATUS.ACTIVE,
      customerRequestPolicy: undefined,
      save: vi.fn().mockResolvedValue(undefined),
    };
    vi.spyOn(ShopModel, 'findById').mockImplementation(() =>
      makeChain(() => shopDoc) as any
    );
    const auditSpy = vi
      .spyOn(AuditLogModel, 'create')
      .mockResolvedValue([] as any);

    const updated = await updateShopCustomerRequestPolicy({
      shopId: String(shopDoc._id),
      actorUserId: String(new Types.ObjectId()),
      input: {
        policyEnabled: true,
        approvalModes: {
          ...RECOMMENDED_APPROVAL_MODES,
          SKIP_DELIVERY: CUSTOMER_REQUEST_APPROVAL_MODES.AUTO_BEFORE_CUTOFF,
        },
        morningCutoff: { daysBefore: 1, timeHhMm: '20:00' },
        eveningCutoff: { daysBefore: 0, timeHhMm: '12:00' },
        applyToPickupSchedules: true,
        allowOwnerLateApproval: true,
      },
    });
    expect(updated.policy.policyEnabled).toBe(true);
    expect(shopDoc.save).toHaveBeenCalledTimes(1);
    expect(auditSpy).toHaveBeenCalledTimes(1);

    // Keep AppRouter lazy imports at 41
    const routerSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/app/AppRouter.tsx'),
      'utf8'
    );
    const lazyImports = [
      ...routerSrc.matchAll(
        /lazyNamed\(\s*\(\)\s*=>\s*import\(['"]([^'"]+)['"]\),\s*'([^']+)'/g
      ),
    ];
    expect(lazyImports.length).toBe(41);
  });

  it('prevents unused imports lint issues for mocked exception model', () => {
    expect(CustomerDeliveryExceptionModel).toBeDefined();
  });
});
