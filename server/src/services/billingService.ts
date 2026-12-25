import mongoose, { type ClientSession, type Types } from 'mongoose';
import {
  ALLOCATION_STATUS,
  ALLOCATION_TARGET_TYPES,
  BILLING_PERIOD_STATUS,
  BULK_BILLING_ITEM_STATUS,
  BULK_BILLING_JOB_STATUS,
  CUSTOMER_DELIVERY_EXCEPTION_TYPES,
  CUSTOMER_STATUS,
  CUSTOMER_SUBSCRIPTION_STATUS,
  DELIVERY_BILLING_LOCK_STATUS,
  DELIVERY_ITEM_SOURCE_TYPES,
  DELIVERY_ITEM_STATUS,
  DELIVERY_RATE_STATUS,
  FINANCIAL_AUDIT_EVENT_TYPES,
  FULFILMENT_MODES,
  INVOICE_DELIVERY_SOURCE_STATUS,
  INVOICE_LINE_TYPES,
  INVOICE_PAYMENT_STATUS,
  INVOICE_STATUS,
  INVOICE_TYPES,
  LEDGER_DIRECTIONS,
  LEDGER_ENTRY_TYPES,
  LEDGER_SOURCE_TYPES,
  MAX_FINANCIAL_TRANSACTION_PAISE,
  OPERATIONAL_EXCEPTION_STATUS,
  PICKUP_ITEM_STATUS,
  PRODUCT_STATUS,
  type BulkBillingItemStatus,
  type BulkBillingJobStatus,
  type CustomerStatus,
  type FulfilmentMode,
  type InvoicePaymentStatus,
  type InvoiceType,
  type ProductBaseUnit,
  type ProductDisplayUnit,
  type SubscriptionDeliveryShift,
  type SubscriptionPricingMode,
  type UserRole,
} from '../constants/domain.ts';
import { BillingPeriodModel } from '../models/BillingPeriod.ts';
import { BulkBillingJobModel } from '../models/BulkBillingJob.ts';
import { CustomerModel } from '../models/Customer.ts';
import { CustomerDeliveryExceptionModel } from '../models/CustomerDeliveryException.ts';
import { CustomerLedgerEntryModel } from '../models/CustomerLedgerEntry.ts';
import { CustomerStatusHistoryModel } from '../models/CustomerStatusHistory.ts';
import { CustomerSubscriptionModel } from '../models/CustomerSubscription.ts';
import { CustomerSubscriptionRevisionModel } from '../models/CustomerSubscriptionRevision.ts';
import { DeliveryItemModel } from '../models/DeliveryItem.ts';
import { FinancialAuditEventModel } from '../models/FinancialAuditEvent.ts';
import { InvoiceModel } from '../models/Invoice.ts';
import { InvoiceDeliverySourceModel } from '../models/InvoiceDeliverySource.ts';
import { InvoiceLineModel } from '../models/InvoiceLine.ts';
import { PaymentAllocationModel } from '../models/PaymentAllocation.ts';
import { ProductModel } from '../models/Product.ts';
import { ShopModel } from '../models/Shop.ts';
import { ShopHolidayModel } from '../models/ShopHoliday.ts';
import {
  BUSINESS_NOTIFICATION_EVENTS,
  emitCommittedBusinessEvent,
  emitCommittedBusinessEventsBatch,
  type EnqueueBusinessNotificationInput,
} from './notificationEventService.ts';
import {
  addDaysToBusinessDate,
  diffBusinessDays,
  getIstBusinessDateString,
  getMonthCalendarRange,
  isValidBusinessDateString,
  isValidMonthString,
} from '../utils/dateTime.ts';
import { AppError } from '../utils/errors.ts';
import {
  buildInvoiceFulfilmentSummary,
  classifyDeliveryItemForBilling,
  DELIVERY_ITEM_BILLING_SELECT,
  hasUnresolvedBillingRate,
} from '../utils/fulfilmentBilling.ts';
import {
  resolveConcreteFulfilmentForOccurrence,
  type FulfilmentOverrideLike,
  type HybridFulfilmentSchedule,
} from '../utils/fulfilmentResolver.ts';
import { resolveFulfilmentMode } from '../utils/pickupMath.ts';
import {
  doesRecurrenceMatchDate,
  findRevisionCoveringDate,
  resolveCustomerEligibilityOnDate,
} from '../utils/scheduleMath.ts';
import {
  computeAuthoritativeCustomerAccount,
  reconcileCustomerAccountBalanceCache,
} from './customerAccountService.ts';
import {
  buildCustomerDocumentSnapshot,
  buildShopBrandingSnapshot,
} from './documentBrandingService.ts';
import { buildRecurringOccurrenceKey } from './deliveryGenerationService.ts';
import {
  allocateFinancialNumber,
  assertBillingPeriodOpenForMonth,
  assertCustomerOpeningBalanceInitialized,
  checkFinancialIdempotentReplay,
  lockCustomerFinance,
  recordFinancialAuditEvent,
  runFinancialTransaction,
  saveFinancialIdempotentResponse,
} from './financialCoreService.ts';
import { runFinancialReconciliationReport } from './financialReconciliationService.ts';
import {
  buildPlannedExtraOccurrenceKey,
  resolvePlannedExtrasForCustomerDate,
  resolveSuppressionsForOccurrence,
} from './operationalExceptionResolutionService.ts';

const MAX_BULK_BILLING_BATCH_SIZE = 50;

function assertValidBillingMonth(billingMonth: string): void {
  if (!isValidMonthString(billingMonth)) {
    throw new AppError(
      400,
      'INVALID_BILLING_MONTH',
      'Billing month must be a valid YYYY-MM calendar month.'
    );
  }
}

export async function ensureOrGetBillingPeriod(
  shopId: Types.ObjectId | string,
  billingMonth: string,
  actorUserId: Types.ObjectId | string,
  session?: ClientSession
) {
  assertValidBillingMonth(billingMonth);
  const existing = await BillingPeriodModel.findOne({ shopId, billingMonth }).session(
    session ?? null
  );
  if (existing) {
    return existing;
  }

  const range = getMonthCalendarRange(billingMonth);
  try {
    const created = await BillingPeriodModel.create(
      [
        {
          shopId,
          billingMonth,
          periodStartDate: range.startDate,
          periodEndDateExclusive: range.endDateExclusive,
          status: BILLING_PERIOD_STATUS.OPEN,
          createdBy: actorUserId,
        },
      ],
      session ? { session } : undefined
    );
    return Array.isArray(created) ? created[0] : created;
  } catch (error) {
    const code =
      typeof error === 'object' && error && 'code' in error
        ? (error as { code?: number }).code
        : undefined;
    if (code === 11000) {
      const refetched = await BillingPeriodModel.findOne({
        shopId,
        billingMonth,
      }).session(session ?? null);
      if (refetched) return refetched;
    }
    throw error;
  }
}

interface GroupedDeliveryLine {
  productId: string;
  fulfilmentMode: FulfilmentMode;
  productNameSnapshot: string;
  baseUnit: ProductBaseUnit;
  displayUnit: ProductDisplayUnit;
  quantityBase: number;
  includedExtraQuantityBase: number;
  ratePaise: number;
  pricingQuantityBase: number;
  pricingModeSnapshot: SubscriptionPricingMode;
  lineAmountPaise: number;
  deliveredOccurrenceCount: number;
  description: string;
  itemIds: string[];
}

function groupDeliveryItemsForInvoiceLines(
  items: Array<Record<string, unknown>>
): GroupedDeliveryLine[] {
  const groups = new Map<string, GroupedDeliveryLine>();

  for (const item of items) {
    const productId = String(item.productId);
    const fulfilmentMode = resolveFulfilmentMode(item.fulfilmentMode);
    const baseUnit = String(item.baseUnitSnapshot) as ProductBaseUnit;
    const displayUnit = String(item.displayUnitSnapshot) as ProductDisplayUnit;
    const ratePaise = Number(item.pricePaiseSnapshot ?? 0);
    const pricingQuantityBase = Number(item.pricingQuantityBaseSnapshot ?? 1);
    const pricingModeSnapshot = String(
      item.pricingModeSnapshot
    ) as SubscriptionPricingMode;
    const key = [
      productId,
      fulfilmentMode,
      baseUnit,
      ratePaise,
      pricingQuantityBase,
      pricingModeSnapshot,
    ].join(':');

    // `deliveredQuantityBase` already includes any inline `extraQuantityBase`
    // recorded on pickup confirmation — never add `extraQuantityBase` again.
    const qty = Number(item.deliveredQuantityBase ?? 0);
    const includedExtra = Number(item.extraQuantityBase ?? 0);
    const amt = Number(item.actualAmountPaise ?? 0);
    const existing = groups.get(key);
    if (existing) {
      existing.quantityBase += qty;
      existing.includedExtraQuantityBase += includedExtra;
      existing.lineAmountPaise += amt;
      existing.deliveredOccurrenceCount += 1;
      existing.itemIds.push(String(item._id));
    } else {
      const productName = String(item.productNameSnapshot);
      const rateSuffix =
        pricingModeSnapshot === 'CUSTOMER_FIXED_RATE' ? ' (Fixed Rate)' : '';
      const modeSuffix =
        fulfilmentMode === FULFILMENT_MODES.STORE_PICKUP ? ' (Store Pickup)' : '';
      groups.set(key, {
        productId,
        fulfilmentMode,
        productNameSnapshot: productName,
        baseUnit,
        displayUnit,
        quantityBase: qty,
        includedExtraQuantityBase: includedExtra,
        ratePaise,
        pricingQuantityBase,
        pricingModeSnapshot,
        lineAmountPaise: amt,
        deliveredOccurrenceCount: 1,
        description: `${productName}${rateSuffix}${modeSuffix}`,
        itemIds: [String(item._id)],
      });
    }
  }

  return Array.from(groups.values()).sort((a, b) => {
    const nameCmp = a.productNameSnapshot.localeCompare(b.productNameSnapshot);
    if (nameCmp !== 0) return nameCmp;
    if (a.fulfilmentMode !== b.fulfilmentMode) {
      return a.fulfilmentMode === FULFILMENT_MODES.HOME_DELIVERY ? -1 : 1;
    }
    return a.ratePaise - b.ratePaise;
  });
}

function buildCustomerSnapshot(customer: Record<string, unknown>) {
  return buildCustomerDocumentSnapshot(customer);
}

function buildShopSnapshot(shop: Record<string, unknown>) {
  return buildShopBrandingSnapshot(shop);
}

export async function listBillingPeriods(shopId: Types.ObjectId | string) {
  const periods = await BillingPeriodModel.find({ shopId })
    .sort({ billingMonth: -1 })
    .lean();
  return periods;
}

export interface MissingDeliveryOccurrenceItem {
  customerId: string;
  customerCode: string;
  fullName: string;
  deliveryDate: string;
  deliveryShift: SubscriptionDeliveryShift;
  sourceType: 'RECURRING_SUBSCRIPTION' | 'EXTRA_REQUIREMENT';
  expectedFulfilmentMode?: FulfilmentMode;
  productId: string;
  productName: string;
  occurrenceKey: string;
}

export interface ConflictingDeliveryOccurrenceItem {
  deliveryItemId: string;
  customerId: string;
  customerCode: string;
  fullName: string;
  deliveryDate: string;
  deliveryShift: SubscriptionDeliveryShift;
  fulfilmentMode: FulfilmentMode;
  conflictCode: string;
  message: string;
}

