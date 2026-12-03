import mongoose, { type ClientSession, type Types } from 'mongoose';
import { supportsMongoTransactions } from '../config/database.ts';
import { env } from '../config/env.ts';
import {
  CUSTOMER_STATUS,
  EMPLOYEE_PROFILE_STATUS,
  USER_ROLES,
  USER_STATUS,
} from '../constants/domain.ts';
import { CustomerModel } from '../models/Customer.ts';
import { CustomerSubscriptionModel } from '../models/CustomerSubscription.ts';
import { DeliveryRouteModel } from '../models/DeliveryRoute.ts';
import { EmployeeProfileModel } from '../models/EmployeeProfile.ts';
import { ProductModel } from '../models/Product.ts';
import { ShopCounterModel, type IShopCounter } from '../models/ShopCounter.ts';
import { ShopModel } from '../models/Shop.ts';
import { ShopSubscriptionModel } from '../models/ShopSubscription.ts';
import { UserModel } from '../models/User.ts';
import { AppError } from '../utils/errors.ts';
import {
  assertCustomerCapacity,
  assertEmployeeCapacity,
} from './entitlementService.ts';

export function formatEntityCode(prefix: string, seq: number): string {
  return `${prefix}-${String(seq).padStart(4, '0')}`;
}

export function parseCodeSequence(
  code: string | null | undefined,
  prefix: string
): number {
  if (!code) return 0;
  const regex = new RegExp(`^${prefix}-(\\d+)$`, 'i');
  const match = code.trim().match(regex);
  if (!match) return 0;
  const parsed = Number.parseInt(match[1], 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

async function computeBaselineFromDatabase(
  shopId: Types.ObjectId | string,
  session?: ClientSession
) {
  let countedCustomers: number;
  let activeUsers: number;
  let activeProfiles: number;
  let customers: Array<{ customerCode?: string | null }>;
  let employees: Array<{ employeeCode?: string | null }>;
  let routes: Array<{ routeCode?: string | null }>;
  let products: Array<{ productCode?: string | null }>;
  let subscriptions: Array<{ subscriptionCode?: string | null }>;

  if (session) {
    // MongoDB replica-set ClientSession cannot run parallel operations on the same transaction.
    countedCustomers = await CustomerModel.countDocuments({
      shopId,
      status: { $in: [CUSTOMER_STATUS.ACTIVE, CUSTOMER_STATUS.PAUSED] },
    }).session(session);
    activeUsers = await UserModel.countDocuments({
      shopId,
      role: USER_ROLES.DELIVERY_EMPLOYEE,
      status: USER_STATUS.ACTIVE,
    }).session(session);
    activeProfiles = await EmployeeProfileModel.countDocuments({
      shopId,
      status: EMPLOYEE_PROFILE_STATUS.ACTIVE,
    }).session(session);
    customers = await CustomerModel.find({ shopId })
      .select('customerCode')
      .session(session)
      .lean();
    employees = await EmployeeProfileModel.find({ shopId })
      .select('employeeCode')
      .session(session)
      .lean();
    routes = await DeliveryRouteModel.find({ shopId })
      .select('routeCode')
      .session(session)
      .lean();
    products = await ProductModel.find({ shopId })
      .select('productCode')
      .session(session)
      .lean();
    subscriptions = await CustomerSubscriptionModel.find({ shopId })
      .select('subscriptionCode')
      .session(session)
      .lean();
  } else {
    [
      countedCustomers,
      activeUsers,
      activeProfiles,
      customers,
      employees,
      routes,
      products,
      subscriptions,
    ] = await Promise.all([
      CustomerModel.countDocuments({
        shopId,
        status: { $in: [CUSTOMER_STATUS.ACTIVE, CUSTOMER_STATUS.PAUSED] },
      }),
      UserModel.countDocuments({
        shopId,
        role: USER_ROLES.DELIVERY_EMPLOYEE,
        status: USER_STATUS.ACTIVE,
      }),
      EmployeeProfileModel.countDocuments({
        shopId,
        status: EMPLOYEE_PROFILE_STATUS.ACTIVE,
      }),
      CustomerModel.find({ shopId }).select('customerCode').lean(),
      EmployeeProfileModel.find({ shopId }).select('employeeCode').lean(),
      DeliveryRouteModel.find({ shopId }).select('routeCode').lean(),
      ProductModel.find({ shopId }).select('productCode').lean(),
      CustomerSubscriptionModel.find({ shopId })
        .select('subscriptionCode')
        .lean(),
    ]);
  }

  let maxCustomerSeq = 0;
  for (const c of customers) {
    const seq = parseCodeSequence(c.customerCode, 'CUST');
    if (seq > maxCustomerSeq) maxCustomerSeq = seq;
  }

  let maxEmployeeSeq = 0;
  for (const e of employees) {
    const seq = parseCodeSequence(e.employeeCode, 'EMP');
    if (seq > maxEmployeeSeq) maxEmployeeSeq = seq;
  }

  let maxRouteSeq = 0;
  for (const r of routes) {
    const seq = parseCodeSequence(r.routeCode, 'RTE');
    if (seq > maxRouteSeq) maxRouteSeq = seq;
  }

  let maxProductSeq = 0;
  for (const p of products) {
    const seq = parseCodeSequence(p.productCode, 'PRD');
    if (seq > maxProductSeq) maxProductSeq = seq;
  }

  let maxSubscriptionSeq = 0;
  for (const s of subscriptions) {
    const seq = parseCodeSequence(s.subscriptionCode, 'SUB');
    if (seq > maxSubscriptionSeq) maxSubscriptionSeq = seq;
  }

  return {
    countedCustomers,
    activeEmployees: Math.max(activeUsers, activeProfiles),
    customerSeq: maxCustomerSeq,
    employeeSeq: maxEmployeeSeq,
    routeSeq: maxRouteSeq,
    productSeq: maxProductSeq,
    subscriptionSeq: maxSubscriptionSeq,
  };
}

function isValidCounterInt(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    Number.isInteger(value) &&
    value >= 0
  );
}

export async function ensureShopCounter(
  shopId: Types.ObjectId | string,
  session?: ClientSession
): Promise<IShopCounter> {
  const existing = await ShopCounterModel.findOne({ shopId })
    .session(session ?? null)
    .lean();
  if (existing) {
    const hasAllValidFields =
      isValidCounterInt(existing.countedCustomers) &&
      isValidCounterInt(existing.activeEmployees) &&
      isValidCounterInt(existing.customerSeq) &&
      isValidCounterInt(existing.employeeSeq) &&
      isValidCounterInt(existing.routeSeq) &&
      isValidCounterInt(existing.productSeq) &&
      isValidCounterInt(existing.subscriptionSeq);

    if (hasAllValidFields) {
      return existing as unknown as IShopCounter;
    }

    const baseline = await computeBaselineFromDatabase(shopId, session);
    const normalizeSeq = (val: unknown, base: number) =>
      isValidCounterInt(val) ? Math.max(val, base) : base;
    const normalizeCount = (val: unknown, base: number) =>
      isValidCounterInt(val) ? val : base;

    const healed = await ShopCounterModel.findOneAndUpdate(
      { shopId },
      {
        $set: {
          countedCustomers: normalizeCount(
            existing.countedCustomers,
            baseline.countedCustomers
          ),
          activeEmployees: normalizeCount(
            existing.activeEmployees,
            baseline.activeEmployees
          ),
          customerSeq: normalizeSeq(existing.customerSeq, baseline.customerSeq),
          employeeSeq: normalizeSeq(existing.employeeSeq, baseline.employeeSeq),
          routeSeq: normalizeSeq(existing.routeSeq, baseline.routeSeq),
          productSeq: normalizeSeq(existing.productSeq, baseline.productSeq),
          subscriptionSeq: normalizeSeq(
            existing.subscriptionSeq,
            baseline.subscriptionSeq
          ),
          lastReconciledAt: new Date(),
        },
      },
      { new: true, session: session ?? undefined }
    ).lean();

    return (healed ?? existing) as unknown as IShopCounter;
  }

  const baseline = await computeBaselineFromDatabase(shopId, session);
  try {
    const created = await ShopCounterModel.findOneAndUpdate(
      { shopId },
      {
        $setOnInsert: {
          shopId,
          countedCustomers: baseline.countedCustomers,
          activeEmployees: baseline.activeEmployees,
          customerSeq: baseline.customerSeq,
          employeeSeq: baseline.employeeSeq,
          routeSeq: baseline.routeSeq,
          productSeq: baseline.productSeq,
          subscriptionSeq: baseline.subscriptionSeq,
          lastReconciledAt: new Date(),
        },
      },
      { upsert: true, new: true, session: session ?? undefined }
    ).lean();
    if (created) {
      return created as unknown as IShopCounter;
    }
  } catch (error) {
    const code =
      typeof error === 'object' && error && 'code' in error
        ? (error as { code?: number }).code
        : undefined;
    if (session || code !== 11000) throw error;
  }

  const fallback = await ShopCounterModel.findOne({ shopId })
    .session(session ?? null)
    .lean();
  if (!fallback) {
    throw new AppError(
      500,
      'SHOP_COUNTER_INIT_FAILED',
      'Unable to initialize shop capacity counter.'
    );
  }
  return fallback as unknown as IShopCounter;
}

export async function reconcileShopCounter(
  shopId: Types.ObjectId | string,
  session?: ClientSession
): Promise<IShopCounter> {
  const existing = await ensureShopCounter(shopId, session);
  const baseline = await computeBaselineFromDatabase(shopId, session);

  const updated = await ShopCounterModel.findOneAndUpdate(
    { shopId },
    {
      $set: {
        countedCustomers: baseline.countedCustomers,
        activeEmployees: baseline.activeEmployees,
        customerSeq: Math.max(existing.customerSeq ?? 0, baseline.customerSeq),
        employeeSeq: Math.max(existing.employeeSeq ?? 0, baseline.employeeSeq),
        routeSeq: Math.max(existing.routeSeq ?? 0, baseline.routeSeq),
        productSeq: Math.max(existing.productSeq ?? 0, baseline.productSeq),
        subscriptionSeq: Math.max(
          existing.subscriptionSeq ?? 0,
          baseline.subscriptionSeq
        ),
        lastReconciledAt: new Date(),
      },
    },
    { new: true, session: session ?? undefined }
  ).lean();

  return (updated ?? existing) as unknown as IShopCounter;
}

export interface ShopCounterIntegrityReport {
  shopId: string;
  shopCode: string | null;
  counterExists: boolean;
  healthy: boolean;
  mismatches: string[];
  counterSnapshot: {
    countedCustomers: number;
    activeEmployees: number;
    customerSeq: number;
    employeeSeq: number;
    routeSeq: number;
    productSeq: number;
    subscriptionSeq: number;
  } | null;
  liveBaseline: {
    countedCustomers: number;
    activeEmployees: number;
    customerSeq: number;
    employeeSeq: number;
    routeSeq: number;
    productSeq: number;
    subscriptionSeq: number;
  };
}

/**
 * Read-only ShopCounter verification utility.
 * Compares ShopCounter fields against live database counts and sequence maxima without modifying any documents.
 */
export async function inspectShopCounterIntegrity(
  shopId?: Types.ObjectId | string
): Promise<{
  checkedShops: number;
  healthyShops: number;
  driftedShops: number;
  reports: ShopCounterIntegrityReport[];
}> {
  const shops = shopId
    ? await ShopModel.find({ _id: shopId }).select('_id shopCode').lean()
    : await ShopModel.find().select('_id shopCode').lean();

  const reports: ShopCounterIntegrityReport[] = [];

  for (const shop of shops) {
    const [counter, liveBaseline] = await Promise.all([
      ShopCounterModel.findOne({ shopId: shop._id }).lean(),
      computeBaselineFromDatabase(shop._id),
    ]);

    const mismatches: string[] = [];
    if (!counter) {
      if (
        liveBaseline.countedCustomers > 0 ||
        liveBaseline.activeEmployees > 0 ||
        liveBaseline.customerSeq > 0 ||
        liveBaseline.employeeSeq > 0 ||
        liveBaseline.routeSeq > 0 ||
        liveBaseline.productSeq > 0 ||
        liveBaseline.subscriptionSeq > 0
      ) {
        mismatches.push('counter_missing_with_existing_records');
      }
    } else {
      if (counter.countedCustomers !== liveBaseline.countedCustomers) {
        mismatches.push(
          `countedCustomers(counter=${counter.countedCustomers}, live=${liveBaseline.countedCustomers})`
        );
      }
      if (counter.activeEmployees !== liveBaseline.activeEmployees) {
        mismatches.push(
          `activeEmployees(counter=${counter.activeEmployees}, live=${liveBaseline.activeEmployees})`
        );
      }
      if (counter.customerSeq < liveBaseline.customerSeq) {
        mismatches.push(
          `customerSeq(counter=${counter.customerSeq}, maxLive=${liveBaseline.customerSeq})`
        );
      }
      if (counter.employeeSeq < liveBaseline.employeeSeq) {
        mismatches.push(
          `employeeSeq(counter=${counter.employeeSeq}, maxLive=${liveBaseline.employeeSeq})`
        );
      }
      if (counter.routeSeq < liveBaseline.routeSeq) {
        mismatches.push(
          `routeSeq(counter=${counter.routeSeq}, maxLive=${liveBaseline.routeSeq})`
        );
      }
      if ((counter.productSeq ?? 0) < liveBaseline.productSeq) {
        mismatches.push(
          `productSeq(counter=${counter.productSeq ?? 0}, maxLive=${liveBaseline.productSeq})`
        );
      }
      if ((counter.subscriptionSeq ?? 0) < liveBaseline.subscriptionSeq) {
        mismatches.push(
          `subscriptionSeq(counter=${counter.subscriptionSeq ?? 0}, maxLive=${liveBaseline.subscriptionSeq})`
        );
      }
    }

    reports.push({
      shopId: String(shop._id),
      shopCode: shop.shopCode ?? null,
      counterExists: Boolean(counter),
      healthy: mismatches.length === 0,
      mismatches,
      counterSnapshot: counter
        ? {
            countedCustomers: counter.countedCustomers,
            activeEmployees: counter.activeEmployees,
            customerSeq: counter.customerSeq,
            employeeSeq: counter.employeeSeq,
            routeSeq: counter.routeSeq,
            productSeq: counter.productSeq ?? 0,
            subscriptionSeq: counter.subscriptionSeq ?? 0,
          }
        : null,
      liveBaseline,
    });
  }

  const healthyShops = reports.filter((r) => r.healthy).length;
  return {
    checkedShops: reports.length,
    healthyShops,
    driftedShops: reports.length - healthyShops,
    reports,
  };
}

/**
 * Runs a capacity-sensitive or multi-document operation inside a MongoDB replica-set
 * or sharded-cluster transaction.
 * Fails safely with HTTP 503 TRANSACTION_SAFETY_UNAVAILABLE in non-test runtimes if
 * MongoDB transactions are unavailable (never silently falls back to non-atomic writes).
 */
export async function runCapacityTransaction<T>(
  work: (session: ClientSession | undefined) => Promise<T>
): Promise<T> {
  const txSupported = await supportsMongoTransactions();
  if (txSupported) {
    const session = await mongoose.startSession();
    try {
      let result!: T;
      await session.withTransaction(async () => {
        result = await work(session);
      });
      return result;
    } finally {
      await session.endSession();
    }
  }

  if (!env.isTest) {
    throw new AppError(
      503,
      'TRANSACTION_SAFETY_UNAVAILABLE',
      'Transaction-safe execution requires a MongoDB replica set or sharded cluster. Please verify database configuration.'
    );
  }

  return work(undefined);
}

export async function reserveCustomerCapacityAndCodes(
  shopId: Types.ObjectId | string,
  customerDelta: number,
  codeCount: number,
  session?: ClientSession
): Promise<{ customerCodes: string[] }> {
  const subscription = await ShopSubscriptionModel.findOne({ shopId })
    .session(session ?? null)
    .lean();
  await ensureShopCounter(shopId, session);

  if (!subscription) {
    throw new AppError(
      403,
      'SUBSCRIPTION_NOT_FOUND',
      'Shop subscription record not found.'
    );
  }

  const limit = subscription.customerLimitSnapshot;

  const filter: Record<string, unknown> =
    customerDelta > 0
      ? {
          shopId,
          countedCustomers: { $lte: limit - customerDelta },
        }
      : { shopId };

  const updated = await ShopCounterModel.findOneAndUpdate(
    filter,
    {
      $inc: {
        countedCustomers: customerDelta,
        customerSeq: codeCount,
      },
    },
    { new: true, session: session ?? undefined }
  ).lean();

  if (!updated) {
    const current = await ShopCounterModel.findOne({ shopId })
      .session(session ?? null)
      .lean();
    assertCustomerCapacity(current?.countedCustomers ?? limit, limit, customerDelta);
    throw new AppError(
      403,
      'PLAN_CUSTOMER_LIMIT_REACHED',
      'Customer subscription limit reached.'
    );
  }

  const endSeq = updated.customerSeq;
  const startSeq = endSeq - codeCount + 1;
  const customerCodes: string[] = [];
  for (let s = startSeq; s <= endSeq; s += 1) {
    customerCodes.push(formatEntityCode('CUST', s));
  }

  return { customerCodes };
}

export async function releaseCustomerCapacity(
  shopId: Types.ObjectId | string,
  delta = 1,
  session?: ClientSession
): Promise<void> {
  if (delta <= 0) return;
  await ensureShopCounter(shopId, session);
  const updated = await ShopCounterModel.findOneAndUpdate(
    { shopId, countedCustomers: { $gte: delta } },
    { $inc: { countedCustomers: -delta } },
    { new: true, session: session ?? undefined }
  );

  if (!updated) {
    await ShopCounterModel.findOneAndUpdate(
      { shopId },
      { $set: { countedCustomers: 0 } },
      { session: session ?? undefined }
    );
  }
}

export async function reserveEmployeeCapacityAndCode(
  shopId: Types.ObjectId | string,
  session?: ClientSession
): Promise<{ employeeCode: string }> {
  const subscription = await ShopSubscriptionModel.findOne({ shopId })
    .session(session ?? null)
    .lean();
  await ensureShopCounter(shopId, session);

  if (!subscription) {
    throw new AppError(
      403,
      'SUBSCRIPTION_NOT_FOUND',
      'Shop subscription record not found.'
    );
  }

  const limit = subscription.employeeLimitSnapshot;
  const updated = await ShopCounterModel.findOneAndUpdate(
    {
      shopId,
      activeEmployees: { $lte: limit - 1 },
    },
    {
      $inc: {
        activeEmployees: 1,
        employeeSeq: 1,
      },
    },
    { new: true, session: session ?? undefined }
  ).lean();

  if (!updated) {
    const current = await ShopCounterModel.findOne({ shopId })
      .session(session ?? null)
      .lean();
    assertEmployeeCapacity(current?.activeEmployees ?? limit, limit, 1);
    throw new AppError(
      403,
      'PLAN_EMPLOYEE_LIMIT_REACHED',
      'Delivery employee subscription limit reached.'
    );
  }

  return { employeeCode: formatEntityCode('EMP', updated.employeeSeq) };
}

export async function reserveEmployeeReactivationSlot(
  shopId: Types.ObjectId | string,
  session?: ClientSession
): Promise<void> {
  const subscription = await ShopSubscriptionModel.findOne({ shopId })
    .session(session ?? null)
    .lean();
  await ensureShopCounter(shopId, session);

  if (!subscription) {
    throw new AppError(
      403,
      'SUBSCRIPTION_NOT_FOUND',
      'Shop subscription record not found.'
    );
  }

  const limit = subscription.employeeLimitSnapshot;
  const updated = await ShopCounterModel.findOneAndUpdate(
    {
      shopId,
      activeEmployees: { $lte: limit - 1 },
    },
    {
      $inc: {
        activeEmployees: 1,
      },
    },
    { new: true, session: session ?? undefined }
  ).lean();

  if (!updated) {
    const current = await ShopCounterModel.findOne({ shopId })
      .session(session ?? null)
      .lean();
    assertEmployeeCapacity(current?.activeEmployees ?? limit, limit, 1);
    throw new AppError(
      403,
      'PLAN_EMPLOYEE_LIMIT_REACHED',
      'Delivery employee subscription limit reached.'
    );
  }
}

export async function releaseEmployeeCapacity(
  shopId: Types.ObjectId | string,
  session?: ClientSession
): Promise<void> {
  await ensureShopCounter(shopId, session);
  const updated = await ShopCounterModel.findOneAndUpdate(
    { shopId, activeEmployees: { $gte: 1 } },
    { $inc: { activeEmployees: -1 } },
    { new: true, session: session ?? undefined }
  );

  if (!updated) {
    await ShopCounterModel.findOneAndUpdate(
      { shopId },
      { $set: { activeEmployees: 0 } },
      { session: session ?? undefined }
    );
  }
}

export async function allocateRouteCode(
  shopId: Types.ObjectId | string,
  session?: ClientSession
): Promise<string> {
  await ensureShopCounter(shopId, session);
  const updated = await ShopCounterModel.findOneAndUpdate(
    { shopId },
    { $inc: { routeSeq: 1 } },
    { new: true, session: session ?? undefined }
  ).lean();

  if (!updated) {
    throw new AppError(
      500,
      'ROUTE_CODE_ALLOCATION_FAILED',
      'Unable to allocate a delivery route code.'
    );
  }
  return formatEntityCode('RTE', updated.routeSeq);
}

export async function allocateProductCode(
  shopId: Types.ObjectId | string,
  session?: ClientSession
): Promise<string> {
  await ensureShopCounter(shopId, session);
  const updated = await ShopCounterModel.findOneAndUpdate(
    { shopId },
    { $inc: { productSeq: 1 } },
    { new: true, session: session ?? undefined }
  ).lean();

  if (!updated) {
    throw new AppError(
      500,
      'PRODUCT_CODE_ALLOCATION_FAILED',
      'Unable to allocate a product code.'
    );
  }
  return formatEntityCode('PRD', updated.productSeq);
}

export async function allocateSubscriptionCode(
  shopId: Types.ObjectId | string,
  session?: ClientSession
): Promise<string> {
  await ensureShopCounter(shopId, session);
  const updated = await ShopCounterModel.findOneAndUpdate(
    { shopId },
    { $inc: { subscriptionSeq: 1 } },
    { new: true, session: session ?? undefined }
  ).lean();

  if (!updated) {
    throw new AppError(
      500,
      'SUBSCRIPTION_CODE_ALLOCATION_FAILED',
      'Unable to allocate a subscription code.'
    );
  }
  return formatEntityCode('SUB', updated.subscriptionSeq);
}

