import mongoose, { type Types } from 'mongoose';
import {
  CUSTOMER_STATUS,
  EMPLOYEE_PROFILE_STATUS,
  PLATFORM_MODULES,
  ROUTE_STATUS,
  type RouteStatus,
} from '../constants/domain.ts';
import { CustomerModel } from '../models/Customer.ts';
import { CustomerAssignmentHistoryModel } from '../models/CustomerAssignmentHistory.ts';
import { DeliveryRouteModel } from '../models/DeliveryRoute.ts';
import { EmployeeProfileModel } from '../models/EmployeeProfile.ts';
import { getIstBusinessDateString } from '../utils/dateTime.ts';
import { AppError } from '../utils/errors.ts';
import { recordAuditLog } from './auditService.ts';
import { assertShopModuleEntitlement } from './moduleEntitlementService.ts';
import { allocateRouteCode, runCapacityTransaction } from './shopCounterService.ts';

export async function listRoutes(
  shopId: Types.ObjectId | string,
  statusFilter?: 'ALL' | RouteStatus
) {
  const filter: Record<string, unknown> = { shopId };
  if (statusFilter && statusFilter !== 'ALL') {
    filter.status = statusFilter;
  }

  const [routes, employees, customers] = await Promise.all([
    DeliveryRouteModel.find(filter).sort({ status: 1, routeCode: 1 }).lean(),
    EmployeeProfileModel.find({ shopId })
      .select('employeeCode fullName status')
      .lean(),
    CustomerModel.find({
      shopId,
      routeId: { $ne: null },
      status: { $in: [CUSTOMER_STATUS.ACTIVE, CUSTOMER_STATUS.PAUSED] },
    })
      .select('routeId status')
      .lean(),
  ]);

  const empMap = new Map(employees.map((e) => [String(e._id), e]));
  const countMap = new Map<string, number>();
  for (const c of customers) {
    if (!c.routeId) continue;
    const key = String(c.routeId);
    countMap.set(key, (countMap.get(key) ?? 0) + 1);
  }

  return routes.map((route) => ({
    ...route,
    assignedEmployee: route.assignedEmployeeId
      ? empMap.get(String(route.assignedEmployeeId)) ?? null
      : null,
    assignedCustomersCount: countMap.get(String(route._id)) ?? 0,
  }));
}

export async function createRoute(
  shopId: Types.ObjectId | string,
  actorUserId: Types.ObjectId | string,
  input: {
    routeName: string;
    locality: string;
    description?: string | null;
    assignedEmployeeId?: string | null;
  }
) {
  await assertShopModuleEntitlement({
    shopId,
    module: PLATFORM_MODULES.DELIVERY,
  });

  let empId: mongoose.Types.ObjectId | null = null;
  if (input.assignedEmployeeId) {
    const emp = await EmployeeProfileModel.findOne({
      _id: input.assignedEmployeeId,
      shopId,
      status: EMPLOYEE_PROFILE_STATUS.ACTIVE,
    }).lean();
    if (!emp) {
      throw new AppError(
        400,
        'INVALID_EMPLOYEE_ASSIGNMENT',
        'Assigned employee must be an active delivery employee in your shop.'
      );
    }
    empId = emp._id;
  }

  return runCapacityTransaction(
    async (session) => {
      const routeCode = await allocateRouteCode(shopId, session);
      const created = await DeliveryRouteModel.create(
        [
          {
            shopId,
            routeCode,
            routeName: input.routeName.trim(),
            locality: input.locality.trim(),
            description: input.description?.trim() || null,
            assignedEmployeeId: empId,
            status: ROUTE_STATUS.ACTIVE,
          },
        ],
        session ? { session } : undefined
      );
      const route = Array.isArray(created) ? created[0] : created;

      if (empId) {
        await EmployeeProfileModel.updateOne(
          { _id: empId, shopId },
          { $addToSet: { assignedRouteIds: route._id } },
          session ? { session } : undefined
        );
      }

      await recordAuditLog({
        shopId,
        actorUserId,
        action: 'ROUTE_CREATED',
        entityType: 'DeliveryRoute',
        entityId: String(route._id),
        metadata: {
          routeCode,
          routeName: route.routeName,
          assignedEmployeeId: empId ? String(empId) : null,
        },
        session,
      });

      return route.toJSON();
    }
  );
}