export async function getMonthlyBillingCompleteness(
  shopId: Types.ObjectId | string,
  billingMonth: string,
  customerId?: string,
  session?: ClientSession
) {
  assertValidBillingMonth(billingMonth);
  const todayIst = getIstBusinessDateString();
  const range = getMonthCalendarRange(billingMonth);
  const custFilter: Record<string, unknown> = { shopId };
  if (customerId) custFilter._id = customerId;

  let customers: Array<{
    _id: Types.ObjectId;
    customerCode: string;
    fullName: string;
    status: string;
    openingBalanceAsOfDate?: string | null;
  }> = [];
  let subscriptions: Array<{
    _id: Types.ObjectId;
    customerId: Types.ObjectId;
    productId: Types.ObjectId;
    status: string;
    deliveryShift: SubscriptionDeliveryShift;
    fulfilmentMode?: string | null;
    hybridFulfilmentSchedule?: HybridFulfilmentSchedule | null;
  }> = [];
  let statusHistories: Array<{
    customerId: Types.ObjectId;
    newStatus: CustomerStatus;
    effectiveDate: string;
    changedAt?: Date;
    createdAt?: Date;
  }> = [];
  let revisions: Array<Record<string, unknown>> = [];
  let holidays: Array<Record<string, unknown>> = [];
  let customerExceptions: Array<Record<string, unknown>> = [];
  let products: Array<{
    _id: Types.ObjectId;
    name: string;
    status: string;
    deactivatedAt?: Date | null;
  }> = [];
  let monthItems: Array<{
    _id: Types.ObjectId;
    customerId: Types.ObjectId;
    deliveryDate: string;
    deliveryShift: SubscriptionDeliveryShift;
    occurrenceKey?: string | null;
    fulfilmentMode?: string | null;
    status: string;
    pickupStatus?: string | null;
    rateStatus?: string;
    scheduledQuantityBase?: number | null;
    deliveredQuantityBase?: number | null;
    extraQuantityBase?: number | null;
    pricePaiseSnapshot?: number | null;
    pricingQuantityBaseSnapshot?: number | null;
    actualAmountPaise?: number | null;
  }> = [];

  if (session) {
    customers = (await CustomerModel.find(custFilter)
      .select('_id customerCode fullName status openingBalanceAsOfDate')
      .session(session)
      .lean()) as unknown as typeof customers;
    if (customers.length > 0) {
      const custIds = customers.map((c) => c._id);
      subscriptions = (await CustomerSubscriptionModel.find({
        shopId,
        customerId: { $in: custIds },
        status: {
          $in: [
            CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE,
            CUSTOMER_SUBSCRIPTION_STATUS.PAUSED,
          ],
        },
      })
        .session(session)
        .lean()) as unknown as typeof subscriptions;
      statusHistories = (await CustomerStatusHistoryModel.find({
        shopId,
        customerId: { $in: custIds },
      })
        .sort({ effectiveDate: 1, changedAt: 1, createdAt: 1 })
        .session(session)
        .lean()) as unknown as typeof statusHistories;
      revisions =
        subscriptions.length > 0
          ? ((await CustomerSubscriptionRevisionModel.find({
              shopId,
              subscriptionId: { $in: subscriptions.map((s) => s._id) },
            })
              .sort({ revisionNumber: 1 })
              .session(session)
              .lean()) as unknown as Array<Record<string, unknown>>)
          : [];
      holidays = (await ShopHolidayModel.find({
        shopId,
        status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
        startDate: { $lte: range.endDate },
        endDateInclusive: { $gte: range.startDate },
      })
        .session(session)
        .lean()) as unknown as Array<Record<string, unknown>>;
      customerExceptions = (await CustomerDeliveryExceptionModel.find({
        shopId,
        customerId: { $in: custIds },
        status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
        startDate: { $lte: range.endDate },
        endDateInclusive: { $gte: range.startDate },
      })
        .session(session)
        .lean()) as unknown as Array<Record<string, unknown>>;
      products = (await ProductModel.find({ shopId })
        .select('_id name status deactivatedAt')
        .session(session)
        .lean()) as unknown as typeof products;
      monthItems = (await DeliveryItemModel.find({
        shopId,
        customerId: { $in: custIds },
        deliveryDate: { $gte: range.startDate, $lt: range.endDateExclusive },
      })
        .select(DELIVERY_ITEM_BILLING_SELECT)
        .session(session)
        .lean()) as unknown as typeof monthItems;
    }
  } else {
    customers = (await CustomerModel.find(custFilter)
      .select('_id customerCode fullName status openingBalanceAsOfDate')
      .lean()) as unknown as typeof customers;
    if (customers.length > 0) {
      const custIds = customers.map((c) => c._id);
      const [subs, hist, hol, ex, prods, items] = await Promise.all([
        CustomerSubscriptionModel.find({
          shopId,
          customerId: { $in: custIds },
          status: {
            $in: [
              CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE,
              CUSTOMER_SUBSCRIPTION_STATUS.PAUSED,
            ],
          },
        }).lean(),
        CustomerStatusHistoryModel.find({
          shopId,
          customerId: { $in: custIds },
        })
          .sort({ effectiveDate: 1, changedAt: 1, createdAt: 1 })
          .lean(),
        ShopHolidayModel.find({
          shopId,
          status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
          startDate: { $lte: range.endDate },
          endDateInclusive: { $gte: range.startDate },
        }).lean(),
        CustomerDeliveryExceptionModel.find({
          shopId,
          customerId: { $in: custIds },
          status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
          startDate: { $lte: range.endDate },
          endDateInclusive: { $gte: range.startDate },
        }).lean(),
        ProductModel.find({ shopId }).select('_id name status deactivatedAt').lean(),
        DeliveryItemModel.find({
          shopId,
          customerId: { $in: custIds },
          deliveryDate: { $gte: range.startDate, $lt: range.endDateExclusive },
        })
          .select(DELIVERY_ITEM_BILLING_SELECT)
          .lean(),
      ]);
      subscriptions = subs as unknown as typeof subscriptions;
      statusHistories = hist as unknown as typeof statusHistories;
      holidays = hol as unknown as Array<Record<string, unknown>>;
      customerExceptions = ex as unknown as Array<Record<string, unknown>>;
      products = prods as unknown as typeof products;
      monthItems = items as unknown as typeof monthItems;
      if (subscriptions.length > 0) {
        revisions = (await CustomerSubscriptionRevisionModel.find({
          shopId,
          subscriptionId: { $in: subscriptions.map((s) => s._id) },
        })
          .sort({ revisionNumber: 1 })
          .lean()) as unknown as Array<Record<string, unknown>>;
      }
    }
  }

  const productMap = new Map(products.map((p) => [String(p._id), p]));
  const historyByCustomer = new Map<string, typeof statusHistories>();
  for (const h of statusHistories) {
    const k = String(h.customerId);
    const list = historyByCustomer.get(k) ?? [];
    list.push(h);
    historyByCustomer.set(k, list);
  }
  const subsByCustomer = new Map<string, typeof subscriptions>();
  for (const s of subscriptions) {
    const k = String(s.customerId);
    const list = subsByCustomer.get(k) ?? [];
    list.push(s);
    subsByCustomer.set(k, list);
  }
  const revisionsBySub = new Map<string, Array<Record<string, unknown>>>();
  for (const r of revisions) {
    const k = String(r.subscriptionId);
    const list = revisionsBySub.get(k) ?? [];
    list.push(r);
    revisionsBySub.set(k, list);
  }
  const itemByOccurrenceKey = new Map<string, (typeof monthItems)[number]>();
  for (const it of monthItems) {
    if (it.occurrenceKey) {
      itemByOccurrenceKey.set(it.occurrenceKey, it);
    }
  }

  let expectedOccurrencesCount = 0;
  let generatedOccurrencesCount = 0;
  let suppressedOccurrencesCount = 0;
  let missingOccurrencesCount = 0;
  let missingHomeDeliveryOccurrencesCount = 0;
  let missingPickupOccurrencesCount = 0;
  let pendingOccurrencesCount = 0;
  let pendingHomeDeliveryOccurrencesCount = 0;
  let pendingPickupOccurrencesCount = 0;
  let rateUnavailableOccurrencesCount = 0;
  let conflictingOccurrencesCount = 0;
  const missingOccurrences: MissingDeliveryOccurrenceItem[] = [];
  const conflictingOccurrences: ConflictingDeliveryOccurrenceItem[] = [];
  const inspectedItemIds = new Set<string>();
  const customerInfoById = new Map(customers.map((c) => [String(c._id), c]));

  const inspectExistingItem = (
    existingItem: (typeof monthItems)[number],
    customerInfo: { customerCode: string; fullName: string } | undefined
  ) => {
    inspectedItemIds.add(String(existingItem._id));
    const classified = classifyDeliveryItemForBilling(existingItem);
    if (classified.kind === 'PENDING') {
      pendingOccurrencesCount += 1;
      if (classified.fulfilmentMode === FULFILMENT_MODES.STORE_PICKUP) {
        pendingPickupOccurrencesCount += 1;
      } else {
        pendingHomeDeliveryOccurrencesCount += 1;
      }
    } else if (classified.kind === 'CONFLICT') {
      conflictingOccurrencesCount += 1;
      if (conflictingOccurrences.length < 200) {
        conflictingOccurrences.push({
          deliveryItemId: String(existingItem._id),
          customerId: String(existingItem.customerId),
          customerCode: String(customerInfo?.customerCode ?? ''),
          fullName: String(customerInfo?.fullName ?? 'Customer'),
          deliveryDate: existingItem.deliveryDate,
          deliveryShift: existingItem.deliveryShift,
          fulfilmentMode: classified.fulfilmentMode,
          conflictCode: classified.conflictCode,
          message: classified.message,
        });
      }
    }
    if (hasUnresolvedBillingRate(existingItem)) {
      rateUnavailableOccurrencesCount += 1;
    }
  };
  const missingByCustomer = new Map<
    string,
    { customerId: string; customerCode: string; fullName: string; missingCount: number }
  >();

  const isProductActiveOnDate = (
    product: (typeof products)[number] | undefined,
    dateStr: string
  ) => {
    if (!product) return false;
    const prodDeactivated = product.deactivatedAt
      ? getIstBusinessDateString(new Date(product.deactivatedAt))
      : null;
    if (
      product.status === PRODUCT_STATUS.INACTIVE &&
      (!prodDeactivated || dateStr >= prodDeactivated)
    ) {
      return false;
    }
    return true;
  };

  for (const dateStr of range.dates) {
    if (dateStr > todayIst) continue;

    for (const customer of customers) {
      const cid = String(customer._id);
      if (customer.openingBalanceAsOfDate && dateStr < customer.openingBalanceAsOfDate) {
        continue;
      }

      const isActiveCust =
        dateStr === todayIst
          ? customer.status === CUSTOMER_STATUS.ACTIVE
          : resolveCustomerEligibilityOnDate(
              historyByCustomer.get(cid) ?? [],
              dateStr
            ).status === CUSTOMER_STATUS.ACTIVE;
      if (!isActiveCust) continue;

      const custSubs = subsByCustomer.get(cid) ?? [];
      for (const sub of custSubs) {
        const product = productMap.get(String(sub.productId));
        if (!isProductActiveOnDate(product, dateStr)) continue;

        const subRevs = revisionsBySub.get(String(sub._id)) ?? [];
        const rev = findRevisionCoveringDate(
          subRevs as unknown as Parameters<typeof findRevisionCoveringDate>[0],
          dateStr
        ) as
          | ({
              lifecycleStatus: string;
              deliveryShift: SubscriptionDeliveryShift;
              fulfilmentMode?: string | null;
              hybridFulfilmentSchedule?: HybridFulfilmentSchedule | null;
            } & Parameters<typeof doesRecurrenceMatchDate>[0])
          | null;
        if (!rev || rev.lifecycleStatus !== CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE) {
          continue;
        }
        if (!doesRecurrenceMatchDate(rev, dateStr)) continue;

        const sup = resolveSuppressionsForOccurrence({
          dateStr,
          shift: rev.deliveryShift,
          customerId: customer._id,
          subscriptionId: sub._id,
          productId: sub.productId,
          holidays: holidays as unknown as Parameters<
            typeof resolveSuppressionsForOccurrence
          >[0]['holidays'],
          customerExceptions: customerExceptions as unknown as Parameters<
            typeof resolveSuppressionsForOccurrence
          >[0]['customerExceptions'],
        });
        if (sup.suppressed) {
          suppressedOccurrencesCount += 1;
          continue;
        }

        const resolvedFulfilment = resolveConcreteFulfilmentForOccurrence({
          dateStr,
          shift: rev.deliveryShift,
          customerId: cid,
          subscriptionId: String(sub._id),
          productId: String(sub.productId),
          subscription: sub,
          revision: rev,
          customerExceptions: customerExceptions as unknown as FulfilmentOverrideLike[],
        });

        const occKey = buildRecurringOccurrenceKey(
          sub._id,
          dateStr,
          rev.deliveryShift
        );
        expectedOccurrencesCount += 1;
        const existingItem = itemByOccurrenceKey.get(occKey);
        if (!existingItem) {
          missingOccurrencesCount += 1;
          if (resolvedFulfilment.mode === FULFILMENT_MODES.STORE_PICKUP) {
            missingPickupOccurrencesCount += 1;
          } else {
            missingHomeDeliveryOccurrencesCount += 1;
          }
          if (missingOccurrences.length < 200) {
            missingOccurrences.push({
              customerId: cid,
              customerCode: String(customer.customerCode ?? ''),
              fullName: String(customer.fullName ?? 'Customer'),
              deliveryDate: dateStr,
              deliveryShift: rev.deliveryShift,
              sourceType: 'RECURRING_SUBSCRIPTION',
              expectedFulfilmentMode: resolvedFulfilment.mode,
              productId: String(sub.productId),
              productName: product?.name ?? 'Product',
              occurrenceKey: occKey,
            });
          }
          const cEntry = missingByCustomer.get(cid) ?? {
            customerId: cid,
            customerCode: String(customer.customerCode ?? ''),
            fullName: String(customer.fullName ?? 'Customer'),
            missingCount: 0,
          };
          cEntry.missingCount += 1;
          missingByCustomer.set(cid, cEntry);
        } else {
          generatedOccurrencesCount += 1;
          inspectExistingItem(existingItem, customer);
        }
      }

      const plannedExtras = resolvePlannedExtrasForCustomerDate({
        dateStr,
        customerId: customer._id,
        holidays: holidays as unknown as Parameters<
          typeof resolvePlannedExtrasForCustomerDate
        >[0]['holidays'],
        customerExceptions: customerExceptions as unknown as Parameters<
          typeof resolvePlannedExtrasForCustomerDate
        >[0]['customerExceptions'],
      });
      for (const extra of plannedExtras) {
        if (extra.suppression.suppressed) {
          suppressedOccurrencesCount += 1;
          continue;
        }
        const product = productMap.get(String(extra.exception.productId ?? ''));
        if (!isProductActiveOnDate(product, dateStr)) continue;

        const occKey = buildPlannedExtraOccurrenceKey(
          extra.exception._id,
          dateStr,
          extra.deliveryShift
        );
        expectedOccurrencesCount += 1;
        const existingItem = itemByOccurrenceKey.get(occKey);
        if (!existingItem) {
          missingOccurrencesCount += 1;
          missingHomeDeliveryOccurrencesCount += 1;
          if (missingOccurrences.length < 200) {
            missingOccurrences.push({
              customerId: cid,
              customerCode: String(customer.customerCode ?? ''),
              fullName: String(customer.fullName ?? 'Customer'),
              deliveryDate: dateStr,
              deliveryShift: extra.deliveryShift,
              sourceType: 'EXTRA_REQUIREMENT',
              expectedFulfilmentMode: FULFILMENT_MODES.HOME_DELIVERY,
              productId: String(extra.exception.productId),
              productName: product?.name ?? 'Product',
              occurrenceKey: occKey,
            });
          }
          const cEntry = missingByCustomer.get(cid) ?? {
            customerId: cid,
            customerCode: String(customer.customerCode ?? ''),
            fullName: String(customer.fullName ?? 'Customer'),
            missingCount: 0,
          };
          cEntry.missingCount += 1;
          missingByCustomer.set(cid, cEntry);
        } else {
          generatedOccurrencesCount += 1;
          inspectExistingItem(existingItem, customer);
        }
      }
    }
  }

  // Inspect any remaining generated items in the month (such as ad-hoc EXTRA_ORDER
  // home delivery or store pickup rows, or rows from stopped subscriptions) so
  // unresolved pending, unrated, or conflicting records are never silently omitted.
  for (const item of monthItems) {
    if (inspectedItemIds.has(String(item._id))) continue;
    inspectExistingItem(item, customerInfoById.get(String(item.customerId)));
  }

  const checkedThroughDate = range.endDate < todayIst ? range.endDate : todayIst;
  return {
    billingMonth,
    checkedThroughDate,
    expectedOccurrencesCount,
    generatedOccurrencesCount,
    suppressedOccurrencesCount,
    missingOccurrencesCount,
    missingHomeDeliveryOccurrencesCount,
    missingPickupOccurrencesCount,
    pendingOccurrencesCount,
    pendingHomeDeliveryOccurrencesCount,
    pendingPickupOccurrencesCount,
    rateUnavailableOccurrencesCount,
    conflictingOccurrencesCount,
    isComplete:
      missingOccurrencesCount === 0 &&
      pendingOccurrencesCount === 0 &&
      rateUnavailableOccurrencesCount === 0 &&
      conflictingOccurrencesCount === 0,
    missingOccurrences,
    conflictingOccurrences,
    customersWithMissingDeliveries: Array.from(missingByCustomer.values()).sort(
      (a, b) => b.missingCount - a.missingCount
    ),
  };
}

