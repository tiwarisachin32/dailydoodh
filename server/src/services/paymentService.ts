import mongoose, { type Types } from 'mongoose';
import {
  ADJUSTMENT_STATUS,
  ALLOCATION_CREDIT_SOURCE_TYPES,
  ALLOCATION_STATUS,
  ALLOCATION_TARGET_TYPES,
  FINANCIAL_AUDIT_EVENT_TYPES,
  LEDGER_DIRECTIONS,
  LEDGER_ENTRY_TYPES,
  LEDGER_SOURCE_TYPES,
  MAX_FINANCIAL_TRANSACTION_PAISE,
  PAYMENT_ALLOCATION_STRATEGIES,
  PAYMENT_STATUS,
  REFUND_STATUS,
  type AdjustmentKind,
  type AllocationCreditSourceType,
  type AllocationTargetType,
  type LedgerDirection,
  type PaymentAllocationStrategy,
  type PaymentMethod,
  type UserRole,
} from '../constants/domain.ts';
import { CustomerModel } from '../models/Customer.ts';
import { CustomerLedgerEntryModel } from '../models/CustomerLedgerEntry.ts';
import { CustomerPaymentModel } from '../models/CustomerPayment.ts';
import { CustomerRefundModel } from '../models/CustomerRefund.ts';
import { EmployeeProfileModel } from '../models/EmployeeProfile.ts';
import { FinancialAdjustmentModel } from '../models/FinancialAdjustment.ts';
import { FinancialAuditEventModel } from '../models/FinancialAuditEvent.ts';
import { InvoiceModel } from '../models/Invoice.ts';
import { PaymentAllocationModel } from '../models/PaymentAllocation.ts';
import { ShopModel } from '../models/Shop.ts';
import {
  getIstBusinessDateString,
  isValidBusinessDateString,
} from '../utils/dateTime.ts';
import { AppError } from '../utils/errors.ts';
import {
  computeAuthoritativeCustomerAccount,
  getRefundSourceAllocations,
  reconcileCustomerAccountBalanceCache,
  type AuthoritativeObligation,
} from './customerAccountService.ts';
import {
  buildCustomerDocumentSnapshot,
  buildShopBrandingSnapshot,
} from './documentBrandingService.ts';
import {
  BUSINESS_NOTIFICATION_EVENTS,
  emitCommittedBusinessEvent,
} from './notificationEventService.ts';
import {
  allocateFinancialNumber,
  assertBillingPeriodOpenForMonth,
  assertCustomerOpeningBalanceInitialized,
  assertSafePositivePaise,
  checkFinancialIdempotentReplay,
  lockCustomerFinance,
  recordFinancialAuditEvent,
  runFinancialTransaction,
  saveFinancialIdempotentResponse,
} from './financialCoreService.ts';

export interface ManualAllocationInput {
  targetType: AllocationTargetType;
  targetId: string;
  amountPaise: number;
}

interface PlannedAllocationRow {
  targetType: AllocationTargetType;
  targetId: string;
  label: string;
  allocatedAmountPaise: number;
  remainingBeforePaise: number;
  remainingAfterPaise: number;
}

function buildDeterministicAllocationPlan(params: {
  availableCreditPaise: number;
  obligations: AuthoritativeObligation[];
  strategy: PaymentAllocationStrategy;
  manualAllocations?: ManualAllocationInput[];
}): {
  allocations: PlannedAllocationRow[];
  totalAllocatedPaise: number;
  unappliedCreditPaise: number;
} {
  const obligationsMap = new Map<string, AuthoritativeObligation>();
  for (const ob of params.obligations) {
    obligationsMap.set(`${ob.targetType}:${ob.targetId}`, ob);
  }

  const planned: PlannedAllocationRow[] = [];
  let remainingCredit = params.availableCreditPaise;

  if (
    params.strategy === PAYMENT_ALLOCATION_STRATEGIES.MANUAL &&
    params.manualAllocations &&
    params.manualAllocations.length > 0
  ) {
    const seenTargets = new Set<string>();
    for (const reqAlloc of params.manualAllocations) {
      if (reqAlloc.amountPaise <= 0 || !Number.isInteger(reqAlloc.amountPaise)) {
        throw new AppError(
          400,
          'INVALID_ALLOCATION_AMOUNT',
          'Allocation amount must be a positive whole integer in paise.'
        );
      }
      const key = `${reqAlloc.targetType}:${reqAlloc.targetId}`;
      if (seenTargets.has(key)) {
        throw new AppError(
          400,
          'DUPLICATE_ALLOCATION_TARGET',
          'Duplicate invoice or due target in manual allocation list.'
        );
      }
      seenTargets.add(key);

      const obligation = obligationsMap.get(key);
      if (!obligation || obligation.remainingAmountPaise <= 0) {
        throw new AppError(
          409,
          'ALLOCATION_TARGET_NOT_OPEN',
          'Selected invoice or due obligation has no remaining unpaid balance.'
        );
      }
      if (reqAlloc.amountPaise > obligation.remainingAmountPaise) {
        throw new AppError(
          409,
          'ALLOCATION_EXCEEDS_OBLIGATION',
          `Allocation for ${obligation.label} exceeds its remaining unpaid balance.`
        );
      }
      if (reqAlloc.amountPaise > remainingCredit) {
        throw new AppError(
          409,
          'ALLOCATION_EXCEEDS_CREDIT',
          'Total manual allocations exceed available payment credit.'
        );
      }

      remainingCredit -= reqAlloc.amountPaise;
      planned.push({
        targetType: obligation.targetType,
        targetId: obligation.targetId,
        label: obligation.label,
        allocatedAmountPaise: reqAlloc.amountPaise,
        remainingBeforePaise: obligation.remainingAmountPaise,
        remainingAfterPaise: obligation.remainingAmountPaise - reqAlloc.amountPaise,
      });
    }
  } else if (params.strategy === PAYMENT_ALLOCATION_STRATEGIES.OLDEST_DUE_FIRST) {
    for (const ob of params.obligations) {
      if (remainingCredit <= 0) break;
      if (ob.remainingAmountPaise <= 0) continue;
      const allocAmount = Math.min(remainingCredit, ob.remainingAmountPaise);
      if (allocAmount <= 0) continue;

      remainingCredit -= allocAmount;
      planned.push({
        targetType: ob.targetType,
        targetId: ob.targetId,
        label: ob.label,
        allocatedAmountPaise: allocAmount,
        remainingBeforePaise: ob.remainingAmountPaise,
        remainingAfterPaise: ob.remainingAmountPaise - allocAmount,
      });
    }
  }

  const totalAllocatedPaise = params.availableCreditPaise - remainingCredit;
  return {
    allocations: planned,
    totalAllocatedPaise,
    unappliedCreditPaise: remainingCredit,
  };
}

export async function previewCustomerPayment(
  shopId: Types.ObjectId | string,
  input: {
    customerId: string;
    amountPaise: number;
    allocationStrategy?: PaymentAllocationStrategy;
    manualAllocations?: ManualAllocationInput[];
  }
) {
  assertSafePositivePaise(
    input.amountPaise,
    MAX_FINANCIAL_TRANSACTION_PAISE,
    'Payment amount'
  );

  const [shop, account] = await Promise.all([
    ShopModel.findById(shopId).lean(),
    computeAuthoritativeCustomerAccount(shopId, input.customerId),
  ]);
  if (!shop) {
    throw new AppError(404, 'SHOP_NOT_FOUND', 'Shop not found.');
  }

  const strategy =
    input.allocationStrategy ??
    shop.defaultPaymentAllocationStrategy ??
    PAYMENT_ALLOCATION_STRATEGIES.OLDEST_DUE_FIRST;

  const plan = buildDeterministicAllocationPlan({
    availableCreditPaise: input.amountPaise,
    obligations: account.obligations,
    strategy,
    manualAllocations: input.manualAllocations,
  });

  return {
    previewOnly: true,
    allocationStrategy: strategy,
    amountPaise: input.amountPaise,
    currentNetBalancePaise: account.netBalancePaise,
    projectedNetBalancePaise: account.netBalancePaise - input.amountPaise,
    openObligations: account.obligations,
    plannedAllocations: plan.allocations,
    totalAllocatedPaise: plan.totalAllocatedPaise,
    unappliedAdvanceAddedPaise: plan.unappliedCreditPaise,
  };
}

