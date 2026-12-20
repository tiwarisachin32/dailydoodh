import mongoose, { type Types } from 'mongoose';
import {
  CUSTOMER_DELIVERY_EXCEPTION_TYPES,
  CUSTOMER_STATUS,
  CUSTOMER_SUBSCRIPTION_STATUS,
  EMPLOYEE_PROFILE_STATUS,
  OPERATIONAL_EXCEPTION_STATUS,
  PRODUCT_PRICE_STATUS,
  PRODUCT_STATUS,
  SUBSCRIPTION_DELIVERY_SHIFTS,
  SUBSCRIPTION_PRICING_MODES,
  TEMPORARY_ASSIGNMENT_STATUS,
  type ProductBaseUnit,
  type ProductDisplayUnit,
  type SubscriptionDeliveryShift,
  type SubscriptionFrequency,
  type SubscriptionPricingMode,
} from '../constants/domain.ts';
import { CustomerModel } from '../models/Customer.ts';
import { CustomerDeliveryExceptionModel } from '../models/CustomerDeliveryException.ts';
import { CustomerStatusHistoryModel } from '../models/CustomerStatusHistory.ts';
import { CustomerSubscriptionModel } from '../models/CustomerSubscription.ts';
import { CustomerSubscriptionRevisionModel } from '../models/CustomerSubscriptionRevision.ts';
import { DeliveryRouteModel } from '../models/DeliveryRoute.ts';
import { EmployeeLeaveModel } from '../models/EmployeeLeave.ts';
import { EmployeeProfileModel } from '../models/EmployeeProfile.ts';
import { ProductModel } from '../models/Product.ts';
import { ProductPriceModel } from '../models/ProductPrice.ts';
import { ShopHolidayModel } from '../models/ShopHoliday.ts';
import { TemporaryDeliveryAssignmentModel } from '../models/TemporaryDeliveryAssignment.ts';
import {
  getIstBusinessDateString,
  getMonthCalendarRange,
  getWeekdayForBusinessDate,
  isValidBusinessDateString,
} from '../utils/dateTime.ts';
import { AppError } from '../utils/errors.ts';
import {
  calculateLineAmountPaise,
  doesRecurrenceMatchDate,
  findRevisionCoveringDate,
  resolveCustomerEligibilityOnDate,
  resolveEffectiveProductPrice,
} from '../utils/scheduleMath.ts';
import {
  resolveEmployeeAssignmentForDate,
  resolvePlannedExtrasForCustomerDate,
  resolveQuantityOverrideForOccurrence,
  resolveSuppressionsForOccurrence,
  type SuppressionReasonItem,
} from './operationalExceptionResolutionService.ts';

export type CalendarLineStatus =
  | 'SCHEDULED'
  | 'NOT_SCHEDULED'
  | 'SUBSCRIPTION_PAUSED'
  | 'SUBSCRIPTION_STOPPED'
  | 'CUSTOMER_INACTIVE'
  | 'PRODUCT_UNAVAILABLE'
  | 'RATE_UNAVAILABLE'
  | 'VACATION_SKIPPED'
  | 'DELIVERY_SKIPPED'
  | 'SHOP_HOLIDAY'
  | 'PLANNED_EXTRA';

export interface CalendarPreviewLine {
  date: string;
  weekday: string;
  subscriptionId: string;
  subscriptionCode: string;
  sourceType?: 'RECURRING_SUBSCRIPTION' | 'EXTRA_REQUIREMENT';
  productId: string;
  productCode: string;
  productName: string;
  baseUnit: ProductBaseUnit;
  displayUnit: ProductDisplayUnit;
  deliveryShift: SubscriptionDeliveryShift;
  frequency: SubscriptionFrequency | 'PLANNED_EXTRA';
  pricingMode: SubscriptionPricingMode;
  eligibilityStatus: CalendarLineStatus;
  eligibilityDetail: string;
  regularQuantityBase?: number;
  expectedQuantityBase: number;
  isQuantityOverride?: boolean;
  quantityOverrideDeltaBase?: number;
  overrideReason?: string | null;
  isPlannedExtra?: boolean;
  exceptionId?: string | null;
  suppressionReasons?: SuppressionReasonItem[];
  pricePaise: number | null;
  pricingQuantityBase: number | null;
  estimatedAmountPaise: number | null;
}

