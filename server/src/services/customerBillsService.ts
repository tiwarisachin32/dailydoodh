import mongoose from 'mongoose';
import {
  ALLOCATION_STATUS,
  ALLOCATION_TARGET_TYPES,
  INVOICE_STATUS,
  PAYMENT_STATUS,
  REFUND_STATUS,
  SHOP_STATUS,
  type FulfilmentMode,
  type InvoiceLineType,
  type InvoicePaymentStatus,
  type InvoiceStatus,
  type InvoiceType,
  type PaymentMethod,
  type PaymentStatus,
  type ProductBaseUnit,
  type ProductDisplayUnit,
  type RefundStatus,
  type SubscriptionPricingMode,
} from '../constants/domain.ts';
import { CustomerModel, type ICustomer } from '../models/Customer.ts';
import { CustomerPaymentModel } from '../models/CustomerPayment.ts';
import { CustomerRefundModel } from '../models/CustomerRefund.ts';
import { InvoiceModel, type IInvoiceCustomerSnapshot } from '../models/Invoice.ts';
import { InvoiceLineModel } from '../models/InvoiceLine.ts';
import { PaymentAllocationModel } from '../models/PaymentAllocation.ts';
import { ShopModel, type IShop } from '../models/Shop.ts';
import { AppError } from '../utils/errors.ts';
import {
  computeAuthoritativeCustomerAccount,
  type AuthoritativeInvoiceBalance,
} from './customerAccountService.ts';
import { generateCustomerAccountStatementPdfBuffer } from './customerAccountStatementPdfService.ts';
import {
  getBalanceLabel,
  getCustomerAccountStatement,
  type StatementBalanceLabel,
} from './customerAccountStatementService.ts';
import {
  assertCustomerPortalFeatureEnabled,
  evaluateShopCustomerPortalEligibility,
} from './customerPortalAuthService.ts';
import { generateInvoicePdfBuffer } from './invoicePdfService.ts';
import {
  generatePaymentReceiptPdfBuffer,
  generateRefundReceiptPdfBuffer,
} from './receiptPdfService.ts';
import {
  generateFixedUpiQrDataUrl,
  resolveShopUpiSettings,
} from './upiQrService.ts';

const SAFE_CUSTOMER_PROJECTION =
  '_id shopId customerCode fullName status portalAccessStatus';

const SAFE_SHOP_PROJECTION =
  '_id shopCode shopName status timezone currency mobile whatsappNumber upiId upiDisplayName bankPaymentInstructions documentBranding';

const ISSUED_INVOICE_STATUSES: InvoiceStatus[] = [
  INVOICE_STATUS.POSTED,
  INVOICE_STATUS.VOIDED,
];

export const CUSTOMER_UPI_CONFIRMATION_DISCLAIMER =
  'Payment is confirmed only after your milk shop verifies receipt and records it in your account.';

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 15;
const MAX_LIMIT = 50;

function clampPagination(input?: { page?: number; limit?: number }): {
  page: number;
  limit: number;
  skip: number;
} {
  const rawPage = Number(input?.page ?? DEFAULT_PAGE);
  const rawLimit = Number(input?.limit ?? DEFAULT_LIMIT);
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : DEFAULT_PAGE;
  const limit =
    Number.isFinite(rawLimit) && rawLimit >= 1
      ? Math.min(Math.floor(rawLimit), MAX_LIMIT)
      : DEFAULT_LIMIT;
  return { page, limit, skip: (page - 1) * limit };
}

async function loadCustomerBillsContext(customerId: string, shopId: string) {
  assertCustomerPortalFeatureEnabled();

  if (
    !mongoose.Types.ObjectId.isValid(customerId) ||
    !mongoose.Types.ObjectId.isValid(shopId)
  ) {
    throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer account not found.');
  }

  const [customer, shop] = await Promise.all([
    CustomerModel.findOne({ _id: customerId, shopId })
      .select(SAFE_CUSTOMER_PROJECTION)
      .lean<ICustomer | null>(),
    ShopModel.findById(shopId)
      .select(SAFE_SHOP_PROJECTION)
      .lean<IShop | null>(),
  ]);

  if (!customer || !shop) {
    throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer account not found.');
  }

  const eligibility = await evaluateShopCustomerPortalEligibility(shop);
  if (!eligibility.hasHistoricalSubscriptionModule) {
    throw new AppError(
      403,
      'MODULE_NOT_ENTITLED',
      'Customer portal access is not available for this milk shop.'
    );
  }

  return { customer, shop, eligibility };
}