export async function recordCustomerPayment(
  shopId: Types.ObjectId | string,
  actorUserId: Types.ObjectId | string,
  actorRole: UserRole,
  input: {
    customerId: string;
    amountPaise: number;
    paymentDate?: string;
    paymentMethod: PaymentMethod;
    referenceNumber?: string | null;
    notes?: string | null;
    allocationStrategy?: PaymentAllocationStrategy;
    manualAllocations?: ManualAllocationInput[];
    collectedByEmployeeId?: string | null;
    operationId: string;
  }
) {
  assertSafePositivePaise(
    input.amountPaise,
    MAX_FINANCIAL_TRANSACTION_PAISE,
    'Payment amount'
  );
  const todayIst = getIstBusinessDateString();
  const paymentDate = input.paymentDate?.trim() || todayIst;
  if (!isValidBusinessDateString(paymentDate)) {
    throw new AppError(
      400,
      'INVALID_PAYMENT_DATE',
      'Payment date must be a valid YYYY-MM-DD business date.'
    );
  }
  if (paymentDate > todayIst) {
    throw new AppError(
      400,
      'FUTURE_PAYMENT_DATE_NOT_ALLOWED',
      'Payment date cannot be in the future.'
    );
  }

  const payloadForHash = {
    customerId: input.customerId,
    amountPaise: input.amountPaise,
    paymentDate,
    paymentMethod: input.paymentMethod,
    referenceNumber: input.referenceNumber?.trim() || null,
    allocationStrategy: input.allocationStrategy ?? null,
    manualAllocations: input.manualAllocations ?? null,
  };

  return runFinancialTransaction(async (session) => {
    const replay = await checkFinancialIdempotentReplay<Record<string, unknown>>({
      shopId,
      actorUserId,
      operationType: 'RECORD_PAYMENT',
      idempotencyKey: input.operationId,
      payload: payloadForHash,
      session,
    });
    if (replay.replayed) return replay.response;

    await lockCustomerFinance(shopId, input.customerId, session);

    const shop = await ShopModel.findById(shopId).session(session ?? null).lean();
    if (!shop) {
      throw new AppError(404, 'SHOP_NOT_FOUND', 'Shop not found.');
    }
    const customer = await CustomerModel.findOne({
      _id: input.customerId,
      shopId,
    })
      .session(session ?? null)
      .lean();
    if (!customer) {
      throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer not found.');
    }
    assertCustomerOpeningBalanceInitialized(customer);

    await assertBillingPeriodOpenForMonth(
      shopId,
      paymentDate.slice(0, 7),
      session,
      'record payments dated in a closed billing period'
    );

    let collectedByEmployeeObjId: Types.ObjectId | null = null;
    let collectedByEmployeeCode: string | null = null;
    let collectedByEmployeeName: string | null = null;
    if (input.collectedByEmployeeId) {
      const emp = await EmployeeProfileModel.findOne({
        _id: input.collectedByEmployeeId,
        shopId,
      })
        .session(session ?? null)
        .lean();
      if (!emp) {
        throw new AppError(404, 'EMPLOYEE_NOT_FOUND', 'Collector employee not found.');
      }
      collectedByEmployeeObjId = emp._id;
      collectedByEmployeeCode = emp.employeeCode ?? null;
      collectedByEmployeeName = emp.fullName ?? null;
    }

    const accountBefore = await computeAuthoritativeCustomerAccount(
      shopId,
      customer._id,
      session
    );

    const strategy =
      input.allocationStrategy ??
      shop.defaultPaymentAllocationStrategy ??
      PAYMENT_ALLOCATION_STRATEGIES.OLDEST_DUE_FIRST;

    const plan = buildDeterministicAllocationPlan({
      availableCreditPaise: input.amountPaise,
      obligations: accountBefore.obligations,
      strategy,
      manualAllocations: input.manualAllocations,
    });

    const paymentNumber = await allocateFinancialNumber({
      shopId,
      kind: 'PAYMENT',
      monthTag: paymentDate.slice(0, 7),
      prefixOverride: shop.paymentReceiptPrefix,
      session,
    });

    const shopSnapshot = buildShopBrandingSnapshot(
      shop as unknown as Record<string, unknown>
    );
    const customerSnapshot = buildCustomerDocumentSnapshot(
      customer as unknown as Record<string, unknown>
    );
    const receiptSnapshot = {
      snapshotVersion: 1,
      allocationStrategy: strategy,
      originalAllocatedAmountPaise: plan.totalAllocatedPaise,
      originalUnappliedAdvancePaise: plan.unappliedCreditPaise,
      originalCustomerNetBalanceBeforePaise: accountBefore.netBalancePaise,
      originalCustomerNetBalanceAfterPaise:
        accountBefore.netBalancePaise - input.amountPaise,
      collectedByEmployeeCode,
      collectedByEmployeeName,
      originalAllocations: plan.allocations.map((al) => ({
        targetType: al.targetType,
        targetId: al.targetId,
        label: al.label,
        allocatedAmountPaise: al.allocatedAmountPaise,
      })),
    };

    const now = new Date();
    const paymentDocs = await CustomerPaymentModel.create(
      [
        {
          shopId,
          customerId: customer._id,
          paymentNumber,
          amountPaise: input.amountPaise,
          currency: shop.currency || 'INR',
          paymentDate,
          paymentMethod: input.paymentMethod,
          referenceNumber: input.referenceNumber?.trim() || null,
          paymentStatus: PAYMENT_STATUS.POSTED,
          notes: input.notes?.trim() || null,
          collectedByUserId: new mongoose.Types.ObjectId(String(actorUserId)),
          collectedByEmployeeId: collectedByEmployeeObjId,
          recordedByUserId: actorUserId,
          operationId: input.operationId,
          version: 1,
          shopSnapshot,
          customerSnapshot,
          receiptSnapshot,
        },
      ],
      session ? { session } : undefined
    );
    const createdPayment = Array.isArray(paymentDocs)
      ? paymentDocs[0]
      : paymentDocs;

    const entryNumber = await allocateFinancialNumber({
      shopId,
      kind: 'LEDGER_ENTRY',
      monthTag: paymentDate.slice(0, 7),
      session,
    });

    await CustomerLedgerEntryModel.create(
      [
        {
          shopId,
          customerId: customer._id,
          entryNumber,
          entryType: LEDGER_ENTRY_TYPES.PAYMENT_RECEIVED,
          direction: LEDGER_DIRECTIONS.CREDIT,
          amountPaise: input.amountPaise,
          currency: shop.currency || 'INR',
          businessDate: paymentDate,
          postedAt: now,
          sourceType: LEDGER_SOURCE_TYPES.PAYMENT,
          sourceId: createdPayment._id,
          relatedInvoiceId:
            plan.allocations.length === 1 &&
            plan.allocations[0].targetType === ALLOCATION_TARGET_TYPES.INVOICE
              ? new mongoose.Types.ObjectId(plan.allocations[0].targetId)
              : null,
          description: `Payment ${paymentNumber} (${input.paymentMethod}${input.referenceNumber?.trim() ? `, Ref: ${input.referenceNumber.trim()}` : ''})`,
          reversalOfEntryId: null,
          operationId: input.operationId,
          createdBy: actorUserId,
        },
      ],
      session ? { session } : undefined
    );

    if (plan.allocations.length > 0) {
      await PaymentAllocationModel.insertMany(
        plan.allocations.map((al) => ({
          shopId,
          customerId: customer._id,
          creditSourceType: ALLOCATION_CREDIT_SOURCE_TYPES.PAYMENT,
          creditSourceId: createdPayment._id,
          targetType: al.targetType,
          targetId: new mongoose.Types.ObjectId(al.targetId),
          allocatedAmountPaise: al.allocatedAmountPaise,
          allocationDate: paymentDate,
          allocationStatus: ALLOCATION_STATUS.ACTIVE,
          operationId: input.operationId,
          createdBy: actorUserId,
        })),
        session ? { session } : {}
      );
    }

    const accountAfter = await reconcileCustomerAccountBalanceCache(
      shopId,
      customer._id,
      session
    );

    await recordFinancialAuditEvent({
      shopId,
      actorUserId,
      actorRole,
      customerId: customer._id,
      entityType: 'CustomerPayment',
      entityId: String(createdPayment._id),
      eventType: FINANCIAL_AUDIT_EVENT_TYPES.PAYMENT_RECORDED,
      operationId: input.operationId,
      businessDate: paymentDate,
      newValues: {
        paymentNumber,
        amountPaise: input.amountPaise,
        paymentMethod: input.paymentMethod,
        allocatedPaise: plan.totalAllocatedPaise,
        unappliedPaise: plan.unappliedCreditPaise,
        collectedByEmployeeId: collectedByEmployeeObjId
          ? String(collectedByEmployeeObjId)
          : null,
      },
      session,
    });

    const result = {
      payment: createdPayment.toJSON(),
      allocations: plan.allocations,
      allocatedAmountPaise: plan.totalAllocatedPaise,
      unappliedAmountPaise: plan.unappliedCreditPaise,
      customerNetBalancePaise: accountAfter.netBalancePaise,
    };

    await saveFinancialIdempotentResponse({
      shopId,
      actorUserId,
      operationType: 'RECORD_PAYMENT',
      idempotencyKey: input.operationId,
      payloadHash: replay.payloadHash,
      responseStatusCode: 201,
      responseBody: result,
      session,
    });

    return result;
  }).then((result) => {
    const pay = result?.payment as
      | {
          _id?: unknown;
          customerId?: unknown;
          paymentNumber?: string;
          amountPaise?: number;
        }
      | undefined;
    if (pay?._id && pay?.customerId) {
      void emitCommittedBusinessEvent({
        eventId: `pay_rec:${String(pay._id)}`,
        eventType: BUSINESS_NOTIFICATION_EVENTS.PAYMENT_RECORDED,
        shopId: String(shopId),
        payload: {
          paymentId: String(pay._id),
          customerId: String(pay.customerId),
          receiptNumber: pay.paymentNumber ?? 'Receipt',
          amountPaise: pay.amountPaise ?? 0,
        },
      });
    }
    return result;
  });
}