export async function getBillingSummary(
  shopId: Types.ObjectId | string,
  billingMonthInput?: string
) {
  const todayIst = getIstBusinessDateString();
  const currentMonth = todayIst.slice(0, 7);
  // Default to previous completed month when day <= 10 else current month, or explicit param
  let billingMonth = billingMonthInput?.trim() || currentMonth;
  if (!billingMonthInput) {
    const { year, monthNumber } = getMonthCalendarRange(currentMonth);
    const prevYear = monthNumber === 1 ? year - 1 : year;
    const prevMonth = monthNumber === 1 ? 12 : monthNumber - 1;
    billingMonth = `${prevYear}-${String(prevMonth).padStart(2, '0')}`;
  }
  assertValidBillingMonth(billingMonth);

  const range = getMonthCalendarRange(billingMonth);
  const [period, customers, deliveryItems, monthInvoices] = await Promise.all([
    BillingPeriodModel.findOne({ shopId, billingMonth }).lean(),
    CustomerModel.find({ shopId })
      .sort({ customerCode: 1 })
      .select(
        '_id customerCode fullName mobile status assignedEmployeeId routeId openingBalanceType openingBalancePaise openingBalanceAsOfDate openingBalanceConsumed'
      )
      .lean(),
    DeliveryItemModel.find({
      shopId,
      deliveryDate: { $gte: range.startDate, $lt: range.endDateExclusive },
    })
      .select(DELIVERY_ITEM_BILLING_SELECT)
      .lean(),
    InvoiceModel.find({
      shopId,
      billingMonth,
      invoiceStatus: INVOICE_STATUS.POSTED,
    })
      .select(
        '_id customerId invoiceNumber invoiceType invoiceTotalPaise advanceAppliedPaiseAtIssue issueDate dueDate'
      )
      .lean(),
  ]);

  const customerMap = new Map(customers.map((c) => [String(c._id), c]));
  const regularInvoiceByCustomer = new Map<string, (typeof monthInvoices)[number]>();
  const supplementalCountByCustomer = new Map<string, number>();

  for (const inv of monthInvoices) {
    const cid = String(inv.customerId);
    if (inv.invoiceType === INVOICE_TYPES.REGULAR_MONTHLY) {
      regularInvoiceByCustomer.set(cid, inv);
    } else {
      supplementalCountByCustomer.set(
        cid,
        (supplementalCountByCustomer.get(cid) ?? 0) + 1
      );
    }
  }

  interface CustomerMonthBucket {
    customerId: string;
    pendingCount: number;
    pendingPickupCount: number;
    rateUnavailableCount: number;
    conflictingCount: number;
    unlockedDeliveredCount: number;
    unlockedDeliveredPaise: number;
    unlockedPickupCount: number;
    unlockedPickupPaise: number;
    preCutoverExcludedCount: number;
    preCutoverExcludedPaise: number;
    lockedDeliveredCount: number;
    lockedDeliveredPaise: number;
    lockedPickupCount: number;
    lockedPickupPaise: number;
  }

  const buckets = new Map<string, CustomerMonthBucket>();
  const ensureBucket = (cid: string): CustomerMonthBucket => {
    let b = buckets.get(cid);
    if (!b) {
      b = {
        customerId: cid,
        pendingCount: 0,
        pendingPickupCount: 0,
        rateUnavailableCount: 0,
        conflictingCount: 0,
        unlockedDeliveredCount: 0,
        unlockedDeliveredPaise: 0,
        unlockedPickupCount: 0,
        unlockedPickupPaise: 0,
        preCutoverExcludedCount: 0,
        preCutoverExcludedPaise: 0,
        lockedDeliveredCount: 0,
        lockedDeliveredPaise: 0,
        lockedPickupCount: 0,
        lockedPickupPaise: 0,
      };
      buckets.set(cid, b);
    }
    return b;
  };

  for (const item of deliveryItems) {
    const cid = String(item.customerId);
    const bucket = ensureBucket(cid);
    const cust = customerMap.get(cid);
    const cutoverDate = cust?.openingBalanceAsOfDate ?? null;
    const classified = classifyDeliveryItemForBilling(item);

    if (classified.kind === 'PENDING') {
      bucket.pendingCount += 1;
      if (classified.fulfilmentMode === FULFILMENT_MODES.STORE_PICKUP) {
        bucket.pendingPickupCount += 1;
      }
    } else if (classified.kind === 'CONFLICT') {
      bucket.conflictingCount += 1;
    }
    if (hasUnresolvedBillingRate(item)) {
      bucket.rateUnavailableCount += 1;
    }
    if (classified.kind === 'ELIGIBLE') {
      const isPickup = classified.fulfilmentMode === FULFILMENT_MODES.STORE_PICKUP;
      if (item.billingLockStatus === DELIVERY_BILLING_LOCK_STATUS.LOCKED) {
        bucket.lockedDeliveredCount += 1;
        bucket.lockedDeliveredPaise += classified.billableAmountPaise;
        if (isPickup) {
          bucket.lockedPickupCount += 1;
          bucket.lockedPickupPaise += classified.billableAmountPaise;
        }
      } else if (cutoverDate && item.deliveryDate < cutoverDate) {
        bucket.preCutoverExcludedCount += 1;
        bucket.preCutoverExcludedPaise += classified.billableAmountPaise;
      } else {
        bucket.unlockedDeliveredCount += 1;
        bucket.unlockedDeliveredPaise += classified.billableAmountPaise;
        if (isPickup) {
          bucket.unlockedPickupCount += 1;
          bucket.unlockedPickupPaise += classified.billableAmountPaise;
        }
      }
    }
  }

  let eligibleUninvoicedCustomersCount = 0;
  let alreadyInvoicedCustomersCount = 0;
  let supplementalCandidatesCount = 0;
  let blockedPendingCount = 0;
  let blockedUnresolvedRateCount = 0;
  let blockedConflictingCount = 0;
  let totalUnbilledDeliveredAmountPaise = 0;
  let totalPostedInvoiceAmountPaise = 0;
  let totalPendingItems = 0;
  let totalRateUnavailableItems = 0;
  let totalPreCutoverExcludedCount = 0;

  for (const inv of monthInvoices) {
    totalPostedInvoiceAmountPaise += Number(inv.invoiceTotalPaise ?? 0);
  }

  const customerSummaries = customers
    .filter((c) => {
      const cid = String(c._id);
      return buckets.has(cid) || regularInvoiceByCustomer.has(cid);
    })
    .map((c) => {
      const cid = String(c._id);
      const b = ensureBucket(cid);
      const regInv = regularInvoiceByCustomer.get(cid) ?? null;
      const suppCount = supplementalCountByCustomer.get(cid) ?? 0;

      totalPendingItems += b.pendingCount;
      totalRateUnavailableItems += b.rateUnavailableCount;
      totalUnbilledDeliveredAmountPaise += b.unlockedDeliveredPaise;
      totalPreCutoverExcludedCount += b.preCutoverExcludedCount;

      let eligibilityStatus:
        | 'READY'
        | 'ALREADY_INVOICED'
        | 'SUPPLEMENTAL_CANDIDATE'
        | 'BLOCKED_PENDING'
        | 'BLOCKED_UNRESOLVED_RATE'
        | 'BLOCKED_CONFLICTING_RECORDS'
        | 'NO_BILLABLE_DELIVERIES';

      if (
        regInv &&
        b.unlockedDeliveredCount > 0 &&
        b.pendingCount === 0 &&
        b.rateUnavailableCount === 0 &&
        b.conflictingCount === 0
      ) {
        eligibilityStatus = 'SUPPLEMENTAL_CANDIDATE';
        alreadyInvoicedCustomersCount += 1;
        supplementalCandidatesCount += 1;
      } else if (regInv) {
        eligibilityStatus = 'ALREADY_INVOICED';
        alreadyInvoicedCustomersCount += 1;
      } else if (b.conflictingCount > 0) {
        eligibilityStatus = 'BLOCKED_CONFLICTING_RECORDS';
        blockedConflictingCount += 1;
      } else if (b.rateUnavailableCount > 0) {
        eligibilityStatus = 'BLOCKED_UNRESOLVED_RATE';
        blockedUnresolvedRateCount += 1;
      } else if (b.pendingCount > 0) {
        eligibilityStatus = 'BLOCKED_PENDING';
        blockedPendingCount += 1;
      } else if (b.unlockedDeliveredCount > 0) {
        eligibilityStatus = 'READY';
        eligibleUninvoicedCustomersCount += 1;
      } else {
        eligibilityStatus = 'NO_BILLABLE_DELIVERIES';
      }

      return {
        customerId: cid,
        customerCode: String(c.customerCode ?? ''),
        fullName: String(c.fullName ?? 'Customer'),
        mobile: String(c.mobile ?? ''),
        customerStatus: c.status ?? CUSTOMER_STATUS.ACTIVE,
        eligibilityStatus,
        regularInvoiceId: regInv ? String(regInv._id) : null,
        regularInvoiceNumber: regInv?.invoiceNumber ?? null,
        regularInvoiceTotalPaise:
          regInv && regInv.invoiceTotalPaise !== undefined && regInv.invoiceTotalPaise !== null
            ? Number(regInv.invoiceTotalPaise)
            : null,
        supplementalInvoicesCount: suppCount,
        pendingCount: b.pendingCount,
        pendingPickupCount: b.pendingPickupCount,
        rateUnavailableCount: b.rateUnavailableCount,
        conflictingCount: b.conflictingCount,
        unlockedDeliveredCount: b.unlockedDeliveredCount,
        unlockedDeliveredPaise: b.unlockedDeliveredPaise,
        unlockedPickupCount: b.unlockedPickupCount,
        unlockedPickupPaise: b.unlockedPickupPaise,
        preCutoverExcludedCount: b.preCutoverExcludedCount,
        preCutoverExcludedPaise: b.preCutoverExcludedPaise,
        lockedDeliveredCount: b.lockedDeliveredCount,
        lockedDeliveredPaise: b.lockedDeliveredPaise,
        lockedPickupCount: b.lockedPickupCount,
        lockedPickupPaise: b.lockedPickupPaise,
      };
    });

  return {
    billingMonth,
    currentMonth,
    isMonthCompleted: billingMonth < currentMonth,
    periodStartDate: range.startDate,
    periodEndDate: range.endDate,
    periodEndDateExclusive: range.endDateExclusive,
    daysInMonth: range.daysInMonth,
    billingPeriod: period,
    totals: {
      totalCustomersWithActivity: customerSummaries.length,
      eligibleUninvoicedCustomersCount,
      alreadyInvoicedCustomersCount,
      supplementalCandidatesCount,
      blockedPendingCount,
      blockedUnresolvedRateCount,
      blockedConflictingCount,
      totalPendingItems,
      totalRateUnavailableItems,
      totalPreCutoverExcludedCount,
      totalUnbilledDeliveredAmountPaise,
      postedInvoicesCount: monthInvoices.length,
      totalPostedInvoiceAmountPaise,
    },
    customers: customerSummaries,
  };
}

