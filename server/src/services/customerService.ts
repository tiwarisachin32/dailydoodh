import mongoose, { type ClientSession, type Types } from 'mongoose';
import {
  CUSTOMER_PORTAL_ACCESS_STATUS,
  CUSTOMER_STATUS,
  CUSTOMER_SUBSCRIPTION_STATUS,
  DELIVERY_SHIFTS,
  EMPLOYEE_PROFILE_STATUS,
  NOTIFICATION_DEVICE_REVOCATION_REASONS,
  OPENING_BALANCE_TYPES,
  ROUTE_STATUS,
  type CustomerStatus,
  type DeliveryShift,
  type OpeningBalanceType,
} from '../constants/domain.ts';
import { CustomerModel, type ICustomer } from '../models/Customer.ts';
import { CustomerAssignmentHistoryModel } from '../models/CustomerAssignmentHistory.ts';
import { CustomerStatusHistoryModel } from '../models/CustomerStatusHistory.ts';
import { CustomerSubscriptionModel } from '../models/CustomerSubscription.ts';
import { CustomerSubscriptionRevisionModel } from '../models/CustomerSubscriptionRevision.ts';
import { DeliveryRouteModel } from '../models/DeliveryRoute.ts';
import { EmployeeProfileModel } from '../models/EmployeeProfile.ts';
import { OpeningBalanceHistoryModel } from '../models/OpeningBalanceHistory.ts';
import { ShopModel } from '../models/Shop.ts';
import {
  getIstBusinessDateString,
  isValidBusinessDateString,
} from '../utils/dateTime.ts';
import { AppError } from '../utils/errors.ts';
import {
  escapeCsvCell,
  escapeRegex,
  isValidIndianMobile,
  normalizeMobile,
} from '../utils/sanitize.ts';
import { recordAuditLog } from './auditService.ts';
import { revokeAllDeviceTokensForCustomer } from './notificationDeviceService.ts';
import { getCustomerVacationStatus } from './customerDeliveryExceptionService.ts';
import { countsTowardCustomerLimit } from './entitlementService.ts';
import {
  BUSINESS_NOTIFICATION_EVENTS,
  emitCommittedBusinessEvent,
} from './notificationEventService.ts';
import {
  releaseCustomerCapacity,
  reserveCustomerCapacityAndCodes,
  runCapacityTransaction,
} from './shopCounterService.ts';

export function validateOpeningBalanceInput(input: {
  openingBalanceType: OpeningBalanceType;
  openingBalancePaise: number;
  openingBalanceAsOfDate?: string | null;
}) {
  if (
    !Number.isInteger(input.openingBalancePaise) ||
    input.openingBalancePaise < 0
  ) {
    throw new AppError(
      400,
      'INVALID_OPENING_BALANCE',
      'Opening balance amount must be a non-negative integer in paise.'
    );
  }

  if (
    input.openingBalanceType === OPENING_BALANCE_TYPES.NONE &&
    input.openingBalancePaise !== 0
  ) {
    throw new AppError(
      400,
      'INVALID_OPENING_BALANCE',
      'Opening balance amount must be 0 when balance type is NONE.'
    );
  }

  if (
    (input.openingBalanceType === OPENING_BALANCE_TYPES.DUE ||
      input.openingBalanceType === OPENING_BALANCE_TYPES.ADVANCE) &&
    input.openingBalancePaise <= 0
  ) {
    throw new AppError(
      400,
      'INVALID_OPENING_BALANCE',
      'Opening balance amount must be greater than zero for DUE or ADVANCE.'
    );
  }

  let effectiveDate: string | null = null;
  if (input.openingBalanceAsOfDate && input.openingBalanceAsOfDate.trim()) {
    const trimmed = input.openingBalanceAsOfDate.trim();
    if (!isValidBusinessDateString(trimmed)) {
      throw new AppError(
        400,
        'INVALID_OPENING_BALANCE_DATE',
        'Opening balance effective date must be a valid YYYY-MM-DD calendar date.'
      );
    }
    effectiveDate = trimmed;
  } else if (input.openingBalanceType !== OPENING_BALANCE_TYPES.NONE) {
    effectiveDate = getIstBusinessDateString();
  }

  return {
    type: input.openingBalanceType,
    paise: input.openingBalancePaise,
    effectiveDate,
  };
}

export async function validateActiveAssignmentTargets(
  shopId: Types.ObjectId | string,
  assignedEmployeeId?: string | null,
  routeId?: string | null,
  session?: ClientSession
): Promise<{
  employeeObjId: mongoose.Types.ObjectId | null;
  routeObjId: mongoose.Types.ObjectId | null;
}> {
  let employeeObjId: mongoose.Types.ObjectId | null = null;
  let routeObjId: mongoose.Types.ObjectId | null = null;

  if (assignedEmployeeId) {
    const emp = await EmployeeProfileModel.findOne({
      _id: assignedEmployeeId,
      shopId,
      status: EMPLOYEE_PROFILE_STATUS.ACTIVE,
    })
      .session(session ?? null)
      .lean();
    if (!emp) {
      throw new AppError(
        400,
        'INVALID_EMPLOYEE_ASSIGNMENT',
        'Assigned employee must belong to this shop and be ACTIVE.'
      );
    }
    employeeObjId = emp._id;
  }

  if (routeId) {
    const route = await DeliveryRouteModel.findOne({
      _id: routeId,
      shopId,
      status: ROUTE_STATUS.ACTIVE,
    })
      .session(session ?? null)
      .lean();
    if (!route) {
      throw new AppError(
        400,
        'INVALID_ROUTE_ASSIGNMENT',
        'Selected delivery route must belong to this shop and be ACTIVE.'
      );
    }
    routeObjId = route._id;
  }

  return { employeeObjId, routeObjId };
}

export async function findDuplicateCustomersInShop(
  shopId: Types.ObjectId | string,
  params: {
    mobile?: string;
    whatsappNumber?: string | null;
    fullName?: string;
    addressLine1?: string;
    excludeCustomerId?: string;
  }
) {
  const orConditions: Record<string, unknown>[] = [];

  if (params.mobile) {
    const norm = normalizeMobile(params.mobile);
    if (norm) {
      orConditions.push({ mobile: norm });
      orConditions.push({ whatsappNumber: norm });
    }
  }
  if (params.whatsappNumber) {
    const normWa = normalizeMobile(params.whatsappNumber);
    if (normWa) {
      orConditions.push({ mobile: normWa });
      orConditions.push({ whatsappNumber: normWa });
    }
  }
  if (params.fullName?.trim() && params.addressLine1?.trim()) {
    orConditions.push({
      fullName: new RegExp(`^${escapeRegex(params.fullName.trim())}$`, 'i'),
      addressLine1: new RegExp(
        `^${escapeRegex(params.addressLine1.trim())}$`,
        'i'
      ),
    });
  }

  if (orConditions.length === 0) {
    return { activeMatches: [], inactiveMatches: [] };
  }

  const filter: Record<string, unknown> = {
    shopId,
    $or: orConditions,
  };
  if (params.excludeCustomerId) {
    filter._id = { $ne: params.excludeCustomerId };
  }

  const matches = await CustomerModel.find(filter)
    .select(
      '_id customerCode fullName mobile whatsappNumber addressLine1 locality status deactivatedAt deactivationReason'
    )
    .limit(10)
    .lean();

  const activeMatches = matches.filter(
    (m) => m.status !== CUSTOMER_STATUS.INACTIVE
  );
  const inactiveMatches = matches.filter(
    (m) => m.status === CUSTOMER_STATUS.INACTIVE
  );

  return { activeMatches, inactiveMatches };
}

