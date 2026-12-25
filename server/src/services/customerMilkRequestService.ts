import crypto from 'node:crypto';
import mongoose from 'mongoose';
import {
  CUSTOMER_DELIVERY_EXCEPTION_TYPES,
  CUSTOMER_MILK_REQUEST_STATUS,
  CUSTOMER_MILK_REQUEST_TYPES,
  CUSTOMER_REQUEST_APPROVAL_SOURCES,
  CUSTOMER_STATUS,
  CUSTOMER_SUBSCRIPTION_STATUS,
  DELIVERY_BILLING_LOCK_STATUS,
  DELIVERY_ITEM_STATUS,
  EXCEPTION_APPLICABLE_SHIFTS,
  MAX_EXCEPTION_RANGE_DAYS,
  OPERATIONAL_EXCEPTION_STATUS,
  PICKUP_ITEM_STATUS,
  PRODUCT_PRICE_STATUS,
  PRODUCT_STATUS,
  SHOP_STATUS,
  SUBSCRIPTION_PRICING_MODES,
  USER_ROLES,
  type CustomerMilkRequestStatus,
  type CustomerMilkRequestType,
  type CustomerRequestApprovalMode,
  type CustomerRequestApprovalSource,
  type CustomerRequestPolicyRuleKey,
  type CustomerSubscriptionStatus,
  type ExceptionApplicableShift,
  type ProductBaseUnit,
  type ProductDisplayUnit,
  type SubscriptionDeliveryShift,
  type SubscriptionFrequency,
  type WeekdayName,
} from '../constants/domain.ts';
import { CustomerModel, type ICustomer } from '../models/Customer.ts';
import { CustomerDeliveryExceptionModel } from '../models/CustomerDeliveryException.ts';
import {
  CustomerMilkRequestModel,
  type ICustomerMilkRequest,
  type ICustomerRequestedSubscriptionChanges,
} from '../models/CustomerMilkRequest.ts';
import { CustomerSubscriptionModel } from '../models/CustomerSubscription.ts';
import { CustomerSubscriptionRevisionModel } from '../models/CustomerSubscriptionRevision.ts';
import { DeliveryItemModel } from '../models/DeliveryItem.ts';
import { ProductModel } from '../models/Product.ts';
import { ProductPriceModel } from '../models/ProductPrice.ts';
import { ShopModel, type IShop } from '../models/Shop.ts';
import { ShopHolidayModel } from '../models/ShopHoliday.ts';
import {
  addDaysToBusinessDate,
  diffBusinessDays,
  getIstBusinessDateString,
  isValidBusinessDateString,
} from '../utils/dateTime.ts';
import { AppError } from '../utils/errors.ts';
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
  assertCustomerPortalFeatureEnabled,
  evaluateShopCustomerPortalEligibility,
} from './customerPortalAuthService.ts';
import { approveAndApplyCustomerMilkRequest } from './customerRequestApprovalService.ts';
import {
  evaluateRequestAutoApproval,
  resolveEffectiveCustomerRequestPolicy,
} from './customerRequestPolicyService.ts';
import {
  BUSINESS_NOTIFICATION_EVENTS,
  emitCommittedBusinessEvent,
} from './notificationEventService.ts';

export interface CustomerMilkRequestSubmitInput {
  requestType: CustomerMilkRequestType;
  customerSubscriptionId?: string | null;
  productId?: string | null;
  targetExceptionId?: string | null;
  startDate: string;
  endDateInclusive?: string | null;
  applicableShift?: ExceptionApplicableShift;
  requestedQuantityBase?: number | null;
  extraQuantityBase?: number | null;
  requestedSubscriptionChanges?: {
    quantityBase?: number | null;
    deliveryShift?: SubscriptionDeliveryShift | null;
    frequency?: SubscriptionFrequency | null;
    selectedWeekdays?: WeekdayName[];
    intervalDays?: number | null;
    status?: CustomerSubscriptionStatus | null;
  } | null;
  reason?: string | null;
  idempotencyKey?: string | null;
}

export interface CustomerMilkRequestDto {
  _id: string;
  requestCode: string;
  requestType: CustomerMilkRequestType;
  status: CustomerMilkRequestStatus;
  customerSubscriptionId: string | null;
  productId: string | null;
  productName: string | null;
  baseUnit: ProductBaseUnit | null;
  displayUnit: ProductDisplayUnit | null;
  targetExceptionId: string | null;
  startDate: string;
  endDateInclusive: string;
  applicableShift: ExceptionApplicableShift;
  currentQuantityBase: number | null;
  requestedQuantityBase: number | null;
  extraQuantityBase: number | null;
  requestedSubscriptionChanges: ICustomerRequestedSubscriptionChanges | null;
  estimatedUnitPricePaise: number | null;
  estimatedPricingQuantityBase: number | null;
  estimatedAmountPaise: number | null;
  estimatedDeltaAmountPaise: number | null;
  reason: string | null;
  rejectionReason: string | null;
  approvalSource: CustomerRequestApprovalSource | null;
  policyRuleKey: CustomerRequestPolicyRuleKey | null;
  cutoffDeadlineAt: string | null;
  isLateRequest: boolean;
  ownerOverrideLate: boolean;
  appliedEntityType: 'CustomerDeliveryException' | 'CustomerSubscription' | null;
  applicationError: string | null;
  submittedAt: string;
  cancelledAt: string | null;
  reviewedAt: string | null;
  appliedAt: string | null;
}

const MAX_FUTURE_REQUEST_DAYS = 180;

const SAFE_CUSTOMER_PROJECTION =
  '_id shopId customerCode fullName status preferredShift portalAccessStatus';
const SAFE_SHOP_PROJECTION =
  '_id shopCode shopName status timezone currency billingCycle enabledModules customerRequestPolicy';

function generateRequestCode(): string {
  const random = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `REQ-${random}`;
}

function shiftsOverlap(
  a: ExceptionApplicableShift,
  b: ExceptionApplicableShift
): boolean {
  if (
    a === EXCEPTION_APPLICABLE_SHIFTS.ALL_SHIFTS ||
    b === EXCEPTION_APPLICABLE_SHIFTS.ALL_SHIFTS
  ) {
    return true;
  }
  return a === b;
}

function datesOverlap(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string
): boolean {
  return aStart <= bEnd && aEnd >= bStart;
}

function isFinalizedOrLockedItem(item: {
  billingLockStatus?: string | null;
  status?: string | null;
  pickupStatus?: string | null;
}): { blocked: boolean; reason: 'LOCKED' | 'FINALIZED' | null } {
  if (item.billingLockStatus === DELIVERY_BILLING_LOCK_STATUS.LOCKED) {
    return { blocked: true, reason: 'LOCKED' };
  }
  const finalizedDeliveryStatuses = new Set<string>([
    DELIVERY_ITEM_STATUS.DELIVERED,
    DELIVERY_ITEM_STATUS.NOT_DELIVERED,
    DELIVERY_ITEM_STATUS.CANCELLED,
  ]);
  const finalizedPickupStatuses = new Set<string>([
    PICKUP_ITEM_STATUS.COLLECTED,
    PICKUP_ITEM_STATUS.PARTIALLY_COLLECTED,
    PICKUP_ITEM_STATUS.NOT_COLLECTED,
    PICKUP_ITEM_STATUS.CANCELLED,
  ]);
  if (
    (item.status && finalizedDeliveryStatuses.has(item.status)) ||
    (item.pickupStatus && finalizedPickupStatuses.has(item.pickupStatus))
  ) {
    return { blocked: true, reason: 'FINALIZED' };
  }
  return { blocked: false, reason: null };
}

