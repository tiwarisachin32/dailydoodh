import mongoose, { type ClientSession, type Types } from 'mongoose';
import {
  ADJUSTMENT_STATUS,
  ALLOCATION_CREDIT_SOURCE_TYPES,
  ALLOCATION_STATUS,
  ALLOCATION_TARGET_TYPES,
  DELIVERY_BILLING_LOCK_STATUS,
  DELIVERY_ITEM_STATUS,
  FINANCIAL_AUDIT_EVENT_TYPES,
  INVOICE_PAYMENT_STATUS,
  INVOICE_STATUS,
  LEDGER_DIRECTIONS,
  LEDGER_ENTRY_TYPES,
  LEDGER_SOURCE_TYPES,
  OPENING_BALANCE_TYPES,
  PAYMENT_STATUS,
  type AllocationCreditSourceType,
  type AllocationTargetType,
  type InvoicePaymentStatus,
  type UserRole,
} from '../constants/domain.ts';
import { CustomerModel } from '../models/Customer.ts';
import { CustomerAccountBalanceModel } from '../models/CustomerAccountBalance.ts';
import { CustomerLedgerEntryModel } from '../models/CustomerLedgerEntry.ts';
import { CustomerPaymentModel } from '../models/CustomerPayment.ts';
import { CustomerRefundModel } from '../models/CustomerRefund.ts';
import { DeliveryItemModel } from '../models/DeliveryItem.ts';
import { FinancialAdjustmentModel } from '../models/FinancialAdjustment.ts';
import { InvoiceModel } from '../models/Invoice.ts';
import { PaymentAllocationModel } from '../models/PaymentAllocation.ts';
import {
  diffBusinessDays,
  getIstBusinessDateString,
  getMonthCalendarRange,
  isValidBusinessDateString,
} from '../utils/dateTime.ts';
import { AppError } from '../utils/errors.ts';
import {
  allocateFinancialNumber,
  checkFinancialIdempotentReplay,
  lockCustomerFinance,
  recordFinancialAuditEvent,
  runFinancialTransaction,
  saveFinancialIdempotentResponse,
} from './financialCoreService.ts';

export interface AuthoritativeObligation {
  targetType: AllocationTargetType;
  targetId: string;
  label: string;
  businessDate: string | null;
  dueDate: string | null;
  issueTimestampMs: number;
  originalAmountPaise: number;
  allocatedAmountPaise: number;
  remainingAmountPaise: number;
  isOverdue: boolean;
  daysOverdue: number;
}

export interface AuthoritativeCreditSource {
  creditSourceType: AllocationCreditSourceType;
  creditSourceId: string;
  label: string;
  businessDate: string;
  issueTimestampMs: number;
  originalAmountPaise: number;
  allocatedAmountPaise: number;
  refundedAmountPaise: number;
  availableAmountPaise: number;
  isRefundable: boolean;
}

export interface AuthoritativeInvoiceBalance {
  invoiceId: string;
  invoiceNumber: string | null;
  billingMonth: string;
  invoiceType: string;
  invoiceStatus: string;
  issueDate: string;
  dueDate: string;
  invoiceTotalPaise: number;
  allocatedAmountPaise: number;
  remainingAmountPaise: number;
  paymentStatus: InvoicePaymentStatus;
  isOverdue: boolean;
  daysOverdue: number;
}

export interface AuthoritativeCustomerAccountSnapshot {
  customerId: string;
  openingBalanceType: string;
  openingBalancePaise: number;
  openingBalanceAsOfDate: string | null;
  openingBalanceConsumed: boolean;
  openingBalanceLedgerAnomaly: boolean;
  openingDuesOriginalPaise: number;
  openingDuesRemainingPaise: number;
  openingAdvancesOriginalPaise: number;
  totalPostedInvoiceChargesPaise: number;
  totalVoidedInvoiceReversalsPaise: number;
  totalDebitAdjustmentsPaise: number;
  totalCreditAdjustmentsPaise: number;
  totalValidPaymentsPaise: number;
  totalPaymentReversalsPaise: number;
  totalRefundsPaise: number;
  totalDebitsPaise: number;
  totalCreditsPaise: number;
  netBalancePaise: number; // totalDebits - totalCredits (>0 due, <0 advance)
  outstandingInvoicesPaise: number;
  outstandingDebitAdjustmentsPaise: number;
  outstandingObligationsPaise: number;
  unappliedAdvancePaise: number;
  refundableAdvancePaise: number;
  nonRefundableCreditPaise: number;
  invariantsSatisfied: boolean;
  obligations: AuthoritativeObligation[];
  creditSources: AuthoritativeCreditSource[];
  invoiceBalances: AuthoritativeInvoiceBalance[];
  lastTransactionAt: Date | null;
}

export function getRefundSourceAllocations(refund: {
  sourceCreditType?: unknown;
  sourceCreditId?: unknown;
  amountPaise?: unknown;
  sourceAllocations?: Array<{
    sourceCreditType?: unknown;
    sourceCreditId?: unknown;
    amountPaise?: unknown;
  }> | null;
}): Array<{
  sourceCreditType: string;
  sourceCreditId: string;
  amountPaise: number;
}> {
  if (Array.isArray(refund.sourceAllocations) && refund.sourceAllocations.length > 0) {
    return refund.sourceAllocations.map((sa) => ({
      sourceCreditType: String(sa.sourceCreditType),
      sourceCreditId: String(sa.sourceCreditId),
      amountPaise: Number(sa.amountPaise ?? 0),
    }));
  }
  return [
    {
      sourceCreditType: String(refund.sourceCreditType),
      sourceCreditId: String(refund.sourceCreditId),
      amountPaise: Number(refund.amountPaise ?? 0),
    },
  ];
}

export const CUSTOMER_ACCOUNT_CUSTOMER_SELECT =
  '_id openingBalanceType openingBalancePaise openingBalanceConsumed openingBalanceAsOfDate';
export const CUSTOMER_ACCOUNT_LEDGER_SELECT =
  '_id customerId entryType direction amountPaise postedAt createdAt sourceId businessDate';
export const CUSTOMER_ACCOUNT_INVOICE_SELECT =
  '_id customerId invoiceNumber billingMonth invoiceType invoiceStatus issueDate dueDate invoiceTotalPaise postedAt createdAt';
export const CUSTOMER_ACCOUNT_ADJUSTMENT_SELECT =
  '_id customerId status direction amountPaise adjustmentNumber adjustmentKind effectiveDate isRefundableCredit createdAt';
export const CUSTOMER_ACCOUNT_PAYMENT_SELECT =
  '_id customerId paymentNumber paymentDate amountPaise paymentStatus createdAt';
export const CUSTOMER_ACCOUNT_ALLOCATION_SELECT =
  '_id customerId creditSourceType creditSourceId targetType targetId allocatedAmountPaise allocationStatus';
export const CUSTOMER_ACCOUNT_REFUND_SELECT =
  '_id customerId sourceCreditType sourceCreditId amountPaise sourceAllocations';

export interface CustomerAccountRecordInputs {
  customer: {
    _id: Types.ObjectId | string;
    openingBalanceType?: unknown;
    openingBalancePaise?: unknown;
    openingBalanceConsumed?: unknown;
    openingBalanceAsOfDate?: unknown;
  };
  ledgerEntries: Array<Record<string, unknown>>;
  invoices: Array<Record<string, unknown>>;
  adjustments: Array<Record<string, unknown>>;
  payments: Array<Record<string, unknown>>;
  allocations: Array<Record<string, unknown>>;
  refunds: Array<Record<string, unknown>>;
  todayIst?: string;
}