export async function listPayments(params: {
  shopId: Types.ObjectId | string;
  customerId?: string;
  fromDate?: string;
  toDate?: string;
  paymentMethod?: string;
  paymentStatus?: string;
  collectedByEmployeeId?: string;
  search?: string;
  page?: number;
  limit?: number;
}) {
  const filter: Record<string, unknown> = { shopId: params.shopId };
  if (params.customerId) filter.customerId = params.customerId;
  if (params.paymentMethod) filter.paymentMethod = params.paymentMethod;
  if (params.paymentStatus) filter.paymentStatus = params.paymentStatus;
  if (params.collectedByEmployeeId) {
    filter.collectedByEmployeeId = params.collectedByEmployeeId;
  }
  if (params.fromDate || params.toDate) {
    const range: Record<string, string> = {};
    if (params.fromDate) range.$gte = params.fromDate;
    if (params.toDate) range.$lte = params.toDate;
    filter.paymentDate = range;
  }

  const payments = await CustomerPaymentModel.find(filter)
    .select(
      '_id shopId customerId paymentNumber amountPaise currency paymentDate paymentMethod referenceNumber paymentStatus notes collectedByUserId collectedByEmployeeId recordedByUserId version reversedBy reversedAt reversalReason createdAt updatedAt'
    )
    .sort({ paymentDate: -1, createdAt: -1 })
    .lean();

  const custIds = Array.from(new Set(payments.map((p) => String(p.customerId))));
  const payIds = payments.map((p) => p._id);

  const [customers, allocations, refunds] = await Promise.all([
    custIds.length > 0
      ? CustomerModel.find({ _id: { $in: custIds }, shopId: params.shopId })
          .select('_id customerCode fullName mobile')
          .lean()
      : [],
    payIds.length > 0
      ? PaymentAllocationModel.find({
          shopId: params.shopId,
          creditSourceType: ALLOCATION_CREDIT_SOURCE_TYPES.PAYMENT,
          creditSourceId: { $in: payIds },
          allocationStatus: ALLOCATION_STATUS.ACTIVE,
        })
          .select('creditSourceId allocatedAmountPaise')
          .lean()
      : [],
    payIds.length > 0 && custIds.length > 0
      ? CustomerRefundModel.find({
          shopId: params.shopId,
          customerId: { $in: custIds },
        })
          .select('sourceCreditType sourceCreditId amountPaise sourceAllocations')
          .lean()
      : [],
  ]);

  const custMap = new Map(customers.map((c) => [String(c._id), c] as const));
  const allocMap = new Map<string, number>();
  for (const a of allocations) {
    const k = String(a.creditSourceId);
    allocMap.set(k, (allocMap.get(k) ?? 0) + Number(a.allocatedAmountPaise ?? 0));
  }
  const refMap = new Map<string, number>();
  for (const r of refunds) {
    for (const part of getRefundSourceAllocations(r)) {
      if (part.sourceCreditType !== ALLOCATION_CREDIT_SOURCE_TYPES.PAYMENT) continue;
      refMap.set(
        part.sourceCreditId,
        (refMap.get(part.sourceCreditId) ?? 0) + part.amountPaise
      );
    }
  }

  let rows = payments.map((p) => {
    const pid = String(p._id);
    const allocated =
      p.paymentStatus === PAYMENT_STATUS.POSTED ? allocMap.get(pid) ?? 0 : 0;
    const refunded =
      p.paymentStatus === PAYMENT_STATUS.POSTED ? refMap.get(pid) ?? 0 : 0;
    const unapplied =
      p.paymentStatus === PAYMENT_STATUS.POSTED
        ? Math.max(0, p.amountPaise - allocated - refunded)
        : 0;
    const cust = custMap.get(String(p.customerId)) ?? null;
    return {
      ...p,
      _id: pid,
      customer: cust,
      allocatedAmountPaise: allocated,
      refundedAmountPaise: refunded,
      unappliedAmountPaise: unapplied,
    };
  });

  if (params.search?.trim()) {
    const q = params.search.trim().toLowerCase();
    rows = rows.filter(
      (r) =>
        r.paymentNumber.toLowerCase().includes(q) ||
        (r.referenceNumber ?? '').toLowerCase().includes(q) ||
        (r.customer?.fullName ?? '').toLowerCase().includes(q) ||
        (r.customer?.customerCode ?? '').toLowerCase().includes(q) ||
        (r.customer?.mobile ?? '').includes(q)
    );
  }

  const page = Math.max(1, params.page ?? 1);
  const limit = Math.min(200, Math.max(1, params.limit ?? 50));
  const total = rows.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const items = rows.slice((page - 1) * limit, page * limit);

  return {
    items,
    allItems: rows,
    pagination: { page, limit, total, totalPages },
  };
}

export async function getPaymentDetail(
  shopId: Types.ObjectId | string,
  paymentId: string
) {
  const payment = await CustomerPaymentModel.findOne({
    _id: paymentId,
    shopId,
  }).lean();
  if (!payment) {
    throw new AppError(404, 'PAYMENT_NOT_FOUND', 'Payment record not found.');
  }

  const [customer, allocations, refunds, customerAccount, auditHistory] =
    await Promise.all([
      CustomerModel.findOne({ _id: payment.customerId, shopId })
        .select('_id customerCode fullName mobile addressLine1 city state')
        .lean(),
      PaymentAllocationModel.find({
        shopId,
        creditSourceType: ALLOCATION_CREDIT_SOURCE_TYPES.PAYMENT,
        creditSourceId: payment._id,
      })
        .sort({ createdAt: 1 })
        .lean(),
      CustomerRefundModel.find({
        shopId,
        customerId: payment.customerId,
      }).lean(),
      computeAuthoritativeCustomerAccount(shopId, payment.customerId),
      FinancialAuditEventModel.find({
        shopId,
        entityType: 'CustomerPayment',
        entityId: String(payment._id),
      })
        .sort({ createdAt: -1 })
        .limit(30)
        .lean(),
    ]);

  const matchedRefunds = refunds.filter((r) =>
    getRefundSourceAllocations(r).some(
      (sa) =>
        sa.sourceCreditType === ALLOCATION_CREDIT_SOURCE_TYPES.PAYMENT &&
        sa.sourceCreditId === String(payment._id)
    )
  );

  // Enrich allocation targets with invoice numbers when targeting INVOICE
  const invIds = allocations
    .filter((a) => a.targetType === ALLOCATION_TARGET_TYPES.INVOICE)
    .map((a) => a.targetId);
  const invoices =
    invIds.length > 0
      ? await InvoiceModel.find({ _id: { $in: invIds }, shopId })
          .select('_id invoiceNumber billingMonth invoiceTotalPaise')
          .lean()
      : [];
  const invMap = new Map(invoices.map((i) => [String(i._id), i]));

  const allocatedAmountPaise =
    payment.paymentStatus === PAYMENT_STATUS.POSTED
      ? allocations
          .filter((a) => a.allocationStatus === ALLOCATION_STATUS.ACTIVE)
          .reduce((s, a) => s + Number(a.allocatedAmountPaise ?? 0), 0)
      : 0;
  const refundedAmountPaise = matchedRefunds.reduce((s, r) => {
    const matchedPart = getRefundSourceAllocations(r)
      .filter(
        (sa) =>
          sa.sourceCreditType === ALLOCATION_CREDIT_SOURCE_TYPES.PAYMENT &&
          sa.sourceCreditId === String(payment._id)
      )
      .reduce((ps, sa) => ps + sa.amountPaise, 0);
    return s + matchedPart;
  }, 0);
  const unappliedAmountPaise =
    payment.paymentStatus === PAYMENT_STATUS.POSTED
      ? Math.max(0, payment.amountPaise - allocatedAmountPaise - refundedAmountPaise)
      : 0;

  return {
    payment: {
      ...payment,
      _id: String(payment._id),
      allocatedAmountPaise,
      refundedAmountPaise,
      unappliedAmountPaise,
    },
    customer,
    allocations: allocations.map((a) => ({
      ...a,
      _id: String(a._id),
      invoice:
        a.targetType === ALLOCATION_TARGET_TYPES.INVOICE
          ? invMap.get(String(a.targetId)) ?? null
          : null,
    })),
    refunds: matchedRefunds,
    customerAccount,
    auditHistory,
  };
}