export async function getRouteDetail(
  shopId: Types.ObjectId | string,
  routeId: string
) {
  const route = await DeliveryRouteModel.findOne({
    _id: routeId,
    shopId,
  }).lean();
  if (!route) {
    throw new AppError(404, 'ROUTE_NOT_FOUND', 'Delivery route not found.');
  }

  const [employee, customersCount] = await Promise.all([
    route.assignedEmployeeId
      ? EmployeeProfileModel.findOne({
          _id: route.assignedEmployeeId,
          shopId,
        })
          .select('employeeCode fullName mobile status')
          .lean()
      : Promise.resolve(null),
    CustomerModel.countDocuments({
      shopId,
      routeId: route._id,
      status: { $in: [CUSTOMER_STATUS.ACTIVE, CUSTOMER_STATUS.PAUSED] },
    }),
  ]);

  return {
    route,
    assignedEmployee: employee,
    assignedCustomersCount: customersCount,
  };
}

export async function updateRoute(
  shopId: Types.ObjectId | string,
  routeId: string,
  actorUserId: Types.ObjectId | string,
  input: {
    routeName?: string;
    locality?: string;
    description?: string | null;
    assignedEmployeeId?: string | null;
  }
) {
  await assertShopModuleEntitlement({
    shopId,
    module: PLATFORM_MODULES.DELIVERY,
  });

  const route = await DeliveryRouteModel.findOne({ _id: routeId, shopId });
  if (!route) {
    throw new AppError(404, 'ROUTE_NOT_FOUND', 'Delivery route not found.');
  }

  let nextEmpId = route.assignedEmployeeId ?? null;
  if (input.assignedEmployeeId !== undefined) {
    if (input.assignedEmployeeId === null || input.assignedEmployeeId === '') {
      nextEmpId = null;
    } else {
      const emp = await EmployeeProfileModel.findOne({
        _id: input.assignedEmployeeId,
        shopId,
        status: EMPLOYEE_PROFILE_STATUS.ACTIVE,
      }).lean();
      if (!emp) {
        throw new AppError(
          400,
          'INVALID_EMPLOYEE_ASSIGNMENT',
          'Assigned employee must be an active delivery employee in your shop.'
        );
      }
      nextEmpId = emp._id;
    }
  }

  if (input.routeName !== undefined) route.routeName = input.routeName.trim();
  if (input.locality !== undefined) route.locality = input.locality.trim();
  if (input.description !== undefined) {
    route.description = input.description?.trim() || null;
  }
  route.assignedEmployeeId = nextEmpId;

  await route.save();

  if (nextEmpId) {
    await EmployeeProfileModel.updateOne(
      { _id: nextEmpId, shopId },
      { $addToSet: { assignedRouteIds: route._id } }
    );
  }

  await recordAuditLog({
    shopId,
    actorUserId,
    action: 'ROUTE_UPDATED',
    entityType: 'DeliveryRoute',
    entityId: String(route._id),
    metadata: {
      routeCode: route.routeCode,
      updatedFields: Object.keys(input),
    },
  });

  return route.toJSON();
}