export function computeAuthoritativeCustomerAccountFromRecords(
  input: CustomerAccountRecordInputs
): AuthoritativeCustomerAccountSnapshot {
  const todayIst = input.todayIst ?? getIstBusinessDateString();
  const {
    customer,
    ledgerEntries,
    invoices,
    adjustments,
    payments,
    allocations,
    refunds,
  } = input;

  let totalDebitsPaise = 0;
  let totalCreditsPaise = 0;
  let openingDuesOriginalPaise = 0;
  let openingAdvancesOriginalPaise = 0;
  let totalPostedInvoiceChargesPaise = 0;
  let totalVoidedInvoiceReversalsPaise = 0;
  let totalDebitAdjustmentsPaise = 0;
  let totalCreditAdjustmentsPaise = 0;
  let totalValidPaymentsPaise = 0;
  let totalPaymentReversalsPaise = 0;
  let totalRefundsPaise = 0;
  let lastTransactionAt: Date | null = null;
  let hasOpeningLedgerEntry = false;

  for (const entry of ledgerEntries) {
    const amt = Number(entry.amountPaise ?? 0);
    if (entry.direction === LEDGER_DIRECTIONS.DEBIT) {
      totalDebitsPaise += amt;
    } else {
      totalCreditsPaise += amt;
    }
    const postedAt = entry.postedAt ? new Date(String(entry.postedAt)) : null;
    if (postedAt && (!lastTransactionAt || postedAt > lastTransactionAt)) {
      lastTransactionAt = postedAt;
    }

    switch (entry.entryType) {
      case LEDGER_ENTRY_TYPES.OPENING_DUE:
        openingDuesOriginalPaise += amt;
        hasOpeningLedgerEntry = true;
        break;
      case LEDGER_ENTRY_TYPES.OPENING_ADVANCE:
        openingAdvancesOriginalPaise += amt;
        hasOpeningLedgerEntry = true;
        break;
      case LEDGER_ENTRY_TYPES.INVOICE_POSTED:
        totalPostedInvoiceChargesPaise += amt;
        break;
      case LEDGER_ENTRY_TYPES.INVOICE_REVERSAL:
        totalVoidedInvoiceReversalsPaise += amt;
        break;
      case LEDGER_ENTRY_TYPES.DEBIT_ADJUSTMENT:
        totalDebitAdjustmentsPaise += amt;
        break;
      case LEDGER_ENTRY_TYPES.CREDIT_ADJUSTMENT:
        totalCreditAdjustmentsPaise += amt;
        break;
      case LEDGER_ENTRY_TYPES.PAYMENT_RECEIVED:
        totalValidPaymentsPaise += amt;
        break;
      case LEDGER_ENTRY_TYPES.PAYMENT_REVERSAL:
        totalPaymentReversalsPaise += amt;
        break;
      case LEDGER_ENTRY_TYPES.CUSTOMER_REFUND:
        totalRefundsPaise += amt;
        break;
      case LEDGER_ENTRY_TYPES.ADJUSTMENT_REVERSAL:
        if (entry.direction === LEDGER_DIRECTIONS.DEBIT) {
          totalCreditAdjustmentsPaise -= amt;
        } else {
          totalDebitAdjustmentsPaise -= amt;
        }
        break;
    }
  }

  const openingBalanceLedgerAnomaly =
    Boolean(customer.openingBalanceConsumed) &&
    customer.openingBalanceType !== OPENING_BALANCE_TYPES.NONE &&
    Number(customer.openingBalancePaise ?? 0) > 0 &&
    !hasOpeningLedgerEntry;

  // Map active allocations by target & by source
  const allocByTarget = new Map<string, number>();
  const allocBySource = new Map<string, number>();
  for (const al of allocations) {
    if (
      al.allocationStatus !== undefined &&
      al.allocationStatus !== ALLOCATION_STATUS.ACTIVE
    ) {
      continue;
    }
    const tKey = `${al.targetType}:${String(al.targetId)}`;
    allocByTarget.set(
      tKey,
      (allocByTarget.get(tKey) ?? 0) + Number(al.allocatedAmountPaise ?? 0)
    );
    const sKey = `${al.creditSourceType}:${String(al.creditSourceId)}`;
    allocBySource.set(
      sKey,
      (allocBySource.get(sKey) ?? 0) + Number(al.allocatedAmountPaise ?? 0)
    );
  }

  const refundBySource = new Map<string, number>();
  for (const rf of refunds) {
    for (const part of getRefundSourceAllocations(
      rf as Parameters<typeof getRefundSourceAllocations>[0]
    )) {
      const sKey = `${part.sourceCreditType}:${part.sourceCreditId}`;
      refundBySource.set(sKey, (refundBySource.get(sKey) ?? 0) + part.amountPaise);
    }
  }

  const obligations: AuthoritativeObligation[] = [];
  const invoiceBalances: AuthoritativeInvoiceBalance[] = [];

  // 1. Opening due obligation (only when posted to ledger)
  const openingDueEntries = ledgerEntries.filter(
    (e) => e.entryType === LEDGER_ENTRY_TYPES.OPENING_DUE
  );
  let openingDuesRemainingPaise = 0;
  for (const od of openingDueEntries) {
    const targetId = String(od.sourceId);
    const original = Number(od.amountPaise ?? 0);
    const allocated =
      allocByTarget.get(`${ALLOCATION_TARGET_TYPES.OPENING_DUE}:${targetId}`) ??
      0;
    const remaining = Math.max(0, original - allocated);
    openingDuesRemainingPaise += remaining;
    if (remaining > 0) {
      const dueDate =
        (customer.openingBalanceAsOfDate as string | null) ??
        (od.businessDate ? String(od.businessDate) : null);
      obligations.push({
        targetType: ALLOCATION_TARGET_TYPES.OPENING_DUE,
        targetId,
        label: 'Opening Due Balance',
        businessDate: String(od.businessDate ?? ''),
        dueDate,
        issueTimestampMs: new Date(String(od.postedAt ?? od.createdAt ?? 0)).getTime(),
        originalAmountPaise: original,
        allocatedAmountPaise: allocated,
        remainingAmountPaise: remaining,
        isOverdue: false,
        daysOverdue: 0,
      });
    }
  }

  // 2. Posted Invoices
  let outstandingInvoicesPaise = 0;
  for (const inv of invoices) {
    const invId = String(inv._id);
    const total = Number(inv.invoiceTotalPaise ?? 0);
    const status = String(inv.invoiceStatus);
    const allocated =
      allocByTarget.get(`${ALLOCATION_TARGET_TYPES.INVOICE}:${invId}`) ?? 0;

    if (status === INVOICE_STATUS.POSTED) {
      const remaining = Math.max(0, total - allocated);
      outstandingInvoicesPaise += remaining;
      const dueDate = String(inv.dueDate ?? '');
      const isOverdue =
        remaining > 0 && isValidBusinessDateString(dueDate) && dueDate < todayIst;
      const daysOverdue = isOverdue ? diffBusinessDays(todayIst, dueDate) : 0;
      const paymentStatus: InvoicePaymentStatus =
        remaining === 0
          ? INVOICE_PAYMENT_STATUS.PAID
          : allocated > 0
          ? INVOICE_PAYMENT_STATUS.PARTIALLY_PAID
          : INVOICE_PAYMENT_STATUS.UNPAID;

      invoiceBalances.push({
        invoiceId: invId,
        invoiceNumber: (inv.invoiceNumber as string | null) ?? null,
        billingMonth: String(inv.billingMonth),
        invoiceType: String(inv.invoiceType),
        invoiceStatus: status,
        issueDate: String(inv.issueDate),
        dueDate,
        invoiceTotalPaise: total,
        allocatedAmountPaise: allocated,
        remainingAmountPaise: remaining,
        paymentStatus,
        isOverdue,
        daysOverdue,
      });

      if (remaining > 0) {
        obligations.push({
          targetType: ALLOCATION_TARGET_TYPES.INVOICE,
          targetId: invId,
          label: `${inv.invoiceNumber || inv.billingMonth} (${inv.billingMonth})`,
          businessDate: String(inv.issueDate),
          dueDate,
          issueTimestampMs: new Date(String(inv.postedAt ?? inv.createdAt ?? 0)).getTime(),
          originalAmountPaise: total,
          allocatedAmountPaise: allocated,
          remainingAmountPaise: remaining,
          isOverdue,
          daysOverdue,
        });
      }
    } else {
      invoiceBalances.push({
        invoiceId: invId,
        invoiceNumber: (inv.invoiceNumber as string | null) ?? null,
        billingMonth: String(inv.billingMonth),
        invoiceType: String(inv.invoiceType),
        invoiceStatus: status,
        issueDate: String(inv.issueDate),
        dueDate: String(inv.dueDate),
        invoiceTotalPaise: total,
        allocatedAmountPaise: 0,
        remainingAmountPaise: 0,
        paymentStatus: INVOICE_PAYMENT_STATUS.UNPAID,
        isOverdue: false,
        daysOverdue: 0,
      });
    }
  }

  // 3. Posted Debit Adjustments
  let outstandingDebitAdjustmentsPaise = 0;
  for (const adj of adjustments) {
    if (
      adj.status === ADJUSTMENT_STATUS.POSTED &&
      adj.direction === LEDGER_DIRECTIONS.DEBIT
    ) {
      const adjId = String(adj._id);
      const original = Number(adj.amountPaise ?? 0);
      const allocated =
        allocByTarget.get(
          `${ALLOCATION_TARGET_TYPES.DEBIT_ADJUSTMENT}:${adjId}`
        ) ?? 0;
      const remaining = Math.max(0, original - allocated);
      outstandingDebitAdjustmentsPaise += remaining;
      if (remaining > 0) {
        obligations.push({
          targetType: ALLOCATION_TARGET_TYPES.DEBIT_ADJUSTMENT,
          targetId: adjId,
          label: `${adj.adjustmentNumber} (${adj.adjustmentKind})`,
          businessDate: String(adj.effectiveDate),
          dueDate: String(adj.effectiveDate),
          issueTimestampMs: new Date(String(adj.createdAt ?? 0)).getTime(),
          originalAmountPaise: original,
          allocatedAmountPaise: allocated,
          remainingAmountPaise: remaining,
          isOverdue: String(adj.effectiveDate) < todayIst,
          daysOverdue:
            String(adj.effectiveDate) < todayIst
              ? diffBusinessDays(todayIst, String(adj.effectiveDate))
              : 0,
        });
      }
    }
  }

  // Sort obligations chronologically by dueDate/businessDate asc, issueTimestamp asc, targetId asc
  obligations.sort((a, b) => {
    const dateA = a.dueDate ?? a.businessDate ?? '';
    const dateB = b.dueDate ?? b.businessDate ?? '';
    if (dateA !== dateB) return dateA < dateB ? -1 : 1;
    if (a.issueTimestampMs !== b.issueTimestampMs) {
      return a.issueTimestampMs - b.issueTimestampMs;
    }
    return a.targetId < b.targetId ? -1 : a.targetId > b.targetId ? 1 : 0;
  });

  // Credit sources
  const creditSources: AuthoritativeCreditSource[] = [];
  let unappliedAdvancePaise = 0;
  let refundableAdvancePaise = 0;
  let nonRefundableCreditPaise = 0;

  const openingAdvanceEntries = ledgerEntries.filter(
    (e) => e.entryType === LEDGER_ENTRY_TYPES.OPENING_ADVANCE
  );
  for (const oa of openingAdvanceEntries) {
    const sid = String(oa.sourceId);
    const key = `${ALLOCATION_CREDIT_SOURCE_TYPES.OPENING_ADVANCE}:${sid}`;
    const original = Number(oa.amountPaise ?? 0);
    const allocated = allocBySource.get(key) ?? 0;
    const refunded = refundBySource.get(key) ?? 0;
    const available = Math.max(0, original - allocated - refunded);
    unappliedAdvancePaise += available;
    refundableAdvancePaise += available;
    if (available > 0) {
      creditSources.push({
        creditSourceType: ALLOCATION_CREDIT_SOURCE_TYPES.OPENING_ADVANCE,
        creditSourceId: sid,
        label: 'Opening Advance Balance',
        businessDate: String(oa.businessDate ?? ''),
        issueTimestampMs: new Date(String(oa.postedAt ?? oa.createdAt ?? 0)).getTime(),
        originalAmountPaise: original,
        allocatedAmountPaise: allocated,
        refundedAmountPaise: refunded,
        availableAmountPaise: available,
        isRefundable: true,
      });
    }
  }

  for (const pay of payments) {
    if (pay.paymentStatus !== PAYMENT_STATUS.POSTED) continue;
    const pid = String(pay._id);
    const key = `${ALLOCATION_CREDIT_SOURCE_TYPES.PAYMENT}:${pid}`;
    const original = Number(pay.amountPaise ?? 0);
    const allocated = allocBySource.get(key) ?? 0;
    const refunded = refundBySource.get(key) ?? 0;
    const available = Math.max(0, original - allocated - refunded);
    unappliedAdvancePaise += available;
    refundableAdvancePaise += available;
    if (available > 0) {
      creditSources.push({
        creditSourceType: ALLOCATION_CREDIT_SOURCE_TYPES.PAYMENT,
        creditSourceId: pid,
        label: String(pay.paymentNumber),
        businessDate: String(pay.paymentDate),
        issueTimestampMs: new Date(String(pay.createdAt ?? 0)).getTime(),
        originalAmountPaise: original,
        allocatedAmountPaise: allocated,
        refundedAmountPaise: refunded,
        availableAmountPaise: available,
        isRefundable: true,
      });
    }
  }

  for (const adj of adjustments) {
    if (
      adj.status !== ADJUSTMENT_STATUS.POSTED ||
      adj.direction !== LEDGER_DIRECTIONS.CREDIT
    ) {
      continue;
    }
    const aid = String(adj._id);
    const key = `${ALLOCATION_CREDIT_SOURCE_TYPES.CREDIT_ADJUSTMENT}:${aid}`;
    const original = Number(adj.amountPaise ?? 0);
    const allocated = allocBySource.get(key) ?? 0;
    const refunded = refundBySource.get(key) ?? 0;
    const available = Math.max(0, original - allocated - refunded);
    const isRefundable =
      typeof adj.isRefundableCredit === 'boolean'
        ? adj.isRefundableCredit
        : adj.adjustmentKind !== 'PROMOTIONAL_CREDIT' &&
          adj.adjustmentKind !== 'DISCOUNT';
    unappliedAdvancePaise += available;
    if (isRefundable) {
      refundableAdvancePaise += available;
    } else {
      nonRefundableCreditPaise += available;
    }
    if (available > 0) {
      creditSources.push({
        creditSourceType: ALLOCATION_CREDIT_SOURCE_TYPES.CREDIT_ADJUSTMENT,
        creditSourceId: aid,
        label: `${adj.adjustmentNumber} (${adj.adjustmentKind})`,
        businessDate: String(adj.effectiveDate),
        issueTimestampMs: new Date(String(adj.createdAt ?? 0)).getTime(),
        originalAmountPaise: original,
        allocatedAmountPaise: allocated,
        refundedAmountPaise: refunded,
        availableAmountPaise: available,
        isRefundable,
      });
    }
  }

  creditSources.sort((a, b) => {
    if (a.businessDate !== b.businessDate) {
      return a.businessDate < b.businessDate ? -1 : 1;
    }
    if (a.issueTimestampMs !== b.issueTimestampMs) {
      return a.issueTimestampMs - b.issueTimestampMs;
    }
    return a.creditSourceId < b.creditSourceId ? -1 : 1;
  });

  const netBalancePaise = totalDebitsPaise - totalCreditsPaise;
  const outstandingObligationsPaise =
    openingDuesRemainingPaise +
    outstandingInvoicesPaise +
    outstandingDebitAdjustmentsPaise;
  const invariantsSatisfied =
    outstandingObligationsPaise - unappliedAdvancePaise === netBalancePaise;

  return {
    customerId: String(customer._id),
    openingBalanceType: String(customer.openingBalanceType),
    openingBalancePaise: Number(customer.openingBalancePaise ?? 0),
    openingBalanceAsOfDate: (customer.openingBalanceAsOfDate as string | null) ?? null,
    openingBalanceConsumed: Boolean(customer.openingBalanceConsumed),
    openingBalanceLedgerAnomaly,
    openingDuesOriginalPaise,
    openingDuesRemainingPaise,
    openingAdvancesOriginalPaise,
    totalPostedInvoiceChargesPaise,
    totalVoidedInvoiceReversalsPaise,
    totalDebitAdjustmentsPaise,
    totalCreditAdjustmentsPaise,
    totalValidPaymentsPaise,
    totalPaymentReversalsPaise,
    totalRefundsPaise,
    totalDebitsPaise,
    totalCreditsPaise,
    netBalancePaise,
    outstandingInvoicesPaise,
    outstandingDebitAdjustmentsPaise,
    outstandingObligationsPaise,
    unappliedAdvancePaise,
    refundableAdvancePaise,
    nonRefundableCreditPaise,
    invariantsSatisfied,
    obligations,
    creditSources,
    invoiceBalances,
    lastTransactionAt,
  };
}

