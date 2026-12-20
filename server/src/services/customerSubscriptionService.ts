import mongoose, { type ClientSession, type Types } from 'mongoose';
import {
  CUSTOMER_STATUS,
  CUSTOMER_SUBSCRIPTION_STATUS,
  FULFILMENT_MODES,
  MAX_PRODUCT_PRICE_PAISE,
  PLATFORM_MODULES,
  PRODUCT_PRICE_STATUS,
  PRODUCT_STATUS,
  SUBSCRIPTION_DELIVERY_SHIFTS,
  SUBSCRIPTION_FULFILMENT_MODES,
  SUBSCRIPTION_PRICING_MODES,
  type CustomerSubscriptionStatus,
  type SubscriptionDeliveryShift,
  type SubscriptionFrequency,
  type SubscriptionFulfilmentMode,
  type SubscriptionPricingMode,
  type WeekdayName,
} from '../constants/domain.ts';
import { env } from '../config/env.ts';
import { AuditLogModel } from '../models/AuditLog.ts';
import { CustomerModel } from '../models/Customer.ts';
import { CustomerSubscriptionModel } from '../models/CustomerSubscription.ts';
import { CustomerSubscriptionRevisionModel } from '../models/CustomerSubscriptionRevision.ts';
import { DeliveryRouteModel } from '../models/DeliveryRoute.ts';
import { EmployeeProfileModel } from '../models/EmployeeProfile.ts';
import { ProductModel } from '../models/Product.ts';
import { ProductPriceModel } from '../models/ProductPrice.ts';
import { ShopModel } from '../models/Shop.ts';
import {
  isStorePickupRequiringMode,
  normalizeSubscriptionFulfilmentMode,
  validateHybridFulfilmentSchedule,
  type HybridFulfilmentSchedule,
} from '../utils/fulfilmentResolver.ts';
import { isStorePickupSubscriptionActivationAllowed } from '../utils/pickupMath.ts';
import {
  getIstBusinessDateString,
  getMonthCalendarRange,
  isValidBusinessDateString,
} from '../utils/dateTime.ts';
import { AppError } from '../utils/errors.ts';
import { escapeRegex } from '../utils/sanitize.ts';
import {
  calculateLineAmountPaise,
  doesRecurrenceMatchDate,
  findRevisionCoveringDate,
  resolveEffectiveProductPrice,
  validateFrequencyConfiguration,
  validateQuantityBaseForProduct,
} from '../utils/scheduleMath.ts';
import { recordAuditLog } from './auditService.ts';
import {
  assertHybridModuleEntitlements,
  assertShopModuleEntitlement,
} from './moduleEntitlementService.ts';
import {
  allocateSubscriptionCode,
  runCapacityTransaction,
} from './shopCounterService.ts';

async function lockCustomerForSubscriptionMutation(
  shopId: Types.ObjectId | string,
  customerId: Types.ObjectId | string,
  session?: ClientSession
) {
  const existingCustomer = await CustomerModel.findOne({
    _id: customerId,
    shopId,
  }).session(session ?? null);
  if (!existingCustomer) {
    return null;
  }

  const nextVersion =
    typeof existingCustomer.subscriptionVersion === 'number' &&
    Number.isFinite(existingCustomer.subscriptionVersion) &&
    existingCustomer.subscriptionVersion >= 0
      ? Math.trunc(existingCustomer.subscriptionVersion) + 1
      : 1;

  return CustomerModel.findOneAndUpdate(
    { _id: customerId, shopId },
    { $set: { subscriptionVersion: nextVersion } },
    { new: true, session: session ?? undefined }
  );
}

function dateRangesOverlap(
  aStart: string,
  aEndExcl: string | null | undefined,
  bStart: string,
  bEndExcl: string | null | undefined
): boolean {
  if (aEndExcl && aEndExcl <= bStart) return false;
  if (bEndExcl && bEndExcl <= aStart) return false;
  return true;
}

function validatePricingConfig(input: {
  pricingMode: SubscriptionPricingMode;
  fixedPricePaise?: number | null;
  productPricingQuantityBase: number;
}): {
  fixedPricePaise: number | null;
  fixedPricingQuantityBase: number | null;
} {
  if (input.pricingMode === SUBSCRIPTION_PRICING_MODES.STANDARD_RATE) {
    return {
      fixedPricePaise: null,
      fixedPricingQuantityBase: null,
    };
  }

  const fixed = input.fixedPricePaise;
  if (
    fixed === undefined ||
    fixed === null ||
    !Number.isSafeInteger(fixed) ||
    fixed < 1 ||
    fixed > MAX_PRODUCT_PRICE_PAISE
  ) {
    throw new AppError(
      400,
      'INVALID_CUSTOM_PRICE',
      'Customer-specific fixed rate must be a positive integer in paise.'
    );
  }

  return {
    fixedPricePaise: fixed,
    fixedPricingQuantityBase: input.productPricingQuantityBase,
  };
}

function computeSubscriptionMonthEstimate(params: {
  revisions: Array<{
    revisionNumber: number;
    effectiveFromDate: string;
    effectiveToDateExclusive?: string | null;
    lifecycleStatus: CustomerSubscriptionStatus;
    quantityBase: number;
    frequency: SubscriptionFrequency;
    selectedWeekdays: WeekdayName[];
    intervalDays?: number | null;
    recurrenceAnchorDate: string;
    deliveryShift: SubscriptionDeliveryShift;
    pricingMode: SubscriptionPricingMode;
    fixedPricePaise?: number | null;
    fixedPricingQuantityBase?: number | null;
  }>;
  productPrices: Array<{
    pricePaise: number;
    pricingQuantityBase: number;
    effectiveFromDate: string;
    effectiveToDateExclusive?: string | null;
    status: 'ACTIVE' | 'CANCELLED';
  }>;
  monthStr: string;
}) {
  const monthRange = getMonthCalendarRange(params.monthStr);
  let scheduledDeliveries = 0;
  let totalExpectedQuantityBase = 0;
  let estimatedMonthlyChargesPaise = 0;
  let missingRateDays = 0;

  for (const dateStr of monthRange.dates) {
    const rev = findRevisionCoveringDate(params.revisions, dateStr);
    if (!rev || rev.lifecycleStatus !== CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE) {
      continue;
    }
    if (!doesRecurrenceMatchDate(rev, dateStr)) {
      continue;
    }

    scheduledDeliveries += 1;
    totalExpectedQuantityBase += rev.quantityBase;

    if (rev.pricingMode === SUBSCRIPTION_PRICING_MODES.CUSTOMER_FIXED_RATE) {
      if (rev.fixedPricePaise && rev.fixedPricingQuantityBase) {
        estimatedMonthlyChargesPaise += calculateLineAmountPaise(
          rev.quantityBase,
          rev.fixedPricePaise,
          rev.fixedPricingQuantityBase
        );
      } else {
        missingRateDays += 1;
      }
    } else {
      const rate = resolveEffectiveProductPrice(params.productPrices, dateStr);
      if (rate) {
        estimatedMonthlyChargesPaise += calculateLineAmountPaise(
          rev.quantityBase,
          rate.pricePaise,
          rate.pricingQuantityBase
        );
      } else {
        missingRateDays += 1;
      }
    }
  }

  return {
    month: params.monthStr,
    daysInMonth: monthRange.daysInMonth,
    scheduledDeliveries,
    totalExpectedQuantityBase,
    estimatedMonthlyChargesPaise:
      missingRateDays > 0 && scheduledDeliveries === missingRateDays
        ? null
        : estimatedMonthlyChargesPaise,
    hasMissingRates: missingRateDays > 0,
    missingRateDays,
  };
}