export async function allocatePaymentCredits(
  shopId: Types.ObjectId | string,
  paymentId: string,
  actorUserId: Types.ObjectId | string,
  actorRole: UserRole,
  input: {
    allocationStrategy?: PaymentAllocationStrategy;
    manualAllocations?: ManualAllocationInput[];
    operationId: string;
  }
) {
  const todayIst = getIstBusinessDateString();

  return runFinancialTransaction(async (session) => {
    const replay = await checkFinancialIdempotentReplay<Record<string, unknown>>({
      shopId,
      actorUserId,
      operationType: 'ALLOCATE_PAYMENT',
      idempotencyKey: input.operationId,
      payload: {
        paymentId,
        allocationStrategy: input.allocationStrategy ?? null,
        manualAllocations: input.manualAllocations ?? null,
      },
      session,
    });
    if (replay.replayed) return replay.response;

    const existingPay = await CustomerPaymentModel.findOne({
      _id: paymentId,
      shopId,
    })
      .session(session ?? null)
      .lean();
    if (!existingPay) {
      throw new AppError(404, 'PAYMENT_NOT_FOUND', 'Payment not found.');
    }

    await lockCustomerFinance(shopId, existingPay.customerId, session);

    const payment = await CustomerPaymentModel.findOne({
      _id: paymentId,
      shopId,
    }).session(session ?? null);
    if (!payment || payment.paymentStatus !== PAYMENT_STATUS.POSTED) {
      throw new AppError(
        409,
        'PAYMENT_NOT_POSTED',
        'Only posted payments can be allocated.'
      );
    }

    const accountBefore = await computeAuthoritativeCustomerAccount(
      shopId,
      payment.customerId,
      session
    );

    const src = accountBefore.creditSources.find(
      (c) =>
        c.creditSourceType === ALLOCATION_CREDIT_SOURCE_TYPES.PAYMENT &&
        c.creditSourceId === String(payment._id)
    );
    const availableCreditPaise = src?.availableAmountPaise ?? 0;
    if (availableCreditPaise <= 0) {
      throw new AppError(
        409,
        'NO_UNAPPLIED_PAYMENT_CREDIT',
        'This payment has no remaining unapplied credit to allocate.'
      );
    }

    const strategy =
      input.allocationStrategy ??
      PAYMENT_ALLOCATION_STRATEGIES.OLDEST_DUE_FIRST;

    const plan = buildDeterministicAllocationPlan({
      availableCreditPaise,
      obligations: accountBefore.obligations,
      strategy,
      manualAllocations: input.manualAllocations,
    });

    if (plan.allocations.length === 0) {
      throw new AppError(
        409,
        'NO_OPEN_OBLIGATIONS',
        'Customer has no open unpaid obligations to allocate this payment to.'
      );
    }

    await PaymentAllocationModel.insertMany(
      plan.allocations.map((al) => ({
        shopId,
        customerId: payment.customerId,
        creditSourceType: ALLOCATION_CREDIT_SOURCE_TYPES.PAYMENT,
        creditSourceId: payment._id,
        targetType: al.targetType,
        targetId: new mongoose.Types.ObjectId(al.targetId),
        allocatedAmountPaise: al.allocatedAmountPaise,
        allocationDate: todayIst,
        allocationStatus: ALLOCATION_STATUS.ACTIVE,
        operationId: input.operationId,
        createdBy: actorUserId,
      })),
      session ? { session } : {}
    );

    const accountAfter = await reconcileCustomerAccountBalanceCache(
      shopId,
      payment.customerId,
      session
    );

    await recordFinancialAuditEvent({
      shopId,
      actorUserId,
      actorRole,
      customerId: payment.customerId,
      entityType: 'CustomerPayment',
      entityId: String(payment._id),
      eventType: FINANCIAL_AUDIT_EVENT_TYPES.PAYMENT_ALLOCATED,
      operationId: input.operationId,
      businessDate: todayIst,
      newValues: {
        paymentNumber: payment.paymentNumber,
        allocatedPaise: plan.totalAllocatedPaise,
        remainingUnappliedPaise: plan.unappliedCreditPaise,
      },
      session,
    });

    const result = {
      paymentNumber: payment.paymentNumber,
      allocations: plan.allocations,
      allocatedAmountPaise: plan.totalAllocatedPaise,
      remainingUnappliedPaise: plan.unappliedCreditPaise,
      customerNetBalancePaise: accountAfter.netBalancePaise,
    };

    await saveFinancialIdempotentResponse({
      shopId,
      actorUserId,
      operationType: 'ALLOCATE_PAYMENT',
      idempotencyKey: input.operationId,
      payloadHash: replay.payloadHash,
      responseBody: result,
      session,
    });

    return result;
  });
}

export async function unallocateCustomerPayment(
  shopId: Types.ObjectId | string,
  paymentId: string,
  actorUserId: Types.ObjectId | string,
  actorRole: UserRole,
  input: {
    expectedVersion?: number;
    allocationIds?: string[];
    reason: string;
    confirm: boolean;
    operationId: string;
  }
) {
  if (!input.confirm) {
    throw new AppError(
      400,
      'CONFIRMATION_REQUIRED',
      'Explicit confirmation is required to unallocate a payment.'
    );
  }
  const reason = input.reason.trim();
  if (reason.length < 3) {
    throw new AppError(
      400,
      'INVALID_REASON',
      'A clear reason (at least 3 characters) is required to unallocate a payment.'
    );
  }
  const todayIst = getIstBusinessDateString();

  return runFinancialTransaction(async (session) => {
    const replay = await checkFinancialIdempotentReplay<Record<string, unknown>>({
      shopId,
      actorUserId,
      operationType: 'UNALLOCATE_PAYMENT',
      idempotencyKey: input.operationId,
      payload: {
        paymentId,
        expectedVersion: input.expectedVersion ?? null,
        allocationIds: input.allocationIds ? [...input.allocationIds].sort() : null,
        reason,
      },
      session,
    });
    if (replay.replayed) return replay.response;

    const existingPay = await CustomerPaymentModel.findOne({
      _id: paymentId,
      shopId,
    })
      .session(session ?? null)
      .lean();
    if (!existingPay) {
      throw new AppError(404, 'PAYMENT_NOT_FOUND', 'Payment not found.');
    }

    await lockCustomerFinance(shopId, existingPay.customerId, session);

    const payment = await CustomerPaymentModel.findOne({
      _id: paymentId,
      shopId,
    }).session(session ?? null);
    if (!payment) {
      throw new AppError(404, 'PAYMENT_NOT_FOUND', 'Payment not found.');
    }
    if (payment.paymentStatus !== PAYMENT_STATUS.POSTED) {
      throw new AppError(
        409,
        'PAYMENT_NOT_POSTED',
        'Only posted payments can be unallocated.'
      );
    }
    if (
      typeof input.expectedVersion === 'number' &&
      payment.version !== input.expectedVersion
    ) {
      throw new AppError(
        409,
        'VERSION_CONFLICT',
        'Payment record was updated concurrently. Please refresh and retry.'
      );
    }

    const activeAllocations = await PaymentAllocationModel.find({
      shopId,
      creditSourceType: ALLOCATION_CREDIT_SOURCE_TYPES.PAYMENT,
      creditSourceId: payment._id,
      allocationStatus: ALLOCATION_STATUS.ACTIVE,
    }).session(session ?? null);

    let targetAllocations = activeAllocations;
    if (input.allocationIds && input.allocationIds.length > 0) {
      const requestedSet = new Set(input.allocationIds);
      targetAllocations = activeAllocations.filter((al) =>
        requestedSet.has(String(al._id))
      );
      if (targetAllocations.length !== requestedSet.size) {
        throw new AppError(
          404,
          'ALLOCATION_NOT_FOUND_OR_INACTIVE',
          'One or more selected payment allocations do not exist or are no longer active.'
        );
      }
    }

    if (targetAllocations.length === 0) {
      throw new AppError(
        409,
        'NO_ACTIVE_ALLOCATIONS_TO_UNALLOCATE',
        'This payment has no active invoice or due allocations to release.'
      );
    }

    const invoiceTargetIds = Array.from(
      new Set(
        targetAllocations
          .filter((a) => a.targetType === ALLOCATION_TARGET_TYPES.INVOICE)
          .map((a) => String(a.targetId))
      )
    );
    if (invoiceTargetIds.length > 0) {
      const affectedInvoices = await InvoiceModel.find({
        _id: { $in: invoiceTargetIds },
        shopId,
      })
        .select('_id billingMonth invoiceNumber')
        .session(session ?? null)
        .lean();
      const checkedMonths = new Set<string>();
      for (const inv of affectedInvoices) {
        if (!checkedMonths.has(inv.billingMonth)) {
          await assertBillingPeriodOpenForMonth(
            shopId,
            inv.billingMonth,
            session,
            'unallocate payments linked to invoices in a closed billing period'
          );
          checkedMonths.add(inv.billingMonth);
        }
      }
    }

    const now = new Date();
    const targetIdsToReverse = targetAllocations.map((a) => a._id);
    const releasedAmountPaise = targetAllocations.reduce(
      (s, a) => s + Number(a.allocatedAmountPaise ?? 0),
      0
    );

    await PaymentAllocationModel.updateMany(
      {
        _id: { $in: targetIdsToReverse },
        shopId,
        allocationStatus: ALLOCATION_STATUS.ACTIVE,
      },
      {
        $set: {
          allocationStatus: ALLOCATION_STATUS.REVERSED,
          reversedAt: now,
          reversedBy: actorUserId,
          reversalReason: reason,
        },
      },
      session ? { session } : undefined
    );

    payment.version += 1;
    await payment.save(session ? { session } : undefined);

    const accountAfter = await reconcileCustomerAccountBalanceCache(
      shopId,
      payment.customerId,
      session
    );

    await recordFinancialAuditEvent({
      shopId,
      actorUserId,
      actorRole,
      customerId: payment.customerId,
      entityType: 'CustomerPayment',
      entityId: String(payment._id),
      eventType: FINANCIAL_AUDIT_EVENT_TYPES.PAYMENT_UNALLOCATED,
      operationId: input.operationId,
      businessDate: todayIst,
      newValues: {
        paymentNumber: payment.paymentNumber,
        unallocatedCount: targetAllocations.length,
        releasedAmountPaise,
        allocationIds: targetIdsToReverse.map(String),
      },
      reason,
      session,
    });

    const result = {
      payment: payment.toJSON(),
      unallocatedCount: targetAllocations.length,
      releasedAmountPaise,
      unappliedAdvancePaise: accountAfter.unappliedAdvancePaise,
      customerNetBalancePaise: accountAfter.netBalancePaise,
    };

    await saveFinancialIdempotentResponse({
      shopId,
      actorUserId,
      operationType: 'UNALLOCATE_PAYMENT',
      idempotencyKey: input.operationId,
      payloadHash: replay.payloadHash,
      responseBody: result,
      session,
    });

    return result;
  });
}