export async function previewCustomerMonthlyInvoice(
  shopId: Types.ObjectId | string,
  input: {
    customerId: string;
    billingMonth: string;
    invoiceType?: InvoiceType;
    supplementsInvoiceId?: string | null;
    includePreCutoverDeliveries?: boolean;
    additionalChargePaise?: number;
    discountPaise?: number;
  }
) {
  assertValidBillingMonth(input.billingMonth);
  const todayIst = getIstBusinessDateString();
  const currentMonth = todayIst.slice(0, 7);
  const isMonthCompleted = input.billingMonth < currentMonth;
  const range = getMonthCalendarRange(input.billingMonth);
  const invoiceType = input.invoiceType ?? INVOICE_TYPES.REGULAR_MONTHLY;
  const includePreCutover = Boolean(input.includePreCutoverDeliveries);
  const additionalChargePaise = input.additionalChargePaise ?? 0;
  const discountPaise = input.discountPaise ?? 0;

  const [shop, customer, period, existingInvoices, monthItems, account, completeness] =
    await Promise.all([
      ShopModel.findById(shopId).lean(),
      CustomerModel.findOne({ _id: input.customerId, shopId }).lean(),
      BillingPeriodModel.findOne({ shopId, billingMonth: input.billingMonth }).lean(),
      InvoiceModel.find({
        shopId,
        customerId: input.customerId,
        billingMonth: input.billingMonth,
        invoiceStatus: INVOICE_STATUS.POSTED,
      }).lean(),
      DeliveryItemModel.find({
        shopId,
        customerId: input.customerId,
        deliveryDate: { $gte: range.startDate, $lt: range.endDateExclusive },
      })
        .sort({ deliveryDate: 1, deliveryShift: 1, _id: 1 })
        .lean(),
      computeAuthoritativeCustomerAccount(shopId, input.customerId),
      getMonthlyBillingCompleteness(shopId, input.billingMonth, input.customerId),
    ]);

  if (!shop) {
    throw new AppError(404, 'SHOP_NOT_FOUND', 'Shop not found.');
  }
  if (!customer) {
    throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer not found.');
  }

  const existingRegular = existingInvoices.find(
    (inv) => inv.invoiceType === INVOICE_TYPES.REGULAR_MONTHLY
  );

  const classifiedMonth = monthItems.map((item) => ({
    item,
    classified: classifyDeliveryItemForBilling(item),
    rateUnavailable: hasUnresolvedBillingRate(item),
  }));
  const pendingItems = classifiedMonth
    .filter((entry) => entry.classified.kind === 'PENDING')
    .map((entry) => entry.item);
  const pendingPickupItems = classifiedMonth
    .filter(
      (entry) =>
        entry.classified.kind === 'PENDING' &&
        entry.classified.fulfilmentMode === FULFILMENT_MODES.STORE_PICKUP
    )
    .map((entry) => entry.item);
  const rateUnavailableItems = classifiedMonth
    .filter((entry) => entry.rateUnavailable)
    .map((entry) => entry.item);
  const conflictingItems = classifiedMonth.filter(
    (entry) => entry.classified.kind === 'CONFLICT'
  );

  const cutoverDate = customer.openingBalanceAsOfDate ?? null;
  const deliveredUnlocked = classifiedMonth
    .filter(
      (entry) =>
        entry.classified.kind === 'ELIGIBLE' &&
        entry.item.billingLockStatus !== DELIVERY_BILLING_LOCK_STATUS.LOCKED
    )
    .map((entry) => entry.item);

  const preCutoverExcludedItems = cutoverDate
    ? deliveredUnlocked.filter((i) => i.deliveryDate < cutoverDate)
    : [];

  const eligibleItems = includePreCutover
    ? deliveredUnlocked
    : deliveredUnlocked.filter(
        (i) => !cutoverDate || i.deliveryDate >= cutoverDate
      );

  const fulfilmentSummary = buildInvoiceFulfilmentSummary(eligibleItems);

  const groupedLines = groupDeliveryItemsForInvoiceLines(
    eligibleItems as unknown as Array<Record<string, unknown>>
  );
  const deliverySubtotalPaise = groupedLines.reduce(
    (sum, line) => sum + line.lineAmountPaise,
    0
  );

  const regularSubscriptionSubtotalPaise = eligibleItems
    .filter((i) => i.sourceType === DELIVERY_ITEM_SOURCE_TYPES.RECURRING_SUBSCRIPTION)
    .reduce((sum, i) => sum + Number(i.actualAmountPaise ?? 0), 0);
  const extraDeliveriesSubtotalPaise = eligibleItems
    .filter((i) => i.sourceType === DELIVERY_ITEM_SOURCE_TYPES.EXTRA_ORDER)
    .reduce((sum, i) => sum + Number(i.actualAmountPaise ?? 0), 0);

  const deliveredDaysSet = new Set(eligibleItems.map((i) => i.deliveryDate));
  const deliveredVisitsSet = new Set(
    eligibleItems.map((i) => String(i.deliveryStopId))
  );

  if (additionalChargePaise < 0 || !Number.isInteger(additionalChargePaise)) {
    throw new AppError(
      400,
      'INVALID_ADDITIONAL_CHARGE',
      'Additional charge must be a non-negative integer in paise.'
    );
  }
  if (discountPaise < 0 || !Number.isInteger(discountPaise)) {
    throw new AppError(
      400,
      'INVALID_DISCOUNT',
      'Discount must be a non-negative integer in paise.'
    );
  }
  const invoiceTotalPaise =
    deliverySubtotalPaise + additionalChargePaise - discountPaise;
  if (invoiceTotalPaise < 0) {
    throw new AppError(
      400,
      'DISCOUNT_EXCEEDS_INVOICE_TOTAL',
      'Pre-posting discount cannot make the invoice total negative.'
    );
  }

  const blockers: Array<{ code: string; message: string }> = [];
  const warnings: Array<{ code: string; message: string }> = [];

  if (period && period.status === BILLING_PERIOD_STATUS.CLOSED) {
    blockers.push({
      code: 'BILLING_PERIOD_CLOSED',
      message: `Billing period ${input.billingMonth} is closed.`,
    });
  }
  if (invoiceType === INVOICE_TYPES.REGULAR_MONTHLY && !isMonthCompleted) {
    blockers.push({
      code: 'MONTH_NOT_COMPLETED',
      message: `Regular monthly invoice for ${input.billingMonth} cannot be finalized until the calendar month finishes.`,
    });
    warnings.push({
      code: 'CURRENT_MONTH_LIVE_PREVIEW',
      message:
        'Live current-month unbilled estimate only. Final monthly billing opens after the month ends.',
    });
  }
  if (invoiceType === INVOICE_TYPES.REGULAR_MONTHLY && existingRegular) {
    blockers.push({
      code: 'DUPLICATE_MONTHLY_INVOICE',
      message: `Regular monthly invoice ${existingRegular.invoiceNumber} is already posted for ${input.billingMonth}.`,
    });
  }
  if (invoiceType === INVOICE_TYPES.SUPPLEMENTAL && !existingRegular) {
    blockers.push({
      code: 'REGULAR_INVOICE_REQUIRED_FOR_SUPPLEMENTAL',
      message: `A posted regular monthly invoice for ${input.billingMonth} is required before creating a supplemental invoice.`,
    });
  }
  if (pendingItems.length > 0) {
    const pickupNote =
      pendingPickupItems.length > 0
        ? ` (including ${pendingPickupItems.length} store pickup item(s))`
        : '';
    blockers.push({
      code: 'PENDING_DELIVERIES_EXIST',
      message: `${pendingItems.length} pending delivery/pickup item(s)${pickupNote} remain in ${input.billingMonth}. Complete, cancel, or mark not delivered/not collected first.`,
    });
  }
  if (conflictingItems.length > 0) {
    blockers.push({
      code: 'CONFLICTING_DELIVERY_RECORDS',
      message: `${conflictingItems.length} delivery/pickup item(s) have conflicting status, quantity, or pricing snapshots in ${input.billingMonth}. Resolve them before posting.`,
    });
  }
  if (rateUnavailableItems.length > 0) {
    blockers.push({
      code: 'UNRESOLVED_DELIVERY_RATES',
      message: `${rateUnavailableItems.length} delivery item(s) have unresolved product rates.`,
    });
  }
  if (eligibleItems.length === 0) {
    blockers.push({
      code: 'NO_BILLABLE_DELIVERIES',
      message: 'No unlocked completed deliveries or pickups are eligible to bill in this period.',
    });
  }

  if (
    customer.openingBalanceType !== 'NONE' &&
    Number(customer.openingBalancePaise ?? 0) > 0 &&
    !customer.openingBalanceConsumed
  ) {
    blockers.push({
      code: 'OPENING_BALANCE_NOT_INITIALIZED',
      message: `Customer has an uninitialized opening ${customer.openingBalanceType.toLowerCase()} balance of ₹${(customer.openingBalancePaise / 100).toFixed(2)}. Initialize opening balances into the ledger before posting.`,
    });
    warnings.push({
      code: 'UNCONSUMED_OPENING_BALANCE',
      message: `Customer has an unmigrated opening ${customer.openingBalanceType.toLowerCase()} balance of ₹${(customer.openingBalancePaise / 100).toFixed(2)}.`,
    });
  }
  if (
    invoiceType === INVOICE_TYPES.REGULAR_MONTHLY &&
    completeness.missingOccurrencesCount > 0
  ) {
    const missingPickupNote =
      completeness.missingPickupOccurrencesCount > 0
        ? ` (including ${completeness.missingPickupOccurrencesCount} store pickup occurrence(s))`
        : '';
    blockers.push({
      code: 'MISSING_EXPECTED_DELIVERIES',
      message: `${completeness.missingOccurrencesCount} expected subscription/planned-extra occurrence(s)${missingPickupNote} have not been generated or suppressed in ${input.billingMonth}. Reconcile deliveries and pickups before posting.`,
    });
  }

  const preCutoverDates = Array.from(
    new Set(preCutoverExcludedItems.map((i) => i.deliveryDate))
  ).sort();
  const preCutoverExcludedAmountPaise = preCutoverExcludedItems.reduce(
    (sum, i) => sum + Number(i.actualAmountPaise ?? 0),
    0
  );

  if (preCutoverExcludedItems.length > 0 && !includePreCutover) {
    warnings.push({
      code: 'PRE_CUTOVER_DELIVERIES_EXCLUDED',
      message: `${preCutoverExcludedItems.length} completed delivery item(s) before opening balance cutover date ${cutoverDate} are excluded by default.`,
    });
  }
  if (preCutoverExcludedItems.length > 0 && includePreCutover) {
    warnings.push({
      code: 'POTENTIAL_DOUBLE_CHARGING_PRE_CUTOVER',
      message: `Warning: Including ${preCutoverExcludedItems.length} pre-cutover delivery item(s) (₹${(preCutoverExcludedAmountPaise / 100).toFixed(2)}) may double-charge deliveries already covered in the customer's opening balance. Explicit confirmation and reason are required.`,
    });
  }

  const previousOutstandingSnapshotPaise = account.outstandingObligationsPaise;
  const availableAdvanceSnapshotPaise = account.unappliedAdvancePaise;
  const projectedAdvanceAppliedPaise = Math.min(
    invoiceTotalPaise,
    availableAdvanceSnapshotPaise
  );
  const projectedPayableAfterAdvancePaise =
    invoiceTotalPaise - projectedAdvanceAppliedPaise;

  const defaultDueDays = shop.defaultInvoiceDueDays ?? 7;
  const dueDate = addDaysToBusinessDate(todayIst, defaultDueDays);

  return {
    previewOnly: true,
    billingMonth: input.billingMonth,
    invoiceType,
    isMonthCompleted,
    canPostInvoice: blockers.length === 0,
    blockers,
    warnings,
    periodStatus: period?.status ?? BILLING_PERIOD_STATUS.OPEN,
    issueDateEstimate: todayIst,
    dueDateEstimate: dueDate,
    periodStartDate: range.startDate,
    periodEndDate: range.endDate,
    periodEndDateExclusive: range.endDateExclusive,
    daysInMonth: range.daysInMonth,
    customerSnapshot: buildCustomerSnapshot(
      customer as unknown as Record<string, unknown>
    ),
    shopSnapshot: buildShopSnapshot(shop as unknown as Record<string, unknown>),
    deliveredCalendarDaysCount: deliveredDaysSet.size,
    deliveredVisitsCount: deliveredVisitsSet.size,
    sourceDeliveryItemCount: eligibleItems.length,
    fulfilmentSummary,
    groupedLines,
    regularSubscriptionSubtotalPaise,
    extraDeliveriesSubtotalPaise,
    deliverySubtotalPaise,
    additionalChargePaise,
    discountPaise,
    invoiceTotalPaise,
    previousOutstandingSnapshotPaise,
    availableAdvanceSnapshotPaise,
    projectedAdvanceAppliedPaise,
    projectedPayableAfterAdvancePaise,
    preCutoverExcludedCount: preCutoverExcludedItems.length,
    preCutoverExcludedAmountPaise,
    preCutoverDates,
    completenessSummary: {
      expectedOccurrencesCount: completeness.expectedOccurrencesCount,
      generatedOccurrencesCount: completeness.generatedOccurrencesCount,
      suppressedOccurrencesCount: completeness.suppressedOccurrencesCount,
      missingOccurrencesCount: completeness.missingOccurrencesCount,
      missingHomeDeliveryOccurrencesCount:
        completeness.missingHomeDeliveryOccurrencesCount,
      missingPickupOccurrencesCount: completeness.missingPickupOccurrencesCount,
      pendingPickupOccurrencesCount: completeness.pendingPickupOccurrencesCount,
      conflictingOccurrencesCount: completeness.conflictingOccurrencesCount,
      missingOccurrences: completeness.missingOccurrences.slice(0, 20),
    },
    pendingItemsCount: pendingItems.length,
    pendingPickupItemsCount: pendingPickupItems.length,
    conflictingItemsCount: conflictingItems.length,
    rateUnavailableItemsCount: rateUnavailableItems.length,
    existingRegularInvoice: existingRegular
      ? {
          _id: String(existingRegular._id),
          invoiceNumber: existingRegular.invoiceNumber,
          invoiceTotalPaise: existingRegular.invoiceTotalPaise,
        }
      : null,
    sourceItems: eligibleItems.map((i) => ({
      deliveryItemId: String(i._id),
      deliveryDate: i.deliveryDate,
      deliveryShift: i.deliveryShift,
      sourceType: i.sourceType,
      fulfilmentMode: resolveFulfilmentMode(i.fulfilmentMode),
      pickupStatus: i.pickupStatus ?? null,
      extraQuantityBase: Number(i.extraQuantityBase ?? 0),
      productNameSnapshot: i.productNameSnapshot,
      displayUnitSnapshot: i.displayUnitSnapshot,
      deliveredQuantityBase: i.deliveredQuantityBase,
      pricePaiseSnapshot: i.pricePaiseSnapshot,
      pricingQuantityBaseSnapshot: i.pricingQuantityBaseSnapshot,
      pricingModeSnapshot: i.pricingModeSnapshot,
      actualAmountPaise: i.actualAmountPaise,
    })),
  };
}