export async function listCustomerSubscriptions(
  shopId: Types.ObjectId | string,
  customerId: string,
  options?: { month?: string }
) {
  const customer = await CustomerModel.findOne({ _id: customerId, shopId }).lean();
  if (!customer) {
    throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer not found.');
  }

  const subscriptions = await CustomerSubscriptionModel.find({
    shopId,
    customerId: customer._id,
  })
    .sort({ status: 1, subscriptionCode: 1 })
    .lean();

  if (subscriptions.length === 0) {
    return {
      customer,
      items: [],
    };
  }

  const subIds = subscriptions.map((s) => s._id);
  const productIds = Array.from(
    new Set(subscriptions.map((s) => String(s.productId)))
  ).map((id) => new mongoose.Types.ObjectId(id));

  const [revisions, products, prices] = await Promise.all([
    CustomerSubscriptionRevisionModel.find({
      shopId,
      subscriptionId: { $in: subIds },
    })
      .sort({ revisionNumber: 1 })
      .lean(),
    ProductModel.find({ shopId, _id: { $in: productIds } }).lean(),
    ProductPriceModel.find({
      shopId,
      productId: { $in: productIds },
      status: 'ACTIVE',
    })
      .sort({ effectiveFromDate: 1 })
      .lean(),
  ]);

  const productMap = new Map(products.map((p) => [String(p._id), p]));
  const revisionsBySub = new Map<string, typeof revisions>();
  for (const r of revisions) {
    const k = String(r.subscriptionId);
    const list = revisionsBySub.get(k) ?? [];
    list.push(r);
    revisionsBySub.set(k, list);
  }
  const pricesByProduct = new Map<string, typeof prices>();
  for (const p of prices) {
    const k = String(p.productId);
    const list = pricesByProduct.get(k) ?? [];
    list.push(p);
    pricesByProduct.set(k, list);
  }

  const todayIst = getIstBusinessDateString();
  const targetMonth = options?.month?.trim() || todayIst.slice(0, 7);

  const items = subscriptions.map((sub) => {
    const subRevs = revisionsBySub.get(String(sub._id)) ?? [];
    const currentRevision =
      findRevisionCoveringDate(subRevs, todayIst) ??
      subRevs[subRevs.length - 1] ??
      null;
    const firstRevision = subRevs[0] ?? null;
    const product = productMap.get(String(sub.productId)) ?? null;
    const prodPrices = pricesByProduct.get(String(sub.productId)) ?? [];
    const currentProductRate = resolveEffectiveProductPrice(prodPrices, todayIst);

    const monthEstimate = computeSubscriptionMonthEstimate({
      revisions: subRevs,
      productPrices: prodPrices,
      monthStr: targetMonth,
    });

    const effectiveRate =
      currentRevision?.pricingMode ===
      SUBSCRIPTION_PRICING_MODES.CUSTOMER_FIXED_RATE
        ? currentRevision.fixedPricePaise &&
          currentRevision.fixedPricingQuantityBase
          ? {
              pricePaise: currentRevision.fixedPricePaise,
              pricingQuantityBase: currentRevision.fixedPricingQuantityBase,
              source: 'CUSTOMER_FIXED_RATE' as const,
            }
          : null
        : currentProductRate
        ? {
            pricePaise: currentProductRate.pricePaise,
            pricingQuantityBase: currentProductRate.pricingQuantityBase,
            source: 'STANDARD_RATE' as const,
          }
        : null;

    return {
      ...sub,
      product,
      initialStartDate: firstRevision?.effectiveFromDate ?? null,
      currentRevision,
      effectiveRate,
      monthEstimate,
    };
  });

  return {
    customer,
    items,
  };
}