export async function updateRouteStatus(
  shopId: Types.ObjectId | string,
  routeId: string,
  actorUserId: Types.ObjectId | string,
  input: {
    status: RouteStatus;
    unassignCustomers?: boolean;
  }
) {
  await assertShopModuleEntitlement({
    shopId,
    module: PLATFORM_MODULES.DELIVERY,
  });

  const route = await DeliveryRouteModel.findOne({ _id: routeId, shopId });
  if (!route) {
    throw new AppError(404, 'ROUTE_NOT_FOUND', 'Delivery route not found.');
  }

  if (input.status === route.status) {
    return route.toJSON();
  }

  if (input.status === ROUTE_STATUS.INACTIVE) {
    const activeRouteCustomers = await CustomerModel.find({
      shopId,
      routeId: route._id,
      status: { $in: [CUSTOMER_STATUS.ACTIVE, CUSTOMER_STATUS.PAUSED] },
    }).lean();

    if (activeRouteCustomers.length > 0 && !input.unassignCustomers) {
      throw new AppError(
        400,
        'ROUTE_HAS_CUSTOMERS',
        `This route currently has ${activeRouteCustomers.length} customer(s). Confirm removal from this route before deactivating.`,
        { affectedCustomersCount: activeRouteCustomers.length }
      );
    }

    if (activeRouteCustomers.length > 0 && input.unassignCustomers) {
      const effectiveDate = getIstBusinessDateString();
      const ids = activeRouteCustomers.map((c) => c._id);
      await CustomerModel.updateMany(
        { _id: { $in: ids }, shopId },
        {
          $set: {
            routeId: null,
            deliverySequence: null,
            updatedBy: actorUserId,
          },
        }
      );

      await CustomerAssignmentHistoryModel.insertMany(
        activeRouteCustomers.map((c) => ({
          shopId,
          customerId: c._id,
          previousEmployeeId: c.assignedEmployeeId ?? null,
          newEmployeeId: c.assignedEmployeeId ?? null,
          previousRouteId: route._id,
          newRouteId: null,
          reason: `Removed from deactivated route ${route.routeCode}`,
          effectiveDate,
          changedBy: actorUserId,
        }))
      );
    }
  }

  route.status = input.status;
  await route.save();

  await recordAuditLog({
    shopId,
    actorUserId,
    action:
      input.status === ROUTE_STATUS.ACTIVE
        ? 'ROUTE_ACTIVATED'
        : 'ROUTE_DEACTIVATED',
    entityType: 'DeliveryRoute',
    entityId: String(route._id),
    metadata: { routeCode: route.routeCode, status: route.status },
  });

  return route.toJSON();
}

export async function getRouteCustomers(
  shopId: Types.ObjectId | string,
  routeId: string
) {
  const route = await DeliveryRouteModel.findOne({
    _id: routeId,
    shopId,
  }).lean();
  if (!route) {
    throw new AppError(404, 'ROUTE_NOT_FOUND', 'Delivery route not found.');
  }

  const customers = await CustomerModel.find({
    shopId,
    routeId: route._id,
  })
    .sort({ deliverySequence: 1, customerCode: 1 })
    .lean();

  return { route, customers };
}

export async function reorderRouteCustomers(
  shopId: Types.ObjectId | string,
  routeId: string,
  actorUserId: Types.ObjectId | string,
  orderedCustomerIds: string[]
) {
  await assertShopModuleEntitlement({
    shopId,
    module: PLATFORM_MODULES.DELIVERY,
  });

  const route = await DeliveryRouteModel.findOne({
    _id: routeId,
    shopId,
  }).lean();
  if (!route) {
    throw new AppError(404, 'ROUTE_NOT_FOUND', 'Delivery route not found.');
  }

  const uniqueIds = Array.from(new Set(orderedCustomerIds));
  if (uniqueIds.length !== orderedCustomerIds.length) {
    throw new AppError(
      400,
      'DUPLICATE_CUSTOMER_IN_ORDER',
      'Duplicate customer IDs found in delivery sequence payload.'
    );
  }

  const routeCustomers = await CustomerModel.find({
    _id: { $in: uniqueIds },
    shopId,
    routeId: route._id,
  })
    .select('_id')
    .lean();

  if (routeCustomers.length !== uniqueIds.length) {
    throw new AppError(
      400,
      'INVALID_ROUTE_CUSTOMERS',
      'One or more customers do not belong to this delivery route in your shop.'
    );
  }

  await runCapacityTransaction(
    async (session) => {
      for (let idx = 0; idx < uniqueIds.length; idx += 1) {
        await CustomerModel.updateOne(
          { _id: uniqueIds[idx], shopId, routeId: route._id },
          { $set: { deliverySequence: idx + 1, updatedBy: actorUserId } },
          session ? { session } : undefined
        );
      }

      await recordAuditLog({
        shopId,
        actorUserId,
        action: 'ROUTE_CUSTOMERS_REORDERED',
        entityType: 'DeliveryRoute',
        entityId: String(route._id),
        metadata: {
          routeCode: route.routeCode,
          reorderedCount: uniqueIds.length,
        },
        session,
      });
    }
  );

  return { updatedCount: uniqueIds.length };
}