function buildCustomerQueryFilter(
  shopId: Types.ObjectId | string,
  query: {
    search?: string;
    status?: 'ALL' | CustomerStatus;
    assignedEmployeeId?: string;
    routeId?: string;
    locality?: string;
    unassignedOnly?: boolean;
  }
) {
  const filter: Record<string, unknown> = { shopId };

  if (query.status && query.status !== 'ALL') {
    filter.status = query.status;
  }
  if (query.unassignedOnly) {
    filter.assignedEmployeeId = null;
  } else if (query.assignedEmployeeId) {
    filter.assignedEmployeeId = query.assignedEmployeeId;
  }
  if (query.routeId) {
    filter.routeId = query.routeId;
  }
  if (query.locality && query.locality.trim()) {
    filter.locality = new RegExp(escapeRegex(query.locality.trim()), 'i');
  }

  if (query.search && query.search.trim()) {
    const term = query.search.trim();
    const safeRegex = new RegExp(escapeRegex(term), 'i');
    const digits = normalizeMobile(term);
    const orList: Record<string, unknown>[] = [
      { fullName: safeRegex },
      { customerCode: safeRegex },
      { mobile: safeRegex },
      { whatsappNumber: safeRegex },
      { alternateMobile: safeRegex },
      { locality: safeRegex },
      { addressLine1: safeRegex },
      { addressLine2: safeRegex },
      { buildingName: safeRegex },
      { flatNumber: safeRegex },
    ];
    if (digits.length >= 4) {
      const digitsRegex = new RegExp(escapeRegex(digits), 'i');
      orList.push(
        { mobile: digitsRegex },
        { whatsappNumber: digitsRegex },
        { alternateMobile: digitsRegex }
      );
    }
    filter.$or = orList;
  }

  return filter;
}

