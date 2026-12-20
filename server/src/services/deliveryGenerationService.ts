import mongoose, { type ClientSession, type Types } from 'mongoose';
import {
  CANCELLATION_SOURCES,
  CUSTOMER_DELIVERY_EXCEPTION_TYPES,
  CUSTOMER_STATUS,
  CUSTOMER_SUBSCRIPTION_STATUS,
  DELIVERY_BILLING_LOCK_STATUS,
  DELIVERY_EVENT_TYPES,
  DELIVERY_ITEM_SOURCE_TYPES,
  DELIVERY_ITEM_STATUS,
  DELIVERY_RATE_STATUS,
  DELIVERY_STOP_STATUS,
  EMPLOYEE_PROFILE_STATUS,
  FULFILMENT_MODES,
  OPERATIONAL_EXCEPTION_STATUS,
  PLATFORM_MODULES,
  PRODUCT_PRICE_STATUS,
  PRODUCT_STATUS,
  SUBSCRIPTION_DELIVERY_SHIFTS,
  SUBSCRIPTION_PRICING_MODES,
  TEMPORARY_ASSIGNMENT_STATUS,
  USER_ROLES,
  type DeliveryExceptionReason,
  type DeliveryItemSourceType,
  type DeliveryRateStatus,
  type ProductBaseUnit,
  type ProductDisplayUnit,
  type SubscriptionDeliveryShift,
  type SubscriptionPricingMode,
  type UserRole,
} from '../constants/domain.ts';
import { CustomerModel } from '../models/Customer.ts';
import { CustomerDeliveryExceptionModel } from '../models/CustomerDeliveryException.ts';
import { CustomerStatusHistoryModel } from '../models/CustomerStatusHistory.ts';
import { CustomerSubscriptionModel } from '../models/CustomerSubscription.ts';
import { CustomerSubscriptionRevisionModel } from '../models/CustomerSubscriptionRevision.ts';
import { DeliveryEventModel } from '../models/DeliveryEvent.ts';
import { DeliveryItemModel } from '../models/DeliveryItem.ts';
import { DeliveryStopModel } from '../models/DeliveryStop.ts';
import { EmployeeLeaveModel } from '../models/EmployeeLeave.ts';
import { EmployeeProfileModel } from '../models/EmployeeProfile.ts';
import { ProductModel } from '../models/Product.ts';
import { ProductPriceModel } from '../models/ProductPrice.ts';
import { ShopHolidayModel } from '../models/ShopHoliday.ts';
import { TemporaryDeliveryAssignmentModel } from '../models/TemporaryDeliveryAssignment.ts';
import {
  getIstBusinessDateString,
  isValidBusinessDateString,
} from '../utils/dateTime.ts';
import {
  computeStopCompletionMetadata,
  deriveDeliveryStopStatus,
  formatCustomerDeliveryAddress,
} from '../utils/deliveryMath.ts';
import { AppError } from '../utils/errors.ts';
import { resolveConcreteFulfilmentForOccurrence } from '../utils/fulfilmentResolver.ts';
import { resolveFulfilmentMode } from '../utils/pickupMath.ts';
import {
  calculateLineAmountPaise,
  doesRecurrenceMatchDate,
  findRevisionCoveringDate,
  resolveCustomerEligibilityOnDate,
  resolveEffectiveProductPrice,
} from '../utils/scheduleMath.ts';
import {
  checkIdempotentReplay,
  saveIdempotentResponse,
} from './deliveryIdempotencyService.ts';
import {
  buildPlannedExtraOccurrenceKey,
  resolveEmployeeAssignmentForDate,
  resolvePlannedExtrasForCustomerDate,
  resolveQuantityOverrideForOccurrence,
  resolveSuppressionsForOccurrence,
  type EmployeeCoverageResolution,
  type OccurrenceSuppressionResolution,
} from './operationalExceptionResolutionService.ts';
import { assertBillingPeriodOpenForMonth } from './financialCoreService.ts';
import { assertShopModuleEntitlement } from './moduleEntitlementService.ts';
import { runCapacityTransaction } from './shopCounterService.ts';

interface EligibleOccurrence {
  customer: {
    _id: Types.ObjectId;
    customerCode: string;
    fullName: string;
    mobile: string;
    assignedEmployeeId?: Types.ObjectId | null;
    routeId?: Types.ObjectId | null;
    deliverySequence?: number | null;
    deliveryInstructions?: string | null;
    flatNumber?: string | null;
    buildingName?: string | null;
    addressLine1: string;
    addressLine2?: string | null;
    landmark?: string | null;
    locality?: string | null;
    city?: string | null;
  };
  sourceType: DeliveryItemSourceType;
  subscriptionId: Types.ObjectId | null;
  subscriptionRevisionId: Types.ObjectId | null;
  plannedExceptionId: Types.ObjectId | null;
  quantityOverrideExceptionId: Types.ObjectId | null;
  regularScheduledQuantityBase: number | null;
  productId: Types.ObjectId;
  productNameSnapshot: string;
  baseUnitSnapshot: ProductBaseUnit;
  displayUnitSnapshot: ProductDisplayUnit;
  deliveryShift: SubscriptionDeliveryShift;
  occurrenceKey: string;
  scheduledQuantityBase: number;
  pricingModeSnapshot: SubscriptionPricingMode;
  productPriceId: Types.ObjectId | null;
  pricePaiseSnapshot: number | null;
  pricingQuantityBaseSnapshot: number;
  rateStatus: DeliveryRateStatus;
  estimatedAmountPaise: number | null;
  coverage: EmployeeCoverageResolution;
}

export function buildRecurringOccurrenceKey(
  subscriptionId: Types.ObjectId | string,
  deliveryDate: string,
  deliveryShift: SubscriptionDeliveryShift
): string {
  return `REC:${String(subscriptionId)}:${deliveryDate}:${deliveryShift}`;
}

function mapSuppressionTypeToExceptionCode(
  type: OccurrenceSuppressionResolution['primaryReasonType']
): DeliveryExceptionReason {
  if (type === 'VACATION') return 'CUSTOMER_ON_VACATION';
  if (type === 'SKIP_DELIVERY') return 'CUSTOMER_REQUESTED_SKIP';
  if (type === 'SHOP_HOLIDAY') return 'SHOP_CLOSED';
  return 'OTHER';
}