export async function generateCustomerInvoice(
  shopId: Types.ObjectId | string,
  actorUserId: Types.ObjectId | string,
  actorRole: UserRole,
  input: {
    customerId: string;
    billingMonth: string;
    invoiceType?: InvoiceType;
    supplementsInvoiceId?: string | null;
    reissuedFromInvoiceId?: string | null;
    includePreCutoverDeliveries?: boolean;
    confirmPreCutoverInclusion?: boolean;
    preCutoverReason?: string | null;
    issueDate?: string;
    dueDate?: string;
    additionalChargePaise?: number;
    additionalChargeDescription?: string | null;
    discountPaise?: number;
    discountDescription?: string | null;
    notes?: string | null;
    operationId: string;
  },
  options?: { suppressNotification?: boolean }
) {
  assertValidBillingMonth(input.billingMonth);
  const todayIst = getIstBusinessDateString();
  const currentMonth = todayIst.slice(0, 7);
  const invoiceType = input.invoiceType ?? INVOICE_TYPES.REGULAR_MONTHLY;
  const issueDate = input.issueDate?.trim() || todayIst;
  if (!isValidBusinessDateString(issueDate)) {
    throw new AppError(400, 'INVALID_ISSUE_DATE', 'Issue date must be YYYY-MM-DD.');
  }

  const additionalChargePaise = input.additionalChargePaise ?? 0;
  const discountPaise = input.discountPaise ?? 0;
  if (
    !Number.isSafeInteger(additionalChargePaise) ||
    additionalChargePaise < 0 ||
    additionalChargePaise > MAX_FINANCIAL_TRANSACTION_PAISE
  ) {
    throw new AppError(
      400,
      'INVALID_ADDITIONAL_CHARGE',
      'Additional charge must be a non-negative integer in paise.'
    );
  }
  if (
    !Number.isSafeInteger(discountPaise) ||
    discountPaise < 0 ||
    discountPaise > MAX_FINANCIAL_TRANSACTION_PAISE
  ) {
    throw new AppError(
      400,
      'INVALID_DISCOUNT',
      'Discount must be a non-negative integer in paise.'
    );
  }

  if (invoiceType === INVOICE_TYPES.REGULAR_MONTHLY && input.billingMonth >= currentMonth) {
    throw new AppError(
      409,
      'MONTH_NOT_COMPLETED',
      `Regular monthly invoices for ${input.billingMonth} cannot be posted before the calendar month completes.`
    );
  }

  const payloadForHash = {
    customerId: input.customerId,
    billingMonth: input.billingMonth,
    invoiceType,
    supplementsInvoiceId: input.supplementsInvoiceId ?? null,
    reissuedFromInvoiceId: input.reissuedFromInvoiceId ?? null,
    includePreCutoverDeliveries: Boolean(input.includePreCutoverDeliveries),
    issueDate,
    dueDate: input.dueDate ?? null,
    additionalChargePaise,
    discountPaise,
  };

  return runFinancialTransaction(async (session) => {
    const replay = await checkFinancialIdempotentReplay<Record<string, unknown>>({
      shopId,
      actorUserId,
      operationType: 'GENERATE_INVOICE',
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
      input.billingMonth,
      session,
      'generate invoices'
    );

    const period = await ensureOrGetBillingPeriod(
      shopId,
      input.billingMonth,
      actorUserId,
      session
    );

    const existingPostedInvoices = await InvoiceModel.find({
      shopId,
      customerId: customer._id,
      billingMonth: input.billingMonth,
      invoiceStatus: INVOICE_STATUS.POSTED,
    })
      .session(session ?? null)
      .lean();

    const existingRegular = existingPostedInvoices.find(
      (i) => i.invoiceType === INVOICE_TYPES.REGULAR_MONTHLY
    );

    if (invoiceType === INVOICE_TYPES.REGULAR_MONTHLY && existingRegular) {
      throw new AppError(
        409,
        'DUPLICATE_MONTHLY_INVOICE',
        `Regular monthly invoice ${existingRegular.invoiceNumber} is already posted for ${input.billingMonth}.`
      );
    }

    let linkedSupplementTargetId: Types.ObjectId | null = null;
    if (invoiceType === INVOICE_TYPES.SUPPLEMENTAL) {
      if (input.supplementsInvoiceId) {
        const target = await InvoiceModel.findOne({
          _id: input.supplementsInvoiceId,
          shopId,
          customerId: customer._id,
          billingMonth: input.billingMonth,
          invoiceStatus: INVOICE_STATUS.POSTED,
        })
          .session(session ?? null)
          .lean();
        if (!target) {
          throw new AppError(
            404,
            'SUPPLEMENTAL_BASE_INVOICE_NOT_FOUND',
            'Target posted invoice for supplemental billing was not found.'
          );
        }
        linkedSupplementTargetId = target._id;
      } else {
        if (!existingRegular) {
          throw new AppError(
            409,
            'REGULAR_INVOICE_REQUIRED_FOR_SUPPLEMENTAL',
            `Post the regular monthly invoice for ${input.billingMonth} before issuing a supplemental invoice.`
          );
        }
        linkedSupplementTargetId = existingRegular._id;
      }
    }

    const range = getMonthCalendarRange(input.billingMonth);
    const dueDate =
      input.dueDate?.trim() ||
      addDaysToBusinessDate(issueDate, shop.defaultInvoiceDueDays ?? 7);
    if (!isValidBusinessDateString(dueDate) || dueDate < issueDate) {
      throw new AppError(
        400,
        'INVALID_DUE_DATE',
        'Due date must be a valid YYYY-MM-DD business date on or after issue date.'
      );
    }

    const monthItems = await DeliveryItemModel.find({
      shopId,
      customerId: customer._id,
      deliveryDate: { $gte: range.startDate, $lt: range.endDateExclusive },
    })
      .sort({ deliveryDate: 1, deliveryShift: 1, _id: 1 })
      .session(session ?? null)
      .lean();

    const classifiedMonth = monthItems.map((item) => ({
      item,
      classified: classifyDeliveryItemForBilling(item),
      rateUnavailable: hasUnresolvedBillingRate(item),
    }));

    const pendingItems = classifiedMonth.filter(
      (entry) => entry.classified.kind === 'PENDING'
    );
    if (pendingItems.length > 0) {
      const pendingPickupCount = pendingItems.filter(
        (entry) =>
          entry.classified.fulfilmentMode === FULFILMENT_MODES.STORE_PICKUP
      ).length;
      const pickupNote =
        pendingPickupCount > 0
          ? ` (including ${pendingPickupCount} store pickup item(s))`
          : '';
      throw new AppError(
        409,
        'PENDING_DELIVERIES_EXIST',
        `Cannot generate invoice while ${pendingItems.length} pending delivery/pickup item(s)${pickupNote} remain in ${input.billingMonth}.`
      );
    }

    const conflictingItems = classifiedMonth.filter(
      (entry) => entry.classified.kind === 'CONFLICT'
    );
    if (conflictingItems.length > 0) {
      throw new AppError(
        409,
        'CONFLICTING_DELIVERY_RECORDS',
        `Cannot generate invoice while ${conflictingItems.length} delivery/pickup item(s) have conflicting status, quantity, or pricing snapshots in ${input.billingMonth}.`
      );
    }

    const rateUnavailable = classifiedMonth.filter(
      (entry) => entry.rateUnavailable
    );
    if (rateUnavailable.length > 0) {
      throw new AppError(
        409,
        'UNRESOLVED_DELIVERY_RATES',
        `Cannot generate invoice while ${rateUnavailable.length} delivery item(s) have unresolved rates.`
      );
    }

    if (invoiceType === INVOICE_TYPES.REGULAR_MONTHLY) {
      const completeness = await getMonthlyBillingCompleteness(
        shopId,
        input.billingMonth,
        String(customer._id),
        session
      );
      if (completeness.missingOccurrencesCount > 0) {
        const pickupNote =
          completeness.missingPickupOccurrencesCount > 0
            ? ` (including ${completeness.missingPickupOccurrencesCount} store pickup occurrence(s))`
            : '';
        throw new AppError(
          409,
          'MISSING_EXPECTED_DELIVERIES',
          `Cannot finalize monthly invoice: ${completeness.missingOccurrencesCount} expected occurrence(s)${pickupNote} are missing in ${input.billingMonth}. Reconcile deliveries and pickups first.`
        );
      }
      if (completeness.conflictingOccurrencesCount > 0) {
        throw new AppError(
          409,
          'CONFLICTING_DELIVERY_RECORDS',
          `Cannot finalize monthly invoice: ${completeness.conflictingOccurrencesCount} conflicting delivery/pickup record(s) exist in ${input.billingMonth}.`
        );
      }
    }

    const cutoverDate = customer.openingBalanceAsOfDate ?? null;
    const includePreCutover = Boolean(input.includePreCutoverDeliveries);
    const eligibleItems = classifiedMonth
      .filter(
        (entry) =>
          entry.classified.kind === 'ELIGIBLE' &&
          entry.item.billingLockStatus !== DELIVERY_BILLING_LOCK_STATUS.LOCKED &&
          (includePreCutover || !cutoverDate || entry.item.deliveryDate >= cutoverDate)
      )
      .map((entry) => entry.item);

    if (eligibleItems.length === 0) {
      throw new AppError(
        409,
        'NO_BILLABLE_DELIVERIES',
        'No unlocked completed deliveries or pickups are available to bill for this customer and month.'
      );
    }

    const fulfilmentSummary = buildInvoiceFulfilmentSummary(eligibleItems);

    const preCutoverIncludedItems = cutoverDate
      ? eligibleItems.filter((i) => i.deliveryDate < cutoverDate)
      : [];
    const preCutoverIncludedDates = Array.from(
      new Set(preCutoverIncludedItems.map((i) => i.deliveryDate))
    ).sort();
    const preCutoverIncludedAmountPaise = preCutoverIncludedItems.reduce(
      (sum, i) => sum + Number(i.actualAmountPaise ?? 0),
      0
    );

    if (preCutoverIncludedItems.length > 0) {
      if (!input.confirmPreCutoverInclusion) {
        throw new AppError(
          400,
          'PRE_CUTOVER_CONFIRMATION_REQUIRED',
          'Explicit confirmation is required before billing pre-cutover deliveries.'
        );
      }
      if (!input.preCutoverReason || input.preCutoverReason.trim().length < 3) {
        throw new AppError(
          400,
          'PRE_CUTOVER_REASON_REQUIRED',
          'A clear reason (at least 3 characters) is required when including pre-cutover deliveries.'
        );
      }
    }

    const groupedLines = groupDeliveryItemsForInvoiceLines(
      eligibleItems as unknown as Array<Record<string, unknown>>
    );
    const deliverySubtotalPaise = groupedLines.reduce(
      (sum, l) => sum + l.lineAmountPaise,
      0
    );
    const invoiceTotalPaise =
      deliverySubtotalPaise + additionalChargePaise - discountPaise;

    if (invoiceTotalPaise < 0 || invoiceTotalPaise > MAX_FINANCIAL_TRANSACTION_PAISE * 10) {
      throw new AppError(
        400,
        'INVALID_INVOICE_TOTAL',
        'Invoice total must be non-negative and within valid monetary bounds.'
      );
    }

    const preInvoiceAccount = await computeAuthoritativeCustomerAccount(
      shopId,
      customer._id,
      session
    );

    const invoiceNumber = await allocateFinancialNumber({
      shopId,
      kind: 'INVOICE',
      monthTag: input.billingMonth,
      prefixOverride: shop.invoicePrefix,
      session,
    });

    const invoiceObjectId = new mongoose.Types.ObjectId();
    const now = new Date();
    const eligibleIds = eligibleItems.map((i) => i._id);

    // Atomic conditional lock on source DeliveryItems (both home deliveries and store pickups)
    const lockResult = await DeliveryItemModel.updateMany(
      {
        _id: { $in: eligibleIds },
        shopId,
        customerId: customer._id,
        status: DELIVERY_ITEM_STATUS.DELIVERED,
        billingLockStatus: { $ne: DELIVERY_BILLING_LOCK_STATUS.LOCKED },
        ...(fulfilmentSummary.hasStorePickup
          ? {
              pickupStatus: {
                $in: [
                  PICKUP_ITEM_STATUS.COLLECTED,
                  PICKUP_ITEM_STATUS.PARTIALLY_COLLECTED,
                  null,
                ],
              },
            }
          : {}),
      },
      {
        $set: {
          billingLockStatus: DELIVERY_BILLING_LOCK_STATUS.LOCKED,
          lockedInvoiceId: invoiceObjectId,
          lockedAt: now,
          lockedBy: actorUserId,
        },
        $inc: { version: 1 },
      },
      session ? { session } : undefined
    );

    if (lockResult.modifiedCount !== eligibleIds.length) {
      throw new AppError(
        409,
        'DELIVERY_BILLING_LOCK_CONFLICT',
        'One or more deliveries were already locked or modified concurrently. Please refresh and retry.'
      );
    }

    const deliveredDaysSet = new Set(eligibleItems.map((i) => i.deliveryDate));
    const deliveredVisitsSet = new Set(
      eligibleItems.map((i) => String(i.deliveryStopId))
    );

    const invoiceDocs = await InvoiceModel.create(
      [
        {
          _id: invoiceObjectId,
          shopId,
          customerId: customer._id,
          billingPeriodId: period._id,
          billingMonth: input.billingMonth,
          invoiceNumber,
          invoiceType,
          invoiceStatus: INVOICE_STATUS.POSTED,
          issueDate,
          dueDate,
          periodStartDate: range.startDate,
          periodEndDateExclusive: range.endDateExclusive,
          customerSnapshot: buildCustomerSnapshot(
            customer as unknown as Record<string, unknown>
          ),
          shopSnapshot: buildShopSnapshot(
            shop as unknown as Record<string, unknown>
          ),
          currency: shop.currency || 'INR',
          deliverySubtotalPaise,
          additionalChargePaise,
          discountPaise,
          invoiceTotalPaise,
          previousOutstandingSnapshotPaise:
            preInvoiceAccount.outstandingObligationsPaise,
          availableAdvanceSnapshotPaise: preInvoiceAccount.unappliedAdvancePaise,
          advanceAppliedPaiseAtIssue: 0,
          deliveredCalendarDaysCount: deliveredDaysSet.size,
          deliveredVisitsCount: deliveredVisitsSet.size,
          sourceDeliveryItemCount: eligibleItems.length,
          ...(fulfilmentSummary.hasStorePickup
            ? {
                homeDeliveryItemCount: fulfilmentSummary.homeDeliveryItemCount,
                storePickupItemCount: fulfilmentSummary.storePickupItemCount,
                homeDeliverySubtotalPaise:
                  fulfilmentSummary.homeDeliverySubtotalPaise,
                storePickupSubtotalPaise:
                  fulfilmentSummary.storePickupSubtotalPaise,
              }
            : {}),
          reissuedFromInvoiceId: input.reissuedFromInvoiceId
            ? new mongoose.Types.ObjectId(input.reissuedFromInvoiceId)
            : null,
          supplementsInvoiceId: linkedSupplementTargetId,
          notes: input.notes?.trim() || null,
          version: 1,
          createdBy: actorUserId,
          postedBy: actorUserId,
          postedAt: now,
        },
      ],
      session ? { session } : undefined
    );
    const createdInvoice = Array.isArray(invoiceDocs)
      ? invoiceDocs[0]
      : invoiceDocs;

    // Create InvoiceLines sequentially & track item -> lineId mapping
    const lineIdByItemId = new Map<string, Types.ObjectId>();
    for (const grp of groupedLines) {
      const createdLine = await InvoiceLineModel.create(
        [
          {
            shopId,
            invoiceId: createdInvoice._id,
            lineType: INVOICE_LINE_TYPES.DELIVERY,
            ...(fulfilmentSummary.hasStorePickup
              ? { fulfilmentMode: grp.fulfilmentMode }
              : {}),
            productId: new mongoose.Types.ObjectId(grp.productId),
            productNameSnapshot: grp.productNameSnapshot,
            productCodeSnapshot: null,
            baseUnit: grp.baseUnit,
            displayUnit: grp.displayUnit,
            quantityBase: grp.quantityBase,
            ratePaise: grp.ratePaise,
            pricingQuantityBase: grp.pricingQuantityBase,
            pricingModeSnapshot: grp.pricingModeSnapshot,
            lineAmountPaise: grp.lineAmountPaise,
            deliveredOccurrenceCount: grp.deliveredOccurrenceCount,
            description: grp.description,
          },
        ],
        session ? { session } : {}
      );
      const lineDoc = Array.isArray(createdLine) ? createdLine[0] : createdLine;
      for (const itemId of grp.itemIds) {
        lineIdByItemId.set(itemId, lineDoc._id);
      }
    }

    if (additionalChargePaise > 0) {
      await InvoiceLineModel.create(
        [
          {
            shopId,
            invoiceId: createdInvoice._id,
            lineType: INVOICE_LINE_TYPES.ADDITIONAL_CHARGE,
            lineAmountPaise: additionalChargePaise,
            deliveredOccurrenceCount: 0,
            description:
              input.additionalChargeDescription?.trim() || 'Additional Charge',
          },
        ],
        session ? { session } : {}
      );
    }

    if (discountPaise > 0) {
      await InvoiceLineModel.create(
        [
          {
            shopId,
            invoiceId: createdInvoice._id,
            lineType: INVOICE_LINE_TYPES.DISCOUNT,
            lineAmountPaise: discountPaise,
            deliveredOccurrenceCount: 0,
            description: input.discountDescription?.trim() || 'Invoice Discount',
          },
        ],
        session ? { session } : {}
      );
    }

    // Create InvoiceDeliverySource snapshots
    await InvoiceDeliverySourceModel.insertMany(
      eligibleItems.map((item) => {
        const mode = resolveFulfilmentMode(item.fulfilmentMode);
        const extraQty = Number(item.extraQuantityBase ?? 0);
        return {
          shopId,
          invoiceId: createdInvoice._id,
          invoiceLineId: lineIdByItemId.get(String(item._id)) ?? null,
          billingPeriodId: period._id,
          customerId: customer._id,
          deliveryItemId: item._id,
          deliveryStopId: item.deliveryStopId,
          deliveryDate: item.deliveryDate,
          deliveryShift: item.deliveryShift,
          sourceType: item.sourceType,
          fulfilmentMode: mode,
          ...(mode === FULFILMENT_MODES.STORE_PICKUP && item.pickupStatus
            ? { pickupStatusSnapshot: item.pickupStatus }
            : {}),
          ...(mode === FULFILMENT_MODES.STORE_PICKUP && extraQty > 0
            ? { extraQuantityBase: extraQty }
            : {}),
          productId: item.productId,
          deliveredQuantityBase: item.deliveredQuantityBase,
          ratePaise: item.pricePaiseSnapshot!,
          pricingQuantityBase: item.pricingQuantityBaseSnapshot,
          pricingModeSnapshot: item.pricingModeSnapshot,
          actualAmountPaise: item.actualAmountPaise,
          sourceStatus: INVOICE_DELIVERY_SOURCE_STATUS.ACTIVE,
        };
      }),
      session ? { session } : {}
    );

    // Post Debit ledger entry when invoiceTotalPaise > 0
    if (invoiceTotalPaise > 0) {
      const entryNumber = await allocateFinancialNumber({
        shopId,
        kind: 'LEDGER_ENTRY',
        monthTag: issueDate.slice(0, 7),
        session,
      });

      await CustomerLedgerEntryModel.create(
        [
          {
            shopId,
            customerId: customer._id,
            entryNumber,
            entryType: LEDGER_ENTRY_TYPES.INVOICE_POSTED,
            direction: LEDGER_DIRECTIONS.DEBIT,
            amountPaise: invoiceTotalPaise,
            currency: shop.currency || 'INR',
            businessDate: issueDate,
            postedAt: now,
            sourceType: LEDGER_SOURCE_TYPES.INVOICE,
            sourceId: createdInvoice._id,
            relatedInvoiceId: createdInvoice._id,
            description: `${invoiceType === INVOICE_TYPES.SUPPLEMENTAL ? 'Supplemental' : 'Monthly'} bill ${invoiceNumber} (${input.billingMonth})`,
            reversalOfEntryId: null,
            operationId: input.operationId,
            createdBy: actorUserId,
          },
        ],
        session ? { session } : undefined
      );
    }

    // Auto-apply eligible unapplied advance credits FIFO to this invoice
    let advanceAppliedPaise = 0;
    let remainingToCover = invoiceTotalPaise;
    for (const src of preInvoiceAccount.creditSources) {
      if (remainingToCover <= 0) break;
      if (src.availableAmountPaise <= 0) continue;
      const allocAmount = Math.min(remainingToCover, src.availableAmountPaise);
      if (allocAmount <= 0) continue;

      await PaymentAllocationModel.create(
        [
          {
            shopId,
            customerId: customer._id,
            creditSourceType: src.creditSourceType,
            creditSourceId: new mongoose.Types.ObjectId(src.creditSourceId),
            targetType: ALLOCATION_TARGET_TYPES.INVOICE,
            targetId: createdInvoice._id,
            allocatedAmountPaise: allocAmount,
            allocationDate: issueDate,
            allocationStatus: ALLOCATION_STATUS.ACTIVE,
            operationId: input.operationId,
            createdBy: actorUserId,
          },
        ],
        session ? { session } : undefined
      );

      advanceAppliedPaise += allocAmount;
      remainingToCover -= allocAmount;
    }

    if (advanceAppliedPaise > 0) {
      createdInvoice.advanceAppliedPaiseAtIssue = advanceAppliedPaise;
      await createdInvoice.save(session ? { session } : undefined);

      await recordFinancialAuditEvent({
        shopId,
        actorUserId,
        actorRole,
        customerId: customer._id,
        entityType: 'Invoice',
        entityId: String(createdInvoice._id),
        eventType: FINANCIAL_AUDIT_EVENT_TYPES.ADVANCE_APPLIED,
        operationId: input.operationId,
        businessDate: issueDate,
        newValues: {
          invoiceNumber,
          advanceAppliedPaise,
        },
        reason: 'Auto-applied existing unapplied advance credit on invoice issue',
        session,
      });
    }

    // Update BillingPeriod summary counts
    await BillingPeriodModel.updateOne(
      { _id: period._id },
      {
        $inc: {
          totalGeneratedInvoices: 1,
          totalPostedInvoices: 1,
        },
      },
      session ? { session } : undefined
    );

    const postAccount = await reconcileCustomerAccountBalanceCache(
      shopId,
      customer._id,
      session
    );

    await recordFinancialAuditEvent({
      shopId,
      actorUserId,
      actorRole,
      customerId: customer._id,
      entityType: 'Invoice',
      entityId: String(createdInvoice._id),
      eventType:
        invoiceType === INVOICE_TYPES.SUPPLEMENTAL
          ? FINANCIAL_AUDIT_EVENT_TYPES.SUPPLEMENTAL_INVOICE_POSTED
          : FINANCIAL_AUDIT_EVENT_TYPES.INVOICE_POSTED,
      operationId: input.operationId,
      businessDate: issueDate,
      newValues: {
        invoiceNumber,
        billingMonth: input.billingMonth,
        invoiceType,
        invoiceTotalPaise,
        advanceAppliedPaiseAtIssue: advanceAppliedPaise,
        sourceDeliveryItemCount: eligibleItems.length,
        ...(fulfilmentSummary.hasStorePickup
          ? {
              homeDeliveryItemCount: fulfilmentSummary.homeDeliveryItemCount,
              storePickupItemCount: fulfilmentSummary.storePickupItemCount,
              homeDeliverySubtotalPaise:
                fulfilmentSummary.homeDeliverySubtotalPaise,
              storePickupSubtotalPaise:
                fulfilmentSummary.storePickupSubtotalPaise,
            }
          : {}),
        ...(preCutoverIncludedItems.length > 0
          ? {
              preCutoverIncludedCount: preCutoverIncludedItems.length,
              preCutoverIncludedDates,
              preCutoverIncludedAmountPaise,
              preCutoverReason: input.preCutoverReason?.trim() ?? null,
            }
          : {}),
      },
      reason:
        preCutoverIncludedItems.length > 0
          ? `Pre-cutover inclusion confirmed: ${input.preCutoverReason?.trim()}`
          : undefined,
      session,
    });

    const result = {
      invoice: createdInvoice.toJSON(),
      paymentStatus:
        invoiceTotalPaise === 0 || advanceAppliedPaise >= invoiceTotalPaise
          ? INVOICE_PAYMENT_STATUS.PAID
          : advanceAppliedPaise > 0
          ? INVOICE_PAYMENT_STATUS.PARTIALLY_PAID
          : INVOICE_PAYMENT_STATUS.UNPAID,
      allocatedAmountPaise: advanceAppliedPaise,
      remainingAmountPaise: Math.max(0, invoiceTotalPaise - advanceAppliedPaise),
      customerNetBalancePaise: postAccount.netBalancePaise,
    };

    await saveFinancialIdempotentResponse({
      shopId,
      actorUserId,
      operationType: 'GENERATE_INVOICE',
      idempotencyKey: input.operationId,
      payloadHash: replay.payloadHash,
      responseStatusCode: 201,
      responseBody: result,
      session,
    });

    return result;
  }).then((result) => {
    if (!options?.suppressNotification) {
      const inv = result?.invoice as
        | {
            _id?: unknown;
            customerId?: unknown;
            invoiceNumber?: string;
            billingMonth?: string;
          }
        | undefined;
      if (inv?._id && inv?.customerId) {
        const isReissued = Boolean(input.reissuedFromInvoiceId);
        void emitCommittedBusinessEvent({
          eventId: `${isReissued ? 'inv_reissue' : 'inv_post'}:${String(inv._id)}`,
          eventType: isReissued
            ? BUSINESS_NOTIFICATION_EVENTS.INVOICE_REISSUED
            : BUSINESS_NOTIFICATION_EVENTS.INVOICE_ISSUED,
          shopId: String(shopId),
          payload: {
            invoiceId: String(inv._id),
            customerId: String(inv.customerId),
            invoiceNumber: inv.invoiceNumber ?? 'Invoice',
            billingMonth: inv.billingMonth ?? input.billingMonth,
          },
        });
      }
    }
    return result;
  });
}

async function executeBulkJobItems(params: {
  shopId: Types.ObjectId | string;
  jobId: Types.ObjectId;
  actorUserId: Types.ObjectId | string;
  actorRole: UserRole;
  billingMonth: string;
  issueDate: string;
  dueDate: string;
  includePreCutoverDeliveries: boolean;
  maxCustomers?: number;
}) {
  const now = new Date();
  const leaseExpiresAt = new Date(now.getTime() + 5 * 60 * 1000);
  const claimedJob = await BulkBillingJobModel.findOneAndUpdate(
    {
      _id: params.jobId,
      shopId: params.shopId,
      $or: [
        {
          status: {
            $in: [
              BULK_BILLING_JOB_STATUS.PENDING,
              BULK_BILLING_JOB_STATUS.PARTIAL,
              BULK_BILLING_JOB_STATUS.FAILED,
            ],
          },
        },
        {
          status: BULK_BILLING_JOB_STATUS.PROCESSING,
          processingLeaseExpiresAt: null,
        },
        {
          status: BULK_BILLING_JOB_STATUS.PROCESSING,
          processingLeaseExpiresAt: { $lte: now },
        },
      ],
    },
    {
      $set: {
        status: BULK_BILLING_JOB_STATUS.PROCESSING,
        processingLeaseExpiresAt: leaseExpiresAt,
      },
    },
    { new: true }
  );

  if (!claimedJob) {
    const existing = await BulkBillingJobModel.findOne({
      _id: params.jobId,
      shopId: params.shopId,
    }).lean();
    if (!existing) return null;
    if (existing.status === BULK_BILLING_JOB_STATUS.PROCESSING) {
      throw new AppError(
        409,
        'BULK_JOB_ALREADY_PROCESSING',
        'Bulk billing job is currently executing in another request.'
      );
    }
    return existing;
  }

  const batchLimit = Math.min(
    MAX_BULK_BILLING_BATCH_SIZE,
    Math.max(1, params.maxCustomers ?? MAX_BULK_BILLING_BATCH_SIZE)
  );
  let processedInRun = 0;

  const bulkNotificationEvents: EnqueueBusinessNotificationInput[] = [];

  try {
    for (let i = 0; i < claimedJob.items.length; i += 1) {
      const item = claimedJob.items[i];
      if (
        item.status !== BULK_BILLING_ITEM_STATUS.PENDING &&
        item.status !== BULK_BILLING_ITEM_STATUS.FAILED
      ) {
        continue;
      }
      if (processedInRun >= batchLimit) {
        break;
      }
      processedInRun += 1;

      try {
        const res = await generateCustomerInvoice(
          params.shopId,
          params.actorUserId,
          params.actorRole,
          {
            customerId: String(item.customerId),
            billingMonth: params.billingMonth,
            invoiceType: INVOICE_TYPES.REGULAR_MONTHLY,
            includePreCutoverDeliveries: params.includePreCutoverDeliveries,
            issueDate: params.issueDate,
            dueDate: params.dueDate,
            operationId: `${claimedJob.operationId}:cust:${String(item.customerId)}`,
          },
          { suppressNotification: true }
        );

        const invObj = res.invoice as Record<string, unknown>;
        item.status = BULK_BILLING_ITEM_STATUS.GENERATED;
        item.invoiceId = new mongoose.Types.ObjectId(String(invObj._id));
        item.invoiceNumber = String(invObj.invoiceNumber ?? '');
        item.invoiceTotalPaise = Number(invObj.invoiceTotalPaise ?? 0);
        item.errorCode = null;
        item.errorMessage = null;
        item.processedAt = new Date();
        bulkNotificationEvents.push({
          eventId: `inv_post:${String(invObj._id)}`,
          eventType: BUSINESS_NOTIFICATION_EVENTS.INVOICE_ISSUED,
          shopId: String(params.shopId),
          payload: {
            invoiceId: String(invObj._id),
            customerId: String(item.customerId),
            invoiceNumber: item.invoiceNumber || 'Invoice',
            billingMonth: params.billingMonth,
          },
        });
      } catch (err) {
        const code =
          err instanceof AppError ? err.code : 'BULK_INVOICE_ITEM_ERROR';
        const message =
          err instanceof Error ? err.message : 'Unable to generate invoice.';

        if (code === 'DUPLICATE_MONTHLY_INVOICE') {
          item.status = BULK_BILLING_ITEM_STATUS.ALREADY_GENERATED;
          item.errorCode = code;
          item.errorMessage = message;
        } else if (code === 'NO_BILLABLE_DELIVERIES') {
          item.status = BULK_BILLING_ITEM_STATUS.SKIPPED;
          item.errorCode = code;
          item.errorMessage = message;
        } else {
          item.status = BULK_BILLING_ITEM_STATUS.FAILED;
          item.errorCode = code;
          item.errorMessage = message;
        }
        item.processedAt = new Date();
      }
    }

    let generatedCount = 0;
    let alreadyGeneratedCount = 0;
    let skippedCount = 0;
    let failedCount = 0;
    let remainingCount = 0;

    for (const it of claimedJob.items) {
      if (it.status === BULK_BILLING_ITEM_STATUS.GENERATED) generatedCount += 1;
      else if (it.status === BULK_BILLING_ITEM_STATUS.ALREADY_GENERATED) {
        alreadyGeneratedCount += 1;
      } else if (it.status === BULK_BILLING_ITEM_STATUS.SKIPPED) skippedCount += 1;
      else if (it.status === BULK_BILLING_ITEM_STATUS.FAILED) failedCount += 1;
      else remainingCount += 1;
    }

    let finalStatus: BulkBillingJobStatus = BULK_BILLING_JOB_STATUS.COMPLETED;
    if (
      failedCount > 0 &&
      generatedCount === 0 &&
      alreadyGeneratedCount === 0 &&
      skippedCount === 0 &&
      remainingCount === 0
    ) {
      finalStatus = BULK_BILLING_JOB_STATUS.FAILED;
    } else if (remainingCount > 0 || failedCount > 0) {
      finalStatus = BULK_BILLING_JOB_STATUS.PARTIAL;
    }

    claimedJob.generatedCount = generatedCount;
    claimedJob.alreadyGeneratedCount = alreadyGeneratedCount;
    claimedJob.skippedCount = skippedCount;
    claimedJob.failedCount = failedCount;
    claimedJob.remainingCount = remainingCount;
    claimedJob.status = finalStatus;
    claimedJob.processingLeaseExpiresAt = null;
    claimedJob.completedAt =
      finalStatus === BULK_BILLING_JOB_STATUS.COMPLETED ? new Date() : null;
    await claimedJob.save();

    await recordFinancialAuditEvent({
      shopId: params.shopId,
      actorUserId: params.actorUserId,
      actorRole: params.actorRole,
      entityType: 'BulkBillingJob',
      entityId: String(claimedJob._id),
      eventType: FINANCIAL_AUDIT_EVENT_TYPES.BULK_INVOICE_JOB_COMPLETED,
      operationId: claimedJob.operationId,
      businessDate: params.issueDate,
      newValues: {
        jobNumber: claimedJob.jobNumber,
        billingMonth: params.billingMonth,
        status: finalStatus,
        processedInRun,
        generatedCount,
        alreadyGeneratedCount,
        skippedCount,
        failedCount,
        remainingCount,
      },
    });

    if (bulkNotificationEvents.length > 0) {
      void emitCommittedBusinessEventsBatch(bulkNotificationEvents);
    }

    return claimedJob.toJSON();
  } catch (error) {
    claimedJob.processingLeaseExpiresAt = null;
    await claimedJob.save().catch(() => {});
    throw error;
  }
}

export async function startBulkMonthlyBillingJob(
  shopId: Types.ObjectId | string,
  actorUserId: Types.ObjectId | string,
  actorRole: UserRole,
  input: {
    billingMonth: string;
    customerIds?: string[];
    routeId?: string | null;
    assignedEmployeeId?: string | null;
    includePreCutoverDeliveries?: boolean;
    issueDate?: string;
    dueDate?: string;
    maxCustomers?: number;
    operationId: string;
  }
) {
  assertValidBillingMonth(input.billingMonth);
  const todayIst = getIstBusinessDateString();
  const currentMonth = todayIst.slice(0, 7);
  if (input.billingMonth >= currentMonth) {
    throw new AppError(
      409,
      'MONTH_NOT_COMPLETED',
      `Bulk monthly billing for ${input.billingMonth} is only allowed after the calendar month ends.`
    );
  }

  await assertBillingPeriodOpenForMonth(
    shopId,
    input.billingMonth,
    undefined,
    'run bulk monthly billing'
  );

  const replay = await checkFinancialIdempotentReplay<Record<string, unknown>>({
    shopId,
    actorUserId,
    operationType: 'BULK_MONTHLY_BILLING',
    idempotencyKey: input.operationId,
    payload: {
      billingMonth: input.billingMonth,
      customerIds: input.customerIds ? [...input.customerIds].sort() : null,
      routeId: input.routeId ?? null,
      assignedEmployeeId: input.assignedEmployeeId ?? null,
    },
  });
  if (replay.replayed) return replay.response;

  const shop = await ShopModel.findById(shopId).lean();
  if (!shop) {
    throw new AppError(404, 'SHOP_NOT_FOUND', 'Shop not found.');
  }

  const issueDate = input.issueDate?.trim() || todayIst;
  const dueDate =
    input.dueDate?.trim() ||
    addDaysToBusinessDate(issueDate, shop.defaultInvoiceDueDays ?? 7);

  if (!isValidBusinessDateString(issueDate) || !isValidBusinessDateString(dueDate) || dueDate < issueDate) {
    throw new AppError(
      400,
      'INVALID_DATES',
      'Issue date and due date must be valid YYYY-MM-DD dates with due date >= issue date.'
    );
  }

  const period = await ensureOrGetBillingPeriod(
    shopId,
    input.billingMonth,
    actorUserId
  );

  const range = getMonthCalendarRange(input.billingMonth);
  const custFilter: Record<string, unknown> = { shopId };
  if (input.customerIds && input.customerIds.length > 0) {
    custFilter._id = { $in: input.customerIds };
  }
  if (input.routeId) {
    custFilter.routeId = input.routeId;
  }
  if (input.assignedEmployeeId) {
    custFilter.assignedEmployeeId = input.assignedEmployeeId;
  }

  const [customers, monthCustomerIds] = await Promise.all([
    CustomerModel.find(custFilter)
      .sort({ customerCode: 1 })
      .select('_id customerCode fullName')
      .lean(),
    DeliveryItemModel.distinct('customerId', {
      shopId,
      deliveryDate: { $gte: range.startDate, $lt: range.endDateExclusive },
    }),
  ]);

  const activeSet = new Set(monthCustomerIds.map(String));
  const targetCustomers =
    input.customerIds && input.customerIds.length > 0
      ? customers
      : customers.filter((c) => activeSet.has(String(c._id)));

  if (targetCustomers.length === 0) {
    throw new AppError(
      409,
      'NO_CUSTOMERS_IN_BILLING_BATCH',
      'No customers with monthly delivery activity match your filter.'
    );
  }

  const jobNumber = await allocateFinancialNumber({
    shopId,
    kind: 'BULK_JOB',
    monthTag: input.billingMonth,
  });

  const jobDoc = await BulkBillingJobModel.create({
    shopId,
    jobNumber,
    billingMonth: input.billingMonth,
    billingPeriodId: period._id,
    issueDate,
    dueDate,
    filters: {
      customerIds: input.customerIds ?? null,
      routeId: input.routeId ?? null,
      assignedEmployeeId: input.assignedEmployeeId ?? null,
      includePreCutoverDeliveries: Boolean(input.includePreCutoverDeliveries),
    },
    status: BULK_BILLING_JOB_STATUS.PENDING,
    totalSelected: targetCustomers.length,
    remainingCount: targetCustomers.length,
    items: targetCustomers.map((c) => ({
      customerId: c._id,
      customerCode: c.customerCode,
      customerName: c.fullName,
      status: BULK_BILLING_ITEM_STATUS.PENDING as BulkBillingItemStatus,
    })),
    operationId: input.operationId,
    createdBy: actorUserId,
  });

  await recordFinancialAuditEvent({
    shopId,
    actorUserId,
    actorRole,
    entityType: 'BulkBillingJob',
    entityId: String(jobDoc._id),
    eventType: FINANCIAL_AUDIT_EVENT_TYPES.BULK_INVOICE_JOB_STARTED,
    operationId: input.operationId,
    businessDate: issueDate,
    newValues: {
      jobNumber,
      billingMonth: input.billingMonth,
      totalSelected: targetCustomers.length,
    },
  });

  const completedJob = await executeBulkJobItems({
    shopId,
    jobId: jobDoc._id,
    actorUserId,
    actorRole,
    billingMonth: input.billingMonth,
    issueDate,
    dueDate,
    includePreCutoverDeliveries: Boolean(input.includePreCutoverDeliveries),
    maxCustomers: input.maxCustomers,
  });

  const responseBody = { job: completedJob };
  await saveFinancialIdempotentResponse({
    shopId,
    actorUserId,
    operationType: 'BULK_MONTHLY_BILLING',
    idempotencyKey: input.operationId,
    payloadHash: replay.payloadHash,
    responseStatusCode: 201,
    responseBody,
  });

  return responseBody;
}

export async function listBulkBillingJobs(
  shopId: Types.ObjectId | string,
  billingMonth?: string
) {
  const filter: Record<string, unknown> = { shopId };
  if (billingMonth) {
    assertValidBillingMonth(billingMonth);
    filter.billingMonth = billingMonth;
  }
  return BulkBillingJobModel.find(filter)
    .sort({ createdAt: -1 })
    .limit(30)
    .select('-items')
    .lean();
}

export async function getBulkBillingJobDetail(
  shopId: Types.ObjectId | string,
  jobId: string
) {
  const job = await BulkBillingJobModel.findOne({ _id: jobId, shopId }).lean();
  if (!job) {
    throw new AppError(404, 'BULK_BILLING_JOB_NOT_FOUND', 'Bulk billing job not found.');
  }
  return job;
}

export async function retryBulkMonthlyBillingJob(
  shopId: Types.ObjectId | string,
  jobId: string,
  actorUserId: Types.ObjectId | string,
  actorRole: UserRole,
  input?: { maxCustomers?: number }
) {
  const job = await BulkBillingJobModel.findOne({ _id: jobId, shopId }).lean();
  if (!job) {
    throw new AppError(404, 'BULK_BILLING_JOB_NOT_FOUND', 'Bulk billing job not found.');
  }
  await assertBillingPeriodOpenForMonth(
    shopId,
    job.billingMonth,
    undefined,
    'retry bulk billing'
  );
  const completedJob = await executeBulkJobItems({
    shopId,
    jobId: job._id,
    actorUserId,
    actorRole,
    billingMonth: job.billingMonth,
    issueDate: job.issueDate,
    dueDate: job.dueDate,
    includePreCutoverDeliveries: Boolean(job.filters?.includePreCutoverDeliveries),
    maxCustomers: input?.maxCustomers,
  });
  return { job: completedJob };
}

function enrichInvoiceListItem(
  inv: Record<string, unknown>,
  allocTotal: number,
  todayIst: string
) {
  const total = Number(inv.invoiceTotalPaise ?? 0);
  const isPosted = inv.invoiceStatus === INVOICE_STATUS.POSTED;
  const remaining = isPosted ? Math.max(0, total - allocTotal) : 0;
  const dueDate = String(inv.dueDate ?? '');
  const isOverdue =
    isPosted &&
    remaining > 0 &&
    isValidBusinessDateString(dueDate) &&
    dueDate < todayIst;
  const daysOverdue = isOverdue ? diffBusinessDays(todayIst, dueDate) : 0;
  const paymentStatus: InvoicePaymentStatus = !isPosted
    ? INVOICE_PAYMENT_STATUS.UNPAID
    : remaining === 0
    ? INVOICE_PAYMENT_STATUS.PAID
    : allocTotal > 0
    ? INVOICE_PAYMENT_STATUS.PARTIALLY_PAID
    : INVOICE_PAYMENT_STATUS.UNPAID;

  const previousBalanceSnapshotPaise =
    typeof inv.previousOutstandingSnapshotPaise === 'number'
      ? inv.previousOutstandingSnapshotPaise
      : typeof inv.previousBalanceSnapshotPaise === 'number'
      ? inv.previousBalanceSnapshotPaise
      : 0;
  const advanceApplied = Number(inv.advanceAppliedPaiseAtIssue ?? 0);
  const payableAfterAdvanceSnapshotPaise = Math.max(0, total - advanceApplied);

  return {
    ...inv,
    _id: String(inv._id),
    previousBalanceSnapshotPaise,
    payableAfterAdvanceSnapshotPaise,
    allocatedAmountPaise: isPosted ? allocTotal : 0,
    remainingAmountPaise: remaining,
    paymentStatus,
    isOverdue,
    daysOverdue,
  };
}

const INVOICE_LIST_SELECT =
  '_id shopId customerId billingPeriodId billingMonth invoiceNumber invoiceType invoiceStatus issueDate dueDate periodStartDate periodEndDateExclusive customerSnapshot currency deliverySubtotalPaise additionalChargePaise discountPaise invoiceTotalPaise previousOutstandingSnapshotPaise availableAdvanceSnapshotPaise advanceAppliedPaiseAtIssue deliveredCalendarDaysCount deliveredVisitsCount sourceDeliveryItemCount homeDeliveryItemCount storePickupItemCount homeDeliverySubtotalPaise storePickupSubtotalPaise reissuedFromInvoiceId supplementsInvoiceId notes version postedAt voidedAt voidReason createdAt updatedAt';

export async function listInvoices(params: {
  shopId: Types.ObjectId | string;
  billingMonth?: string;
  customerId?: string;
  invoiceStatus?: string;
  paymentStatus?: string;
  fulfilmentMode?: 'ALL' | 'HOME_DELIVERY' | 'STORE_PICKUP';
  search?: string;
  overdueOnly?: boolean;
  page?: number;
  limit?: number;
  includeAllItems?: boolean;
}) {
  const todayIst = getIstBusinessDateString();
  const filter: Record<string, unknown> = { shopId: params.shopId };
  const andFilters: Array<Record<string, unknown>> = [];
  if (params.billingMonth) {
    assertValidBillingMonth(params.billingMonth);
    filter.billingMonth = params.billingMonth;
  }
  if (params.customerId) {
    filter.customerId = params.customerId;
  }
  if (params.invoiceStatus) {
    filter.invoiceStatus = params.invoiceStatus;
  }
  if (params.fulfilmentMode === 'STORE_PICKUP') {
    filter.storePickupItemCount = { $gt: 0 };
  } else if (params.fulfilmentMode === 'HOME_DELIVERY') {
    andFilters.push({
      $or: [
        { homeDeliveryItemCount: { $gt: 0 } },
        {
          $and: [
            {
              $or: [
                { storePickupItemCount: { $exists: false } },
                { storePickupItemCount: 0 },
              ],
            },
            { sourceDeliveryItemCount: { $gt: 0 } },
          ],
        },
      ],
    });
  }
  if (params.search?.trim()) {
    const q = params.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    andFilters.push({
      $or: [
        { invoiceNumber: { $regex: q, $options: 'i' } },
        { 'customerSnapshot.fullName': { $regex: q, $options: 'i' } },
        { 'customerSnapshot.customerCode': { $regex: q, $options: 'i' } },
        { 'customerSnapshot.mobile': { $regex: q, $options: 'i' } },
      ],
    });
  }
  if (andFilters.length > 0) {
    filter.$and = andFilters;
  }

  const page = Math.max(1, params.page ?? 1);
  const limit = Math.min(200, Math.max(1, params.limit ?? 50));
  const start = (page - 1) * limit;
  const canPaginateAtDb =
    params.includeAllItems === false &&
    !params.paymentStatus &&
    !params.overdueOnly;

  let invoices: Array<Record<string, unknown>>;
  let dbTotal = 0;

  if (canPaginateAtDb) {
    const [pagedInvoices, totalCount] = await Promise.all([
      InvoiceModel.find(filter)
        .select(INVOICE_LIST_SELECT)
        .sort({ billingMonth: -1, issueDate: -1, createdAt: -1 })
        .skip(start)
        .limit(limit)
        .lean(),
      InvoiceModel.countDocuments(filter),
    ]);
    invoices = pagedInvoices as unknown as Array<Record<string, unknown>>;
    dbTotal = totalCount;
  } else {
    invoices = (await InvoiceModel.find(filter)
      .select(INVOICE_LIST_SELECT)
      .sort({ billingMonth: -1, issueDate: -1, createdAt: -1 })
      .lean()) as unknown as Array<Record<string, unknown>>;
  }

  const invoiceIds = invoices.map((i) => i._id as Types.ObjectId | string);
  const allocations =
    invoiceIds.length > 0
      ? await PaymentAllocationModel.find({
          shopId: params.shopId,
          targetType: ALLOCATION_TARGET_TYPES.INVOICE,
          targetId: { $in: invoiceIds },
          allocationStatus: ALLOCATION_STATUS.ACTIVE,
        })
          .select('targetId allocatedAmountPaise')
          .lean()
      : [];

  const allocMap = new Map<string, number>();
  for (const al of allocations) {
    const k = String(al.targetId);
    allocMap.set(k, (allocMap.get(k) ?? 0) + Number(al.allocatedAmountPaise ?? 0));
  }

  let enriched = invoices.map((inv) =>
    enrichInvoiceListItem(
      inv,
      allocMap.get(String(inv._id)) ?? 0,
      todayIst
    )
  );

  if (canPaginateAtDb) {
    const totalPages = Math.max(1, Math.ceil(dbTotal / limit));
    return {
      items: enriched,
      allItems: enriched,
      pagination: { page, limit, total: dbTotal, totalPages },
    };
  }

  if (params.paymentStatus) {
    enriched = enriched.filter((i) => i.paymentStatus === params.paymentStatus);
  }
  if (params.overdueOnly) {
    enriched = enriched.filter((i) => i.isOverdue);
  }

  const total = enriched.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const items = enriched.slice(start, start + limit);

  return {
    items,
    allItems: enriched,
    pagination: { page, limit, total, totalPages },
  };
}

export async function getInvoiceDetail(
  shopId: Types.ObjectId | string,
  invoiceId: string
) {
  const todayIst = getIstBusinessDateString();
  const invoice = await InvoiceModel.findOne({ _id: invoiceId, shopId }).lean();
  if (!invoice) {
    throw new AppError(404, 'INVOICE_NOT_FOUND', 'Invoice not found.');
  }

  const [lines, sources, allocations, customerAccount, period, auditHistory, supplementalInvoices] =
    await Promise.all([
      InvoiceLineModel.find({ shopId, invoiceId: invoice._id })
        .sort({ lineType: 1, _id: 1 })
        .lean(),
      InvoiceDeliverySourceModel.find({ shopId, invoiceId: invoice._id })
        .sort({ deliveryDate: 1, deliveryShift: 1, _id: 1 })
        .lean(),
      PaymentAllocationModel.find({
        shopId,
        targetType: ALLOCATION_TARGET_TYPES.INVOICE,
        targetId: invoice._id,
      })
        .sort({ createdAt: 1 })
        .lean(),
      computeAuthoritativeCustomerAccount(shopId, invoice.customerId),
      BillingPeriodModel.findById(invoice.billingPeriodId).lean(),
      FinancialAuditEventModel.find({
        shopId,
        entityType: 'Invoice',
        entityId: String(invoice._id),
      })
        .sort({ createdAt: -1 })
        .limit(50)
        .lean(),
      InvoiceModel.find({
        shopId,
        supplementsInvoiceId: invoice._id,
      })
        .select('_id invoiceNumber invoiceStatus invoiceTotalPaise issueDate')
        .lean(),
    ]);

  const activeAllocTotal = allocations
    .filter((a) => a.allocationStatus === ALLOCATION_STATUS.ACTIVE)
    .reduce((sum, a) => sum + Number(a.allocatedAmountPaise ?? 0), 0);

  const enrichedInvoice = enrichInvoiceListItem(
    invoice as unknown as Record<string, unknown>,
    activeAllocTotal,
    todayIst
  );

  // Check if any unlocked delivered items remain in that month (supplemental hint)
  const range = getMonthCalendarRange(invoice.billingMonth);
  const unbilledCount = await DeliveryItemModel.countDocuments({
    shopId,
    customerId: invoice.customerId,
    deliveryDate: { $gte: range.startDate, $lt: range.endDateExclusive },
    status: DELIVERY_ITEM_STATUS.DELIVERED,
    billingLockStatus: { $ne: DELIVERY_BILLING_LOCK_STATUS.LOCKED },
  });

  const lineById = new Map(lines.map((ln) => [String(ln._id), ln]));
  const enrichedSources = sources.map((src) => {
    const line = src.invoiceLineId ? lineById.get(String(src.invoiceLineId)) : undefined;
    const rawSrc = src as unknown as Record<string, unknown>;
    return {
      ...src,
      fulfilmentMode: resolveFulfilmentMode(src.fulfilmentMode),
      pickupStatusSnapshot: src.pickupStatusSnapshot ?? null,
      extraQuantityBase: Number(src.extraQuantityBase ?? 0),
      productNameSnapshot:
        (rawSrc.productNameSnapshot as string | undefined) ??
        line?.productNameSnapshot ??
        line?.description ??
        '',
      baseUnitSnapshot:
        (rawSrc.baseUnitSnapshot as ProductBaseUnit | undefined) ??
        line?.baseUnit ??
        undefined,
      displayUnitSnapshot:
        (rawSrc.displayUnitSnapshot as ProductDisplayUnit | undefined) ??
        line?.displayUnit ??
        undefined,
      pricePaiseSnapshot:
        (rawSrc.pricePaiseSnapshot as number | undefined) ?? src.ratePaise,
      pricingQuantityBaseSnapshot:
        (rawSrc.pricingQuantityBaseSnapshot as number | undefined) ??
        src.pricingQuantityBase,
    };
  });
  const fulfilmentSummary = buildInvoiceFulfilmentSummary(enrichedSources);

  return {
    invoice: enrichedInvoice,
    fulfilmentSummary,
    lines,
    sourceDeliveries: enrichedSources,
    allocations,
    billingPeriod: period,
    customerAccount,
    supplementalInvoices,
    unbilledDeliveriesInMonthCount: unbilledCount,
    auditHistory,
  };
}

export async function voidInvoice(
  shopId: Types.ObjectId | string,
  invoiceId: string,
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
      'Explicit confirmation is required to void a posted invoice.'
    );
  }
  const todayIst = getIstBusinessDateString();

  return runFinancialTransaction(async (session) => {
    let payloadHash: string | null = null;
    if (input.operationId) {
      const replay = await checkFinancialIdempotentReplay<Record<string, unknown>>({
        shopId,
        actorUserId,
        operationType: 'VOID_INVOICE',
        idempotencyKey: input.operationId,
        payload: {
          invoiceId,
          expectedVersion: input.expectedVersion,
          reason: input.reason.trim(),
        },
        session,
      });
      if (replay.replayed) return replay.response;
      payloadHash = replay.payloadHash;
    }

    const existingInv = await InvoiceModel.findOne({ _id: invoiceId, shopId })
      .session(session ?? null)
      .lean();
    if (!existingInv) {
      throw new AppError(404, 'INVOICE_NOT_FOUND', 'Invoice not found.');
    }

    await lockCustomerFinance(shopId, existingInv.customerId, session);

    const invoice = await InvoiceModel.findOne({ _id: invoiceId, shopId }).session(
      session ?? null
    );
    if (!invoice) {
      throw new AppError(404, 'INVOICE_NOT_FOUND', 'Invoice not found.');
    }

    if (invoice.invoiceStatus === INVOICE_STATUS.VOIDED) {
      throw new AppError(409, 'INVOICE_ALREADY_VOIDED', 'This invoice is already voided.');
    }
    if (invoice.invoiceStatus !== INVOICE_STATUS.POSTED) {
      throw new AppError(409, 'INVOICE_NOT_POSTED', 'Only posted invoices can be voided.');
    }
    if (invoice.version !== input.expectedVersion) {
      throw new AppError(
        409,
        'VERSION_CONFLICT',
        'Invoice was modified concurrently. Please refresh and try again.'
      );
    }

    await assertBillingPeriodOpenForMonth(
      shopId,
      invoice.billingMonth,
      session,
      'void invoices'
    );

    const activeAllocCount = await PaymentAllocationModel.countDocuments({
      shopId,
      targetType: ALLOCATION_TARGET_TYPES.INVOICE,
      targetId: invoice._id,
      allocationStatus: ALLOCATION_STATUS.ACTIVE,
    }).session(session ?? null);

    if (activeAllocCount > 0) {
      throw new AppError(
        409,
        'INVOICE_HAS_ACTIVE_ALLOCATIONS',
        'Cannot void an invoice that has active payment or advance allocations. Reverse the payment allocation first.'
      );
    }

    const now = new Date();
    invoice.invoiceStatus = INVOICE_STATUS.VOIDED;
    invoice.voidedBy = new mongoose.Types.ObjectId(String(actorUserId));
    invoice.voidedAt = now;
    invoice.voidReason = input.reason.trim();
    invoice.version += 1;
    await invoice.save(session ? { session } : undefined);

    // Post INVOICE_REVERSAL credit entry if invoiceTotalPaise > 0
    if (invoice.invoiceTotalPaise > 0) {
      const origEntry = await CustomerLedgerEntryModel.findOne({
        shopId,
        sourceType: LEDGER_SOURCE_TYPES.INVOICE,
        sourceId: invoice._id,
        entryType: LEDGER_ENTRY_TYPES.INVOICE_POSTED,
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
            customerId: invoice.customerId,
            entryNumber,
            entryType: LEDGER_ENTRY_TYPES.INVOICE_REVERSAL,
            direction: LEDGER_DIRECTIONS.CREDIT,
            amountPaise: invoice.invoiceTotalPaise,
            currency: invoice.currency,
            businessDate: todayIst,
            postedAt: now,
            sourceType: LEDGER_SOURCE_TYPES.INVOICE,
            sourceId: invoice._id,
            relatedInvoiceId: invoice._id,
            description: `Voided invoice ${invoice.invoiceNumber}: ${invoice.voidReason}`,
            reversalOfEntryId: origEntry?._id ?? null,
            operationId: input.operationId?.trim() || null,
            createdBy: actorUserId,
          },
        ],
        session ? { session } : undefined
      );
    }

    // Mark InvoiceDeliverySource records VOIDED
    await InvoiceDeliverySourceModel.updateMany(
      {
        shopId,
        invoiceId: invoice._id,
        sourceStatus: INVOICE_DELIVERY_SOURCE_STATUS.ACTIVE,
      },
      { $set: { sourceStatus: INVOICE_DELIVERY_SOURCE_STATUS.VOIDED } },
      session ? { session } : undefined
    );

    // Unlock source DeliveryItems atomically
    await DeliveryItemModel.updateMany(
      {
        shopId,
        lockedInvoiceId: invoice._id,
        billingLockStatus: DELIVERY_BILLING_LOCK_STATUS.LOCKED,
      },
      {
        $set: {
          billingLockStatus: DELIVERY_BILLING_LOCK_STATUS.UNLOCKED,
          lockedInvoiceId: null,
          lockedAt: null,
          lockedBy: null,
        },
        $inc: { version: 1 },
      },
      session ? { session } : undefined
    );

    await BillingPeriodModel.updateOne(
      { _id: invoice.billingPeriodId, totalPostedInvoices: { $gt: 0 } },
      { $inc: { totalPostedInvoices: -1 } },
      session ? { session } : undefined
    );

    const account = await reconcileCustomerAccountBalanceCache(
      shopId,
      invoice.customerId,
      session
    );

    await recordFinancialAuditEvent({
      shopId,
      actorUserId,
      actorRole,
      customerId: invoice.customerId,
      entityType: 'Invoice',
      entityId: String(invoice._id),
      eventType: FINANCIAL_AUDIT_EVENT_TYPES.INVOICE_VOIDED,
      operationId: input.operationId?.trim() || null,
      businessDate: todayIst,
      previousValues: { invoiceStatus: INVOICE_STATUS.POSTED },
      newValues: {
        invoiceStatus: INVOICE_STATUS.VOIDED,
        invoiceNumber: invoice.invoiceNumber,
      },
      reason: invoice.voidReason,
      session,
    });

    const result = {
      invoice: invoice.toJSON(),
      customerNetBalancePaise: account.netBalancePaise,
    };

    if (input.operationId && payloadHash) {
      await saveFinancialIdempotentResponse({
        shopId,
        actorUserId,
        operationType: 'VOID_INVOICE',
        idempotencyKey: input.operationId,
        payloadHash,
        responseBody: result,
        session,
      });
    }

    return result;
  }).then((result) => {
    const inv = result?.invoice as
      | {
          _id?: unknown;
          customerId?: unknown;
          invoiceNumber?: string;
          billingMonth?: string;
        }
      | undefined;
    if (inv?._id && inv?.customerId) {
      void emitCommittedBusinessEvent({
        eventId: `inv_void:${String(inv._id)}`,
        eventType: BUSINESS_NOTIFICATION_EVENTS.INVOICE_VOIDED,
        shopId: String(shopId),
        payload: {
          invoiceId: String(inv._id),
          customerId: String(inv.customerId),
          invoiceNumber: inv.invoiceNumber ?? 'Invoice',
          billingMonth: inv.billingMonth ?? '',
        },
      });
    }
    return result;
  });
}

