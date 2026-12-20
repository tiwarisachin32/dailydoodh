import mongoose, { type Types } from 'mongoose';
import {
  CUSTOMER_DELIVERY_EXCEPTION_TYPES,
  CUSTOMER_SUBSCRIPTION_STATUS,
  DELIVERY_ITEM_SOURCE_TYPES,
  DELIVERY_ITEM_STATUS,
  DELIVERY_RATE_STATUS,
  FULFILMENT_MODES,
  OPERATIONAL_EXCEPTION_STATUS,
  PICKUP_ITEM_STATUS,
  PRODUCT_PRICE_STATUS,
  SUBSCRIPTION_PRICING_MODES,
  type CustomerStatus,
  type CustomerSubscriptionStatus,
  type DeliveryRateStatus,
  type FulfilmentMode,
  type ProductBaseUnit,
  type ProductDisplayUnit,
  type SubscriptionDeliveryShift,
  type SubscriptionFrequency,
  type SubscriptionFulfilmentMode,
  type SubscriptionPricingMode,
  type WeekdayName,
} from '../constants/domain.ts';
import { CustomerModel, type ICustomer } from '../models/Customer.ts';
import { CustomerDeliveryExceptionModel } from '../models/CustomerDeliveryException.ts';
import { CustomerSubscriptionModel } from '../models/CustomerSubscription.ts';
import { CustomerSubscriptionRevisionModel } from '../models/CustomerSubscriptionRevision.ts';
import { DeliveryItemModel } from '../models/DeliveryItem.ts';
import { ProductModel } from '../models/Product.ts';
import { ProductPriceModel } from '../models/ProductPrice.ts';
import { ShopModel, type IShop } from '../models/Shop.ts';
import {
  getIstBusinessDateString,
  getMonthCalendarRange,
  getWeekdayForBusinessDate,
  type BusinessWeekday,
} from '../utils/dateTime.ts';
import { AppError } from '../utils/errors.ts';
import {
  resolveConcreteFulfilmentForOccurrence,
  type FulfilmentOverrideLike,
  type HybridFulfilmentSchedule,
} from '../utils/fulfilmentResolver.ts';
import {
  findRevisionCoveringDate,
  resolveEffectiveProductPrice,
} from '../utils/scheduleMath.ts';
import {
  assertCustomerPortalFeatureEnabled,
  evaluateShopCustomerPortalEligibility,
  normalizePortalAccessStatus,
} from './customerPortalAuthService.ts';
import {
  getCustomerMonthlyCalendar,
  type CalendarPreviewLine,
} from './subscriptionScheduleService.ts';

export type CustomerCalendarDisplayStatus =
  | 'DELIVERED'
  | 'COLLECTED'
  | 'PARTIALLY_FULFILLED'
  | 'PENDING'
  | 'SKIPPED'
  | 'CANCELLED'
  | 'VACATION'
  | 'HOLIDAY'
  | 'PLANNED_EXTRA'
  | 'SCHEDULED'
  | 'UNSCHEDULED';

export interface CustomerPortalCalendarLine {
  id: string;
  date: string;
  recordKind: 'ACTUAL' | 'PROJECTED';
  sourceType: 'RECURRING_SUBSCRIPTION' | 'EXTRA_ORDER' | 'EXTRA_REQUIREMENT';
  subscriptionCode: string | null;
  productId: string;
  productName: string;
  baseUnit: ProductBaseUnit;
  displayUnit: ProductDisplayUnit;
  deliveryShift: SubscriptionDeliveryShift;
  fulfilmentMode: FulfilmentMode;
  status: CustomerCalendarDisplayStatus;
  rawStatus: string;
  scheduledQuantityBase: number;
  actualQuantityBase: number;
  extraQuantityBase: number;
  isQuantityOverride: boolean;
  isPlannedExtra: boolean;
  pricePaise: number | null;
  pricingQuantityBase: number | null;
  rateStatus: DeliveryRateStatus;
  amountPaise: number | null;
  isActualAmount: boolean;
}

export interface CustomerPortalCalendarDay {
  date: string;
  weekday: BusinessWeekday;
  isToday: boolean;
  isPast: boolean;
  isFuture: boolean;
  hasActualRecords: boolean;
  hasProjectedRecords: boolean;
  dayStatus: CustomerCalendarDisplayStatus;
  lines: CustomerPortalCalendarLine[];
}

export interface CustomerPortalFulfilledProductSummary {
  productId: string;
  productName: string;
  baseUnit: ProductBaseUnit;
  displayUnit: ProductDisplayUnit;
  deliveredQuantityBase: number;
  collectedQuantityBase: number;
  extraQuantityBase: number;
  totalFulfilledQuantityBase: number;
  fulfilledLinesCount: number;
  actualChargesPaise: number;
  missingRateCount: number;
}

export interface CustomerPortalUnitBreakdown {
  baseUnit: ProductBaseUnit;
  totalFulfilledQuantityBase: number;
  projectedRemainingQuantityBase: number;
}

export interface CustomerPortalCalendarSummary {
  fulfilledByProduct: CustomerPortalFulfilledProductSummary[];
  breakdownByUnit: CustomerPortalUnitBreakdown[];
  actualChargesPaise: number;
  projectedEstimatedPaise: number;
  deliveredDaysCount: number;
  collectedDaysCount: number;
  partiallyFulfilledDaysCount: number;
  pendingDaysCount: number;
  scheduledUpcomingDaysCount: number;
  skippedOrCancelledDaysCount: number;
  holidayOrVacationDaysCount: number;
  hasMissingRates: boolean;
  chargesLabel: 'PROVISIONAL_ACTUAL_NOT_FINAL_INVOICE';
}