function serializeRequest(
  doc: Partial<ICustomerMilkRequest> & {
    _id: unknown;
    requestCode: string;
    requestType: CustomerMilkRequestType;
    status: CustomerMilkRequestStatus;
    startDate: string;
    endDateInclusive: string;
    applicableShift: ExceptionApplicableShift;
    submittedAt: Date | string;
  },
  productMetaMap?: Map<
    string,
    { name: string; baseUnit: ProductBaseUnit; displayUnit: ProductDisplayUnit }
  >
): CustomerMilkRequestDto {
  const prodId = doc.productId ? String(doc.productId) : null;
  const prodMeta = prodId && productMetaMap ? productMetaMap.get(prodId) ?? null : null;

  return {
    _id: String(doc._id),
    requestCode: doc.requestCode,
    requestType: doc.requestType,
    status: doc.status,
    customerSubscriptionId: doc.customerSubscriptionId
      ? String(doc.customerSubscriptionId)
      : null,
    productId: prodId,
    productName: doc.productNameSnapshot ?? prodMeta?.name ?? null,
    baseUnit: prodMeta?.baseUnit ?? null,
    displayUnit: prodMeta?.displayUnit ?? null,
    targetExceptionId: doc.targetExceptionId
      ? String(doc.targetExceptionId)
      : null,
    startDate: doc.startDate,
    endDateInclusive: doc.endDateInclusive,
    applicableShift: doc.applicableShift,
    currentQuantityBase:
      typeof doc.currentQuantityBase === 'number'
        ? doc.currentQuantityBase
        : null,
    requestedQuantityBase:
      typeof doc.requestedQuantityBase === 'number'
        ? doc.requestedQuantityBase
        : null,
    extraQuantityBase:
      typeof doc.extraQuantityBase === 'number' ? doc.extraQuantityBase : null,
    requestedSubscriptionChanges: doc.requestedSubscriptionChanges
      ? {
          quantityBase: doc.requestedSubscriptionChanges.quantityBase ?? null,
          deliveryShift: doc.requestedSubscriptionChanges.deliveryShift ?? null,
          frequency: doc.requestedSubscriptionChanges.frequency ?? null,
          selectedWeekdays: doc.requestedSubscriptionChanges.selectedWeekdays ?? [],
          intervalDays: doc.requestedSubscriptionChanges.intervalDays ?? null,
          status: doc.requestedSubscriptionChanges.status ?? null,
        }
      : null,
    estimatedUnitPricePaise:
      typeof doc.estimatedUnitPricePaise === 'number'
        ? doc.estimatedUnitPricePaise
        : null,
    estimatedPricingQuantityBase:
      typeof doc.estimatedPricingQuantityBase === 'number'
        ? doc.estimatedPricingQuantityBase
        : null,
    estimatedAmountPaise:
      typeof doc.estimatedAmountPaise === 'number'
        ? doc.estimatedAmountPaise
        : null,
    estimatedDeltaAmountPaise:
      typeof doc.estimatedDeltaAmountPaise === 'number'
        ? doc.estimatedDeltaAmountPaise
        : null,
    reason: doc.reason ?? null,
    rejectionReason: doc.rejectionReason ?? null,
    approvalSource: doc.approvalSource ?? null,
    policyRuleKey: doc.policyRuleKey ?? null,
    cutoffDeadlineAt: doc.cutoffDeadlineAt
      ? new Date(doc.cutoffDeadlineAt).toISOString()
      : null,
    isLateRequest: Boolean(doc.isLateRequest),
    ownerOverrideLate: Boolean(doc.ownerOverrideLate),
    appliedEntityType: doc.appliedEntityType ?? null,
    applicationError: doc.applicationError ?? null,
    submittedAt: new Date(doc.submittedAt).toISOString(),
    cancelledAt: doc.cancelledAt
      ? new Date(doc.cancelledAt).toISOString()
      : null,
    reviewedAt: doc.reviewedAt ? new Date(doc.reviewedAt).toISOString() : null,
    appliedAt: doc.appliedAt ? new Date(doc.appliedAt).toISOString() : null,
  };
}

async function loadRequestContext(
  customerId: string,
  shopId: string,
  options: { requireWriteAccess: boolean }
) {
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

  if (options.requireWriteAccess) {
    if (shop.status !== SHOP_STATUS.ACTIVE || eligibility.subscriptionState.isReadOnly) {
      throw new AppError(
        403,
        'SHOP_READ_ONLY',
        'New milk requests cannot be submitted while the milk shop subscription is read-only or inactive.'
      );
    }
    if (!eligibility.hasActiveSubscriptionModule) {
      throw new AppError(
        403,
        'MODULE_NOT_ENTITLED',
        'Milk order requests require an active Delivery or Store Pickup entitlement for this shop.'
      );
    }
    if (customer.status !== CUSTOMER_STATUS.ACTIVE) {
      throw new AppError(
        403,
        'CUSTOMER_INACTIVE',
        'Only active customer accounts can submit milk change requests. Please contact your milk shop.'
      );
    }
  } else if (!eligibility.hasHistoricalSubscriptionModule) {
    throw new AppError(
      403,
      'MODULE_NOT_ENTITLED',
      'Customer portal access is not available for this milk shop.'
    );
  }

  return { customer, shop, eligibility };
}

async function resolveRateForSubscriptionOrProduct(params: {
  shopId: string;
  productId: string;
  dateStr: string;
  revision?: {
    pricingMode?: string;
    fixedPricePaise?: number | null;
    fixedPricingQuantityBase?: number | null;
  } | null;
}): Promise<{ pricePaise: number; pricingQuantityBase: number } | null> {
  if (
    params.revision &&
    params.revision.pricingMode === SUBSCRIPTION_PRICING_MODES.CUSTOMER_FIXED_RATE &&
    params.revision.fixedPricePaise &&
    params.revision.fixedPricingQuantityBase
  ) {
    return {
      pricePaise: params.revision.fixedPricePaise,
      pricingQuantityBase: params.revision.fixedPricingQuantityBase,
    };
  }

  const prices = await ProductPriceModel.find({
    shopId: params.shopId,
    productId: params.productId,
    status: PRODUCT_PRICE_STATUS.ACTIVE,
  })
    .select('pricePaise pricingQuantityBase effectiveFromDate effectiveToDateExclusive status')
    .sort({ effectiveFromDate: 1 })
    .lean();

  const resolved = resolveEffectiveProductPrice(prices, params.dateStr);
  if (!resolved) return null;
  return {
    pricePaise: resolved.pricePaise,
    pricingQuantityBase: resolved.pricingQuantityBase,
  };
}

interface EvaluatedRequestPlan {
  requestType: CustomerMilkRequestType;
  customerSubscriptionId: mongoose.Types.ObjectId | null;
  productId: mongoose.Types.ObjectId | null;
  productNameSnapshot: string | null;
  baseUnit: ProductBaseUnit | null;
  displayUnit: ProductDisplayUnit | null;
  targetExceptionId: mongoose.Types.ObjectId | null;
  startDate: string;
  endDateInclusive: string;
  applicableShift: ExceptionApplicableShift;
  currentQuantityBase: number | null;
  requestedQuantityBase: number | null;
  extraQuantityBase: number | null;
  requestedSubscriptionChanges: ICustomerRequestedSubscriptionChanges | null;
  estimatedUnitPricePaise: number | null;
  estimatedPricingQuantityBase: number | null;
  estimatedAmountPaise: number | null;
  estimatedDeltaAmountPaise: number | null;
  reason: string | null;
}

