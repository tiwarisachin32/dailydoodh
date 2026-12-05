import type { ClientSession, Types } from 'mongoose';
import {
  ADJUSTMENT_STATUS,
  ALLOCATION_STATUS,
  ALLOCATION_TARGET_TYPES,
  INVOICE_LINE_TYPES,
  INVOICE_STATUS,
  LEDGER_DIRECTIONS,
  LEDGER_ENTRY_TYPES,
  LEDGER_SOURCE_TYPES,
  OPENING_BALANCE_TYPES,
  PAYMENT_STATUS,
} from '../constants/domain.ts';
import { CustomerModel } from '../models/Customer.ts';
import { CustomerAccountBalanceModel } from '../models/CustomerAccountBalance.ts';
import { CustomerLedgerEntryModel } from '../models/CustomerLedgerEntry.ts';
import { CustomerPaymentModel } from '../models/CustomerPayment.ts';
import { CustomerRefundModel } from '../models/CustomerRefund.ts';
import { FinancialAdjustmentModel } from '../models/FinancialAdjustment.ts';
import { InvoiceModel } from '../models/Invoice.ts';
import { InvoiceLineModel } from '../models/InvoiceLine.ts';
import { PaymentAllocationModel } from '../models/PaymentAllocation.ts';
import {
  addCalendarMonths,
  addDaysToBusinessDate,
  fromIstDateParts,
  getIstBusinessDateString,
  isValidBusinessDateString,
  parseBusinessDate,
} from '../utils/dateTime.ts';
import { AppError } from '../utils/errors.ts';
import {
  computeAuthoritativeCustomerAccount,
  type AuthoritativeCustomerAccountSnapshot,
} from './customerAccountService.ts';

export type StatementBalanceLabel = 'DUE' | 'ADVANCE' | 'SETTLED';

export interface StatementTransactionRow {
  _id: string;
  businessDate: string;
  postedAt: string;
  entryNumber: string;
  referenceNumber: string;
  entryType: string;
  sourceType: string;
  sourceId: string;
  relatedInvoiceId: string | null;
  description: string;
  debitPaise: number;
  creditPaise: number;
  runningBalancePaise: number;
  runningBalanceLabel: StatementBalanceLabel;
}

export interface CustomerAccountStatementSummary {
  openingBalanceBeforeRangePaise: number;
  openingBalanceBeforeRangeLabel: StatementBalanceLabel;
  postedInvoicesPaise: number;
  voidedInvoiceReversalsPaise: number;
  totalBilledPaise: number;
  paymentsReceivedPaise: number;
  paymentReversalsPaise: number;
  totalPaymentsPaise: number;
  debitAdjustmentsPaise: number;
  creditAdjustmentsPaise: number;
  adjustmentReversalsDebitPaise: number;
  adjustmentReversalsCreditPaise: number;
  totalAdjustmentsNetPaise: number;
  totalRefundsPaise: number;
  periodDebitsPaise: number;
  periodCreditsPaise: number;
  closingBalanceAtEndDatePaise: number;
  closingBalanceAtEndDateLabel: StatementBalanceLabel;
  currentAccountBalancePaise: number;
  currentAccountBalanceLabel: StatementBalanceLabel;
  currentOutstandingObligationsPaise: number;
  currentUnappliedAdvancePaise: number;
  hasActivityAfterEndDate: boolean;
  hasClosingVsCurrentDifference: boolean;
  transactionsCount: number;
}

export interface CustomerAccountStatementResult {
  customer: {
    _id: string;
    customerCode: string;
    fullName: string;
    mobile: string;
    whatsappNumber: string | null;
    addressLine1: string;
    locality: string | null;
    city: string;
    state: string;
    postalCode: string | null;
    status: string;
    customerSince: string;
    openingBalanceType: string;
    openingBalancePaise: number;
    openingBalanceAsOfDate: string | null;
    openingBalanceConsumed: boolean;
  };
  period: {
    fromDate: string;
    toDate: string;
    timeZone: 'Asia/Kolkata';
  };
  generatedAt: string;
  summary: CustomerAccountStatementSummary;
  transactions: StatementTransactionRow[];
  unmigratedOpeningBalance: {
    present: boolean;
    type: string;
    amountPaise: number;
    asOfDate: string | null;
  };
  reconciliationVerified: true;
}

