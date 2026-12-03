import mongoose, { type ClientSession, type Types } from 'mongoose';
import {
  BILLING_PERIOD_STATUS,
  DEFAULT_EXPENSE_PREFIX,
  DEFAULT_INVOICE_PREFIX,
  DEFAULT_PAYMENT_RECEIPT_PREFIX,
  type FinancialAuditEventType,
  type UserRole,
} from '../constants/domain.ts';
import { BillingPeriodModel } from '../models/BillingPeriod.ts';
import { CustomerAccountBalanceModel } from '../models/CustomerAccountBalance.ts';
import { FinancialAuditEventModel } from '../models/FinancialAuditEvent.ts';
import { FinancialOperationRequestModel } from '../models/FinancialOperationRequest.ts';
import { ShopCounterModel } from '../models/ShopCounter.ts';
import {
  getIstBusinessDateString,
  getMonthCalendarRange,
  isValidBusinessDateString,
  isValidMonthString,
} from '../utils/dateTime.ts';
import { computeOperationPayloadHash } from '../utils/deliveryMath.ts';
import { AppError } from '../utils/errors.ts';
import { sanitizeAuditMetadata } from '../utils/sanitize.ts';
import { ensureShopCounter, runCapacityTransaction } from './shopCounterService.ts';

function isTransientMongoTransactionError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const errObj = error as {
    code?: number;
    codeName?: string;
    message?: string;
    errorLabels?: string[];
    hasErrorLabel?: (label: string) => boolean;
  };
  if (typeof errObj.hasErrorLabel === 'function') {
    if (
      errObj.hasErrorLabel('TransientTransactionError') ||
      errObj.hasErrorLabel('UnknownTransactionCommitResult')
    ) {
      return true;
    }
  }
  if (
    Array.isArray(errObj.errorLabels) &&
    (errObj.errorLabels.includes('TransientTransactionError') ||
      errObj.errorLabels.includes('UnknownTransactionCommitResult'))
  ) {
    return true;
  }
  if (errObj.code === 112 || errObj.codeName === 'WriteConflict') {
    return true;
  }
  return false;
}

/**
 * Executes a financial mutation inside a MongoDB replica-set transaction,
 * retrying only recognized transient transaction conflicts up to 3 times.
 */
export async function runFinancialTransaction<T>(
  work: (session: ClientSession | undefined) => Promise<T>,
  maxAttempts = 3
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return await runCapacityTransaction(work);
    } catch (error) {
      lastError = error;
      if (attempt < maxAttempts && isTransientMongoTransactionError(error)) {
        continue;
      }
      throw error;
    }
  }
  throw lastError;
}

export async function checkFinancialIdempotentReplay<T>(input: {
  shopId: Types.ObjectId | string;
  actorUserId: Types.ObjectId | string;
  operationType: string;
  idempotencyKey?: string | null;
  payload: unknown;
  session?: ClientSession;
}): Promise<
  { replayed: true; response: T } | { replayed: false; payloadHash: string }
> {
  const key = input.idempotencyKey?.trim();
  const payloadHash = computeOperationPayloadHash(input.payload);
  if (!key) {
    return { replayed: false, payloadHash };
  }

  const existing = await FinancialOperationRequestModel.findOne({
    shopId: input.shopId,
    actorUserId: input.actorUserId,
    operationType: input.operationType,
    idempotencyKey: key,
  })
    .session(input.session ?? null)
    .lean();

  if (!existing) {
    return { replayed: false, payloadHash };
  }

  if (existing.payloadHash !== payloadHash) {
    throw new AppError(
      409,
      'IDEMPOTENCY_KEY_CONFLICT',
      'This operation ID was already used with different request details.'
    );
  }

  return {
    replayed: true,
    response: existing.responseBody as T,
  };
}

export async function saveFinancialIdempotentResponse(input: {
  shopId: Types.ObjectId | string;
  actorUserId: Types.ObjectId | string;
  operationType: string;
  idempotencyKey?: string | null;
  payloadHash: string;
  responseStatusCode?: number;
  responseBody: Record<string, unknown>;
  session?: ClientSession;
}): Promise<void> {
  const key = input.idempotencyKey?.trim();
  if (!key) return;

  try {
    await FinancialOperationRequestModel.create(
      [
        {
          shopId: input.shopId,
          actorUserId: input.actorUserId,
          operationType: input.operationType,
          idempotencyKey: key,
          payloadHash: input.payloadHash,
          status: 'COMPLETED',
          responseStatusCode: input.responseStatusCode ?? 200,
          responseBody: input.responseBody,
        },
      ],
      input.session ? { session: input.session } : undefined
    );
  } catch (error) {
    const code =
      typeof error === 'object' && error && 'code' in error
        ? (error as { code?: number }).code
        : undefined;
    if (code === 11000) {
      throw new AppError(
        409,
        'IDEMPOTENCY_KEY_CONFLICT',
        'A concurrent financial request with the same operation ID is already in progress or completed.'
      );
    }
    throw error;
  }
}