export interface CustomerBillInvoiceSummary {
  _id: string;
  invoiceNumber: string | null;
  billingMonth: string;
  invoiceType: InvoiceType;
  invoiceStatus: InvoiceStatus;
  issueDate: string;
  dueDate: string;
  periodStartDate: string;
  periodEndDateExclusive: string;
  currency: string;
  deliverySubtotalPaise: number;
  additionalChargePaise: number;
  discountPaise: number;
  invoiceTotalPaise: number;
  previousOutstandingSnapshotPaise: number;
  availableAdvanceSnapshotPaise: number;
  advanceAppliedPaiseAtIssue: number;
  allocatedAmountPaise: number;
  remainingPayablePaise: number;
  paymentStatus: InvoicePaymentStatus | 'VOIDED';
  isOverdue: boolean;
  daysOverdue: number;
  deliveredCalendarDaysCount: number;
  deliveredVisitsCount: number;
  sourceDeliveryItemCount: number;
  homeDeliveryItemCount: number | null;
  storePickupItemCount: number | null;
  voidedAt: string | null;
  voidReason: string | null;
}

export interface CustomerBillInvoiceLine {
  _id: string;
  lineType: InvoiceLineType;
  fulfilmentMode: FulfilmentMode | null;
  productName: string | null;
  baseUnit: ProductBaseUnit | null;
  displayUnit: ProductDisplayUnit | null;
  quantityBase: number | null;
  ratePaise: number | null;
  pricingQuantityBase: number | null;
  pricingMode: SubscriptionPricingMode | null;
  lineAmountPaise: number;
  deliveredOccurrenceCount: number;
  description: string;
}

export interface CustomerBillInvoiceAllocation {
  _id: string;
  allocationDate: string;
  allocatedAmountPaise: number;
  sourceLabel: string;
  sourceType: string;
}

export interface CustomerBillsUpiInfo {
  available: boolean;
  payeeName: string | null;
  upiId: string | null;
  upiPaymentUri: string | null;
  qrDataUrl: string | null;
  bankPaymentInstructions: string | null;
  confirmationDisclaimer: string;
  ownershipDisclaimer: string | null;
}

function formatInvoiceSummary(
  inv: Record<string, unknown>,
  balanceMap: Map<string, AuthoritativeInvoiceBalance>
): CustomerBillInvoiceSummary {
  const id = String(inv._id);
  const status = String(inv.invoiceStatus) as InvoiceStatus;
  const isVoided = status === INVOICE_STATUS.VOIDED;
  const balance = balanceMap.get(id);

  const invoiceTotalPaise = Number(inv.invoiceTotalPaise ?? 0);
  const allocatedAmountPaise = isVoided ? 0 : (balance?.allocatedAmountPaise ?? 0);
  const remainingPayablePaise = isVoided
    ? 0
    : (balance?.remainingAmountPaise ?? Math.max(0, invoiceTotalPaise - allocatedAmountPaise));

  return {
    _id: id,
    invoiceNumber: (inv.invoiceNumber as string | null) ?? null,
    billingMonth: String(inv.billingMonth ?? ''),
    invoiceType: String(inv.invoiceType) as InvoiceType,
    invoiceStatus: status,
    issueDate: String(inv.issueDate ?? ''),
    dueDate: String(inv.dueDate ?? ''),
    periodStartDate: String(inv.periodStartDate ?? ''),
    periodEndDateExclusive: String(inv.periodEndDateExclusive ?? ''),
    currency: String(inv.currency ?? 'INR'),
    deliverySubtotalPaise: Number(inv.deliverySubtotalPaise ?? 0),
    additionalChargePaise: Number(inv.additionalChargePaise ?? 0),
    discountPaise: Number(inv.discountPaise ?? 0),
    invoiceTotalPaise,
    previousOutstandingSnapshotPaise: Number(inv.previousOutstandingSnapshotPaise ?? 0),
    availableAdvanceSnapshotPaise: Number(inv.availableAdvanceSnapshotPaise ?? 0),
    advanceAppliedPaiseAtIssue: Number(inv.advanceAppliedPaiseAtIssue ?? 0),
    allocatedAmountPaise,
    remainingPayablePaise,
    paymentStatus: isVoided ? 'VOIDED' : (balance?.paymentStatus ?? 'UNPAID'),
    isOverdue: isVoided ? false : Boolean(balance?.isOverdue),
    daysOverdue: isVoided ? 0 : Number(balance?.daysOverdue ?? 0),
    deliveredCalendarDaysCount: Number(inv.deliveredCalendarDaysCount ?? 0),
    deliveredVisitsCount: Number(inv.deliveredVisitsCount ?? 0),
    sourceDeliveryItemCount: Number(inv.sourceDeliveryItemCount ?? 0),
    homeDeliveryItemCount:
      typeof inv.homeDeliveryItemCount === 'number' ? inv.homeDeliveryItemCount : null,
    storePickupItemCount:
      typeof inv.storePickupItemCount === 'number' ? inv.storePickupItemCount : null,
    voidedAt:
      isVoided && inv.voidedAt ? new Date(inv.voidedAt as Date | string).toISOString() : null,
    voidReason: isVoided && typeof inv.voidReason === 'string' ? inv.voidReason : null,
  };
}