async function validateAndEvaluateRequest(params: {
  customerId: string;
  shopId: string;
  input: CustomerMilkRequestSubmitInput;
  todayIst: string;
}): Promise<EvaluatedRequestPlan> {
  const { customerId, shopId, input, todayIst } = params;
  const maxDateIst = addDaysToBusinessDate(todayIst, MAX_FUTURE_REQUEST_DAYS);
  const startDate = input.startDate.trim();
  const isRangeRequest = input.requestType === CUSTOMER_MILK_REQUEST_TYPES.VACATION;
  const endDateInclusive = isRangeRequest
    ? (input.endDateInclusive?.trim() || startDate)
    : startDate;

  if (!isValidBusinessDateString(startDate) || !isValidBusinessDateString(endDateInclusive)) {
    throw new AppError(
      400,
      'INVALID_BUSINESS_DATE',
      'Dates must be valid YYYY-MM-DD dates.'
    );
  }

  if (startDate < todayIst) {
    throw new AppError(
      400,
      'HISTORICAL_DATE_NOT_ALLOWED',
      'Requests cannot be submitted for past dates.'
    );
  }

  if (startDate > maxDateIst || endDateInclusive > maxDateIst) {
    throw new AppError(
      400,
      'DATE_OUT_OF_RANGE',
      `Requests can only be submitted up to ${MAX_FUTURE_REQUEST_DAYS} days in advance.`
    );
  }

  if (endDateInclusive < startDate) {
    throw new AppError(
      400,
      'INVALID_DATE_RANGE',
      'End date cannot be earlier than start date.'
    );
  }

  const rangeDays = diffBusinessDays(endDateInclusive, startDate) + 1;
  if (rangeDays > MAX_EXCEPTION_RANGE_DAYS) {
    throw new AppError(
      400,
      'DATE_RANGE_TOO_LONG',
      `Vacation requests cannot exceed ${MAX_EXCEPTION_RANGE_DAYS} days.`
    );
  }

  const trimmedReason = input.reason?.trim() || null;

  let applicableShift: ExceptionApplicableShift =
    input.applicableShift ?? EXCEPTION_APPLICABLE_SHIFTS.ALL_SHIFTS;

  let customerSubscriptionId: mongoose.Types.ObjectId | null = null;
  let productId: mongoose.Types.ObjectId | null = null;
  let productNameSnapshot: string | null = null;
  let baseUnit: ProductBaseUnit | null = null;
  let displayUnit: ProductDisplayUnit | null = null;
  let targetExceptionId: mongoose.Types.ObjectId | null = null;
  let currentQuantityBase: number | null = null;
  let requestedQuantityBase: number | null = null;
  let extraQuantityBase: number | null = null;
  let requestedSubscriptionChanges: ICustomerRequestedSubscriptionChanges | null =
    null;
  let estimatedUnitPricePaise: number | null = null;
  let estimatedPricingQuantityBase: number | null = null;
  let estimatedAmountPaise: number | null = null;
  let estimatedDeltaAmountPaise: number | null = null;

  const loadOwnedSubscription = async (subIdRaw: string | null | undefined) => {
    if (!subIdRaw || !mongoose.Types.ObjectId.isValid(subIdRaw)) {
      throw new AppError(
        400,
        'SUBSCRIPTION_REQUIRED',
        'Select one of your milk subscriptions.'
      );
    }
    const sub = await CustomerSubscriptionModel.findOne({
      _id: subIdRaw,
      shopId,
      customerId,
    })
      .select(
        '_id subscriptionCode productId deliveryShift fulfilmentMode status'
      )
      .lean();
    if (!sub) {
      throw new AppError(
        404,
        'SUBSCRIPTION_NOT_FOUND',
        'Selected milk subscription was not found for your account.'
      );
    }
    const [revs, product] = await Promise.all([
      CustomerSubscriptionRevisionModel.find({
        shopId,
        customerId,
        subscriptionId: sub._id,
      })
        .select(
          'revisionNumber effectiveFromDate effectiveToDateExclusive lifecycleStatus quantityBase frequency selectedWeekdays intervalDays recurrenceAnchorDate deliveryShift pricingMode fixedPricePaise fixedPricingQuantityBase'
        )
        .sort({ revisionNumber: 1 })
        .lean(),
      ProductModel.findOne({ _id: sub.productId, shopId })
        .select(
          '_id name baseUnit displayUnit minimumQuantityBase quantityStepBase status availableForSubscriptions'
        )
        .lean(),
    ]);
    if (!product) {
      throw new AppError(
        404,
        'PRODUCT_NOT_FOUND',
        'Linked product was not found.'
      );
    }
    return { sub, revs, product };
  };

  if (
    input.requestType === CUSTOMER_MILK_REQUEST_TYPES.SKIP_DELIVERY ||
    input.requestType === CUSTOMER_MILK_REQUEST_TYPES.QUANTITY_OVERRIDE
  ) {
    const { sub, revs, product } = await loadOwnedSubscription(
      input.customerSubscriptionId
    );
    if (sub.status !== CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE) {
      throw new AppError(
        400,
        'SUBSCRIPTION_NOT_ACTIVE',
        'This milk subscription is not active.'
      );
    }
    const rev = findRevisionCoveringDate(revs, startDate);
    if (!rev || rev.lifecycleStatus !== CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE) {
      throw new AppError(
        400,
        'NOT_SCHEDULED_ON_DATE',
        'This subscription is not active on the selected date.'
      );
    }
    if (!doesRecurrenceMatchDate(rev, startDate)) {
      throw new AppError(
        400,
        'NOT_SCHEDULED_ON_DATE',
        'No milk is scheduled for this subscription on the selected date.'
      );
    }

    applicableShift = rev.deliveryShift;
    if (
      input.applicableShift &&
      input.applicableShift !== EXCEPTION_APPLICABLE_SHIFTS.ALL_SHIFTS &&
      input.applicableShift !== rev.deliveryShift
    ) {
      throw new AppError(
        400,
        'SHIFT_MISMATCH',
        'Selected shift does not match this subscription.'
      );
    }

    // Check shop holiday
    const holidays = await ShopHolidayModel.find({
      shopId,
      status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
      startDate: { $lte: startDate },
      endDateInclusive: { $gte: startDate },
    })
      .select('applicableShift')
      .lean();
    if (
      holidays.some((h) => shiftsOverlap(h.applicableShift, applicableShift))
    ) {
      throw new AppError(
        409,
        'SHOP_HOLIDAY',
        'The shop has a scheduled holiday on this date and shift.'
      );
    }

    // Reject completed / collected / cancelled / invoice-locked occurrence
    const existingItems = await DeliveryItemModel.find({
      shopId,
      customerId,
      deliveryDate: startDate,
      deliveryShift: rev.deliveryShift,
      customerSubscriptionId: sub._id,
    })
      .select('billingLockStatus status pickupStatus scheduledQuantityBase')
      .lean();
    for (const item of existingItems) {
      const check = isFinalizedOrLockedItem(item);
      if (check.blocked) {
        throw new AppError(
          409,
          check.reason === 'LOCKED'
            ? 'OCCURRENCE_INVOICE_LOCKED'
            : 'OCCURRENCE_ALREADY_FINALIZED',
          check.reason === 'LOCKED'
            ? 'This occurrence is already locked by an invoice and cannot be changed.'
            : 'This delivery or pickup has already been completed, collected, or cancelled.'
        );
      }
    }

    customerSubscriptionId = sub._id;
    productId = product._id;
    productNameSnapshot = product.name;
    baseUnit = product.baseUnit;
    displayUnit = product.displayUnit;
    currentQuantityBase = rev.quantityBase;

    const rate = await resolveRateForSubscriptionOrProduct({
      shopId,
      productId: String(product._id),
      dateStr: startDate,
      revision: rev,
    });
    if (rate) {
      estimatedUnitPricePaise = rate.pricePaise;
      estimatedPricingQuantityBase = rate.pricingQuantityBase;
    }

    const currentAmt = rate
      ? calculateLineAmountPaise(
          rev.quantityBase,
          rate.pricePaise,
          rate.pricingQuantityBase
        )
      : null;

    if (input.requestType === CUSTOMER_MILK_REQUEST_TYPES.SKIP_DELIVERY) {
      requestedQuantityBase = null;
      estimatedAmountPaise = rate ? 0 : null;
      estimatedDeltaAmountPaise = currentAmt !== null ? -currentAmt : null;
    } else {
      const reqQty = input.requestedQuantityBase ?? 0;
      validateQuantityBaseForProduct(reqQty, product);
      if (reqQty === rev.quantityBase) {
        throw new AppError(
          400,
          'NO_CHANGE_REQUESTED',
          'Requested quantity must be different from the current scheduled quantity.'
        );
      }
      requestedQuantityBase = reqQty;
      if (rate && currentAmt !== null) {
        const nextAmt = calculateLineAmountPaise(
          reqQty,
          rate.pricePaise,
          rate.pricingQuantityBase
        );
        estimatedAmountPaise = nextAmt;
        estimatedDeltaAmountPaise = nextAmt - currentAmt;
      }
    }
  } else if (input.requestType === CUSTOMER_MILK_REQUEST_TYPES.EXTRA_MILK) {
    if (
      applicableShift !== EXCEPTION_APPLICABLE_SHIFTS.MORNING &&
      applicableShift !== EXCEPTION_APPLICABLE_SHIFTS.EVENING
    ) {
      throw new AppError(
        400,
        'SHIFT_REQUIRED',
        'Please select Morning or Evening shift for extra milk.'
      );
    }

    let resolvedProduct: any = null;
    let resolvedRev: any = null;
    if (input.customerSubscriptionId) {
      const owned = await loadOwnedSubscription(input.customerSubscriptionId);
      customerSubscriptionId = owned.sub._id;
      resolvedProduct = owned.product;
      resolvedRev = findRevisionCoveringDate(owned.revs, startDate);
      applicableShift = owned.sub.deliveryShift;
      currentQuantityBase = resolvedRev?.quantityBase ?? 0;
    } else {
      if (!input.productId || !mongoose.Types.ObjectId.isValid(input.productId)) {
        throw new AppError(
          400,
          'PRODUCT_REQUIRED',
          'Select a milk product for your extra milk request.'
        );
      }
      resolvedProduct = await ProductModel.findOne({
        _id: input.productId,
        shopId,
        status: PRODUCT_STATUS.ACTIVE,
      })
        .select(
          '_id name baseUnit displayUnit minimumQuantityBase quantityStepBase status availableForSubscriptions'
        )
        .lean();
      if (
        !resolvedProduct ||
        resolvedProduct.availableForSubscriptions === false
      ) {
        throw new AppError(
          404,
          'PRODUCT_NOT_FOUND',
          'Selected product is not available for subscription extra requests.'
        );
      }
      currentQuantityBase = 0;
    }

    const extraQty = input.extraQuantityBase ?? 0;
    validateQuantityBaseForProduct(extraQty, resolvedProduct);

    // Check shop holiday
    const holidays = await ShopHolidayModel.find({
      shopId,
      status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
      startDate: { $lte: startDate },
      endDateInclusive: { $gte: startDate },
    })
      .select('applicableShift')
      .lean();
    if (
      holidays.some((h) => shiftsOverlap(h.applicableShift, applicableShift))
    ) {
      throw new AppError(
        409,
        'SHOP_HOLIDAY',
        'The shop has a scheduled holiday on this date and shift.'
      );
    }

    // Reject if matching product/shift occurrence is already locked or finalized
    const existingItems = await DeliveryItemModel.find({
      shopId,
      customerId,
      deliveryDate: startDate,
      deliveryShift: applicableShift,
      productId: resolvedProduct._id,
    })
      .select('billingLockStatus status pickupStatus')
      .lean();
    for (const item of existingItems) {
      const check = isFinalizedOrLockedItem(item);
      if (check.blocked) {
        throw new AppError(
          409,
          check.reason === 'LOCKED'
            ? 'OCCURRENCE_INVOICE_LOCKED'
            : 'OCCURRENCE_ALREADY_FINALIZED',
          check.reason === 'LOCKED'
            ? 'This date is already locked by an invoice and cannot be modified.'
            : 'This delivery or pickup has already been completed, collected, or cancelled.'
        );
      }
    }

    productId = resolvedProduct._id;
    productNameSnapshot = resolvedProduct.name;
    baseUnit = resolvedProduct.baseUnit;
    displayUnit = resolvedProduct.displayUnit;
    extraQuantityBase = extraQty;

    const rate = await resolveRateForSubscriptionOrProduct({
      shopId,
      productId: String(resolvedProduct._id),
      dateStr: startDate,
      revision: resolvedRev,
    });
    if (rate) {
      estimatedUnitPricePaise = rate.pricePaise;
      estimatedPricingQuantityBase = rate.pricingQuantityBase;
      const amt = calculateLineAmountPaise(
        extraQty,
        rate.pricePaise,
        rate.pricingQuantityBase
      );
      estimatedAmountPaise = amt;
      estimatedDeltaAmountPaise = amt;
    }
  } else if (input.requestType === CUSTOMER_MILK_REQUEST_TYPES.VACATION) {
    // Reject if any delivery/pickup in range is already completed/collected/invoice-locked
    const itemsInRange = await DeliveryItemModel.find({
      shopId,
      customerId,
      deliveryDate: { $gte: startDate, $lte: endDateInclusive },
    })
      .select('deliveryShift billingLockStatus status pickupStatus')
      .lean();
    for (const item of itemsInRange) {
      if (!shiftsOverlap(applicableShift, item.deliveryShift)) continue;
      const check = isFinalizedOrLockedItem(item);
      if (check.blocked) {
        throw new AppError(
          409,
          check.reason === 'LOCKED'
            ? 'OCCURRENCE_INVOICE_LOCKED'
            : 'OCCURRENCE_ALREADY_FINALIZED',
          check.reason === 'LOCKED'
            ? 'One or more dates in this vacation range are already locked by an invoice.'
            : 'One or more dates in this vacation range already have completed, collected, or cancelled entries.'
        );
      }
    }

    // Reject overlapping scheduled vacation exception
    const existingVacations = await CustomerDeliveryExceptionModel.find({
      shopId,
      customerId,
      exceptionType: CUSTOMER_DELIVERY_EXCEPTION_TYPES.VACATION,
      status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
      startDate: { $lte: endDateInclusive },
      endDateInclusive: { $gte: startDate },
    })
      .select('_id startDate endDateInclusive applicableShift')
      .lean();
    if (
      existingVacations.some((v) =>
        shiftsOverlap(v.applicableShift, applicableShift)
      )
    ) {
      throw new AppError(
        409,
        'OVERLAPPING_VACATION',
        'You already have a scheduled vacation covering some of these dates.'
      );
    }
  } else if (input.requestType === CUSTOMER_MILK_REQUEST_TYPES.VACATION_RESUME) {
    if (
      !input.targetExceptionId ||
      !mongoose.Types.ObjectId.isValid(input.targetExceptionId)
    ) {
      throw new AppError(
        400,
        'VACATION_REQUIRED',
        'Select the scheduled vacation you want to end early or resume.'
      );
    }
    const vacation = await CustomerDeliveryExceptionModel.findOne({
      _id: input.targetExceptionId,
      shopId,
      customerId,
      exceptionType: CUSTOMER_DELIVERY_EXCEPTION_TYPES.VACATION,
      status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
    })
      .select('_id startDate endDateInclusive applicableShift')
      .lean();
    if (!vacation) {
      throw new AppError(
        404,
        'VACATION_NOT_FOUND',
        'Scheduled vacation was not found for your account.'
      );
    }
    if (vacation.endDateInclusive < todayIst) {
      throw new AppError(
        409,
        'VACATION_ALREADY_ENDED',
        'This vacation has already ended.'
      );
    }
    if (startDate < vacation.startDate || startDate > vacation.endDateInclusive) {
      throw new AppError(
        400,
        'INVALID_RESUME_DATE',
        'Resume date must fall within the scheduled vacation dates.'
      );
    }
    targetExceptionId = vacation._id;
    applicableShift = vacation.applicableShift;
  } else if (
    input.requestType === CUSTOMER_MILK_REQUEST_TYPES.SUBSCRIPTION_CHANGE
  ) {
    const { sub, revs, product } = await loadOwnedSubscription(
      input.customerSubscriptionId
    );
    const activeRev =
      findRevisionCoveringDate(revs, startDate) ?? revs[revs.length - 1] ?? null;
    if (!activeRev) {
      throw new AppError(
        400,
        'SUBSCRIPTION_REVISION_NOT_FOUND',
        'Unable to read current subscription schedule.'
      );
    }
    const rawChanges = input.requestedSubscriptionChanges ?? {};
    const cleanedChanges: ICustomerRequestedSubscriptionChanges = {};
    let hasMeaningfulChange = false;

    if (rawChanges.quantityBase !== undefined && rawChanges.quantityBase !== null) {
      validateQuantityBaseForProduct(rawChanges.quantityBase, product);
      if (rawChanges.quantityBase !== activeRev.quantityBase) {
        cleanedChanges.quantityBase = rawChanges.quantityBase;
        hasMeaningfulChange = true;
      }
    }

    if (rawChanges.deliveryShift) {
      if (rawChanges.deliveryShift !== activeRev.deliveryShift) {
        cleanedChanges.deliveryShift = rawChanges.deliveryShift;
        hasMeaningfulChange = true;
      }
    }

    if (rawChanges.frequency) {
      const freqCheck = validateFrequencyConfiguration({
        frequency: rawChanges.frequency,
        selectedWeekdays: rawChanges.selectedWeekdays,
        intervalDays: rawChanges.intervalDays,
      });
      const currentDays = [...(activeRev.selectedWeekdays ?? [])].sort().join(',');
      const nextDays = [...freqCheck.selectedWeekdays].sort().join(',');
      if (
        rawChanges.frequency !== activeRev.frequency ||
        currentDays !== nextDays ||
        (freqCheck.intervalDays ?? null) !== (activeRev.intervalDays ?? null)
      ) {
        cleanedChanges.frequency = rawChanges.frequency;
        cleanedChanges.selectedWeekdays = freqCheck.selectedWeekdays;
        cleanedChanges.intervalDays = freqCheck.intervalDays;
        hasMeaningfulChange = true;
      }
    }

    if (rawChanges.status && rawChanges.status !== sub.status) {
      cleanedChanges.status = rawChanges.status;
      hasMeaningfulChange = true;
    }

    if (!hasMeaningfulChange) {
      throw new AppError(
        400,
        'NO_CHANGE_REQUESTED',
        'Please change at least one subscription setting before submitting.'
      );
    }

    customerSubscriptionId = sub._id;
    productId = product._id;
    productNameSnapshot = product.name;
    baseUnit = product.baseUnit;
    displayUnit = product.displayUnit;
    applicableShift = cleanedChanges.deliveryShift ?? activeRev.deliveryShift;
    currentQuantityBase = activeRev.quantityBase;
    requestedQuantityBase = cleanedChanges.quantityBase ?? null;
    requestedSubscriptionChanges = cleanedChanges;

    const rate = await resolveRateForSubscriptionOrProduct({
      shopId,
      productId: String(product._id),
      dateStr: startDate,
      revision: activeRev,
    });
    if (rate) {
      estimatedUnitPricePaise = rate.pricePaise;
      estimatedPricingQuantityBase = rate.pricingQuantityBase;
      const oldAmt = calculateLineAmountPaise(
        activeRev.quantityBase,
        rate.pricePaise,
        rate.pricingQuantityBase
      );
      if (cleanedChanges.quantityBase) {
        const newAmt = calculateLineAmountPaise(
          cleanedChanges.quantityBase,
          rate.pricePaise,
          rate.pricingQuantityBase
        );
        estimatedAmountPaise = newAmt;
        estimatedDeltaAmountPaise = newAmt - oldAmt;
      } else {
        estimatedAmountPaise = oldAmt;
        estimatedDeltaAmountPaise = 0;
      }
    }
  } else {
    throw new AppError(400, 'INVALID_REQUEST_TYPE', 'Unsupported request type.');
  }

  // Check duplicate & conflicting PENDING requests
  const pendingOverlaps = await CustomerMilkRequestModel.find({
    shopId,
    customerId,
    status: CUSTOMER_MILK_REQUEST_STATUS.PENDING,
    ...(input.requestType === CUSTOMER_MILK_REQUEST_TYPES.SUBSCRIPTION_CHANGE
      ? {}
      : {
          startDate: { $lte: endDateInclusive },
          endDateInclusive: { $gte: startDate },
        }),
  })
    .select(
      '_id requestCode requestType customerSubscriptionId productId targetExceptionId startDate endDateInclusive applicableShift'
    )
    .lean();

  for (const existing of pendingOverlaps) {
    if (input.requestType === CUSTOMER_MILK_REQUEST_TYPES.SUBSCRIPTION_CHANGE) {
      if (
        existing.requestType ===
          CUSTOMER_MILK_REQUEST_TYPES.SUBSCRIPTION_CHANGE &&
        String(existing.customerSubscriptionId ?? '') ===
          String(customerSubscriptionId ?? '')
      ) {
        throw new AppError(
          409,
          'DUPLICATE_PENDING_REQUEST',
          `You already have a pending change request (${existing.requestCode}) for this subscription.`
        );
      }
      continue;
    }

    if (input.requestType === CUSTOMER_MILK_REQUEST_TYPES.VACATION_RESUME) {
      if (
        existing.requestType === CUSTOMER_MILK_REQUEST_TYPES.VACATION_RESUME &&
        String(existing.targetExceptionId ?? '') ===
          String(targetExceptionId ?? '')
      ) {
        throw new AppError(
          409,
          'DUPLICATE_PENDING_REQUEST',
          `You already have a pending resume request (${existing.requestCode}) for this vacation.`
        );
      }
      continue;
    }

    if (
      !datesOverlap(
        startDate,
        endDateInclusive,
        existing.startDate,
        existing.endDateInclusive
      )
    ) {
      continue;
    }
    if (!shiftsOverlap(applicableShift, existing.applicableShift)) {
      continue;
    }

    // Vacation conflicts with any date/shift operational request
    if (
      input.requestType === CUSTOMER_MILK_REQUEST_TYPES.VACATION ||
      existing.requestType === CUSTOMER_MILK_REQUEST_TYPES.VACATION
    ) {
      if (
        input.requestType === CUSTOMER_MILK_REQUEST_TYPES.VACATION &&
        existing.requestType === CUSTOMER_MILK_REQUEST_TYPES.VACATION
      ) {
        throw new AppError(
          409,
          'DUPLICATE_PENDING_REQUEST',
          `You already have a pending vacation request (${existing.requestCode}) covering overlapping dates.`
        );
      }
      if (
        existing.requestType !==
          CUSTOMER_MILK_REQUEST_TYPES.SUBSCRIPTION_CHANGE &&
        existing.requestType !== CUSTOMER_MILK_REQUEST_TYPES.VACATION_RESUME
      ) {
        throw new AppError(
          409,
          'CONFLICTING_PENDING_REQUEST',
          `This request conflicts with your pending request (${existing.requestCode}) on overlapping dates.`
        );
      }
    }

    const sameSub =
      customerSubscriptionId &&
      existing.customerSubscriptionId &&
      String(existing.customerSubscriptionId) === String(customerSubscriptionId);
    const sameProd =
      productId &&
      existing.productId &&
      String(existing.productId) === String(productId);

    if (existing.requestType === input.requestType && (sameSub || sameProd)) {
      throw new AppError(
        409,
        'DUPLICATE_PENDING_REQUEST',
        `You already have a pending request (${existing.requestCode}) for this date and shift.`
      );
    }

    // Skip conflicts with quantity override or extra milk for same subscription/product
    if (sameSub || sameProd) {
      const skipPair =
        (input.requestType === CUSTOMER_MILK_REQUEST_TYPES.SKIP_DELIVERY &&
          (existing.requestType ===
            CUSTOMER_MILK_REQUEST_TYPES.QUANTITY_OVERRIDE ||
            existing.requestType === CUSTOMER_MILK_REQUEST_TYPES.EXTRA_MILK)) ||
        ((input.requestType === CUSTOMER_MILK_REQUEST_TYPES.QUANTITY_OVERRIDE ||
          input.requestType === CUSTOMER_MILK_REQUEST_TYPES.EXTRA_MILK) &&
          existing.requestType === CUSTOMER_MILK_REQUEST_TYPES.SKIP_DELIVERY);
      if (skipPair) {
        throw new AppError(
          409,
          'CONFLICTING_PENDING_REQUEST',
          `This request conflicts with your pending request (${existing.requestCode}) for the same date and shift.`
        );
      }
    }
  }

  return {
    requestType: input.requestType,
    customerSubscriptionId,
    productId,
    productNameSnapshot,
    baseUnit,
    displayUnit,
    targetExceptionId,
    startDate,
    endDateInclusive,
    applicableShift,
    currentQuantityBase,
    requestedQuantityBase,
    extraQuantityBase,
    requestedSubscriptionChanges,
    estimatedUnitPricePaise,
    estimatedPricingQuantityBase,
    estimatedAmountPaise,
    estimatedDeltaAmountPaise,
    reason: trimmedReason,
  };
}