/**
 * Shared customer-level financial serialization mechanism.
 * Every financial write affecting a customer participates in this lock to eliminate write-skew races.
 */
export async function lockCustomerFinance(
  shopId: Types.ObjectId | string,
  customerId: Types.ObjectId | string,
  session?: ClientSession
): Promise<number> {
  const existing = await CustomerAccountBalanceModel.findOne({
    shopId,
    customerId,
  })
    .session(session ?? null)
    .lean();

  if (!existing) {
    try {
      const created = await CustomerAccountBalanceModel.create(
        [
          {
            shopId,
            customerId,
            financeLockVersion: 1,
            totalDebitsPaise: 0,
            totalCreditsPaise: 0,
            netBalancePaise: 0,
            openingDueOutstandingPaise: 0,
            outstandingInvoicesPaise: 0,
            outstandingDebitAdjustmentsPaise: 0,
            unappliedAdvancePaise: 0,
          },
        ],
        session ? { session } : undefined
      );
      const doc = Array.isArray(created) ? created[0] : created;
      return doc.financeLockVersion;
    } catch (error) {
      const code =
        typeof error === 'object' && error && 'code' in error
          ? (error as { code?: number }).code
          : undefined;
      if (code !== 11000) throw error;
    }
  }

  const updated = await CustomerAccountBalanceModel.findOneAndUpdate(
    { shopId, customerId },
    { $inc: { financeLockVersion: 1 } },
    { new: true, session: session ?? undefined }
  ).lean();

  if (!updated) {
    throw new AppError(
      409,
      'CUSTOMER_FINANCE_LOCK_FAILED',
      'Unable to serialize concurrent financial operation for this customer. Please retry.'
    );
  }

  return updated.financeLockVersion;
}

export type FinancialSequenceKind =
  | 'INVOICE'
  | 'PAYMENT'
  | 'REFUND'
  | 'ADJUSTMENT'
  | 'EXPENSE'
  | 'EXPENSE_CATEGORY'
  | 'LEDGER_ENTRY'
  | 'BULK_JOB';

export async function allocateFinancialNumber(params: {
  shopId: Types.ObjectId | string;
  kind: FinancialSequenceKind;
  monthTag?: string; // YYYYMM or YYYY-MM
  prefixOverride?: string | null;
  session?: ClientSession;
}): Promise<string> {
  await ensureShopCounter(params.shopId, params.session);

  const fieldMap: Record<FinancialSequenceKind, string> = {
    INVOICE: 'invoiceSeq',
    PAYMENT: 'paymentSeq',
    REFUND: 'refundSeq',
    ADJUSTMENT: 'adjustmentSeq',
    EXPENSE: 'expenseSeq',
    EXPENSE_CATEGORY: 'expenseCategorySeq',
    LEDGER_ENTRY: 'ledgerEntrySeq',
    BULK_JOB: 'bulkBillingJobSeq',
  };

  const seqField = fieldMap[params.kind];
  const updated = await ShopCounterModel.findOneAndUpdate(
    { shopId: params.shopId },
    { $inc: { [seqField]: 1 } },
    { new: true, session: params.session ?? undefined }
  ).lean();

  if (!updated) {
    throw new AppError(
      500,
      'FINANCIAL_NUMBER_ALLOCATION_FAILED',
      'Unable to allocate financial sequence number.'
    );
  }

  const seqValue = Number(
    (updated as unknown as Record<string, unknown>)[seqField] ?? 1
  );
  const yyyymm = (params.monthTag ?? getIstBusinessDateString().slice(0, 7))
    .replace(/-/g, '')
    .slice(0, 6);

  if (params.kind === 'EXPENSE_CATEGORY') {
    return `ECAT-${String(seqValue).padStart(4, '0')}`;
  }

  const defaultPrefixes: Record<
    Exclude<FinancialSequenceKind, 'EXPENSE_CATEGORY'>,
    string
  > = {
    INVOICE: DEFAULT_INVOICE_PREFIX,
    PAYMENT: DEFAULT_PAYMENT_RECEIPT_PREFIX,
    REFUND: 'REF',
    ADJUSTMENT: 'ADJ',
    EXPENSE: DEFAULT_EXPENSE_PREFIX,
    LEDGER_ENTRY: 'LED',
    BULK_JOB: 'BJOB',
  };

  const cleanPrefix = (
    params.prefixOverride?.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '') ||
    defaultPrefixes[params.kind]
  ).slice(0, 12);

  return `${cleanPrefix}-${yyyymm}-${String(seqValue).padStart(6, '0')}`;
}