function buildBalanceMap(invoiceBalances: AuthoritativeInvoiceBalance[]) {
  return new Map(invoiceBalances.map((row) => [row.invoiceId, row]));
}

export interface CustomerBillsOverviewResult {
  customer: {
    _id: string;
    customerCode: string;
    fullName: string;
    status: string;
  };
  shop: {
    _id: string;
    shopCode: string;
    shopName: string;
    currency: string;
    status: string;
    mobile: string;
    whatsappNumber: string | null;
  };
  subscriptionState: {
    isReadOnly: boolean;
    status: string;
  };
  account: {
    netBalancePaise: number;
    balanceLabel: StatementBalanceLabel;
    outstandingInvoicesPaise: number;
    outstandingDebitAdjustmentsPaise: number;
    openingDuesRemainingPaise: number;
    outstandingObligationsPaise: number;
    unappliedAdvancePaise: number;
    refundableAdvancePaise: number;
    nonRefundableCreditPaise: number;
    totalPostedInvoiceChargesPaise: number;
    totalValidPaymentsPaise: number;
    totalRefundsPaise: number;
  };
  latestInvoice: CustomerBillInvoiceSummary | null;
  counts: {
    issuedInvoicesCount: number;
    postedInvoicesCount: number;
    voidedInvoicesCount: number;
    paymentsCount: number;
    refundsCount: number;
  };
  upi: CustomerBillsUpiInfo;
}