export function getBalanceLabel(netPaise: number): StatementBalanceLabel {
  if (netPaise > 0) return 'DUE';
  if (netPaise < 0) return 'ADVANCE';
  return 'SETTLED';
}

export function resolveAndValidateStatementDateRange(
  rawFromDate?: string,
  rawToDate?: string
): { fromDate: string; toDate: string } {
  const fromTrimmed = typeof rawFromDate === 'string' ? rawFromDate.trim() : '';
  const toTrimmed = typeof rawToDate === 'string' ? rawToDate.trim() : '';

  if (!fromTrimmed && !toTrimmed) {
    const todayIst = getIstBusinessDateString();
    return {
      fromDate: `${todayIst.slice(0, 7)}-01`,
      toDate: todayIst,
    };
  }

  if (!fromTrimmed || !toTrimmed) {
    throw new AppError(
      400,
      'INVALID_STATEMENT_DATE_RANGE',
      'Both fromDate and toDate are required when specifying a statement period.'
    );
  }

  if (
    !isValidBusinessDateString(fromTrimmed) ||
    !isValidBusinessDateString(toTrimmed)
  ) {
    throw new AppError(
      400,
      'INVALID_STATEMENT_DATE_RANGE',
      'Statement dates must be valid calendar dates in YYYY-MM-DD format.'
    );
  }

  if (fromTrimmed > toTrimmed) {
    throw new AppError(
      400,
      'INVALID_STATEMENT_DATE_RANGE',
      'Statement start date (fromDate) must be on or before end date (toDate).'
    );
  }

  const fromParts = parseBusinessDate(fromTrimmed);
  const midDayIst = fromIstDateParts({
    year: fromParts.year,
    month: fromParts.month,
    day: fromParts.day,
    hour: 12,
    minute: 0,
    second: 0,
    millisecond: 0,
  });
  const plusTwelveMonthsIst = getIstBusinessDateString(
    addCalendarMonths(midDayIst, 12, 'Asia/Kolkata')
  );
  const maxAllowedToDate = addDaysToBusinessDate(plusTwelveMonthsIst, -1);

  if (toTrimmed > maxAllowedToDate) {
    throw new AppError(
      400,
      'STATEMENT_RANGE_TOO_LARGE',
      'Customer account statements are limited to a maximum of 12 months per request.'
    );
  }

  return {
    fromDate: fromTrimmed,
    toDate: toTrimmed,
  };
}

function sortLedgerEntriesDeterministically(
  entries: Array<Record<string, unknown>>
): Array<Record<string, unknown>> {
  return [...entries].sort((a, b) => {
    const da = String(a.businessDate ?? '');
    const db = String(b.businessDate ?? '');
    if (da !== db) return da < db ? -1 : 1;

    const ta = new Date(String(a.postedAt ?? a.createdAt ?? 0)).getTime();
    const tb = new Date(String(b.postedAt ?? b.createdAt ?? 0)).getTime();
    const safeTa = Number.isFinite(ta) ? ta : 0;
    const safeTb = Number.isFinite(tb) ? tb : 0;
    if (safeTa !== safeTb) return safeTa - safeTb;

    const ia = String(a._id ?? '');
    const ib = String(b._id ?? '');
    return ia < ib ? -1 : ia > ib ? 1 : 0;
  });
}