export async function recordFinancialAuditEvent(params: {
  shopId: Types.ObjectId | string;
  actorUserId: Types.ObjectId | string;
  actorRole: UserRole;
  customerId?: Types.ObjectId | string | null;
  entityType: string;
  entityId: string;
  eventType: FinancialAuditEventType;
  operationId?: string | null;
  businessDate?: string;
  previousValues?: Record<string, unknown> | null;
  newValues?: Record<string, unknown> | null;
  reason?: string | null;
  session?: ClientSession;
}): Promise<void> {
  await FinancialAuditEventModel.create(
    [
      {
        shopId: params.shopId,
        actorUserId: params.actorUserId,
        actorRole: params.actorRole,
        customerId: params.customerId
          ? new mongoose.Types.ObjectId(String(params.customerId))
          : null,
        entityType: params.entityType,
        entityId: params.entityId,
        eventType: params.eventType,
        operationId: params.operationId?.trim() || null,
        businessDate: params.businessDate || getIstBusinessDateString(),
        previousValues: params.previousValues
          ? sanitizeAuditMetadata(params.previousValues)
          : null,
        newValues: params.newValues
          ? sanitizeAuditMetadata(params.newValues)
          : null,
        reason: params.reason?.trim() || null,
      },
    ],
    params.session ? { session: params.session } : undefined
  );
}

/**
 * Ensures silent backdated changes are rejected once a calendar month billing period is CLOSED,
 * and serializes in-transaction mutations on the month's BillingPeriod document against concurrent closure.
 */
export async function assertBillingPeriodOpenForMonth(
  shopId: Types.ObjectId | string,
  billingMonth: string,
  session?: ClientSession,
  actionLabel = 'modify financial or delivery records'
): Promise<void> {
  if (!isValidMonthString(billingMonth)) {
    throw new AppError(
      400,
      'INVALID_BILLING_MONTH',
      'Billing month must be a valid YYYY-MM value.'
    );
  }

  const period = await BillingPeriodModel.findOne({
    shopId,
    billingMonth,
  })
    .session(session ?? null)
    .lean();

  if (period && period.status === BILLING_PERIOD_STATUS.CLOSED) {
    throw new AppError(
      409,
      'BILLING_PERIOD_CLOSED',
      `Billing period ${billingMonth} is closed. Cannot ${actionLabel} in a closed billing period.`
    );
  }

  if (session) {
    if (!period) {
      const range = getMonthCalendarRange(billingMonth);
      try {
        await BillingPeriodModel.create(
          [
            {
              shopId,
              billingMonth,
              periodStartDate: range.startDate,
              periodEndDateExclusive: range.endDateExclusive,
              status: BILLING_PERIOD_STATUS.OPEN,
              version: 1,
              lockVersion: 1,
              createdBy: null,
            },
          ],
          { session }
        );
      } catch (error) {
        const code =
          typeof error === 'object' && error && 'code' in error
            ? (error as { code?: number }).code
            : undefined;
        if (code !== 11000) throw error;
      }
    }

    const lockedPeriod = await BillingPeriodModel.findOneAndUpdate(
      { shopId, billingMonth },
      { $inc: { lockVersion: 1 } },
      { new: true, session }
    ).lean();

    if (lockedPeriod && lockedPeriod.status === BILLING_PERIOD_STATUS.CLOSED) {
      throw new AppError(
        409,
        'BILLING_PERIOD_CLOSED',
        `Billing period ${billingMonth} is closed. Cannot ${actionLabel} in a closed billing period.`
      );
    }
  }
}

export async function assertBillingPeriodsOpenForDateRange(
  shopId: Types.ObjectId | string,
  startDate: string,
  endDateInclusive: string,
  session?: ClientSession,
  actionLabel = 'modify operational or delivery records'
): Promise<void> {
  if (
    !isValidBusinessDateString(startDate) ||
    !isValidBusinessDateString(endDateInclusive) ||
    startDate > endDateInclusive
  ) {
    return;
  }

  const startMonth = startDate.slice(0, 7);
  const endMonth = endDateInclusive.slice(0, 7);
  let [year, month] = startMonth.split('-').map(Number);

  for (let guard = 0; guard < 120; guard += 1) {
    const ym = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}`;
    await assertBillingPeriodOpenForMonth(shopId, ym, session, actionLabel);
    if (ym >= endMonth) break;
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }
}

export function assertCustomerOpeningBalanceInitialized(customer: {
  openingBalanceType?: string | null;
  openingBalancePaise?: number | null;
  openingBalanceConsumed?: boolean | null;
}): void {
  const obType = String(customer.openingBalanceType ?? 'NONE');
  const obPaise = Number(customer.openingBalancePaise ?? 0);
  if (obType !== 'NONE' && obPaise > 0 && !customer.openingBalanceConsumed) {
    throw new AppError(
      409,
      'OPENING_BALANCE_NOT_INITIALIZED',
      'Customer has an uninitialized opening balance. Initialize opening balances into the financial ledger before performing this financial operation.'
    );
  }
}

export function assertSafePositivePaise(
  amountPaise: number,
  maxAllowedPaise: number,
  fieldLabel = 'Amount'
): void {
  if (
    !Number.isSafeInteger(amountPaise) ||
    amountPaise < 1 ||
    amountPaise > maxAllowedPaise
  ) {
    throw new AppError(
      400,
      'INVALID_PAISE_AMOUNT',
      `${fieldLabel} must be a positive whole integer in paise within valid limits.`
    );
  }
}