const ACCOUNT_BATCH_CUSTOMER_LIMIT = 250;

function extractCustomerIdString(rawId: unknown): string | null {
  if (rawId === null || rawId === undefined) return null;
  if (typeof rawId === 'object' && '_id' in rawId) {
    return String((rawId as { _id: unknown })._id);
  }
  return String(rawId);
}

function groupRecordsByCustomerId(
  records: Array<Record<string, unknown>>,
  expectedShopId: Types.ObjectId | string
): Map<string, Array<Record<string, unknown>>> {
  const expectedShopStr = String(expectedShopId);
  const grouped = new Map<string, Array<Record<string, unknown>>>();
  for (const rec of records) {
    if (rec.shopId !== undefined && String(rec.shopId) !== expectedShopStr) {
      continue;
    }
    const cid = extractCustomerIdString(rec.customerId);
    if (!cid) continue;
    const list = grouped.get(cid);
    if (list) {
      list.push(rec);
    } else {
      grouped.set(cid, [rec]);
    }
  }
  return grouped;
}

export async function computeAuthoritativeCustomerAccountsForShop(
  shopId: Types.ObjectId | string,
  options?: {
    session?: ClientSession;
    preloaded?: {
      customers?: Array<Record<string, unknown> & { _id: Types.ObjectId | string }>;
      ledgerEntries?: Array<Record<string, unknown>>;
      invoices?: Array<Record<string, unknown>>;
      adjustments?: Array<Record<string, unknown>>;
      payments?: Array<Record<string, unknown>>;
      allocations?: Array<Record<string, unknown>>;
      refunds?: Array<Record<string, unknown>>;
    };
  }
): Promise<Map<string, AuthoritativeCustomerAccountSnapshot>> {
  const todayIst = getIstBusinessDateString();
  const session = options?.session;
  const preloaded = options?.preloaded;
  const expectedShopStr = String(shopId);

  let customers = preloaded?.customers ?? null;
  let ledgerEntries = preloaded?.ledgerEntries ?? null;
  let invoices = preloaded?.invoices ?? null;
  let adjustments = preloaded?.adjustments ?? null;
  let payments = preloaded?.payments ?? null;
  let allocations = preloaded?.allocations ?? null;
  let refunds = preloaded?.refunds ?? null;

  const hasPreloadedFinanceCollections = Boolean(
    ledgerEntries ||
      invoices ||
      adjustments ||
      payments ||
      allocations ||
      refunds
  );

  if (!customers) {
    customers = (await CustomerModel.find({ shopId })
      .select(CUSTOMER_ACCOUNT_CUSTOMER_SELECT)
      .session(session ?? null)
      .lean()) as unknown as typeof customers;
  }

  const scopedCustomers = (customers ?? []).filter(
    (c) => c.shopId === undefined || String(c.shopId) === expectedShopStr
  );

  if (scopedCustomers.length === 0) {
    return new Map<string, AuthoritativeCustomerAccountSnapshot>();
  }

  const snapshots = new Map<string, AuthoritativeCustomerAccountSnapshot>();

  // For very large shops without preloaded collections, fetch in bounded customer chunks
  // to cap Node heap memory while keeping small/medium shops (<=250 customers) at O(1) 7 queries.
  if (
    !hasPreloadedFinanceCollections &&
    scopedCustomers.length > ACCOUNT_BATCH_CUSTOMER_LIMIT
  ) {
    for (let i = 0; i < scopedCustomers.length; i += ACCOUNT_BATCH_CUSTOMER_LIMIT) {
      const custChunk = scopedCustomers.slice(i, i + ACCOUNT_BATCH_CUSTOMER_LIMIT);
      const custIds = custChunk.map((c) => c._id);

      let chunkLedger: Array<Record<string, unknown>>;
      let chunkInvoices: Array<Record<string, unknown>>;
      let chunkAdj: Array<Record<string, unknown>>;
      let chunkPayments: Array<Record<string, unknown>>;
      let chunkAlloc: Array<Record<string, unknown>>;
      let chunkRefunds: Array<Record<string, unknown>>;

      if (session) {
        chunkLedger = (await CustomerLedgerEntryModel.find({
          shopId,
          customerId: { $in: custIds },
        })
          .select(CUSTOMER_ACCOUNT_LEDGER_SELECT)
          .sort({ businessDate: 1, postedAt: 1, _id: 1 })
          .session(session)
          .lean()) as unknown as Array<Record<string, unknown>>;
        chunkInvoices = (await InvoiceModel.find({
          shopId,
          customerId: { $in: custIds },
        })
          .select(CUSTOMER_ACCOUNT_INVOICE_SELECT)
          .sort({ issueDate: 1, _id: 1 })
          .session(session)
          .lean()) as unknown as Array<Record<string, unknown>>;
        chunkAdj = (await FinancialAdjustmentModel.find({
          shopId,
          customerId: { $in: custIds },
        })
          .select(CUSTOMER_ACCOUNT_ADJUSTMENT_SELECT)
          .sort({ effectiveDate: 1, _id: 1 })
          .session(session)
          .lean()) as unknown as Array<Record<string, unknown>>;
        chunkPayments = (await CustomerPaymentModel.find({
          shopId,
          customerId: { $in: custIds },
        })
          .select(CUSTOMER_ACCOUNT_PAYMENT_SELECT)
          .sort({ paymentDate: 1, _id: 1 })
          .session(session)
          .lean()) as unknown as Array<Record<string, unknown>>;
        chunkAlloc = (await PaymentAllocationModel.find({
          shopId,
          customerId: { $in: custIds },
          allocationStatus: ALLOCATION_STATUS.ACTIVE,
        })
          .select(CUSTOMER_ACCOUNT_ALLOCATION_SELECT)
          .session(session)
          .lean()) as unknown as Array<Record<string, unknown>>;
        chunkRefunds = (await CustomerRefundModel.find({
          shopId,
          customerId: { $in: custIds },
        })
          .select(CUSTOMER_ACCOUNT_REFUND_SELECT)
          .session(session)
          .lean()) as unknown as Array<Record<string, unknown>>;
      } else {
        const [led, inv, adj, pay, alloc, ref] = await Promise.all([
          CustomerLedgerEntryModel.find({ shopId, customerId: { $in: custIds } })
            .select(CUSTOMER_ACCOUNT_LEDGER_SELECT)
            .sort({ businessDate: 1, postedAt: 1, _id: 1 })
            .lean(),
          InvoiceModel.find({ shopId, customerId: { $in: custIds } })
            .select(CUSTOMER_ACCOUNT_INVOICE_SELECT)
            .sort({ issueDate: 1, _id: 1 })
            .lean(),
          FinancialAdjustmentModel.find({ shopId, customerId: { $in: custIds } })
            .select(CUSTOMER_ACCOUNT_ADJUSTMENT_SELECT)
            .sort({ effectiveDate: 1, _id: 1 })
            .lean(),
          CustomerPaymentModel.find({ shopId, customerId: { $in: custIds } })
            .select(CUSTOMER_ACCOUNT_PAYMENT_SELECT)
            .sort({ paymentDate: 1, _id: 1 })
            .lean(),
          PaymentAllocationModel.find({
            shopId,
            customerId: { $in: custIds },
            allocationStatus: ALLOCATION_STATUS.ACTIVE,
          })
            .select(CUSTOMER_ACCOUNT_ALLOCATION_SELECT)
            .lean(),
          CustomerRefundModel.find({ shopId, customerId: { $in: custIds } })
            .select(CUSTOMER_ACCOUNT_REFUND_SELECT)
            .lean(),
        ]);
        chunkLedger = led as unknown as Array<Record<string, unknown>>;
        chunkInvoices = inv as unknown as Array<Record<string, unknown>>;
        chunkAdj = adj as unknown as Array<Record<string, unknown>>;
        chunkPayments = pay as unknown as Array<Record<string, unknown>>;
        chunkAlloc = alloc as unknown as Array<Record<string, unknown>>;
        chunkRefunds = ref as unknown as Array<Record<string, unknown>>;
      }

      const ledgerByCust = groupRecordsByCustomerId(chunkLedger, shopId);
      const invoicesByCust = groupRecordsByCustomerId(chunkInvoices, shopId);
      const adjByCust = groupRecordsByCustomerId(chunkAdj, shopId);
      const payByCust = groupRecordsByCustomerId(chunkPayments, shopId);
      const allocByCust = groupRecordsByCustomerId(chunkAlloc, shopId);
      const refundByCust = groupRecordsByCustomerId(chunkRefunds, shopId);

      for (const cust of custChunk) {
        const cid = String(cust._id);
        snapshots.set(
          cid,
          computeAuthoritativeCustomerAccountFromRecords({
            customer: cust,
            ledgerEntries: ledgerByCust.get(cid) ?? [],
            invoices: invoicesByCust.get(cid) ?? [],
            adjustments: adjByCust.get(cid) ?? [],
            payments: payByCust.get(cid) ?? [],
            allocations: allocByCust.get(cid) ?? [],
            refunds: refundByCust.get(cid) ?? [],
            todayIst,
          })
        );
      }
    }

    return snapshots;
  }

  if (session) {
    if (!ledgerEntries) {
      ledgerEntries = (await CustomerLedgerEntryModel.find({ shopId })
        .select(CUSTOMER_ACCOUNT_LEDGER_SELECT)
        .sort({ businessDate: 1, postedAt: 1, _id: 1 })
        .session(session)
        .lean()) as unknown as typeof ledgerEntries;
    }
    if (!invoices) {
      invoices = (await InvoiceModel.find({ shopId })
        .select(CUSTOMER_ACCOUNT_INVOICE_SELECT)
        .sort({ issueDate: 1, _id: 1 })
        .session(session)
        .lean()) as unknown as typeof invoices;
    }
    if (!adjustments) {
      adjustments = (await FinancialAdjustmentModel.find({ shopId })
        .select(CUSTOMER_ACCOUNT_ADJUSTMENT_SELECT)
        .sort({ effectiveDate: 1, _id: 1 })
        .session(session)
        .lean()) as unknown as typeof adjustments;
    }
    if (!payments) {
      payments = (await CustomerPaymentModel.find({ shopId })
        .select(CUSTOMER_ACCOUNT_PAYMENT_SELECT)
        .sort({ paymentDate: 1, _id: 1 })
        .session(session)
        .lean()) as unknown as typeof payments;
    }
    if (!allocations) {
      allocations = (await PaymentAllocationModel.find({
        shopId,
        allocationStatus: ALLOCATION_STATUS.ACTIVE,
      })
        .select(CUSTOMER_ACCOUNT_ALLOCATION_SELECT)
        .session(session)
        .lean()) as unknown as typeof allocations;
    }
    if (!refunds) {
      refunds = (await CustomerRefundModel.find({ shopId })
        .select(CUSTOMER_ACCOUNT_REFUND_SELECT)
        .session(session)
        .lean()) as unknown as typeof refunds;
    }
  } else {
    const [
      fetchedLedger,
      fetchedInvoices,
      fetchedAdj,
      fetchedPayments,
      fetchedAlloc,
      fetchedRefunds,
    ] = await Promise.all([
      ledgerEntries
        ? Promise.resolve(ledgerEntries)
        : CustomerLedgerEntryModel.find({ shopId })
            .select(CUSTOMER_ACCOUNT_LEDGER_SELECT)
            .sort({ businessDate: 1, postedAt: 1, _id: 1 })
            .lean(),
      invoices
        ? Promise.resolve(invoices)
        : InvoiceModel.find({ shopId })
            .select(CUSTOMER_ACCOUNT_INVOICE_SELECT)
            .sort({ issueDate: 1, _id: 1 })
            .lean(),
      adjustments
        ? Promise.resolve(adjustments)
        : FinancialAdjustmentModel.find({ shopId })
            .select(CUSTOMER_ACCOUNT_ADJUSTMENT_SELECT)
            .sort({ effectiveDate: 1, _id: 1 })
            .lean(),
      payments
        ? Promise.resolve(payments)
        : CustomerPaymentModel.find({ shopId })
            .select(CUSTOMER_ACCOUNT_PAYMENT_SELECT)
            .sort({ paymentDate: 1, _id: 1 })
            .lean(),
      allocations
        ? Promise.resolve(allocations)
        : PaymentAllocationModel.find({
            shopId,
            allocationStatus: ALLOCATION_STATUS.ACTIVE,
          })
            .select(CUSTOMER_ACCOUNT_ALLOCATION_SELECT)
            .lean(),
      refunds
        ? Promise.resolve(refunds)
        : CustomerRefundModel.find({ shopId })
            .select(CUSTOMER_ACCOUNT_REFUND_SELECT)
            .lean(),
    ]);
    ledgerEntries = fetchedLedger as unknown as typeof ledgerEntries;
    invoices = fetchedInvoices as unknown as typeof invoices;
    adjustments = fetchedAdj as unknown as typeof adjustments;
    payments = fetchedPayments as unknown as typeof payments;
    allocations = fetchedAlloc as unknown as typeof allocations;
    refunds = fetchedRefunds as unknown as typeof refunds;
  }

  const ledgerByCust = groupRecordsByCustomerId(ledgerEntries ?? [], shopId);
  const invoicesByCust = groupRecordsByCustomerId(invoices ?? [], shopId);
  const adjByCust = groupRecordsByCustomerId(adjustments ?? [], shopId);
  const payByCust = groupRecordsByCustomerId(payments ?? [], shopId);
  const allocByCust = groupRecordsByCustomerId(allocations ?? [], shopId);
  const refundByCust = groupRecordsByCustomerId(refunds ?? [], shopId);

  for (const cust of scopedCustomers) {
    const cid = String(cust._id);
    snapshots.set(
      cid,
      computeAuthoritativeCustomerAccountFromRecords({
        customer: cust,
        ledgerEntries: ledgerByCust.get(cid) ?? [],
        invoices: invoicesByCust.get(cid) ?? [],
        adjustments: adjByCust.get(cid) ?? [],
        payments: payByCust.get(cid) ?? [],
        allocations: allocByCust.get(cid) ?? [],
        refunds: refundByCust.get(cid) ?? [],
        todayIst,
      })
    );
  }

  return snapshots;
}