export async function reissueInvoice(
  shopId: Types.ObjectId | string,
  voidedInvoiceId: string,
  actorUserId: Types.ObjectId | string,
  actorRole: UserRole,
  input: {
    includePreCutoverDeliveries?: boolean;
    confirmPreCutoverInclusion?: boolean;
    preCutoverReason?: string | null;
    issueDate?: string;
    dueDate?: string;
    additionalChargePaise?: number;
    additionalChargeDescription?: string | null;
    discountPaise?: number;
    discountDescription?: string | null;
    notes?: string | null;
    operationId: string;
  }
) {
  const voided = await InvoiceModel.findOne({
    _id: voidedInvoiceId,
    shopId,
  }).lean();
  if (!voided) {
    throw new AppError(404, 'INVOICE_NOT_FOUND', 'Source invoice not found.');
  }
  if (voided.invoiceStatus !== INVOICE_STATUS.VOIDED) {
    throw new AppError(
      409,
      'INVOICE_MUST_BE_VOIDED_FIRST',
      'Void the existing invoice before reissuing a replacement.'
    );
  }

  const generated = await generateCustomerInvoice(
    shopId,
    actorUserId,
    actorRole,
    {
      customerId: String(voided.customerId),
      billingMonth: voided.billingMonth,
      invoiceType: voided.invoiceType,
      supplementsInvoiceId: voided.supplementsInvoiceId
        ? String(voided.supplementsInvoiceId)
        : null,
      reissuedFromInvoiceId: String(voided._id),
      includePreCutoverDeliveries: input.includePreCutoverDeliveries,
      confirmPreCutoverInclusion: input.confirmPreCutoverInclusion,
      preCutoverReason: input.preCutoverReason,
      issueDate: input.issueDate,
      dueDate: input.dueDate,
      additionalChargePaise: input.additionalChargePaise,
      additionalChargeDescription: input.additionalChargeDescription,
      discountPaise: input.discountPaise,
      discountDescription: input.discountDescription,
      notes: input.notes ?? voided.notes,
      operationId: input.operationId,
    }
  );

  await recordFinancialAuditEvent({
    shopId,
    actorUserId,
    actorRole,
    customerId: voided.customerId,
    entityType: 'Invoice',
    entityId: String((generated.invoice as { _id: string })._id),
    eventType: FINANCIAL_AUDIT_EVENT_TYPES.INVOICE_REISSUED,
    operationId: input.operationId,
    newValues: {
      reissuedFromInvoiceNumber: voided.invoiceNumber,
      newInvoiceNumber: (generated.invoice as { invoiceNumber?: string }).invoiceNumber,
    },
  });

  return generated;
}