export async function previewCustomerMilkRequest(
  customerId: string,
  shopId: string,
  input: CustomerMilkRequestSubmitInput
) {
  const { shop } = await loadRequestContext(customerId, shopId, {
    requireWriteAccess: true,
  });
  const now = new Date();
  const todayIst = getIstBusinessDateString(now);
  const plan = await validateAndEvaluateRequest({
    customerId,
    shopId,
    input,
    todayIst,
  });

  const policy = resolveEffectiveCustomerRequestPolicy(shop.customerRequestPolicy);
  const evaluation = evaluateRequestAutoApproval({
    policy,
    requestType: plan.requestType,
    startDate: plan.startDate,
    endDateInclusive: plan.endDateInclusive,
    applicableShift: plan.applicableShift,
    currentQuantityBase: plan.currentQuantityBase,
    requestedQuantityBase: plan.requestedQuantityBase,
    now,
  });

  return {
    preview: {
      requestType: plan.requestType,
      customerSubscriptionId: plan.customerSubscriptionId
        ? String(plan.customerSubscriptionId)
        : null,
      productId: plan.productId ? String(plan.productId) : null,
      productName: plan.productNameSnapshot,
      baseUnit: plan.baseUnit,
      displayUnit: plan.displayUnit,
      startDate: plan.startDate,
      endDateInclusive: plan.endDateInclusive,
      applicableShift: plan.applicableShift,
      currentQuantityBase: plan.currentQuantityBase,
      requestedQuantityBase: plan.requestedQuantityBase,
      extraQuantityBase: plan.extraQuantityBase,
      requestedSubscriptionChanges: plan.requestedSubscriptionChanges,
      estimatedUnitPricePaise: plan.estimatedUnitPricePaise,
      estimatedPricingQuantityBase: plan.estimatedPricingQuantityBase,
      estimatedAmountPaise: plan.estimatedAmountPaise,
      estimatedDeltaAmountPaise: plan.estimatedDeltaAmountPaise,
      reason: plan.reason,
      requiresShopApproval: !evaluation.eligibleForAutoApproval,
      policyRuleKey: evaluation.ruleKey,
      approvalMode: evaluation.approvalMode as CustomerRequestApprovalMode,
      cutoffDeadlineAt: evaluation.cutoff.earliestDeadlineAt.toISOString(),
      isLateRequest: evaluation.cutoff.isAfterCutoff,
      willAutoApprove: evaluation.eligibleForAutoApproval,
    },
  };
}