async function computeEligibleOccurrencesForDate(params: {
  shopId: Types.ObjectId | string;
  targetDate: string;
  todayIst: string;
  shift: 'ALL' | SubscriptionDeliveryShift;
  employeeProfileId?: Types.ObjectId | string;
  session?: ClientSession;
}): Promise<{
  occurrences: EligibleOccurrence[];
  suppressionByKey: Map<string, OccurrenceSuppressionResolution>;
  coverageByCustShift: Map<string, EmployeeCoverageResolution>;
}> {
  // Load all shop customers sequentially (replica-set transactions forbid parallel session ops)
  const customers = await CustomerModel.find({ shopId: params.shopId })
    .session(params.session ?? null)
    .lean();

  if (customers.length === 0) {
    return {
      occurrences: [],
      suppressionByKey: new Map(),
      coverageByCustShift: new Map(),
    };
  }

  const customerIds = customers.map((c) => c._id);
  const subFilter: Record<string, unknown> = {
    shopId: params.shopId,
    customerId: { $in: customerIds },
    status: {
      $in: [
        CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE,
        CUSTOMER_SUBSCRIPTION_STATUS.PAUSED,
      ],
    },
  };
  if (params.shift !== 'ALL') {
    subFilter.deliveryShift = params.shift;
  }

  const subscriptions = await CustomerSubscriptionModel.find(subFilter)
    .sort({ subscriptionCode: 1 })
    .session(params.session ?? null)
    .lean();

  const statusHistories = await CustomerStatusHistoryModel.find({
    shopId: params.shopId,
    customerId: { $in: customerIds },
  })
    .sort({ effectiveDate: 1, changedAt: 1, createdAt: 1 })
    .session(params.session ?? null)
    .lean();

  const revisions =
    subscriptions.length > 0
      ? await CustomerSubscriptionRevisionModel.find({
          shopId: params.shopId,
          subscriptionId: { $in: subscriptions.map((s) => s._id) },
        })
          .sort({ revisionNumber: 1 })
          .session(params.session ?? null)
          .lean()
      : [];

  const holidays = await ShopHolidayModel.find({
    shopId: params.shopId,
    status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
    startDate: { $lte: params.targetDate },
    endDateInclusive: { $gte: params.targetDate },
  })
    .session(params.session ?? null)
    .lean();

  const customerExceptions = await CustomerDeliveryExceptionModel.find({
    shopId: params.shopId,
    customerId: { $in: customerIds },
    status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
    startDate: { $lte: params.targetDate },
    endDateInclusive: { $gte: params.targetDate },
  })
    .session(params.session ?? null)
    .lean();

  const leaves = await EmployeeLeaveModel.find({
    shopId: params.shopId,
    status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
    startDate: { $lte: params.targetDate },
    endDateInclusive: { $gte: params.targetDate },
  })
    .session(params.session ?? null)
    .lean();

  const temporaryAssignments = await TemporaryDeliveryAssignmentModel.find({
    shopId: params.shopId,
    status: TEMPORARY_ASSIGNMENT_STATUS.ACTIVE,
    startDate: { $lte: params.targetDate },
    endDateInclusive: { $gte: params.targetDate },
  })
    .session(params.session ?? null)
    .lean();

  const activeEmployees = await EmployeeProfileModel.find({
    shopId: params.shopId,
    status: EMPLOYEE_PROFILE_STATUS.ACTIVE,
  })
    .select('_id')
    .session(params.session ?? null)
    .lean();

  const activeEmployeeIdSet = new Set(
    activeEmployees.map((e) => String(e._id))
  );

  const productIdSet = new Set<string>(
    subscriptions.map((s) => String(s.productId))
  );
  for (const ex of customerExceptions) {
    if (
      ex.exceptionType === CUSTOMER_DELIVERY_EXCEPTION_TYPES.EXTRA_REQUIREMENT &&
      ex.productId
    ) {
      productIdSet.add(String(ex.productId));
    }
  }
  const productIds = Array.from(productIdSet).map(
    (id) => new mongoose.Types.ObjectId(id)
  );

  const products =
    productIds.length > 0
      ? await ProductModel.find({
          shopId: params.shopId,
          _id: { $in: productIds },
        })
          .session(params.session ?? null)
          .lean()
      : [];

  const prices =
    productIds.length > 0
      ? await ProductPriceModel.find({
          shopId: params.shopId,
          productId: { $in: productIds },
          status: PRODUCT_PRICE_STATUS.ACTIVE,
        })
          .sort({ effectiveFromDate: 1 })
          .session(params.session ?? null)
          .lean()
      : [];

  const customerMap = new Map(customers.map((c) => [String(c._id), c]));
  const productMap = new Map(products.map((p) => [String(p._id), p]));

  const historyByCustomer = new Map<string, typeof statusHistories>();
  for (const ev of statusHistories) {
    const k = String(ev.customerId);
    const list = historyByCustomer.get(k) ?? [];
    list.push(ev);
    historyByCustomer.set(k, list);
  }

  const revisionsBySub = new Map<string, typeof revisions>();
  for (const rev of revisions) {
    const k = String(rev.subscriptionId);
    const list = revisionsBySub.get(k) ?? [];
    list.push(rev);
    revisionsBySub.set(k, list);
  }

  const pricesByProduct = new Map<string, typeof prices>();
  for (const price of prices) {
    const k = String(price.productId);
    const list = pricesByProduct.get(k) ?? [];
    list.push(price);
    pricesByProduct.set(k, list);
  }

  const occurrences: EligibleOccurrence[] = [];
  const suppressionByKey = new Map<string, OccurrenceSuppressionResolution>();
  const coverageByCustShift = new Map<string, EmployeeCoverageResolution>();

  const getCoverage = (
    customer: (typeof customers)[number],
    shift: SubscriptionDeliveryShift
  ): EmployeeCoverageResolution => {
    const k = `${String(customer._id)}:${shift}`;
    const existing = coverageByCustShift.get(k);
    if (existing) return existing;
    const resolved = resolveEmployeeAssignmentForDate({
      customer,
      dateStr: params.targetDate,
      shift,
      leaves,
      temporaryAssignments,
      activeEmployeeIdSet,
    });
    coverageByCustShift.set(k, resolved);
    return resolved;
  };

  for (const sub of subscriptions) {
    const customer = customerMap.get(String(sub.customerId));
    const product = productMap.get(String(sub.productId));
    if (!customer || !product) continue;
    if (product.status !== PRODUCT_STATUS.ACTIVE) continue;

    // Customer eligibility check
    if (params.targetDate === params.todayIst) {
      if (customer.status !== CUSTOMER_STATUS.ACTIVE) continue;
    } else {
      const custHistory = historyByCustomer.get(String(customer._id)) ?? [];
      const elig = resolveCustomerEligibilityOnDate(
        custHistory,
        params.targetDate
      );
      if (elig.status !== CUSTOMER_STATUS.ACTIVE) continue;
    }

    const subRevs = revisionsBySub.get(String(sub._id)) ?? [];
    const rev = findRevisionCoveringDate(subRevs, params.targetDate);
    if (!rev) continue;
    if (params.shift !== 'ALL' && rev.deliveryShift !== params.shift) continue;
    const concreteFulfilment = resolveConcreteFulfilmentForOccurrence({
      dateStr: params.targetDate,
      shift: rev.deliveryShift,
      customerId: String(customer._id),
      subscriptionId: String(sub._id),
      productId: String(product._id),
      subscription: sub,
      revision: rev,
      customerExceptions,
    });
    if (concreteFulfilment.mode !== FULFILMENT_MODES.HOME_DELIVERY) {
      continue;
    }
    if (rev.lifecycleStatus !== CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE) continue;
    if (!doesRecurrenceMatchDate(rev, params.targetDate)) continue;

    const coverage = getCoverage(customer, rev.deliveryShift);
    if (
      params.employeeProfileId &&
      String(coverage.effectiveEmployeeId ?? '') !==
        String(params.employeeProfileId)
    ) {
      continue;
    }

    const occKey = buildRecurringOccurrenceKey(
      sub._id,
      params.targetDate,
      rev.deliveryShift
    );

    const suppression = resolveSuppressionsForOccurrence({
      dateStr: params.targetDate,
      shift: rev.deliveryShift,
      customerId: customer._id,
      subscriptionId: sub._id,
      productId: product._id,
      holidays,
      customerExceptions,
    });

    if (suppression.suppressed) {
      suppressionByKey.set(occKey, suppression);
      continue;
    }

    const qtyOverride = resolveQuantityOverrideForOccurrence({
      dateStr: params.targetDate,
      shift: rev.deliveryShift,
      customerId: customer._id,
      subscriptionId: sub._id,
      customerExceptions,
    });
    const effectiveQty = qtyOverride
      ? qtyOverride.overrideQuantityBase
      : rev.quantityBase;

    let productPriceId: Types.ObjectId | null = null;
    let pricePaiseSnapshot: number | null = null;
    let pricingQuantityBaseSnapshot = product.pricingQuantityBase;
    let rateStatus: DeliveryRateStatus = DELIVERY_RATE_STATUS.RATE_UNAVAILABLE;
    let estimatedAmountPaise: number | null = null;

    if (rev.pricingMode === SUBSCRIPTION_PRICING_MODES.CUSTOMER_FIXED_RATE) {
      if (rev.fixedPricePaise && rev.fixedPricingQuantityBase) {
        pricePaiseSnapshot = rev.fixedPricePaise;
        pricingQuantityBaseSnapshot = rev.fixedPricingQuantityBase;
        rateStatus = DELIVERY_RATE_STATUS.RESOLVED;
        estimatedAmountPaise = calculateLineAmountPaise(
          effectiveQty,
          rev.fixedPricePaise,
          rev.fixedPricingQuantityBase
        );
      }
    } else {
      const prodPrices = pricesByProduct.get(String(product._id)) ?? [];
      const effectivePrice = resolveEffectiveProductPrice(
        prodPrices,
        params.targetDate
      );
      if (effectivePrice) {
        productPriceId = effectivePrice._id;
        pricePaiseSnapshot = effectivePrice.pricePaise;
        pricingQuantityBaseSnapshot = effectivePrice.pricingQuantityBase;
        rateStatus = DELIVERY_RATE_STATUS.RESOLVED;
        estimatedAmountPaise = calculateLineAmountPaise(
          effectiveQty,
          effectivePrice.pricePaise,
          effectivePrice.pricingQuantityBase
        );
      }
    }

    occurrences.push({
      customer,
      sourceType: DELIVERY_ITEM_SOURCE_TYPES.RECURRING_SUBSCRIPTION,
      subscriptionId: sub._id,
      subscriptionRevisionId: rev._id,
      plannedExceptionId: null,
      quantityOverrideExceptionId: qtyOverride
        ? new mongoose.Types.ObjectId(qtyOverride.exceptionId)
        : null,
      regularScheduledQuantityBase: qtyOverride ? rev.quantityBase : null,
      productId: product._id,
      productNameSnapshot: product.name,
      baseUnitSnapshot: product.baseUnit,
      displayUnitSnapshot: product.displayUnit,
      deliveryShift: rev.deliveryShift,
      occurrenceKey: occKey,
      scheduledQuantityBase: effectiveQty,
      pricingModeSnapshot: rev.pricingMode,
      productPriceId,
      pricePaiseSnapshot,
      pricingQuantityBaseSnapshot,
      rateStatus,
      estimatedAmountPaise,
      coverage,
    });
  }

  // Evaluate Planned Extra Requirements for eligible active customers
  for (const customer of customers) {
    if (params.targetDate === params.todayIst) {
      if (customer.status !== CUSTOMER_STATUS.ACTIVE) continue;
    } else {
      const custHistory = historyByCustomer.get(String(customer._id)) ?? [];
      const elig = resolveCustomerEligibilityOnDate(
        custHistory,
        params.targetDate
      );
      if (elig.status !== CUSTOMER_STATUS.ACTIVE) continue;
    }

    const plannedExtras = resolvePlannedExtrasForCustomerDate({
      dateStr: params.targetDate,
      shift: params.shift,
      customerId: customer._id,
      holidays,
      customerExceptions,
    });

    for (const extra of plannedExtras) {
      const coverage = getCoverage(customer, extra.deliveryShift);
      if (
        params.employeeProfileId &&
        String(coverage.effectiveEmployeeId ?? '') !==
          String(params.employeeProfileId)
      ) {
        continue;
      }

      const occKey = buildPlannedExtraOccurrenceKey(
        extra.exception._id,
        params.targetDate,
        extra.deliveryShift
      );

      if (extra.suppression.suppressed) {
        suppressionByKey.set(occKey, extra.suppression);
        continue;
      }

      const product = productMap.get(String(extra.exception.productId ?? ''));
      if (!product || product.status !== PRODUCT_STATUS.ACTIVE) continue;

      const extraQty = extra.exception.extraQuantityBase!;
      let productPriceId: Types.ObjectId | null = null;
      let pricePaiseSnapshot: number | null = null;
      let pricingQuantityBaseSnapshot = product.pricingQuantityBase;
      let rateStatus: DeliveryRateStatus = DELIVERY_RATE_STATUS.RATE_UNAVAILABLE;
      let estimatedAmountPaise: number | null = null;

      const prodPrices = pricesByProduct.get(String(product._id)) ?? [];
      const effectivePrice = resolveEffectiveProductPrice(
        prodPrices,
        params.targetDate
      );
      if (effectivePrice) {
        productPriceId = effectivePrice._id;
        pricePaiseSnapshot = effectivePrice.pricePaise;
        pricingQuantityBaseSnapshot = effectivePrice.pricingQuantityBase;
        rateStatus = DELIVERY_RATE_STATUS.RESOLVED;
        estimatedAmountPaise = calculateLineAmountPaise(
          extraQty,
          effectivePrice.pricePaise,
          effectivePrice.pricingQuantityBase
        );
      }

      occurrences.push({
        customer,
        sourceType: DELIVERY_ITEM_SOURCE_TYPES.EXTRA_ORDER,
        subscriptionId: null,
        subscriptionRevisionId: null,
        plannedExceptionId: extra.exception._id,
        quantityOverrideExceptionId: null,
        regularScheduledQuantityBase: null,
        productId: product._id,
        productNameSnapshot: product.name,
        baseUnitSnapshot: product.baseUnit,
        displayUnitSnapshot: product.displayUnit,
        deliveryShift: extra.deliveryShift,
        occurrenceKey: occKey,
        scheduledQuantityBase: extraQty,
        pricingModeSnapshot: SUBSCRIPTION_PRICING_MODES.STANDARD_RATE,
        productPriceId,
        pricePaiseSnapshot,
        pricingQuantityBaseSnapshot,
        rateStatus,
        estimatedAmountPaise,
        coverage,
      });
    }
  }

  return { occurrences, suppressionByKey, coverageByCustShift };
}