export async function reverseCustomerPayment(
  shopId: Types.ObjectId | string,
  paymentId: string,
  actorUserId: Types.ObjectId | string,
  actorRole: UserRole,
  input: {
    expectedVersion: number;
    reason: string;
    confirm: boolean;
    operationId?: string;
  }
) {
  if (!input.confirm) {
    throw new AppError(
      400,
      'CONFIRMATION_REQUIRED',
      'Explicit confirmation is required to reverse a posted payment.'
    );
  }
  const todayIst = getIstBusinessDateString();

  return runFinancialTransaction(async (session) => {
    let payloadHash: string | null = null;
    if (input.operationId) {
      const replay = await checkFinancialIdempotentReplay<Record<string, unknown>>({
        shopId,
        actorUserId,
        operationType: 'REVERSE_PAYMENT',
        idempotencyKey: input.operationId,
        payload: {
          paymentId,
          expectedVersion: input.expectedVersion,
          reason: input.reason.trim(),
        },
        session,
      });
      if (replay.replayed) return replay.response;
      payloadHash = replay.payloadHash;
    }

    const existingPay = await CustomerPaymentModel.findOne({
      _id: paymentId,
      shopId,
    })
      .session(session ?? null)
      .lean();
    if (!existingPay) {
      throw new AppError(404, 'PAYMENT_NOT_FOUND', 'Payment not found.');
    }

    await lockCustomerFinance(shopId, existingPay.customerId, session);

    const payment = await CustomerPaymentModel.findOne({
      _id: paymentId,
      shopId,
    }).session(session ?? null);
    if (!payment) {
      throw new AppError(404, 'PAYMENT_NOT_FOUND', 'Payment not found.');
    }
    if (payment.paymentStatus === PAYMENT_STATUS.REVERSED) {
      throw new AppError(409, 'PAYMENT_ALREADY_REVERSED', 'This payment is already reversed.');
    }
    if (payment.version !== input.expectedVersion) {
      throw new AppError(
        409,
        'VERSION_CONFLICT',
        'Payment record was updated concurrently. Please refresh and retry.'
      );
    }

    await assertBillingPeriodOpenForMonth(
      shopId,
      payment.paymentDate.slice(0, 7),
      session,
      'reverse payments dated in a closed billing period'
    );

    const customerRefunds = await CustomerRefundModel.find({
      shopId,
      customerId: payment.customerId,
    })
      .select('sourceCreditType sourceCreditId amountPaise sourceAllocations')
      .session(session ?? null)
      .lean();
    const hasRefunds = customerRefunds.some((rf) =>
      getRefundSourceAllocations(rf).some(
        (sa) =>
          sa.sourceCreditType === ALLOCATION_CREDIT_SOURCE_TYPES.PAYMENT &&
          sa.sourceCreditId === String(payment._id)
      )
    );
    if (hasRefunds) {
      throw new AppError(
        409,
        'PAYMENT_HAS_REFUNDS',
        'Cannot reverse a payment that has already been partially or fully refunded.'
      );
    }

    const now = new Date();
    const reversedReason = input.reason.trim();
    payment.paymentStatus = PAYMENT_STATUS.REVERSED;
    payment.reversedBy = new mongoose.Types.ObjectId(String(actorUserId));
    payment.reversedAt = now;
    payment.reversalReason = reversedReason;
    payment.version += 1;
    await payment.save(session ? { session } : undefined);

    await PaymentAllocationModel.updateMany(
      {
        shopId,
        creditSourceType: ALLOCATION_CREDIT_SOURCE_TYPES.PAYMENT,
        creditSourceId: payment._id,
        allocationStatus: ALLOCATION_STATUS.ACTIVE,
      },
      {
        $set: {
          allocationStatus: ALLOCATION_STATUS.REVERSED,
          reversedAt: now,
          reversedBy: actorUserId,
          reversalReason: `Payment reversed: ${reversedReason}`,
        },
      },
      session ? { session } : undefined
    );

    const origEntry = await CustomerLedgerEntryModel.findOne({
      shopId,
      sourceType: LEDGER_SOURCE_TYPES.PAYMENT,
      sourceId: payment._id,
      entryType: LEDGER_ENTRY_TYPES.PAYMENT_RECEIVED,
    })
      .session(session ?? null)
      .lean();

    const entryNumber = await allocateFinancialNumber({
      shopId,
      kind: 'LEDGER_ENTRY',
      monthTag: todayIst.slice(0, 7),
      session,
    });

    await CustomerLedgerEntryModel.create(
      [
        {
          shopId,
          customerId: payment.customerId,
          entryNumber,
          entryType: LEDGER_ENTRY_TYPES.PAYMENT_REVERSAL,
          direction: LEDGER_DIRECTIONS.DEBIT,
          amountPaise: payment.amountPaise,
          currency: payment.currency,
          businessDate: todayIst,
          postedAt: now,
          sourceType: LEDGER_SOURCE_TYPES.PAYMENT,
          sourceId: payment._id,
          relatedInvoiceId: null,
          description: `Reversed payment ${payment.paymentNumber}: ${reversedReason}`,
          reversalOfEntryId: origEntry?._id ?? null,
          operationId: input.operationId?.trim() || null,
          createdBy: actorUserId,
        },
      ],
      session ? { session } : undefined
    );

    const accountAfter = await reconcileCustomerAccountBalanceCache(
      shopId,
      payment.customerId,
      session
    );

    await recordFinancialAuditEvent({
      shopId,
      actorUserId,
      actorRole,
      customerId: payment.customerId,
      entityType: 'CustomerPayment',
      entityId: String(payment._id),
      eventType: FINANCIAL_AUDIT_EVENT_TYPES.PAYMENT_REVERSED,
      operationId: input.operationId?.trim() || null,
      businessDate: todayIst,
      previousValues: { paymentStatus: PAYMENT_STATUS.POSTED },
      newValues: {
        paymentStatus: PAYMENT_STATUS.REVERSED,
        paymentNumber: payment.paymentNumber,
      },
      reason: reversedReason,
      session,
    });

    const result = {
      payment: payment.toJSON(),
      customerNetBalancePaise: accountAfter.netBalancePaise,
    };

    if (input.operationId && payloadHash) {
      await saveFinancialIdempotentResponse({
        shopId,
        actorUserId,
        operationType: 'REVERSE_PAYMENT',
        idempotencyKey: input.operationId,
        payloadHash,
        responseBody: result,
        session,
      });
    }

    return result;
  }).then((result) => {
    const pay = result?.payment as
      | {
          _id?: unknown;
          customerId?: unknown;
          paymentNumber?: string;
          amountPaise?: number;
        }
      | undefined;
    if (pay?._id && pay?.customerId) {
      void emitCommittedBusinessEvent({
        eventId: `pay_rev:${String(pay._id)}`,
        eventType: BUSINESS_NOTIFICATION_EVENTS.PAYMENT_REVERSED,
        shopId: String(shopId),
        payload: {
          paymentId: String(pay._id),
          customerId: String(pay.customerId),
          receiptNumber: pay.paymentNumber ?? 'Receipt',
          amountPaise: pay.amountPaise ?? 0,
        },
      });
    }
    return result;
  });
}