export async function computeAuthoritativeCustomerAccount(
  shopId: Types.ObjectId | string,
  customerId: Types.ObjectId | string,
  session?: ClientSession
): Promise<AuthoritativeCustomerAccountSnapshot> {
  const todayIst = getIstBusinessDateString();

  // Sequential queries when inside MongoDB ClientSession
  let customer: {
    _id: Types.ObjectId;
    openingBalanceType?: unknown;
    openingBalancePaise?: unknown;
    openingBalanceConsumed?: unknown;
    openingBalanceAsOfDate?: unknown;
  } | null = null;
  let ledgerEntries: Array<Record<string, unknown>> = [];
  let invoices: Array<Record<string, unknown>> = [];
  let adjustments: Array<Record<string, unknown>> = [];
  let payments: Array<Record<string, unknown>> = [];
  let allocations: Array<Record<string, unknown>> = [];
  let refunds: Array<Record<string, unknown>> = [];

  if (session) {
    customer = (await CustomerModel.findOne({ _id: customerId, shopId })
      .select(CUSTOMER_ACCOUNT_CUSTOMER_SELECT)
      .session(session)
      .lean()) as typeof customer;
    if (!customer) {
      throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer not found.');
    }
    ledgerEntries = (await CustomerLedgerEntryModel.find({ shopId, customerId })
      .select(CUSTOMER_ACCOUNT_LEDGER_SELECT)
      .sort({ businessDate: 1, postedAt: 1, _id: 1 })
      .session(session)
      .lean()) as unknown as Array<Record<string, unknown>>;
    invoices = (await InvoiceModel.find({ shopId, customerId })
      .select(CUSTOMER_ACCOUNT_INVOICE_SELECT)
      .sort({ issueDate: 1, _id: 1 })
      .session(session)
      .lean()) as unknown as Array<Record<string, unknown>>;
    adjustments = (await FinancialAdjustmentModel.find({ shopId, customerId })
      .select(CUSTOMER_ACCOUNT_ADJUSTMENT_SELECT)
      .sort({ effectiveDate: 1, _id: 1 })
      .session(session)
      .lean()) as unknown as Array<Record<string, unknown>>;
    payments = (await CustomerPaymentModel.find({ shopId, customerId })
      .select(CUSTOMER_ACCOUNT_PAYMENT_SELECT)
      .sort({ paymentDate: 1, _id: 1 })
      .session(session)
      .lean()) as unknown as Array<Record<string, unknown>>;
    allocations = (await PaymentAllocationModel.find({
      shopId,
      customerId,
      allocationStatus: ALLOCATION_STATUS.ACTIVE,
    })
      .select(CUSTOMER_ACCOUNT_ALLOCATION_SELECT)
      .session(session)
      .lean()) as unknown as Array<Record<string, unknown>>;
    refunds = (await CustomerRefundModel.find({ shopId, customerId })
      .select(CUSTOMER_ACCOUNT_REFUND_SELECT)
      .session(session)
      .lean()) as unknown as Array<Record<string, unknown>>;
  } else {
    const [cust, led, inv, adj, pay, alloc, ref] = await Promise.all([
      CustomerModel.findOne({ _id: customerId, shopId })
        .select(CUSTOMER_ACCOUNT_CUSTOMER_SELECT)
        .lean(),
      CustomerLedgerEntryModel.find({ shopId, customerId })
        .select(CUSTOMER_ACCOUNT_LEDGER_SELECT)
        .sort({ businessDate: 1, postedAt: 1, _id: 1 })
        .lean(),
      InvoiceModel.find({ shopId, customerId })
        .select(CUSTOMER_ACCOUNT_INVOICE_SELECT)
        .sort({ issueDate: 1, _id: 1 })
        .lean(),
      FinancialAdjustmentModel.find({ shopId, customerId })
        .select(CUSTOMER_ACCOUNT_ADJUSTMENT_SELECT)
        .sort({ effectiveDate: 1, _id: 1 })
        .lean(),
      CustomerPaymentModel.find({ shopId, customerId })
        .select(CUSTOMER_ACCOUNT_PAYMENT_SELECT)
        .sort({ paymentDate: 1, _id: 1 })
        .lean(),
      PaymentAllocationModel.find({
        shopId,
        customerId,
        allocationStatus: ALLOCATION_STATUS.ACTIVE,
      })
        .select(CUSTOMER_ACCOUNT_ALLOCATION_SELECT)
        .lean(),
      CustomerRefundModel.find({ shopId, customerId })
        .select(CUSTOMER_ACCOUNT_REFUND_SELECT)
        .lean(),
    ]);
    if (!cust) {
      throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer not found.');
    }
    customer = cust as unknown as typeof customer;
    ledgerEntries = led as unknown as Array<Record<string, unknown>>;
    invoices = inv as unknown as Array<Record<string, unknown>>;
    adjustments = adj as unknown as Array<Record<string, unknown>>;
    payments = pay as unknown as Array<Record<string, unknown>>;
    allocations = alloc as unknown as Array<Record<string, unknown>>;
    refunds = ref as unknown as Array<Record<string, unknown>>;
  }

  return computeAuthoritativeCustomerAccountFromRecords({
    customer: customer!,
    ledgerEntries,
    invoices,
    adjustments,
    payments,
    allocations,
    refunds,
    todayIst,
  });
}