export async function getCustomerMonthlyCalendar(
  shopId: Types.ObjectId | string,
  customerId: string,
  query: {
    month?: string;
    productId?: string;
    shift?: 'ALL' | SubscriptionDeliveryShift;
  }
) {
  const customer = await CustomerModel.findOne({ _id: customerId, shopId }).lean();
  if (!customer) {
    throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer not found.');
  }

  const todayIst = getIstBusinessDateString();
  const monthStr = query.month?.trim() || todayIst.slice(0, 7);
  let monthRange: ReturnType<typeof getMonthCalendarRange>;
  try {
    monthRange = getMonthCalendarRange(monthStr);
  } catch {
    throw new AppError(
      400,
      'INVALID_CALENDAR_MONTH',
      'Month parameter must be in YYYY-MM format.'
    );
  }

  const subFilter: Record<string, unknown> = {
    shopId,
    customerId: customer._id,
  };
  if (query.productId) {
    subFilter.productId = query.productId;
  }
  if (query.shift && query.shift !== 'ALL') {
    subFilter.deliveryShift = query.shift;
  }

  const [subscriptions, statusHistory, customerExceptions, holidays] =
    await Promise.all([
      CustomerSubscriptionModel.find(subFilter)
        .sort({ subscriptionCode: 1 })
        .lean(),
      CustomerStatusHistoryModel.find({ shopId, customerId: customer._id })
        .sort({ effectiveDate: 1, changedAt: 1, createdAt: 1 })
        .lean(),
      CustomerDeliveryExceptionModel.find({
        shopId,
        customerId: customer._id,
        status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
        startDate: { $lte: monthRange.endDate },
        endDateInclusive: { $gte: monthRange.startDate },
      })
        .sort({ startDate: 1 })
        .lean(),
      ShopHolidayModel.find({
        shopId,
        status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
        startDate: { $lte: monthRange.endDate },
        endDateInclusive: { $gte: monthRange.startDate },
      })
        .sort({ startDate: 1 })
        .lean(),
    ]);

  const plannedExtrasInMonth = customerExceptions.filter(
    (ex) =>
      ex.exceptionType === CUSTOMER_DELIVERY_EXCEPTION_TYPES.EXTRA_REQUIREMENT &&
      (!query.productId || String(ex.productId ?? '') === query.productId)
  );

  if (subscriptions.length === 0 && plannedExtrasInMonth.length === 0) {
    return {
      month: monthStr,
      daysInMonth: monthRange.daysInMonth,
      label: 'Estimated Monthly Charges' as const,
      customer: {
        _id: customer._id,
        customerCode: customer.customerCode,
        fullName: customer.fullName,
        status: customer.status,
      },
      days: monthRange.dates.map((date) => ({
        date,
        weekday: getWeekdayForBusinessDate(date),
        lines: [] as CalendarPreviewLine[],
      })),
      totalsByProduct: [],
      breakdownByUnit: [],
      phase5Summary: {
        suppressedOccurrencesCount: 0,
        vacationSuppressedCount: 0,
        skipSuppressedCount: 0,
        holidaySuppressedCount: 0,
        quantityOverrideOccurrencesCount: 0,
        plannedExtraOccurrencesCount: 0,
      },
      scheduledOccurrencesCount: 0,
      missingRateOccurrencesCount: 0,
      hasMissingRates: false,
      eligibilityHistoryLimited: false,
      warnings: [] as string[],
      estimatedMonthlyChargesPaise: 0,
    };
  }

  const subIds = subscriptions.map((s) => s._id);
  const productIdSet = new Set<string>(
    subscriptions.map((s) => String(s.productId))
  );
  for (const extra of plannedExtrasInMonth) {
    if (extra.productId) {
      productIdSet.add(String(extra.productId));
    }
  }
  const productIds = Array.from(productIdSet).map(
    (id) => new mongoose.Types.ObjectId(id)
  );

  const [revisions, products, prices] = await Promise.all([
    subIds.length > 0
      ? CustomerSubscriptionRevisionModel.find({
          shopId,
          subscriptionId: { $in: subIds },
        })
          .sort({ revisionNumber: 1 })
          .lean()
      : Promise.resolve([]),
    productIds.length > 0
      ? ProductModel.find({ shopId, _id: { $in: productIds } }).lean()
      : Promise.resolve([]),
    productIds.length > 0
      ? ProductPriceModel.find({
          shopId,
          productId: { $in: productIds },
          status: PRODUCT_PRICE_STATUS.ACTIVE,
        })
          .sort({ effectiveFromDate: 1 })
          .lean()
      : Promise.resolve([]),
  ]);

  const productMap = new Map(products.map((p) => [String(p._id), p] as const));
  const revisionsBySub = new Map<string, typeof revisions>();
  for (const r of revisions) {
    const k = String(r.subscriptionId);
    const list = revisionsBySub.get(k) ?? [];
    list.push(r);
    revisionsBySub.set(k, list);
  }
  const pricesByProduct = new Map<string, typeof prices>();
  for (const pr of prices) {
    const k = String(pr.productId);
    const list = pricesByProduct.get(k) ?? [];
    list.push(pr);
    pricesByProduct.set(k, list);
  }

  const warningsSet = new Set<string>();
  let eligibilityHistoryLimited = false;
  let scheduledOccurrencesCount = 0;
  let missingRateOccurrencesCount = 0;
  let estimatedMonthlyChargesPaise = 0;

  let suppressedOccurrencesCount = 0;
  let vacationSuppressedCount = 0;
  let skipSuppressedCount = 0;
  let holidaySuppressedCount = 0;
  let quantityOverrideOccurrencesCount = 0;
  let plannedExtraOccurrencesCount = 0;

  const productTotalsMap = new Map<
    string,
    {
      productId: string;
      productCode: string;
      productName: string;
      baseUnit: ProductBaseUnit;
      displayUnit: ProductDisplayUnit;
      scheduledDeliveries: number;
      missingRateDeliveries: number;
      originalRecurringQuantityBase: number;
      vacationReductionBase: number;
      skipReductionBase: number;
      holidayReductionBase: number;
      overrideDeltaBase: number;
      plannedExtraQuantityBase: number;
      totalExpectedQuantityBase: number;
      estimatedAmountPaise: number;
    }
  >();

  const unitBreakdownMap = new Map<
    ProductBaseUnit,
    {
      baseUnit: ProductBaseUnit;
      originalRecurringQuantityBase: number;
      vacationReductionBase: number;
      skipReductionBase: number;
      holidayReductionBase: number;
      overrideDeltaBase: number;
      plannedExtraQuantityBase: number;
      finalExpectedQuantityBase: number;
    }
  >();

  const getOrCreateProductTotal = (
    product: NonNullable<ReturnType<typeof productMap.get>>
  ) => {
    const key = String(product._id);
    const existing = productTotalsMap.get(key);
    if (existing) return existing;
    const created = {
      productId: key,
      productCode: product.productCode,
      productName: product.name,
      baseUnit: product.baseUnit,
      displayUnit: product.displayUnit,
      scheduledDeliveries: 0,
      missingRateDeliveries: 0,
      originalRecurringQuantityBase: 0,
      vacationReductionBase: 0,
      skipReductionBase: 0,
      holidayReductionBase: 0,
      overrideDeltaBase: 0,
      plannedExtraQuantityBase: 0,
      totalExpectedQuantityBase: 0,
      estimatedAmountPaise: 0,
    };
    productTotalsMap.set(key, created);
    return created;
  };

  const getOrCreateUnitBreakdown = (baseUnit: ProductBaseUnit) => {
    const existing = unitBreakdownMap.get(baseUnit);
    if (existing) return existing;
    const created = {
      baseUnit,
      originalRecurringQuantityBase: 0,
      vacationReductionBase: 0,
      skipReductionBase: 0,
      holidayReductionBase: 0,
      overrideDeltaBase: 0,
      plannedExtraQuantityBase: 0,
      finalExpectedQuantityBase: 0,
    };
    unitBreakdownMap.set(baseUnit, created);
    return created;
  };

  const days = monthRange.dates.map((dateStr) => {
    const weekday = getWeekdayForBusinessDate(dateStr);
    const elig = resolveCustomerEligibilityOnDate(statusHistory, dateStr);
    if (elig.historyInsufficient) {
      eligibilityHistoryLimited = true;
      warningsSet.add(
        'Historical customer status records do not cover some earlier dates in this month; those dates are marked ineligible instead of assuming past status.'
      );
    }

    const effectiveCustomerStatus =
      dateStr >= todayIst && elig.status === 'UNKNOWN'
        ? customer.status
        : elig.status;

    const lines: CalendarPreviewLine[] = [];

    for (const sub of subscriptions) {
      const subRevs = revisionsBySub.get(String(sub._id)) ?? [];
      const rev = findRevisionCoveringDate(subRevs, dateStr);
      const product = productMap.get(String(sub.productId));

      if (!product) continue;

      if (!rev) {
        lines.push({
          date: dateStr,
          weekday,
          subscriptionId: String(sub._id),
          subscriptionCode: sub.subscriptionCode,
          sourceType: 'RECURRING_SUBSCRIPTION',
          productId: String(product._id),
          productCode: product.productCode,
          productName: product.name,
          baseUnit: product.baseUnit,
          displayUnit: product.displayUnit,
          deliveryShift: sub.deliveryShift,
          frequency: subRevs[0]?.frequency ?? 'DAILY',
          pricingMode: subRevs[0]?.pricingMode ?? 'STANDARD_RATE',
          eligibilityStatus: 'NOT_SCHEDULED',
          eligibilityDetail: 'Outside subscription effective date range',
          expectedQuantityBase: 0,
          pricePaise: null,
          pricingQuantityBase: null,
          estimatedAmountPaise: null,
        });
        continue;
      }

      if (query.shift && query.shift !== 'ALL' && rev.deliveryShift !== query.shift) {
        continue;
      }

      if (rev.lifecycleStatus === CUSTOMER_SUBSCRIPTION_STATUS.STOPPED) {
        lines.push({
          date: dateStr,
          weekday,
          subscriptionId: String(sub._id),
          subscriptionCode: sub.subscriptionCode,
          sourceType: 'RECURRING_SUBSCRIPTION',
          productId: String(product._id),
          productCode: product.productCode,
          productName: product.name,
          baseUnit: product.baseUnit,
          displayUnit: product.displayUnit,
          deliveryShift: rev.deliveryShift,
          frequency: rev.frequency,
          pricingMode: rev.pricingMode,
          eligibilityStatus: 'SUBSCRIPTION_STOPPED',
          eligibilityDetail: 'Subscription stopped',
          expectedQuantityBase: 0,
          pricePaise: null,
          pricingQuantityBase: null,
          estimatedAmountPaise: null,
        });
        continue;
      }

      if (rev.lifecycleStatus === CUSTOMER_SUBSCRIPTION_STATUS.PAUSED) {
        lines.push({
          date: dateStr,
          weekday,
          subscriptionId: String(sub._id),
          subscriptionCode: sub.subscriptionCode,
          sourceType: 'RECURRING_SUBSCRIPTION',
          productId: String(product._id),
          productCode: product.productCode,
          productName: product.name,
          baseUnit: product.baseUnit,
          displayUnit: product.displayUnit,
          deliveryShift: rev.deliveryShift,
          frequency: rev.frequency,
          pricingMode: rev.pricingMode,
          eligibilityStatus: 'SUBSCRIPTION_PAUSED',
          eligibilityDetail: 'Subscription paused',
          expectedQuantityBase: 0,
          pricePaise: null,
          pricingQuantityBase: null,
          estimatedAmountPaise: null,
        });
        continue;
      }

      const recurrenceMatches = doesRecurrenceMatchDate(rev, dateStr);
      if (!recurrenceMatches) {
        lines.push({
          date: dateStr,
          weekday,
          subscriptionId: String(sub._id),
          subscriptionCode: sub.subscriptionCode,
          sourceType: 'RECURRING_SUBSCRIPTION',
          productId: String(product._id),
          productCode: product.productCode,
          productName: product.name,
          baseUnit: product.baseUnit,
          displayUnit: product.displayUnit,
          deliveryShift: rev.deliveryShift,
          frequency: rev.frequency,
          pricingMode: rev.pricingMode,
          eligibilityStatus: 'NOT_SCHEDULED',
          eligibilityDetail: `Not scheduled under ${rev.frequency.replace(/_/g, ' ').toLowerCase()}`,
          expectedQuantityBase: 0,
          pricePaise: null,
          pricingQuantityBase: null,
          estimatedAmountPaise: null,
        });
        continue;
      }

      if (effectiveCustomerStatus !== CUSTOMER_STATUS.ACTIVE) {
        const detail =
          effectiveCustomerStatus === CUSTOMER_STATUS.PAUSED
            ? 'Customer paused on this date'
            : effectiveCustomerStatus === 'UNKNOWN'
            ? 'Customer eligibility history unavailable for this date'
            : 'Customer inactive on this date';
        lines.push({
          date: dateStr,
          weekday,
          subscriptionId: String(sub._id),
          subscriptionCode: sub.subscriptionCode,
          sourceType: 'RECURRING_SUBSCRIPTION',
          productId: String(product._id),
          productCode: product.productCode,
          productName: product.name,
          baseUnit: product.baseUnit,
          displayUnit: product.displayUnit,
          deliveryShift: rev.deliveryShift,
          frequency: rev.frequency,
          pricingMode: rev.pricingMode,
          eligibilityStatus: 'CUSTOMER_INACTIVE',
          eligibilityDetail: detail,
          expectedQuantityBase: 0,
          pricePaise: null,
          pricingQuantityBase: null,
          estimatedAmountPaise: null,
        });
        continue;
      }

      const productDeactivatedDate = product.deactivatedAt
        ? getIstBusinessDateString(new Date(product.deactivatedAt))
        : null;
      const productUnavailable =
        product.status === PRODUCT_STATUS.INACTIVE &&
        (!productDeactivatedDate || dateStr >= productDeactivatedDate);

      if (productUnavailable) {
        lines.push({
          date: dateStr,
          weekday,
          subscriptionId: String(sub._id),
          subscriptionCode: sub.subscriptionCode,
          sourceType: 'RECURRING_SUBSCRIPTION',
          productId: String(product._id),
          productCode: product.productCode,
          productName: product.name,
          baseUnit: product.baseUnit,
          displayUnit: product.displayUnit,
          deliveryShift: rev.deliveryShift,
          frequency: rev.frequency,
          pricingMode: rev.pricingMode,
          eligibilityStatus: 'PRODUCT_UNAVAILABLE',
          eligibilityDetail: 'Product inactive on this date',
          expectedQuantityBase: 0,
          pricePaise: null,
          pricingQuantityBase: null,
          estimatedAmountPaise: null,
        });
        continue;
      }

      const prodTotalEntry = getOrCreateProductTotal(product);
      const unitEntry = getOrCreateUnitBreakdown(product.baseUnit);

      prodTotalEntry.originalRecurringQuantityBase += rev.quantityBase;
      unitEntry.originalRecurringQuantityBase += rev.quantityBase;

      // Check Phase 5 suppressions (Shop Holiday / Customer Vacation / Customer Skip)
      const suppression = resolveSuppressionsForOccurrence({
        dateStr,
        shift: rev.deliveryShift,
        customerId: customer._id,
        subscriptionId: sub._id,
        productId: product._id,
        holidays,
        customerExceptions,
      });

      if (suppression.suppressed) {
        suppressedOccurrencesCount += 1;
        let lineStatus: CalendarLineStatus = 'DELIVERY_SKIPPED';
        if (suppression.primaryReasonType === 'SHOP_HOLIDAY') {
          holidaySuppressedCount += 1;
          prodTotalEntry.holidayReductionBase += rev.quantityBase;
          unitEntry.holidayReductionBase += rev.quantityBase;
          lineStatus = 'SHOP_HOLIDAY';
        } else if (suppression.primaryReasonType === 'VACATION') {
          vacationSuppressedCount += 1;
          prodTotalEntry.vacationReductionBase += rev.quantityBase;
          unitEntry.vacationReductionBase += rev.quantityBase;
          lineStatus = 'VACATION_SKIPPED';
        } else {
          skipSuppressedCount += 1;
          prodTotalEntry.skipReductionBase += rev.quantityBase;
          unitEntry.skipReductionBase += rev.quantityBase;
          lineStatus = 'DELIVERY_SKIPPED';
        }

        const reasonSummary = suppression.reasons
          .map((r) => r.label)
          .join(' · ');

        lines.push({
          date: dateStr,
          weekday,
          subscriptionId: String(sub._id),
          subscriptionCode: sub.subscriptionCode,
          sourceType: 'RECURRING_SUBSCRIPTION',
          productId: String(product._id),
          productCode: product.productCode,
          productName: product.name,
          baseUnit: product.baseUnit,
          displayUnit: product.displayUnit,
          deliveryShift: rev.deliveryShift,
          frequency: rev.frequency,
          pricingMode: rev.pricingMode,
          eligibilityStatus: lineStatus,
          eligibilityDetail: `${reasonSummary}${
            suppression.primaryReasonText
              ? ` — ${suppression.primaryReasonText}`
              : ''
          }`,
          regularQuantityBase: rev.quantityBase,
          expectedQuantityBase: 0,
          exceptionId: suppression.primaryReasonId,
          suppressionReasons: suppression.reasons,
          pricePaise: null,
          pricingQuantityBase: null,
          estimatedAmountPaise: 0,
        });
        continue;
      }

      // Check Phase 5 temporary quantity override
      const qtyOverride = resolveQuantityOverrideForOccurrence({
        dateStr,
        shift: rev.deliveryShift,
        customerId: customer._id,
        subscriptionId: sub._id,
        customerExceptions,
      });
      const expectedQtyBase = qtyOverride
        ? qtyOverride.overrideQuantityBase
        : rev.quantityBase;
      const overrideDelta = expectedQtyBase - rev.quantityBase;

      if (qtyOverride) {
        quantityOverrideOccurrencesCount += 1;
        prodTotalEntry.overrideDeltaBase += overrideDelta;
        unitEntry.overrideDeltaBase += overrideDelta;
      }

      // Resolve rate (CUSTOMER_FIXED_RATE vs STANDARD_RATE)
      let pricePaise: number | null = null;
      let pricingQuantityBase: number | null = null;

      if (rev.pricingMode === SUBSCRIPTION_PRICING_MODES.CUSTOMER_FIXED_RATE) {
        if (rev.fixedPricePaise && rev.fixedPricingQuantityBase) {
          pricePaise = rev.fixedPricePaise;
          pricingQuantityBase = rev.fixedPricingQuantityBase;
        }
      } else {
        const prodPrices = pricesByProduct.get(String(product._id)) ?? [];
        const resolved = resolveEffectiveProductPrice(prodPrices, dateStr);
        if (resolved) {
          pricePaise = resolved.pricePaise;
          pricingQuantityBase = resolved.pricingQuantityBase;
        }
      }

      if (pricePaise === null || pricingQuantityBase === null) {
        missingRateOccurrencesCount += 1;
        warningsSet.add(
          `Missing rate card for ${product.name} on one or more scheduled dates (starting ${dateStr}). Missing rates are not treated as ₹0.`
        );
        prodTotalEntry.scheduledDeliveries += 1;
        prodTotalEntry.missingRateDeliveries += 1;
        prodTotalEntry.totalExpectedQuantityBase += expectedQtyBase;
        unitEntry.finalExpectedQuantityBase += expectedQtyBase;
        scheduledOccurrencesCount += 1;

        lines.push({
          date: dateStr,
          weekday,
          subscriptionId: String(sub._id),
          subscriptionCode: sub.subscriptionCode,
          sourceType: 'RECURRING_SUBSCRIPTION',
          productId: String(product._id),
          productCode: product.productCode,
          productName: product.name,
          baseUnit: product.baseUnit,
          displayUnit: product.displayUnit,
          deliveryShift: rev.deliveryShift,
          frequency: rev.frequency,
          pricingMode: rev.pricingMode,
          eligibilityStatus: 'RATE_UNAVAILABLE',
          eligibilityDetail: 'Applicable product rate unavailable for this date',
          regularQuantityBase: rev.quantityBase,
          expectedQuantityBase: expectedQtyBase,
          isQuantityOverride: Boolean(qtyOverride),
          quantityOverrideDeltaBase: overrideDelta,
          overrideReason: qtyOverride?.reason ?? null,
          exceptionId: qtyOverride?.exceptionId ?? null,
          pricePaise: null,
          pricingQuantityBase: null,
          estimatedAmountPaise: null,
        });
        continue;
      }

      const lineAmount = calculateLineAmountPaise(
        expectedQtyBase,
        pricePaise,
        pricingQuantityBase
      );
      scheduledOccurrencesCount += 1;
      estimatedMonthlyChargesPaise += lineAmount;
      prodTotalEntry.scheduledDeliveries += 1;
      prodTotalEntry.totalExpectedQuantityBase += expectedQtyBase;
      prodTotalEntry.estimatedAmountPaise += lineAmount;
      unitEntry.finalExpectedQuantityBase += expectedQtyBase;

      lines.push({
        date: dateStr,
        weekday,
        subscriptionId: String(sub._id),
        subscriptionCode: sub.subscriptionCode,
        sourceType: 'RECURRING_SUBSCRIPTION',
        productId: String(product._id),
        productCode: product.productCode,
        productName: product.name,
        baseUnit: product.baseUnit,
        displayUnit: product.displayUnit,
        deliveryShift: rev.deliveryShift,
        frequency: rev.frequency,
        pricingMode: rev.pricingMode,
        eligibilityStatus: 'SCHEDULED',
        eligibilityDetail: qtyOverride
          ? `Temporary quantity change (${qtyOverride.reason})`
          : 'Scheduled recurring delivery',
        regularQuantityBase: rev.quantityBase,
        expectedQuantityBase: expectedQtyBase,
        isQuantityOverride: Boolean(qtyOverride),
        quantityOverrideDeltaBase: overrideDelta,
        overrideReason: qtyOverride?.reason ?? null,
        exceptionId: qtyOverride?.exceptionId ?? null,
        pricePaise,
        pricingQuantityBase,
        estimatedAmountPaise: lineAmount,
      });
    }

    // Evaluate Planned Extra Requirements for dateStr
    const plannedExtras = resolvePlannedExtrasForCustomerDate({
      dateStr,
      shift: query.shift ?? 'ALL',
      customerId: customer._id,
      holidays,
      customerExceptions,
    });

    for (const extra of plannedExtras) {
      if (
        query.productId &&
        String(extra.exception.productId ?? '') !== query.productId
      ) {
        continue;
      }
      const product = productMap.get(String(extra.exception.productId ?? ''));
      if (!product) continue;

      if (effectiveCustomerStatus !== CUSTOMER_STATUS.ACTIVE) {
        continue;
      }

      const productDeactivatedDate = product.deactivatedAt
        ? getIstBusinessDateString(new Date(product.deactivatedAt))
        : null;
      if (
        product.status === PRODUCT_STATUS.INACTIVE &&
        (!productDeactivatedDate || dateStr >= productDeactivatedDate)
      ) {
        continue;
      }

      const prodTotalEntry = getOrCreateProductTotal(product);
      const unitEntry = getOrCreateUnitBreakdown(product.baseUnit);

      if (extra.suppression.suppressed) {
        const lineStatus: CalendarLineStatus =
          extra.suppression.primaryReasonType === 'SHOP_HOLIDAY'
            ? 'SHOP_HOLIDAY'
            : extra.suppression.primaryReasonType === 'VACATION'
            ? 'VACATION_SKIPPED'
            : 'DELIVERY_SKIPPED';
        const reasonSummary = extra.suppression.reasons
          .map((r) => r.label)
          .join(' · ');

        lines.push({
          date: dateStr,
          weekday,
          subscriptionId: `EXTRA:${String(extra.exception._id)}`,
          subscriptionCode: 'PLANNED_EXTRA',
          sourceType: 'EXTRA_REQUIREMENT',
          productId: String(product._id),
          productCode: product.productCode,
          productName: product.name,
          baseUnit: product.baseUnit,
          displayUnit: product.displayUnit,
          deliveryShift: extra.deliveryShift,
          frequency: 'PLANNED_EXTRA',
          pricingMode: SUBSCRIPTION_PRICING_MODES.STANDARD_RATE,
          eligibilityStatus: lineStatus,
          eligibilityDetail: `Planned extra suppressed (${reasonSummary})`,
          regularQuantityBase: 0,
          expectedQuantityBase: 0,
          isPlannedExtra: true,
          exceptionId: String(extra.exception._id),
          suppressionReasons: extra.suppression.reasons,
          pricePaise: null,
          pricingQuantityBase: null,
          estimatedAmountPaise: 0,
        });
        continue;
      }

      const extraQtyBase = extra.exception.extraQuantityBase!;
      plannedExtraOccurrencesCount += 1;
      prodTotalEntry.plannedExtraQuantityBase += extraQtyBase;
      unitEntry.plannedExtraQuantityBase += extraQtyBase;

      const prodPrices = pricesByProduct.get(String(product._id)) ?? [];
      const resolved = resolveEffectiveProductPrice(prodPrices, dateStr);
      if (!resolved) {
        missingRateOccurrencesCount += 1;
        warningsSet.add(
          `Missing rate card for planned extra ${product.name} on ${dateStr}. Missing rates are not treated as ₹0.`
        );
        prodTotalEntry.scheduledDeliveries += 1;
        prodTotalEntry.missingRateDeliveries += 1;
        prodTotalEntry.totalExpectedQuantityBase += extraQtyBase;
        unitEntry.finalExpectedQuantityBase += extraQtyBase;
        scheduledOccurrencesCount += 1;

        lines.push({
          date: dateStr,
          weekday,
          subscriptionId: `EXTRA:${String(extra.exception._id)}`,
          subscriptionCode: 'PLANNED_EXTRA',
          sourceType: 'EXTRA_REQUIREMENT',
          productId: String(product._id),
          productCode: product.productCode,
          productName: product.name,
          baseUnit: product.baseUnit,
          displayUnit: product.displayUnit,
          deliveryShift: extra.deliveryShift,
          frequency: 'PLANNED_EXTRA',
          pricingMode: SUBSCRIPTION_PRICING_MODES.STANDARD_RATE,
          eligibilityStatus: 'RATE_UNAVAILABLE',
          eligibilityDetail: `Planned extra (${extra.exception.reason}) — rate unavailable`,
          regularQuantityBase: 0,
          expectedQuantityBase: extraQtyBase,
          isPlannedExtra: true,
          exceptionId: String(extra.exception._id),
          pricePaise: null,
          pricingQuantityBase: null,
          estimatedAmountPaise: null,
        });
        continue;
      }

      const lineAmount = calculateLineAmountPaise(
        extraQtyBase,
        resolved.pricePaise,
        resolved.pricingQuantityBase
      );
      scheduledOccurrencesCount += 1;
      estimatedMonthlyChargesPaise += lineAmount;
      prodTotalEntry.scheduledDeliveries += 1;
      prodTotalEntry.totalExpectedQuantityBase += extraQtyBase;
      prodTotalEntry.estimatedAmountPaise += lineAmount;
      unitEntry.finalExpectedQuantityBase += extraQtyBase;

      lines.push({
        date: dateStr,
        weekday,
        subscriptionId: `EXTRA:${String(extra.exception._id)}`,
        subscriptionCode: 'PLANNED_EXTRA',
        sourceType: 'EXTRA_REQUIREMENT',
        productId: String(product._id),
        productCode: product.productCode,
        productName: product.name,
        baseUnit: product.baseUnit,
        displayUnit: product.displayUnit,
        deliveryShift: extra.deliveryShift,
        frequency: 'PLANNED_EXTRA',
        pricingMode: SUBSCRIPTION_PRICING_MODES.STANDARD_RATE,
        eligibilityStatus: 'PLANNED_EXTRA',
        eligibilityDetail: `Planned extra requirement (${extra.exception.reason})`,
        regularQuantityBase: 0,
        expectedQuantityBase: extraQtyBase,
        isPlannedExtra: true,
        exceptionId: String(extra.exception._id),
        pricePaise: resolved.pricePaise,
        pricingQuantityBase: resolved.pricingQuantityBase,
        estimatedAmountPaise: lineAmount,
      });
    }

    return {
      date: dateStr,
      weekday,
      lines,
    };
  });

  return {
    month: monthStr,
    daysInMonth: monthRange.daysInMonth,
    label: 'Estimated Monthly Charges' as const,
    customer: {
      _id: customer._id,
      customerCode: customer.customerCode,
      fullName: customer.fullName,
      status: customer.status,
    },
    days,
    totalsByProduct: Array.from(productTotalsMap.values()),
    breakdownByUnit: Array.from(unitBreakdownMap.values()),
    phase5Summary: {
      suppressedOccurrencesCount,
      vacationSuppressedCount,
      skipSuppressedCount,
      holidaySuppressedCount,
      quantityOverrideOccurrencesCount,
      plannedExtraOccurrencesCount,
    },
    scheduledOccurrencesCount,
    missingRateOccurrencesCount,
    hasMissingRates: missingRateOccurrencesCount > 0,
    eligibilityHistoryLimited,
    warnings: Array.from(warningsSet),
    estimatedMonthlyChargesPaise,
  };
}