export interface CustomerPortalSubscriptionSummary {
  _id: string;
  subscriptionCode: string;
  productId: string;
  productName: string;
  productCategory: string;
  baseUnit: ProductBaseUnit;
  displayUnit: ProductDisplayUnit;
  quantityBase: number;
  deliveryShift: SubscriptionDeliveryShift;
  fulfilmentMode: SubscriptionFulfilmentMode;
  hybridFulfilmentSchedule: {
    defaultMode: FulfilmentMode;
    shiftDefaults?: Partial<Record<SubscriptionDeliveryShift, FulfilmentMode>>;
    weekdayModes?: Partial<Record<WeekdayName, FulfilmentMode>>;
  } | null;
  frequency: SubscriptionFrequency;
  selectedWeekdays: WeekdayName[];
  intervalDays: number | null;
  recurrenceAnchorDate: string | null;
  pricingMode: SubscriptionPricingMode;
  effectivePricePaise: number | null;
  effectivePricingQuantityBase: number | null;
  effectivePriceFromDate: string | null;
  rateStatus: DeliveryRateStatus;
  status: CustomerSubscriptionStatus;
  effectiveFromDate: string | null;
  effectiveToDateExclusive: string | null;
}

const MAX_PAST_MONTHS_WINDOW = 24;
const MAX_FUTURE_MONTHS_WINDOW = 6;

const SAFE_CUSTOMER_PROJECTION =
  '_id shopId customerCode fullName mobile whatsappNumber email preferredShift customerSince status portalAccessStatus';

const SAFE_SHOP_PROJECTION =
  '_id shopCode shopName mobile whatsappNumber email address locality city state postalCode businessOpeningTime businessClosingTime status timezone currency billingCycle';

const SAFE_DELIVERY_ITEM_PROJECTION =
  '_id deliveryDate deliveryShift productId customerSubscriptionId sourceType plannedExceptionId productNameSnapshot baseUnitSnapshot displayUnitSnapshot scheduledQuantityBase deliveredQuantityBase extraQuantityBase pricingModeSnapshot pricePaiseSnapshot pricingQuantityBaseSnapshot rateStatus estimatedAmountPaise actualAmountPaise fulfilmentMode status pickupStatus exceptionCode regularScheduledQuantityBase cancellationSource cancelledByExceptionType';

function monthToIndex(monthStr: string): number {
  const [y, m] = monthStr.split('-').map(Number);
  return y * 12 + (m - 1);
}

function addMonthsToMonthString(monthStr: string, deltaMonths: number): string {
  const idx = monthToIndex(monthStr) + deltaMonths;
  const y = Math.floor(idx / 12);
  const m = ((idx % 12) + 12) % 12;
  return `${String(y).padStart(4, '0')}-${String(m + 1).padStart(2, '0')}`;
}

export function validateCalendarMonthParam(
  rawMonth?: string,
  todayIst = getIstBusinessDateString()
): string {
  const currentMonth = todayIst.slice(0, 7);
  const monthStr = rawMonth?.trim() || currentMonth;

  try {
    getMonthCalendarRange(monthStr);
  } catch {
    throw new AppError(
      400,
      'INVALID_CALENDAR_MONTH',
      'Month parameter must be a valid YYYY-MM value.'
    );
  }

  const diff = monthToIndex(monthStr) - monthToIndex(currentMonth);
  if (diff < -MAX_PAST_MONTHS_WINDOW || diff > MAX_FUTURE_MONTHS_WINDOW) {
    throw new AppError(
      400,
      'CALENDAR_MONTH_OUT_OF_RANGE',
      `Calendar month must be within ${MAX_PAST_MONTHS_WINDOW} months in the past and ${MAX_FUTURE_MONTHS_WINDOW} months ahead.`
    );
  }

  return monthStr;
}