export async function createFinancialAdjustment(
  shopId: Types.ObjectId | string,
  actorUserId: Types.ObjectId | string,
  actorRole: UserRole,
  input: {
    customerId: string;
    adjustmentKind: AdjustmentKind;
    direction: LedgerDirection;
    amountPaise: number;
    effectiveDate?: string;
    reason: string;
    relatedInvoiceId?: string | null;
    autoAllocate?: boolean;
    isRefundableCredit?: boolean;
    operationId: string;
  }
) {
  assertSafePositivePaise(
    input.amountPaise,
    MAX_FINANCIAL_TRANSACTION_PAISE,
    'Adjustment amount'
  );
  const todayIst = getIstBusinessDateString();
  const effectiveDate = input.effectiveDate?.trim() || todayIst;
  if (!isValidBusinessDateString(effectiveDate)) {
    throw new AppError(
      400,
      'INVALID_EFFECTIVE_DATE',
      'Effective date must be a valid YYYY-MM-DD business date.'
    );
  }

  const isNonRefundableKind =
    input.adjustmentKind === 'PROMOTIONAL_CREDIT' ||
    input.adjustmentKind === 'DISCOUNT';
  const resolvedIsRefundableCredit =
    input.direction === LEDGER_DIRECTIONS.CREDIT
      ? isNonRefundableKind
        ? Boolean(input.isRefundableCredit)
        : input.isRefundableCredit !== undefined
        ? Boolean(input.isRefundableCredit)
        : true
      : false;

  return runFinancialTransaction(async (session) => {
    const replay = await checkFinancialIdempotentReplay<Record<string, unknown>>({
      shopId,
      actorUserId,
      operationType: 'CREATE_ADJUSTMENT',
      idempotencyKey: input.operationId,
      payload: {
        customerId: input.customerId,
        adjustmentKind: input.adjustmentKind,
        direction: input.direction,
        amountPaise: input.amountPaise,
        effectiveDate,
        relatedInvoiceId: input.relatedInvoiceId ?? null,
        isRefundableCredit: resolvedIsRefundableCredit,
      },
      session,
    });
    if (replay.replayed) return replay.response;

    await lockCustomerFinance(shopId, input.customerId, session);

    const customer = await CustomerModel.findOne({
      _id: input.customerId,
      shopId,
    })
      .session(session ?? null)
      .lean();
    if (!customer) {
      throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer not found.');
    }
    assertCustomerOpeningBalanceInitialized(customer);

    await assertBillingPeriodOpenForMonth(
      shopId,
      effectiveDate.slice(0, 7),
      session,
      'post financial adjustments in a closed billing period'
    );

    let relatedInvoiceObjId: Types.ObjectId | null = null;
    if (input.relatedInvoiceId) {
      const inv = await InvoiceModel.findOne({
        _id: input.relatedInvoiceId,
        shopId,
        customerId: customer._id,
      })
        .session(session ?? null)
        .lean();
      if (!inv) {
        throw new AppError(
          404,
          'RELATED_INVOICE_NOT_FOUND',
          'Related invoice was not found for this customer.'
        );
      }
      relatedInvoiceObjId = inv._id;
    }

    const adjustmentNumber = await allocateFinancialNumber({
      shopId,
      kind: 'ADJUSTMENT',
      monthTag: effectiveDate.slice(0, 7),
      session,
    });

    const now = new Date();
    const adjDocs = await FinancialAdjustmentModel.create(
      [
        {
          shopId,
          customerId: customer._id,
          adjustmentNumber,
          adjustmentKind: input.adjustmentKind,
          direction: input.direction,
          amountPaise: input.amountPaise,
          currency: 'INR',
          effectiveDate,
          reason: input.reason.trim(),
          relatedInvoiceId: relatedInvoiceObjId,
          isRefundableCredit: resolvedIsRefundableCredit,
          status: ADJUSTMENT_STATUS.POSTED,
          version: 1,
          operationId: input.operationId,
          createdBy: actorUserId,
        },
      ],
      session ? { session } : undefined
    );
    const createdAdj = Array.isArray(adjDocs) ? adjDocs[0] : adjDocs;

    const entryNumber = await allocateFinancialNumber({
      shopId,
      kind: 'LEDGER_ENTRY',
      monthTag: effectiveDate.slice(0, 7),
      session,
    });

    await CustomerLedgerEntryModel.create(
      [
        {
          shopId,
          customerId: customer._id,
          entryNumber,
          entryType:
            input.direction === LEDGER_DIRECTIONS.DEBIT
              ? LEDGER_ENTRY_TYPES.DEBIT_ADJUSTMENT
              : LEDGER_ENTRY_TYPES.CREDIT_ADJUSTMENT,
          direction: input.direction,
          amountPaise: input.amountPaise,
          currency: 'INR',
          businessDate: effectiveDate,
          postedAt: now,
          sourceType: LEDGER_SOURCE_TYPES.ADJUSTMENT,
          sourceId: createdAdj._id,
          relatedInvoiceId: relatedInvoiceObjId,
          description: `${input.adjustmentKind} (${adjustmentNumber}): ${input.reason.trim()}`,
          reversalOfEntryId: null,
          operationId: input.operationId,
          createdBy: actorUserId,
        },
      ],
      session ? { session } : undefined
    );

    let allocatedPaise = 0;
    if (
      input.direction === LEDGER_DIRECTIONS.CREDIT &&
      input.autoAllocate !== false
    ) {
      const accountBefore = await computeAuthoritativeCustomerAccount(
        shopId,
        customer._id,
        session
      );

      let remaining = input.amountPaise;
      if (relatedInvoiceObjId) {
        const targetOb = accountBefore.obligations.find(
          (o) =>
            o.targetType === ALLOCATION_TARGET_TYPES.INVOICE &&
            o.targetId === String(relatedInvoiceObjId)
        );
        if (targetOb && targetOb.remainingAmountPaise > 0) {
          const allocAmt = Math.min(remaining, targetOb.remainingAmountPaise);
          if (allocAmt > 0) {
            await PaymentAllocationModel.create(
              [
                {
                  shopId,
                  customerId: customer._id,
                  creditSourceType:
                    ALLOCATION_CREDIT_SOURCE_TYPES.CREDIT_ADJUSTMENT,
                  creditSourceId: createdAdj._id,
                  targetType: ALLOCATION_TARGET_TYPES.INVOICE,
                  targetId: relatedInvoiceObjId,
                  allocatedAmountPaise: allocAmt,
                  allocationDate: effectiveDate,
                  allocationStatus: ALLOCATION_STATUS.ACTIVE,
                  operationId: input.operationId,
                  createdBy: actorUserId,
                },
              ],
              session ? { session } : undefined
            );
            remaining -= allocAmt;
            allocatedPaise += allocAmt;
          }
        }
      } else {
        const plan = buildDeterministicAllocationPlan({
          availableCreditPaise: remaining,
          obligations: accountBefore.obligations,
          strategy: PAYMENT_ALLOCATION_STRATEGIES.OLDEST_DUE_FIRST,
        });
        if (plan.allocations.length > 0) {
          await PaymentAllocationModel.insertMany(
            plan.allocations.map((al) => ({
              shopId,
              customerId: customer._id,
              creditSourceType: ALLOCATION_CREDIT_SOURCE_TYPES.CREDIT_ADJUSTMENT,
              creditSourceId: createdAdj._id,
              targetType: al.targetType,
              targetId: new mongoose.Types.ObjectId(al.targetId),
              allocatedAmountPaise: al.allocatedAmountPaise,
              allocationDate: effectiveDate,
              allocationStatus: ALLOCATION_STATUS.ACTIVE,
              operationId: input.operationId,
              createdBy: actorUserId,
            })),
            session ? { session } : {}
          );
          allocatedPaise += plan.totalAllocatedPaise;
        }
      }
    }

    const accountAfter = await reconcileCustomerAccountBalanceCache(
      shopId,
      customer._id,
      session
    );

    await recordFinancialAuditEvent({
      shopId,
      actorUserId,
      actorRole,
      customerId: customer._id,
      entityType: 'FinancialAdjustment',
      entityId: String(createdAdj._id),
      eventType: FINANCIAL_AUDIT_EVENT_TYPES.FINANCIAL_ADJUSTMENT_POSTED,
      operationId: input.operationId,
      businessDate: effectiveDate,
      newValues: {
        adjustmentNumber,
        adjustmentKind: input.adjustmentKind,
        direction: input.direction,
        amountPaise: input.amountPaise,
        isRefundableCredit: resolvedIsRefundableCredit,
        allocatedPaise,
      },
      reason: input.reason.trim(),
      session,
    });

    const result = {
      adjustment: createdAdj.toJSON(),
      allocatedAmountPaise: allocatedPaise,
      customerNetBalancePaise: accountAfter.netBalancePaise,
    };

    await saveFinancialIdempotentResponse({
      shopId,
      actorUserId,
      operationType: 'CREATE_ADJUSTMENT',
      idempotencyKey: input.operationId,
      payloadHash: replay.payloadHash,
      responseStatusCode: 201,
      responseBody: result,
      session,
    });

    return result;
  });
}

export async function listFinancialAdjustments(params: {
  shopId: Types.ObjectId | string;
  customerId?: string;
  status?: string;
}) {
  const filter: Record<string, unknown> = { shopId: params.shopId };
  if (params.customerId) filter.customerId = params.customerId;
  if (params.status) filter.status = params.status;

  return FinancialAdjustmentModel.find(filter)
    .sort({ effectiveDate: -1, createdAt: -1 })
    .lean();
}