export async function getCustomerMonthlyEstimate(
  shopId: Types.ObjectId | string,
  customerId: string,
  query: {
    month?: string;
    productId?: string;
    shift?: 'ALL' | SubscriptionDeliveryShift;
  }
) {
  const calendar = await getCustomerMonthlyCalendar(shopId, customerId, query);
  return {
    month: calendar.month,
    daysInMonth: calendar.daysInMonth,
    label: calendar.label,
    customer: calendar.customer,
    totalsByProduct: calendar.totalsByProduct,
    breakdownByUnit: calendar.breakdownByUnit,
    phase5Summary: calendar.phase5Summary,
    scheduledOccurrencesCount: calendar.scheduledOccurrencesCount,
    missingRateOccurrencesCount: calendar.missingRateOccurrencesCount,
    hasMissingRates: calendar.hasMissingRates,
    eligibilityHistoryLimited: calendar.eligibilityHistoryLimited,
    warnings: calendar.warnings,
    estimatedMonthlyChargesPaise: calendar.estimatedMonthlyChargesPaise,
  };
}

export async function getDailyRequirementsForecast(
  shopId: Types.ObjectId | string,
  dateStrInput?: string,
  options?: {
    employeeProfileId?: Types.ObjectId | string;
    includePricing?: boolean;
  }
) {
  const todayIst = getIstBusinessDateString();
  const dateStr = dateStrInput?.trim() || todayIst;
  if (!isValidBusinessDateString(dateStr)) {
    throw new AppError(
      400,
      'INVALID_BUSINESS_DATE',
      'Date parameter must be a valid YYYY-MM-DD business date.'
    );
  }

  const includePricing = Boolean(options?.includePricing);

  // Load all customers for the shop because temporary replacement assignments on dateStr
  // can route a customer to a different employee than customer.assignedEmployeeId.
  const customers = await CustomerModel.find({ shopId })
    .sort({ deliverySequence: 1, customerCode: 1 })
    .lean();

  if (customers.length === 0) {
    return {
      date: dateStr,
      weekday: getWeekdayForBusinessDate(dateStr),
      label: 'Expected Requirement' as const,
      scheduledCustomersCount: 0,
      expectedDeliveryLinesCount: 0,
      unassignedDeliveriesCount: 0,
      totalsByUnit: [],
      morningTotalsByUnit: [],
      eveningTotalsByUnit: [],
      productTotals: [],
      employeeTotals: [],
      routeTotals: [],
      unassignedSummary: {
        customersCount: 0,
        deliveryLinesCount: 0,
        productTotals: [],
        customers: [],
      },
      customerLines: [],
      breakdownByUnit: [],
      breakdownByProduct: [],
      phase5Summary: {
        suppressedOccurrencesCount: 0,
        vacationSuppressedCount: 0,
        skipSuppressedCount: 0,
        holidaySuppressedCount: 0,
        quantityOverrideLinesCount: 0,
        plannedExtraLinesCount: 0,
        employeesOnLeaveCount: 0,
        temporaryCoverageLinesCount: 0,
        coverageIssuesCount: 0,
      },
      warnings: [],
    };
  }

  const customerIds = customers.map((c) => c._id);

  const [
    statusHistories,
    subscriptions,
    employees,
    routes,
    products,
    holidays,
    customerExceptions,
    leaves,
    temporaryAssignments,
  ] = await Promise.all([
    CustomerStatusHistoryModel.find({
      shopId,
      customerId: { $in: customerIds },
    })
      .sort({ effectiveDate: 1, changedAt: 1, createdAt: 1 })
      .lean(),
    CustomerSubscriptionModel.find({
      shopId,
      customerId: { $in: customerIds },
      status: CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE,
    }).lean(),
    EmployeeProfileModel.find({ shopId })
      .select('_id employeeCode fullName status')
      .lean(),
    DeliveryRouteModel.find({ shopId })
      .select('_id routeCode routeName locality status')
      .lean(),
    ProductModel.find({ shopId }).lean(),
    ShopHolidayModel.find({
      shopId,
      status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
      startDate: { $lte: dateStr },
      endDateInclusive: { $gte: dateStr },
    }).lean(),
    CustomerDeliveryExceptionModel.find({
      shopId,
      customerId: { $in: customerIds },
      status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
      startDate: { $lte: dateStr },
      endDateInclusive: { $gte: dateStr },
    }).lean(),
    EmployeeLeaveModel.find({
      shopId,
      status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
      startDate: { $lte: dateStr },
      endDateInclusive: { $gte: dateStr },
    }).lean(),
    TemporaryDeliveryAssignmentModel.find({
      shopId,
      status: TEMPORARY_ASSIGNMENT_STATUS.ACTIVE,
      startDate: { $lte: dateStr },
      endDateInclusive: { $gte: dateStr },
    }).lean(),
  ]);

  const subIds = subscriptions.map((s) => s._id);
  const [revisions, prices] = await Promise.all([
    subIds.length > 0
      ? CustomerSubscriptionRevisionModel.find({
          shopId,
          subscriptionId: { $in: subIds },
        })
          .sort({ revisionNumber: 1 })
          .lean()
      : Promise.resolve([]),
    includePricing
      ? ProductPriceModel.find({
          shopId,
          status: PRODUCT_PRICE_STATUS.ACTIVE,
        })
          .sort({ effectiveFromDate: 1 })
          .lean()
      : Promise.resolve([]),
  ]);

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

  const revisionsBySub = new Map<string, typeof revisions>();
  for (const r of revisions) {
    const k = String(r.subscriptionId);
    const list = revisionsBySub.get(k) ?? [];
    list.push(r);
    revisionsBySub.set(k, list);
  }

  const pricesByProduct = new Map<string, typeof prices>();
  for (const pr of prices) {
    const k = String(pr.productId);
    const list = pricesByProduct.get(k) ?? [];
    list.push(pr);
    pricesByProduct.set(k, list);
  }

  const employeeMap = new Map(employees.map((e) => [String(e._id), e]));
  const activeEmployeeIdSet = new Set(
    employees
      .filter((e) => e.status === EMPLOYEE_PROFILE_STATUS.ACTIVE)
      .map((e) => String(e._id))
  );
  const routeMap = new Map(routes.map((r) => [String(r._id), r]));
  const productMap = new Map(products.map((p) => [String(p._id), p]));

  interface UnitTotal {
    baseUnit: ProductBaseUnit;
    totalQuantityBase: number;
    linesCount: number;
  }

  interface UnitAdjustmentBreakdown {
    baseUnit: ProductBaseUnit;
    originalRecurringQuantityBase: number;
    vacationReductionBase: number;
    skipReductionBase: number;
    holidayReductionBase: number;
    overrideDeltaBase: number;
    plannedExtraQuantityBase: number;
    finalExpectedQuantityBase: number;
  }

  interface ProductAdjustmentBreakdown extends UnitAdjustmentBreakdown {
    productId: string;
    productCode: string;
    productName: string;
    displayUnit: ProductDisplayUnit;
  }

  interface ProductForecastRow {
    productId: string;
    productCode: string;
    productName: string;
    baseUnit: ProductBaseUnit;
    displayUnit: ProductDisplayUnit;
    morningQuantityBase: number;
    morningLinesCount: number;
    eveningQuantityBase: number;
    eveningLinesCount: number;
    totalQuantityBase: number;
    totalLinesCount: number;
  }

  const totalsByUnitMap = new Map<ProductBaseUnit, UnitTotal>();
  const morningUnitMap = new Map<ProductBaseUnit, UnitTotal>();
  const eveningUnitMap = new Map<ProductBaseUnit, UnitTotal>();
  const productTotalsMap = new Map<string, ProductForecastRow>();
  const unitBreakdownMap = new Map<ProductBaseUnit, UnitAdjustmentBreakdown>();
  const productBreakdownMap = new Map<string, ProductAdjustmentBreakdown>();

  const employeeAggMap = new Map<
    string,
    {
      employeeId: string;
      employeeCode: string;
      employeeName: string;
      customerIds: Set<string>;
      linesCount: number;
      products: Map<string, ProductForecastRow>;
    }
  >();

  const routeAggMap = new Map<
    string,
    {
      routeId: string;
      routeCode: string;
      routeName: string;
      locality: string;
      customerIds: Set<string>;
      linesCount: number;
      products: Map<string, ProductForecastRow>;
    }
  >();

  const unassignedCustomerIds = new Set<string>();
  const unassignedProductsMap = new Map<string, ProductForecastRow>();
  let unassignedLinesCount = 0;
  const unassignedCustomerRows = new Map<
    string,
    {
      customerId: string;
      customerCode: string;
      fullName: string;
      addressLine1: string;
      coverageIssue?: string | null;
      lines: Array<{
        productName: string;
        baseUnit: ProductBaseUnit;
        displayUnit: ProductDisplayUnit;
        quantityBase: number;
        deliveryShift: SubscriptionDeliveryShift;
      }>;
    }
  >();

  const scheduledCustomerIds = new Set<string>();
  const customerLines: Array<Record<string, unknown>> = [];
  const warningsSet = new Set<string>();

  let suppressedOccurrencesCount = 0;
  let vacationSuppressedCount = 0;
  let skipSuppressedCount = 0;
  let holidaySuppressedCount = 0;
  let quantityOverrideLinesCount = 0;
  let plannedExtraLinesCount = 0;
  let temporaryCoverageLinesCount = 0;
  let coverageIssuesCount = 0;

  const employeesOnLeaveSet = new Set<string>(
    leaves.map((l) => String(l.employeeId))
  );

  const getOrCreateUnitBreakdown = (
    baseUnit: ProductBaseUnit
  ): UnitAdjustmentBreakdown => {
    const existing = unitBreakdownMap.get(baseUnit);
    if (existing) return existing;
    const created: UnitAdjustmentBreakdown = {
      baseUnit,
      originalRecurringQuantityBase: 0,
      vacationReductionBase: 0,
      skipReductionBase: 0,
      holidayReductionBase: 0,
      overrideDeltaBase: 0,
      plannedExtraQuantityBase: 0,
      finalExpectedQuantityBase: 0,
    };
    unitBreakdownMap.set(baseUnit, created);
    return created;
  };

  const getOrCreateProductBreakdown = (
    product: NonNullable<ReturnType<typeof productMap.get>>
  ): ProductAdjustmentBreakdown => {
    const key = String(product._id);
    const existing = productBreakdownMap.get(key);
    if (existing) return existing;
    const created: ProductAdjustmentBreakdown = {
      productId: key,
      productCode: product.productCode,
      productName: product.name,
      baseUnit: product.baseUnit,
      displayUnit: product.displayUnit,
      originalRecurringQuantityBase: 0,
      vacationReductionBase: 0,
      skipReductionBase: 0,
      holidayReductionBase: 0,
      overrideDeltaBase: 0,
      plannedExtraQuantityBase: 0,
      finalExpectedQuantityBase: 0,
    };
    productBreakdownMap.set(key, created);
    return created;
  };

  const accumulateUnit = (
    map: Map<ProductBaseUnit, UnitTotal>,
    baseUnit: ProductBaseUnit,
    qty: number
  ) => {
    const entry = map.get(baseUnit) ?? {
      baseUnit,
      totalQuantityBase: 0,
      linesCount: 0,
    };
    entry.totalQuantityBase += qty;
    entry.linesCount += 1;
    map.set(baseUnit, entry);
  };

  const accumulateProduct = (
    map: Map<string, ProductForecastRow>,
    product: NonNullable<ReturnType<typeof productMap.get>>,
    shift: SubscriptionDeliveryShift,
    qty: number
  ) => {
    const key = String(product._id);
    const entry = map.get(key) ?? {
      productId: key,
      productCode: product.productCode,
      productName: product.name,
      baseUnit: product.baseUnit,
      displayUnit: product.displayUnit,
      morningQuantityBase: 0,
      morningLinesCount: 0,
      eveningQuantityBase: 0,
      eveningLinesCount: 0,
      totalQuantityBase: 0,
      totalLinesCount: 0,
    };
    if (shift === SUBSCRIPTION_DELIVERY_SHIFTS.MORNING) {
      entry.morningQuantityBase += qty;
      entry.morningLinesCount += 1;
    } else {
      entry.eveningQuantityBase += qty;
      entry.eveningLinesCount += 1;
    }
    entry.totalQuantityBase += qty;
    entry.totalLinesCount += 1;
    map.set(key, entry);
  };

  const recordActiveLine = (params: {
    customer: (typeof customers)[number];
    product: NonNullable<ReturnType<typeof productMap.get>>;
    shift: SubscriptionDeliveryShift;
    finalQtyBase: number;
    regularQtyBase: number;
    subscriptionId: string;
    subscriptionCode: string;
    frequency: SubscriptionFrequency | 'PLANNED_EXTRA';
    sourceType: 'RECURRING_SUBSCRIPTION' | 'EXTRA_REQUIREMENT';
    isQuantityOverride: boolean;
    overrideReason: string | null;
    isPlannedExtra: boolean;
    exceptionId: string | null;
    coverage: ReturnType<typeof resolveEmployeeAssignmentForDate>;
    pricing: {
      pricingMode: SubscriptionPricingMode;
      ratePaise: number | null;
      rateQtyBase: number | null;
    } | null;
  }) => {
    const { customer, product, shift, finalQtyBase, coverage } = params;

    scheduledCustomerIds.add(String(customer._id));
    if (coverage.isTemporaryCoverage) {
      temporaryCoverageLinesCount += 1;
    }
    if (coverage.coverageIssue) {
      coverageIssuesCount += 1;
    }

    accumulateUnit(totalsByUnitMap, product.baseUnit, finalQtyBase);
    if (shift === SUBSCRIPTION_DELIVERY_SHIFTS.MORNING) {
      accumulateUnit(morningUnitMap, product.baseUnit, finalQtyBase);
    } else {
      accumulateUnit(eveningUnitMap, product.baseUnit, finalQtyBase);
    }
    accumulateProduct(productTotalsMap, product, shift, finalQtyBase);

    const emp = coverage.effectiveEmployeeId
      ? employeeMap.get(coverage.effectiveEmployeeId) ?? null
      : null;
    const origEmp = coverage.originalEmployeeId
      ? employeeMap.get(coverage.originalEmployeeId) ?? null
      : null;
    const route = customer.routeId
      ? routeMap.get(String(customer.routeId)) ?? null
      : null;

    if (emp) {
      const empKey = String(emp._id);
      const empAgg = employeeAggMap.get(empKey) ?? {
        employeeId: empKey,
        employeeCode: emp.employeeCode,
        employeeName: emp.fullName,
        customerIds: new Set<string>(),
        linesCount: 0,
        products: new Map<string, ProductForecastRow>(),
      };
      empAgg.customerIds.add(String(customer._id));
      empAgg.linesCount += 1;
      accumulateProduct(empAgg.products, product, shift, finalQtyBase);
      employeeAggMap.set(empKey, empAgg);
    } else {
      unassignedCustomerIds.add(String(customer._id));
      unassignedLinesCount += 1;
      accumulateProduct(unassignedProductsMap, product, shift, finalQtyBase);
      const uRow = unassignedCustomerRows.get(String(customer._id)) ?? {
        customerId: String(customer._id),
        customerCode: customer.customerCode,
        fullName: customer.fullName,
        addressLine1: customer.addressLine1,
        coverageIssue: coverage.coverageIssue,
        lines: [],
      };
      uRow.lines.push({
        productName: product.name,
        baseUnit: product.baseUnit,
        displayUnit: product.displayUnit,
        quantityBase: finalQtyBase,
        deliveryShift: shift,
      });
      unassignedCustomerRows.set(String(customer._id), uRow);
    }

    if (route) {
      const routeKey = String(route._id);
      const routeAgg = routeAggMap.get(routeKey) ?? {
        routeId: routeKey,
        routeCode: route.routeCode,
        routeName: route.routeName,
        locality: route.locality,
        customerIds: new Set<string>(),
        linesCount: 0,
        products: new Map<string, ProductForecastRow>(),
      };
      routeAgg.customerIds.add(String(customer._id));
      routeAgg.linesCount += 1;
      accumulateProduct(routeAgg.products, product, shift, finalQtyBase);
      routeAggMap.set(routeKey, routeAgg);
    }

    const baseLine: Record<string, unknown> = {
      subscriptionId: params.subscriptionId,
      subscriptionCode: params.subscriptionCode,
      sourceType: params.sourceType,
      customerId: String(customer._id),
      customerCode: customer.customerCode,
      customerName: customer.fullName,
      addressLine1: customer.addressLine1,
      locality: customer.locality ?? null,
      deliverySequence: customer.deliverySequence ?? null,
      assignedEmployeeId: emp ? String(emp._id) : null,
      assignedEmployeeName: emp ? emp.fullName : null,
      originalEmployeeId: origEmp ? String(origEmp._id) : null,
      originalEmployeeName: origEmp ? origEmp.fullName : null,
      isTemporaryCoverage: coverage.isTemporaryCoverage,
      coverageIssue: coverage.coverageIssue,
      routeId: route ? String(route._id) : null,
      routeName: route ? route.routeName : null,
      productId: String(product._id),
      productCode: product.productCode,
      productName: product.name,
      baseUnit: product.baseUnit,
      displayUnit: product.displayUnit,
      deliveryShift: shift,
      frequency: params.frequency,
      regularQuantityBase: params.regularQtyBase,
      quantityBase: finalQtyBase,
      isQuantityOverride: params.isQuantityOverride,
      overrideReason: params.overrideReason,
      isPlannedExtra: params.isPlannedExtra,
      exceptionId: params.exceptionId,
    };

    if (includePricing && params.pricing) {
      baseLine.pricingMode = params.pricing.pricingMode;
      baseLine.pricePaise = params.pricing.ratePaise;
      baseLine.pricingQuantityBase = params.pricing.rateQtyBase;
      baseLine.estimatedAmountPaise =
        params.pricing.ratePaise !== null && params.pricing.rateQtyBase !== null
          ? calculateLineAmountPaise(
              finalQtyBase,
              params.pricing.ratePaise,
              params.pricing.rateQtyBase
            )
          : null;
    }

    customerLines.push(baseLine);
  };

  for (const customer of customers) {
    const custHist = historyByCustomer.get(String(customer._id)) ?? [];
    const elig = resolveCustomerEligibilityOnDate(custHist, dateStr);
    const effectiveCustStatus =
      dateStr >= todayIst && elig.status === 'UNKNOWN'
        ? customer.status
        : elig.status;

    if (elig.historyInsufficient && dateStr < todayIst) {
      warningsSet.add(
        'One or more customers lack historical status records before their earliest recorded date and were excluded from past date forecasts.'
      );
    }

    if (effectiveCustStatus !== CUSTOMER_STATUS.ACTIVE) {
      continue;
    }

    const custSubs = subsByCustomer.get(String(customer._id)) ?? [];
    for (const sub of custSubs) {
      const product = productMap.get(String(sub.productId));
      if (!product) continue;

      const productDeactivatedDate = product.deactivatedAt
        ? getIstBusinessDateString(new Date(product.deactivatedAt))
        : null;
      if (
        product.status === PRODUCT_STATUS.INACTIVE &&
        (!productDeactivatedDate || dateStr >= productDeactivatedDate)
      ) {
        continue;
      }

      const subRevs = revisionsBySub.get(String(sub._id)) ?? [];
      const rev = findRevisionCoveringDate(subRevs, dateStr);
      if (!rev || rev.lifecycleStatus !== CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE) {
        continue;
      }

      if (!doesRecurrenceMatchDate(rev, dateStr)) {
        continue;
      }

      // Resolve effective employee coverage BEFORE employee filter
      const coverage = resolveEmployeeAssignmentForDate({
        customer,
        dateStr,
        shift: rev.deliveryShift,
        leaves,
        temporaryAssignments,
        activeEmployeeIdSet,
      });

      if (
        options?.employeeProfileId &&
        String(coverage.effectiveEmployeeId ?? '') !==
          String(options.employeeProfileId)
      ) {
        continue;
      }

      const unitBrk = getOrCreateUnitBreakdown(product.baseUnit);
      const prodBrk = getOrCreateProductBreakdown(product);
      unitBrk.originalRecurringQuantityBase += rev.quantityBase;
      prodBrk.originalRecurringQuantityBase += rev.quantityBase;

      const suppression = resolveSuppressionsForOccurrence({
        dateStr,
        shift: rev.deliveryShift,
        customerId: customer._id,
        subscriptionId: sub._id,
        productId: product._id,
        holidays,
        customerExceptions,
      });

      if (suppression.suppressed) {
        suppressedOccurrencesCount += 1;
        if (suppression.primaryReasonType === 'SHOP_HOLIDAY') {
          holidaySuppressedCount += 1;
          unitBrk.holidayReductionBase += rev.quantityBase;
          prodBrk.holidayReductionBase += rev.quantityBase;
        } else if (suppression.primaryReasonType === 'VACATION') {
          vacationSuppressedCount += 1;
          unitBrk.vacationReductionBase += rev.quantityBase;
          prodBrk.vacationReductionBase += rev.quantityBase;
        } else {
          skipSuppressedCount += 1;
          unitBrk.skipReductionBase += rev.quantityBase;
          prodBrk.skipReductionBase += rev.quantityBase;
        }
        continue;
      }

      const qtyOverride = resolveQuantityOverrideForOccurrence({
        dateStr,
        shift: rev.deliveryShift,
        customerId: customer._id,
        subscriptionId: sub._id,
        customerExceptions,
      });
      const finalQtyBase = qtyOverride
        ? qtyOverride.overrideQuantityBase
        : rev.quantityBase;
      const overrideDelta = finalQtyBase - rev.quantityBase;

      if (qtyOverride) {
        quantityOverrideLinesCount += 1;
        unitBrk.overrideDeltaBase += overrideDelta;
        prodBrk.overrideDeltaBase += overrideDelta;
      }

      unitBrk.finalExpectedQuantityBase += finalQtyBase;
      prodBrk.finalExpectedQuantityBase += finalQtyBase;

      let pricingObj: {
        pricingMode: SubscriptionPricingMode;
        ratePaise: number | null;
        rateQtyBase: number | null;
      } | null = null;

      if (includePricing) {
        let ratePaise: number | null = null;
        let rateQtyBase: number | null = null;
        if (rev.pricingMode === SUBSCRIPTION_PRICING_MODES.CUSTOMER_FIXED_RATE) {
          ratePaise = rev.fixedPricePaise ?? null;
          rateQtyBase = rev.fixedPricingQuantityBase ?? null;
        } else {
          const prodPrices = pricesByProduct.get(String(product._id)) ?? [];
          const resolved = resolveEffectiveProductPrice(prodPrices, dateStr);
          if (resolved) {
            ratePaise = resolved.pricePaise;
            rateQtyBase = resolved.pricingQuantityBase;
          }
        }
        pricingObj = {
          pricingMode: rev.pricingMode,
          ratePaise,
          rateQtyBase,
        };
      }

      recordActiveLine({
        customer,
        product,
        shift: rev.deliveryShift,
        finalQtyBase,
        regularQtyBase: rev.quantityBase,
        subscriptionId: String(sub._id),
        subscriptionCode: sub.subscriptionCode,
        frequency: rev.frequency,
        sourceType: 'RECURRING_SUBSCRIPTION',
        isQuantityOverride: Boolean(qtyOverride),
        overrideReason: qtyOverride?.reason ?? null,
        isPlannedExtra: false,
        exceptionId: qtyOverride?.exceptionId ?? null,
        coverage,
        pricing: pricingObj,
      });
    }

    // Planned extra requirements for this customer on dateStr
    const plannedExtras = resolvePlannedExtrasForCustomerDate({
      dateStr,
      shift: 'ALL',
      customerId: customer._id,
      holidays,
      customerExceptions,
    });

    for (const extra of plannedExtras) {
      if (extra.suppression.suppressed) continue;

      const product = productMap.get(String(extra.exception.productId ?? ''));
      if (!product) continue;

      const productDeactivatedDate = product.deactivatedAt
        ? getIstBusinessDateString(new Date(product.deactivatedAt))
        : null;
      if (
        product.status === PRODUCT_STATUS.INACTIVE &&
        (!productDeactivatedDate || dateStr >= productDeactivatedDate)
      ) {
        continue;
      }

      const coverage = resolveEmployeeAssignmentForDate({
        customer,
        dateStr,
        shift: extra.deliveryShift,
        leaves,
        temporaryAssignments,
        activeEmployeeIdSet,
      });

      if (
        options?.employeeProfileId &&
        String(coverage.effectiveEmployeeId ?? '') !==
          String(options.employeeProfileId)
      ) {
        continue;
      }

      const extraQtyBase = extra.exception.extraQuantityBase!;
      plannedExtraLinesCount += 1;

      const unitBrk = getOrCreateUnitBreakdown(product.baseUnit);
      const prodBrk = getOrCreateProductBreakdown(product);
      unitBrk.plannedExtraQuantityBase += extraQtyBase;
      unitBrk.finalExpectedQuantityBase += extraQtyBase;
      prodBrk.plannedExtraQuantityBase += extraQtyBase;
      prodBrk.finalExpectedQuantityBase += extraQtyBase;

      let pricingObj: {
        pricingMode: SubscriptionPricingMode;
        ratePaise: number | null;
        rateQtyBase: number | null;
      } | null = null;
      if (includePricing) {
        const prodPrices = pricesByProduct.get(String(product._id)) ?? [];
        const resolved = resolveEffectiveProductPrice(prodPrices, dateStr);
        pricingObj = {
          pricingMode: SUBSCRIPTION_PRICING_MODES.STANDARD_RATE,
          ratePaise: resolved?.pricePaise ?? null,
          rateQtyBase: resolved?.pricingQuantityBase ?? null,
        };
      }

      recordActiveLine({
        customer,
        product,
        shift: extra.deliveryShift,
        finalQtyBase: extraQtyBase,
        regularQtyBase: 0,
        subscriptionId: `EXTRA:${String(extra.exception._id)}`,
        subscriptionCode: 'PLANNED_EXTRA',
        frequency: 'PLANNED_EXTRA',
        sourceType: 'EXTRA_REQUIREMENT',
        isQuantityOverride: false,
        overrideReason: extra.exception.reason,
        isPlannedExtra: true,
        exceptionId: String(extra.exception._id),
        coverage,
        pricing: pricingObj,
      });
    }
  }

  return {
    date: dateStr,
    weekday: getWeekdayForBusinessDate(dateStr),
    label: 'Expected Requirement' as const,
    scheduledCustomersCount: scheduledCustomerIds.size,
    expectedDeliveryLinesCount: customerLines.length,
    unassignedDeliveriesCount: unassignedLinesCount,
    totalsByUnit: Array.from(totalsByUnitMap.values()),
    morningTotalsByUnit: Array.from(morningUnitMap.values()),
    eveningTotalsByUnit: Array.from(eveningUnitMap.values()),
    productTotals: Array.from(productTotalsMap.values()).sort((a, b) =>
      a.productCode.localeCompare(b.productCode)
    ),
    employeeTotals: Array.from(employeeAggMap.values()).map((e) => ({
      employeeId: e.employeeId,
      employeeCode: e.employeeCode,
      employeeName: e.employeeName,
      scheduledCustomersCount: e.customerIds.size,
      expectedDeliveryLinesCount: e.linesCount,
      productTotals: Array.from(e.products.values()),
    })),
    routeTotals: Array.from(routeAggMap.values()).map((r) => ({
      routeId: r.routeId,
      routeCode: r.routeCode,
      routeName: r.routeName,
      locality: r.locality,
      scheduledCustomersCount: r.customerIds.size,
      expectedDeliveryLinesCount: r.linesCount,
      productTotals: Array.from(r.products.values()),
    })),
    unassignedSummary: {
      customersCount: unassignedCustomerIds.size,
      deliveryLinesCount: unassignedLinesCount,
      productTotals: Array.from(unassignedProductsMap.values()),
      customers: Array.from(unassignedCustomerRows.values()),
    },
    customerLines,
    breakdownByUnit: Array.from(unitBreakdownMap.values()),
    breakdownByProduct: Array.from(productBreakdownMap.values()).sort((a, b) =>
      a.productCode.localeCompare(b.productCode)
    ),
    phase5Summary: {
      suppressedOccurrencesCount,
      vacationSuppressedCount,
      skipSuppressedCount,
      holidaySuppressedCount,
      quantityOverrideLinesCount,
      plannedExtraLinesCount,
      employeesOnLeaveCount: options?.employeeProfileId ? 0 : employeesOnLeaveSet.size,
      temporaryCoverageLinesCount,
      coverageIssuesCount,
    },
    warnings: Array.from(warningsSet),
  };
}