export interface GenerateDeliveriesResult {
  date: string;
  shift: 'ALL' | SubscriptionDeliveryShift;
  createdStopsCount: number;
  createdItemsCount: number;
  existingItemsSkippedCount: number;
  unresolvedRateItemsCount: number;
}

export async function generateDailyDeliveries(params: {
  shopId: Types.ObjectId | string;
  actorUserId: Types.ObjectId | string;
  actorRole: UserRole;
  date?: string;
  shift?: 'ALL' | SubscriptionDeliveryShift;
  allowHistoricalBackfill?: boolean;
  reason?: string;
  employeeProfileId?: Types.ObjectId | string;
  idempotencyKey?: string;
}): Promise<GenerateDeliveriesResult> {
  const todayIst = getIstBusinessDateString();
  const targetDate = params.date?.trim() || todayIst;
  const shift = params.shift ?? 'ALL';

  if (!isValidBusinessDateString(targetDate)) {
    throw new AppError(
      400,
      'INVALID_DELIVERY_DATE',
      'Delivery date must be a valid YYYY-MM-DD business date.'
    );
  }
  if (targetDate > todayIst) {
    throw new AppError(
      400,
      'FUTURE_DELIVERY_GENERATION_NOT_ALLOWED',
      'Future delivery dates remain read-only schedule previews and cannot be generated in advance.'
    );
  }

  if (targetDate < todayIst) {
    if (params.actorRole !== USER_ROLES.SHOP_OWNER) {
      throw new AppError(
        403,
        'HISTORICAL_DELIVERY_FORBIDDEN',
        'Employees can only prepare deliveries for today.'
      );
    }
    if (!params.allowHistoricalBackfill || !params.reason?.trim()) {
      throw new AppError(
        400,
        'HISTORICAL_BACKFILL_REASON_REQUIRED',
        'Generating historical delivery records requires explicit confirmation and a reason.'
      );
    }
  }

  if (
    shift !== 'ALL' &&
    shift !== SUBSCRIPTION_DELIVERY_SHIFTS.MORNING &&
    shift !== SUBSCRIPTION_DELIVERY_SHIFTS.EVENING
  ) {
    throw new AppError(
      400,
      'INVALID_DELIVERY_SHIFT',
      'Delivery shift must be ALL, MORNING, or EVENING.'
    );
  }

  const opType = params.employeeProfileId
    ? 'EMPLOYEE_PREPARE_TODAY'
    : 'SHOP_GENERATE_DELIVERIES';
  const payload = {
    date: targetDate,
    shift,
    allowHistoricalBackfill: Boolean(params.allowHistoricalBackfill),
    reason: params.reason?.trim() || null,
    employeeProfileId: params.employeeProfileId
      ? String(params.employeeProfileId)
      : null,
  };

  return runCapacityTransaction(async (session) => {
    const replay = await checkIdempotentReplay<GenerateDeliveriesResult>({
      shopId: params.shopId,
      actorUserId: params.actorUserId,
      operationType: opType,
      idempotencyKey: params.idempotencyKey,
      payload,
      session,
    });
    if (replay.replayed) {
      return replay.response;
    }

    await assertShopModuleEntitlement({
      shopId: params.shopId,
      module: PLATFORM_MODULES.DELIVERY,
      session,
    });

    await assertBillingPeriodOpenForMonth(
      params.shopId,
      targetDate.slice(0, 7),
      session,
      'generate deliveries'
    );

    const { occurrences } = await computeEligibleOccurrencesForDate({
      shopId: params.shopId,
      targetDate,
      todayIst,
      shift,
      employeeProfileId: params.employeeProfileId,
      session,
    });

    // Group by (customerId, deliveryShift)
    const groups = new Map<string, EligibleOccurrence[]>();
    for (const occ of occurrences) {
      const k = `${String(occ.customer._id)}:${occ.deliveryShift}`;
      const list = groups.get(k) ?? [];
      list.push(occ);
      groups.set(k, list);
    }

    let createdStopsCount = 0;
    let createdItemsCount = 0;
    let existingItemsSkippedCount = 0;
    let unresolvedRateItemsCount = 0;

    for (const groupOccs of groups.values()) {
      const first = groupOccs[0];
      const cust = first.customer;
      const stopShift = first.deliveryShift;
      const cov = first.coverage;

      let stop = await DeliveryStopModel.findOne({
        shopId: params.shopId,
        customerId: cust._id,
        deliveryDate: targetDate,
        deliveryShift: stopShift,
      }).session(session ?? null);

      let stopNewlyCreated = false;
      if (!stop) {
        const createdStops = await DeliveryStopModel.create(
          [
            {
              shopId: params.shopId,
              customerId: cust._id,
              deliveryDate: targetDate,
              deliveryShift: stopShift,
              assignedEmployeeId: cov.effectiveEmployeeId
                ? new mongoose.Types.ObjectId(cov.effectiveEmployeeId)
                : null,
              temporaryAssignmentId: cov.temporaryAssignmentId
                ? new mongoose.Types.ObjectId(cov.temporaryAssignmentId)
                : null,
              originalAssignedEmployeeId: cov.originalEmployeeId
                ? new mongoose.Types.ObjectId(cov.originalEmployeeId)
                : null,
              isTemporaryCoverage: cov.isTemporaryCoverage,
              routeId: cust.routeId ?? null,
              deliverySequence: cust.deliverySequence ?? null,
              customerNameSnapshot: cust.fullName,
              customerMobileSnapshot: cust.mobile,
              deliveryAddressSnapshot: formatCustomerDeliveryAddress(cust),
              deliveryInstructionsSnapshot: cust.deliveryInstructions ?? null,
              status: DELIVERY_STOP_STATUS.PENDING,
              version: 1,
              generatedAt: new Date(),
              completedAt: null,
              completedBy: null,
            },
          ],
          session ? { session } : undefined
        );
        stop = Array.isArray(createdStops) ? createdStops[0] : createdStops;
        createdStopsCount += 1;
        stopNewlyCreated = true;
      } else if (
        resolveFulfilmentMode(stop.fulfilmentMode) ===
          FULFILMENT_MODES.STORE_PICKUP &&
        !stop.hasMixedFulfilment
      ) {
        const upgraded = await DeliveryStopModel.findOneAndUpdate(
          { _id: stop._id, shopId: params.shopId },
          {
            $set: {
              hasMixedFulfilment: true,
              assignedEmployeeId: cov.effectiveEmployeeId
                ? new mongoose.Types.ObjectId(cov.effectiveEmployeeId)
                : stop.assignedEmployeeId ?? null,
              temporaryAssignmentId: cov.temporaryAssignmentId
                ? new mongoose.Types.ObjectId(cov.temporaryAssignmentId)
                : stop.temporaryAssignmentId ?? null,
              originalAssignedEmployeeId: cov.originalEmployeeId
                ? new mongoose.Types.ObjectId(cov.originalEmployeeId)
                : stop.originalAssignedEmployeeId ?? null,
              isTemporaryCoverage: Boolean(cov.isTemporaryCoverage),
              routeId: cust.routeId ?? stop.routeId ?? null,
              deliverySequence: cust.deliverySequence ?? stop.deliverySequence ?? null,
              deliveryAddressSnapshot:
                formatCustomerDeliveryAddress(cust) || stop.deliveryAddressSnapshot,
            },
            $inc: { version: 1 },
          },
          { new: true, session: session ?? undefined }
        );
        if (upgraded) {
          stop = upgraded;
        }
      }

      let addedToStop = 0;
      for (const occ of groupOccs) {
        const existingItem = await DeliveryItemModel.findOne({
          shopId: params.shopId,
          occurrenceKey: occ.occurrenceKey,
        })
          .session(session ?? null)
          .lean();

        if (existingItem) {
          existingItemsSkippedCount += 1;
          if (existingItem.rateStatus === DELIVERY_RATE_STATUS.RATE_UNAVAILABLE) {
            unresolvedRateItemsCount += 1;
          }
          continue;
        }

        const createdItems = await DeliveryItemModel.create(
          [
            {
              shopId: params.shopId,
              deliveryStopId: stop._id,
              customerId: cust._id,
              deliveryDate: targetDate,
              deliveryShift: stopShift,
              productId: occ.productId,
              customerSubscriptionId: occ.subscriptionId,
              subscriptionRevisionId: occ.subscriptionRevisionId,
              productPriceId: occ.productPriceId,
              plannedExceptionId: occ.plannedExceptionId,
              quantityOverrideExceptionId: occ.quantityOverrideExceptionId,
              regularScheduledQuantityBase: occ.regularScheduledQuantityBase,
              sourceType: occ.sourceType,
              occurrenceKey: occ.occurrenceKey,
              operationId: params.idempotencyKey?.trim() || null,
              productNameSnapshot: occ.productNameSnapshot,
              baseUnitSnapshot: occ.baseUnitSnapshot,
              displayUnitSnapshot: occ.displayUnitSnapshot,
              scheduledQuantityBase: occ.scheduledQuantityBase,
              deliveredQuantityBase: 0,
              pricingModeSnapshot: occ.pricingModeSnapshot,
              pricePaiseSnapshot: occ.pricePaiseSnapshot,
              pricingQuantityBaseSnapshot: occ.pricingQuantityBaseSnapshot,
              rateStatus: occ.rateStatus,
              estimatedAmountPaise: occ.estimatedAmountPaise,
              actualAmountPaise: 0,
              status: DELIVERY_ITEM_STATUS.PENDING,
              version: 1,
              createdBy: params.actorUserId,
              updatedBy: params.actorUserId,
            },
          ],
          session ? { session } : undefined
        );
        const createdItem = Array.isArray(createdItems)
          ? createdItems[0]
          : createdItems;
        createdItemsCount += 1;
        addedToStop += 1;
        if (occ.rateStatus === DELIVERY_RATE_STATUS.RATE_UNAVAILABLE) {
          unresolvedRateItemsCount += 1;
        }

        await DeliveryEventModel.create(
          [
            {
              shopId: params.shopId,
              deliveryStopId: stop._id,
              deliveryItemId: createdItem._id,
              customerId: cust._id,
              actorUserId: params.actorUserId,
              actorRole: params.actorRole,
              eventType:
                occ.sourceType === DELIVERY_ITEM_SOURCE_TYPES.EXTRA_ORDER
                  ? DELIVERY_EVENT_TYPES.PLANNED_EXTRA_GENERATED
                  : DELIVERY_EVENT_TYPES.DELIVERY_GENERATED,
              businessDate: targetDate,
              previousValues: null,
              newValues: {
                sourceType: createdItem.sourceType,
                productName: createdItem.productNameSnapshot,
                scheduledQuantityBase: createdItem.scheduledQuantityBase,
                regularScheduledQuantityBase:
                  createdItem.regularScheduledQuantityBase ?? null,
                quantityOverrideExceptionId: occ.quantityOverrideExceptionId
                  ? String(occ.quantityOverrideExceptionId)
                  : null,
                plannedExceptionId: occ.plannedExceptionId
                  ? String(occ.plannedExceptionId)
                  : null,
                deliveryShift: stopShift,
                rateStatus: createdItem.rateStatus,
                estimatedAmountPaise: createdItem.estimatedAmountPaise,
              },
              reason:
                params.reason?.trim() ||
                (occ.sourceType === DELIVERY_ITEM_SOURCE_TYPES.EXTRA_ORDER
                  ? 'Daily delivery generated from planned extra requirement'
                  : stopNewlyCreated
                  ? 'Daily delivery generated from active subscription'
                  : 'Added newly scheduled subscription item to delivery stop'),
              operationId: params.idempotencyKey?.trim() || null,
            },
          ],
          session ? { session } : undefined
        );
      }

      if (addedToStop > 0 && !stopNewlyCreated) {
        const stopItems = await DeliveryItemModel.find({
          shopId: params.shopId,
          deliveryStopId: stop._id,
        })
          .select('status')
          .session(session ?? null)
          .lean();
        const derivedStatus = deriveDeliveryStopStatus(
          stopItems.map((i) => i.status)
        );
        const completionMeta = computeStopCompletionMetadata(
          derivedStatus,
          params.actorUserId
        );
        stop.status = derivedStatus;
        stop.completedAt = completionMeta.completedAt;
        stop.completedBy = completionMeta.completedBy
          ? new mongoose.Types.ObjectId(String(completionMeta.completedBy))
          : null;
        stop.version += 1;
        await stop.save(session ? { session } : undefined);
      }
    }

    const result: GenerateDeliveriesResult = {
      date: targetDate,
      shift,
      createdStopsCount,
      createdItemsCount,
      existingItemsSkippedCount,
      unresolvedRateItemsCount,
    };

    await saveIdempotentResponse({
      shopId: params.shopId,
      actorUserId: params.actorUserId,
      operationType: opType,
      idempotencyKey: params.idempotencyKey,
      payload,
      payloadHash: replay.payloadHash,
      responseBody: result as unknown as Record<string, unknown>,
      session,
    });

    return result;
  });
}