async function loadCustomerPortalContext(customerId: string, shopId: string) {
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

function serializeSafeCustomerHeader(customer: ICustomer) {
  return {
    _id: String(customer._id),
    customerCode: customer.customerCode,
    fullName: customer.fullName,
    preferredShift: customer.preferredShift,
    customerSince: customer.customerSince,
    status: customer.status as CustomerStatus,
    portalAccessStatus: normalizePortalAccessStatus(customer.portalAccessStatus),
  };
}

function serializeSafeShopContact(shop: IShop) {
  return {
    _id: String(shop._id),
    shopCode: shop.shopCode,
    shopName: shop.shopName,
    mobile: shop.mobile,
    whatsappNumber: shop.whatsappNumber ?? null,
    email: shop.email,
    address: shop.address,
    locality: shop.locality ?? null,
    city: shop.city,
    state: shop.state,
    postalCode: shop.postalCode,
    businessOpeningTime: shop.businessOpeningTime ?? null,
    businessClosingTime: shop.businessClosingTime ?? null,
    status: shop.status,
  };
}

function mapActualItemStatus(item: {
  fulfilmentMode: string;
  status: string;
  pickupStatus?: string | null;
  scheduledQuantityBase: number;
  deliveredQuantityBase: number;
  exceptionCode?: string | null;
  cancelledByExceptionType?: string | null;
}): CustomerCalendarDisplayStatus {
  const scheduled = Number(item.scheduledQuantityBase ?? 0);
  const delivered = Number(item.deliveredQuantityBase ?? 0);

  if (item.fulfilmentMode === FULFILMENT_MODES.STORE_PICKUP) {
    const pStatus = item.pickupStatus ?? item.status;
    if (pStatus === PICKUP_ITEM_STATUS.COLLECTED) {
      if (scheduled > 0 && delivered > 0 && delivered < scheduled) {
        return 'PARTIALLY_FULFILLED';
      }
      return 'COLLECTED';
    }
    if (pStatus === PICKUP_ITEM_STATUS.PARTIALLY_COLLECTED) {
      return 'PARTIALLY_FULFILLED';
    }
    if (pStatus === PICKUP_ITEM_STATUS.CANCELLED) {
      if (item.cancelledByExceptionType === 'SHOP_HOLIDAY') return 'HOLIDAY';
      if (item.cancelledByExceptionType === 'VACATION') return 'VACATION';
      if (item.cancelledByExceptionType === 'SKIP_DELIVERY') return 'SKIPPED';
      return 'CANCELLED';
    }
    if (pStatus === PICKUP_ITEM_STATUS.NOT_COLLECTED) {
      if (item.exceptionCode === 'CUSTOMER_ON_VACATION') return 'VACATION';
      if (item.exceptionCode === 'SHOP_CLOSED') return 'HOLIDAY';
      return 'SKIPPED';
    }
    return 'PENDING';
  }

  if (item.status === DELIVERY_ITEM_STATUS.DELIVERED) {
    if (scheduled > 0 && delivered > 0 && delivered < scheduled) {
      return 'PARTIALLY_FULFILLED';
    }
    return 'DELIVERED';
  }
  if (item.status === DELIVERY_ITEM_STATUS.CANCELLED) {
    if (item.cancelledByExceptionType === 'SHOP_HOLIDAY') return 'HOLIDAY';
    if (item.cancelledByExceptionType === 'VACATION') return 'VACATION';
    if (item.cancelledByExceptionType === 'SKIP_DELIVERY') return 'SKIPPED';
    return 'CANCELLED';
  }
  if (item.status === DELIVERY_ITEM_STATUS.NOT_DELIVERED) {
    if (item.exceptionCode === 'CUSTOMER_ON_VACATION') return 'VACATION';
    if (item.exceptionCode === 'SHOP_CLOSED') return 'HOLIDAY';
    return 'SKIPPED';
  }
  return 'PENDING';
}

function mapProjectedLineStatus(
  eligibilityStatus: CalendarPreviewLine['eligibilityStatus']
): CustomerCalendarDisplayStatus | null {
  switch (eligibilityStatus) {
    case 'SCHEDULED':
    case 'RATE_UNAVAILABLE':
      return 'SCHEDULED';
    case 'PLANNED_EXTRA':
      return 'PLANNED_EXTRA';
    case 'SHOP_HOLIDAY':
      return 'HOLIDAY';
    case 'VACATION_SKIPPED':
      return 'VACATION';
    case 'DELIVERY_SKIPPED':
      return 'SKIPPED';
    case 'SUBSCRIPTION_PAUSED':
    case 'SUBSCRIPTION_STOPPED':
    case 'CUSTOMER_INACTIVE':
    case 'PRODUCT_UNAVAILABLE':
    case 'NOT_SCHEDULED':
      return null;
  }
}

function computeDayStatus(
  lines: CustomerPortalCalendarLine[]
): CustomerCalendarDisplayStatus {
  if (lines.length === 0) return 'UNSCHEDULED';

  const statuses = new Set(lines.map((l) => l.status));
  if (statuses.has('PARTIALLY_FULFILLED')) return 'PARTIALLY_FULFILLED';

  const hasDelivered = statuses.has('DELIVERED');
  const hasCollected = statuses.has('COLLECTED');
  const hasPending = statuses.has('PENDING');

  if ((hasDelivered || hasCollected) && !hasPending) {
    if (hasCollected && !hasDelivered) return 'COLLECTED';
    return 'DELIVERED';
  }
  if (hasPending) return 'PENDING';
  if (statuses.has('SCHEDULED')) return 'SCHEDULED';
  if (statuses.has('PLANNED_EXTRA')) return 'PLANNED_EXTRA';
  if (statuses.has('VACATION')) return 'VACATION';
  if (statuses.has('HOLIDAY')) return 'HOLIDAY';
  if (statuses.has('SKIPPED')) return 'SKIPPED';
  if (statuses.has('CANCELLED')) return 'CANCELLED';
  return 'UNSCHEDULED';
}

function sanitizeHybridSchedule(
  schedule: HybridFulfilmentSchedule | null | undefined
) {
  if (!schedule) return null;
  return {
    defaultMode: schedule.defaultMode,
    ...(schedule.shiftDefaults ? { shiftDefaults: schedule.shiftDefaults } : {}),
    ...(schedule.weekdayModes ? { weekdayModes: schedule.weekdayModes } : {}),
  };
}

function isFulfilledStatus(status: CustomerCalendarDisplayStatus): boolean {
  return (
    status === 'DELIVERED' ||
    status === 'COLLECTED' ||
    status === 'PARTIALLY_FULFILLED'
  );
}

function sortLinesByShiftAndProduct(
  a: CustomerPortalCalendarLine,
  b: CustomerPortalCalendarLine
): number {
  if (a.deliveryShift !== b.deliveryShift) {
    return a.deliveryShift === 'MORNING' ? -1 : 1;
  }
  if (a.productName !== b.productName) {
    return a.productName.localeCompare(b.productName);
  }
  return a.recordKind === 'ACTUAL' ? -1 : 1;
}

async function buildMergedCustomerCalendar(params: {
  shopId: string;
  customerId: string;
  monthStr: string;
  todayIst: string;
}): Promise<{
  month: string;
  daysInMonth: number;
  todayIst: string;
  days: CustomerPortalCalendarDay[];
  summary: CustomerPortalCalendarSummary;
}> {
  const { shopId, customerId, monthStr, todayIst } = params;
  const monthRange = getMonthCalendarRange(monthStr);

  // Reuse read-only IST recurrence/pricing/exception engine + bounded projected reads.
  // ZERO writes are performed.
  const [projectedCalendar, actualItems, subscriptions, revisions, fulfilmentOverrides] =
    await Promise.all([
      getCustomerMonthlyCalendar(shopId, customerId, { month: monthStr }),
      DeliveryItemModel.find({
        shopId,
        customerId,
        deliveryDate: { $gte: monthRange.startDate, $lte: monthRange.endDate },
      })
        .select(SAFE_DELIVERY_ITEM_PROJECTION)
        .lean(),
      CustomerSubscriptionModel.find({
        shopId,
        customerId,
      })
        .select(
          '_id subscriptionCode productId deliveryShift fulfilmentMode hybridFulfilmentSchedule status'
        )
        .lean(),
      CustomerSubscriptionRevisionModel.find({
        shopId,
        customerId,
        effectiveFromDate: { $lte: monthRange.endDate },
      })
        .select(
          'subscriptionId revisionNumber effectiveFromDate effectiveToDateExclusive lifecycleStatus quantityBase frequency selectedWeekdays intervalDays recurrenceAnchorDate deliveryShift fulfilmentMode hybridFulfilmentSchedule pricingMode fixedPricePaise fixedPricingQuantityBase'
        )
        .sort({ revisionNumber: 1 })
        .lean(),
      CustomerDeliveryExceptionModel.find({
        shopId,
        customerId,
        status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
        exceptionType: CUSTOMER_DELIVERY_EXCEPTION_TYPES.FULFILMENT_OVERRIDE,
        startDate: { $lte: monthRange.endDate },
        endDateInclusive: { $gte: monthRange.startDate },
      })
        .select(
          '_id customerId customerSubscriptionId productId exceptionType scopeType startDate endDateInclusive applicableShift overrideFulfilmentMode status'
        )
        .lean(),
    ]);

  const subById = new Map(
    subscriptions.map((sub) => [String(sub._id), sub] as const)
  );
  const revisionsBySub = new Map<string, typeof revisions>();
  for (const rev of revisions) {
    const k = String(rev.subscriptionId);
    const list = revisionsBySub.get(k) ?? [];
    list.push(rev);
    revisionsBySub.set(k, list);
  }

  const actualByDate = new Map<string, typeof actualItems>();
  for (const item of actualItems) {
    const list = actualByDate.get(item.deliveryDate) ?? [];
    list.push(item);
    actualByDate.set(item.deliveryDate, list);
  }

  const safeOverrides: FulfilmentOverrideLike[] = fulfilmentOverrides.map(
    (exc) => ({
      _id: exc._id,
      customerId: exc.customerId,
      customerSubscriptionId: exc.customerSubscriptionId ?? null,
      productId: exc.productId ?? null,
      exceptionType: exc.exceptionType,
      scopeType: exc.scopeType,
      startDate: exc.startDate,
      endDateInclusive: exc.endDateInclusive,
      applicableShift: exc.applicableShift,
      overrideFulfilmentMode: exc.overrideFulfilmentMode ?? null,
      status: exc.status,
      reason: null,
    })
  );

  const fulfilledByProductMap = new Map<
    string,
    CustomerPortalFulfilledProductSummary
  >();
  const unitBreakdownMap = new Map<ProductBaseUnit, CustomerPortalUnitBreakdown>();

  let actualChargesPaise = 0;
  let projectedEstimatedPaise = 0;
  let deliveredDaysCount = 0;
  let collectedDaysCount = 0;
  let partiallyFulfilledDaysCount = 0;
  let pendingDaysCount = 0;
  let scheduledUpcomingDaysCount = 0;
  let skippedOrCancelledDaysCount = 0;
  let holidayOrVacationDaysCount = 0;
  let hasMissingRates = false;

  const ensureUnit = (baseUnit: ProductBaseUnit): CustomerPortalUnitBreakdown => {
    const existing = unitBreakdownMap.get(baseUnit);
    if (existing) return existing;
    const created: CustomerPortalUnitBreakdown = {
      baseUnit,
      totalFulfilledQuantityBase: 0,
      projectedRemainingQuantityBase: 0,
    };
    unitBreakdownMap.set(baseUnit, created);
    return created;
  };

  const days: CustomerPortalCalendarDay[] = projectedCalendar.days.map((day) => {
    const dateStr = day.date;
    const dayActualItems = actualByDate.get(dateStr) ?? [];
    const matchedRecurringKeys = new Set<string>();
    const matchedPlannedExceptionIds = new Set<string>();
    const matchedExtraProductShiftKeys = new Set<string>();

    const lines: CustomerPortalCalendarLine[] = [];

    for (const item of dayActualItems) {
      const subIdStr = item.customerSubscriptionId
        ? String(item.customerSubscriptionId)
        : null;
      const sub = subIdStr ? subById.get(subIdStr) ?? null : null;

      if (subIdStr) {
        matchedRecurringKeys.add(`${item.deliveryShift}|${subIdStr}`);
      }
      if (item.plannedExceptionId) {
        matchedPlannedExceptionIds.add(String(item.plannedExceptionId));
      }
      if (item.sourceType === DELIVERY_ITEM_SOURCE_TYPES.EXTRA_ORDER) {
        matchedExtraProductShiftKeys.add(
          `${item.deliveryShift}|${String(item.productId)}`
        );
      }

      const displayStatus = mapActualItemStatus(item);
      const isPickup = item.fulfilmentMode === FULFILMENT_MODES.STORE_PICKUP;
      const fulfilledQty = Number(item.deliveredQuantityBase ?? 0);
      const scheduledQty = Number(item.scheduledQuantityBase ?? 0);
      const extraQty = Number(item.extraQuantityBase ?? 0);
      const rateMissing = item.rateStatus === DELIVERY_RATE_STATUS.RATE_UNAVAILABLE;

      const isFulfilled = isFulfilledStatus(displayStatus) || fulfilledQty > 0;
      const isPending = displayStatus === 'PENDING';

      let amountPaise: number | null = null;
      let isActualAmount = false;
      if (isFulfilled) {
        if (!rateMissing) {
          amountPaise = Number(item.actualAmountPaise ?? 0);
          isActualAmount = true;
          actualChargesPaise += amountPaise;
        } else {
          hasMissingRates = true;
        }

        const prodKey = String(item.productId);
        const existingProd = fulfilledByProductMap.get(prodKey) ?? {
          productId: prodKey,
          productName: item.productNameSnapshot,
          baseUnit: item.baseUnitSnapshot,
          displayUnit: item.displayUnitSnapshot,
          deliveredQuantityBase: 0,
          collectedQuantityBase: 0,
          extraQuantityBase: 0,
          totalFulfilledQuantityBase: 0,
          fulfilledLinesCount: 0,
          actualChargesPaise: 0,
          missingRateCount: 0,
        };
        if (isPickup) {
          existingProd.collectedQuantityBase += fulfilledQty;
        } else {
          existingProd.deliveredQuantityBase += fulfilledQty;
        }
        existingProd.extraQuantityBase += extraQty;
        existingProd.totalFulfilledQuantityBase += fulfilledQty;
        existingProd.fulfilledLinesCount += 1;
        if (!rateMissing) {
          existingProd.actualChargesPaise += Number(item.actualAmountPaise ?? 0);
        } else {
          existingProd.missingRateCount += 1;
        }
        fulfilledByProductMap.set(prodKey, existingProd);

        const unitEntry = ensureUnit(item.baseUnitSnapshot);
        unitEntry.totalFulfilledQuantityBase += fulfilledQty;
      } else if (isPending) {
        if (rateMissing) {
          hasMissingRates = true;
        } else if (typeof item.estimatedAmountPaise === 'number') {
          amountPaise = item.estimatedAmountPaise;
          projectedEstimatedPaise += amountPaise;
        }
        const unitEntry = ensureUnit(item.baseUnitSnapshot);
        unitEntry.projectedRemainingQuantityBase += scheduledQty;
      }

      const rawStatus = isPickup
        ? (item.pickupStatus ?? item.status)
        : item.status;

      lines.push({
        id: String(item._id),
        date: dateStr,
        recordKind: 'ACTUAL',
        sourceType:
          item.sourceType === DELIVERY_ITEM_SOURCE_TYPES.EXTRA_ORDER
            ? 'EXTRA_ORDER'
            : 'RECURRING_SUBSCRIPTION',
        subscriptionCode: sub?.subscriptionCode ?? null,
        productId: String(item.productId),
        productName: item.productNameSnapshot,
        baseUnit: item.baseUnitSnapshot,
        displayUnit: item.displayUnitSnapshot,
        deliveryShift: item.deliveryShift,
        fulfilmentMode: item.fulfilmentMode,
        status: displayStatus,
        rawStatus,
        scheduledQuantityBase: scheduledQty,
        actualQuantityBase: fulfilledQty,
        extraQuantityBase: extraQty,
        isQuantityOverride:
          item.regularScheduledQuantityBase != null &&
          item.regularScheduledQuantityBase !== scheduledQty,
        isPlannedExtra: Boolean(item.plannedExceptionId),
        pricePaise:
          typeof item.pricePaiseSnapshot === 'number'
            ? item.pricePaiseSnapshot
            : null,
        pricingQuantityBase:
          typeof item.pricingQuantityBaseSnapshot === 'number'
            ? item.pricingQuantityBaseSnapshot
            : null,
        rateStatus: item.rateStatus,
        amountPaise,
        isActualAmount,
      });
    }

    for (const pLine of day.lines) {
      const mappedStatus = mapProjectedLineStatus(pLine.eligibilityStatus);
      if (!mappedStatus) continue;

      if (pLine.sourceType === 'EXTRA_REQUIREMENT') {
        if (
          pLine.exceptionId &&
          matchedPlannedExceptionIds.has(String(pLine.exceptionId))
        ) {
          continue;
        }
        if (
          matchedExtraProductShiftKeys.has(
            `${pLine.deliveryShift}|${pLine.productId}`
          )
        ) {
          continue;
        }
      } else if (
        matchedRecurringKeys.has(
          `${pLine.deliveryShift}|${pLine.subscriptionId}`
        )
      ) {
        continue;
      }

      const sub =
        pLine.sourceType === 'EXTRA_REQUIREMENT'
          ? null
          : subById.get(pLine.subscriptionId) ?? null;
      const rev = sub
        ? findRevisionCoveringDate(
            revisionsBySub.get(String(sub._id)) ?? [],
            dateStr
          )
        : null;

      const resolvedFulfilment = resolveConcreteFulfilmentForOccurrence({
        dateStr,
        shift: pLine.deliveryShift,
        customerId,
        subscriptionId: pLine.subscriptionId,
        productId: pLine.productId,
        subscription: sub
          ? {
              fulfilmentMode: sub.fulfilmentMode,
              hybridFulfilmentSchedule: sub.hybridFulfilmentSchedule ?? null,
            }
          : null,
        revision: rev
          ? {
              fulfilmentMode: rev.fulfilmentMode,
              hybridFulfilmentSchedule: rev.hybridFulfilmentSchedule ?? null,
            }
          : null,
        customerExceptions: safeOverrides,
      });

      const rateMissing = pLine.eligibilityStatus === 'RATE_UNAVAILABLE';
      const isUpcomingActive =
        mappedStatus === 'SCHEDULED' || mappedStatus === 'PLANNED_EXTRA';

      if (isUpcomingActive) {
        if (rateMissing) {
          hasMissingRates = true;
        } else if (
          dateStr >= todayIst &&
          typeof pLine.estimatedAmountPaise === 'number'
        ) {
          projectedEstimatedPaise += pLine.estimatedAmountPaise;
        }
        if (dateStr >= todayIst) {
          const unitEntry = ensureUnit(pLine.baseUnit);
          unitEntry.projectedRemainingQuantityBase += pLine.expectedQuantityBase;
        }
      }

      lines.push({
        id: `proj:${dateStr}:${pLine.deliveryShift}:${pLine.subscriptionId}`,
        date: dateStr,
        recordKind: 'PROJECTED',
        sourceType:
          pLine.sourceType === 'EXTRA_REQUIREMENT'
            ? 'EXTRA_REQUIREMENT'
            : 'RECURRING_SUBSCRIPTION',
        subscriptionCode:
          pLine.sourceType === 'EXTRA_REQUIREMENT'
            ? null
            : pLine.subscriptionCode,
        productId: pLine.productId,
        productName: pLine.productName,
        baseUnit: pLine.baseUnit,
        displayUnit: pLine.displayUnit,
        deliveryShift: pLine.deliveryShift,
        fulfilmentMode: resolvedFulfilment.mode,
        status: mappedStatus,
        rawStatus: pLine.eligibilityStatus,
        scheduledQuantityBase: pLine.expectedQuantityBase,
        actualQuantityBase: 0,
        extraQuantityBase: pLine.isPlannedExtra
          ? pLine.expectedQuantityBase
          : 0,
        isQuantityOverride: Boolean(pLine.isQuantityOverride),
        isPlannedExtra: Boolean(pLine.isPlannedExtra),
        pricePaise: typeof pLine.pricePaise === 'number' ? pLine.pricePaise : null,
        pricingQuantityBase:
          typeof pLine.pricingQuantityBase === 'number'
            ? pLine.pricingQuantityBase
            : null,
        rateStatus: rateMissing
          ? DELIVERY_RATE_STATUS.RATE_UNAVAILABLE
          : DELIVERY_RATE_STATUS.RESOLVED,
        amountPaise:
          typeof pLine.estimatedAmountPaise === 'number'
            ? pLine.estimatedAmountPaise
            : null,
        isActualAmount: false,
      });
    }

    lines.sort(sortLinesByShiftAndProduct);

    const dayStatus = computeDayStatus(lines);
    if (dayStatus === 'DELIVERED') deliveredDaysCount += 1;
    else if (dayStatus === 'COLLECTED') collectedDaysCount += 1;
    else if (dayStatus === 'PARTIALLY_FULFILLED')
      partiallyFulfilledDaysCount += 1;
    else if (dayStatus === 'PENDING') pendingDaysCount += 1;
    else if (dayStatus === 'SCHEDULED' || dayStatus === 'PLANNED_EXTRA') {
      if (dateStr >= todayIst) scheduledUpcomingDaysCount += 1;
    } else if (dayStatus === 'SKIPPED' || dayStatus === 'CANCELLED') {
      skippedOrCancelledDaysCount += 1;
    } else if (dayStatus === 'HOLIDAY' || dayStatus === 'VACATION') {
      holidayOrVacationDaysCount += 1;
    }

    return {
      date: dateStr,
      weekday: day.weekday,
      isToday: dateStr === todayIst,
      isPast: dateStr < todayIst,
      isFuture: dateStr > todayIst,
      hasActualRecords: lines.some((l) => l.recordKind === 'ACTUAL'),
      hasProjectedRecords: lines.some((l) => l.recordKind === 'PROJECTED'),
      dayStatus,
      lines,
    };
  });

  return {
    month: monthStr,
    daysInMonth: monthRange.daysInMonth,
    todayIst,
    days,
    summary: {
      fulfilledByProduct: Array.from(fulfilledByProductMap.values()).sort(
        (a, b) => a.productName.localeCompare(b.productName)
      ),
      breakdownByUnit: Array.from(unitBreakdownMap.values()).sort((a, b) =>
        a.baseUnit.localeCompare(b.baseUnit)
      ),
      actualChargesPaise,
      projectedEstimatedPaise,
      deliveredDaysCount,
      collectedDaysCount,
      partiallyFulfilledDaysCount,
      pendingDaysCount,
      scheduledUpcomingDaysCount,
      skippedOrCancelledDaysCount,
      holidayOrVacationDaysCount,
      hasMissingRates,
      chargesLabel: 'PROVISIONAL_ACTUAL_NOT_FINAL_INVOICE',
    },
  };
}

async function loadCustomerSubscriptionSummaries(
  shopId: string,
  customerId: string,
  todayIst: string
): Promise<CustomerPortalSubscriptionSummary[]> {
  const subscriptions = await CustomerSubscriptionModel.find({
    shopId,
    customerId,
  })
    .select(
      '_id subscriptionCode productId deliveryShift fulfilmentMode hybridFulfilmentSchedule status'
    )
    .sort({ subscriptionCode: 1 })
    .lean();

  if (subscriptions.length === 0) return [];

  const subIds = subscriptions.map((s) => s._id);
  const productIds = Array.from(
    new Set(subscriptions.map((s) => String(s.productId)))
  ).map((id) => new mongoose.Types.ObjectId(id));

  const [revisions, products, prices] = await Promise.all([
    CustomerSubscriptionRevisionModel.find({
      shopId,
      subscriptionId: { $in: subIds },
    })
      .select(
        'subscriptionId revisionNumber effectiveFromDate effectiveToDateExclusive lifecycleStatus quantityBase frequency selectedWeekdays intervalDays recurrenceAnchorDate deliveryShift fulfilmentMode hybridFulfilmentSchedule pricingMode fixedPricePaise fixedPricingQuantityBase'
      )
      .sort({ revisionNumber: 1 })
      .lean(),
    ProductModel.find({ shopId, _id: { $in: productIds } })
      .select('_id name category baseUnit displayUnit')
      .lean(),
    ProductPriceModel.find({
      shopId,
      productId: { $in: productIds },
      status: PRODUCT_PRICE_STATUS.ACTIVE,
    })
      .select('productId pricePaise pricingQuantityBase effectiveFromDate effectiveToDateExclusive status')
      .sort({ effectiveFromDate: 1 })
      .lean(),
  ]);

  const productMap = new Map(products.map((p) => [String(p._id), p] as const));
  const revisionsBySub = new Map<string, typeof revisions>();
  for (const rev of revisions) {
    const k = String(rev.subscriptionId);
    const list = revisionsBySub.get(k) ?? [];
    list.push(rev);
    revisionsBySub.set(k, list);
  }
  const pricesByProduct = new Map<string, typeof prices>();
  for (const pr of prices) {
    const k = String(pr.productId);
    const list = pricesByProduct.get(k) ?? [];
    list.push(pr);
    pricesByProduct.set(k, list);
  }

  const statusOrder: Record<CustomerSubscriptionStatus, number> = {
    [CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE]: 0,
    [CUSTOMER_SUBSCRIPTION_STATUS.PAUSED]: 1,
    [CUSTOMER_SUBSCRIPTION_STATUS.STOPPED]: 2,
  };

  const results: CustomerPortalSubscriptionSummary[] = [];

  for (const sub of subscriptions) {
    const product = productMap.get(String(sub.productId));
    if (!product) continue;

    const subRevs = revisionsBySub.get(String(sub._id)) ?? [];
    const activeRev =
      findRevisionCoveringDate(subRevs, todayIst) ??
      subRevs[subRevs.length - 1] ??
      null;

    if (!activeRev) continue;

    let effectivePricePaise: number | null = null;
    let effectivePricingQuantityBase: number | null = null;
    let effectivePriceFromDate: string | null = null;

    if (activeRev.pricingMode === SUBSCRIPTION_PRICING_MODES.CUSTOMER_FIXED_RATE) {
      if (activeRev.fixedPricePaise && activeRev.fixedPricingQuantityBase) {
        effectivePricePaise = activeRev.fixedPricePaise;
        effectivePricingQuantityBase = activeRev.fixedPricingQuantityBase;
        effectivePriceFromDate = activeRev.effectiveFromDate;
      }
    } else {
      const resolved = resolveEffectiveProductPrice(
        pricesByProduct.get(String(product._id)) ?? [],
        todayIst
      );
      if (resolved) {
        effectivePricePaise = resolved.pricePaise;
        effectivePricingQuantityBase = resolved.pricingQuantityBase;
        effectivePriceFromDate = resolved.effectiveFromDate;
      }
    }

    const firstRev = subRevs[0] ?? activeRev;
    const effectiveMode =
      activeRev.fulfilmentMode ?? sub.fulfilmentMode ?? FULFILMENT_MODES.HOME_DELIVERY;
    const hybridSchedule =
      effectiveMode === 'HYBRID'
        ? sanitizeHybridSchedule(
            activeRev.hybridFulfilmentSchedule ?? sub.hybridFulfilmentSchedule
          )
        : null;

    results.push({
      _id: String(sub._id),
      subscriptionCode: sub.subscriptionCode,
      productId: String(product._id),
      productName: product.name,
      productCategory: product.category,
      baseUnit: product.baseUnit,
      displayUnit: product.displayUnit,
      quantityBase: activeRev.quantityBase,
      deliveryShift: activeRev.deliveryShift ?? sub.deliveryShift,
      fulfilmentMode: effectiveMode,
      hybridFulfilmentSchedule: hybridSchedule,
      frequency: activeRev.frequency,
      selectedWeekdays: activeRev.selectedWeekdays ?? [],
      intervalDays: activeRev.intervalDays ?? null,
      recurrenceAnchorDate: activeRev.recurrenceAnchorDate ?? null,
      pricingMode: activeRev.pricingMode,
      effectivePricePaise,
      effectivePricingQuantityBase,
      effectivePriceFromDate,
      rateStatus:
        effectivePricePaise !== null
          ? DELIVERY_RATE_STATUS.RESOLVED
          : DELIVERY_RATE_STATUS.RATE_UNAVAILABLE,
      status: sub.status,
      effectiveFromDate: firstRev.effectiveFromDate ?? null,
      effectiveToDateExclusive: activeRev.effectiveToDateExclusive ?? null,
    });
  }

  results.sort((a, b) => {
    const orderDiff = statusOrder[a.status] - statusOrder[b.status];
    if (orderDiff !== 0) return orderDiff;
    if (a.deliveryShift !== b.deliveryShift) {
      return a.deliveryShift === 'MORNING' ? -1 : 1;
    }
    return a.productName.localeCompare(b.productName);
  });

  return results;
}

export async function getCustomerPortalDashboard(
  customerId: string,
  shopId: string
) {
  const { customer, shop, eligibility } = await loadCustomerPortalContext(
    customerId,
    shopId
  );

  const todayIst = getIstBusinessDateString();
  const currentMonth = todayIst.slice(0, 7);

  const [calendar, allSubscriptions] = await Promise.all([
    buildMergedCustomerCalendar({
      shopId,
      customerId,
      monthStr: currentMonth,
      todayIst,
    }),
    loadCustomerSubscriptionSummaries(shopId, customerId, todayIst),
  ]);

  const todayDay = calendar.days.find((d) => d.date === todayIst) ?? null;
  const activeSubscriptions = allSubscriptions.filter(
    (s) => s.status === CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE
  );

  // Find next scheduled occurrence strictly after today.
  let nextScheduledOccurrence: {
    date: string;
    weekday: BusinessWeekday;
    lines: CustomerPortalCalendarLine[];
  } | null = null;

  const findNextInDays = (days: CustomerPortalCalendarDay[]) => {
    for (const day of days) {
      if (day.date <= todayIst) continue;
      const eligibleLines = day.lines.filter(
        (l) =>
          l.status === 'SCHEDULED' ||
          l.status === 'PLANNED_EXTRA' ||
          l.status === 'PENDING'
      );
      if (eligibleLines.length > 0) {
        return {
          date: day.date,
          weekday: day.weekday,
          lines: eligibleLines,
        };
      }
    }
    return null;
  };

  nextScheduledOccurrence = findNextInDays(calendar.days);

  // If no upcoming occurrence remains in current month, peek next month (read-only).
  if (!nextScheduledOccurrence && activeSubscriptions.length > 0) {
    const nextMonth = addMonthsToMonthString(currentMonth, 1);
    const nextMonthCalendar = await buildMergedCustomerCalendar({
      shopId,
      customerId,
      monthStr: nextMonth,
      todayIst,
    });
    nextScheduledOccurrence = findNextInDays(nextMonthCalendar.days);
  }

  return {
    customer: serializeSafeCustomerHeader(customer),
    shop: serializeSafeShopContact(shop),
    today: {
      date: todayIst,
      weekday: getWeekdayForBusinessDate(todayIst),
      dayStatus: todayDay?.dayStatus ?? 'UNSCHEDULED',
      lines: todayDay?.lines ?? [],
    },
    nextScheduledOccurrence,
    currentMonth: {
      month: currentMonth,
      summary: calendar.summary,
    },
    activeSubscriptions,
    subscriptionCounts: {
      active: activeSubscriptions.length,
      paused: allSubscriptions.filter(
        (s) => s.status === CUSTOMER_SUBSCRIPTION_STATUS.PAUSED
      ).length,
      stopped: allSubscriptions.filter(
        (s) => s.status === CUSTOMER_SUBSCRIPTION_STATUS.STOPPED
      ).length,
      total: allSubscriptions.length,
    },
    subscriptionState: {
      effectiveStatus: eligibility.subscriptionState.effectiveStatus,
      isReadOnly: eligibility.subscriptionState.isReadOnly,
    },
    permissions: {
      canModifyOrders: false,
      canSubmitPayments: false,
      readOnlyHistoricalAccess: eligibility.subscriptionState.isReadOnly,
    },
  };
}

export async function getCustomerPortalSubscriptions(
  customerId: string,
  shopId: string
) {
  const { customer, shop, eligibility } = await loadCustomerPortalContext(
    customerId,
    shopId
  );

  const todayIst = getIstBusinessDateString();
  const subscriptions = await loadCustomerSubscriptionSummaries(
    shopId,
    customerId,
    todayIst
  );

  return {
    customer: serializeSafeCustomerHeader(customer),
    shop: {
      _id: String(shop._id),
      shopCode: shop.shopCode,
      shopName: shop.shopName,
    },
    asOfDate: todayIst,
    subscriptions,
    counts: {
      active: subscriptions.filter(
        (s) => s.status === CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE
      ).length,
      paused: subscriptions.filter(
        (s) => s.status === CUSTOMER_SUBSCRIPTION_STATUS.PAUSED
      ).length,
      stopped: subscriptions.filter(
        (s) => s.status === CUSTOMER_SUBSCRIPTION_STATUS.STOPPED
      ).length,
      total: subscriptions.length,
    },
    subscriptionState: {
      effectiveStatus: eligibility.subscriptionState.effectiveStatus,
      isReadOnly: eligibility.subscriptionState.isReadOnly,
    },
    permissions: {
      canModifyOrders: false,
      canSubmitPayments: false,
      readOnlyHistoricalAccess: eligibility.subscriptionState.isReadOnly,
    },
  };
}

export async function getCustomerPortalCalendar(
  customerId: string,
  shopId: string,
  rawMonth?: string
) {
  const { customer, shop, eligibility } = await loadCustomerPortalContext(
    customerId,
    shopId
  );

  const todayIst = getIstBusinessDateString();
  const monthStr = validateCalendarMonthParam(rawMonth, todayIst);

  const calendar = await buildMergedCustomerCalendar({
    shopId,
    customerId,
    monthStr,
    todayIst,
  });

  const currentMonth = todayIst.slice(0, 7);
  const minMonth = addMonthsToMonthString(currentMonth, -MAX_PAST_MONTHS_WINDOW);
  const maxMonth = addMonthsToMonthString(currentMonth, MAX_FUTURE_MONTHS_WINDOW);

  return {
    customer: serializeSafeCustomerHeader(customer),
    shop: {
      _id: String(shop._id),
      shopCode: shop.shopCode,
      shopName: shop.shopName,
    },
    month: calendar.month,
    daysInMonth: calendar.daysInMonth,
    todayIst: calendar.todayIst,
    minMonth,
    maxMonth,
    days: calendar.days,
    summary: calendar.summary,
    subscriptionState: {
      effectiveStatus: eligibility.subscriptionState.effectiveStatus,
      isReadOnly: eligibility.subscriptionState.isReadOnly,
    },
    permissions: {
      canModifyOrders: false,
      canSubmitPayments: false,
      readOnlyHistoricalAccess: eligibility.subscriptionState.isReadOnly,
    },
  };
}