export async function submitCustomerMilkRequest(
  customerId: string,
  shopId: string,
  input: CustomerMilkRequestSubmitInput,
  options?: { now?: Date }
): Promise<{
  request: CustomerMilkRequestDto;
  replayed: boolean;
  autoApplied: boolean;
}> {
  const { customer, shop } = await loadRequestContext(customerId, shopId, {
    requireWriteAccess: true,
  });

  const normalizedKey = input.idempotencyKey?.trim() || undefined;
  if (normalizedKey) {
    const existing = await CustomerMilkRequestModel.findOne({
      shopId,
      customerId,
      idempotencyKey: normalizedKey,
    }).lean();
    if (existing) {
      const prodMetaMap = existing.productId
        ? await loadProductMetaMap(shopId, [String(existing.productId)])
        : new Map();
      return {
        request: serializeRequest(existing, prodMetaMap),
        replayed: true,
        autoApplied:
          existing.status === CUSTOMER_MILK_REQUEST_STATUS.APPLIED &&
          existing.approvalSource ===
            CUSTOMER_REQUEST_APPROVAL_SOURCES.AUTO_POLICY,
      };
    }
  }

  const now = options?.now ?? new Date();
  const todayIst = getIstBusinessDateString(now);
  const plan = await validateAndEvaluateRequest({
    customerId,
    shopId,
    input,
    todayIst,
  });

  const policy = resolveEffectiveCustomerRequestPolicy(shop.customerRequestPolicy);
  const evaluation = evaluateRequestAutoApproval({
    policy,
    requestType: plan.requestType,
    startDate: plan.startDate,
    endDateInclusive: plan.endDateInclusive,
    applicableShift: plan.applicableShift,
    currentQuantityBase: plan.currentQuantityBase,
    requestedQuantityBase: plan.requestedQuantityBase,
    now,
  });

  const productMetaMap = new Map<
    string,
    { name: string; baseUnit: ProductBaseUnit; displayUnit: ProductDisplayUnit }
  >(
    plan.productId && plan.baseUnit && plan.displayUnit
      ? [
          [
            String(plan.productId),
            {
              name: plan.productNameSnapshot ?? 'Milk Product',
              baseUnit: plan.baseUnit,
              displayUnit: plan.displayUnit,
            },
          ],
        ]
      : []
  );

  let created: ICustomerMilkRequest;
  try {
    created = await CustomerMilkRequestModel.create({
      shopId,
      customerId,
      requestCode: generateRequestCode(),
      requestType: plan.requestType,
      status: CUSTOMER_MILK_REQUEST_STATUS.PENDING,
      customerSubscriptionId: plan.customerSubscriptionId,
      productId: plan.productId,
      productNameSnapshot: plan.productNameSnapshot,
      targetExceptionId: plan.targetExceptionId,
      startDate: plan.startDate,
      endDateInclusive: plan.endDateInclusive,
      applicableShift: plan.applicableShift,
      currentQuantityBase: plan.currentQuantityBase,
      requestedQuantityBase: plan.requestedQuantityBase,
      extraQuantityBase: plan.extraQuantityBase,
      requestedSubscriptionChanges: plan.requestedSubscriptionChanges,
      estimatedUnitPricePaise: plan.estimatedUnitPricePaise,
      estimatedPricingQuantityBase: plan.estimatedPricingQuantityBase,
      estimatedAmountPaise: plan.estimatedAmountPaise,
      estimatedDeltaAmountPaise: plan.estimatedDeltaAmountPaise,
      reason: plan.reason,
      policyRuleKey: evaluation.ruleKey,
      cutoffEvaluatedAt: evaluation.cutoff.evaluatedAt,
      cutoffDeadlineAt: evaluation.cutoff.earliestDeadlineAt,
      isLateRequest: evaluation.cutoff.isAfterCutoff,
      ...(normalizedKey ? { idempotencyKey: normalizedKey } : {}),
      createdByRole: 'CUSTOMER',
      submittedAt: now,
      version: 1,
    });
  } catch (err: any) {
    if (err?.code === 11000 && normalizedKey) {
      const existing = await CustomerMilkRequestModel.findOne({
        shopId,
        customerId,
        idempotencyKey: normalizedKey,
      }).lean();
      if (existing) {
        return {
          request: serializeRequest(existing, productMetaMap),
          replayed: true,
          autoApplied:
            existing.status === CUSTOMER_MILK_REQUEST_STATUS.APPLIED &&
            existing.approvalSource ===
              CUSTOMER_REQUEST_APPROVAL_SOURCES.AUTO_POLICY,
        };
      }
    }
    throw err;
  }

  await recordAuditLog({
    shopId,
    actorUserId: customer._id,
    action: 'CUSTOMER_MILK_REQUEST_SUBMITTED',
    entityType: 'CustomerMilkRequest',
    entityId: String(created._id),
    metadata: {
      requestCode: created.requestCode,
      requestType: created.requestType,
      status: created.status,
      startDate: created.startDate,
      endDateInclusive: created.endDateInclusive,
      applicableShift: created.applicableShift,
      policyRuleKey: evaluation.ruleKey,
      isLateRequest: evaluation.cutoff.isAfterCutoff,
      eligibleForAutoApproval: evaluation.eligibleForAutoApproval,
    },
  });

  if (evaluation.eligibleForAutoApproval) {
    try {
      await approveAndApplyCustomerMilkRequest({
        shopId,
        requestId: String(created._id),
        actorUserId: customer._id,
        actorRole: USER_ROLES.CUSTOMER,
        approvalSource: CUSTOMER_REQUEST_APPROVAL_SOURCES.AUTO_POLICY,
        now,
      });
      const freshApplied = await CustomerMilkRequestModel.findById(
        created._id
      ).lean();
      return {
        request: serializeRequest(freshApplied ?? created, productMetaMap),
        replayed: false,
        autoApplied:
          freshApplied?.status === CUSTOMER_MILK_REQUEST_STATUS.APPLIED,
      };
    } catch {
      // Auto-apply rolled back safely to PENDING with sanitized applicationError.
      const freshPending = await CustomerMilkRequestModel.findById(
        created._id
      ).lean();
      if (freshPending?.status === CUSTOMER_MILK_REQUEST_STATUS.PENDING) {
        void emitCommittedBusinessEvent({
          eventId: `req_sub:${String(created._id)}`,
          eventType: BUSINESS_NOTIFICATION_EVENTS.CUSTOMER_REQUEST_SUBMITTED,
          shopId: String(shopId),
          payload: {
            requestId: String(created._id),
            customerId: String(customer._id),
            customerName: customer.fullName,
            requestType: created.requestType,
          },
        });
      }
      return {
        request: serializeRequest(freshPending ?? created, productMetaMap),
        replayed: false,
        autoApplied: false,
      };
    }
  }

  void emitCommittedBusinessEvent({
    eventId: `req_sub:${String(created._id)}`,
    eventType: BUSINESS_NOTIFICATION_EVENTS.CUSTOMER_REQUEST_SUBMITTED,
    shopId: String(shopId),
    payload: {
      requestId: String(created._id),
      customerId: String(customer._id),
      customerName: customer.fullName,
      requestType: created.requestType,
    },
  });

  return {
    request: serializeRequest(created, productMetaMap),
    replayed: false,
    autoApplied: false,
  };
}