export async function reconcileCustomerAccountBalanceCache(
  shopId: Types.ObjectId | string,
  customerId: Types.ObjectId | string,
  session?: ClientSession
): Promise<AuthoritativeCustomerAccountSnapshot> {
  const snapshot = await computeAuthoritativeCustomerAccount(
    shopId,
    customerId,
    session
  );

  await CustomerAccountBalanceModel.findOneAndUpdate(
    { shopId, customerId },
    {
      $set: {
        totalDebitsPaise: snapshot.totalDebitsPaise,
        totalCreditsPaise: snapshot.totalCreditsPaise,
        netBalancePaise: snapshot.netBalancePaise,
        openingDueOutstandingPaise: snapshot.openingDuesRemainingPaise,
        outstandingInvoicesPaise: snapshot.outstandingInvoicesPaise,
        outstandingDebitAdjustmentsPaise: snapshot.outstandingDebitAdjustmentsPaise,
        unappliedAdvancePaise: snapshot.unappliedAdvancePaise,
        lastTransactionAt: snapshot.lastTransactionAt,
        lastReconciledAt: new Date(),
      },
      $setOnInsert: {
        shopId,
        customerId,
        financeLockVersion: 1,
      },
    },
    { upsert: true, session: session ?? undefined }
  );

  return snapshot;
}