export async function getCustomerBillsOverview(
  customerId: string,
  shopId: string
): Promise<CustomerBillsOverviewResult> {
  const { customer, shop, eligibility } = await loadCustomerBillsContext(customerId, shopId);

  const [
    account,
    latestInvoiceDoc,
    postedInvoicesCount,
    voidedInvoicesCount,
    paymentsCount,
    refundsCount,
  ] = await Promise.all([
    computeAuthoritativeCustomerAccount(shopId, customerId),
    InvoiceModel.findOne({
      shopId,
      customerId,
      invoiceStatus: { $in: ISSUED_INVOICE_STATUSES },
    })
      .select(
        '_id invoiceNumber billingMonth invoiceType invoiceStatus issueDate dueDate periodStartDate periodEndDateExclusive currency deliverySubtotalPaise additionalChargePaise discountPaise invoiceTotalPaise previousOutstandingSnapshotPaise availableAdvanceSnapshotPaise advanceAppliedPaiseAtIssue deliveredCalendarDaysCount deliveredVisitsCount sourceDeliveryItemCount homeDeliveryItemCount storePickupItemCount voidedAt voidReason'
      )
      .sort({ issueDate: -1, createdAt: -1 })
      .lean<Record<string, unknown> | null>(),
    InvoiceModel.countDocuments({
      shopId,
      customerId,
      invoiceStatus: INVOICE_STATUS.POSTED,
    }),
    InvoiceModel.countDocuments({
      shopId,
      customerId,
      invoiceStatus: INVOICE_STATUS.VOIDED,
    }),
    CustomerPaymentModel.countDocuments({ shopId, customerId }),
    CustomerRefundModel.countDocuments({ shopId, customerId }),
  ]);

  const balanceMap = buildBalanceMap(account.invoiceBalances);
  const latestInvoice = latestInvoiceDoc
    ? formatInvoiceSummary(latestInvoiceDoc, balanceMap)
    : null;

  // UPI payment assistance: strictly read-only, never includes dynamic `am=` parameter,
  // and suppressed when shop is expired/read-only or inactive.
  const canShowUpiAssistance =
    shop.status === SHOP_STATUS.ACTIVE && !eligibility.subscriptionState.isReadOnly;
  const resolvedUpi = resolveShopUpiSettings(shop as unknown as Record<string, unknown>);
  const isUpiEligible =
    canShowUpiAssistance &&
    resolvedUpi.enableUpiQr &&
    resolvedUpi.isUpiConfigValid &&
    Boolean(resolvedUpi.upiPaymentUri);

  let qrDataUrl: string | null = null;
  if (isUpiEligible && resolvedUpi.upiPaymentUri) {
    try {
      qrDataUrl = await generateFixedUpiQrDataUrl(resolvedUpi.upiPaymentUri, 260);
    } catch {
      qrDataUrl = null;
    }
  }

  const upi: CustomerBillsUpiInfo = isUpiEligible
    ? {
        available: true,
        payeeName: resolvedUpi.effectivePayeeName,
        upiId: resolvedUpi.upiId,
        upiPaymentUri: resolvedUpi.upiPaymentUri,
        qrDataUrl,
        bankPaymentInstructions: resolvedUpi.bankPaymentInstructions,
        confirmationDisclaimer: CUSTOMER_UPI_CONFIRMATION_DISCLAIMER,
        ownershipDisclaimer: resolvedUpi.upiOwnershipDisclaimer,
      }
    : {
        available: false,
        payeeName: null,
        upiId: null,
        upiPaymentUri: null,
        qrDataUrl: null,
        bankPaymentInstructions: canShowUpiAssistance
          ? resolvedUpi.bankPaymentInstructions
          : null,
        confirmationDisclaimer: CUSTOMER_UPI_CONFIRMATION_DISCLAIMER,
        ownershipDisclaimer: null,
      };

  return {
    customer: {
      _id: String(customer._id),
      customerCode: customer.customerCode,
      fullName: customer.fullName,
      status: customer.status,
    },
    shop: {
      _id: String(shop._id),
      shopCode: shop.shopCode,
      shopName: shop.shopName,
      currency: shop.currency || 'INR',
      status: shop.status,
      mobile: shop.mobile,
      whatsappNumber: shop.whatsappNumber ?? null,
    },
    subscriptionState: {
      isReadOnly: eligibility.subscriptionState.isReadOnly,
      status: eligibility.subscriptionState.effectiveStatus,
    },
    account: {
      netBalancePaise: account.netBalancePaise,
      balanceLabel: getBalanceLabel(account.netBalancePaise),
      outstandingInvoicesPaise: account.outstandingInvoicesPaise,
      outstandingDebitAdjustmentsPaise: account.outstandingDebitAdjustmentsPaise,
      openingDuesRemainingPaise: account.openingDuesRemainingPaise,
      outstandingObligationsPaise: account.outstandingObligationsPaise,
      unappliedAdvancePaise: account.unappliedAdvancePaise,
      refundableAdvancePaise: account.refundableAdvancePaise,
      nonRefundableCreditPaise: account.nonRefundableCreditPaise,
      totalPostedInvoiceChargesPaise: account.totalPostedInvoiceChargesPaise,
      totalValidPaymentsPaise: account.totalValidPaymentsPaise,
      totalRefundsPaise: account.totalRefundsPaise,
    },
    latestInvoice,
    counts: {
      issuedInvoicesCount: postedInvoicesCount + voidedInvoicesCount,
      postedInvoicesCount,
      voidedInvoicesCount,
      paymentsCount,
      refundsCount,
    },
    upi,
  };
}