export async function reverseFinancialAdjustment(
  shopId: Types.ObjectId | string,
  adjustmentId: string,
  actorUserId: Types.ObjectId | string,
  actorRole: UserRole,
  input: {
    expectedVersion: number;
    reason: string;
    confirm: boolean;
    operationId?: string;
  }
) {
  if (!input.confirm) {
    throw new AppError(
      400,
      'CONFIRMATION_REQUIRED',
      'Explicit confirmation is required to reverse a financial adjustment.'
    );
  }
  const todayIst = getIstBusinessDateString();

  return runFinancialTransaction(async (session) => {
    let payloadHash: string | null = null;
    if (input.operationId) {
      const replay = await checkFinancialIdempotentReplay<Record<string, unknown>>({
        shopId,
        actorUserId,
        operationType: 'REVERSE_ADJUSTMENT',
        idempotencyKey: input.operationId,
        payload: {
          adjustmentId,
          expectedVersion: input.expectedVersion,
          reason: input.reason.trim(),
        },
        session,
      });
      if (replay.replayed) return replay.response;
      payloadHash = replay.payloadHash;
    }

    const existingAdj = await FinancialAdjustmentModel.findOne({
      _id: adjustmentId,
      shopId,
    })
      .session(session ?? null)
      .lean();
    if (!existingAdj) {
      throw new AppError(404, 'ADJUSTMENT_NOT_FOUND', 'Financial adjustment not found.');
    }

    await lockCustomerFinance(shopId, existingAdj.customerId, session);

    const adj = await FinancialAdjustmentModel.findOne({
      _id: adjustmentId,
      shopId,
    }).session(session ?? null);
    if (!adj) {
      throw new AppError(404, 'ADJUSTMENT_NOT_FOUND', 'Financial adjustment not found.');
    }
    if (adj.status === ADJUSTMENT_STATUS.REVERSED) {
      throw new AppError(409, 'ADJUSTMENT_ALREADY_REVERSED', 'Adjustment is already reversed.');
    }
    if (adj.version !== input.expectedVersion) {
      throw new AppError(
        409,
        'VERSION_CONFLICT',
        'Adjustment was modified concurrently. Refresh and retry.'
      );
    }

    await assertBillingPeriodOpenForMonth(
      shopId,
      adj.effectiveDate.slice(0, 7),
      session,
      'reverse financial adjustments in a closed billing period'
    );

    if (adj.direction === LEDGER_DIRECTIONS.CREDIT) {
      const customerRefunds = await CustomerRefundModel.find({
        shopId,
        customerId: adj.customerId,
      })
        .select('sourceCreditType sourceCreditId amountPaise sourceAllocations')
        .session(session ?? null)
        .lean();
      const hasRefunds = customerRefunds.some((rf) =>
        getRefundSourceAllocations(rf).some(
          (sa) =>
            sa.sourceCreditType === ALLOCATION_CREDIT_SOURCE_TYPES.CREDIT_ADJUSTMENT &&
            sa.sourceCreditId === String(adj._id)
        )
      );
      if (hasRefunds) {
        throw new AppError(
          409,
          'ADJUSTMENT_HAS_REFUNDS',
          'Cannot reverse a credit adjustment that has already been refunded.'
        );
      }
    }

    const now = new Date();
    const revReason = input.reason.trim();
    adj.status = ADJUSTMENT_STATUS.REVERSED;
    adj.reversedBy = new mongoose.Types.ObjectId(String(actorUserId));
    adj.reversedAt = now;
    adj.reversalReason = revReason;
    adj.version += 1;
    await adj.save(session ? { session } : undefined);

    // Reverse any active allocations referencing this adjustment as source or target
    if (adj.direction === LEDGER_DIRECTIONS.CREDIT) {
      await PaymentAllocationModel.updateMany(
        {
          shopId,
          creditSourceType: ALLOCATION_CREDIT_SOURCE_TYPES.CREDIT_ADJUSTMENT,
          creditSourceId: adj._id,
          allocationStatus: ALLOCATION_STATUS.ACTIVE,
        },
        {
          $set: {
            allocationStatus: ALLOCATION_STATUS.REVERSED,
            reversedAt: now,
            reversedBy: actorUserId,
            reversalReason: `Adjustment reversed: ${revReason}`,
          },
        },
        session ? { session } : undefined
      );
    } else {
      await PaymentAllocationModel.updateMany(
        {
          shopId,
          targetType: ALLOCATION_TARGET_TYPES.DEBIT_ADJUSTMENT,
          targetId: adj._id,
          allocationStatus: ALLOCATION_STATUS.ACTIVE,
        },
        {
          $set: {
            allocationStatus: ALLOCATION_STATUS.REVERSED,
            reversedAt: now,
            reversedBy: actorUserId,
            reversalReason: `Debit adjustment reversed: ${revReason}`,
          },
        },
        session ? { session } : undefined
      );
    }

    const origEntry = await CustomerLedgerEntryModel.findOne({
      shopId,
      sourceType: LEDGER_SOURCE_TYPES.ADJUSTMENT,
      sourceId: adj._id,
    })
      .session(session ?? null)
      .lean();

    const opposingDirection =
      adj.direction === LEDGER_DIRECTIONS.DEBIT
        ? LEDGER_DIRECTIONS.CREDIT
        : LEDGER_DIRECTIONS.DEBIT;

    const entryNumber = await allocateFinancialNumber({
      shopId,
      kind: 'LEDGER_ENTRY',
      monthTag: todayIst.slice(0, 7),
      session,
    });

    await CustomerLedgerEntryModel.create(
      [
        {
          shopId,
          customerId: adj.customerId,
          entryNumber,
          entryType: LEDGER_ENTRY_TYPES.ADJUSTMENT_REVERSAL,
          direction: opposingDirection,
          amountPaise: adj.amountPaise,
          currency: adj.currency,
          businessDate: todayIst,
          postedAt: now,
          sourceType: LEDGER_SOURCE_TYPES.ADJUSTMENT,
          sourceId: adj._id,
          relatedInvoiceId: adj.relatedInvoiceId ?? null,
          description: `Reversed adjustment ${adj.adjustmentNumber}: ${revReason}`,
          reversalOfEntryId: origEntry?._id ?? null,
          operationId: input.operationId?.trim() || null,
          createdBy: actorUserId,
        },
      ],
      session ? { session } : undefined
    );

    const accountAfter = await reconcileCustomerAccountBalanceCache(
      shopId,
      adj.customerId,
      session
    );

    await recordFinancialAuditEvent({
      shopId,
      actorUserId,
      actorRole,
      customerId: adj.customerId,
      entityType: 'FinancialAdjustment',
      entityId: String(adj._id),
      eventType: FINANCIAL_AUDIT_EVENT_TYPES.FINANCIAL_ADJUSTMENT_REVERSED,
      operationId: input.operationId?.trim() || null,
      businessDate: todayIst,
      previousValues: { status: ADJUSTMENT_STATUS.POSTED },
      newValues: {
        status: ADJUSTMENT_STATUS.REVERSED,
        adjustmentNumber: adj.adjustmentNumber,
      },
      reason: revReason,
      session,
    });

    const result = {
      adjustment: adj.toJSON(),
      customerNetBalancePaise: accountAfter.netBalancePaise,
    };

    if (input.operationId && payloadHash) {
      await saveFinancialIdempotentResponse({
        shopId,
        actorUserId,
        operationType: 'REVERSE_ADJUSTMENT',
        idempotencyKey: input.operationId,
        payloadHash,
        responseBody: result,
        session,
      });
    }

    return result;
  });
}