async function loadProductMetaMap(shopId: string, productIds: string[]) {
  const uniqueIds = Array.from(
    new Set(productIds.filter((id) => mongoose.Types.ObjectId.isValid(id)))
  );
  if (uniqueIds.length === 0) {
    return new Map<
      string,
      { name: string; baseUnit: ProductBaseUnit; displayUnit: ProductDisplayUnit }
    >();
  }
  const products = await ProductModel.find({
    shopId,
    _id: { $in: uniqueIds.map((id) => new mongoose.Types.ObjectId(id)) },
  })
    .select('_id name baseUnit displayUnit')
    .lean();
  return new Map(
    products.map(
      (p) =>
        [
          String(p._id),
          { name: p.name, baseUnit: p.baseUnit, displayUnit: p.displayUnit },
        ] as const
    )
  );
}

export async function listCustomerMilkRequests(
  customerId: string,
  shopId: string,
  query?: { status?: 'ALL' | CustomerMilkRequestStatus; limit?: number }
) {
  const { customer, shop, eligibility } = await loadRequestContext(
    customerId,
    shopId,
    { requireWriteAccess: false }
  );

  const filter: Record<string, unknown> = { shopId, customerId };
  if (query?.status && query.status !== 'ALL') {
    filter.status = query.status;
  }
  const limit = Math.min(Math.max(query?.limit ?? 50, 1), 100);

  const [rows, allForCounts] = await Promise.all([
    CustomerMilkRequestModel.find(filter)
      .select(
        '_id requestCode requestType status customerSubscriptionId productId productNameSnapshot targetExceptionId startDate endDateInclusive applicableShift currentQuantityBase requestedQuantityBase extraQuantityBase requestedSubscriptionChanges estimatedUnitPricePaise estimatedPricingQuantityBase estimatedAmountPaise estimatedDeltaAmountPaise reason rejectionReason approvalSource policyRuleKey cutoffDeadlineAt isLateRequest ownerOverrideLate appliedEntityType applicationError submittedAt cancelledAt reviewedAt appliedAt'
      )
      .sort({ submittedAt: -1, createdAt: -1 })
      .limit(limit)
      .lean(),
    CustomerMilkRequestModel.find({ shopId, customerId })
      .select('status')
      .lean(),
  ]);

  const prodIds = rows
    .map((r) => (r.productId ? String(r.productId) : ''))
    .filter(Boolean);
  const prodMetaMap = await loadProductMetaMap(shopId, prodIds);

  const counts = {
    pending: 0,
    approved: 0,
    rejected: 0,
    cancelled: 0,
    applied: 0,
    total: allForCounts.length,
  };
  for (const row of allForCounts) {
    if (row.status === CUSTOMER_MILK_REQUEST_STATUS.PENDING) counts.pending += 1;
    else if (row.status === CUSTOMER_MILK_REQUEST_STATUS.APPROVED)
      counts.approved += 1;
    else if (row.status === CUSTOMER_MILK_REQUEST_STATUS.REJECTED)
      counts.rejected += 1;
    else if (row.status === CUSTOMER_MILK_REQUEST_STATUS.CANCELLED)
      counts.cancelled += 1;
    else if (row.status === CUSTOMER_MILK_REQUEST_STATUS.APPLIED)
      counts.applied += 1;
  }

  const canSubmitRequests =
    shop.status === SHOP_STATUS.ACTIVE &&
    !eligibility.subscriptionState.isReadOnly &&
    eligibility.hasActiveSubscriptionModule &&
    customer.status === CUSTOMER_STATUS.ACTIVE;

  return {
    requests: rows.map((r) => serializeRequest(r, prodMetaMap)),
    counts,
    canSubmitRequests,
    subscriptionState: {
      effectiveStatus: eligibility.subscriptionState.effectiveStatus,
      isReadOnly: eligibility.subscriptionState.isReadOnly,
    },
  };
}