async function verifyCustomerStatementConsistency(params: {
  shopId: Types.ObjectId | string;
  customerId: string;
  account: AuthoritativeCustomerAccountSnapshot;
  ledgerEntries: Array<Record<string, unknown>>;
  invoices: Array<Record<string, unknown>>;
  invoiceLines: Array<Record<string, unknown>>;
  payments: Array<Record<string, unknown>>;
  adjustments: Array<Record<string, unknown>>;
  refunds: Array<Record<string, unknown>>;
  allocations: Array<Record<string, unknown>>;
  cachedBalance: Record<string, unknown> | null;
}) {
  const {
    account,
    ledgerEntries,
    invoices,
    invoiceLines,
    payments,
    adjustments,
    refunds,
    allocations,
    cachedBalance,
  } = params;

  const issues: string[] = [];

  if (!account.invariantsSatisfied) {
    issues.push(
      `Account balance equation mismatch (obligations ${account.outstandingObligationsPaise} - advance ${account.unappliedAdvancePaise} != net ${account.netBalancePaise}).`
    );
  }

  if (account.openingBalanceLedgerAnomaly) {
    issues.push(
      'Customer opening balance is marked consumed without a matching opening balance ledger entry.'
    );
  }

  if (
    cachedBalance &&
    Number(cachedBalance.netBalancePaise) !== account.netBalancePaise
  ) {
    issues.push(
      `Cached account balance (${Number(cachedBalance.netBalancePaise)}) differs from authoritative ledger (${account.netBalancePaise}).`
    );
  }

  const ledgerBySourceKey = new Map<string, Record<string, unknown>>();
  const countBySourceKey = new Map<string, number>();
  for (const le of ledgerEntries) {
    const key = `${String(le.sourceType)}:${String(le.sourceId)}:${String(le.entryType)}`;
    const next = (countBySourceKey.get(key) ?? 0) + 1;
    countBySourceKey.set(key, next);
    if (next === 2) {
      issues.push(`Duplicate ledger entry found for ${key}.`);
    }
    ledgerBySourceKey.set(key, le);
  }

  const linesByInvoice = new Map<string, Array<Record<string, unknown>>>();
  for (const ln of invoiceLines) {
    const k = String(ln.invoiceId);
    const arr = linesByInvoice.get(k) ?? [];
    arr.push(ln);
    linesByInvoice.set(k, arr);
  }

  const activeAllocByTarget = new Map<string, number>();
  const activeAllocBySource = new Map<string, number>();
  for (const al of allocations) {
    if (al.allocationStatus !== ALLOCATION_STATUS.ACTIVE) continue;
    const tk = `${String(al.targetType)}:${String(al.targetId)}`;
    activeAllocByTarget.set(
      tk,
      (activeAllocByTarget.get(tk) ?? 0) + Number(al.allocatedAmountPaise ?? 0)
    );
    const sk = `${String(al.creditSourceType)}:${String(al.creditSourceId)}`;
    activeAllocBySource.set(
      sk,
      (activeAllocBySource.get(sk) ?? 0) + Number(al.allocatedAmountPaise ?? 0)
    );
  }

  for (const inv of invoices) {
    const invId = String(inv._id);
    const invTotal = Number(inv.invoiceTotalPaise ?? 0);
    const lines = linesByInvoice.get(invId) ?? [];
    if (lines.length > 0) {
      let computed = 0;
      for (const ln of lines) {
        const amt = Number(ln.lineAmountPaise ?? 0);
        computed += ln.lineType === INVOICE_LINE_TYPES.DISCOUNT ? -amt : amt;
      }
      if (computed !== invTotal) {
        issues.push(
          `Invoice ${String(inv.invoiceNumber || invId)} line items (${computed}) do not match invoice total (${invTotal}).`
        );
      }
    }

    const allocated =
      activeAllocByTarget.get(`${ALLOCATION_TARGET_TYPES.INVOICE}:${invId}`) ?? 0;

    if (inv.invoiceStatus === INVOICE_STATUS.POSTED) {
      if (allocated > invTotal) {
        issues.push(
          `Invoice ${String(inv.invoiceNumber || invId)} is over-allocated (${allocated} > ${invTotal}).`
        );
      }
      if (invTotal > 0) {
        const le = ledgerBySourceKey.get(
          `${LEDGER_SOURCE_TYPES.INVOICE}:${invId}:${LEDGER_ENTRY_TYPES.INVOICE_POSTED}`
        );
        if (!le || Number(le.amountPaise) !== invTotal) {
          issues.push(
            `Posted invoice ${String(inv.invoiceNumber || invId)} is missing a matching INVOICE_POSTED ledger entry.`
          );
        }
      }
    } else if (inv.invoiceStatus === INVOICE_STATUS.VOIDED) {
      if (allocated > 0) {
        issues.push(
          `Voided invoice ${String(inv.invoiceNumber || invId)} still has active allocations.`
        );
      }
      if (invTotal > 0) {
        const leRev = ledgerBySourceKey.get(
          `${LEDGER_SOURCE_TYPES.INVOICE}:${invId}:${LEDGER_ENTRY_TYPES.INVOICE_REVERSAL}`
        );
        if (!leRev || Number(leRev.amountPaise) !== invTotal) {
          issues.push(
            `Voided invoice ${String(inv.invoiceNumber || invId)} is missing an INVOICE_REVERSAL ledger entry.`
          );
        }
      }
    }
  }

  for (const pay of payments) {
    const pid = String(pay._id);
    const amt = Number(pay.amountPaise ?? 0);
    const allocated = activeAllocBySource.get(`PAYMENT:${pid}`) ?? 0;

    if (pay.paymentStatus === PAYMENT_STATUS.POSTED) {
      if (allocated > amt) {
        issues.push(
          `Payment ${String(pay.paymentNumber || pid)} is over-allocated (${allocated} > ${amt}).`
        );
      }
      const le = ledgerBySourceKey.get(
        `${LEDGER_SOURCE_TYPES.PAYMENT}:${pid}:${LEDGER_ENTRY_TYPES.PAYMENT_RECEIVED}`
      );
      if (!le || Number(le.amountPaise) !== amt) {
        issues.push(
          `Payment ${String(pay.paymentNumber || pid)} is missing a matching PAYMENT_RECEIVED ledger entry.`
        );
      }
    } else if (pay.paymentStatus === PAYMENT_STATUS.REVERSED) {
      if (allocated > 0) {
        issues.push(
          `Reversed payment ${String(pay.paymentNumber || pid)} still has active allocations.`
        );
      }
      const leRev = ledgerBySourceKey.get(
        `${LEDGER_SOURCE_TYPES.PAYMENT}:${pid}:${LEDGER_ENTRY_TYPES.PAYMENT_REVERSAL}`
      );
      if (!leRev || Number(leRev.amountPaise) !== amt) {
        issues.push(
          `Reversed payment ${String(pay.paymentNumber || pid)} is missing a PAYMENT_REVERSAL ledger entry.`
        );
      }
    }
  }

  for (const adj of adjustments) {
    const aid = String(adj._id);
    const amt = Number(adj.amountPaise ?? 0);
    const postType =
      adj.direction === LEDGER_DIRECTIONS.DEBIT
        ? LEDGER_ENTRY_TYPES.DEBIT_ADJUSTMENT
        : LEDGER_ENTRY_TYPES.CREDIT_ADJUSTMENT;
    const postLe = ledgerBySourceKey.get(
      `${LEDGER_SOURCE_TYPES.ADJUSTMENT}:${aid}:${postType}`
    );
    if (!postLe || Number(postLe.amountPaise) !== amt) {
      issues.push(
        `Financial adjustment ${String(adj.adjustmentNumber || aid)} is missing its ledger entry.`
      );
    }
    if (adj.status === ADJUSTMENT_STATUS.REVERSED) {
      const revLe = ledgerBySourceKey.get(
        `${LEDGER_SOURCE_TYPES.ADJUSTMENT}:${aid}:${LEDGER_ENTRY_TYPES.ADJUSTMENT_REVERSAL}`
      );
      if (!revLe || Number(revLe.amountPaise) !== amt) {
        issues.push(
          `Reversed adjustment ${String(adj.adjustmentNumber || aid)} is missing an ADJUSTMENT_REVERSAL ledger entry.`
        );
      }
    }
  }

  for (const rf of refunds) {
    const rid = String(rf._id);
    const amt = Number(rf.amountPaise ?? 0);
    const le = ledgerBySourceKey.get(
      `${LEDGER_SOURCE_TYPES.REFUND}:${rid}:${LEDGER_ENTRY_TYPES.CUSTOMER_REFUND}`
    );
    if (!le || Number(le.amountPaise) !== amt) {
      issues.push(
        `Customer refund ${String(rf.refundNumber || rid)} is missing a matching CUSTOMER_REFUND ledger entry.`
      );
    }
  }

  if (issues.length > 0) {
    throw new AppError(
      409,
      'STATEMENT_RECONCILIATION_ERROR',
      `Unable to generate account statement due to a ledger reconciliation discrepancy: ${issues[0]}`,
      { issues }
    );
  }
}