export interface ReconcileDeliveriesResult {
  date: string;
  shift: 'ALL' | SubscriptionDeliveryShift;
  addedItemsCount: number;
  updatedPendingItemsCount: number;
  cancelledPendingItemsCount: number;
  restoredPendingItemsCount: number;
  updatedStopAssignmentsCount: number;
  preservedCompletedItemsCount: number;
  unresolvedRateItemsCount: number;
}

export async function reconcileDailyDeliveriesInSession(params: {
  shopId: Types.ObjectId | string;
  actorUserId: Types.ObjectId | string;
  actorRole: UserRole;
  targetDate: string;
  todayIst: string;
  shift: 'ALL' | SubscriptionDeliveryShift;
  syncPendingAssignments: boolean;
  syncPartiallyCompletedAssignments?: boolean;
  reason?: string;
  idempotencyKey?: string;
  session?: ClientSession;
}): Promise<ReconcileDeliveriesResult> {
  await assertBillingPeriodOpenForMonth(
    params.shopId,
    params.targetDate.slice(0, 7),
    params.session,
    'reconcile deliveries'
  );

  const { occurrences, suppressionByKey, coverageByCustShift } =
    await computeEligibleOccurrencesForDate({
      shopId: params.shopId,
      targetDate: params.targetDate,
      todayIst: params.todayIst,
      shift: params.shift,
      session: params.session,
    });
  const eligibleByKey = new Map(
    occurrences.map((occ) => [occ.occurrenceKey, occ])
  );

  const stopFilter: Record<string, unknown> = {
    shopId: params.shopId,
    deliveryDate: params.targetDate,
  };
  if (params.shift !== 'ALL') {
    stopFilter.deliveryShift = params.shift;
  }
  const existingStops = await DeliveryStopModel.find(stopFilter).session(
    params.session ?? null
  );
  const stopMap = new Map(existingStops.map((s) => [String(s._id), s]));
  const stopByCustShift = new Map(
    existingStops.map((s) => [`${String(s.customerId)}:${s.deliveryShift}`, s])
  );

  const itemFilter: Record<string, unknown> = {
    shopId: params.shopId,
    deliveryDate: params.targetDate,
  };
  if (params.shift !== 'ALL') {
    itemFilter.deliveryShift = params.shift;
  }
  const existingItems = await DeliveryItemModel.find(itemFilter).session(
    params.session ?? null
  );

  const affectedStopIds = new Set<string>();
  let updatedPendingItemsCount = 0;
  let cancelledPendingItemsCount = 0;
  let restoredPendingItemsCount = 0;
  let preservedCompletedItemsCount = 0;
  let addedItemsCount = 0;
  let updatedStopAssignmentsCount = 0;
  let unresolvedRateItemsCount = 0;

  // 1. Reconcile existing recurring & planned-extra items (NEVER alter completed/locked items)
  for (const item of existingItems) {
    const isPlannedExtraItem =
      item.sourceType === DELIVERY_ITEM_SOURCE_TYPES.EXTRA_ORDER &&
      (Boolean(item.plannedExceptionId) ||
        item.occurrenceKey.startsWith('P5EXTRA:'));
    const isReconcilableType =
      item.sourceType === DELIVERY_ITEM_SOURCE_TYPES.RECURRING_SUBSCRIPTION ||
      isPlannedExtraItem;

    if (!isReconcilableType) {
      if (item.status !== DELIVERY_ITEM_STATUS.PENDING) {
        preservedCompletedItemsCount += 1;
      }
      continue;
    }

    if (item.billingLockStatus === DELIVERY_BILLING_LOCK_STATUS.LOCKED) {
      preservedCompletedItemsCount += 1;
      continue;
    }

    // 1A. Safe audited restoration of previously exception-cancelled items
    if (item.status === DELIVERY_ITEM_STATUS.CANCELLED) {
      const eligible = eligibleByKey.get(item.occurrenceKey);
      if (
        eligible &&
        item.cancellationSource === CANCELLATION_SOURCES.PLANNED_EXCEPTION
      ) {
        const previousValues = {
          status: item.status,
          cancellationSource: item.cancellationSource ?? null,
          cancelledByExceptionId: item.cancelledByExceptionId
            ? String(item.cancelledByExceptionId)
            : null,
          cancelledByExceptionType: item.cancelledByExceptionType ?? null,
        };

        item.status = DELIVERY_ITEM_STATUS.PENDING;
        item.deliveredQuantityBase = 0;
        item.actualAmountPaise = 0;
        item.exceptionCode = null;
        item.completionReason = null;
        item.deliveredAt = null;
        item.deliveredBy = null;
        item.cancellationSource = null;
        item.cancelledByExceptionId = null;
        item.cancelledByExceptionType = null;
        item.subscriptionRevisionId = eligible.subscriptionRevisionId;
        item.productPriceId = eligible.productPriceId;
        item.productNameSnapshot = eligible.productNameSnapshot;
        item.scheduledQuantityBase = eligible.scheduledQuantityBase;
        item.regularScheduledQuantityBase =
          eligible.regularScheduledQuantityBase;
        item.quantityOverrideExceptionId = eligible.quantityOverrideExceptionId;
        item.pricingModeSnapshot = eligible.pricingModeSnapshot;
        item.pricePaiseSnapshot = eligible.pricePaiseSnapshot;
        item.pricingQuantityBaseSnapshot =
          eligible.pricingQuantityBaseSnapshot;
        item.rateStatus = eligible.rateStatus;
        item.estimatedAmountPaise = eligible.estimatedAmountPaise;
        item.version += 1;
        item.updatedBy = new mongoose.Types.ObjectId(
          String(params.actorUserId)
        );
        await item.save(params.session ? { session: params.session } : undefined);

        affectedStopIds.add(String(item.deliveryStopId));
        restoredPendingItemsCount += 1;
        if (eligible.rateStatus === DELIVERY_RATE_STATUS.RATE_UNAVAILABLE) {
          unresolvedRateItemsCount += 1;
        }

        await DeliveryEventModel.create(
          [
            {
              shopId: params.shopId,
              deliveryStopId: item.deliveryStopId,
              deliveryItemId: item._id,
              customerId: item.customerId,
              actorUserId: params.actorUserId,
              actorRole: params.actorRole,
              eventType: DELIVERY_EVENT_TYPES.DELIVERY_RESTORED,
              businessDate: params.targetDate,
              previousValues,
              newValues: {
                status: item.status,
                scheduledQuantityBase: item.scheduledQuantityBase,
                estimatedAmountPaise: item.estimatedAmountPaise ?? null,
              },
              reason:
                params.reason?.trim() ||
                'Restored pending delivery after planned exception removal',
              operationId: params.idempotencyKey?.trim() || null,
            },
          ],
          params.session ? { session: params.session } : undefined
        );
      } else {
        preservedCompletedItemsCount += 1;
      }
      continue;
    }

    if (item.status !== DELIVERY_ITEM_STATUS.PENDING) {
      preservedCompletedItemsCount += 1;
      continue;
    }

    const eligible = eligibleByKey.get(item.occurrenceKey);
    if (!eligible) {
      const suppression = suppressionByKey.get(item.occurrenceKey);
      const previousValues = {
        status: item.status,
        scheduledQuantityBase: item.scheduledQuantityBase,
        estimatedAmountPaise: item.estimatedAmountPaise ?? null,
      };
      item.status = DELIVERY_ITEM_STATUS.CANCELLED;
      item.deliveredQuantityBase = 0;
      item.actualAmountPaise = 0;
      if (suppression && suppression.suppressed && suppression.primaryReasonId) {
        item.exceptionCode = mapSuppressionTypeToExceptionCode(
          suppression.primaryReasonType
        );
        item.completionReason =
          params.reason?.trim() ||
          `${suppression.primaryReasonLabel}: ${suppression.primaryReasonText}`;
        item.cancellationSource = CANCELLATION_SOURCES.PLANNED_EXCEPTION;
        item.cancelledByExceptionId = new mongoose.Types.ObjectId(
          suppression.primaryReasonId
        );
        item.cancelledByExceptionType = suppression.primaryReasonType;
      } else {
        item.exceptionCode = 'OTHER';
        item.completionReason =
          params.reason?.trim() ||
          'Cancelled during reconciliation after subscription, customer, or product became ineligible';
        item.cancellationSource = CANCELLATION_SOURCES.RECONCILIATION_INELIGIBLE;
        item.cancelledByExceptionId = null;
        item.cancelledByExceptionType = null;
      }
      item.deliveredAt = new Date();
      item.deliveredBy = new mongoose.Types.ObjectId(
        String(params.actorUserId)
      );
      item.version += 1;
      item.updatedBy = new mongoose.Types.ObjectId(String(params.actorUserId));
      await item.save(params.session ? { session: params.session } : undefined);

      affectedStopIds.add(String(item.deliveryStopId));
      cancelledPendingItemsCount += 1;

      await DeliveryEventModel.create(
        [
          {
            shopId: params.shopId,
            deliveryStopId: item.deliveryStopId,
            deliveryItemId: item._id,
            customerId: item.customerId,
            actorUserId: params.actorUserId,
            actorRole: params.actorRole,
            eventType: DELIVERY_EVENT_TYPES.DELIVERY_RECONCILED,
            businessDate: params.targetDate,
            previousValues,
            newValues: {
              status: item.status,
              deliveredQuantityBase: 0,
              actualAmountPaise: 0,
              cancellationSource: item.cancellationSource,
              cancelledByExceptionId: item.cancelledByExceptionId
                ? String(item.cancelledByExceptionId)
                : null,
              cancelledByExceptionType: item.cancelledByExceptionType ?? null,
            },
            reason: item.completionReason,
            operationId: params.idempotencyKey?.trim() || null,
          },
        ],
        params.session ? { session: params.session } : undefined
      );
      continue;
    }

    const changed =
      item.scheduledQuantityBase !== eligible.scheduledQuantityBase ||
      (item.regularScheduledQuantityBase ?? null) !==
        eligible.regularScheduledQuantityBase ||
      String(item.quantityOverrideExceptionId ?? '') !==
        String(eligible.quantityOverrideExceptionId ?? '') ||
      String(item.subscriptionRevisionId ?? '') !==
        String(eligible.subscriptionRevisionId ?? '') ||
      String(item.productPriceId ?? '') !==
        String(eligible.productPriceId ?? '') ||
      item.pricingModeSnapshot !== eligible.pricingModeSnapshot ||
      (item.pricePaiseSnapshot ?? null) !== eligible.pricePaiseSnapshot ||
      item.rateStatus !== eligible.rateStatus ||
      (item.estimatedAmountPaise ?? null) !== eligible.estimatedAmountPaise ||
      item.productNameSnapshot !== eligible.productNameSnapshot;

    if (eligible.rateStatus === DELIVERY_RATE_STATUS.RATE_UNAVAILABLE) {
      unresolvedRateItemsCount += 1;
    }

    if (changed) {
      const overrideChanged =
        String(item.quantityOverrideExceptionId ?? '') !==
          String(eligible.quantityOverrideExceptionId ?? '') ||
        (item.regularScheduledQuantityBase ?? null) !==
          eligible.regularScheduledQuantityBase;

      const previousValues = {
        scheduledQuantityBase: item.scheduledQuantityBase,
        regularScheduledQuantityBase:
          item.regularScheduledQuantityBase ?? null,
        quantityOverrideExceptionId: item.quantityOverrideExceptionId
          ? String(item.quantityOverrideExceptionId)
          : null,
        subscriptionRevisionId: item.subscriptionRevisionId
          ? String(item.subscriptionRevisionId)
          : null,
        productPriceId: item.productPriceId ? String(item.productPriceId) : null,
        pricingModeSnapshot: item.pricingModeSnapshot,
        pricePaiseSnapshot: item.pricePaiseSnapshot ?? null,
        rateStatus: item.rateStatus,
        estimatedAmountPaise: item.estimatedAmountPaise ?? null,
      };

      item.subscriptionRevisionId = eligible.subscriptionRevisionId;
      item.productPriceId = eligible.productPriceId;
      item.productNameSnapshot = eligible.productNameSnapshot;
      item.scheduledQuantityBase = eligible.scheduledQuantityBase;
      item.regularScheduledQuantityBase = eligible.regularScheduledQuantityBase;
      item.quantityOverrideExceptionId = eligible.quantityOverrideExceptionId;
      item.pricingModeSnapshot = eligible.pricingModeSnapshot;
      item.pricePaiseSnapshot = eligible.pricePaiseSnapshot;
      item.pricingQuantityBaseSnapshot = eligible.pricingQuantityBaseSnapshot;
      item.rateStatus = eligible.rateStatus;
      item.estimatedAmountPaise = eligible.estimatedAmountPaise;
      item.version += 1;
      item.updatedBy = new mongoose.Types.ObjectId(String(params.actorUserId));
      await item.save(params.session ? { session: params.session } : undefined);

      updatedPendingItemsCount += 1;

      await DeliveryEventModel.create(
        [
          {
            shopId: params.shopId,
            deliveryStopId: item.deliveryStopId,
            deliveryItemId: item._id,
            customerId: item.customerId,
            actorUserId: params.actorUserId,
            actorRole: params.actorRole,
            eventType: overrideChanged
              ? DELIVERY_EVENT_TYPES.TEMPORARY_OVERRIDE_APPLIED
              : DELIVERY_EVENT_TYPES.DELIVERY_RECONCILED,
            businessDate: params.targetDate,
            previousValues,
            newValues: {
              scheduledQuantityBase: item.scheduledQuantityBase,
              regularScheduledQuantityBase:
                item.regularScheduledQuantityBase ?? null,
              quantityOverrideExceptionId: item.quantityOverrideExceptionId
                ? String(item.quantityOverrideExceptionId)
                : null,
              subscriptionRevisionId: item.subscriptionRevisionId
                ? String(item.subscriptionRevisionId)
                : null,
              productPriceId: item.productPriceId
                ? String(item.productPriceId)
                : null,
              pricingModeSnapshot: item.pricingModeSnapshot,
              pricePaiseSnapshot: item.pricePaiseSnapshot ?? null,
              rateStatus: item.rateStatus,
              estimatedAmountPaise: item.estimatedAmountPaise ?? null,
            },
            reason:
              params.reason?.trim() ||
              'Pending delivery item synced with updated subscription/exception/rate',
            operationId: params.idempotencyKey?.trim() || null,
          },
        ],
        params.session ? { session: params.session } : undefined
      );
    }
  }

  // 2. Add any newly eligible recurring or planned-extra items
  const existingKeys = new Set(existingItems.map((i) => i.occurrenceKey));
  for (const occ of occurrences) {
    if (existingKeys.has(occ.occurrenceKey)) continue;

    const custShiftKey = `${String(occ.customer._id)}:${occ.deliveryShift}`;
    const cov = occ.coverage;
    let stop = stopByCustShift.get(custShiftKey);
    if (!stop) {
      const createdStops = await DeliveryStopModel.create(
        [
          {
            shopId: params.shopId,
            customerId: occ.customer._id,
            deliveryDate: params.targetDate,
            deliveryShift: occ.deliveryShift,
            assignedEmployeeId: cov.effectiveEmployeeId
              ? new mongoose.Types.ObjectId(cov.effectiveEmployeeId)
              : null,
            temporaryAssignmentId: cov.temporaryAssignmentId
              ? new mongoose.Types.ObjectId(cov.temporaryAssignmentId)
              : null,
            originalAssignedEmployeeId: cov.originalEmployeeId
              ? new mongoose.Types.ObjectId(cov.originalEmployeeId)
              : null,
            isTemporaryCoverage: cov.isTemporaryCoverage,
            routeId: occ.customer.routeId ?? null,
            deliverySequence: occ.customer.deliverySequence ?? null,
            customerNameSnapshot: occ.customer.fullName,
            customerMobileSnapshot: occ.customer.mobile,
            deliveryAddressSnapshot: formatCustomerDeliveryAddress(occ.customer),
            deliveryInstructionsSnapshot:
              occ.customer.deliveryInstructions ?? null,
            status: DELIVERY_STOP_STATUS.PENDING,
            version: 1,
            generatedAt: new Date(),
          },
        ],
        params.session ? { session: params.session } : undefined
      );
      stop = Array.isArray(createdStops) ? createdStops[0] : createdStops;
      stopByCustShift.set(custShiftKey, stop);
      stopMap.set(String(stop._id), stop);
    } else if (
      resolveFulfilmentMode(stop.fulfilmentMode) ===
        FULFILMENT_MODES.STORE_PICKUP &&
      !stop.hasMixedFulfilment
    ) {
      const upgraded = await DeliveryStopModel.findOneAndUpdate(
        { _id: stop._id, shopId: params.shopId },
        {
          $set: {
            hasMixedFulfilment: true,
            assignedEmployeeId: cov.effectiveEmployeeId
              ? new mongoose.Types.ObjectId(cov.effectiveEmployeeId)
              : stop.assignedEmployeeId ?? null,
            temporaryAssignmentId: cov.temporaryAssignmentId
              ? new mongoose.Types.ObjectId(cov.temporaryAssignmentId)
              : stop.temporaryAssignmentId ?? null,
            originalAssignedEmployeeId: cov.originalEmployeeId
              ? new mongoose.Types.ObjectId(cov.originalEmployeeId)
              : stop.originalAssignedEmployeeId ?? null,
            isTemporaryCoverage: Boolean(cov.isTemporaryCoverage),
            routeId: occ.customer.routeId ?? stop.routeId ?? null,
            deliverySequence:
              occ.customer.deliverySequence ?? stop.deliverySequence ?? null,
            deliveryAddressSnapshot:
              formatCustomerDeliveryAddress(occ.customer) ||
              stop.deliveryAddressSnapshot,
          },
          $inc: { version: 1 },
        },
        { new: true, session: params.session ?? undefined }
      );
      if (upgraded) {
        stop = upgraded;
        stopByCustShift.set(custShiftKey, stop);
        stopMap.set(String(stop._id), stop);
      }
    }

    const createdItems = await DeliveryItemModel.create(
      [
        {
          shopId: params.shopId,
          deliveryStopId: stop._id,
          customerId: occ.customer._id,
          deliveryDate: params.targetDate,
          deliveryShift: occ.deliveryShift,
          productId: occ.productId,
          customerSubscriptionId: occ.subscriptionId,
          subscriptionRevisionId: occ.subscriptionRevisionId,
          productPriceId: occ.productPriceId,
          plannedExceptionId: occ.plannedExceptionId,
          quantityOverrideExceptionId: occ.quantityOverrideExceptionId,
          regularScheduledQuantityBase: occ.regularScheduledQuantityBase,
          sourceType: occ.sourceType,
          occurrenceKey: occ.occurrenceKey,
          operationId: params.idempotencyKey?.trim() || null,
          productNameSnapshot: occ.productNameSnapshot,
          baseUnitSnapshot: occ.baseUnitSnapshot,
          displayUnitSnapshot: occ.displayUnitSnapshot,
          scheduledQuantityBase: occ.scheduledQuantityBase,
          deliveredQuantityBase: 0,
          pricingModeSnapshot: occ.pricingModeSnapshot,
          pricePaiseSnapshot: occ.pricePaiseSnapshot,
          pricingQuantityBaseSnapshot: occ.pricingQuantityBaseSnapshot,
          rateStatus: occ.rateStatus,
          estimatedAmountPaise: occ.estimatedAmountPaise,
          actualAmountPaise: 0,
          status: DELIVERY_ITEM_STATUS.PENDING,
          version: 1,
          createdBy: params.actorUserId,
          updatedBy: params.actorUserId,
        },
      ],
      params.session ? { session: params.session } : undefined
    );
    const createdItem = Array.isArray(createdItems)
      ? createdItems[0]
      : createdItems;
    addedItemsCount += 1;
    if (occ.rateStatus === DELIVERY_RATE_STATUS.RATE_UNAVAILABLE) {
      unresolvedRateItemsCount += 1;
    }
    affectedStopIds.add(String(stop._id));

    await DeliveryEventModel.create(
      [
        {
          shopId: params.shopId,
          deliveryStopId: stop._id,
          deliveryItemId: createdItem._id,
          customerId: occ.customer._id,
          actorUserId: params.actorUserId,
          actorRole: params.actorRole,
          eventType:
            occ.sourceType === DELIVERY_ITEM_SOURCE_TYPES.EXTRA_ORDER
              ? DELIVERY_EVENT_TYPES.PLANNED_EXTRA_GENERATED
              : DELIVERY_EVENT_TYPES.DELIVERY_RECONCILED,
          businessDate: params.targetDate,
          previousValues: null,
          newValues: {
            sourceType: createdItem.sourceType,
            productName: createdItem.productNameSnapshot,
            scheduledQuantityBase: createdItem.scheduledQuantityBase,
            estimatedAmountPaise: createdItem.estimatedAmountPaise,
          },
          reason:
            params.reason?.trim() ||
            (occ.sourceType === DELIVERY_ITEM_SOURCE_TYPES.EXTRA_ORDER
              ? 'Added planned extra requirement during reconciliation'
              : 'Added newly eligible subscription during reconciliation'),
          operationId: params.idempotencyKey?.trim() || null,
        },
      ],
      params.session ? { session: params.session } : undefined
    );
  }

  // 3. Optionally sync assignments (evaluating employee leave + temporary replacements)
  if (params.syncPendingAssignments && existingStops.length > 0) {
    const custIds = Array.from(
      new Set(existingStops.map((s) => String(s.customerId)))
    ).map((id) => new mongoose.Types.ObjectId(id));
    const custDocs = await CustomerModel.find({
      shopId: params.shopId,
      _id: { $in: custIds },
    })
      .session(params.session ?? null)
      .lean();
    const custDocMap = new Map(custDocs.map((c) => [String(c._id), c]));

    const leaves = await EmployeeLeaveModel.find({
      shopId: params.shopId,
      status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
      startDate: { $lte: params.targetDate },
      endDateInclusive: { $gte: params.targetDate },
    })
      .session(params.session ?? null)
      .lean();

    const tempAssignments = await TemporaryDeliveryAssignmentModel.find({
      shopId: params.shopId,
      status: TEMPORARY_ASSIGNMENT_STATUS.ACTIVE,
      startDate: { $lte: params.targetDate },
      endDateInclusive: { $gte: params.targetDate },
    })
      .session(params.session ?? null)
      .lean();

    const activeEmps = await EmployeeProfileModel.find({
      shopId: params.shopId,
      status: EMPLOYEE_PROFILE_STATUS.ACTIVE,
    })
      .select('_id')
      .session(params.session ?? null)
      .lean();
    const activeEmpIdSet = new Set(activeEmps.map((e) => String(e._id)));

    for (const stop of existingStops) {
      const canReassignStop =
        stop.status === DELIVERY_STOP_STATUS.PENDING ||
        (Boolean(params.syncPartiallyCompletedAssignments) &&
          stop.status === DELIVERY_STOP_STATUS.PARTIALLY_COMPLETED);

      if (!canReassignStop) continue;

      const cust = custDocMap.get(String(stop.customerId));
      if (!cust) continue;

      const cachedCov = coverageByCustShift.get(
        `${String(stop.customerId)}:${stop.deliveryShift}`
      );
      const cov =
        cachedCov ??
        resolveEmployeeAssignmentForDate({
          customer: cust,
          dateStr: params.targetDate,
          shift: stop.deliveryShift,
          leaves,
          temporaryAssignments: tempAssignments,
          activeEmployeeIdSet: activeEmpIdSet,
        });

      const nextEmp = cov.effectiveEmployeeId
        ? new mongoose.Types.ObjectId(cov.effectiveEmployeeId)
        : null;
      const nextTempAssignId = cov.temporaryAssignmentId
        ? new mongoose.Types.ObjectId(cov.temporaryAssignmentId)
        : null;
      const nextOrigEmp = cov.originalEmployeeId
        ? new mongoose.Types.ObjectId(cov.originalEmployeeId)
        : null;
      const nextIsTemp = cov.isTemporaryCoverage;
      const nextRoute = cust.routeId ?? null;
      const nextSeq = cust.deliverySequence ?? null;

      if (
        String(stop.assignedEmployeeId ?? '') !== String(nextEmp ?? '') ||
        String(stop.temporaryAssignmentId ?? '') !==
          String(nextTempAssignId ?? '') ||
        Boolean(stop.isTemporaryCoverage) !== nextIsTemp ||
        String(stop.routeId ?? '') !== String(nextRoute ?? '') ||
        (stop.deliverySequence ?? null) !== nextSeq
      ) {
        const previousValues = {
          assignedEmployeeId: stop.assignedEmployeeId
            ? String(stop.assignedEmployeeId)
            : null,
          temporaryAssignmentId: stop.temporaryAssignmentId
            ? String(stop.temporaryAssignmentId)
            : null,
          isTemporaryCoverage: Boolean(stop.isTemporaryCoverage),
          routeId: stop.routeId ? String(stop.routeId) : null,
          deliverySequence: stop.deliverySequence ?? null,
        };
        stop.assignedEmployeeId = nextEmp;
        stop.temporaryAssignmentId = nextTempAssignId;
        stop.originalAssignedEmployeeId = nextOrigEmp;
        stop.isTemporaryCoverage = nextIsTemp;
        stop.routeId = nextRoute;
        stop.deliverySequence = nextSeq;
        stop.version += 1;
        await stop.save(params.session ? { session: params.session } : undefined);
        updatedStopAssignmentsCount += 1;

        await DeliveryEventModel.create(
          [
            {
              shopId: params.shopId,
              deliveryStopId: stop._id,
              deliveryItemId: null,
              customerId: stop.customerId,
              actorUserId: params.actorUserId,
              actorRole: params.actorRole,
              eventType: nextIsTemp
                ? DELIVERY_EVENT_TYPES.TEMPORARY_COVERAGE_APPLIED
                : DELIVERY_EVENT_TYPES.DELIVERY_RECONCILED,
              businessDate: params.targetDate,
              previousValues,
              newValues: {
                assignedEmployeeId: nextEmp ? String(nextEmp) : null,
                temporaryAssignmentId: nextTempAssignId
                  ? String(nextTempAssignId)
                  : null,
                isTemporaryCoverage: nextIsTemp,
                routeId: nextRoute ? String(nextRoute) : null,
                deliverySequence: nextSeq,
              },
              reason:
                params.reason?.trim() ||
                (nextIsTemp
                  ? 'Assigned temporary coverage due to employee leave'
                  : 'Synced stop assignment with customer profile / leave state'),
              operationId: params.idempotencyKey?.trim() || null,
            },
          ],
          params.session ? { session: params.session } : undefined
        );
      }
    }
  }

  // 4. Recompute derived status for every stop with modified/added items
  for (const stopId of affectedStopIds) {
    const stop = stopMap.get(stopId);
    if (!stop) continue;
    const stopItems = await DeliveryItemModel.find({
      shopId: params.shopId,
      deliveryStopId: stop._id,
    })
      .select('status')
      .session(params.session ?? null)
      .lean();
    const derivedStatus = deriveDeliveryStopStatus(
      stopItems.map((i) => i.status)
    );
    const completionMeta = computeStopCompletionMetadata(
      derivedStatus,
      params.actorUserId
    );
    stop.status = derivedStatus;
    stop.completedAt = completionMeta.completedAt;
    stop.completedBy = completionMeta.completedBy
      ? new mongoose.Types.ObjectId(String(completionMeta.completedBy))
      : null;
    stop.version += 1;
    await stop.save(params.session ? { session: params.session } : undefined);
  }

  return {
    date: params.targetDate,
    shift: params.shift,
    addedItemsCount,
    updatedPendingItemsCount,
    cancelledPendingItemsCount,
    restoredPendingItemsCount,
    updatedStopAssignmentsCount,
    preservedCompletedItemsCount,
    unresolvedRateItemsCount,
  };
}