export async function cancelCustomerMilkRequest(
  customerId: string,
  shopId: string,
  requestId: string
): Promise<{ request: CustomerMilkRequestDto }> {
  const { customer } = await loadRequestContext(customerId, shopId, {
    requireWriteAccess: true,
  });

  if (!mongoose.Types.ObjectId.isValid(requestId)) {
    throw new AppError(404, 'REQUEST_NOT_FOUND', 'Request not found.');
  }

  const existing = await CustomerMilkRequestModel.findOne({
    _id: requestId,
    shopId,
    customerId,
  });

  if (!existing) {
    throw new AppError(404, 'REQUEST_NOT_FOUND', 'Request not found.');
  }

  if (existing.status !== CUSTOMER_MILK_REQUEST_STATUS.PENDING) {
    throw new AppError(
      409,
      'REQUEST_NOT_CANCELLABLE',
      'Only pending requests can be cancelled.'
    );
  }

  existing.status = CUSTOMER_MILK_REQUEST_STATUS.CANCELLED;
  existing.cancelledAt = new Date();
  existing.cancelledByRole = 'CUSTOMER';
  existing.version = (existing.version ?? 1) + 1;
  await existing.save();

  await recordAuditLog({
    shopId,
    actorUserId: customer._id,
    action: 'CUSTOMER_MILK_REQUEST_CANCELLED',
    entityType: 'CustomerMilkRequest',
    entityId: String(existing._id),
    metadata: {
      requestCode: existing.requestCode,
      requestType: existing.requestType,
    },
  });

  const prodMetaMap = existing.productId
    ? await loadProductMetaMap(shopId, [String(existing.productId)])
    : new Map();

  return {
    request: serializeRequest(existing, prodMetaMap),
  };
}