export async function getCustomerAccountStatement(params: {
  shopId: Types.ObjectId | string;
  customerId: string;
  fromDate?: string;
  toDate?: string;
  session?: ClientSession;
}): Promise<CustomerAccountStatementResult> {
  // Strictly READ-ONLY: zero mutations to MongoDB collections
  const { fromDate, toDate } = resolveAndValidateStatementDateRange(
    params.fromDate,
    params.toDate
  );

  const session = params.session;
  const customerQuery = CustomerModel.findOne({
    _id: params.customerId,
    shopId: params.shopId,
  }).lean();
  const customer = session
    ? await CustomerModel.findOne({
        _id: params.customerId,
        shopId: params.shopId,
      })
        .session(session)
        .lean()
    : await customerQuery;

  if (!customer) {
    throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer not found.');
  }

  const [
    account,
    rawLedgerEntries,
    invoices,
    invoiceLines,
    payments,
    adjustments,
    refunds,
    allocations,
    cachedBalance,
  ] = session
    ? [
        await computeAuthoritativeCustomerAccount(
          params.shopId,
          params.customerId,
          session
        ),
        await CustomerLedgerEntryModel.find({
          shopId: params.shopId,
          customerId: params.customerId,
        })
          .sort({ businessDate: 1, postedAt: 1, _id: 1 })
          .session(session)
          .lean(),
        await InvoiceModel.find({
          shopId: params.shopId,
          customerId: params.customerId,
        })
          .session(session)
          .lean(),
        await InvoiceLineModel.find({
          shopId: params.shopId,
          customerId: params.customerId,
        })
          .session(session)
          .lean(),
        await CustomerPaymentModel.find({
          shopId: params.shopId,
          customerId: params.customerId,
        })
          .session(session)
          .lean(),
        await FinancialAdjustmentModel.find({
          shopId: params.shopId,
          customerId: params.customerId,
        })
          .session(session)
          .lean(),
        await CustomerRefundModel.find({
          shopId: params.shopId,
          customerId: params.customerId,
        })
          .session(session)
          .lean(),
        await PaymentAllocationModel.find({
          shopId: params.shopId,
          customerId: params.customerId,
        })
          .session(session)
          .lean(),
        await CustomerAccountBalanceModel.findOne({
          shopId: params.shopId,
          customerId: params.customerId,
        })
          .session(session)
          .lean(),
      ]
    : await Promise.all([
        computeAuthoritativeCustomerAccount(params.shopId, params.customerId),
        CustomerLedgerEntryModel.find({
          shopId: params.shopId,
          customerId: params.customerId,
        })
          .sort({ businessDate: 1, postedAt: 1, _id: 1 })
          .lean(),
        InvoiceModel.find({
          shopId: params.shopId,
          customerId: params.customerId,
        }).lean(),
        InvoiceLineModel.find({
          shopId: params.shopId,
          customerId: params.customerId,
        }).lean(),
        CustomerPaymentModel.find({
          shopId: params.shopId,
          customerId: params.customerId,
        }).lean(),
        FinancialAdjustmentModel.find({
          shopId: params.shopId,
          customerId: params.customerId,
        }).lean(),
        CustomerRefundModel.find({
          shopId: params.shopId,
          customerId: params.customerId,
        }).lean(),
        PaymentAllocationModel.find({
          shopId: params.shopId,
          customerId: params.customerId,
        }).lean(),
        CustomerAccountBalanceModel.findOne({
          shopId: params.shopId,
          customerId: params.customerId,
        }).lean(),
      ]);

  const ledgerEntries = sortLedgerEntriesDeterministically(
    rawLedgerEntries as unknown as Array<Record<string, unknown>>
  );

  await verifyCustomerStatementConsistency({
    shopId: params.shopId,
    customerId: params.customerId,
    account,
    ledgerEntries,
    invoices: invoices as unknown as Array<Record<string, unknown>>,
    invoiceLines: invoiceLines as unknown as Array<Record<string, unknown>>,
    payments: payments as unknown as Array<Record<string, unknown>>,
    adjustments: adjustments as unknown as Array<Record<string, unknown>>,
    refunds: refunds as unknown as Array<Record<string, unknown>>,
    allocations: allocations as unknown as Array<Record<string, unknown>>,
    cachedBalance: (cachedBalance ?? null) as Record<string, unknown> | null,
  });

  // Reference maps for readable document numbers
  const invoiceMap = new Map(invoices.map((i) => [String(i._id), i]));
  const paymentMap = new Map(payments.map((p) => [String(p._id), p]));
  const adjustmentMap = new Map(adjustments.map((a) => [String(a._id), a]));
  const refundMap = new Map(refunds.map((r) => [String(r._id), r]));

  const resolveReferenceNumber = (entry: Record<string, unknown>): string => {
    const sourceType = String(entry.sourceType ?? '');
    const sourceId = String(entry.sourceId ?? '');
    const entryNum = String(entry.entryNumber ?? '');

    if (sourceType === LEDGER_SOURCE_TYPES.INVOICE) {
      const inv = invoiceMap.get(sourceId);
      return (inv?.invoiceNumber as string | undefined) || entryNum;
    }
    if (sourceType === LEDGER_SOURCE_TYPES.PAYMENT) {
      const pay = paymentMap.get(sourceId);
      return (pay?.paymentNumber as string | undefined) || entryNum;
    }
    if (sourceType === LEDGER_SOURCE_TYPES.ADJUSTMENT) {
      const adj = adjustmentMap.get(sourceId);
      return (adj?.adjustmentNumber as string | undefined) || entryNum;
    }
    if (sourceType === LEDGER_SOURCE_TYPES.REFUND) {
      const rf = refundMap.get(sourceId);
      return (rf?.refundNumber as string | undefined) || entryNum;
    }
    if (sourceType === LEDGER_SOURCE_TYPES.OPENING_BALANCE) {
      return entryNum || 'OPENING';
    }
    return entryNum;
  };

  let runningBalance = 0;
  let openingBalanceBeforeRangePaise = 0;
  let postedInvoicesPaise = 0;
  let voidedInvoiceReversalsPaise = 0;
  let paymentsReceivedPaise = 0;
  let paymentReversalsPaise = 0;
  let debitAdjustmentsPaise = 0;
  let creditAdjustmentsPaise = 0;
  let adjustmentReversalsDebitPaise = 0;
  let adjustmentReversalsCreditPaise = 0;
  let totalRefundsPaise = 0;
  let periodDebitsPaise = 0;
  let periodCreditsPaise = 0;
  let hasActivityAfterEndDate = false;

  const transactions: StatementTransactionRow[] = [];

  for (const entry of ledgerEntries) {
    const businessDate = String(entry.businessDate ?? '');
    const amt = Number(entry.amountPaise ?? 0);
    const debitPaise = entry.direction === LEDGER_DIRECTIONS.DEBIT ? amt : 0;
    const creditPaise = entry.direction === LEDGER_DIRECTIONS.CREDIT ? amt : 0;

    if (businessDate < fromDate) {
      openingBalanceBeforeRangePaise += debitPaise - creditPaise;
      runningBalance += debitPaise - creditPaise;
      continue;
    }

    if (businessDate > toDate) {
      hasActivityAfterEndDate = true;
      continue;
    }

    runningBalance += debitPaise - creditPaise;
    periodDebitsPaise += debitPaise;
    periodCreditsPaise += creditPaise;

    switch (entry.entryType) {
      case LEDGER_ENTRY_TYPES.INVOICE_POSTED:
        postedInvoicesPaise += amt;
        break;
      case LEDGER_ENTRY_TYPES.INVOICE_REVERSAL:
        voidedInvoiceReversalsPaise += amt;
        break;
      case LEDGER_ENTRY_TYPES.PAYMENT_RECEIVED:
        paymentsReceivedPaise += amt;
        break;
      case LEDGER_ENTRY_TYPES.PAYMENT_REVERSAL:
        paymentReversalsPaise += amt;
        break;
      case LEDGER_ENTRY_TYPES.DEBIT_ADJUSTMENT:
        debitAdjustmentsPaise += amt;
        break;
      case LEDGER_ENTRY_TYPES.CREDIT_ADJUSTMENT:
        creditAdjustmentsPaise += amt;
        break;
      case LEDGER_ENTRY_TYPES.ADJUSTMENT_REVERSAL:
        if (entry.direction === LEDGER_DIRECTIONS.DEBIT) {
          adjustmentReversalsDebitPaise += amt;
        } else {
          adjustmentReversalsCreditPaise += amt;
        }
        break;
      case LEDGER_ENTRY_TYPES.CUSTOMER_REFUND:
        totalRefundsPaise += amt;
        break;
    }

    const postedAtIso = entry.postedAt
      ? new Date(String(entry.postedAt)).toISOString()
      : new Date().toISOString();

    transactions.push({
      _id: String(entry._id),
      businessDate,
      postedAt: postedAtIso,
      entryNumber: String(entry.entryNumber ?? ''),
      referenceNumber: resolveReferenceNumber(entry),
      entryType: String(entry.entryType ?? ''),
      sourceType: String(entry.sourceType ?? ''),
      sourceId: String(entry.sourceId ?? ''),
      relatedInvoiceId: entry.relatedInvoiceId
        ? String(entry.relatedInvoiceId)
        : null,
      description: String(entry.description ?? ''),
      debitPaise,
      creditPaise,
      runningBalancePaise: runningBalance,
      runningBalanceLabel: getBalanceLabel(runningBalance),
    });
  }

  const closingBalanceAtEndDatePaise =
    openingBalanceBeforeRangePaise + periodDebitsPaise - periodCreditsPaise;

  const totalBilledPaise = postedInvoicesPaise - voidedInvoiceReversalsPaise;
  const totalPaymentsPaise = paymentsReceivedPaise - paymentReversalsPaise;
  // Positive net adjustments = net debit (adds to customer due); negative = net credit (reduces due / adds advance)
  const totalAdjustmentsNetPaise =
    debitAdjustmentsPaise -
    adjustmentReversalsCreditPaise -
    (creditAdjustmentsPaise - adjustmentReversalsDebitPaise);

  const hasUnmigratedOpeningBalance =
    !customer.openingBalanceConsumed &&
    customer.openingBalanceType !== OPENING_BALANCE_TYPES.NONE &&
    Number(customer.openingBalancePaise ?? 0) > 0;

  return {
    customer: {
      _id: String(customer._id),
      customerCode: String(customer.customerCode),
      fullName: String(customer.fullName),
      mobile: String(customer.mobile ?? ''),
      whatsappNumber: (customer.whatsappNumber as string | null) ?? null,
      addressLine1: String(customer.addressLine1 ?? ''),
      locality: (customer.locality as string | null) ?? null,
      city: String(customer.city ?? ''),
      state: String(customer.state ?? ''),
      postalCode: (customer.postalCode as string | null) ?? null,
      status: String(customer.status),
      customerSince: String(customer.customerSince ?? ''),
      openingBalanceType: String(customer.openingBalanceType ?? 'NONE'),
      openingBalancePaise: Number(customer.openingBalancePaise ?? 0),
      openingBalanceAsOfDate:
        (customer.openingBalanceAsOfDate as string | null) ?? null,
      openingBalanceConsumed: Boolean(customer.openingBalanceConsumed),
    },
    period: {
      fromDate,
      toDate,
      timeZone: 'Asia/Kolkata',
    },
    generatedAt: new Date().toISOString(),
    summary: {
      openingBalanceBeforeRangePaise,
      openingBalanceBeforeRangeLabel: getBalanceLabel(
        openingBalanceBeforeRangePaise
      ),
      postedInvoicesPaise,
      voidedInvoiceReversalsPaise,
      totalBilledPaise,
      paymentsReceivedPaise,
      paymentReversalsPaise,
      totalPaymentsPaise,
      debitAdjustmentsPaise,
      creditAdjustmentsPaise,
      adjustmentReversalsDebitPaise,
      adjustmentReversalsCreditPaise,
      totalAdjustmentsNetPaise,
      totalRefundsPaise,
      periodDebitsPaise,
      periodCreditsPaise,
      closingBalanceAtEndDatePaise,
      closingBalanceAtEndDateLabel: getBalanceLabel(closingBalanceAtEndDatePaise),
      currentAccountBalancePaise: account.netBalancePaise,
      currentAccountBalanceLabel: getBalanceLabel(account.netBalancePaise),
      currentOutstandingObligationsPaise: account.outstandingObligationsPaise,
      currentUnappliedAdvancePaise: account.unappliedAdvancePaise,
      hasActivityAfterEndDate,
      hasClosingVsCurrentDifference:
        closingBalanceAtEndDatePaise !== account.netBalancePaise,
      transactionsCount: transactions.length,
    },
    transactions,
    unmigratedOpeningBalance: {
      present: hasUnmigratedOpeningBalance,
      type: String(customer.openingBalanceType ?? 'NONE'),
      amountPaise: Number(customer.openingBalancePaise ?? 0),
      asOfDate: (customer.openingBalanceAsOfDate as string | null) ?? null,
    },
    reconciliationVerified: true,
  };
}