export async function reconcileDailyDeliveries(params: {
  shopId: Types.ObjectId | string;
  actorUserId: Types.ObjectId | string;
  actorRole: UserRole;
  date?: string;
  shift?: 'ALL' | SubscriptionDeliveryShift;
  syncPendingAssignments?: boolean;
  reason?: string;
  idempotencyKey?: string;
}): Promise<ReconcileDeliveriesResult> {
  const todayIst = getIstBusinessDateString();
  const targetDate = params.date?.trim() || todayIst;
  const shift = params.shift ?? 'ALL';

  if (!isValidBusinessDateString(targetDate)) {
    throw new AppError(
      400,
      'INVALID_DELIVERY_DATE',
      'Delivery date must be a valid YYYY-MM-DD business date.'
    );
  }
  if (targetDate > todayIst) {
    throw new AppError(
      400,
      'FUTURE_DELIVERY_GENERATION_NOT_ALLOWED',
      'Future delivery dates cannot be reconciled.'
    );
  }
  if (
    targetDate < todayIst &&
    (!params.reason?.trim() || params.reason.trim().length < 3)
  ) {
    throw new AppError(
      400,
      'REASON_REQUIRED',
      'Reconciling historical delivery records requires a reason of at least 3 characters.'
    );
  }

  const syncPendingAssignments = params.syncPendingAssignments !== false;
  const payload = {
    date: targetDate,
    shift,
    syncPendingAssignments,
    reason: params.reason?.trim() || null,
  };

  return runCapacityTransaction(async (session) => {
    const replay = await checkIdempotentReplay<ReconcileDeliveriesResult>({
      shopId: params.shopId,
      actorUserId: params.actorUserId,
      operationType: 'SHOP_RECONCILE_DELIVERIES',
      idempotencyKey: params.idempotencyKey,
      payload,
      session,
    });
    if (replay.replayed) {
      return replay.response;
    }

    await assertShopModuleEntitlement({
      shopId: params.shopId,
      module: PLATFORM_MODULES.DELIVERY,
      session,
    });

    const result = await reconcileDailyDeliveriesInSession({
      shopId: params.shopId,
      actorUserId: params.actorUserId,
      actorRole: params.actorRole,
      targetDate,
      todayIst,
      shift,
      syncPendingAssignments,
      reason: params.reason,
      idempotencyKey: params.idempotencyKey,
      session,
    });

    await saveIdempotentResponse({
      shopId: params.shopId,
      actorUserId: params.actorUserId,
      operationType: 'SHOP_RECONCILE_DELIVERIES',
      idempotencyKey: params.idempotencyKey,
      payload,
      payloadHash: replay.payloadHash,
      responseBody: result as unknown as Record<string, unknown>,
      session,
    });

    return result;
  });
}
