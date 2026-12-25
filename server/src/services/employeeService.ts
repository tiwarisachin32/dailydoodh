import crypto from 'node:crypto';
import mongoose, { type Types } from 'mongoose';
import {
  CUSTOMER_STATUS,
  EMPLOYEE_DEFAULT_PERMISSIONS,
  EMPLOYEE_PROFILE_STATUS,
  EMPLOYEE_RESPONSIBILITY_MODES,
  NOTIFICATION_DEVICE_REVOCATION_REASONS,
  PLATFORM_MODULES,
  USER_ROLES,
  USER_STATUS,
  type DeliveryShift,
  type EmployeeResponsibilityMode,
} from '../constants/domain.ts';
import { AuditLogModel } from '../models/AuditLog.ts';
import { CustomerModel } from '../models/Customer.ts';
import { CustomerAssignmentHistoryModel } from '../models/CustomerAssignmentHistory.ts';
import { DeliveryRouteModel } from '../models/DeliveryRoute.ts';
import {
  EmployeeProfileModel,
  type IEmployeePermissions,
} from '../models/EmployeeProfile.ts';
import { UserModel } from '../models/User.ts';
import { getIstBusinessDateString } from '../utils/dateTime.ts';
import { AppError } from '../utils/errors.ts';
import { hashPassword, validatePasswordStrength } from '../utils/password.ts';
import {
  deriveEmployeeResponsibility,
  mergeAndValidateEmployeePermissions,
  normalizeEmployeePermissions,
  type EmployeePermissionsPatch,
} from '../utils/permissions.ts';
import {
  escapeCsvCell,
  escapeRegex,
  isValidIndianMobile,
  normalizeMobile,
} from '../utils/sanitize.ts';
import type { IShopSubscription } from '../models/ShopSubscription.ts';
import { recordAuditLog } from './auditService.ts';
import { revokeAllDeviceTokensForUser } from './notificationDeviceService.ts';
import {
  buildModuleEntitlementError,
  loadResolvedShopModuleEntitlements,
  type ResolvedShopModuleEntitlements,
} from './moduleEntitlementService.ts';
import {
  releaseEmployeeCapacity,
  reserveEmployeeCapacityAndCode,
  reserveEmployeeReactivationSlot,
  runCapacityTransaction,
} from './shopCounterService.ts';

export function generateTemporaryPassword(): string {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz';
  const digits = '23456789';
  const all = `${letters}${digits}!@#`;
  const bytes = crypto.randomBytes(12);
  let out = '';
  out += letters[bytes[0] % letters.length];
  out += digits[bytes[1] % digits.length];
  out += '!';
  for (let i = 3; i < 12; i += 1) {
    out += all[bytes[i] % all.length];
  }
  return out;
}

function normalizeAndValidateIndianMobile(
  raw: string,
  fieldLabel = 'mobile number'
): string {
  const normalized = normalizeMobile(raw);
  if (!isValidIndianMobile(normalized)) {
    throw new AppError(
      400,
      'INVALID_INDIAN_MOBILE',
      `Please enter a valid 10-digit Indian ${fieldLabel}.`
    );
  }
  return normalized;
}