export async function listCustomers(
  shopId: Types.ObjectId | string,
  query: {
    search?: string;
    status?: 'ALL' | CustomerStatus;
    assignedEmployeeId?: string;
    routeId?: string;
    locality?: string;
    unassignedOnly?: boolean;
    sortBy?: 'createdAt' | 'fullName' | 'customerCode' | 'deliverySequence';
    sortDir?: 'asc' | 'desc';
    page?: number;
    limit?: number;
  }
) {
  const filter = buildCustomerQueryFilter(shopId, query);
  const page = Math.max(1, query.page ?? 1);
  const limit = Math.min(100, Math.max(1, query.limit ?? 20));
  const skip = (page - 1) * limit;

  const sortField = query.sortBy ?? 'createdAt';
  const sortOrder = query.sortDir === 'asc' ? 1 : -1;
  const sortSpec: Record<string, 1 | -1> = { [sortField]: sortOrder };

  const [items, total, employees, routes, localitiesRaw] = await Promise.all([
    CustomerModel.find(filter).sort(sortSpec).skip(skip).limit(limit).lean(),
    CustomerModel.countDocuments(filter),
    EmployeeProfileModel.find({ shopId })
      .select('_id employeeCode fullName status')
      .lean(),
    DeliveryRouteModel.find({ shopId })
      .select('_id routeCode routeName locality status')
      .lean(),
    CustomerModel.find({ shopId, locality: { $ne: null } })
      .select('locality')
      .lean(),
  ]);

  const empMap = new Map(employees.map((e) => [String(e._id), e]));
  const routeMap = new Map(routes.map((r) => [String(r._id), r]));
  const localitySet = new Set<string>();
  for (const row of localitiesRaw) {
    if (row.locality && row.locality.trim()) {
      localitySet.add(row.locality.trim());
    }
  }

  const enriched = items.map((c) => ({
    ...c,
    assignedEmployee: c.assignedEmployeeId
      ? empMap.get(String(c.assignedEmployeeId)) ?? null
      : null,
    route: c.routeId ? routeMap.get(String(c.routeId)) ?? null : null,
  }));

  return {
    items: enriched,
    localities: Array.from(localitySet).sort((a, b) => a.localeCompare(b)),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export interface CreateCustomerInput {
  fullName: string;
  mobile: string;
  whatsappNumber?: string | null;
  alternateMobile?: string | null;
  email?: string | null;
  addressLine1: string;
  addressLine2?: string | null;
  flatNumber?: string | null;
  buildingName?: string | null;
  locality?: string | null;
  landmark?: string | null;
  city?: string | null;
  state?: string | null;
  postalCode?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  assignedEmployeeId?: string | null;
  routeId?: string | null;
  deliverySequence?: number | null;
  preferredShift?: DeliveryShift;
  deliveryInstructions?: string | null;
  customerSince?: string;
  openingBalancePaise?: number;
  openingBalanceType?: OpeningBalanceType;
  openingBalanceAsOfDate?: string | null;
  openingBalanceNotes?: string | null;
  notes?: string | null;
  allowSharedMobile?: boolean;
}

export interface PreparedCustomerCreationData {
  mobile: string;
  whatsappNumber: string;
  alternateMobile: string | null;
  openingBalance: {
    type: OpeningBalanceType;
    paise: number;
    effectiveDate: string | null;
  };
  customerSince: string;
  shop: { city: string; state: string };
  input: CreateCustomerInput;
}

export async function prepareCustomerCreationData(
  shopId: Types.ObjectId | string,
  input: CreateCustomerInput
): Promise<PreparedCustomerCreationData> {
  const mobile = normalizeMobile(input.mobile);
  if (!isValidIndianMobile(mobile)) {
    throw new AppError(
      400,
      'INVALID_INDIAN_MOBILE',
      'Please enter a valid 10-digit Indian mobile number.'
    );
  }

  const whatsappNumber = input.whatsappNumber?.trim()
    ? normalizeMobile(input.whatsappNumber)
    : mobile;
  if (!isValidIndianMobile(whatsappNumber)) {
    throw new AppError(
      400,
      'INVALID_INDIAN_MOBILE',
      'Please enter a valid 10-digit Indian WhatsApp number.'
    );
  }

  let alternateMobile: string | null = null;
  if (input.alternateMobile && input.alternateMobile.trim()) {
    alternateMobile = normalizeMobile(input.alternateMobile);
    if (!isValidIndianMobile(alternateMobile)) {
      throw new AppError(
        400,
        'INVALID_INDIAN_MOBILE',
        'Please enter a valid 10-digit Indian alternate mobile number.'
      );
    }
  }

  const openingBalance = validateOpeningBalanceInput({
    openingBalanceType:
      input.openingBalanceType ?? OPENING_BALANCE_TYPES.NONE,
    openingBalancePaise: input.openingBalancePaise ?? 0,
    openingBalanceAsOfDate: input.openingBalanceAsOfDate ?? null,
  });

  const customerSince =
    input.customerSince?.trim() || getIstBusinessDateString();
  if (!isValidBusinessDateString(customerSince)) {
    throw new AppError(
      400,
      'INVALID_CUSTOMER_SINCE_DATE',
      'Customer start date must be a valid YYYY-MM-DD calendar date.'
    );
  }

  const dupes = await findDuplicateCustomersInShop(shopId, {
    mobile,
    whatsappNumber,
    fullName: input.fullName,
    addressLine1: input.addressLine1,
  });

  if (dupes.inactiveMatches.length > 0 && !input.allowSharedMobile) {
    throw new AppError(
      409,
      'INACTIVE_CUSTOMER_MATCH',
      'An inactive customer with matching contact details already exists. Reactivate the existing customer instead, or confirm to add a separate family member.',
      {
        inactiveMatches: dupes.inactiveMatches,
        activeMatches: dupes.activeMatches,
      }
    );
  }

  if (dupes.activeMatches.length > 0 && !input.allowSharedMobile) {
    throw new AppError(
      409,
      'DUPLICATE_CUSTOMER_MOBILE',
      'A customer with this mobile or contact details already exists in your shop. Confirm shared family mobile if this is a separate household customer.',
      {
        activeMatches: dupes.activeMatches,
        inactiveMatches: dupes.inactiveMatches,
      }
    );
  }

  const shop = await ShopModel.findById(shopId)
    .select('city state')
    .lean();
  if (!shop) {
    throw new AppError(404, 'SHOP_NOT_FOUND', 'Shop not found.');
  }

  return {
    mobile,
    whatsappNumber,
    alternateMobile,
    openingBalance,
    customerSince,
    shop: { city: shop.city, state: shop.state },
    input,
  };
}

export async function createCustomerWithinSession(params: {
  shopId: Types.ObjectId | string;
  actorUserId: Types.ObjectId | string;
  prepared: PreparedCustomerCreationData;
  session?: ClientSession;
  auditAction?: string;
  extraAuditMetadata?: Record<string, unknown>;
  /**
   * When true, caller handles capacity release and compensating rollback if !session.
   */
  deferCompensationToCaller?: boolean;
}) {
  const {
    shopId,
    actorUserId,
    prepared,
    session,
    auditAction = 'CUSTOMER_CREATED',
    extraAuditMetadata,
    deferCompensationToCaller = false,
  } = params;
  const { input, mobile, whatsappNumber, alternateMobile, openingBalance, customerSince, shop } =
    prepared;

  const { employeeObjId, routeObjId } =
    await validateActiveAssignmentTargets(
      shopId,
      input.assignedEmployeeId,
      input.routeId,
      session
    );

  const { customerCodes } = await reserveCustomerCapacityAndCodes(
    shopId,
    1,
    1,
    session
  );
  const customerCode = customerCodes[0];
  const effectiveDate = getIstBusinessDateString();

  try {
    const created = await CustomerModel.create(
      [
        {
          shopId,
          customerCode,
          fullName: input.fullName.trim(),
          mobile,
          whatsappNumber,
          alternateMobile,
          email: input.email?.trim() ? input.email.trim().toLowerCase() : null,
          addressLine1: input.addressLine1.trim(),
          addressLine2: input.addressLine2?.trim() || null,
          flatNumber: input.flatNumber?.trim() || null,
          buildingName: input.buildingName?.trim() || null,
          locality: input.locality?.trim() || null,
          landmark: input.landmark?.trim() || null,
          city: input.city?.trim() || shop.city,
          state: input.state?.trim() || shop.state,
          postalCode: input.postalCode?.trim() || null,
          latitude: input.latitude ?? null,
          longitude: input.longitude ?? null,
          assignedEmployeeId: employeeObjId,
          routeId: routeObjId,
          deliverySequence: input.deliverySequence ?? null,
          preferredShift: input.preferredShift ?? DELIVERY_SHIFTS.MORNING,
          deliveryInstructions: input.deliveryInstructions?.trim() || null,
          customerSince,
          openingBalancePaise: openingBalance.paise,
          openingBalanceType: openingBalance.type,
          openingBalanceAsOfDate: openingBalance.effectiveDate,
          openingBalanceNotes: input.openingBalanceNotes?.trim() || null,
          openingBalanceConsumed: false,
          status: CUSTOMER_STATUS.ACTIVE,
          notes: input.notes?.trim() || null,
          createdBy: actorUserId,
          updatedBy: actorUserId,
        },
      ],
      session ? { session } : undefined
    );
    const customer = Array.isArray(created) ? created[0] : created;

    await CustomerStatusHistoryModel.create(
      [
        {
          shopId,
          customerId: customer._id,
          previousStatus: null,
          newStatus: CUSTOMER_STATUS.ACTIVE,
          reason: 'Customer registered',
          effectiveDate,
          changedBy: actorUserId,
          changedAt: new Date(),
          safeMetadata: { customerCode },
        },
      ],
      session ? { session } : undefined
    );

    if (employeeObjId || routeObjId) {
      await CustomerAssignmentHistoryModel.create(
        [
          {
            shopId,
            customerId: customer._id,
            previousEmployeeId: null,
            newEmployeeId: employeeObjId,
            previousRouteId: null,
            newRouteId: routeObjId,
            reason: 'Initial assignment on registration',
            effectiveDate,
            changedBy: actorUserId,
          },
        ],
        session ? { session } : undefined
      );
    }

    if (openingBalance.type !== OPENING_BALANCE_TYPES.NONE) {
      await OpeningBalanceHistoryModel.create(
        [
          {
            shopId,
            customerId: customer._id,
            previousType: null,
            newType: openingBalance.type,
            previousAmountPaise: 0,
            newAmountPaise: openingBalance.paise,
            effectiveDate: openingBalance.effectiveDate ?? effectiveDate,
            notes: input.openingBalanceNotes?.trim() || 'Initial migration balance',
            changedBy: actorUserId,
            changedAt: new Date(),
          },
        ],
        session ? { session } : undefined
      );
    }

    await recordAuditLog({
      shopId,
      actorUserId,
      action: auditAction,
      entityType: 'Customer',
      entityId: String(customer._id),
      metadata: {
        customerCode,
        preferredShift: customer.preferredShift,
        openingBalanceType: openingBalance.type,
        openingBalancePaise: openingBalance.paise,
        sharedFamilyMobileConfirmed: Boolean(input.allowSharedMobile),
        ...(extraAuditMetadata ?? {}),
      },
      session,
    });

    return customer;
  } catch (error) {
    if (!session && !deferCompensationToCaller) {
      await releaseCustomerCapacity(shopId, 1).catch(() => {});
    }
    throw error;
  }
}

export async function createCustomer(
  shopId: Types.ObjectId | string,
  actorUserId: Types.ObjectId | string,
  input: CreateCustomerInput
) {
  const prepared = await prepareCustomerCreationData(shopId, input);

  return runCapacityTransaction(async (session) => {
    const customer = await createCustomerWithinSession({
      shopId,
      actorUserId,
      prepared,
      session,
    });
    return customer.toJSON();
  });
}

export async function getCustomerDetail(
  shopId: Types.ObjectId | string,
  customerId: string
) {
  const customer = await CustomerModel.findOne({
    _id: customerId,
    shopId,
  }).lean();
  if (!customer) {
    throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer not found.');
  }

  const [assignedEmployee, route, vacationStatus] = await Promise.all([
    customer.assignedEmployeeId
      ? EmployeeProfileModel.findOne({
          _id: customer.assignedEmployeeId,
          shopId,
        })
          .select('_id employeeCode fullName mobile status')
          .lean()
      : Promise.resolve(null),
    customer.routeId
      ? DeliveryRouteModel.findOne({ _id: customer.routeId, shopId })
          .select('_id routeCode routeName locality status')
          .lean()
      : Promise.resolve(null),
    getCustomerVacationStatus(shopId, customer._id),
  ]);

  return {
    customer,
    assignedEmployee,
    route,
    vacationStatus,
  };
}

export async function updateCustomer(
  shopId: Types.ObjectId | string,
  customerId: string,
  actorUserId: Types.ObjectId | string,
  input: Partial<Omit<CreateCustomerInput, 'allowSharedMobile'>>
) {
  const customer = await CustomerModel.findOne({ _id: customerId, shopId });
  if (!customer) {
    throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer not found.');
  }

  if (input.mobile !== undefined) {
    const norm = normalizeMobile(input.mobile);
    if (!isValidIndianMobile(norm)) {
      throw new AppError(
        400,
        'INVALID_INDIAN_MOBILE',
        'Please enter a valid 10-digit Indian mobile number.'
      );
    }
    const isPortalEnabled =
      customer.portalAccessStatus ===
        CUSTOMER_PORTAL_ACCESS_STATUS.ACTIVATION_PENDING ||
      customer.portalAccessStatus === CUSTOMER_PORTAL_ACCESS_STATUS.ACTIVE ||
      customer.portalAccessStatus === CUSTOMER_PORTAL_ACCESS_STATUS.SUSPENDED;
    if (isPortalEnabled && norm !== customer.mobile) {
      const siblingWithPortal = await CustomerModel.findOne({
        shopId,
        _id: { $ne: customer._id },
        mobile: norm,
        portalAccessStatus: {
          $in: [
            CUSTOMER_PORTAL_ACCESS_STATUS.ACTIVATION_PENDING,
            CUSTOMER_PORTAL_ACCESS_STATUS.ACTIVE,
            CUSTOMER_PORTAL_ACCESS_STATUS.SUSPENDED,
          ],
        },
      })
        .select('_id customerCode')
        .lean();
      if (siblingWithPortal) {
        throw new AppError(
          409,
          'PORTAL_MOBILE_ALREADY_LINKED',
          `Another customer account (${siblingWithPortal.customerCode}) in this shop already uses this mobile number for portal login.`
        );
      }
      customer.portalTokenVersion = (customer.portalTokenVersion ?? 0) + 1;
      await revokeAllDeviceTokensForCustomer(
        customer._id,
        NOTIFICATION_DEVICE_REVOCATION_REASONS.SESSION_REVOKED
      ).catch(() => {});
    }
    customer.mobile = norm;
  }

  if (input.whatsappNumber !== undefined) {
    if (!input.whatsappNumber || !input.whatsappNumber.trim()) {
      customer.whatsappNumber = customer.mobile;
    } else {
      const normWa = normalizeMobile(input.whatsappNumber);
      if (!isValidIndianMobile(normWa)) {
        throw new AppError(
          400,
          'INVALID_INDIAN_MOBILE',
          'Please enter a valid 10-digit Indian WhatsApp number.'
        );
      }
      customer.whatsappNumber = normWa;
    }
  }

  if (input.alternateMobile !== undefined) {
    if (!input.alternateMobile || !input.alternateMobile.trim()) {
      customer.alternateMobile = null;
    } else {
      const normAlt = normalizeMobile(input.alternateMobile);
      if (!isValidIndianMobile(normAlt)) {
        throw new AppError(
          400,
          'INVALID_INDIAN_MOBILE',
          'Please enter a valid 10-digit Indian alternate mobile number.'
        );
      }
      customer.alternateMobile = normAlt;
    }
  }

  if (input.customerSince !== undefined) {
    const trimmed = input.customerSince.trim();
    if (!isValidBusinessDateString(trimmed)) {
      throw new AppError(
        400,
        'INVALID_CUSTOMER_SINCE_DATE',
        'Customer start date must be a valid YYYY-MM-DD calendar date.'
      );
    }
    customer.customerSince = trimmed;
  }

  const openingBalanceChanged =
    input.openingBalanceType !== undefined ||
    input.openingBalancePaise !== undefined ||
    input.openingBalanceAsOfDate !== undefined ||
    input.openingBalanceNotes !== undefined;

  let prevBalanceSnapshot: {
    type: OpeningBalanceType;
    paise: number;
    asOfDate: string | null;
    notes: string | null;
  } | null = null;

  if (openingBalanceChanged) {
    if (customer.openingBalanceConsumed) {
      throw new AppError(
        409,
        'OPENING_BALANCE_LOCKED',
        'Opening balance has already been consumed by the billing ledger and cannot be edited directly.'
      );
    }

    const nextType = input.openingBalanceType ?? customer.openingBalanceType;
    const nextPaise =
      input.openingBalancePaise ?? customer.openingBalancePaise;
    const nextDate =
      input.openingBalanceAsOfDate !== undefined
        ? input.openingBalanceAsOfDate
        : nextType === OPENING_BALANCE_TYPES.NONE
        ? null
        : customer.openingBalanceAsOfDate;

    const validated = validateOpeningBalanceInput({
      openingBalanceType: nextType,
      openingBalancePaise: nextPaise,
      openingBalanceAsOfDate: nextDate,
    });

    prevBalanceSnapshot = {
      type: customer.openingBalanceType,
      paise: customer.openingBalancePaise,
      asOfDate: customer.openingBalanceAsOfDate ?? null,
      notes: customer.openingBalanceNotes ?? null,
    };

    customer.openingBalanceType = validated.type;
    customer.openingBalancePaise = validated.paise;
    customer.openingBalanceAsOfDate = validated.effectiveDate;
    if (input.openingBalanceNotes !== undefined) {
      customer.openingBalanceNotes = input.openingBalanceNotes?.trim() || null;
    } else if (validated.type === OPENING_BALANCE_TYPES.NONE) {
      customer.openingBalanceNotes = null;
    }
  }

  if (input.fullName !== undefined) customer.fullName = input.fullName.trim();
  if (input.email !== undefined) {
    customer.email = input.email?.trim()
      ? input.email.trim().toLowerCase()
      : null;
  }
  if (input.addressLine1 !== undefined) {
    customer.addressLine1 = input.addressLine1.trim();
  }
  if (input.addressLine2 !== undefined) {
    customer.addressLine2 = input.addressLine2?.trim() || null;
  }
  if (input.flatNumber !== undefined) {
    customer.flatNumber = input.flatNumber?.trim() || null;
  }
  if (input.buildingName !== undefined) {
    customer.buildingName = input.buildingName?.trim() || null;
  }
  if (input.locality !== undefined) {
    customer.locality = input.locality?.trim() || null;
  }
  if (input.landmark !== undefined) {
    customer.landmark = input.landmark?.trim() || null;
  }
  if (input.city !== undefined && input.city?.trim()) {
    customer.city = input.city.trim();
  }
  if (input.state !== undefined && input.state?.trim()) {
    customer.state = input.state.trim();
  }
  if (input.postalCode !== undefined) {
    customer.postalCode = input.postalCode?.trim() || null;
  }
  if (input.latitude !== undefined) customer.latitude = input.latitude ?? null;
  if (input.longitude !== undefined) customer.longitude = input.longitude ?? null;
  if (input.deliverySequence !== undefined) {
    customer.deliverySequence = input.deliverySequence ?? null;
  }
  if (input.preferredShift !== undefined) {
    customer.preferredShift = input.preferredShift;
  }
  if (input.deliveryInstructions !== undefined) {
    customer.deliveryInstructions = input.deliveryInstructions?.trim() || null;
  }
  if (input.notes !== undefined) {
    customer.notes = input.notes?.trim() || null;
  }

  const prevEmpId = customer.assignedEmployeeId ?? null;
  const prevRouteId = customer.routeId ?? null;
  const assignmentFieldsPassed =
    input.assignedEmployeeId !== undefined || input.routeId !== undefined;

  let assignmentChanged = false;
  if (assignmentFieldsPassed) {
    const nextEmpArg =
      input.assignedEmployeeId !== undefined
        ? input.assignedEmployeeId
        : prevEmpId
        ? String(prevEmpId)
        : null;
    const nextRouteArg =
      input.routeId !== undefined
        ? input.routeId
        : prevRouteId
        ? String(prevRouteId)
        : null;
    const { employeeObjId, routeObjId } =
      await validateActiveAssignmentTargets(shopId, nextEmpArg, nextRouteArg);
    if (
      String(employeeObjId ?? '') !== String(prevEmpId ?? '') ||
      String(routeObjId ?? '') !== String(prevRouteId ?? '')
    ) {
      assignmentChanged = true;
      customer.assignedEmployeeId = employeeObjId;
      customer.routeId = routeObjId;
    }
  }

  customer.updatedBy = new mongoose.Types.ObjectId(String(actorUserId));

  await runCapacityTransaction(
    async (session) => {
      await customer.save(session ? { session } : undefined);

      const effectiveDate = getIstBusinessDateString();

      const balanceSnapshotChanged =
        prevBalanceSnapshot !== null &&
        (prevBalanceSnapshot.type !== customer.openingBalanceType ||
          prevBalanceSnapshot.paise !== customer.openingBalancePaise ||
          (prevBalanceSnapshot.asOfDate ?? null) !==
            (customer.openingBalanceAsOfDate ?? null) ||
          (prevBalanceSnapshot.notes ?? null) !==
            (customer.openingBalanceNotes ?? null));

      if (prevBalanceSnapshot && balanceSnapshotChanged) {
        await OpeningBalanceHistoryModel.create(
          [
            {
              shopId,
              customerId: customer._id,
              previousType: prevBalanceSnapshot.type,
              newType: customer.openingBalanceType,
              previousAmountPaise: prevBalanceSnapshot.paise,
              newAmountPaise: customer.openingBalancePaise,
              effectiveDate: customer.openingBalanceAsOfDate ?? effectiveDate,
              notes: customer.openingBalanceNotes ?? null,
              changedBy: actorUserId,
              changedAt: new Date(),
            },
          ],
          session ? { session } : undefined
        );

        await recordAuditLog({
          shopId,
          actorUserId,
          action: 'OPENING_BALANCE_UPDATED',
          entityType: 'Customer',
          entityId: String(customer._id),
          metadata: {
            customerCode: customer.customerCode,
            previousType: prevBalanceSnapshot.type,
            newType: customer.openingBalanceType,
            previousAmountPaise: prevBalanceSnapshot.paise,
            newAmountPaise: customer.openingBalancePaise,
            previousAsOfDate: prevBalanceSnapshot.asOfDate,
            newAsOfDate: customer.openingBalanceAsOfDate ?? null,
          },
          session,
        });
      }

      if (assignmentChanged) {
        await CustomerAssignmentHistoryModel.create(
          [
            {
              shopId,
              customerId: customer._id,
              previousEmployeeId: prevEmpId,
              newEmployeeId: customer.assignedEmployeeId ?? null,
              previousRouteId: prevRouteId,
              newRouteId: customer.routeId ?? null,
              reason: 'Updated via customer profile',
              effectiveDate,
              changedBy: actorUserId,
            },
          ],
          session ? { session } : undefined
        );
      }

      await recordAuditLog({
        shopId,
        actorUserId,
        action: 'CUSTOMER_UPDATED',
        entityType: 'Customer',
        entityId: String(customer._id),
        metadata: {
          customerCode: customer.customerCode,
          updatedFields: Object.keys(input),
        },
        session,
      });
    }
  );

  return customer.toJSON();
}

export async function transitionCustomerStatus(
  shopId: Types.ObjectId | string,
  customerId: string,
  actorUserId: Types.ObjectId | string,
  input: {
    status: CustomerStatus;
    reason?: string;
    // Optional reactivation profile/assignment updates
    addressLine1?: string;
    addressLine2?: string | null;
    flatNumber?: string | null;
    buildingName?: string | null;
    locality?: string | null;
    landmark?: string | null;
    mobile?: string;
    whatsappNumber?: string | null;
    assignedEmployeeId?: string | null;
    routeId?: string | null;
    subscriptionRestartDecision?: 'CONFIRM_RESTART' | 'PAUSE_ON_REACTIVATE';
  }
) {
  const customer = await CustomerModel.findOne({ _id: customerId, shopId });
  if (!customer) {
    throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer not found.');
  }

  const previousStatus = customer.status;
  const nextStatus = input.status;

  if (previousStatus === nextStatus) {
    return customer.toJSON();
  }

  const prevCounted = countsTowardCustomerLimit(previousStatus);
  const nextCounted = countsTowardCustomerLimit(nextStatus);
  const capacityDelta = (nextCounted ? 1 : 0) - (prevCounted ? 1 : 0);

  const effectiveDate = getIstBusinessDateString();
  const now = new Date();

  // Validate reactivation restart decision BEFORE reserving capacity or mutating customer status
  if (
    previousStatus === CUSTOMER_STATUS.INACTIVE &&
    nextStatus === CUSTOMER_STATUS.ACTIVE
  ) {
    const preCheckActiveSubs = await CustomerSubscriptionModel.find({
      shopId,
      customerId: customer._id,
      status: CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE,
    })
      .select('subscriptionCode')
      .lean();

    if (preCheckActiveSubs.length > 0 && !input.subscriptionRestartDecision) {
      const [pausedSubsCount, stoppedSubsCount] = await Promise.all([
        CustomerSubscriptionModel.countDocuments({
          shopId,
          customerId: customer._id,
          status: CUSTOMER_SUBSCRIPTION_STATUS.PAUSED,
        }),
        CustomerSubscriptionModel.countDocuments({
          shopId,
          customerId: customer._id,
          status: CUSTOMER_SUBSCRIPTION_STATUS.STOPPED,
        }),
      ]);
      throw new AppError(
        400,
        'SUBSCRIPTION_RESTART_CONFIRMATION_REQUIRED',
        `This customer has ${preCheckActiveSubs.length} existing active milk subscription(s). Confirm whether to restart milk delivery from today or pause them upon reactivation.`,
        {
          activeSubscriptionsCount: preCheckActiveSubs.length,
          pausedSubscriptionsCount: pausedSubsCount,
          stoppedSubscriptionsCount: stoppedSubsCount,
          activeSubscriptionCodes: preCheckActiveSubs.map((s) => s.subscriptionCode),
        }
      );
    }
  }

  const applyProfileUpdatesOnReactivate = async (
    c: ICustomer,
    session?: ClientSession
  ) => {
    if (input.mobile !== undefined) {
      const norm = normalizeMobile(input.mobile);
      if (!isValidIndianMobile(norm)) {
        throw new AppError(
          400,
          'INVALID_INDIAN_MOBILE',
          'Please enter a valid 10-digit Indian mobile number.'
        );
      }
      c.mobile = norm;
    }
    if (input.whatsappNumber !== undefined) {
      c.whatsappNumber = input.whatsappNumber?.trim()
        ? normalizeMobile(input.whatsappNumber)
        : c.mobile;
    }
    if (input.addressLine1 !== undefined) {
      c.addressLine1 = input.addressLine1.trim();
    }
    if (input.addressLine2 !== undefined) {
      c.addressLine2 = input.addressLine2?.trim() || null;
    }
    if (input.flatNumber !== undefined) {
      c.flatNumber = input.flatNumber?.trim() || null;
    }
    if (input.buildingName !== undefined) {
      c.buildingName = input.buildingName?.trim() || null;
    }
    if (input.locality !== undefined) {
      c.locality = input.locality?.trim() || null;
    }
    if (input.landmark !== undefined) {
      c.landmark = input.landmark?.trim() || null;
    }

    if (
      input.assignedEmployeeId !== undefined ||
      input.routeId !== undefined
    ) {
      const prevEmp = c.assignedEmployeeId ?? null;
      const prevRoute = c.routeId ?? null;
      const nextEmpArg =
        input.assignedEmployeeId !== undefined
          ? input.assignedEmployeeId
          : prevEmp
          ? String(prevEmp)
          : null;
      const nextRouteArg =
        input.routeId !== undefined
          ? input.routeId
          : prevRoute
          ? String(prevRoute)
          : null;
      const { employeeObjId, routeObjId } =
        await validateActiveAssignmentTargets(
          shopId,
          nextEmpArg,
          nextRouteArg,
          session
        );
      if (
        String(employeeObjId ?? '') !== String(prevEmp ?? '') ||
        String(routeObjId ?? '') !== String(prevRoute ?? '')
      ) {
        c.assignedEmployeeId = employeeObjId;
        c.routeId = routeObjId;
        await CustomerAssignmentHistoryModel.create(
          [
            {
              shopId,
              customerId: c._id,
              previousEmployeeId: prevEmp,
              newEmployeeId: employeeObjId,
              previousRouteId: prevRoute,
              newRouteId: routeObjId,
              reason: 'Assignment updated during reactivation',
              effectiveDate,
              changedBy: actorUserId,
            },
          ],
          session ? { session } : undefined
        );
      }
    }
  };

  return runCapacityTransaction(
    async (session) => {
      if (capacityDelta > 0) {
        await reserveCustomerCapacityAndCodes(shopId, 1, 0, session);
      }

      try {
        if (nextStatus === CUSTOMER_STATUS.PAUSED) {
          customer.status = CUSTOMER_STATUS.PAUSED;
          customer.pausedAt = now;
          customer.pauseReason = input.reason?.trim() || null;
        } else if (nextStatus === CUSTOMER_STATUS.INACTIVE) {
          customer.status = CUSTOMER_STATUS.INACTIVE;
          customer.deactivatedAt = now;
          customer.deactivatedBy = new mongoose.Types.ObjectId(
            String(actorUserId)
          );
          customer.deactivationReason = input.reason?.trim() || null;
          customer.pausedAt = null;
          customer.pauseReason = null;
          if (
            customer.portalAccessStatus &&
            customer.portalAccessStatus !==
              CUSTOMER_PORTAL_ACCESS_STATUS.NOT_ENABLED
          ) {
            customer.portalTokenVersion =
              (customer.portalTokenVersion ?? 0) + 1;
            await revokeAllDeviceTokensForCustomer(
              customer._id,
              NOTIFICATION_DEVICE_REVOCATION_REASONS.ACCOUNT_DEACTIVATED
            ).catch(() => {});
          }
        } else if (nextStatus === CUSTOMER_STATUS.ACTIVE) {
          if (previousStatus === CUSTOMER_STATUS.INACTIVE) {
            await applyProfileUpdatesOnReactivate(customer, session);
            customer.reactivatedAt = now;
            customer.deactivatedAt = null;
            customer.deactivatedBy = null;
            customer.deactivationReason = null;
          }
          customer.status = CUSTOMER_STATUS.ACTIVE;
          customer.pausedAt = null;
          customer.pauseReason = null;
        }

        customer.updatedBy = new mongoose.Types.ObjectId(String(actorUserId));
        await customer.save(session ? { session } : undefined);

        if (capacityDelta < 0) {
          await releaseCustomerCapacity(shopId, 1, session);
        }

        await CustomerStatusHistoryModel.create(
          [
            {
              shopId,
              customerId: customer._id,
              previousStatus,
              newStatus: nextStatus,
              reason: input.reason?.trim() || null,
              effectiveDate,
              changedBy: actorUserId,
              changedAt: now,
              safeMetadata: { customerCode: customer.customerCode },
            },
          ],
          session ? { session } : undefined
        );

        const auditAction =
          nextStatus === CUSTOMER_STATUS.PAUSED
            ? 'CUSTOMER_PAUSED'
            : nextStatus === CUSTOMER_STATUS.INACTIVE
            ? 'CUSTOMER_DEACTIVATED'
            : previousStatus === CUSTOMER_STATUS.INACTIVE
            ? 'CUSTOMER_REACTIVATED'
            : 'CUSTOMER_RESUMED';

        await recordAuditLog({
          shopId,
          actorUserId,
          action: auditAction,
          entityType: 'Customer',
          entityId: String(customer._id),
          metadata: {
            customerCode: customer.customerCode,
            previousStatus,
            newStatus: nextStatus,
            effectiveDate,
          },
          session,
        });

        // Phase 3: Customer lifecycle integration with recurring milk subscriptions.
        // Never delete or auto-restart STOPPED subscriptions.
        const existingSubscriptions = await CustomerSubscriptionModel.find({
          shopId,
          customerId: customer._id,
        }).session(session ?? null);

        if (nextStatus === CUSTOMER_STATUS.INACTIVE) {
          const affected = existingSubscriptions.filter(
            (s) =>
              s.status === CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE ||
              s.status === CUSTOMER_SUBSCRIPTION_STATUS.PAUSED
          );
          if (affected.length > 0) {
            await recordAuditLog({
              shopId,
              actorUserId,
              action: 'CUSTOMER_ELIGIBILITY_CHANGED',
              entityType: 'Customer',
              entityId: String(customer._id),
              metadata: {
                customerCode: customer.customerCode,
                previousStatus,
                newStatus: nextStatus,
                effectiveDate,
                affectedSubscriptionCount: affected.length,
                affectedSubscriptionCodes: affected.map((s) => s.subscriptionCode),
                subscriptionsPreserved: true,
              },
              session,
            });
          }
        } else if (
          nextStatus === CUSTOMER_STATUS.PAUSED ||
          (previousStatus === CUSTOMER_STATUS.PAUSED &&
            nextStatus === CUSTOMER_STATUS.ACTIVE)
        ) {
          const activeSubs = existingSubscriptions.filter(
            (s) => s.status === CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE
          );
          if (activeSubs.length > 0) {
            await recordAuditLog({
              shopId,
              actorUserId,
              action: 'CUSTOMER_ELIGIBILITY_CHANGED',
              entityType: 'Customer',
              entityId: String(customer._id),
              metadata: {
                customerCode: customer.customerCode,
                previousStatus,
                newStatus: nextStatus,
                effectiveDate,
                affectedSubscriptionCount: activeSubs.length,
                affectedSubscriptionCodes: activeSubs.map((s) => s.subscriptionCode),
              },
              session,
            });
          }
        } else if (
          previousStatus === CUSTOMER_STATUS.INACTIVE &&
          nextStatus === CUSTOMER_STATUS.ACTIVE
        ) {
          const activeSubs = existingSubscriptions.filter(
            (s) => s.status === CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE
          );
          const pausedSubs = existingSubscriptions.filter(
            (s) => s.status === CUSTOMER_SUBSCRIPTION_STATUS.PAUSED
          );
          const stoppedSubs = existingSubscriptions.filter(
            (s) => s.status === CUSTOMER_SUBSCRIPTION_STATUS.STOPPED
          );

          if (activeSubs.length > 0) {
            if (!input.subscriptionRestartDecision) {
              throw new AppError(
                400,
                'SUBSCRIPTION_RESTART_CONFIRMATION_REQUIRED',
                `This customer has ${activeSubs.length} existing active milk subscription(s). Confirm whether to restart milk delivery from today or pause them upon reactivation.`,
                {
                  activeSubscriptionsCount: activeSubs.length,
                  pausedSubscriptionsCount: pausedSubs.length,
                  stoppedSubscriptionsCount: stoppedSubs.length,
                  activeSubscriptionCodes: activeSubs.map((s) => s.subscriptionCode),
                }
              );
            }

            if (input.subscriptionRestartDecision === 'PAUSE_ON_REACTIVATE') {
              for (const sub of activeSubs) {
                const subRevs = await CustomerSubscriptionRevisionModel.find({
                  shopId,
                  subscriptionId: sub._id,
                })
                  .sort({ revisionNumber: 1 })
                  .session(session ?? null);

                // Safely close any scheduled future revisions to zero-length so pausing takes precedence cleanly
                for (const rev of subRevs) {
                  if (rev.effectiveFromDate > effectiveDate) {
                    if (rev.effectiveToDateExclusive !== rev.effectiveFromDate) {
                      rev.effectiveToDateExclusive = rev.effectiveFromDate;
                      await rev.save(session ? { session } : undefined);
                    }
                  } else if (
                    !rev.effectiveToDateExclusive ||
                    rev.effectiveToDateExclusive > effectiveDate
                  ) {
                    rev.effectiveToDateExclusive = effectiveDate;
                    await rev.save(session ? { session } : undefined);
                  }
                }
                const latestRev = subRevs[subRevs.length - 1];

                if (latestRev) {
                  await CustomerSubscriptionRevisionModel.create(
                    [
                      {
                        subscriptionId: sub._id,
                        shopId,
                        customerId: customer._id,
                        productId: sub.productId,
                        revisionNumber: latestRev.revisionNumber + 1,
                        effectiveFromDate: effectiveDate,
                        effectiveToDateExclusive: null,
                        lifecycleStatus: CUSTOMER_SUBSCRIPTION_STATUS.PAUSED,
                        quantityBase: latestRev.quantityBase,
                        frequency: latestRev.frequency,
                        selectedWeekdays: latestRev.selectedWeekdays,
                        intervalDays: latestRev.intervalDays ?? null,
                        recurrenceAnchorDate: latestRev.recurrenceAnchorDate,
                        deliveryShift: latestRev.deliveryShift,
                        pricingMode: latestRev.pricingMode,
                        fixedPricePaise: latestRev.fixedPricePaise ?? null,
                        fixedPricingQuantityBase:
                          latestRev.fixedPricingQuantityBase ?? null,
                        notes: latestRev.notes ?? null,
                        changeReason: 'Paused on customer reactivation',
                        createdBy: actorUserId,
                      },
                    ],
                    session ? { session } : undefined
                  );
                }

                const pausedSub = await CustomerSubscriptionModel.findOneAndUpdate(
                  { _id: sub._id, shopId, version: sub.version },
                  {
                    $set: {
                      status: CUSTOMER_SUBSCRIPTION_STATUS.PAUSED,
                      updatedBy: actorUserId,
                    },
                    $inc: { version: 1 },
                  },
                  { new: true, session: session ?? undefined }
                );
                if (!pausedSub) {
                  throw new AppError(
                    409,
                    'SUBSCRIPTION_VERSION_CONFLICT',
                    `Subscription ${sub.subscriptionCode} was modified concurrently.`
                  );
                }

                await recordAuditLog({
                  shopId,
                  actorUserId,
                  action: 'SUBSCRIPTION_PAUSED',
                  entityType: 'CustomerSubscription',
                  entityId: String(sub._id),
                  metadata: {
                    subscriptionCode: sub.subscriptionCode,
                    customerId: String(customer._id),
                    previousValue: { status: CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE },
                    newValue: { status: CUSTOMER_SUBSCRIPTION_STATUS.PAUSED },
                    effectiveDate,
                    changeReason: 'Paused on customer reactivation',
                  },
                  session,
                });
              }
            } else if (input.subscriptionRestartDecision === 'CONFIRM_RESTART') {
              await recordAuditLog({
                shopId,
                actorUserId,
                action: 'CUSTOMER_SUBSCRIPTIONS_RESTART_CONFIRMED',
                entityType: 'Customer',
                entityId: String(customer._id),
                metadata: {
                  customerCode: customer.customerCode,
                  effectiveDate,
                  restartedSubscriptionCount: activeSubs.length,
                  restartedSubscriptionCodes: activeSubs.map((s) => s.subscriptionCode),
                  stoppedSubscriptionsLeftStopped: stoppedSubs.length,
                },
                session,
              });
            }
          }
        }

        return customer.toJSON();
      } catch (error) {
        if (!session && capacityDelta > 0) {
          await releaseCustomerCapacity(shopId, 1).catch(() => {});
        }
        throw error;
      }
    }
  );
}

export async function assignCustomer(
  shopId: Types.ObjectId | string,
  customerId: string,
  actorUserId: Types.ObjectId | string,
  input: {
    assignedEmployeeId?: string | null;
    routeId?: string | null;
    deliverySequence?: number | null;
    reason?: string;
  }
) {
  const customer = await CustomerModel.findOne({ _id: customerId, shopId });
  if (!customer) {
    throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer not found.');
  }

  const prevEmployeeId = customer.assignedEmployeeId ?? null;
  const prevRouteId = customer.routeId ?? null;

  const nextEmpArg =
    input.assignedEmployeeId !== undefined
      ? input.assignedEmployeeId
      : prevEmployeeId
      ? String(prevEmployeeId)
      : null;
  const nextRouteArg =
    input.routeId !== undefined
      ? input.routeId
      : prevRouteId
      ? String(prevRouteId)
      : null;

  const { employeeObjId, routeObjId } = await validateActiveAssignmentTargets(
    shopId,
    nextEmpArg,
    nextRouteArg
  );

  customer.assignedEmployeeId = employeeObjId;
  customer.routeId = routeObjId;
  if (input.deliverySequence !== undefined) {
    customer.deliverySequence = input.deliverySequence ?? null;
  }
  customer.updatedBy = new mongoose.Types.ObjectId(String(actorUserId));

  const effectiveDate = getIstBusinessDateString();

  await runCapacityTransaction(
    async (session) => {
      await customer.save(session ? { session } : undefined);

      await CustomerAssignmentHistoryModel.create(
        [
          {
            shopId,
            customerId: customer._id,
            previousEmployeeId: prevEmployeeId,
            newEmployeeId: employeeObjId,
            previousRouteId: prevRouteId,
            newRouteId: routeObjId,
            reason: input.reason?.trim() || 'Manual customer assignment',
            effectiveDate,
            changedBy: actorUserId,
          },
        ],
        session ? { session } : undefined
      );

      await recordAuditLog({
        shopId,
        actorUserId,
        action: 'CUSTOMER_ASSIGNMENT_UPDATED',
        entityType: 'Customer',
        entityId: String(customer._id),
        metadata: {
          customerCode: customer.customerCode,
          previousEmployeeId: prevEmployeeId ? String(prevEmployeeId) : null,
          newEmployeeId: employeeObjId ? String(employeeObjId) : null,
          previousRouteId: prevRouteId ? String(prevRouteId) : null,
          newRouteId: routeObjId ? String(routeObjId) : null,
        },
        session,
      });
    }
  );

  if (String(prevEmployeeId ?? '') !== String(employeeObjId ?? '')) {
    void emitCommittedBusinessEvent({
      eventId: `assign:${String(customer._id)}:${String(prevEmployeeId ?? 'none')}:${String(employeeObjId ?? 'none')}:${effectiveDate}`,
      eventType: BUSINESS_NOTIFICATION_EVENTS.CUSTOMER_ASSIGNMENT_CHANGED,
      shopId: String(shopId),
      payload: {
        assignmentKey: `${String(customer._id)}:${effectiveDate}:${String(employeeObjId ?? 'none')}`,
        customerCount: 1,
        addedEmployeeProfileIds: employeeObjId ? [String(employeeObjId)] : [],
        removedEmployeeProfileIds: prevEmployeeId ? [String(prevEmployeeId)] : [],
      },
    });
  }

  return customer.toJSON();
}

export async function bulkAssignCustomers(
  shopId: Types.ObjectId | string,
  actorUserId: Types.ObjectId | string,
  input: {
    customerIds: string[];
    assignedEmployeeId?: string | null;
    routeId?: string | null;
    reason?: string;
  }
) {
  const uniqueIds = Array.from(new Set(input.customerIds));
  if (uniqueIds.length === 0) {
    throw new AppError(
      400,
      'NO_CUSTOMERS_SELECTED',
      'Select at least one customer for bulk assignment.'
    );
  }

  const customers = await CustomerModel.find({
    _id: { $in: uniqueIds },
    shopId,
  }).lean();

  if (customers.length !== uniqueIds.length) {
    throw new AppError(
      400,
      'INVALID_CUSTOMER_SELECTION',
      'One or more selected customers do not belong to your shop.'
    );
  }

  const hasEmpUpdate = input.assignedEmployeeId !== undefined;
  const hasRouteUpdate = input.routeId !== undefined;

  const { employeeObjId, routeObjId } = await validateActiveAssignmentTargets(
    shopId,
    hasEmpUpdate ? input.assignedEmployeeId : null,
    hasRouteUpdate ? input.routeId : null
  );

  const effectiveDate = getIstBusinessDateString();

  await runCapacityTransaction(
    async (session) => {
      const updateSet: Record<string, unknown> = { updatedBy: actorUserId };
      if (hasEmpUpdate) updateSet.assignedEmployeeId = employeeObjId;
      if (hasRouteUpdate) updateSet.routeId = routeObjId;

      await CustomerModel.updateMany(
        { _id: { $in: uniqueIds }, shopId },
        { $set: updateSet },
        session ? { session } : undefined
      );

      const bulkAssignmentDocs = customers.map((c) => ({
        shopId,
        customerId: c._id,
        previousEmployeeId: c.assignedEmployeeId ?? null,
        newEmployeeId: hasEmpUpdate
          ? employeeObjId
          : c.assignedEmployeeId ?? null,
        previousRouteId: c.routeId ?? null,
        newRouteId: hasRouteUpdate ? routeObjId : c.routeId ?? null,
        reason: input.reason?.trim() || 'Bulk customer assignment',
        effectiveDate,
        changedBy: actorUserId,
      }));
      if (session) {
        await CustomerAssignmentHistoryModel.insertMany(bulkAssignmentDocs, {
          session,
        });
      } else {
        await CustomerAssignmentHistoryModel.insertMany(bulkAssignmentDocs);
      }

      await recordAuditLog({
        shopId,
        actorUserId,
        action: 'CUSTOMERS_BULK_ASSIGNED',
        entityType: 'Customer',
        entityId: String(shopId),
        metadata: {
          updatedCount: customers.length,
          assignedEmployeeId: hasEmpUpdate
            ? employeeObjId
              ? String(employeeObjId)
              : null
            : 'UNCHANGED',
          routeId: hasRouteUpdate
            ? routeObjId
              ? String(routeObjId)
              : null
            : 'UNCHANGED',
        },
        session,
      });
    }
  );

  if (hasEmpUpdate) {
    const newEmpStr = employeeObjId ? String(employeeObjId) : null;
    const removedIds = Array.from(
      new Set(
        customers
          .map((c) => (c.assignedEmployeeId ? String(c.assignedEmployeeId) : null))
          .filter((id): id is string => Boolean(id) && id !== newEmpStr)
      )
    );
    const addedCount = customers.filter(
      (c) => (c.assignedEmployeeId ? String(c.assignedEmployeeId) : null) !== newEmpStr
    ).length;
    if (addedCount > 0 && (newEmpStr || removedIds.length > 0)) {
      const batchKey = `${String(shopId)}:${effectiveDate}:${newEmpStr ?? 'none'}:${uniqueIds.slice().sort().join(',').slice(0, 24)}`;
      void emitCommittedBusinessEvent({
        eventId: `bulk_assign:${batchKey}:${customers.length}`,
        eventType: BUSINESS_NOTIFICATION_EVENTS.CUSTOMER_ASSIGNMENT_CHANGED,
        shopId: String(shopId),
        payload: {
          assignmentKey: batchKey,
          customerCount: addedCount,
          addedEmployeeProfileIds: newEmpStr ? [newEmpStr] : [],
          removedEmployeeProfileIds: removedIds,
        },
      });
    }
  }

  return { updatedCount: customers.length };
}

export async function getCustomerStatusHistory(
  shopId: Types.ObjectId | string,
  customerId: string
) {
  const exists = await CustomerModel.findOne({ _id: customerId, shopId })
    .select('_id')
    .lean();
  if (!exists) {
    throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer not found.');
  }

  return CustomerStatusHistoryModel.find({ shopId, customerId })
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
}

export async function getCustomerAssignmentHistory(
  shopId: Types.ObjectId | string,
  customerId: string
) {
  const exists = await CustomerModel.findOne({ _id: customerId, shopId })
    .select('_id')
    .lean();
  if (!exists) {
    throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer not found.');
  }

  const [events, employees, routes] = await Promise.all([
    CustomerAssignmentHistoryModel.find({ shopId, customerId })
      .sort({ createdAt: -1 })
      .limit(100)
      .lean(),
    EmployeeProfileModel.find({ shopId })
      .select('_id employeeCode fullName')
      .lean(),
    DeliveryRouteModel.find({ shopId })
      .select('_id routeCode routeName')
      .lean(),
  ]);

  const empMap = new Map(employees.map((e) => [String(e._id), e]));
  const routeMap = new Map(routes.map((r) => [String(r._id), r]));

  return events.map((ev) => ({
    ...ev,
    previousEmployee: ev.previousEmployeeId
      ? empMap.get(String(ev.previousEmployeeId)) ?? null
      : null,
    newEmployee: ev.newEmployeeId
      ? empMap.get(String(ev.newEmployeeId)) ?? null
      : null,
    previousRoute: ev.previousRouteId
      ? routeMap.get(String(ev.previousRouteId)) ?? null
      : null,
    newRoute: ev.newRouteId
      ? routeMap.get(String(ev.newRouteId)) ?? null
      : null,
  }));
}

export async function getCustomerOpeningBalanceHistory(
  shopId: Types.ObjectId | string,
  customerId: string
) {
  const exists = await CustomerModel.findOne({ _id: customerId, shopId })
    .select('_id')
    .lean();
  if (!exists) {
    throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer not found.');
  }

  return OpeningBalanceHistoryModel.find({ shopId, customerId })
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
}

export async function exportCustomersCsv(
  shopId: Types.ObjectId | string,
  filters: {
    search?: string;
    status?: 'ALL' | CustomerStatus;
    assignedEmployeeId?: string;
    routeId?: string;
    locality?: string;
    unassignedOnly?: boolean;
  }
): Promise<string> {
  const queryFilter = buildCustomerQueryFilter(shopId, filters);
  const [customers, employees, routes] = await Promise.all([
    CustomerModel.find(queryFilter).sort({ customerCode: 1 }).lean(),
    EmployeeProfileModel.find({ shopId })
      .select('_id employeeCode fullName')
      .lean(),
    DeliveryRouteModel.find({ shopId })
      .select('_id routeCode routeName')
      .lean(),
  ]);

  const empMap = new Map(employees.map((e) => [String(e._id), e]));
  const routeMap = new Map(routes.map((r) => [String(r._id), r]));

  const headers = [
    'customer_code',
    'customer_name',
    'mobile',
    'whatsapp_number',
    'alternate_mobile',
    'address',
    'flat_number',
    'building_name',
    'locality',
    'landmark',
    'city',
    'state',
    'postal_code',
    'employee_code',
    'employee_name',
    'route_code',
    'route_name',
    'delivery_sequence',
    'preferred_shift',
    'customer_since',
    'opening_balance_type',
    'opening_balance_inr',
    'opening_balance_date',
    'status',
    'delivery_instructions',
  ];

  const lines = [headers.join(',')];
  for (const c of customers) {
    const emp = c.assignedEmployeeId
      ? empMap.get(String(c.assignedEmployeeId))
      : null;
    const route = c.routeId ? routeMap.get(String(c.routeId)) : null;
    const balanceInr = (c.openingBalancePaise / 100).toFixed(2);

    lines.push(
      [
        escapeCsvCell(c.customerCode),
        escapeCsvCell(c.fullName),
        escapeCsvCell(c.mobile),
        escapeCsvCell(c.whatsappNumber ?? ''),
        escapeCsvCell(c.alternateMobile ?? ''),
        escapeCsvCell(c.addressLine1),
        escapeCsvCell(c.flatNumber ?? ''),
        escapeCsvCell(c.buildingName ?? ''),
        escapeCsvCell(c.locality ?? ''),
        escapeCsvCell(c.landmark ?? ''),
        escapeCsvCell(c.city),
        escapeCsvCell(c.state),
        escapeCsvCell(c.postalCode ?? ''),
        escapeCsvCell(emp?.employeeCode ?? ''),
        escapeCsvCell(emp?.fullName ?? ''),
        escapeCsvCell(route?.routeCode ?? ''),
        escapeCsvCell(route?.routeName ?? ''),
        escapeCsvCell(c.deliverySequence ?? ''),
        escapeCsvCell(c.preferredShift),
        escapeCsvCell(c.customerSince),
        escapeCsvCell(c.openingBalanceType),
        escapeCsvCell(balanceInr),
        escapeCsvCell(c.openingBalanceAsOfDate ?? ''),
        escapeCsvCell(c.status),
        escapeCsvCell(c.deliveryInstructions ?? ''),
      ].join(',')
    );
  }

  return lines.join('\r\n');
}