export async function previewOpeningBalancesMigration(
  shopId: Types.ObjectId | string
) {
  const [customers, existingOpeningEntries, preCutoverItems] = await Promise.all([
    CustomerModel.find({ shopId }).sort({ customerCode: 1 }).lean(),
    CustomerLedgerEntryModel.find({
      shopId,
      sourceType: LEDGER_SOURCE_TYPES.OPENING_BALANCE,
    }).lean(),
    DeliveryItemModel.find({
      shopId,
      status: DELIVERY_ITEM_STATUS.DELIVERED,
      billingLockStatus: { $ne: DELIVERY_BILLING_LOCK_STATUS.LOCKED },
    })
      .select('customerId deliveryDate actualAmountPaise')
      .lean(),
  ]);

  const entryByCustomer = new Map(
    existingOpeningEntries.map((e) => [String(e.customerId), e])
  );
  const deliveriesByCustomer = new Map<
    string,
    Array<{ deliveryDate: string; actualAmountPaise: number }>
  >();
  for (const item of preCutoverItems) {
    const k = String(item.customerId);
    const list = deliveriesByCustomer.get(k) ?? [];
    list.push({
      deliveryDate: item.deliveryDate,
      actualAmountPaise: item.actualAmountPaise,
    });
    deliveriesByCustomer.set(k, list);
  }

  let totalPendingDuesPaise = 0;
  let totalPendingAdvancesPaise = 0;
  let pendingDuesCount = 0;
  let pendingAdvancesCount = 0;
  let alreadyConsumedCount = 0;
  let anomalousCount = 0;
  let overlapCount = 0;

  const items = customers
    .filter((c) => c.openingBalanceType !== OPENING_BALANCE_TYPES.NONE || c.openingBalanceConsumed)
    .map((c) => {
      const cid = String(c._id);
      const ledgerEntry = entryByCustomer.get(cid) ?? null;
      const isConsumed = Boolean(c.openingBalanceConsumed);
      const isAnomaly =
        isConsumed &&
        c.openingBalanceType !== OPENING_BALANCE_TYPES.NONE &&
        c.openingBalancePaise > 0 &&
        !ledgerEntry;
      const isInvalid =
        !isConsumed &&
        c.openingBalanceType !== OPENING_BALANCE_TYPES.NONE &&
        (!Number.isInteger(c.openingBalancePaise) ||
          c.openingBalancePaise <= 0 ||
          !c.openingBalanceAsOfDate);

      const custDeliveries = deliveriesByCustomer.get(cid) ?? [];
      const overlappingPreCutover = c.openingBalanceAsOfDate
        ? custDeliveries.filter(
            (d) => d.deliveryDate < c.openingBalanceAsOfDate!
          )
        : [];
      const overlappingAmountPaise = overlappingPreCutover.reduce(
        (sum, d) => sum + Number(d.actualAmountPaise ?? 0),
        0
      );

      if (isAnomaly) anomalousCount += 1;
      if (isConsumed) alreadyConsumedCount += 1;
      if (!isConsumed && !isInvalid) {
        if (c.openingBalanceType === OPENING_BALANCE_TYPES.DUE) {
          pendingDuesCount += 1;
          totalPendingDuesPaise += c.openingBalancePaise;
        } else if (c.openingBalanceType === OPENING_BALANCE_TYPES.ADVANCE) {
          pendingAdvancesCount += 1;
          totalPendingAdvancesPaise += c.openingBalancePaise;
        }
      }
      if (overlappingPreCutover.length > 0) overlapCount += 1;

      return {
        customerId: cid,
        customerCode: c.customerCode,
        fullName: c.fullName,
        status: c.status,
        openingBalanceType: c.openingBalanceType,
        openingBalancePaise: c.openingBalancePaise,
        openingBalanceAsOfDate: c.openingBalanceAsOfDate ?? null,
        openingBalanceConsumed: isConsumed,
        hasLedgerEntry: Boolean(ledgerEntry),
        ledgerEntryNumber: ledgerEntry?.entryNumber ?? null,
        isAnomaly,
        isInvalid,
        preCutoverUnbilledDeliveriesCount: overlappingPreCutover.length,
        preCutoverUnbilledDeliveriesAmountPaise: overlappingAmountPaise,
      };
    });

  return {
    cutoverConvention:
      'Opening balance represents the customer account position at the start of openingBalanceAsOfDate. Completed deliveries strictly before that date are excluded from automatic monthly billing unless explicitly reviewed.',
    summary: {
      totalReviewedCustomers: items.length,
      pendingDuesCount,
      pendingAdvancesCount,
      totalPendingDuesPaise,
      totalPendingAdvancesPaise,
      alreadyConsumedCount,
      anomalousCount,
      overlapCount,
    },
    items,
  };
}

