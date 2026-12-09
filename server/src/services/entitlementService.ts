import type { Types } from 'mongoose';
import {
  CUSTOMER_STATUS,
  USER_ROLES,
  USER_STATUS,
  type CustomerStatus,
} from '../constants/domain.ts';
import { CustomerModel } from '../models/Customer.ts';
import { ShopSubscriptionModel } from '../models/ShopSubscription.ts';
import { UserModel } from '../models/User.ts';
import { AppError } from '../utils/errors.ts';

export interface ShopEntitlementSummary {
  customerLimit: number;
  employeeLimit: number;
  activeOrPausedCustomers: number;
  activeEmployees: number;
  remainingCustomerSlots: number;
  remainingEmployeeSlots: number;
  isOverCustomerLimit: boolean;
  isOverEmployeeLimit: boolean;
}

/**
 * ACTIVE and PAUSED customers count toward the plan limit; INACTIVE customers do not.
 */
export function countsTowardCustomerLimit(status: CustomerStatus): boolean {
  return (
    status === CUSTOMER_STATUS.ACTIVE || status === CUSTOMER_STATUS.PAUSED
  );
}

export function assertCustomerCapacity(
  currentActiveAndPausedCount: number,
  customerLimit: number,
  incomingDelta = 1
): void {
  if (currentActiveAndPausedCount + incomingDelta > customerLimit) {
    throw new AppError(
      403,
      'PLAN_CUSTOMER_LIMIT_REACHED',
      `Customer limit reached (${currentActiveAndPausedCount}/${customerLimit}). Upgrade your subscription plan to add or reactivate customers.`
    );
  }
}

export function assertEmployeeCapacity(
  currentActiveEmployeeCount: number,
  employeeLimit: number,
  incomingDelta = 1
): void {
  if (currentActiveEmployeeCount + incomingDelta > employeeLimit) {
    throw new AppError(
      403,
      'PLAN_EMPLOYEE_LIMIT_REACHED',
      `Delivery employee limit reached (${currentActiveEmployeeCount}/${employeeLimit}). Upgrade your subscription plan to add or reactivate employees.`
    );
  }
}

export async function getShopUsageSummary(
  shopId: Types.ObjectId | string,
  overrideActiveOrPausedCustomerCount?: number,
  preloadedSubscription?: {
    customerLimitSnapshot?: number;
    employeeLimitSnapshot?: number;
  } | null
): Promise<ShopEntitlementSummary> {
  const [subscription, activeEmployees, queriedCustomers] = await Promise.all([
    preloadedSubscription !== undefined
      ? Promise.resolve(preloadedSubscription)
      : ShopSubscriptionModel.findOne({ shopId })
          .select('customerLimitSnapshot employeeLimitSnapshot')
          .lean(),
    UserModel.countDocuments({
      shopId,
      role: USER_ROLES.DELIVERY_EMPLOYEE,
      status: USER_STATUS.ACTIVE,
    }),
    typeof overrideActiveOrPausedCustomerCount === 'number'
      ? Promise.resolve(overrideActiveOrPausedCustomerCount)
      : CustomerModel.countDocuments({
          shopId,
          status: { $in: [CUSTOMER_STATUS.ACTIVE, CUSTOMER_STATUS.PAUSED] },
        }),
  ]);

  const customerLimit = subscription?.customerLimitSnapshot ?? 100;
  const employeeLimit = subscription?.employeeLimitSnapshot ?? 3;
  const activeOrPausedCustomers = queriedCustomers;

  return {
    customerLimit,
    employeeLimit,
    activeOrPausedCustomers,
    activeEmployees,
    remainingCustomerSlots: Math.max(
      0,
      customerLimit - activeOrPausedCustomers
    ),
    remainingEmployeeSlots: Math.max(0, employeeLimit - activeEmployees),
    isOverCustomerLimit: activeOrPausedCustomers > customerLimit,
    isOverEmployeeLimit: activeEmployees > employeeLimit,
  };
}