export async function listCustomerInvoices(
  customerId: string,
  shopId: string,
  options?: { page?: number; limit?: number }
) {
  await loadCustomerBillsContext(customerId, shopId);
  const { page, limit, skip } = clampPagination(options);

  const filter = {
    shopId,
    customerId,
    invoiceStatus: { $in: ISSUED_INVOICE_STATUSES },
  };

  const [account, total, docs] = await Promise.all([
    computeAuthoritativeCustomerAccount(shopId, customerId),
    InvoiceModel.countDocuments(filter),
    InvoiceModel.find(filter)
      .select(
        '_id invoiceNumber billingMonth invoiceType invoiceStatus issueDate dueDate periodStartDate periodEndDateExclusive currency deliverySubtotalPaise additionalChargePaise discountPaise invoiceTotalPaise previousOutstandingSnapshotPaise availableAdvanceSnapshotPaise advanceAppliedPaiseAtIssue deliveredCalendarDaysCount deliveredVisitsCount sourceDeliveryItemCount homeDeliveryItemCount storePickupItemCount voidedAt voidReason'
      )
      .sort({ issueDate: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean<Array<Record<string, unknown>>>(),
  ]);

  const balanceMap = buildBalanceMap(account.invoiceBalances);
  const items = docs.map((inv) => formatInvoiceSummary(inv, balanceMap));

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function getCustomerInvoiceDetail(
  customerId: string,
  shopId: string,
  invoiceId: string
) {
  await loadCustomerBillsContext(customerId, shopId);

  if (!mongoose.Types.ObjectId.isValid(invoiceId)) {
    throw new AppError(404, 'INVOICE_NOT_FOUND', 'Invoice not found.');
  }

  const invoiceDoc = await InvoiceModel.findOne({
    _id: invoiceId,
    shopId,
    customerId,
    invoiceStatus: { $in: ISSUED_INVOICE_STATUSES },
  })
    .select(
      '_id invoiceNumber billingMonth invoiceType invoiceStatus issueDate dueDate periodStartDate periodEndDateExclusive currency deliverySubtotalPaise additionalChargePaise discountPaise invoiceTotalPaise previousOutstandingSnapshotPaise availableAdvanceSnapshotPaise advanceAppliedPaiseAtIssue deliveredCalendarDaysCount deliveredVisitsCount sourceDeliveryItemCount homeDeliveryItemCount storePickupItemCount homeDeliverySubtotalPaise storePickupSubtotalPaise customerSnapshot voidedAt voidReason postedAt'
    )
    .lean<Record<string, unknown> | null>();

  if (!invoiceDoc) {
    throw new AppError(404, 'INVOICE_NOT_FOUND', 'Invoice not found.');
  }

  const [account, lineDocs, allocationDocs] = await Promise.all([
    computeAuthoritativeCustomerAccount(shopId, customerId),
    InvoiceLineModel.find({ shopId, invoiceId })
      .select(
        '_id lineType fulfilmentMode productNameSnapshot baseUnit displayUnit quantityBase ratePaise pricingQuantityBase pricingModeSnapshot lineAmountPaise deliveredOccurrenceCount description'
      )
      .sort({ lineType: 1, createdAt: 1 })
      .lean<Array<Record<string, unknown>>>(),
    PaymentAllocationModel.find({
      shopId,
      customerId,
      targetType: ALLOCATION_TARGET_TYPES.INVOICE,
      targetId: invoiceId,
      allocationStatus: ALLOCATION_STATUS.ACTIVE,
    })
      .select('_id allocationDate allocatedAmountPaise creditSourceType creditSourceId')
      .sort({ allocationDate: 1, createdAt: 1 })
      .lean<Array<Record<string, unknown>>>(),
  ]);

  const balanceMap = buildBalanceMap(account.invoiceBalances);
  const summary = formatInvoiceSummary(invoiceDoc, balanceMap);

  const lines: CustomerBillInvoiceLine[] = lineDocs.map((line) => ({
    _id: String(line._id),
    lineType: String(line.lineType) as InvoiceLineType,
    fulfilmentMode: (line.fulfilmentMode as FulfilmentMode | undefined) ?? null,
    productName: (line.productNameSnapshot as string | null) ?? null,
    baseUnit: (line.baseUnit as ProductBaseUnit | null) ?? null,
    displayUnit: (line.displayUnit as ProductDisplayUnit | null) ?? null,
    quantityBase: typeof line.quantityBase === 'number' ? line.quantityBase : null,
    ratePaise: typeof line.ratePaise === 'number' ? line.ratePaise : null,
    pricingQuantityBase:
      typeof line.pricingQuantityBase === 'number' ? line.pricingQuantityBase : null,
    pricingMode: (line.pricingModeSnapshot as SubscriptionPricingMode | null) ?? null,
    lineAmountPaise: Number(line.lineAmountPaise ?? 0),
    deliveredOccurrenceCount: Number(line.deliveredOccurrenceCount ?? 0),
    description: String(line.description ?? ''),
  }));

  // Map payment numbers safely without exposing internal IDs or notes
  const paymentIds: string[] = allocationDocs
    .filter((a) => String(a.creditSourceType) === 'PAYMENT' && a.creditSourceId)
    .map((a) => String(a.creditSourceId))
    .filter((id) => mongoose.Types.ObjectId.isValid(id));
  const paymentNumbers = new Map<string, string>();
  if (paymentIds.length > 0) {
    const paymentRows = await CustomerPaymentModel.find({
      shopId,
      customerId,
      _id: { $in: paymentIds },
    })
      .select('_id paymentNumber')
      .lean<Array<{ _id: mongoose.Types.ObjectId; paymentNumber: string }>>();
    for (const p of paymentRows) {
      paymentNumbers.set(String(p._id), p.paymentNumber);
    }
  }

  const allocations: CustomerBillInvoiceAllocation[] = allocationDocs.map((alloc) => {
    const sourceType = String(alloc.creditSourceType);
    const sourceId = String(alloc.creditSourceId ?? '');
    let sourceLabel = 'Adjustment / Credit';
    if (sourceType === 'PAYMENT') {
      const pNum = paymentNumbers.get(sourceId);
      sourceLabel = pNum ? `Payment ${pNum}` : 'Payment';
    } else if (sourceType === 'OPENING_ADVANCE') {
      sourceLabel = 'Opening Advance';
    } else if (sourceType === 'CREDIT_ADJUSTMENT') {
      sourceLabel = 'Credit Adjustment';
    }
    return {
      _id: String(alloc._id),
      allocationDate: String(alloc.allocationDate ?? ''),
      allocatedAmountPaise: Number(alloc.allocatedAmountPaise ?? 0),
      sourceLabel,
      sourceType,
    };
  });

  const rawCustomerSnapshot = (invoiceDoc.customerSnapshot ?? null) as
    | IInvoiceCustomerSnapshot
    | null;

  return {
    invoice: {
      ...summary,
      homeDeliverySubtotalPaise:
        typeof invoiceDoc.homeDeliverySubtotalPaise === 'number'
          ? invoiceDoc.homeDeliverySubtotalPaise
          : null,
      storePickupSubtotalPaise:
        typeof invoiceDoc.storePickupSubtotalPaise === 'number'
          ? invoiceDoc.storePickupSubtotalPaise
          : null,
      postedAt: invoiceDoc.postedAt
        ? new Date(invoiceDoc.postedAt as Date | string).toISOString()
        : null,
      customerSnapshot: rawCustomerSnapshot
        ? {
            customerCode: rawCustomerSnapshot.customerCode,
            fullName: rawCustomerSnapshot.fullName,
            mobile: rawCustomerSnapshot.mobile,
            addressLine1: rawCustomerSnapshot.addressLine1,
            locality: rawCustomerSnapshot.locality ?? null,
            city: rawCustomerSnapshot.city,
            state: rawCustomerSnapshot.state,
            postalCode: rawCustomerSnapshot.postalCode ?? null,
          }
        : null,
    },
    lines,
    allocations,
  };
}

export interface CustomerBillPaymentItem {
  _id: string;
  paymentNumber: string;
  amountPaise: number;
  currency: string;
  paymentDate: string;
  paymentMethod: PaymentMethod;
  referenceNumber: string | null;
  paymentStatus: PaymentStatus;
  reversedAt: string | null;
  reversalReason: string | null;
}

export async function listCustomerPayments(
  customerId: string,
  shopId: string,
  options?: { page?: number; limit?: number }
) {
  await loadCustomerBillsContext(customerId, shopId);
  const { page, limit, skip } = clampPagination(options);

  const filter = { shopId, customerId };
  const [total, docs] = await Promise.all([
    CustomerPaymentModel.countDocuments(filter),
    CustomerPaymentModel.find(filter)
      .select(
        '_id paymentNumber amountPaise currency paymentDate paymentMethod referenceNumber paymentStatus reversedAt reversalReason'
      )
      .sort({ paymentDate: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean<Array<Record<string, unknown>>>(),
  ]);

  const items: CustomerBillPaymentItem[] = docs.map((doc) => {
    const status = String(doc.paymentStatus) as PaymentStatus;
    const isReversed = status === PAYMENT_STATUS.REVERSED;
    return {
      _id: String(doc._id),
      paymentNumber: String(doc.paymentNumber ?? ''),
      amountPaise: Number(doc.amountPaise ?? 0),
      currency: String(doc.currency ?? 'INR'),
      paymentDate: String(doc.paymentDate ?? ''),
      paymentMethod: String(doc.paymentMethod) as PaymentMethod,
      referenceNumber:
        typeof doc.referenceNumber === 'string' ? doc.referenceNumber : null,
      paymentStatus: status,
      reversedAt:
        isReversed && doc.reversedAt
          ? new Date(doc.reversedAt as Date | string).toISOString()
          : null,
      reversalReason:
        isReversed && typeof doc.reversalReason === 'string'
          ? doc.reversalReason
          : null,
    };
  });

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export interface CustomerBillRefundItem {
  _id: string;
  refundNumber: string;
  amountPaise: number;
  currency: string;
  refundDate: string;
  refundMethod: PaymentMethod;
  referenceNumber: string | null;
  reason: string;
  refundStatus: RefundStatus;
}

export async function listCustomerRefunds(
  customerId: string,
  shopId: string,
  options?: { page?: number; limit?: number }
) {
  await loadCustomerBillsContext(customerId, shopId);
  const { page, limit, skip } = clampPagination(options);

  const filter = { shopId, customerId };
  const [total, docs] = await Promise.all([
    CustomerRefundModel.countDocuments(filter),
    CustomerRefundModel.find(filter)
      .select(
        '_id refundNumber amountPaise currency refundDate refundMethod referenceNumber reason refundStatus'
      )
      .sort({ refundDate: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean<Array<Record<string, unknown>>>(),
  ]);

  const items: CustomerBillRefundItem[] = docs.map((doc) => ({
    _id: String(doc._id),
    refundNumber: String(doc.refundNumber ?? ''),
    amountPaise: Number(doc.amountPaise ?? 0),
    currency: String(doc.currency ?? 'INR'),
    refundDate: String(doc.refundDate ?? ''),
    refundMethod: String(doc.refundMethod) as PaymentMethod,
    referenceNumber:
      typeof doc.referenceNumber === 'string' ? doc.referenceNumber : null,
    reason: String(doc.reason ?? ''),
    refundStatus: (String(doc.refundStatus ?? REFUND_STATUS.POSTED)) as RefundStatus,
  }));

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function getCustomerStatementSummary(
  customerId: string,
  shopId: string,
  options?: { fromDate?: string; toDate?: string }
) {
  await loadCustomerBillsContext(customerId, shopId);
  const statement = await getCustomerAccountStatement({
    shopId,
    customerId,
    fromDate: options?.fromDate,
    toDate: options?.toDate,
  });

  // Return strictly customer-safe fields without internal audit or opening-balance migration metadata
  return {
    period: statement.period,
    generatedAt: statement.generatedAt,
    summary: {
      openingBalanceBeforeRangePaise:
        statement.summary.openingBalanceBeforeRangePaise,
      openingBalanceBeforeRangeLabel:
        statement.summary.openingBalanceBeforeRangeLabel,
      totalBilledPaise: statement.summary.totalBilledPaise,
      totalPaymentsPaise: statement.summary.totalPaymentsPaise,
      totalAdjustmentsNetPaise: statement.summary.totalAdjustmentsNetPaise,
      totalRefundsPaise: statement.summary.totalRefundsPaise,
      periodDebitsPaise: statement.summary.periodDebitsPaise,
      periodCreditsPaise: statement.summary.periodCreditsPaise,
      closingBalanceAtEndDatePaise:
        statement.summary.closingBalanceAtEndDatePaise,
      closingBalanceAtEndDateLabel:
        statement.summary.closingBalanceAtEndDateLabel,
      currentAccountBalancePaise: statement.summary.currentAccountBalancePaise,
      currentAccountBalanceLabel: statement.summary.currentAccountBalanceLabel,
      currentOutstandingObligationsPaise:
        statement.summary.currentOutstandingObligationsPaise,
      currentUnappliedAdvancePaise:
        statement.summary.currentUnappliedAdvancePaise,
      hasActivityAfterEndDate: statement.summary.hasActivityAfterEndDate,
      transactionsCount: statement.summary.transactionsCount,
    },
    transactions: statement.transactions.map((row) => ({
      _id: row._id,
      businessDate: row.businessDate,
      referenceNumber: row.referenceNumber,
      entryType: row.entryType,
      description: row.description,
      debitPaise: row.debitPaise,
      creditPaise: row.creditPaise,
      runningBalancePaise: row.runningBalancePaise,
      runningBalanceLabel: row.runningBalanceLabel,
    })),
    reconciliationVerified: statement.reconciliationVerified,
  };
}

// ---------------------------------------------------------------------------
// Authenticated, Strictly Read-Only PDF Downloads
// ---------------------------------------------------------------------------
export async function getCustomerInvoicePdf(
  customerId: string,
  shopId: string,
  invoiceId: string
) {
  await loadCustomerBillsContext(customerId, shopId);

  if (!mongoose.Types.ObjectId.isValid(invoiceId)) {
    throw new AppError(404, 'INVOICE_NOT_FOUND', 'Invoice not found.');
  }

  const owned = await InvoiceModel.findOne({
    _id: invoiceId,
    shopId,
    customerId,
    invoiceStatus: { $in: ISSUED_INVOICE_STATUSES },
  })
    .select('_id')
    .lean();

  if (!owned) {
    throw new AppError(404, 'INVOICE_NOT_FOUND', 'Invoice not found.');
  }

  return generateInvoicePdfBuffer(shopId, invoiceId);
}

export async function getCustomerPaymentReceiptPdf(
  customerId: string,
  shopId: string,
  paymentId: string
) {
  await loadCustomerBillsContext(customerId, shopId);

  if (!mongoose.Types.ObjectId.isValid(paymentId)) {
    throw new AppError(404, 'PAYMENT_NOT_FOUND', 'Payment receipt not found.');
  }

  const owned = await CustomerPaymentModel.findOne({
    _id: paymentId,
    shopId,
    customerId,
  })
    .select('_id')
    .lean();

  if (!owned) {
    throw new AppError(404, 'PAYMENT_NOT_FOUND', 'Payment receipt not found.');
  }

  return generatePaymentReceiptPdfBuffer(shopId, paymentId);
}

export async function getCustomerRefundReceiptPdf(
  customerId: string,
  shopId: string,
  refundId: string
) {
  await loadCustomerBillsContext(customerId, shopId);

  if (!mongoose.Types.ObjectId.isValid(refundId)) {
    throw new AppError(404, 'REFUND_NOT_FOUND', 'Refund receipt not found.');
  }

  const owned = await CustomerRefundModel.findOne({
    _id: refundId,
    shopId,
    customerId,
  })
    .select('_id')
    .lean();

  if (!owned) {
    throw new AppError(404, 'REFUND_NOT_FOUND', 'Refund receipt not found.');
  }

  return generateRefundReceiptPdfBuffer(shopId, refundId);
}

export async function getCustomerStatementPdf(
  customerId: string,
  shopId: string,
  options?: { fromDate?: string; toDate?: string }
) {
  await loadCustomerBillsContext(customerId, shopId);
  return generateCustomerAccountStatementPdfBuffer({
    shopId,
    customerId,
    fromDate: options?.fromDate,
    toDate: options?.toDate,
  });
}