export async function getCustomerMilkRequestOptions(
  customerId: string,
  shopId: string
) {
  const { customer, shop, eligibility } = await loadRequestContext(
    customerId,
    shopId,
    { requireWriteAccess: false }
  );

  const todayIst = getIstBusinessDateString();
  const maxDateIst = addDaysToBusinessDate(todayIst, MAX_FUTURE_REQUEST_DAYS);

  const [subscriptions, products, prices, upcomingVacations] = await Promise.all([
    CustomerSubscriptionModel.find({ shopId, customerId })
      .select(
        '_id subscriptionCode productId deliveryShift fulfilmentMode status'
      )
      .sort({ subscriptionCode: 1 })
      .lean(),
    ProductModel.find({
      shopId,
      status: PRODUCT_STATUS.ACTIVE,
    })
      .select(
        '_id name category baseUnit displayUnit minimumQuantityBase quantityStepBase availableForSubscriptions'
      )
      .sort({ name: 1 })
      .lean(),
    ProductPriceModel.find({
      shopId,
      status: PRODUCT_PRICE_STATUS.ACTIVE,
    })
      .select('productId pricePaise pricingQuantityBase effectiveFromDate effectiveToDateExclusive status')
      .sort({ effectiveFromDate: 1 })
      .lean(),
    CustomerDeliveryExceptionModel.find({
      shopId,
      customerId,
      exceptionType: CUSTOMER_DELIVERY_EXCEPTION_TYPES.VACATION,
      status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
      endDateInclusive: { $gte: todayIst },
    })
      .select('_id startDate endDateInclusive applicableShift')
      .sort({ startDate: 1 })
      .lean(),
  ]);

  const subIds = subscriptions.map((s) => s._id);
  const revisions =
    subIds.length > 0
      ? await CustomerSubscriptionRevisionModel.find({
          shopId,
          customerId,
          subscriptionId: { $in: subIds },
        })
          .select(
            'subscriptionId revisionNumber effectiveFromDate effectiveToDateExclusive lifecycleStatus quantityBase frequency selectedWeekdays intervalDays deliveryShift pricingMode fixedPricePaise fixedPricingQuantityBase'
          )
          .sort({ revisionNumber: 1 })
          .lean()
      : [];

  const productMap = new Map(products.map((p) => [String(p._id), p] as const));
  const pricesByProduct = new Map<string, typeof prices>();
  for (const pr of prices) {
    const k = String(pr.productId);
    const list = pricesByProduct.get(k) ?? [];
    list.push(pr);
    pricesByProduct.set(k, list);
  }
  const revsBySub = new Map<string, typeof revisions>();
  for (const r of revisions) {
    const k = String(r.subscriptionId);
    const list = revsBySub.get(k) ?? [];
    list.push(r);
    revsBySub.set(k, list);
  }

  const subscriptionOptions = subscriptions
    .map((sub) => {
      const product = productMap.get(String(sub.productId));
      if (!product) return null;
      const subRevs = revsBySub.get(String(sub._id)) ?? [];
      const rev =
        findRevisionCoveringDate(subRevs, todayIst) ??
        subRevs[subRevs.length - 1] ??
        null;
      if (!rev) return null;

      let pricePaise: number | null = null;
      let pricingQuantityBase: number | null = null;
      if (
        rev.pricingMode === SUBSCRIPTION_PRICING_MODES.CUSTOMER_FIXED_RATE &&
        rev.fixedPricePaise &&
        rev.fixedPricingQuantityBase
      ) {
        pricePaise = rev.fixedPricePaise;
        pricingQuantityBase = rev.fixedPricingQuantityBase;
      } else {
        const resolved = resolveEffectiveProductPrice(
          pricesByProduct.get(String(product._id)) ?? [],
          todayIst
        );
        if (resolved) {
          pricePaise = resolved.pricePaise;
          pricingQuantityBase = resolved.pricingQuantityBase;
        }
      }

      return {
        _id: String(sub._id),
        subscriptionCode: sub.subscriptionCode,
        productId: String(product._id),
        productName: product.name,
        baseUnit: product.baseUnit,
        displayUnit: product.displayUnit,
        minimumQuantityBase: product.minimumQuantityBase,
        quantityStepBase: product.quantityStepBase,
        quantityBase: rev.quantityBase,
        deliveryShift: rev.deliveryShift ?? sub.deliveryShift,
        fulfilmentMode: sub.fulfilmentMode,
        frequency: rev.frequency,
        selectedWeekdays: rev.selectedWeekdays ?? [],
        intervalDays: rev.intervalDays ?? null,
        status: sub.status,
        effectivePricePaise: pricePaise,
        effectivePricingQuantityBase: pricingQuantityBase,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  const extraProductOptions = products
    .filter((p) => p.availableForSubscriptions !== false)
    .map((p) => {
      const resolved = resolveEffectiveProductPrice(
        pricesByProduct.get(String(p._id)) ?? [],
        todayIst
      );
      return {
        _id: String(p._id),
        name: p.name,
        category: p.category,
        baseUnit: p.baseUnit,
        displayUnit: p.displayUnit,
        minimumQuantityBase: p.minimumQuantityBase,
        quantityStepBase: p.quantityStepBase,
        effectivePricePaise: resolved?.pricePaise ?? null,
        effectivePricingQuantityBase: resolved?.pricingQuantityBase ?? null,
      };
    });

  const canSubmitRequests =
    shop.status === SHOP_STATUS.ACTIVE &&
    !eligibility.subscriptionState.isReadOnly &&
    eligibility.hasActiveSubscriptionModule &&
    customer.status === CUSTOMER_STATUS.ACTIVE;

  return {
    todayIst,
    maxDateIst,
    canSubmitRequests,
    customerStatus: customer.status,
    subscriptionState: {
      effectiveStatus: eligibility.subscriptionState.effectiveStatus,
      isReadOnly: eligibility.subscriptionState.isReadOnly,
    },
    subscriptions: subscriptionOptions,
    extraProducts: extraProductOptions,
    activeVacations: upcomingVacations.map((v) => ({
      _id: String(v._id),
      startDate: v.startDate,
      endDateInclusive: v.endDateInclusive,
      applicableShift: v.applicableShift,
    })),
  };
}