export async function listEmployees(
  shopId: Types.ObjectId | string,
  query: {
    search?: string;
    status?: 'ALL' | 'ACTIVE' | 'INACTIVE';
    shift?: 'ALL' | DeliveryShift;
    responsibility?: 'ALL' | EmployeeResponsibilityMode;
    page?: number;
    limit?: number;
  }
) {
  const filter: Record<string, unknown> = { shopId };
  if (query.status && query.status !== 'ALL') {
    filter.status = query.status;
  }
  if (query.shift && query.shift !== 'ALL') {
    filter.preferredShift = query.shift;
  }
  if (query.search && query.search.trim()) {
    const term = query.search.trim();
    const safeRegex = new RegExp(escapeRegex(term), 'i');
    const normDigits = normalizeMobile(term);
    const orList: Record<string, unknown>[] = [
      { fullName: safeRegex },
      { employeeCode: safeRegex },
      { mobile: safeRegex },
      { locality: safeRegex },
    ];
    if (normDigits.length >= 4) {
      orList.push({ mobile: new RegExp(escapeRegex(normDigits), 'i') });
    }
    filter.$or = orList;
  }

  const page = Math.max(1, query.page ?? 1);
  const limit = Math.min(100, Math.max(1, query.limit ?? 50));
  const skip = (page - 1) * limit;

  const filterByResponsibility =
    query.responsibility && query.responsibility !== 'ALL'
      ? query.responsibility
      : null;

  const baseQuery = EmployeeProfileModel.find(filter).sort({
    status: 1,
    employeeCode: 1,
  });

  const [employees, rawTotal, customers, routes] = await Promise.all([
    filterByResponsibility
      ? baseQuery.lean()
      : baseQuery.skip(skip).limit(limit).lean(),
    filterByResponsibility
      ? Promise.resolve(0)
      : EmployeeProfileModel.countDocuments(filter),
    CustomerModel.find({
      shopId,
      assignedEmployeeId: { $ne: null },
      status: { $in: [CUSTOMER_STATUS.ACTIVE, CUSTOMER_STATUS.PAUSED] },
    })
      .select('assignedEmployeeId status')
      .lean(),
    DeliveryRouteModel.find({ shopId })
      .select('routeCode routeName locality status assignedEmployeeId')
      .lean(),
  ]);

  const countsByEmployee = new Map<
    string,
    { active: number; paused: number; total: number }
  >();
  for (const c of customers) {
    if (!c.assignedEmployeeId) continue;
    const key = String(c.assignedEmployeeId);
    const entry = countsByEmployee.get(key) ?? {
      active: 0,
      paused: 0,
      total: 0,
    };
    if (c.status === CUSTOMER_STATUS.ACTIVE) entry.active += 1;
    else if (c.status === CUSTOMER_STATUS.PAUSED) entry.paused += 1;
    entry.total += 1;
    countsByEmployee.set(key, entry);
  }

  const routeMap = new Map(routes.map((r) => [String(r._id), r]));

  const mappedItems = employees.map((emp) => {
    const id = String(emp._id);
    const assignedCounts = countsByEmployee.get(id) ?? {
      active: 0,
      paused: 0,
      total: 0,
    };
    const assignedRoutes = (emp.assignedRouteIds ?? [])
      .map((rid) => routeMap.get(String(rid)))
      .filter(Boolean);
    const normalizedPermissions = normalizeEmployeePermissions(emp.permissions);
    return {
      ...emp,
      permissions: normalizedPermissions,
      operationalResponsibility: deriveEmployeeResponsibility(
        normalizedPermissions
      ),
      assignedCustomerCounts: assignedCounts,
      assignedRoutes,
    };
  });

  const filteredItems = filterByResponsibility
    ? mappedItems.filter(
        (item) => item.operationalResponsibility === filterByResponsibility
      )
    : mappedItems;

  const total = filterByResponsibility ? filteredItems.length : rawTotal;
  const items = filterByResponsibility
    ? filteredItems.slice(skip, skip + limit)
    : filteredItems;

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

export async function createEmployee(
  shopId: Types.ObjectId | string,
  actorUserId: Types.ObjectId | string,
  input: {
    fullName: string;
    mobile: string;
    email?: string | null;
    whatsappNumber?: string | null;
    address?: string | null;
    locality?: string | null;
    joiningDate?: string;
    preferredShift: DeliveryShift;
    assignedRouteIds?: string[];
    notes?: string | null;
    operationalResponsibility?: EmployeeResponsibilityMode;
    permissions?: EmployeePermissionsPatch;
    initialPassword?: string;
    generateTempPassword?: boolean;
  },
  options?: {
    subscriptionRecord?: Pick<IShopSubscription, 'moduleEntitlements'> | null;
    moduleEntitlements?: ResolvedShopModuleEntitlements;
  }
) {
  const resolvedEntitlements =
    options?.moduleEntitlements ??
    (await loadResolvedShopModuleEntitlements({
      shopId,
      subscriptionRecord: options?.subscriptionRecord,
    }));

  const hasExplicitResponsibility = Boolean(input.operationalResponsibility);
  const hasExplicitTrackFlags =
    input.permissions?.canHandleHomeDelivery !== undefined ||
    input.permissions?.canHandleStorePickup !== undefined ||
    input.permissions?.canHandlePosSales !== undefined;

  let effectiveResponsibility = input.operationalResponsibility;
  if (!hasExplicitResponsibility && !hasExplicitTrackFlags) {
    if (resolvedEntitlements.canUseHomeDelivery) {
      effectiveResponsibility = EMPLOYEE_RESPONSIBILITY_MODES.HOME_DELIVERY_ONLY;
    } else if (resolvedEntitlements.canUseStorePickup) {
      effectiveResponsibility = EMPLOYEE_RESPONSIBILITY_MODES.STORE_PICKUP_ONLY;
    } else if (resolvedEntitlements.canUsePos) {
      effectiveResponsibility = EMPLOYEE_RESPONSIBILITY_MODES.POS_ONLY;
    }
  }

  const permissions: IEmployeePermissions = mergeAndValidateEmployeePermissions(
    EMPLOYEE_DEFAULT_PERMISSIONS,
    {
      ...(input.permissions ?? {}),
      ...(effectiveResponsibility
        ? { operationalResponsibility: effectiveResponsibility }
        : {}),
    }
  );

  if (
    permissions.canHandleHomeDelivery &&
    !resolvedEntitlements.modules[PLATFORM_MODULES.DELIVERY].entitled
  ) {
    throw buildModuleEntitlementError(
      resolvedEntitlements.modules[PLATFORM_MODULES.DELIVERY]
    );
  }
  if (
    permissions.canHandleStorePickup &&
    !resolvedEntitlements.modules[PLATFORM_MODULES.PICKUP].entitled
  ) {
    throw buildModuleEntitlementError(
      resolvedEntitlements.modules[PLATFORM_MODULES.PICKUP]
    );
  }
  if (
    permissions.canHandlePosSales &&
    !resolvedEntitlements.modules[PLATFORM_MODULES.POS].entitled
  ) {
    throw buildModuleEntitlementError(
      resolvedEntitlements.modules[PLATFORM_MODULES.POS]
    );
  }

  const mobile = normalizeAndValidateIndianMobile(input.mobile);
  const whatsappNumber = input.whatsappNumber?.trim()
    ? normalizeAndValidateIndianMobile(
        input.whatsappNumber,
        'WhatsApp number'
      )
    : mobile;
  const email = input.email?.trim() ? input.email.trim().toLowerCase() : null;

  let generatedPassword: string | null = null;
  let plainPassword = input.initialPassword?.trim() ?? '';
  if (!plainPassword || input.generateTempPassword) {
    generatedPassword = generateTemporaryPassword();
    plainPassword = generatedPassword;
  }

  const strength = validatePasswordStrength(plainPassword);
  if (!strength.valid) {
    throw new AppError(
      400,
      'WEAK_PASSWORD',
      strength.reason ?? 'Employee password does not meet security policy.'
    );
  }

  // Enforce global mobile/email identity uniqueness without ever transferring/overwriting another account
  const identityQuery: Record<string, unknown>[] = [{ mobile }];
  if (email) {
    identityQuery.push({ email });
  }
  const existingUser = await UserModel.findOne({ $or: identityQuery }).lean();
  if (existingUser) {
    throw new AppError(
      409,
      'DUPLICATE_USER_IDENTITY',
      'An account with this mobile number or email address already exists on the platform.'
    );
  }

  const routeIds = (input.assignedRouteIds ?? []).filter(Boolean);
  if (routeIds.length > 0) {
    const validRoutes = await DeliveryRouteModel.find({
      _id: { $in: routeIds },
      shopId,
      status: 'ACTIVE',
    })
      .select('_id')
      .lean();
    if (validRoutes.length !== routeIds.length) {
      throw new AppError(
        400,
        'INVALID_ROUTE_SELECTION',
        'One or more selected delivery routes are invalid or inactive for this shop.'
      );
    }
  }

  const passwordHash = await hashPassword(plainPassword);
  const joiningDate = input.joiningDate?.trim() || getIstBusinessDateString();
  const operationalResponsibility = deriveEmployeeResponsibility(permissions);

  return runCapacityTransaction(async (session) => {
    const { employeeCode } = await reserveEmployeeCapacityAndCode(
      shopId,
      session
    );

    try {
      const createdUsers = await UserModel.create(
        [
          {
            name: input.fullName.trim(),
            email,
            mobile,
            passwordHash,
            role: USER_ROLES.DELIVERY_EMPLOYEE,
            shopId,
            status: USER_STATUS.ACTIVE,
            mustChangePassword: true,
            tokenVersion: 0,
          },
        ],
        session ? { session } : undefined
      );
      const user = Array.isArray(createdUsers) ? createdUsers[0] : createdUsers;

      const createdProfiles = await EmployeeProfileModel.create(
        [
          {
            shopId,
            userId: user._id,
            employeeCode,
            fullName: input.fullName.trim(),
            mobile,
            email,
            whatsappNumber,
            address: input.address?.trim() || null,
            locality: input.locality?.trim() || null,
            joiningDate,
            preferredShift: input.preferredShift,
            assignedRouteIds: routeIds.map(
              (id) => new mongoose.Types.ObjectId(id)
            ),
            permissions,
            notes: input.notes?.trim() || null,
            status: EMPLOYEE_PROFILE_STATUS.ACTIVE,
          },
        ],
        session ? { session } : undefined
      );
      const profile = Array.isArray(createdProfiles)
        ? createdProfiles[0]
        : createdProfiles;

      await recordAuditLog({
        shopId,
        actorUserId,
        action: 'EMPLOYEE_CREATED',
        entityType: 'EmployeeProfile',
        entityId: String(profile._id),
        metadata: {
          employeeCode,
          preferredShift: profile.preferredShift,
          assignedRouteCount: routeIds.length,
          operationalResponsibility,
          canHandleHomeDelivery: permissions.canHandleHomeDelivery,
          canHandleStorePickup: permissions.canHandleStorePickup,
          canHandlePosSales: permissions.canHandlePosSales,
        },
        session,
      });

      const employeeJson = profile.toJSON() as unknown as Record<string, unknown>;
      return {
        employee: {
          ...employeeJson,
          permissions,
          operationalResponsibility,
        },
        temporaryPassword: generatedPassword,
      };
    } catch (error) {
      if (!session) {
        await releaseEmployeeCapacity(shopId).catch(() => {});
      }
      throw error;
    }
  });
}

export async function getEmployeeDetail(
  shopId: Types.ObjectId | string,
  employeeProfileId: string
) {
  const profile = await EmployeeProfileModel.findOne({
    _id: employeeProfileId,
    shopId,
  }).lean();
  if (!profile) {
    throw new AppError(404, 'EMPLOYEE_NOT_FOUND', 'Delivery employee not found.');
  }

  const [user, routes, assignedCustomersCount, activeCustomersCount] =
    await Promise.all([
      UserModel.findOne({ _id: profile.userId, shopId })
        .select('name email mobile status mustChangePassword lastLoginAt')
        .lean(),
      profile.assignedRouteIds.length > 0
        ? DeliveryRouteModel.find({
            _id: { $in: profile.assignedRouteIds },
            shopId,
          })
            .select('routeCode routeName locality status')
            .lean()
        : Promise.resolve([]),
      CustomerModel.countDocuments({
        shopId,
        assignedEmployeeId: profile._id,
        status: { $in: [CUSTOMER_STATUS.ACTIVE, CUSTOMER_STATUS.PAUSED] },
      }),
      CustomerModel.countDocuments({
        shopId,
        assignedEmployeeId: profile._id,
        status: CUSTOMER_STATUS.ACTIVE,
      }),
    ]);

  const normalizedPermissions = normalizeEmployeePermissions(
    profile.permissions
  );
  return {
    employee: {
      ...profile,
      permissions: normalizedPermissions,
      operationalResponsibility: deriveEmployeeResponsibility(
        normalizedPermissions
      ),
    },
    account: user,
    assignedRoutes: routes,
    assignedCustomersCount,
    activeCustomersCount,
  };
}

export async function updateEmployee(
  shopId: Types.ObjectId | string,
  employeeProfileId: string,
  actorUserId: Types.ObjectId | string,
  input: {
    fullName?: string;
    mobile?: string;
    email?: string | null;
    whatsappNumber?: string | null;
    address?: string | null;
    locality?: string | null;
    joiningDate?: string;
    employmentEndDate?: string | null;
    preferredShift?: DeliveryShift;
    assignedRouteIds?: string[];
    notes?: string | null;
  }
) {
  const profile = await EmployeeProfileModel.findOne({
    _id: employeeProfileId,
    shopId,
  });
  if (!profile) {
    throw new AppError(404, 'EMPLOYEE_NOT_FOUND', 'Delivery employee not found.');
  }

  const user = await UserModel.findOne({ _id: profile.userId, shopId });
  if (!user) {
    throw new AppError(
      404,
      'EMPLOYEE_USER_NOT_FOUND',
      'Linked employee user account not found.'
    );
  }

  const nextMobile =
    input.mobile !== undefined
      ? normalizeAndValidateIndianMobile(input.mobile)
      : profile.mobile;
  const nextEmail =
    input.email !== undefined
      ? input.email?.trim()
        ? input.email.trim().toLowerCase()
        : null
      : profile.email ?? null;

  if (nextMobile !== user.mobile || nextEmail !== (user.email ?? null)) {
    const conflictOr: Record<string, unknown>[] = [{ mobile: nextMobile }];
    if (nextEmail) conflictOr.push({ email: nextEmail });
    const conflict = await UserModel.findOne({
      _id: { $ne: user._id },
      $or: conflictOr,
    }).lean();
    if (conflict) {
      throw new AppError(
        409,
        'DUPLICATE_USER_IDENTITY',
        'Another account already uses that mobile number or email.'
      );
    }
  }

  if (input.assignedRouteIds !== undefined) {
    const routeIds = input.assignedRouteIds.filter(Boolean);
    if (routeIds.length > 0) {
      const validRoutes = await DeliveryRouteModel.find({
        _id: { $in: routeIds },
        shopId,
        status: 'ACTIVE',
      })
        .select('_id')
        .lean();
      if (validRoutes.length !== routeIds.length) {
        throw new AppError(
          400,
          'INVALID_ROUTE_SELECTION',
          'One or more selected delivery routes are invalid or inactive.'
        );
      }
    }
    profile.assignedRouteIds = routeIds.map(
      (id) => new mongoose.Types.ObjectId(id)
    );
  }

  if (input.fullName !== undefined) {
    profile.fullName = input.fullName.trim();
    user.name = input.fullName.trim();
  }
  profile.mobile = nextMobile;
  user.mobile = nextMobile;
  profile.email = nextEmail;
  user.email = nextEmail;

  if (input.whatsappNumber !== undefined) {
    profile.whatsappNumber = input.whatsappNumber?.trim()
      ? normalizeAndValidateIndianMobile(
          input.whatsappNumber,
          'WhatsApp number'
        )
      : null;
  }
  if (input.address !== undefined) {
    profile.address = input.address?.trim() || null;
  }
  if (input.locality !== undefined) {
    profile.locality = input.locality?.trim() || null;
  }
  if (input.joiningDate !== undefined) {
    profile.joiningDate = input.joiningDate.trim();
  }
  if (input.employmentEndDate !== undefined) {
    profile.employmentEndDate = input.employmentEndDate?.trim() || null;
  }
  if (input.preferredShift !== undefined) {
    profile.preferredShift = input.preferredShift;
  }
  if (input.notes !== undefined) {
    profile.notes = input.notes?.trim() || null;
  }

  await runCapacityTransaction(
    async (session) => {
      await user.save(session ? { session } : undefined);
      await profile.save(session ? { session } : undefined);

      await recordAuditLog({
        shopId,
        actorUserId,
        action: 'EMPLOYEE_UPDATED',
        entityType: 'EmployeeProfile',
        entityId: String(profile._id),
        metadata: {
          employeeCode: profile.employeeCode,
          updatedFields: Object.keys(input),
        },
        session,
      });
    }
  );

  return profile.toJSON();
}

export async function updateEmployeePermissions(
  shopId: Types.ObjectId | string,
  employeeProfileId: string,
  actorUserId: Types.ObjectId | string,
  permissionsPatch: EmployeePermissionsPatch,
  options?: {
    subscriptionRecord?: Pick<IShopSubscription, 'moduleEntitlements'> | null;
    moduleEntitlements?: ResolvedShopModuleEntitlements;
  }
) {
  const profile = await EmployeeProfileModel.findOne({
    _id: employeeProfileId,
    shopId,
  });
  if (!profile) {
    throw new AppError(404, 'EMPLOYEE_NOT_FOUND', 'Delivery employee not found.');
  }

  const previousPermissions = normalizeEmployeePermissions(profile.permissions);
  const previousResponsibility =
    deriveEmployeeResponsibility(previousPermissions);
  const nextPermissions = mergeAndValidateEmployeePermissions(
    previousPermissions,
    permissionsPatch
  );
  const operationalResponsibility =
    deriveEmployeeResponsibility(nextPermissions);

  const enablingDelivery =
    nextPermissions.canHandleHomeDelivery &&
    (!previousPermissions.canHandleHomeDelivery ||
      permissionsPatch.canHandleHomeDelivery === true ||
      Boolean(permissionsPatch.operationalResponsibility));
  const enablingPickup =
    nextPermissions.canHandleStorePickup &&
    (!previousPermissions.canHandleStorePickup ||
      permissionsPatch.canHandleStorePickup === true ||
      Boolean(permissionsPatch.operationalResponsibility));
  const enablingPos =
    nextPermissions.canHandlePosSales &&
    (!previousPermissions.canHandlePosSales ||
      permissionsPatch.canHandlePosSales === true ||
      Boolean(permissionsPatch.operationalResponsibility));

  if (enablingDelivery || enablingPickup || enablingPos) {
    const resolvedEntitlements =
      options?.moduleEntitlements ??
      (await loadResolvedShopModuleEntitlements({
        shopId,
        subscriptionRecord: options?.subscriptionRecord,
      }));

    if (
      enablingDelivery &&
      !resolvedEntitlements.modules[PLATFORM_MODULES.DELIVERY].entitled
    ) {
      throw buildModuleEntitlementError(
        resolvedEntitlements.modules[PLATFORM_MODULES.DELIVERY]
      );
    }
    if (
      enablingPickup &&
      !resolvedEntitlements.modules[PLATFORM_MODULES.PICKUP].entitled
    ) {
      throw buildModuleEntitlementError(
        resolvedEntitlements.modules[PLATFORM_MODULES.PICKUP]
      );
    }
    if (
      enablingPos &&
      !resolvedEntitlements.modules[PLATFORM_MODULES.POS].entitled
    ) {
      throw buildModuleEntitlementError(
        resolvedEntitlements.modules[PLATFORM_MODULES.POS]
      );
    }
  }

  profile.permissions = nextPermissions;
  await profile.save();

  await recordAuditLog({
    shopId,
    actorUserId,
    action: 'EMPLOYEE_PERMISSIONS_UPDATED',
    entityType: 'EmployeeProfile',
    entityId: String(profile._id),
    metadata: {
      employeeCode: profile.employeeCode,
      previousResponsibility,
      operationalResponsibility,
      previousPermissions,
      permissions: nextPermissions,
    },
  });

  const employeeJson = profile.toJSON() as unknown as Record<string, unknown>;
  return {
    ...employeeJson,
    permissions: nextPermissions,
    operationalResponsibility,
  };
}

export async function updateEmployeeStatus(
  shopId: Types.ObjectId | string,
  employeeProfileId: string,
  actorUserId: Types.ObjectId | string,
  input: {
    status: 'ACTIVE' | 'INACTIVE';
    reason?: string;
    reassignmentAction?: 'REASSIGN' | 'UNASSIGN';
    targetEmployeeId?: string;
  }
) {
  const profile = await EmployeeProfileModel.findOne({
    _id: employeeProfileId,
    shopId,
  });
  if (!profile) {
    throw new AppError(404, 'EMPLOYEE_NOT_FOUND', 'Delivery employee not found.');
  }

  const user = await UserModel.findOne({ _id: profile.userId, shopId });
  if (!user) {
    throw new AppError(
      404,
      'EMPLOYEE_USER_NOT_FOUND',
      'Linked employee user account not found.'
    );
  }

  if (input.status === profile.status) {
    return {
      employee: profile.toJSON(),
      reassignedCustomersCount: 0,
    };
  }

  if (input.status === EMPLOYEE_PROFILE_STATUS.INACTIVE) {
    const affectedCustomers = await CustomerModel.find({
      shopId,
      assignedEmployeeId: profile._id,
      status: { $in: [CUSTOMER_STATUS.ACTIVE, CUSTOMER_STATUS.PAUSED] },
    }).lean();

    let targetEmpObjId: mongoose.Types.ObjectId | null = null;
    if (affectedCustomers.length > 0) {
      if (!input.reassignmentAction) {
        throw new AppError(
          400,
          'EMPLOYEE_HAS_ASSIGNED_CUSTOMERS',
          `This employee currently has ${affectedCustomers.length} assigned customer(s). Choose whether to reassign or unassign them before deactivation.`,
          { affectedCustomersCount: affectedCustomers.length }
        );
      }

      if (input.reassignmentAction === 'REASSIGN') {
        if (!input.targetEmployeeId) {
          throw new AppError(
            400,
            'TARGET_EMPLOYEE_REQUIRED',
            'Select an active delivery employee to reassign affected customers.'
          );
        }
        if (input.targetEmployeeId === String(profile._id)) {
          throw new AppError(
            400,
            'INVALID_TARGET_EMPLOYEE',
            'Cannot reassign customers to the employee being deactivated.'
          );
        }
        const target = await EmployeeProfileModel.findOne({
          _id: input.targetEmployeeId,
          shopId,
          status: EMPLOYEE_PROFILE_STATUS.ACTIVE,
        }).lean();
        if (!target) {
          throw new AppError(
            400,
            'INVALID_TARGET_EMPLOYEE',
            'Selected replacement employee is not active in this shop.'
          );
        }
        targetEmpObjId = target._id;
      }
    }

    const effectiveDate = getIstBusinessDateString();
    const now = new Date();

    return runCapacityTransaction(async (session) => {
      profile.status = EMPLOYEE_PROFILE_STATUS.INACTIVE;
      profile.deactivatedAt = now;
      profile.deactivatedBy = new mongoose.Types.ObjectId(String(actorUserId));
      profile.deactivationReason = input.reason?.trim() || null;
      profile.employmentEndDate = effectiveDate;

      user.status = USER_STATUS.INACTIVE;
      user.tokenVersion = (user.tokenVersion ?? 0) + 1;

      await user.save(session ? { session } : undefined);
      await profile.save(session ? { session } : undefined);

      await revokeAllDeviceTokensForUser(
        user._id,
        NOTIFICATION_DEVICE_REVOCATION_REASONS.ACCOUNT_DEACTIVATED
      ).catch(() => {});

      if (affectedCustomers.length > 0) {
        const affectedIds = affectedCustomers.map((c) => c._id);
        await CustomerModel.updateMany(
          { _id: { $in: affectedIds }, shopId },
          {
            $set: {
              assignedEmployeeId: targetEmpObjId,
              updatedBy: actorUserId,
            },
          },
          session ? { session } : undefined
        );

        const historyDocs = affectedCustomers.map((c) => ({
          shopId,
          customerId: c._id,
          previousEmployeeId: profile._id,
          newEmployeeId: targetEmpObjId,
          previousRouteId: c.routeId ?? null,
          newRouteId: c.routeId ?? null,
          reason:
            input.reassignmentAction === 'REASSIGN'
              ? `Employee ${profile.employeeCode} deactivated (reassigned)`
              : `Employee ${profile.employeeCode} deactivated (unassigned)`,
          effectiveDate,
          changedBy: actorUserId,
        }));
        if (session) {
          await CustomerAssignmentHistoryModel.insertMany(historyDocs, {
            session,
          });
        } else {
          await CustomerAssignmentHistoryModel.insertMany(historyDocs);
        }
      }

      // Clear route default assignment pointing to deactivated employee without deleting route or customers
      await DeliveryRouteModel.updateMany(
        { shopId, assignedEmployeeId: profile._id },
        { $set: { assignedEmployeeId: null } },
        session ? { session } : undefined
      );

      await releaseEmployeeCapacity(shopId, session);

      await recordAuditLog({
        shopId,
        actorUserId,
        action: 'EMPLOYEE_DEACTIVATED',
        entityType: 'EmployeeProfile',
        entityId: String(profile._id),
        metadata: {
          employeeCode: profile.employeeCode,
          affectedCustomersCount: affectedCustomers.length,
          reassignmentAction: input.reassignmentAction ?? 'NONE',
          targetEmployeeId: targetEmpObjId ? String(targetEmpObjId) : null,
        },
        session,
      });

      return {
        employee: profile.toJSON(),
        reassignedCustomersCount: affectedCustomers.length,
      };
    });
  }

  // Reactivation: validates employee plan capacity, preserves IDs, does not auto-restore assignments
  return runCapacityTransaction(async (session) => {
    await reserveEmployeeReactivationSlot(shopId, session);

    try {
      profile.status = EMPLOYEE_PROFILE_STATUS.ACTIVE;
      profile.reactivatedAt = new Date();
      profile.deactivatedAt = null;
      profile.deactivatedBy = null;
      profile.deactivationReason = null;
      profile.employmentEndDate = null;

      user.status = USER_STATUS.ACTIVE;

      await user.save(session ? { session } : undefined);
      await profile.save(session ? { session } : undefined);

      await recordAuditLog({
        shopId,
        actorUserId,
        action: 'EMPLOYEE_REACTIVATED',
        entityType: 'EmployeeProfile',
        entityId: String(profile._id),
        metadata: {
          employeeCode: profile.employeeCode,
        },
        session,
      });

      return {
        employee: profile.toJSON(),
        reassignedCustomersCount: 0,
      };
    } catch (error) {
      if (!session) {
        await releaseEmployeeCapacity(shopId).catch(() => {});
      }
      throw error;
    }
  });
}

export async function resetEmployeePassword(
  shopId: Types.ObjectId | string,
  employeeProfileId: string,
  actorUserId: Types.ObjectId | string,
  input: {
    temporaryPassword?: string;
    generateTempPassword?: boolean;
  }
) {
  const profile = await EmployeeProfileModel.findOne({
    _id: employeeProfileId,
    shopId,
  }).lean();
  if (!profile) {
    throw new AppError(404, 'EMPLOYEE_NOT_FOUND', 'Delivery employee not found.');
  }

  const user = await UserModel.findOne({
    _id: profile.userId,
    shopId,
    role: USER_ROLES.DELIVERY_EMPLOYEE,
  });
  if (!user) {
    throw new AppError(
      404,
      'EMPLOYEE_USER_NOT_FOUND',
      'Employee user account not found in this shop.'
    );
  }

  let generatedPassword: string | null = null;
  let plainPassword = input.temporaryPassword?.trim() ?? '';
  if (!plainPassword || input.generateTempPassword) {
    generatedPassword = generateTemporaryPassword();
    plainPassword = generatedPassword;
  }

  const check = validatePasswordStrength(plainPassword);
  if (!check.valid) {
    throw new AppError(
      400,
      'WEAK_PASSWORD',
      check.reason ?? 'Temporary password does not meet security policy.'
    );
  }

  user.passwordHash = await hashPassword(plainPassword);
  user.mustChangePassword = true;
  user.tokenVersion = (user.tokenVersion ?? 0) + 1;
  await user.save();

  await revokeAllDeviceTokensForUser(
    user._id,
    NOTIFICATION_DEVICE_REVOCATION_REASONS.PASSWORD_RESET
  ).catch(() => {});

  await recordAuditLog({
    shopId,
    actorUserId,
    action: 'EMPLOYEE_PASSWORD_RESET',
    entityType: 'EmployeeProfile',
    entityId: String(profile._id),
    metadata: {
      employeeCode: profile.employeeCode,
      targetUserId: String(user._id),
    },
  });

  return {
    message:
      'Employee password reset successfully. Active sessions have been revoked.',
    temporaryPassword: generatedPassword,
  };
}

export async function getEmployeeAssignedCustomers(
  shopId: Types.ObjectId | string,
  employeeProfileId: string
) {
  const profile = await EmployeeProfileModel.findOne({
    _id: employeeProfileId,
    shopId,
  }).lean();
  if (!profile) {
    throw new AppError(404, 'EMPLOYEE_NOT_FOUND', 'Delivery employee not found.');
  }

  const customers = await CustomerModel.find({
    shopId,
    assignedEmployeeId: profile._id,
  })
    .sort({ status: 1, deliverySequence: 1, customerCode: 1 })
    .lean();

  return { employee: profile, customers };
}

export async function getEmployeeHistory(
  shopId: Types.ObjectId | string,
  employeeProfileId: string
) {
  const profile = await EmployeeProfileModel.findOne({
    _id: employeeProfileId,
    shopId,
  }).lean();
  if (!profile) {
    throw new AppError(404, 'EMPLOYEE_NOT_FOUND', 'Delivery employee not found.');
  }

  const [assignmentEvents, auditLogs] = await Promise.all([
    CustomerAssignmentHistoryModel.find({
      shopId,
      $or: [
        { newEmployeeId: profile._id },
        { previousEmployeeId: profile._id },
      ],
    })
      .sort({ createdAt: -1 })
      .limit(100)
      .lean(),
    AuditLogModel.find({
      shopId,
      entityType: 'EmployeeProfile',
      entityId: String(profile._id),
    })
      .sort({ createdAt: -1 })
      .limit(100)
      .lean(),
  ]);

  return {
    assignmentEvents,
    auditLogs,
  };
}

export async function exportEmployeesCsv(
  shopId: Types.ObjectId | string
): Promise<string> {
  const [employees, routes, customers] = await Promise.all([
    EmployeeProfileModel.find({ shopId })
      .sort({ employeeCode: 1 })
      .lean(),
    DeliveryRouteModel.find({ shopId }).select('routeCode routeName').lean(),
    CustomerModel.find({
      shopId,
      assignedEmployeeId: { $ne: null },
      status: { $in: [CUSTOMER_STATUS.ACTIVE, CUSTOMER_STATUS.PAUSED] },
    })
      .select('assignedEmployeeId')
      .lean(),
  ]);

  const routeMap = new Map(routes.map((r) => [String(r._id), r.routeName]));
  const countMap = new Map<string, number>();
  for (const c of customers) {
    const key = String(c.assignedEmployeeId);
    countMap.set(key, (countMap.get(key) ?? 0) + 1);
  }

  const headers = [
    'employee_code',
    'full_name',
    'mobile',
    'whatsapp_number',
    'email',
    'locality',
    'preferred_shift',
    'status',
    'joining_date',
    'assigned_routes',
    'assigned_customers',
    'operational_responsibility',
  ];

  const rows = [headers.join(',')];
  for (const emp of employees) {
    const routeNames = (emp.assignedRouteIds ?? [])
      .map((id) => routeMap.get(String(id)))
      .filter(Boolean)
      .join('; ');
    const responsibility = deriveEmployeeResponsibility(emp.permissions);
    rows.push(
      [
        escapeCsvCell(emp.employeeCode),
        escapeCsvCell(emp.fullName),
        escapeCsvCell(emp.mobile),
        escapeCsvCell(emp.whatsappNumber ?? ''),
        escapeCsvCell(emp.email ?? ''),
        escapeCsvCell(emp.locality ?? ''),
        escapeCsvCell(emp.preferredShift),
        escapeCsvCell(emp.status),
        escapeCsvCell(emp.joiningDate),
        escapeCsvCell(routeNames),
        escapeCsvCell(countMap.get(String(emp._id)) ?? 0),
        escapeCsvCell(responsibility),
      ].join(',')
    );
  }

  return rows.join('\r\n');
}