export async function initializeOpeningBalances(params: {
  shopId: Types.ObjectId | string;
  actorUserId: Types.ObjectId | string;
  actorRole: UserRole;
  customerIds?: string[];
  confirm: boolean;
  operationId: string;
}) {
  if (!params.confirm) {
    throw new AppError(
      400,
      'CONFIRMATION_REQUIRED',
      'Explicit confirmation is required before importing opening balances into the ledger.'
    );
  }

  const filter: Record<string, unknown> = {
    shopId: params.shopId,
    openingBalanceConsumed: false,
    openingBalanceType: {
      $in: [OPENING_BALANCE_TYPES.DUE, OPENING_BALANCE_TYPES.ADVANCE],
    },
  };
  if (params.customerIds && params.customerIds.length > 0) {
    filter._id = { $in: params.customerIds };
  }

  return runFinancialTransaction(async (session) => {
    const replay = await checkFinancialIdempotentReplay<Record<string, unknown>>({
      shopId: params.shopId,
      actorUserId: params.actorUserId,
      operationType: 'INITIALIZE_OPENING_BALANCES',
      idempotencyKey: params.operationId,
      payload: {
        customerIds: params.customerIds ? [...params.customerIds].sort() : null,
        confirm: params.confirm,
      },
      session,
    });
    if (replay.replayed) return replay.response;

    const candidates = await CustomerModel.find(filter)
      .sort({ _id: 1 })
      .session(session ?? null);

    const initialized: Array<{
      customerId: string;
      customerCode: string;
      fullName: string;
      entryType: string;
      amountPaise: number;
      entryNumber: string;
    }> = [];
    const skipped: Array<{
      customerId: string;
      customerCode: string;
      reason: string;
    }> = [];

    for (const customer of candidates) {
      await lockCustomerFinance(params.shopId, customer._id, session);

      // Re-fetch under lock
      const lockedCustomer = await CustomerModel.findOne({
        _id: customer._id,
        shopId: params.shopId,
      }).session(session ?? null);

      if (!lockedCustomer) continue;

      if (lockedCustomer.openingBalanceConsumed) {
        skipped.push({
          customerId: String(lockedCustomer._id),
          customerCode: lockedCustomer.customerCode,
          reason: 'Opening balance already consumed',
        });
        continue;
      }

      if (
        lockedCustomer.openingBalanceType === OPENING_BALANCE_TYPES.NONE ||
        !Number.isInteger(lockedCustomer.openingBalancePaise) ||
        lockedCustomer.openingBalancePaise <= 0
      ) {
        skipped.push({
          customerId: String(lockedCustomer._id),
          customerCode: lockedCustomer.customerCode,
          reason: 'Zero or invalid opening balance amount',
        });
        continue;
      }

      const existingEntry = await CustomerLedgerEntryModel.findOne({
        shopId: params.shopId,
        sourceType: LEDGER_SOURCE_TYPES.OPENING_BALANCE,
        sourceId: lockedCustomer._id,
      })
        .session(session ?? null)
        .lean();

      if (existingEntry) {
        lockedCustomer.openingBalanceConsumed = true;
        await lockedCustomer.save(session ? { session } : undefined);
        skipped.push({
          customerId: String(lockedCustomer._id),
          customerCode: lockedCustomer.customerCode,
          reason: 'Opening balance ledger entry already exists',
        });
        continue;
      }

      const businessDate =
        lockedCustomer.openingBalanceAsOfDate ||
        lockedCustomer.customerSince ||
        getIstBusinessDateString();
      const entryType =
        lockedCustomer.openingBalanceType === OPENING_BALANCE_TYPES.DUE
          ? LEDGER_ENTRY_TYPES.OPENING_DUE
          : LEDGER_ENTRY_TYPES.OPENING_ADVANCE;
      const direction =
        lockedCustomer.openingBalanceType === OPENING_BALANCE_TYPES.DUE
          ? LEDGER_DIRECTIONS.DEBIT
          : LEDGER_DIRECTIONS.CREDIT;

      const entryNumber = await allocateFinancialNumber({
        shopId: params.shopId,
        kind: 'LEDGER_ENTRY',
        monthTag: businessDate.slice(0, 7),
        session,
      });

      const createdEntries = await CustomerLedgerEntryModel.create(
        [
          {
            shopId: params.shopId,
            customerId: lockedCustomer._id,
            entryNumber,
            entryType,
            direction,
            amountPaise: lockedCustomer.openingBalancePaise,
            currency: 'INR',
            businessDate,
            postedAt: new Date(),
            sourceType: LEDGER_SOURCE_TYPES.OPENING_BALANCE,
            sourceId: lockedCustomer._id,
            relatedInvoiceId: null,
            description:
              lockedCustomer.openingBalanceType === OPENING_BALANCE_TYPES.DUE
                ? `Opening balance due brought forward (as of ${businessDate})`
                : `Opening advance credit brought forward (as of ${businessDate})`,
            reversalOfEntryId: null,
            operationId: params.operationId,
            createdBy: params.actorUserId,
          },
        ],
        session ? { session } : undefined
      );
      const createdEntry = Array.isArray(createdEntries)
        ? createdEntries[0]
        : createdEntries;

      lockedCustomer.openingBalanceConsumed = true;
      await lockedCustomer.save(session ? { session } : undefined);

      await reconcileCustomerAccountBalanceCache(
        params.shopId,
        lockedCustomer._id,
        session
      );

      await recordFinancialAuditEvent({
        shopId: params.shopId,
        actorUserId: params.actorUserId,
        actorRole: params.actorRole,
        customerId: lockedCustomer._id,
        entityType: 'CustomerLedgerEntry',
        entityId: String(createdEntry._id),
        eventType: FINANCIAL_AUDIT_EVENT_TYPES.OPENING_BALANCE_INITIALIZED,
        operationId: params.operationId,
        businessDate,
        previousValues: { openingBalanceConsumed: false },
        newValues: {
          openingBalanceConsumed: true,
          entryNumber,
          entryType,
          amountPaise: lockedCustomer.openingBalancePaise,
        },
        reason: 'Explicit opening balance ledger initialization',
        session,
      });

      initialized.push({
        customerId: String(lockedCustomer._id),
        customerCode: lockedCustomer.customerCode,
        fullName: lockedCustomer.fullName,
        entryType,
        amountPaise: lockedCustomer.openingBalancePaise,
        entryNumber,
      });
    }

    const result = {
      initializedCount: initialized.length,
      skippedCount: skipped.length,
      initialized,
      skipped,
    };

    await saveFinancialIdempotentResponse({
      shopId: params.shopId,
      actorUserId: params.actorUserId,
      operationType: 'INITIALIZE_OPENING_BALANCES',
      idempotencyKey: params.operationId,
      payloadHash: replay.payloadHash,
      responseBody: result,
      session,
    });

    return result;
  });
}

