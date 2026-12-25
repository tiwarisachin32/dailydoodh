import mongoose, { type Types } from 'mongoose';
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
  EXCEPTION_SCOPE_TYPES,
  EXTRA_RECURRENCE_MODES,
  OPERATIONAL_EXCEPTION_STATUS,
  PICKUP_ITEM_STATUS,
  SHOP_STATUS,
  USER_ROLES,
  type CustomerMilkRequestStatus,
  type CustomerMilkRequestType,
  type CustomerRequestApprovalSource,
  type CustomerRequestPolicyRuleKey,
  type ExceptionApplicableShift,
  type ProductBaseUnit,
  type ProductDisplayUnit,
  type UserRole,
} from '../constants/domain.ts';
import { CustomerModel } from '../models/Customer.ts';
import { CustomerDeliveryExceptionModel } from '../models/CustomerDeliveryException.ts';
import {
  CustomerMilkRequestModel,
  type ICustomerMilkRequest,
} from '../models/CustomerMilkRequest.ts';
import { DeliveryItemModel } from '../models/DeliveryItem.ts';
import { ProductModel } from '../models/Product.ts';
import { ShopModel, type IShop } from '../models/Shop.ts';
import {
  addDaysToBusinessDate,
  getIstBusinessDateString,
} from '../utils/dateTime.ts';
import { AppError } from '../utils/errors.ts';
import { recordAuditLog } from './auditService.ts';
import {
  cancelCustomerDeliveryException,
  createCustomerDeliveryException,
  endCustomerDeliveryExceptionEarly,
  updateCustomerDeliveryException,
} from './customerDeliveryExceptionService.ts';
import {
  assertCustomerPortalFeatureEnabled,
  evaluateShopCustomerPortalEligibility,
} from './customerPortalAuthService.ts';
import {
  evaluateCutoffForOccurrenceRange,
  resolveEffectiveCustomerRequestPolicy,
  resolvePolicyRuleKey,
} from './customerRequestPolicyService.ts';
import {
  transitionCustomerSubscriptionStatus,
  updateCustomerSubscription,
} from './customerSubscriptionService.ts';
import {
  BUSINESS_NOTIFICATION_EVENTS,
  emitCommittedBusinessEvent,
} from './notificationEventService.ts';