export async function listShopCustomerSubscriptions(
  shopId: Types.ObjectId | string,
  query: {
    search?: string;
    customerId?: string;
    productId?: string;
    employeeId?: string;
    routeId?: string;
    shift?: 'ALL' | SubscriptionDeliveryShift;
    frequency?: 'ALL' | SubscriptionFrequency;
    status?: 'ALL' | CustomerSubscriptionStatus;
    page?: number;
    limit?: number;
  }
) {
  const customerFilter: Record<string, unknown> = { shopId };
  if (query.customerId) {
    customerFilter._id = query.customerId;
  }
  if (query.employeeId) {
    customerFilter.assignedEmployeeId = query.employeeId;
  }
  if (query.routeId) {
    customerFilter.routeId = query.routeId;
  }
  if (query.search && query.search.trim()) {
    const safeRegex = new RegExp(escapeRegex(query.search.trim()), 'i');
    customerFilter.$or = [
      { fullName: safeRegex },
      { customerCode: safeRegex },
      { mobile: safeRegex },
    ];
  }

  const matchedCustomers = await CustomerModel.find(customerFilter)
    .select(
      '_id customerCode fullName mobile status assignedEmployeeId routeId preferredShift'
    )
    .lean();

  if (matchedCustomers.length === 0) {
    return {
      items: [],
      pagination: { page: 1, limit: query.limit ?? 30, total: 0, totalPages: 1 },
    };
  }

  const subFilter: Record<string, unknown> = {
    shopId,
    customerId: { $in: matchedCustomers.map((c) => c._id) },
  };
  if (query.productId) subFilter.productId = query.productId;
  if (query.shift && query.shift !== 'ALL') subFilter.deliveryShift = query.shift;
  if (query.status && query.status !== 'ALL') subFilter.status = query.status;

  const allSubs = await CustomerSubscriptionModel.find(subFilter)
    .sort({ status: 1, subscriptionCode: 1 })
    .lean();

  if (allSubs.length === 0) {
    return {
      items: [],
      pagination: { page: 1, limit: query.limit ?? 30, total: 0, totalPages: 1 },
    };
  }

  const subIds = allSubs.map((s) => s._id);
  const productIds = Array.from(
    new Set(allSubs.map((s) => String(s.productId)))
  ).map((id) => new mongoose.Types.ObjectId(id));

  const [revisions, products, prices, employees, routes] = await Promise.all([
    CustomerSubscriptionRevisionModel.find({
      shopId,
      subscriptionId: { $in: subIds },
    })
      .sort({ revisionNumber: 1 })
      .lean(),
    ProductModel.find({ shopId, _id: { $in: productIds } }).lean(),
    ProductPriceModel.find({
      shopId,
      productId: { $in: productIds },
      status: 'ACTIVE',
    })
      .sort({ effectiveFromDate: 1 })
      .lean(),
    EmployeeProfileModel.find({ shopId })
      .select('_id employeeCode fullName status')
      .lean(),
    DeliveryRouteModel.find({ shopId })
      .select('_id routeCode routeName locality')
      .lean(),
  ]);

  const customerMap = new Map(matchedCustomers.map((c) => [String(c._id), c]));
  const productMap = new Map(products.map((p) => [String(p._id), p]));
  const employeeMap = new Map(employees.map((e) => [String(e._id), e]));
  const routeMap = new Map(routes.map((r) => [String(r._id), r]));
  const revisionsBySub = new Map<string, typeof revisions>();
  for (const r of revisions) {
    const k = String(r.subscriptionId);
    const list = revisionsBySub.get(k) ?? [];
    list.push(r);
    revisionsBySub.set(k, list);
  }
  const pricesByProduct = new Map<string, typeof prices>();
  for (const p of prices) {
    const k = String(p.productId);
    const list = pricesByProduct.get(k) ?? [];
    list.push(p);
    pricesByProduct.set(k, list);
  }

  const todayIst = getIstBusinessDateString();
  const targetMonth = todayIst.slice(0, 7);

  let enriched = allSubs.map((sub) => {
    const subRevs = revisionsBySub.get(String(sub._id)) ?? [];
    const currentRevision =
      findRevisionCoveringDate(subRevs, todayIst) ??
      subRevs[subRevs.length - 1] ??
      null;
    const customer = customerMap.get(String(sub.customerId)) ?? null;
    const product = productMap.get(String(sub.productId)) ?? null;
    const prodPrices = pricesByProduct.get(String(sub.productId)) ?? [];
    const currentProductRate = resolveEffectiveProductPrice(prodPrices, todayIst);
    const monthEstimate = computeSubscriptionMonthEstimate({
      revisions: subRevs,
      productPrices: prodPrices,
      monthStr: targetMonth,
    });

    const effectiveRate =
      currentRevision?.pricingMode ===
      SUBSCRIPTION_PRICING_MODES.CUSTOMER_FIXED_RATE
        ? currentRevision.fixedPricePaise &&
          currentRevision.fixedPricingQuantityBase
          ? {
              pricePaise: currentRevision.fixedPricePaise,
              pricingQuantityBase: currentRevision.fixedPricingQuantityBase,
              source: 'CUSTOMER_FIXED_RATE' as const,
            }
          : null
        : currentProductRate
        ? {
            pricePaise: currentProductRate.pricePaise,
            pricingQuantityBase: currentProductRate.pricingQuantityBase,
            source: 'STANDARD_RATE' as const,
          }
        : null;

    return {
      ...sub,
      customer: customer
        ? {
            ...customer,
            assignedEmployee: customer.assignedEmployeeId
              ? employeeMap.get(String(customer.assignedEmployeeId)) ?? null
              : null,
            route: customer.routeId
              ? routeMap.get(String(customer.routeId)) ?? null
              : null,
          }
        : null,
      product,
      initialStartDate: subRevs[0]?.effectiveFromDate ?? null,
      currentRevision,
      effectiveRate,
      monthEstimate,
    };
  });

  if (query.frequency && query.frequency !== 'ALL') {
    enriched = enriched.filter(
      (item) => item.currentRevision?.frequency === query.frequency
    );
  }

  const total = enriched.length;
  const page = Math.max(1, query.page ?? 1);
  const limit = Math.min(100, Math.max(1, query.limit ?? 30));
  const skip = (page - 1) * limit;
  const paged = enriched.slice(skip, skip + limit);

  return {
    items: paged,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function getCustomerSubscriptionDetail(
  shopId: Types.ObjectId | string,
  subscriptionId: string
) {
  const subscription = await CustomerSubscriptionModel.findOne({
    _id: subscriptionId,
    shopId,
  }).lean();
  if (!subscription) {
    throw new AppError(
      404,
      'SUBSCRIPTION_NOT_FOUND',
      'Customer milk subscription not found.'
    );
  }

  const [customer, product, revisions, prices, auditLogs] = await Promise.all([
    CustomerModel.findOne({ _id: subscription.customerId, shopId })
      .select('_id customerCode fullName mobile status preferredShift')
      .lean(),
    ProductModel.findOne({ _id: subscription.productId, shopId }).lean(),
    CustomerSubscriptionRevisionModel.find({
      shopId,
      subscriptionId: subscription._id,
    })
      .sort({ revisionNumber: 1 })
      .lean(),
    ProductPriceModel.find({
      shopId,
      productId: subscription.productId,
      status: 'ACTIVE',
    })
      .sort({ effectiveFromDate: 1 })
      .lean(),
    AuditLogModel.find({
      shopId,
      entityType: 'CustomerSubscription',
      entityId: String(subscription._id),
    })
      .sort({ createdAt: -1 })
      .limit(100)
      .lean(),
  ]);

  const todayIst = getIstBusinessDateString();
  const currentRevision =
    findRevisionCoveringDate(revisions, todayIst) ??
    revisions[revisions.length - 1] ??
    null;

  return {
    subscription,
    customer,
    product,
    currentRevision,
    revisions,
    currentProductRate: resolveEffectiveProductPrice(prices, todayIst),
    auditLogs,
  };
}

export interface CreateCustomerSubscriptionInput {
  productId: string;
  quantityBase: number;
  frequency: SubscriptionFrequency;
  selectedWeekdays?: WeekdayName[];
  intervalDays?: number | null;
  recurrenceAnchorDate?: string;
  deliveryShift: SubscriptionDeliveryShift;
  fulfilmentMode?: SubscriptionFulfilmentMode;
  hybridFulfilmentSchedule?: HybridFulfilmentSchedule | null;
  pricingMode: SubscriptionPricingMode;
  fixedPricePaise?: number | null;
  startDate?: string;
  endDateExclusive?: string | null;
  notes?: string | null;
  changeReason?: string;
}

export interface PreparedSubscriptionCreationData {
  input: CreateCustomerSubscriptionInput;
  fulfilmentMode: SubscriptionFulfilmentMode;
  hybridFulfilmentSchedule: HybridFulfilmentSchedule | undefined;
  startDate: string;
  endDateExclusive: string | null;
  recurrenceAnchorDate: string;
  freqConfig: {
    selectedWeekdays: WeekdayName[];
    intervalDays: number | null;
  };
}

export async function prepareCustomerSubscriptionCreationData(
  shopId: Types.ObjectId | string,
  input: CreateCustomerSubscriptionInput,
  options?: {
    resolvedEntitlements?: Awaited<ReturnType<typeof assertShopModuleEntitlement>>;
    shopPickupEnabled?: boolean;
  }
): Promise<PreparedSubscriptionCreationData> {
  const fulfilmentMode = normalizeSubscriptionFulfilmentMode(input.fulfilmentMode);
  const hybridFulfilmentSchedule = validateHybridFulfilmentSchedule(
    fulfilmentMode,
    input.hybridFulfilmentSchedule
  );

  if (options?.resolvedEntitlements) {
    if (fulfilmentMode === SUBSCRIPTION_FULFILMENT_MODES.HYBRID) {
      if (!options.resolvedEntitlements.canUseHybrid) {
        await assertHybridModuleEntitlements({ shopId });
      }
    } else if (fulfilmentMode === SUBSCRIPTION_FULFILMENT_MODES.STORE_PICKUP) {
      if (!options.resolvedEntitlements.modules.PICKUP.entitled) {
        await assertShopModuleEntitlement({
          shopId,
          module: PLATFORM_MODULES.PICKUP,
        });
      }
    } else {
      if (!options.resolvedEntitlements.modules.DELIVERY.entitled) {
        await assertShopModuleEntitlement({
          shopId,
          module: PLATFORM_MODULES.DELIVERY,
        });
      }
    }
  } else {
    if (fulfilmentMode === SUBSCRIPTION_FULFILMENT_MODES.HYBRID) {
      await assertHybridModuleEntitlements({ shopId });
    } else if (fulfilmentMode === SUBSCRIPTION_FULFILMENT_MODES.STORE_PICKUP) {
      await assertShopModuleEntitlement({
        shopId,
        module: PLATFORM_MODULES.PICKUP,
      });
    } else {
      await assertShopModuleEntitlement({
        shopId,
        module: PLATFORM_MODULES.DELIVERY,
      });
    }
  }

  if (isStorePickupRequiringMode(fulfilmentMode)) {
    const pickupEnabled =
      options?.shopPickupEnabled !== undefined
        ? options.shopPickupEnabled
        : Boolean(
            (
              await ShopModel.findById(shopId)
                .select('storePickupSettings')
                .lean()
            )?.storePickupSettings?.enabled
          );
    if (
      !isStorePickupSubscriptionActivationAllowed(
        env.enableStorePickupSubscriptions,
        pickupEnabled
      )
    ) {
      throw new AppError(
        409,
        'STORE_PICKUP_ACTIVATION_GATED',
        'Store pickup and hybrid subscription activation is currently disabled. Both the deployment rollout flag and shop pickup settings must be enabled.'
      );
    }
  }

  const todayIst = getIstBusinessDateString();
  const startDate = input.startDate?.trim() || todayIst;
  const endDateExclusive = input.endDateExclusive?.trim() || null;

  if (!isValidBusinessDateString(startDate)) {
    throw new AppError(
      400,
      'INVALID_START_DATE',
      'Subscription start date must be a valid YYYY-MM-DD business date.'
    );
  }
  if (endDateExclusive !== null) {
    if (!isValidBusinessDateString(endDateExclusive)) {
      throw new AppError(
        400,
        'INVALID_END_DATE',
        'Subscription end date must be a valid YYYY-MM-DD business date.'
      );
    }
    if (endDateExclusive <= startDate) {
      throw new AppError(
        400,
        'INVALID_DATE_RANGE',
        'Subscription end date must be strictly after the start date.'
      );
    }
  }

  const recurrenceAnchorDate = input.recurrenceAnchorDate?.trim() || startDate;
  if (!isValidBusinessDateString(recurrenceAnchorDate)) {
    throw new AppError(
      400,
      'INVALID_ANCHOR_DATE',
      'Recurrence anchor date must be a valid YYYY-MM-DD business date.'
    );
  }

  if (
    input.deliveryShift !== SUBSCRIPTION_DELIVERY_SHIFTS.MORNING &&
    input.deliveryShift !== SUBSCRIPTION_DELIVERY_SHIFTS.EVENING
  ) {
    throw new AppError(
      400,
      'INVALID_SUBSCRIPTION_SHIFT',
      'Delivery shift must be either MORNING or EVENING.'
    );
  }

  const freqConfig = validateFrequencyConfiguration({
    frequency: input.frequency,
    selectedWeekdays: input.selectedWeekdays,
    intervalDays: input.intervalDays,
  });

  return {
    input,
    fulfilmentMode,
    hybridFulfilmentSchedule,
    startDate,
    endDateExclusive,
    recurrenceAnchorDate,
    freqConfig,
  };
}

export async function createCustomerSubscriptionWithinSession(params: {
  shopId: Types.ObjectId | string;
  customer: {
    _id: Types.ObjectId;
    customerCode: string;
    status: string;
  };
  actorUserId: Types.ObjectId | string;
  prepared: PreparedSubscriptionCreationData;
  session?: ClientSession;
  skipExistingDbOverlapCheck?: boolean;
}) {
  const { shopId, customer, actorUserId, prepared, session, skipExistingDbOverlapCheck } =
    params;
  const {
    input,
    fulfilmentMode,
    hybridFulfilmentSchedule,
    startDate,
    endDateExclusive,
    recurrenceAnchorDate,
    freqConfig,
  } = prepared;

  if (customer.status === CUSTOMER_STATUS.INACTIVE) {
    throw new AppError(
      400,
      'CUSTOMER_INACTIVE_CANNOT_SUBSCRIBE',
      'Cannot create a new milk subscription for an inactive customer. Reactivate the customer first.'
    );
  }

  const product = await ProductModel.findOne({
    _id: input.productId,
    shopId,
  })
    .session(session ?? null)
    .lean();
  if (!product) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Selected product not found.');
  }
  if (product.status !== PRODUCT_STATUS.ACTIVE) {
    throw new AppError(
      400,
      'INACTIVE_PRODUCT_NOT_ALLOWED',
      'Inactive products cannot be assigned to new customer subscriptions.'
    );
  }
  if (product.availableForSubscriptions === false) {
    throw new AppError(
      400,
      'PRODUCT_NOT_SUBSCRIPTION_ELIGIBLE',
      'This product is configured as POS-only and cannot be assigned to new customer subscriptions.'
    );
  }

  validateQuantityBaseForProduct(input.quantityBase, product);

  const pricingConfig = validatePricingConfig({
    pricingMode: input.pricingMode,
    fixedPricePaise: input.fixedPricePaise,
    productPricingQuantityBase: product.pricingQuantityBase,
  });

  if (!skipExistingDbOverlapCheck) {
    // Check overlapping subscriptions for same (customerId, productId, deliveryShift)
    const sameProductShiftSubs = await CustomerSubscriptionModel.find({
      shopId,
      customerId: customer._id,
      productId: product._id,
      deliveryShift: input.deliveryShift,
    })
      .session(session ?? null)
      .lean();

    for (const existingSub of sameProductShiftSubs) {
      if (
        existingSub.status === CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE ||
        existingSub.status === CUSTOMER_SUBSCRIPTION_STATUS.PAUSED
      ) {
        const revs = await CustomerSubscriptionRevisionModel.find({
          shopId,
          subscriptionId: existingSub._id,
        })
          .session(session ?? null)
          .lean();
        const hasOverlap = revs.some((rev) =>
          dateRangesOverlap(
            startDate,
            endDateExclusive,
            rev.effectiveFromDate,
            rev.effectiveToDateExclusive
          )
        );
        if (hasOverlap || revs.length === 0) {
          throw new AppError(
            409,
            'OVERLAPPING_CUSTOMER_SUBSCRIPTION',
            `This customer already has an active or paused ${input.deliveryShift.toLowerCase()} subscription (${existingSub.subscriptionCode}) for ${product.name} covering an overlapping date range.`
          );
        }
      }
    }
  }

  const subscriptionCode = await allocateSubscriptionCode(shopId, session);
  const createdSubs = await CustomerSubscriptionModel.create(
    [
      {
        shopId,
        customerId: customer._id,
        subscriptionCode,
        productId: product._id,
        deliveryShift: input.deliveryShift,
        fulfilmentMode,
        ...(hybridFulfilmentSchedule !== undefined
          ? { hybridFulfilmentSchedule }
          : {}),
        status: CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE,
        version: 1,
        createdBy: actorUserId,
        updatedBy: actorUserId,
      },
    ],
    session ? { session } : undefined
  );
  const subscription = Array.isArray(createdSubs) ? createdSubs[0] : createdSubs;

  const createdRevs = await CustomerSubscriptionRevisionModel.create(
    [
      {
        subscriptionId: subscription._id,
        shopId,
        customerId: customer._id,
        productId: product._id,
        revisionNumber: 1,
        effectiveFromDate: startDate,
        effectiveToDateExclusive: endDateExclusive,
        lifecycleStatus: CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE,
        quantityBase: input.quantityBase,
        frequency: input.frequency,
        selectedWeekdays: freqConfig.selectedWeekdays,
        intervalDays: freqConfig.intervalDays,
        recurrenceAnchorDate,
        deliveryShift: input.deliveryShift,
        fulfilmentMode,
        ...(hybridFulfilmentSchedule !== undefined
          ? { hybridFulfilmentSchedule }
          : {}),
        pricingMode: input.pricingMode,
        fixedPricePaise: pricingConfig.fixedPricePaise,
        fixedPricingQuantityBase: pricingConfig.fixedPricingQuantityBase,
        notes: input.notes?.trim() || null,
        changeReason: input.changeReason?.trim() || 'Subscription created',
        createdBy: actorUserId,
      },
    ],
    session ? { session } : undefined
  );
  const revision = Array.isArray(createdRevs) ? createdRevs[0] : createdRevs;

  let rateWarning: string | null = null;
  let effectiveRate: {
    pricePaise: number;
    pricingQuantityBase: number;
    source: 'STANDARD_RATE' | 'CUSTOMER_FIXED_RATE';
  } | null = null;

  if (input.pricingMode === SUBSCRIPTION_PRICING_MODES.CUSTOMER_FIXED_RATE) {
    if (pricingConfig.fixedPricePaise && pricingConfig.fixedPricingQuantityBase) {
      effectiveRate = {
        pricePaise: pricingConfig.fixedPricePaise,
        pricingQuantityBase: pricingConfig.fixedPricingQuantityBase,
        source: 'CUSTOMER_FIXED_RATE',
      };
    }
  } else {
    const prices = await ProductPriceModel.find({
      shopId,
      productId: product._id,
      status: PRODUCT_PRICE_STATUS.ACTIVE,
    })
      .session(session ?? null)
      .lean();
    const resolvedPrice = resolveEffectiveProductPrice(prices, startDate);
    if (resolvedPrice) {
      effectiveRate = {
        pricePaise: resolvedPrice.pricePaise,
        pricingQuantityBase: resolvedPrice.pricingQuantityBase,
        source: 'STANDARD_RATE',
      };
    } else {
      rateWarning = `No standard rate is currently configured for ${product.name} on ${startDate}. Estimated charges will remain pending until a product rate is added.`;
    }
  }

  const perShiftChargePaise = effectiveRate
    ? calculateLineAmountPaise(
        revision.quantityBase,
        effectiveRate.pricePaise,
        effectiveRate.pricingQuantityBase
      )
    : null;

  await recordAuditLog({
    shopId,
    actorUserId,
    action: 'CUSTOMER_SUBSCRIPTION_CREATED',
    entityType: 'CustomerSubscription',
    entityId: String(subscription._id),
    metadata: {
      subscriptionCode,
      customerId: String(customer._id),
      customerCode: customer.customerCode,
      productId: String(product._id),
      productCode: product.productCode,
      previousValue: null,
      newValue: {
        quantityBase: revision.quantityBase,
        frequency: revision.frequency,
        selectedWeekdays: revision.selectedWeekdays,
        intervalDays: revision.intervalDays,
        deliveryShift: revision.deliveryShift,
        fulfilmentMode: revision.fulfilmentMode,
        hybridFulfilmentSchedule: revision.hybridFulfilmentSchedule ?? null,
        pricingMode: revision.pricingMode,
        fixedPricePaise: revision.fixedPricePaise,
        effectiveFromDate: revision.effectiveFromDate,
        effectiveToDateExclusive: revision.effectiveToDateExclusive,
      },
      effectiveDate: startDate,
      changeReason: revision.changeReason,
    },
    session,
  });

  return {
    subscription: subscription.toJSON(),
    revision: revision.toJSON(),
    rateWarning,
    product,
    effectiveRate,
    perShiftChargePaise,
  };
}

export async function createCustomerSubscription(
  shopId: Types.ObjectId | string,
  customerId: string,
  actorUserId: Types.ObjectId | string,
  input: CreateCustomerSubscriptionInput
) {
  const prepared = await prepareCustomerSubscriptionCreationData(shopId, input);

  return runCapacityTransaction(async (session) => {
    // Lock customer document inside the transaction to serialize concurrent subscription creation
    const customer = await lockCustomerForSubscriptionMutation(
      shopId,
      customerId,
      session
    );
    if (!customer) {
      throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer not found.');
    }

    const result = await createCustomerSubscriptionWithinSession({
      shopId,
      customer,
      actorUserId,
      prepared,
      session,
    });

    return {
      subscription: result.subscription,
      revision: result.revision,
      rateWarning: result.rateWarning,
    };
  });
}

export async function updateCustomerSubscription(
  shopId: Types.ObjectId | string,
  subscriptionId: string,
  actorUserId: Types.ObjectId | string,
  input: {
    effectiveFromDate?: string;
    endDateExclusive?: string | null;
    quantityBase?: number;
    frequency?: SubscriptionFrequency;
    selectedWeekdays?: WeekdayName[];
    intervalDays?: number | null;
    recurrenceAnchorDate?: string;
    deliveryShift?: SubscriptionDeliveryShift;
    fulfilmentMode?: SubscriptionFulfilmentMode;
    hybridFulfilmentSchedule?: HybridFulfilmentSchedule | null;
    pricingMode?: SubscriptionPricingMode;
    fixedPricePaise?: number | null;
    notes?: string | null;
    changeReason?: string;
    expectedVersion?: number;
  }
) {
  if (input.fulfilmentMode !== undefined) {
    const requestedMode = normalizeSubscriptionFulfilmentMode(
      input.fulfilmentMode
    );
    if (requestedMode === SUBSCRIPTION_FULFILMENT_MODES.HYBRID) {
      await assertHybridModuleEntitlements({ shopId });
    } else if (requestedMode === SUBSCRIPTION_FULFILMENT_MODES.STORE_PICKUP) {
      await assertShopModuleEntitlement({
        shopId,
        module: PLATFORM_MODULES.PICKUP,
      });
    } else {
      await assertShopModuleEntitlement({
        shopId,
        module: PLATFORM_MODULES.DELIVERY,
      });
    }
    if (isStorePickupRequiringMode(requestedMode)) {
      if (input.hybridFulfilmentSchedule !== undefined) {
        validateHybridFulfilmentSchedule(
          requestedMode,
          input.hybridFulfilmentSchedule
        );
      }
      const shop = await ShopModel.findById(shopId)
        .select('storePickupSettings')
        .lean();
      if (
        !isStorePickupSubscriptionActivationAllowed(
          env.enableStorePickupSubscriptions,
          Boolean(shop?.storePickupSettings?.enabled)
        )
      ) {
        throw new AppError(
          409,
          'STORE_PICKUP_ACTIVATION_GATED',
          'Store pickup and hybrid subscription activation is currently disabled. Both the deployment rollout flag and shop pickup settings must be enabled.'
        );
      }
    }
  }

  const todayIst = getIstBusinessDateString();
  const effectiveFromDate = input.effectiveFromDate?.trim() || todayIst;
  if (!isValidBusinessDateString(effectiveFromDate)) {
    throw new AppError(
      400,
      'INVALID_EFFECTIVE_DATE',
      'Effective date must be a valid YYYY-MM-DD business date.'
    );
  }
  if (effectiveFromDate < todayIst) {
    throw new AppError(
      400,
      'RETROACTIVE_SUBSCRIPTION_CHANGE_NOT_ALLOWED',
      'Subscription revisions cannot be backdated before today.'
    );
  }

  return runCapacityTransaction(async (session) => {
    const subscription = await CustomerSubscriptionModel.findOne({
      _id: subscriptionId,
      shopId,
    }).session(session ?? null);
    if (!subscription) {
      throw new AppError(
        404,
        'SUBSCRIPTION_NOT_FOUND',
        'Customer milk subscription not found.'
      );
    }

    if (
      input.expectedVersion !== undefined &&
      subscription.version !== input.expectedVersion
    ) {
      throw new AppError(
        409,
        'SUBSCRIPTION_VERSION_CONFLICT',
        'Subscription was modified concurrently. Refresh and try again.'
      );
    }

    const product = await ProductModel.findOne({
      _id: subscription.productId,
      shopId,
    })
      .session(session ?? null)
      .lean();
    if (!product) {
      throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Linked product not found.');
    }

    const revisions = await CustomerSubscriptionRevisionModel.find({
      shopId,
      subscriptionId: subscription._id,
    })
      .sort({ revisionNumber: 1 })
      .session(session ?? null);

    const latestRev = revisions[revisions.length - 1];
    if (!latestRev) {
      throw new AppError(
        500,
        'SUBSCRIPTION_REVISION_MISSING',
        'Subscription revision history not found.'
      );
    }

    const futureRev = revisions.find(
      (r) => r.effectiveFromDate > effectiveFromDate
    );
    if (futureRev) {
      throw new AppError(
        409,
        'OVERLAPPING_SUBSCRIPTION_REVISION',
        `A revision already exists starting on ${futureRev.effectiveFromDate}. Choose an effective date on or after ${futureRev.effectiveFromDate}.`
      );
    }

    const nextQuantityBase = input.quantityBase ?? latestRev.quantityBase;
    validateQuantityBaseForProduct(nextQuantityBase, product);

    const nextFrequency = input.frequency ?? latestRev.frequency;
    const freqConfig = validateFrequencyConfiguration({
      frequency: nextFrequency,
      selectedWeekdays:
        input.selectedWeekdays !== undefined
          ? input.selectedWeekdays
          : latestRev.selectedWeekdays,
      intervalDays:
        input.intervalDays !== undefined
          ? input.intervalDays
          : latestRev.intervalDays,
    });

    const nextAnchorDate =
      input.recurrenceAnchorDate?.trim() || latestRev.recurrenceAnchorDate;
    if (!isValidBusinessDateString(nextAnchorDate)) {
      throw new AppError(
        400,
        'INVALID_ANCHOR_DATE',
        'Recurrence anchor date must be a valid YYYY-MM-DD business date.'
      );
    }

    const nextShift = input.deliveryShift ?? latestRev.deliveryShift;
    if (
      nextShift !== SUBSCRIPTION_DELIVERY_SHIFTS.MORNING &&
      nextShift !== SUBSCRIPTION_DELIVERY_SHIFTS.EVENING
    ) {
      throw new AppError(
        400,
        'INVALID_SUBSCRIPTION_SHIFT',
        'Delivery shift must be either MORNING or EVENING.'
      );
    }

    const nextEndDate =
      input.endDateExclusive !== undefined
        ? input.endDateExclusive?.trim() || null
        : latestRev.effectiveToDateExclusive ?? null;
    if (nextEndDate !== null) {
      if (!isValidBusinessDateString(nextEndDate)) {
        throw new AppError(
          400,
          'INVALID_END_DATE',
          'Subscription end date must be a valid YYYY-MM-DD business date.'
        );
      }
      if (nextEndDate <= effectiveFromDate) {
        throw new AppError(
          400,
          'INVALID_DATE_RANGE',
          'Subscription end date must be strictly after the effective date.'
        );
      }
    }

    const nextPricingMode = input.pricingMode ?? latestRev.pricingMode;
    const nextFixedPriceInput =
      input.fixedPricePaise !== undefined
        ? input.fixedPricePaise
        : latestRev.fixedPricePaise;
    const pricingConfig = validatePricingConfig({
      pricingMode: nextPricingMode,
      fixedPricePaise: nextFixedPriceInput,
      productPricingQuantityBase: product.pricingQuantityBase,
    });

    // If shift changed, guard against duplicate (customerId, productId, newShift)
    if (nextShift !== subscription.deliveryShift) {
      await lockCustomerForSubscriptionMutation(
        shopId,
        subscription.customerId,
        session
      );
      const conflictSub = await CustomerSubscriptionModel.findOne({
        shopId,
        customerId: subscription.customerId,
        productId: subscription.productId,
        deliveryShift: nextShift,
        _id: { $ne: subscription._id },
        status: {
          $in: [
            CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE,
            CUSTOMER_SUBSCRIPTION_STATUS.PAUSED,
          ],
        },
      })
        .session(session ?? null)
        .lean();

      if (conflictSub) {
        throw new AppError(
          409,
          'OVERLAPPING_CUSTOMER_SUBSCRIPTION',
          `Customer already has an active or paused ${nextShift.toLowerCase()} subscription (${conflictSub.subscriptionCode}) for ${product.name}.`
        );
      }
    }

    const nextFulfilmentMode =
      input.fulfilmentMode !== undefined
        ? normalizeSubscriptionFulfilmentMode(input.fulfilmentMode)
        : normalizeSubscriptionFulfilmentMode(
            latestRev.fulfilmentMode ?? subscription.fulfilmentMode
          );
    const nextHybridSchedule = validateHybridFulfilmentSchedule(
      nextFulfilmentMode,
      input.hybridFulfilmentSchedule !== undefined
        ? input.hybridFulfilmentSchedule
        : latestRev.hybridFulfilmentSchedule ?? subscription.hybridFulfilmentSchedule
    );

    if (input.fulfilmentMode === undefined) {
      if (nextFulfilmentMode === SUBSCRIPTION_FULFILMENT_MODES.HYBRID) {
        await assertHybridModuleEntitlements({ shopId, session });
      } else if (
        nextFulfilmentMode === SUBSCRIPTION_FULFILMENT_MODES.STORE_PICKUP
      ) {
        await assertShopModuleEntitlement({
          shopId,
          module: PLATFORM_MODULES.PICKUP,
          session,
        });
      } else {
        await assertShopModuleEntitlement({
          shopId,
          module: PLATFORM_MODULES.DELIVERY,
          session,
        });
      }
    }

    const subUpdateDoc: Record<string, unknown> = {
      $set: {
        deliveryShift: nextShift,
        fulfilmentMode: nextFulfilmentMode,
        ...(nextHybridSchedule !== undefined
          ? { hybridFulfilmentSchedule: nextHybridSchedule }
          : {}),
        updatedBy: actorUserId,
      },
      $inc: { version: 1 },
    };
    if (nextHybridSchedule === undefined) {
      subUpdateDoc.$unset = { hybridFulfilmentSchedule: 1 };
    }

    const updatedSub = await CustomerSubscriptionModel.findOneAndUpdate(
      { _id: subscription._id, shopId, version: subscription.version },
      subUpdateDoc,
      { new: true, session: session ?? undefined }
    );
    if (!updatedSub) {
      throw new AppError(
        409,
        'SUBSCRIPTION_VERSION_CONFLICT',
        'Subscription was modified concurrently. Refresh and try again.'
      );
    }

    if (
      !latestRev.effectiveToDateExclusive ||
      latestRev.effectiveToDateExclusive > effectiveFromDate
    ) {
      latestRev.effectiveToDateExclusive = effectiveFromDate;
      await latestRev.save(session ? { session } : undefined);
    }

    const nextRevNumber = latestRev.revisionNumber + 1;
    const createdRevs = await CustomerSubscriptionRevisionModel.create(
      [
        {
          subscriptionId: subscription._id,
          shopId,
          customerId: subscription.customerId,
          productId: subscription.productId,
          revisionNumber: nextRevNumber,
          effectiveFromDate,
          effectiveToDateExclusive: nextEndDate,
          lifecycleStatus: subscription.status,
          quantityBase: nextQuantityBase,
          frequency: nextFrequency,
          selectedWeekdays: freqConfig.selectedWeekdays,
          intervalDays: freqConfig.intervalDays,
          recurrenceAnchorDate: nextAnchorDate,
          deliveryShift: nextShift,
          fulfilmentMode: nextFulfilmentMode,
          ...(nextHybridSchedule !== undefined
            ? { hybridFulfilmentSchedule: nextHybridSchedule }
            : {}),
          pricingMode: nextPricingMode,
          fixedPricePaise: pricingConfig.fixedPricePaise,
          fixedPricingQuantityBase: pricingConfig.fixedPricingQuantityBase,
          notes:
            input.notes !== undefined
              ? input.notes?.trim() || null
              : latestRev.notes ?? null,
          changeReason: input.changeReason?.trim() || 'Subscription updated',
          createdBy: actorUserId,
        },
      ],
      session ? { session } : undefined
    );
    const newRevision = Array.isArray(createdRevs) ? createdRevs[0] : createdRevs;

    const prevSnapshot = {
      quantityBase: latestRev.quantityBase,
      frequency: latestRev.frequency,
      selectedWeekdays: latestRev.selectedWeekdays,
      intervalDays: latestRev.intervalDays ?? null,
      deliveryShift: latestRev.deliveryShift,
      pricingMode: latestRev.pricingMode,
      fixedPricePaise: latestRev.fixedPricePaise ?? null,
      effectiveToDateExclusive: latestRev.effectiveToDateExclusive ?? null,
    };
    const nextSnapshot = {
      quantityBase: newRevision.quantityBase,
      frequency: newRevision.frequency,
      selectedWeekdays: newRevision.selectedWeekdays,
      intervalDays: newRevision.intervalDays ?? null,
      deliveryShift: newRevision.deliveryShift,
      pricingMode: newRevision.pricingMode,
      fixedPricePaise: newRevision.fixedPricePaise ?? null,
      effectiveToDateExclusive: newRevision.effectiveToDateExclusive ?? null,
    };

    const actions: string[] = [];
    if (latestRev.quantityBase !== newRevision.quantityBase) {
      actions.push('SUBSCRIPTION_QUANTITY_CHANGED');
    }
    if (
      latestRev.frequency !== newRevision.frequency ||
      JSON.stringify(latestRev.selectedWeekdays) !==
        JSON.stringify(newRevision.selectedWeekdays) ||
      (latestRev.intervalDays ?? null) !== (newRevision.intervalDays ?? null)
    ) {
      actions.push('SUBSCRIPTION_FREQUENCY_CHANGED');
    }
    if (latestRev.deliveryShift !== newRevision.deliveryShift) {
      actions.push('SUBSCRIPTION_SHIFT_CHANGED');
    }
    if (
      (latestRev.fulfilmentMode ?? 'HOME_DELIVERY') !==
        (newRevision.fulfilmentMode ?? 'HOME_DELIVERY') ||
      JSON.stringify(latestRev.hybridFulfilmentSchedule ?? null) !==
        JSON.stringify(newRevision.hybridFulfilmentSchedule ?? null)
    ) {
      actions.push('SUBSCRIPTION_FULFILMENT_CHANGED');
    }
    if (
      latestRev.pricingMode !== newRevision.pricingMode ||
      (latestRev.fixedPricePaise ?? null) !== (newRevision.fixedPricePaise ?? null)
    ) {
      actions.push('SUBSCRIPTION_RATE_CHANGED');
    }
    if (actions.length === 0) {
      actions.push('CUSTOMER_SUBSCRIPTION_UPDATED');
    }

    for (const action of actions) {
      await recordAuditLog({
        shopId,
        actorUserId,
        action,
        entityType: 'CustomerSubscription',
        entityId: String(subscription._id),
        metadata: {
          subscriptionCode: subscription.subscriptionCode,
          revisionNumber: newRevision.revisionNumber,
          previousValue: prevSnapshot,
          newValue: nextSnapshot,
          effectiveDate: effectiveFromDate,
          changeReason: newRevision.changeReason,
        },
        session,
      });
    }

    return {
      subscription: updatedSub.toJSON(),
      revision: newRevision.toJSON(),
    };
  });
}

export async function transitionCustomerSubscriptionStatus(
  shopId: Types.ObjectId | string,
  subscriptionId: string,
  actorUserId: Types.ObjectId | string,
  input: {
    status: CustomerSubscriptionStatus;
    effectiveDate?: string;
    reason?: string;
    expectedVersion?: number;
  }
) {
  const todayIst = getIstBusinessDateString();
  const effectiveDate = input.effectiveDate?.trim() || todayIst;
  if (!isValidBusinessDateString(effectiveDate)) {
    throw new AppError(
      400,
      'INVALID_EFFECTIVE_DATE',
      'Effective date must be a valid YYYY-MM-DD business date.'
    );
  }
  if (effectiveDate < todayIst) {
    throw new AppError(
      400,
      'RETROACTIVE_SUBSCRIPTION_CHANGE_NOT_ALLOWED',
      'Subscription pause, resume, or stop date cannot be in the past.'
    );
  }

  return runCapacityTransaction(async (session) => {
    const subscription = await CustomerSubscriptionModel.findOne({
      _id: subscriptionId,
      shopId,
    }).session(session ?? null);
    if (!subscription) {
      throw new AppError(
        404,
        'SUBSCRIPTION_NOT_FOUND',
        'Customer milk subscription not found.'
      );
    }

    if (
      input.expectedVersion !== undefined &&
      subscription.version !== input.expectedVersion
    ) {
      throw new AppError(
        409,
        'SUBSCRIPTION_VERSION_CONFLICT',
        'Subscription was modified concurrently. Refresh and try again.'
      );
    }

    if (subscription.status === input.status) {
      return {
        subscription: subscription.toJSON(),
        revision: null,
      };
    }

    if (input.status === CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE) {
      const subFulfilmentMode = normalizeSubscriptionFulfilmentMode(
        subscription.fulfilmentMode
      );
      if (subFulfilmentMode === SUBSCRIPTION_FULFILMENT_MODES.HYBRID) {
        await assertHybridModuleEntitlements({ shopId, session });
      } else if (
        subFulfilmentMode === SUBSCRIPTION_FULFILMENT_MODES.STORE_PICKUP
      ) {
        await assertShopModuleEntitlement({
          shopId,
          module: PLATFORM_MODULES.PICKUP,
          session,
        });
      } else {
        await assertShopModuleEntitlement({
          shopId,
          module: PLATFORM_MODULES.DELIVERY,
          session,
        });
      }
      if (isStorePickupRequiringMode(subFulfilmentMode)) {
        const shop = await ShopModel.findById(shopId)
          .select('storePickupSettings')
          .session(session ?? null)
          .lean();
        if (
          !isStorePickupSubscriptionActivationAllowed(
            env.enableStorePickupSubscriptions,
            Boolean(shop?.storePickupSettings?.enabled)
          )
        ) {
          throw new AppError(
            409,
            'STORE_PICKUP_ACTIVATION_GATED',
            'Store pickup and hybrid subscription activation is currently disabled. Both the deployment rollout flag and shop pickup settings must be enabled.'
          );
        }
      }
      // Resuming (from PAUSED or STOPPED): verify customer is not INACTIVE, product is ACTIVE, and no overlap
      const customer = await lockCustomerForSubscriptionMutation(
        shopId,
        subscription.customerId,
        session
      );
      if (!customer || customer.status === CUSTOMER_STATUS.INACTIVE) {
        throw new AppError(
          400,
          'CUSTOMER_INACTIVE_CANNOT_RESUME',
          'Cannot resume a milk subscription while the customer is inactive.'
        );
      }

      const product = await ProductModel.findOne({
        _id: subscription.productId,
        shopId,
      })
        .session(session ?? null)
        .lean();
      if (!product || product.status !== PRODUCT_STATUS.ACTIVE) {
        throw new AppError(
          400,
          'INACTIVE_PRODUCT_NOT_ALLOWED',
          'Cannot resume a subscription for an inactive product. Reactivate the product first.'
        );
      }

      const conflictSub = await CustomerSubscriptionModel.findOne({
        shopId,
        customerId: subscription.customerId,
        productId: subscription.productId,
        deliveryShift: subscription.deliveryShift,
        _id: { $ne: subscription._id },
        status: {
          $in: [
            CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE,
            CUSTOMER_SUBSCRIPTION_STATUS.PAUSED,
          ],
        },
      })
        .session(session ?? null)
        .lean();
      if (conflictSub) {
        throw new AppError(
          409,
          'OVERLAPPING_CUSTOMER_SUBSCRIPTION',
          `Cannot resume because another subscription (${conflictSub.subscriptionCode}) for this product and shift is already active or paused.`
        );
      }
    }

    const revisions = await CustomerSubscriptionRevisionModel.find({
      shopId,
      subscriptionId: subscription._id,
    })
      .sort({ revisionNumber: 1 })
      .session(session ?? null);

    const latestRev = revisions[revisions.length - 1];
    if (!latestRev) {
      throw new AppError(
        500,
        'SUBSCRIPTION_REVISION_MISSING',
        'Subscription revision history not found.'
      );
    }

    const futureRev = revisions.find(
      (r) => r.effectiveFromDate > effectiveDate
    );
    if (futureRev) {
      throw new AppError(
        409,
        'OVERLAPPING_SUBSCRIPTION_REVISION',
        `A revision already exists starting on ${futureRev.effectiveFromDate}. Choose an effective date on or after ${futureRev.effectiveFromDate}.`
      );
    }

    const previousStatus = subscription.status;
    const updatedSub = await CustomerSubscriptionModel.findOneAndUpdate(
      { _id: subscription._id, shopId, version: subscription.version },
      {
        $set: {
          status: input.status,
          updatedBy: actorUserId,
        },
        $inc: { version: 1 },
      },
      { new: true, session: session ?? undefined }
    );
    if (!updatedSub) {
      throw new AppError(
        409,
        'SUBSCRIPTION_VERSION_CONFLICT',
        'Subscription was modified concurrently. Refresh and try again.'
      );
    }

    if (
      !latestRev.effectiveToDateExclusive ||
      latestRev.effectiveToDateExclusive > effectiveDate
    ) {
      latestRev.effectiveToDateExclusive = effectiveDate;
      await latestRev.save(session ? { session } : undefined);
    }

    const action =
      input.status === CUSTOMER_SUBSCRIPTION_STATUS.PAUSED
        ? 'SUBSCRIPTION_PAUSED'
        : input.status === CUSTOMER_SUBSCRIPTION_STATUS.STOPPED
        ? 'SUBSCRIPTION_STOPPED'
        : 'SUBSCRIPTION_RESUMED';

    const defaultReason =
      input.status === CUSTOMER_SUBSCRIPTION_STATUS.PAUSED
        ? 'Subscription paused'
        : input.status === CUSTOMER_SUBSCRIPTION_STATUS.STOPPED
        ? 'Subscription stopped'
        : previousStatus === CUSTOMER_SUBSCRIPTION_STATUS.STOPPED
        ? 'Stopped subscription resumed'
        : 'Subscription resumed';

    const createdRevs = await CustomerSubscriptionRevisionModel.create(
      [
        {
          subscriptionId: subscription._id,
          shopId,
          customerId: subscription.customerId,
          productId: subscription.productId,
          revisionNumber: latestRev.revisionNumber + 1,
          effectiveFromDate: effectiveDate,
          effectiveToDateExclusive: null,
          lifecycleStatus: input.status,
          quantityBase: latestRev.quantityBase,
          frequency: latestRev.frequency,
          selectedWeekdays: latestRev.selectedWeekdays,
          intervalDays: latestRev.intervalDays ?? null,
          recurrenceAnchorDate:
            previousStatus === CUSTOMER_SUBSCRIPTION_STATUS.STOPPED &&
            input.status === CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE
              ? latestRev.recurrenceAnchorDate
              : latestRev.recurrenceAnchorDate,
          deliveryShift: latestRev.deliveryShift,
          fulfilmentMode:
            latestRev.fulfilmentMode ??
            subscription.fulfilmentMode ??
            FULFILMENT_MODES.HOME_DELIVERY,
          ...(latestRev.hybridFulfilmentSchedule !== undefined
            ? { hybridFulfilmentSchedule: latestRev.hybridFulfilmentSchedule }
            : subscription.hybridFulfilmentSchedule !== undefined
              ? {
                  hybridFulfilmentSchedule:
                    subscription.hybridFulfilmentSchedule,
                }
              : {}),
          pricingMode: latestRev.pricingMode,
          fixedPricePaise: latestRev.fixedPricePaise ?? null,
          fixedPricingQuantityBase:
            latestRev.fixedPricingQuantityBase ?? null,
          notes: latestRev.notes ?? null,
          changeReason: input.reason?.trim() || defaultReason,
          createdBy: actorUserId,
        },
      ],
      session ? { session } : undefined
    );
    const newRevision = Array.isArray(createdRevs) ? createdRevs[0] : createdRevs;

    await recordAuditLog({
      shopId,
      actorUserId,
      action,
      entityType: 'CustomerSubscription',
      entityId: String(subscription._id),
      metadata: {
        subscriptionCode: subscription.subscriptionCode,
        customerId: String(subscription.customerId),
        productId: String(subscription.productId),
        previousValue: { status: previousStatus },
        newValue: { status: input.status },
        effectiveDate,
        changeReason: newRevision.changeReason,
      },
      session,
    });

    return {
      subscription: updatedSub.toJSON(),
      revision: newRevision.toJSON(),
    };
  });
}