export async function getCustomerAccountOverview(
  shopId: Types.ObjectId | string,
  customerId: string
) {
  const customer = await CustomerModel.findOne({ _id: customerId, shopId }).lean();
  if (!customer) {
    throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer not found.');
  }

  const currentMonthRange = getMonthCalendarRange(
    getIstBusinessDateString().slice(0, 7)
  );

  const [snapshot, unbilledCurrentItems, latestInvoice, latestPayment] =
    await Promise.all([
      computeAuthoritativeCustomerAccount(shopId, customerId),
      DeliveryItemModel.find({
        shopId,
        customerId,
        deliveryDate: {
          $gte: currentMonthRange.startDate,
          $lt: currentMonthRange.endDateExclusive,
        },
        status: DELIVERY_ITEM_STATUS.DELIVERED,
        billingLockStatus: { $ne: DELIVERY_BILLING_LOCK_STATUS.LOCKED },
      })
        .select('actualAmountPaise deliveredQuantityBase')
        .lean(),
      InvoiceModel.findOne({
        shopId,
        customerId,
        invoiceStatus: INVOICE_STATUS.POSTED,
      })
        .sort({ issueDate: -1, createdAt: -1 })
        .lean(),
      CustomerPaymentModel.findOne({
        shopId,
        customerId,
        paymentStatus: PAYMENT_STATUS.POSTED,
      })
        .sort({ paymentDate: -1, createdAt: -1 })
        .lean(),
    ]);

  const currentMonthUnbilledDeliveredPaise = unbilledCurrentItems.reduce(
    (sum, item) => sum + Number(item.actualAmountPaise ?? 0),
    0
  );

  return {
    customer,
    account: snapshot,
    currentMonthUnbilledDeliveredPaise,
    currentMonthUnbilledDeliveredCount: unbilledCurrentItems.length,
    latestInvoice,
    latestPayment,
  };
}

export async function getCustomerLedgerEntries(params: {
  shopId: Types.ObjectId | string;
  customerId: string;
  fromDate?: string;
  toDate?: string;
  page?: number;
  limit?: number;
}) {
  const customer = await CustomerModel.findOne({
    _id: params.customerId,
    shopId: params.shopId,
  })
    .select('_id customerCode fullName mobile openingBalanceType openingBalancePaise openingBalanceAsOfDate openingBalanceConsumed')
    .lean();
  if (!customer) {
    throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer not found.');
  }

  const allEntries = await CustomerLedgerEntryModel.find({
    shopId: params.shopId,
    customerId: params.customerId,
  })
    .sort({ businessDate: 1, postedAt: 1, _id: 1 })
    .lean();

  let runningBalance = 0;
  let openingBalanceBeforeRangePaise = 0;
  let periodDebitsPaise = 0;
  let periodCreditsPaise = 0;

  const computedRows: Array<
    Record<string, unknown> & {
      debitPaise: number;
      creditPaise: number;
      runningBalancePaise: number;
      runningBalanceLabel: string;
    }
  > = [];

  for (const entry of allEntries) {
    const debitPaise =
      entry.direction === LEDGER_DIRECTIONS.DEBIT ? entry.amountPaise : 0;
    const creditPaise =
      entry.direction === LEDGER_DIRECTIONS.CREDIT ? entry.amountPaise : 0;

    if (params.fromDate && entry.businessDate < params.fromDate) {
      openingBalanceBeforeRangePaise += debitPaise - creditPaise;
      runningBalance += debitPaise - creditPaise;
      continue;
    }
    if (params.toDate && entry.businessDate > params.toDate) {
      continue;
    }

    runningBalance += debitPaise - creditPaise;
    periodDebitsPaise += debitPaise;
    periodCreditsPaise += creditPaise;

    computedRows.push({
      ...entry,
      _id: String(entry._id),
      debitPaise,
      creditPaise,
      runningBalancePaise: runningBalance,
      runningBalanceLabel:
        runningBalance > 0
          ? 'DUE'
          : runningBalance < 0
          ? 'ADVANCE'
          : 'SETTLED',
    });
  }

  const page = Math.max(1, params.page ?? 1);
  const limit = Math.min(500, Math.max(1, params.limit ?? 100));
  const total = computedRows.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const startIdx = (page - 1) * limit;
  const paginatedRows = computedRows.slice(startIdx, startIdx + limit);

  return {
    customer,
    fromDate: params.fromDate ?? null,
    toDate: params.toDate ?? null,
    openingBalanceBeforeRangePaise,
    openingBalanceBeforeRangeLabel:
      openingBalanceBeforeRangePaise > 0
        ? 'DUE'
        : openingBalanceBeforeRangePaise < 0
        ? 'ADVANCE'
        : 'SETTLED',
    periodDebitsPaise,
    periodCreditsPaise,
    closingBalancePaise: openingBalanceBeforeRangePaise + periodDebitsPaise - periodCreditsPaise,
    items: paginatedRows,
    allFilteredItems: computedRows,
    pagination: {
      page,
      limit,
      total,
      totalPages,
    },
  };
}