function sanitizeApplicationError(err: unknown): string {
  if (err instanceof AppError) {
    return err.message.replace(/\s+/g, ' ').trim().slice(0, 280);
  }
  if (err instanceof Error && err.message) {
    return err.message.replace(/\s+/g, ' ').trim().slice(0, 280);
  }
  return 'Unable to apply this request due to an operational conflict.';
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

async function assertOccurrencesEligibleForApproval(
  shopId: string,
  reqDoc: ICustomerMilkRequest
): Promise<void> {
  if (reqDoc.requestType === CUSTOMER_MILK_REQUEST_TYPES.SUBSCRIPTION_CHANGE) {
    return;
  }
  if (reqDoc.requestType === CUSTOMER_MILK_REQUEST_TYPES.VACATION_RESUME) {
    return;
  }

  const query: Record<string, unknown> = {
    shopId,
    customerId: reqDoc.customerId,
    deliveryDate: {
      $gte: reqDoc.startDate,
      $lte: reqDoc.endDateInclusive || reqDoc.startDate,
    },
  };

  if (
    reqDoc.requestType === CUSTOMER_MILK_REQUEST_TYPES.SKIP_DELIVERY ||
    reqDoc.requestType === CUSTOMER_MILK_REQUEST_TYPES.QUANTITY_OVERRIDE
  ) {
    if (reqDoc.customerSubscriptionId) {
      query.customerSubscriptionId = reqDoc.customerSubscriptionId;
    }
  } else if (reqDoc.requestType === CUSTOMER_MILK_REQUEST_TYPES.EXTRA_MILK) {
    if (reqDoc.productId) {
      query.productId = reqDoc.productId;
    }
  }

  const items = await DeliveryItemModel.find(query)
    .select('deliveryShift billingLockStatus status pickupStatus')
    .lean();

  for (const item of items) {
    if (!shiftsOverlap(reqDoc.applicableShift, item.deliveryShift)) continue;
    const check = isFinalizedOrLockedItem(item);
    if (check.blocked) {
      throw new AppError(
        409,
        check.reason === 'LOCKED'
          ? 'OCCURRENCE_INVOICE_LOCKED'
          : 'OCCURRENCE_ALREADY_FINALIZED',
        check.reason === 'LOCKED'
          ? 'One or more affected occurrences are locked by an invoice and cannot be modified.'
          : 'One or more affected occurrences have already been completed, collected, or cancelled.'
      );
    }
  }
}

function extractEntityId(result: unknown): string | null {
  if (!result || typeof result !== 'object') return null;
  const record = result as Record<string, unknown>;
  const exception = record.exception as Record<string, unknown> | undefined;
  if (exception && exception._id) return String(exception._id);
  const subscription = record.subscription as Record<string, unknown> | undefined;
  if (subscription && subscription._id) return String(subscription._id);
  if (record._id) return String(record._id);
  return null;
}

export interface ShopCustomerRequestItemDto {
  _id: string;
  requestCode: string;
  requestType: CustomerMilkRequestType;
  status: CustomerMilkRequestStatus;
  customerId: string;
  customerName: string;
  customerCode: string;
  customerMobile: string;
  customerStatus: string;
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
  requestedSubscriptionChanges: ICustomerMilkRequest['requestedSubscriptionChanges'];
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
  appliedEntityId: string | null;
  applicationError: string | null;
  applicationAttempts: number;
  submittedAt: string;
  cancelledAt: string | null;
  reviewedAt: string | null;
  appliedAt: string | null;
}

function serializeShopRequest(
  doc: Partial<ICustomerMilkRequest> & {
    _id: unknown;
    customerId: unknown;
    requestCode: string;
    requestType: CustomerMilkRequestType;
    status: CustomerMilkRequestStatus;
    startDate: string;
    endDateInclusive: string;
    applicableShift: ExceptionApplicableShift;
    submittedAt: Date | string;
  },
  customerMap: Map<
    string,
    { fullName: string; customerCode: string; mobile: string; status: string }
  >,
  productMap: Map<
    string,
    { name: string; baseUnit: ProductBaseUnit; displayUnit: ProductDisplayUnit }
  >
): ShopCustomerRequestItemDto {
  const cId = String(doc.customerId);
  const cMeta = customerMap.get(cId);
  const pId = doc.productId ? String(doc.productId) : null;
  const pMeta = pId ? productMap.get(pId) : null;

  return {
    _id: String(doc._id),
    requestCode: doc.requestCode,
    requestType: doc.requestType,
    status: doc.status,
    customerId: cId,
    customerName: cMeta?.fullName ?? 'Customer',
    customerCode: cMeta?.customerCode ?? '—',
    customerMobile: cMeta?.mobile ?? '—',
    customerStatus: cMeta?.status ?? CUSTOMER_STATUS.ACTIVE,
    customerSubscriptionId: doc.customerSubscriptionId
      ? String(doc.customerSubscriptionId)
      : null,
    productId: pId,
    productName: doc.productNameSnapshot ?? pMeta?.name ?? null,
    baseUnit: pMeta?.baseUnit ?? null,
    displayUnit: pMeta?.displayUnit ?? null,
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
          selectedWeekdays:
            doc.requestedSubscriptionChanges.selectedWeekdays ?? [],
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
    appliedEntityId: doc.appliedEntityId ? String(doc.appliedEntityId) : null,
    applicationError: doc.applicationError ?? null,
    applicationAttempts:
      typeof doc.applicationAttempts === 'number' ? doc.applicationAttempts : 0,
    submittedAt: new Date(doc.submittedAt).toISOString(),
    cancelledAt: doc.cancelledAt
      ? new Date(doc.cancelledAt).toISOString()
      : null,
    reviewedAt: doc.reviewedAt ? new Date(doc.reviewedAt).toISOString() : null,
    appliedAt: doc.appliedAt ? new Date(doc.appliedAt).toISOString() : null,
  };
}

export async function listShopCustomerRequests(
  shopId: string,
  query?: {
    status?: 'ALL' | CustomerMilkRequestStatus;
    requestType?: 'ALL' | CustomerMilkRequestType;
    shift?: 'ALL' | ExceptionApplicableShift;
    customerId?: string;
    page?: number;
    limit?: number;
  }
) {
  assertCustomerPortalFeatureEnabled();

  const shop = await ShopModel.findById(shopId)
    .select('_id status customerRequestPolicy')
    .lean<Pick<IShop, '_id' | 'status' | 'customerRequestPolicy'> | null>();
  if (!shop) {
    throw new AppError(404, 'SHOP_NOT_FOUND', 'Milk shop not found.');
  }

  const filter: Record<string, unknown> = { shopId };
  if (query?.status && query.status !== 'ALL') {
    filter.status = query.status;
  }
  if (query?.requestType && query.requestType !== 'ALL') {
    filter.requestType = query.requestType;
  }
  if (query?.shift && query.shift !== 'ALL') {
    filter.applicableShift = query.shift;
  }
  if (query?.customerId && mongoose.Types.ObjectId.isValid(query.customerId)) {
    filter.customerId = query.customerId;
  }

  const limit = Math.min(Math.max(query?.limit ?? 30, 1), 100);
  const page = Math.max(query?.page ?? 1, 1);
  const skip = (page - 1) * limit;

  const [rows, total, allStatuses] = await Promise.all([
    CustomerMilkRequestModel.find(filter)
      .select(
        '_id customerId requestCode requestType status customerSubscriptionId productId productNameSnapshot targetExceptionId startDate endDateInclusive applicableShift currentQuantityBase requestedQuantityBase extraQuantityBase requestedSubscriptionChanges estimatedUnitPricePaise estimatedPricingQuantityBase estimatedAmountPaise estimatedDeltaAmountPaise reason rejectionReason approvalSource policyRuleKey cutoffDeadlineAt isLateRequest ownerOverrideLate appliedEntityType appliedEntityId applicationError applicationAttempts submittedAt cancelledAt reviewedAt appliedAt'
      )
      .sort({ submittedAt: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    CustomerMilkRequestModel.countDocuments(filter),
    CustomerMilkRequestModel.find({ shopId }).select('status').lean(),
  ]);

  const customerIds = Array.from(new Set(rows.map((r) => String(r.customerId))));
  const productIds = Array.from(
    new Set(rows.map((r) => (r.productId ? String(r.productId) : '')).filter(Boolean))
  );

  const [customers, products] = await Promise.all([
    customerIds.length > 0
      ? CustomerModel.find({
          shopId,
          _id: { $in: customerIds.map((id) => new mongoose.Types.ObjectId(id)) },
        })
          .select('_id fullName customerCode mobile status')
          .lean()
      : Promise.resolve([]),
    productIds.length > 0
      ? ProductModel.find({
          shopId,
          _id: { $in: productIds.map((id) => new mongoose.Types.ObjectId(id)) },
        })
          .select('_id name baseUnit displayUnit')
          .lean()
      : Promise.resolve([]),
  ]);

  const customerMap = new Map(
    customers.map(
      (c) =>
        [
          String(c._id),
          {
            fullName: c.fullName,
            customerCode: c.customerCode,
            mobile: c.mobile,
            status: c.status,
          },
        ] as const
    )
  );
  const productMap = new Map(
    products.map(
      (p) =>
        [
          String(p._id),
          {
            name: p.name,
            baseUnit: p.baseUnit,
            displayUnit: p.displayUnit,
          },
        ] as const
    )
  );

  const counts = {
    pending: 0,
    approved: 0,
    rejected: 0,
    cancelled: 0,
    applied: 0,
    total: allStatuses.length,
  };
  for (const row of allStatuses) {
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

  return {
    items: rows.map((row) => serializeShopRequest(row, customerMap, productMap)),
    counts,
    policy: resolveEffectiveCustomerRequestPolicy(shop.customerRequestPolicy),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(Math.ceil(total / limit), 1),
    },
  };
}

export async function approveAndApplyCustomerMilkRequest(params: {
  shopId: string;
  requestId: string;
  actorUserId: Types.ObjectId | string;
  actorRole: UserRole;
  approvalSource: CustomerRequestApprovalSource;
  note?: string | null;
  now?: Date;
}) {
  assertCustomerPortalFeatureEnabled();

  if (!mongoose.Types.ObjectId.isValid(params.requestId)) {
    throw new AppError(404, 'REQUEST_NOT_FOUND', 'Customer request not found.');
  }

  const now = params.now ?? new Date();
  const todayIst = getIstBusinessDateString(now);

  const [shop, reqDoc] = await Promise.all([
    ShopModel.findById(params.shopId)
      .select('_id status customerRequestPolicy storePickupSettings posSettings')
      .lean<Pick<
        IShop,
        '_id' | 'status' | 'customerRequestPolicy' | 'storePickupSettings' | 'posSettings'
      > | null>(),
    CustomerMilkRequestModel.findOne({
      _id: params.requestId,
      shopId: params.shopId,
    }),
  ]);

  if (!shop) {
    throw new AppError(404, 'SHOP_NOT_FOUND', 'Milk shop not found.');
  }
  if (!reqDoc) {
    throw new AppError(404, 'REQUEST_NOT_FOUND', 'Customer request not found.');
  }
  if (reqDoc.status !== CUSTOMER_MILK_REQUEST_STATUS.PENDING) {
    throw new AppError(
      409,
      'REQUEST_ALREADY_PROCESSED',
      'This customer request has already been processed or cancelled.'
    );
  }

  if (shop.status !== SHOP_STATUS.ACTIVE) {
    throw new AppError(
      403,
      'SHOP_INACTIVE',
      'Customer requests cannot be approved while the shop is inactive.'
    );
  }
  const eligibility = await evaluateShopCustomerPortalEligibility(
    shop as unknown as IShop
  );
  if (eligibility.subscriptionState.isReadOnly) {
    throw new AppError(
      403,
      'SHOP_READ_ONLY',
      'Customer requests cannot be approved while the shop subscription is read-only.'
    );
  }
  if (!eligibility.hasActiveSubscriptionModule) {
    throw new AppError(
      403,
      'MODULE_NOT_ENTITLED',
      'Approving milk requests requires an active Delivery or Store Pickup entitlement.'
    );
  }

  const customer = await CustomerModel.findOne({
    _id: reqDoc.customerId,
    shopId: params.shopId,
  })
    .select('_id fullName customerCode mobile status')
    .lean();
  if (!customer || customer.status !== CUSTOMER_STATUS.ACTIVE) {
    throw new AppError(
      409,
      'CUSTOMER_INACTIVE',
      'Requests cannot be approved while the customer account is inactive.'
    );
  }

  // Re-evaluate cutoff server-side for every affected occurrence
  const policy = resolveEffectiveCustomerRequestPolicy(shop.customerRequestPolicy);
  const cutoff = evaluateCutoffForOccurrenceRange({
    startDate: reqDoc.startDate,
    endDateInclusive: reqDoc.endDateInclusive,
    applicableShift: reqDoc.applicableShift,
    policy,
    now,
  });

  if (
    params.approvalSource === CUSTOMER_REQUEST_APPROVAL_SOURCES.AUTO_POLICY &&
    cutoff.isAfterCutoff
  ) {
    throw new AppError(
      409,
      'CUTOFF_PASSED',
      'Automatic approval cannot apply requests after the shift cutoff.'
    );
  }

  if (
    params.approvalSource === CUSTOMER_REQUEST_APPROVAL_SOURCES.MANUAL &&
    cutoff.isAfterCutoff &&
    !policy.allowOwnerLateApproval
  ) {
    throw new AppError(
      409,
      'LATE_APPROVAL_DISABLED',
      'Cutoff has passed and late manual approval is disabled in your request policy settings.'
    );
  }

  // Revalidate no invoice-locked or finalized delivery/pickup items exist
  await assertOccurrencesEligibleForApproval(params.shopId, reqDoc);

  const policyRuleKey =
    reqDoc.policyRuleKey ??
    resolvePolicyRuleKey({
      requestType: reqDoc.requestType,
      currentQuantityBase: reqDoc.currentQuantityBase,
      requestedQuantityBase: reqDoc.requestedQuantityBase,
    });
  const ownerOverrideLate =
    params.approvalSource === CUSTOMER_REQUEST_APPROVAL_SOURCES.MANUAL &&
    cutoff.isAfterCutoff;

  // Atomic conditional claim lock to prevent duplicate/concurrent approvals
  const claimed = await CustomerMilkRequestModel.findOneAndUpdate(
    {
      _id: reqDoc._id,
      shopId: params.shopId,
      status: CUSTOMER_MILK_REQUEST_STATUS.PENDING,
      version: reqDoc.version,
    },
    {
      $set: {
        status: CUSTOMER_MILK_REQUEST_STATUS.APPROVED,
        approvalSource: params.approvalSource,
        policyRuleKey,
        cutoffEvaluatedAt: cutoff.evaluatedAt,
        cutoffDeadlineAt: cutoff.earliestDeadlineAt,
        isLateRequest: cutoff.isAfterCutoff,
        ownerOverrideLate,
        reviewedAt: now,
        reviewedBy:
          params.approvalSource === CUSTOMER_REQUEST_APPROVAL_SOURCES.MANUAL
            ? params.actorUserId
            : null,
        lastApplicationAttemptAt: now,
        applicationError: null,
      },
      $inc: { version: 1, applicationAttempts: 1 },
    },
    { new: true }
  );

  if (!claimed) {
    throw new AppError(
      409,
      'REQUEST_ALREADY_PROCESSED',
      'This customer request was already approved, rejected, or cancelled.'
    );
  }

  const baseIdempKey = `creq-apply-${String(claimed._id)}`;
  const effectiveReason =
    params.note?.trim() ||
    claimed.reason?.trim() ||
    `Applied customer request ${claimed.requestCode}`;

  try {
    let appliedEntityType: 'CustomerDeliveryException' | 'CustomerSubscription';
    let appliedEntityId: string | null = null;

    if (claimed.requestType === CUSTOMER_MILK_REQUEST_TYPES.SKIP_DELIVERY) {
      const res = await createCustomerDeliveryException({
        shopId: params.shopId,
        actorUserId: params.actorUserId,
        actorRole: params.actorRole,
        input: {
          customerId: String(claimed.customerId),
          exceptionType: CUSTOMER_DELIVERY_EXCEPTION_TYPES.SKIP_DELIVERY,
          scopeType: EXCEPTION_SCOPE_TYPES.SPECIFIC_SUBSCRIPTION,
          customerSubscriptionId: claimed.customerSubscriptionId
            ? String(claimed.customerSubscriptionId)
            : null,
          productId: claimed.productId ? String(claimed.productId) : null,
          startDate: claimed.startDate,
          endDateInclusive: claimed.startDate,
          applicableShift: claimed.applicableShift,
          reason: effectiveReason,
          autoReconcileToday: true,
          idempotencyKey: baseIdempKey,
        },
      });
      appliedEntityType = 'CustomerDeliveryException';
      appliedEntityId = extractEntityId(res);
    } else if (
      claimed.requestType === CUSTOMER_MILK_REQUEST_TYPES.QUANTITY_OVERRIDE
    ) {
      const res = await createCustomerDeliveryException({
        shopId: params.shopId,
        actorUserId: params.actorUserId,
        actorRole: params.actorRole,
        input: {
          customerId: String(claimed.customerId),
          exceptionType: CUSTOMER_DELIVERY_EXCEPTION_TYPES.QUANTITY_OVERRIDE,
          scopeType: EXCEPTION_SCOPE_TYPES.SPECIFIC_SUBSCRIPTION,
          customerSubscriptionId: claimed.customerSubscriptionId
            ? String(claimed.customerSubscriptionId)
            : null,
          productId: claimed.productId ? String(claimed.productId) : null,
          startDate: claimed.startDate,
          endDateInclusive: claimed.startDate,
          applicableShift: claimed.applicableShift,
          overrideQuantityBase: claimed.requestedQuantityBase ?? null,
          reason: effectiveReason,
          autoReconcileToday: true,
          idempotencyKey: baseIdempKey,
        },
      });
      appliedEntityType = 'CustomerDeliveryException';
      appliedEntityId = extractEntityId(res);
    } else if (claimed.requestType === CUSTOMER_MILK_REQUEST_TYPES.EXTRA_MILK) {
      const res = await createCustomerDeliveryException({
        shopId: params.shopId,
        actorUserId: params.actorUserId,
        actorRole: params.actorRole,
        input: {
          customerId: String(claimed.customerId),
          exceptionType: CUSTOMER_DELIVERY_EXCEPTION_TYPES.EXTRA_REQUIREMENT,
          scopeType: claimed.customerSubscriptionId
            ? EXCEPTION_SCOPE_TYPES.SPECIFIC_SUBSCRIPTION
            : EXCEPTION_SCOPE_TYPES.SPECIFIC_PRODUCT,
          customerSubscriptionId: claimed.customerSubscriptionId
            ? String(claimed.customerSubscriptionId)
            : null,
          productId: claimed.productId ? String(claimed.productId) : null,
          startDate: claimed.startDate,
          endDateInclusive: claimed.startDate,
          applicableShift: claimed.applicableShift,
          extraQuantityBase: claimed.extraQuantityBase ?? null,
          recurrenceMode: EXTRA_RECURRENCE_MODES.SINGLE_DATE,
          reason: effectiveReason,
          autoReconcileToday: true,
          idempotencyKey: baseIdempKey,
        },
      });
      appliedEntityType = 'CustomerDeliveryException';
      appliedEntityId = extractEntityId(res);
    } else if (claimed.requestType === CUSTOMER_MILK_REQUEST_TYPES.VACATION) {
      const res = await createCustomerDeliveryException({
        shopId: params.shopId,
        actorUserId: params.actorUserId,
        actorRole: params.actorRole,
        input: {
          customerId: String(claimed.customerId),
          exceptionType: CUSTOMER_DELIVERY_EXCEPTION_TYPES.VACATION,
          scopeType: EXCEPTION_SCOPE_TYPES.ALL_CUSTOMER_SUBSCRIPTIONS,
          startDate: claimed.startDate,
          endDateInclusive: claimed.endDateInclusive || claimed.startDate,
          applicableShift: claimed.applicableShift,
          reason: effectiveReason,
          autoReconcileToday: true,
          idempotencyKey: baseIdempKey,
        },
      });
      appliedEntityType = 'CustomerDeliveryException';
      appliedEntityId = extractEntityId(res);
    } else if (
      claimed.requestType === CUSTOMER_MILK_REQUEST_TYPES.VACATION_RESUME
    ) {
      if (!claimed.targetExceptionId) {
        throw new AppError(
          400,
          'VACATION_REQUIRED',
          'Target vacation record is missing for this resume request.'
        );
      }
      const vacation = await CustomerDeliveryExceptionModel.findOne({
        _id: claimed.targetExceptionId,
        shopId: params.shopId,
        customerId: claimed.customerId,
        exceptionType: CUSTOMER_DELIVERY_EXCEPTION_TYPES.VACATION,
        status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
      }).lean();
      if (!vacation) {
        throw new AppError(
          409,
          'VACATION_NOT_FOUND',
          'The scheduled vacation is no longer active.'
        );
      }
      const newEndDate = addDaysToBusinessDate(claimed.startDate, -1);
      let res: unknown;
      if (vacation.startDate > todayIst && claimed.startDate <= vacation.startDate) {
        res = await cancelCustomerDeliveryException({
          shopId: params.shopId,
          exceptionId: String(vacation._id),
          actorUserId: params.actorUserId,
          actorRole: params.actorRole,
          reason: effectiveReason,
          restorePendingToday: true,
        });
      } else if (vacation.startDate > todayIst) {
        res = await updateCustomerDeliveryException({
          shopId: params.shopId,
          exceptionId: String(vacation._id),
          actorUserId: params.actorUserId,
          actorRole: params.actorRole,
          input: {
            endDateInclusive: newEndDate,
            reason: effectiveReason,
            autoReconcileToday: true,
          },
        });
      } else {
        res = await endCustomerDeliveryExceptionEarly({
          shopId: params.shopId,
          exceptionId: String(vacation._id),
          actorUserId: params.actorUserId,
          actorRole: params.actorRole,
          endDateInclusive: newEndDate,
          reason: effectiveReason,
        });
      }
      appliedEntityType = 'CustomerDeliveryException';
      appliedEntityId = extractEntityId(res) ?? String(vacation._id);
    } else if (
      claimed.requestType === CUSTOMER_MILK_REQUEST_TYPES.SUBSCRIPTION_CHANGE
    ) {
      if (!claimed.customerSubscriptionId) {
        throw new AppError(
          400,
          'SUBSCRIPTION_REQUIRED',
          'Target subscription is missing for this change request.'
        );
      }
      const subId = String(claimed.customerSubscriptionId);
      const changes = claimed.requestedSubscriptionChanges ?? {};
      const hasFieldChanges =
        (typeof changes.quantityBase === 'number' && changes.quantityBase > 0) ||
        Boolean(changes.deliveryShift) ||
        Boolean(changes.frequency);
      let lastRes: unknown = null;

      if (changes.status) {
        lastRes = await transitionCustomerSubscriptionStatus(
          params.shopId,
          subId,
          params.actorUserId,
          {
            status: changes.status as
              | typeof CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE
              | typeof CUSTOMER_SUBSCRIPTION_STATUS.PAUSED
              | typeof CUSTOMER_SUBSCRIPTION_STATUS.STOPPED,
            effectiveDate: claimed.startDate,
            reason: effectiveReason,
          }
        );
      }
      if (hasFieldChanges) {
        lastRes = await updateCustomerSubscription(
          params.shopId,
          subId,
          params.actorUserId,
          {
            effectiveFromDate: claimed.startDate,
            ...(typeof changes.quantityBase === 'number' &&
            changes.quantityBase > 0
              ? { quantityBase: changes.quantityBase }
              : {}),
            ...(changes.deliveryShift
              ? { deliveryShift: changes.deliveryShift }
              : {}),
            ...(changes.frequency ? { frequency: changes.frequency } : {}),
            ...(changes.frequency && changes.selectedWeekdays?.length
              ? { selectedWeekdays: changes.selectedWeekdays }
              : {}),
            ...(changes.frequency && changes.intervalDays
              ? { intervalDays: changes.intervalDays }
              : {}),
            changeReason: effectiveReason,
          }
        );
      }
      appliedEntityType = 'CustomerSubscription';
      appliedEntityId = extractEntityId(lastRes) ?? subId;
    } else {
      throw new AppError(
        400,
        'INVALID_REQUEST_TYPE',
        'Unsupported customer request type.'
      );
    }

    const appliedAt = new Date();
    const appliedDoc = await CustomerMilkRequestModel.findOneAndUpdate(
      {
        _id: claimed._id,
        shopId: params.shopId,
        status: CUSTOMER_MILK_REQUEST_STATUS.APPROVED,
      },
      {
        $set: {
          status: CUSTOMER_MILK_REQUEST_STATUS.APPLIED,
          appliedAt,
          appliedEntityType,
          appliedEntityId:
            appliedEntityId && mongoose.Types.ObjectId.isValid(appliedEntityId)
              ? new mongoose.Types.ObjectId(appliedEntityId)
              : null,
          applicationError: null,
        },
        $inc: { version: 1 },
      },
      { new: true }
    );

    await recordAuditLog({
      shopId: params.shopId,
      actorUserId: params.actorUserId,
      action:
        params.approvalSource === CUSTOMER_REQUEST_APPROVAL_SOURCES.AUTO_POLICY
          ? 'CUSTOMER_MILK_REQUEST_AUTO_APPLIED'
          : 'CUSTOMER_MILK_REQUEST_APPROVED_AND_APPLIED',
      entityType: 'CustomerMilkRequest',
      entityId: String(claimed._id),
      metadata: {
        requestCode: claimed.requestCode,
        requestType: claimed.requestType,
        approvalSource: params.approvalSource,
        policyRuleKey,
        ownerOverrideLate,
        isLateRequest: cutoff.isAfterCutoff,
        appliedEntityType,
        appliedEntityId,
      },
    });

    const prodMeta = claimed.productId
      ? await ProductModel.findOne({ _id: claimed.productId, shopId: params.shopId })
          .select('_id name baseUnit displayUnit')
          .lean()
      : null;

    const customerMap = new Map([
      [
        String(customer._id),
        {
          fullName: customer.fullName,
          customerCode: customer.customerCode,
          mobile: customer.mobile,
          status: customer.status,
        },
      ],
    ]);
    const productMap = new Map(
      prodMeta
        ? [
            [
              String(prodMeta._id),
              {
                name: prodMeta.name,
                baseUnit: prodMeta.baseUnit,
                displayUnit: prodMeta.displayUnit,
              },
            ],
          ]
        : []
    );

    void emitCommittedBusinessEvent({
      eventId: `req_app:${String(claimed._id)}`,
      eventType: BUSINESS_NOTIFICATION_EVENTS.CUSTOMER_REQUEST_APPROVED,
      shopId: String(params.shopId),
      payload: {
        requestId: String(claimed._id),
        customerId: String(customer._id),
        customerName: customer.fullName,
        requestType: claimed.requestType,
        startDate: claimed.startDate,
        endDateInclusive: claimed.endDateInclusive,
      },
    });

    return {
      request: serializeShopRequest(appliedDoc ?? claimed, customerMap, productMap),
    };
  } catch (err) {
    const safeError = sanitizeApplicationError(err);

    // Roll back APPROVED -> PENDING so request remains recoverable and never falsely reports success
    await CustomerMilkRequestModel.findOneAndUpdate(
      {
        _id: claimed._id,
        shopId: params.shopId,
        status: CUSTOMER_MILK_REQUEST_STATUS.APPROVED,
      },
      {
        $set: {
          status: CUSTOMER_MILK_REQUEST_STATUS.PENDING,
          reviewedAt: null,
          reviewedBy: null,
          approvalSource: null,
          ownerOverrideLate: false,
          applicationError: safeError,
        },
        $inc: { version: 1 },
      }
    );

    await recordAuditLog({
      shopId: params.shopId,
      actorUserId: params.actorUserId,
      action: 'CUSTOMER_MILK_REQUEST_APPLICATION_FAILED',
      entityType: 'CustomerMilkRequest',
      entityId: String(claimed._id),
      metadata: {
        requestCode: claimed.requestCode,
        requestType: claimed.requestType,
        approvalSource: params.approvalSource,
        error: safeError,
      },
    });

    throw err;
  }
}

export async function rejectCustomerMilkRequest(params: {
  shopId: string;
  requestId: string;
  actorUserId: Types.ObjectId | string;
  rejectionReason: string;
}) {
  assertCustomerPortalFeatureEnabled();

  if (!mongoose.Types.ObjectId.isValid(params.requestId)) {
    throw new AppError(404, 'REQUEST_NOT_FOUND', 'Customer request not found.');
  }

  const trimmedReason = params.rejectionReason.trim();
  if (!trimmedReason) {
    throw new AppError(
      400,
      'REJECTION_REASON_REQUIRED',
      'Please provide a rejection reason.'
    );
  }

  const now = new Date();
  const updated = await CustomerMilkRequestModel.findOneAndUpdate(
    {
      _id: params.requestId,
      shopId: params.shopId,
      status: CUSTOMER_MILK_REQUEST_STATUS.PENDING,
    },
    {
      $set: {
        status: CUSTOMER_MILK_REQUEST_STATUS.REJECTED,
        reviewedAt: now,
        reviewedBy: params.actorUserId,
        rejectionReason: trimmedReason.slice(0, 240),
        applicationError: null,
      },
      $inc: { version: 1 },
    },
    { new: true }
  );

  if (!updated) {
    const exists = await CustomerMilkRequestModel.findOne({
      _id: params.requestId,
      shopId: params.shopId,
    })
      .select('status')
      .lean();
    if (!exists) {
      throw new AppError(404, 'REQUEST_NOT_FOUND', 'Customer request not found.');
    }
    throw new AppError(
      409,
      'REQUEST_ALREADY_PROCESSED',
      'Only pending customer requests can be rejected.'
    );
  }

  await recordAuditLog({
    shopId: params.shopId,
    actorUserId: params.actorUserId,
    action: 'CUSTOMER_MILK_REQUEST_REJECTED',
    entityType: 'CustomerMilkRequest',
    entityId: String(updated._id),
    metadata: {
      requestCode: updated.requestCode,
      requestType: updated.requestType,
      rejectionReason: updated.rejectionReason,
    },
  });

  const [customer, product] = await Promise.all([
    CustomerModel.findOne({ _id: updated.customerId, shopId: params.shopId })
      .select('_id fullName customerCode mobile status')
      .lean(),
    updated.productId
      ? ProductModel.findOne({ _id: updated.productId, shopId: params.shopId })
          .select('_id name baseUnit displayUnit')
          .lean()
      : Promise.resolve(null),
  ]);

  const customerMap = new Map(
    customer
      ? [
          [
            String(customer._id),
            {
              fullName: customer.fullName,
              customerCode: customer.customerCode,
              mobile: customer.mobile,
              status: customer.status,
            },
          ],
        ]
      : []
  );
  const productMap = new Map(
    product
      ? [
          [
            String(product._id),
            {
              name: product.name,
              baseUnit: product.baseUnit,
              displayUnit: product.displayUnit,
            },
          ],
        ]
      : []
  );

  void emitCommittedBusinessEvent({
    eventId: `req_rej:${String(updated._id)}`,
    eventType: BUSINESS_NOTIFICATION_EVENTS.CUSTOMER_REQUEST_REJECTED,
    shopId: String(params.shopId),
    payload: {
      requestId: String(updated._id),
      customerId: String(updated.customerId),
      requestType: updated.requestType,
      startDate: updated.startDate,
    },
  });

  return {
    request: serializeShopRequest(updated, customerMap, productMap),
  };
}