export async function closeBillingPeriod(
  shopId: Types.ObjectId | string,
  billingMonth: string,
  actorUserId: Types.ObjectId | string,
  actorRole: UserRole,
  input: {
    notes?: string | null;
    confirm: boolean;
  }
) {
  assertValidBillingMonth(billingMonth);
  if (!input.confirm) {
    throw new AppError(
      400,
      'CONFIRMATION_REQUIRED',
      'Explicit confirmation is required to close a billing period.'
    );
  }

  const todayIst = getIstBusinessDateString();
  const currentMonth = todayIst.slice(0, 7);
  if (billingMonth >= currentMonth) {
    throw new AppError(
      409,
      'MONTH_NOT_COMPLETED',
      'Only completed past calendar months can be closed.'
    );
  }

  const range = getMonthCalendarRange(billingMonth);

  return runFinancialTransaction(async (session) => {
    const period = await ensureOrGetBillingPeriod(
      shopId,
      billingMonth,
      actorUserId,
      session
    );

    if (period.status === BILLING_PERIOD_STATUS.CLOSED) {
      throw new AppError(
        409,
        'BILLING_PERIOD_ALREADY_CLOSED',
        `Billing period ${billingMonth} is already closed.`
      );
    }

    const monthItems = await DeliveryItemModel.find({
      shopId,
      deliveryDate: { $gte: range.startDate, $lt: range.endDateExclusive },
    })
      .select(DELIVERY_ITEM_BILLING_SELECT)
      .session(session ?? null)
      .lean();

    const classifiedClose = monthItems.map((item) => ({
      item,
      classified: classifyDeliveryItemForBilling(item),
      rateUnavailable: hasUnresolvedBillingRate(item),
    }));

    const pendingCount = classifiedClose.filter(
      (entry) => entry.classified.kind === 'PENDING'
    ).length;
    if (pendingCount > 0) {
      throw new AppError(
        409,
        'PENDING_DELIVERIES_BLOCK_CLOSE',
        `Cannot close ${billingMonth}: ${pendingCount} pending delivery/pickup item(s) remain.`
      );
    }

    const conflictingCount = classifiedClose.filter(
      (entry) => entry.classified.kind === 'CONFLICT'
    ).length;
    if (conflictingCount > 0) {
      throw new AppError(
        409,
        'CONFLICTING_DELIVERIES_BLOCK_CLOSE',
        `Cannot close ${billingMonth}: ${conflictingCount} delivery/pickup item(s) have conflicting status, quantity, or pricing snapshots.`
      );
    }

    const unresolvedRatesCount = classifiedClose.filter(
      (entry) => entry.rateUnavailable
    ).length;
    if (unresolvedRatesCount > 0) {
      throw new AppError(
        409,
        'UNRESOLVED_RATES_BLOCK_CLOSE',
        `Cannot close ${billingMonth}: ${unresolvedRatesCount} delivery item(s) have unresolved rates.`
      );
    }

    // Check unbilled delivered/collected items on or after customer cutover date
    const customers = await CustomerModel.find({ shopId })
      .select('_id openingBalanceAsOfDate')
      .session(session ?? null)
      .lean();
    const cutoverByCust = new Map(
      customers.map((c) => [String(c._id), c.openingBalanceAsOfDate ?? null])
    );
    const unbilledEligibleCount = classifiedClose.filter(({ item, classified }) => {
      if (
        classified.kind !== 'ELIGIBLE' ||
        item.billingLockStatus === DELIVERY_BILLING_LOCK_STATUS.LOCKED
      ) {
        return false;
      }
      const cutover = cutoverByCust.get(String(item.customerId));
      return !cutover || item.deliveryDate >= cutover;
    }).length;

    if (unbilledEligibleCount > 0) {
      throw new AppError(
        409,
        'UNBILLED_DELIVERIES_BLOCK_CLOSE',
        `Cannot close ${billingMonth}: ${unbilledEligibleCount} unbilled completed delivery/pickup item(s) exist. Generate monthly or supplemental invoices first.`
      );
    }

    const completeness = await getMonthlyBillingCompleteness(
      shopId,
      billingMonth,
      undefined,
      session
    );
    if (completeness.missingOccurrencesCount > 0) {
      throw new AppError(
        409,
        'MISSING_DELIVERIES_BLOCK_CLOSE',
        `Cannot close ${billingMonth}: ${completeness.missingOccurrencesCount} expected delivery/pickup occurrence(s) are missing. Reconcile daily deliveries and pickups first.`
      );
    }
    if (completeness.conflictingOccurrencesCount > 0) {
      throw new AppError(
        409,
        'CONFLICTING_DELIVERIES_BLOCK_CLOSE',
        `Cannot close ${billingMonth}: ${completeness.conflictingOccurrencesCount} conflicting delivery/pickup occurrence(s) remain.`
      );
    }

    const unfinishedJobsCount = await BulkBillingJobModel.countDocuments({
      shopId,
      billingMonth,
      status: {
        $in: [
          BULK_BILLING_JOB_STATUS.PENDING,
          BULK_BILLING_JOB_STATUS.PROCESSING,
          BULK_BILLING_JOB_STATUS.PARTIAL,
          BULK_BILLING_JOB_STATUS.FAILED,
        ],
      },
    }).session(session ?? null);
    if (unfinishedJobsCount > 0) {
      throw new AppError(
        409,
        'INCOMPLETE_BULK_BILLING_JOBS_BLOCK_CLOSE',
        `Cannot close ${billingMonth}: ${unfinishedJobsCount} incomplete or failed bulk billing job(s) remain.`
      );
    }

    const recon = await runFinancialReconciliationReport(shopId, session);
    if (!recon.healthy) {
      throw new AppError(
        409,
        'RECONCILIATION_ERRORS_BLOCK_CLOSE',
        `Cannot close ${billingMonth}: ${recon.summary.errorCount} financial reconciliation error(s) exist. Resolve errors before closing.`
      );
    }

    period.status = BILLING_PERIOD_STATUS.CLOSED;
    period.closedBy = new mongoose.Types.ObjectId(String(actorUserId));
    period.closedAt = new Date();
    period.closeNotes = input.notes?.trim() || null;
    period.version += 1;
    await period.save(session ? { session } : undefined);

    await recordFinancialAuditEvent({
      shopId,
      actorUserId,
      actorRole,
      entityType: 'BillingPeriod',
      entityId: String(period._id),
      eventType: FINANCIAL_AUDIT_EVENT_TYPES.BILLING_PERIOD_CLOSED,
      businessDate: todayIst,
      previousValues: { status: BILLING_PERIOD_STATUS.OPEN },
      newValues: { status: BILLING_PERIOD_STATUS.CLOSED, billingMonth },
      reason: period.closeNotes ?? 'Billing period closed',
      session,
    });

    return { billingPeriod: period.toJSON() };
  });
}