export async function createCustomerRefund(
  shopId: Types.ObjectId | string,
  actorUserId: Types.ObjectId | string,
  actorRole: UserRole,
  input: {
    customerId: string;
    amountPaise: number;
    refundDate?: string;
    refundMethod: PaymentMethod;
    referenceNumber?: string | null;
    reason: string;
    sourceCreditType?: AllocationCreditSourceType;
    sourceCreditId?: string;
    operationId: string;
  }
) {
  assertSafePositivePaise(
    input.amountPaise,
    MAX_FINANCIAL_TRANSACTION_PAISE,
    'Refund amount'
  );
  const todayIst = getIstBusinessDateString();
  const refundDate = input.refundDate?.trim() || todayIst;
  if (!isValidBusinessDateString(refundDate) || refundDate > todayIst) {
    throw new AppError(
      400,
      'INVALID_REFUND_DATE',
      'Refund date must be a valid non-future YYYY-MM-DD business date.'
    );
  }

  return runFinancialTransaction(async (session) => {
    const replay = await checkFinancialIdempotentReplay<Record<string, unknown>>({
      shopId,
      actorUserId,
      operationType: 'CREATE_REFUND',
      idempotencyKey: input.operationId,
      payload: {
        customerId: input.customerId,
        amountPaise: input.amountPaise,
        refundDate,
        refundMethod: input.refundMethod,
        sourceCreditType: input.sourceCreditType ?? null,
        sourceCreditId: input.sourceCreditId ?? null,
      },
      session,
    });
    if (replay.replayed) return replay.response;

    await lockCustomerFinance(shopId, input.customerId, session);

    const shop = await ShopModel.findById(shopId).session(session ?? null).lean();
    if (!shop) {
      throw new AppError(404, 'SHOP_NOT_FOUND', 'Shop not found.');
    }

    const customer = await CustomerModel.findOne({
      _id: input.customerId,
      shopId,
    })
      .session(session ?? null)
      .lean();
    if (!customer) {
      throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer not found.');
    }
    assertCustomerOpeningBalanceInitialized(customer);

    await assertBillingPeriodOpenForMonth(
      shopId,
      refundDate.slice(0, 7),
      session,
      'record refunds in a closed billing period'
    );

    const accountBefore = await computeAuthoritativeCustomerAccount(
      shopId,
      customer._id,
      session
    );

    if (accountBefore.unappliedAdvancePaise < input.amountPaise) {
      throw new AppError(
        409,
        'INSUFFICIENT_UNAPPLIED_ADVANCE',
        `Customer only has ₹${(accountBefore.unappliedAdvancePaise / 100).toFixed(2)} of unapplied credit.`
      );
    }

    const matchingSources = accountBefore.creditSources.filter(
      (s) =>
        (!input.sourceCreditType || s.creditSourceType === input.sourceCreditType) &&
        (!input.sourceCreditId || s.creditSourceId === input.sourceCreditId)
    );

    const refundableSources = matchingSources.filter((s) => s.isRefundable && s.availableAmountPaise > 0);
    const totalMatchingAvailable = matchingSources.reduce(
      (sum, s) => sum + s.availableAmountPaise,
      0
    );
    const totalRefundableAvailable = refundableSources.reduce(
      (sum, s) => sum + s.availableAmountPaise,
      0
    );

    if (
      totalMatchingAvailable >= input.amountPaise &&
      totalRefundableAvailable < input.amountPaise
    ) {
      throw new AppError(
        409,
        'NON_REFUNDABLE_CREDIT_CANNOT_BE_REFUNDED',
        'Promotional or non-refundable credit adjustments cannot be refunded as cash unless explicitly marked refundable.'
      );
    }

    if (totalRefundableAvailable < input.amountPaise) {
      throw new AppError(
        409,
        'REFUND_SOURCE_CAPACITY_EXCEEDED',
        `Selected refundable advance credit sources only have ₹${(totalRefundableAvailable / 100).toFixed(2)} available.`
      );
    }

    const sourceAllocations: Array<{
      sourceCreditType: AllocationCreditSourceType;
      sourceCreditId: Types.ObjectId;
      amountPaise: number;
    }> = [];
    const sourceCreditsSnapshot: Array<{
      sourceCreditType: AllocationCreditSourceType;
      sourceCreditId: string;
      sourceLabel: string;
      sourceBusinessDate: string | null;
      refundedAmountPaise: number;
    }> = [];
    let remainingToRefund = input.amountPaise;
    for (const src of refundableSources) {
      if (remainingToRefund <= 0) break;
      const take = Math.min(remainingToRefund, src.availableAmountPaise);
      if (take <= 0) continue;
      sourceAllocations.push({
        sourceCreditType: src.creditSourceType,
        sourceCreditId: new mongoose.Types.ObjectId(src.creditSourceId),
        amountPaise: take,
      });
      sourceCreditsSnapshot.push({
        sourceCreditType: src.creditSourceType,
        sourceCreditId: src.creditSourceId,
        sourceLabel: src.label,
        sourceBusinessDate: src.businessDate ?? null,
        refundedAmountPaise: take,
      });
      remainingToRefund -= take;
    }

    const primarySource = sourceAllocations[0];

    const refundNumber = await allocateFinancialNumber({
      shopId,
      kind: 'REFUND',
      monthTag: refundDate.slice(0, 7),
      session,
    });

    const shopSnapshot = buildShopBrandingSnapshot(
      shop as unknown as Record<string, unknown>
    );
    const customerSnapshot = buildCustomerDocumentSnapshot(
      customer as unknown as Record<string, unknown>
    );
    const receiptSnapshot = {
      snapshotVersion: 1,
      originalUnappliedAdvanceBeforePaise: accountBefore.unappliedAdvancePaise,
      originalRefundableAdvanceBeforePaise: accountBefore.refundableAdvancePaise,
      remainingUnappliedAdvanceAfterPaise: Math.max(
        0,
        accountBefore.unappliedAdvancePaise - input.amountPaise
      ),
      remainingRefundableAdvanceAfterPaise: Math.max(
        0,
        accountBefore.refundableAdvancePaise - input.amountPaise
      ),
      sourceCredits: sourceCreditsSnapshot,
    };

    const now = new Date();
    const refundDocs = await CustomerRefundModel.create(
      [
        {
          shopId,
          customerId: customer._id,
          refundNumber,
          amountPaise: input.amountPaise,
          currency: 'INR',
          refundDate,
          refundMethod: input.refundMethod,
          referenceNumber: input.referenceNumber?.trim() || null,
          reason: input.reason.trim(),
          sourceCreditType: primarySource.sourceCreditType,
          sourceCreditId: primarySource.sourceCreditId,
          sourceAllocations,
          refundStatus: REFUND_STATUS.POSTED,
          operationId: input.operationId,
          shopSnapshot,
          customerSnapshot,
          receiptSnapshot,
          createdBy: actorUserId,
        },
      ],
      session ? { session } : undefined
    );
    const createdRefund = Array.isArray(refundDocs) ? refundDocs[0] : refundDocs;

    const entryNumber = await allocateFinancialNumber({
      shopId,
      kind: 'LEDGER_ENTRY',
      monthTag: refundDate.slice(0, 7),
      session,
    });

    await CustomerLedgerEntryModel.create(
      [
        {
          shopId,
          customerId: customer._id,
          entryNumber,
          entryType: LEDGER_ENTRY_TYPES.CUSTOMER_REFUND,
          direction: LEDGER_DIRECTIONS.DEBIT,
          amountPaise: input.amountPaise,
          currency: 'INR',
          businessDate: refundDate,
          postedAt: now,
          sourceType: LEDGER_SOURCE_TYPES.REFUND,
          sourceId: createdRefund._id,
          relatedInvoiceId: null,
          description: `Refund ${refundNumber} (${input.refundMethod}): ${input.reason.trim()}`,
          reversalOfEntryId: null,
          operationId: input.operationId,
          createdBy: actorUserId,
        },
      ],
      session ? { session } : undefined
    );

    const accountAfter = await reconcileCustomerAccountBalanceCache(
      shopId,
      customer._id,
      session
    );

    await recordFinancialAuditEvent({
      shopId,
      actorUserId,
      actorRole,
      customerId: customer._id,
      entityType: 'CustomerRefund',
      entityId: String(createdRefund._id),
      eventType: FINANCIAL_AUDIT_EVENT_TYPES.CUSTOMER_REFUND_RECORDED,
      operationId: input.operationId,
      businessDate: refundDate,
      newValues: {
        refundNumber,
        amountPaise: input.amountPaise,
        refundMethod: input.refundMethod,
        sourceCreditType: primarySource.sourceCreditType,
        sourceCreditId: String(primarySource.sourceCreditId),
        sourceAllocations: sourceAllocations.map((sa) => ({
          sourceCreditType: sa.sourceCreditType,
          sourceCreditId: String(sa.sourceCreditId),
          amountPaise: sa.amountPaise,
        })),
      },
      reason: input.reason.trim(),
      session,
    });

    const result = {
      refund: createdRefund.toJSON(),
      customerNetBalancePaise: accountAfter.netBalancePaise,
    };

    await saveFinancialIdempotentResponse({
      shopId,
      actorUserId,
      operationType: 'CREATE_REFUND',
      idempotencyKey: input.operationId,
      payloadHash: replay.payloadHash,
      responseStatusCode: 201,
      responseBody: result,
      session,
    });

    return result;
  }).then((result) => {
    const ref = result?.refund as
      | {
          _id?: unknown;
          customerId?: unknown;
          amountPaise?: number;
        }
      | undefined;
    if (ref?._id && ref?.customerId) {
      void emitCommittedBusinessEvent({
        eventId: `ref_rec:${String(ref._id)}`,
        eventType: BUSINESS_NOTIFICATION_EVENTS.REFUND_COMPLETED,
        shopId: String(shopId),
        payload: {
          refundId: String(ref._id),
          customerId: String(ref.customerId),
          amountPaise: ref.amountPaise ?? 0,
        },
      });
    }
    return result;
  });
}

export async function listCustomerRefunds(params: {
  shopId: Types.ObjectId | string;
  customerId?: string;
}) {
  const filter: Record<string, unknown> = { shopId: params.shopId };
  if (params.customerId) filter.customerId = params.customerId;
  return CustomerRefundModel.find(filter)
    .sort({ refundDate: -1, createdAt: -1 })
    .lean();
}