export async function reopenBillingPeriod(
  shopId: Types.ObjectId | string,
  billingMonth: string,
  actorUserId: Types.ObjectId | string,
  actorRole: UserRole,
  input: {
    reason: string;
    expectedVersion: number;
  }
) {
  assertValidBillingMonth(billingMonth);
  const todayIst = getIstBusinessDateString();

  return runFinancialTransaction(async (session) => {
    const period = await BillingPeriodModel.findOne({
      shopId,
      billingMonth,
    }).session(session ?? null);
    if (!period) {
      throw new AppError(404, 'BILLING_PERIOD_NOT_FOUND', 'Billing period not found.');
    }
    if (period.status !== BILLING_PERIOD_STATUS.CLOSED) {
      throw new AppError(
        409,
        'BILLING_PERIOD_NOT_CLOSED',
        'Only closed billing periods can be reopened.'
      );
    }
    if (period.version !== input.expectedVersion) {
      throw new AppError(
        409,
        'VERSION_CONFLICT',
        'Billing period was updated concurrently. Refresh and retry.'
      );
    }

    period.status = BILLING_PERIOD_STATUS.OPEN;
    period.reopenedBy = new mongoose.Types.ObjectId(String(actorUserId));
    period.reopenedAt = new Date();
    period.reopenReason = input.reason.trim();
    period.version += 1;
    await period.save(session ? { session } : undefined);

    await recordFinancialAuditEvent({
      shopId,
      actorUserId,
      actorRole,
      entityType: 'BillingPeriod',
      entityId: String(period._id),
      eventType: FINANCIAL_AUDIT_EVENT_TYPES.BILLING_PERIOD_REOPENED,
      businessDate: todayIst,
      previousValues: { status: BILLING_PERIOD_STATUS.CLOSED },
      newValues: { status: BILLING_PERIOD_STATUS.OPEN, billingMonth },
      reason: period.reopenReason,
      session,
    });

    return { billingPeriod: period.toJSON() };
  });
}
