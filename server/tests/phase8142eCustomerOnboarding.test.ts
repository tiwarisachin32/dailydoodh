import express, { type Request } from 'express';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  CUSTOMER_STATUS,
  DELIVERY_SHIFTS,
  EMPLOYEE_PROFILE_STATUS,
  PLATFORM_MODULES,
  PRODUCT_STATUS,
  ROUTE_STATUS,
  SHOP_STATUS,
  SUBSCRIPTION_DELIVERY_SHIFTS,
  SUBSCRIPTION_FREQUENCIES,
  SUBSCRIPTION_FULFILMENT_MODES,
  SUBSCRIPTION_PRICING_MODES,
  SUBSCRIPTION_STATUS,
  USER_ROLES,
  type PlatformModule,
} from '../src/constants/domain.ts';
import { env } from '../src/config/env.ts';
import * as databaseConfig from '../src/config/database.ts';
import {
  handleCreateCustomer,
  handleOnboardCustomer,
} from '../src/controllers/customerController.ts';
import { handleCreateCustomerSubscription } from '../src/controllers/customerSubscriptionController.ts';
import { requireRoles } from '../src/middleware/auth.ts';
import { errorHandler } from '../src/middleware/errorHandler.ts';
import { requireWritableSubscription } from '../src/middleware/subscription.ts';
import { validateRequest } from '../src/middleware/validate.ts';
import { AuditLogModel } from '../src/models/AuditLog.ts';
import { CustomerModel } from '../src/models/Customer.ts';
import { CustomerAssignmentHistoryModel } from '../src/models/CustomerAssignmentHistory.ts';
import { CustomerStatusHistoryModel } from '../src/models/CustomerStatusHistory.ts';
import { CustomerSubscriptionModel } from '../src/models/CustomerSubscription.ts';
import { CustomerSubscriptionRevisionModel } from '../src/models/CustomerSubscriptionRevision.ts';
import { DeliveryOperationRequestModel } from '../src/models/DeliveryOperationRequest.ts';
import { DeliveryRouteModel } from '../src/models/DeliveryRoute.ts';
import { EmployeeProfileModel } from '../src/models/EmployeeProfile.ts';
import { OpeningBalanceHistoryModel } from '../src/models/OpeningBalanceHistory.ts';
import { PlanModel } from '../src/models/Plan.ts';
import { ProductModel } from '../src/models/Product.ts';
import { ProductPriceModel } from '../src/models/ProductPrice.ts';
import { ShopModel } from '../src/models/Shop.ts';
import { ShopCounterModel } from '../src/models/ShopCounter.ts';
import { ShopSubscriptionModel } from '../src/models/ShopSubscription.ts';
import { UserModel } from '../src/models/User.ts';
import { asyncHandler } from '../src/utils/asyncHandler.ts';
import {
  createCustomerSchema,
  createCustomerSubscriptionSchema,
  idParamSchema,
  onboardCustomerSchema,
} from '../src/validators/schemas.ts';

type PlainDoc = Record<string, any>;

function matchesFilter(doc: PlainDoc, filter: Record<string, any>): boolean {
  for (const [key, cond] of Object.entries(filter)) {
    if (key === '$or' && Array.isArray(cond)) {
      const anyMatch = cond.some((sub) => matchesFilter(doc, sub));
      if (!anyMatch) return false;
      continue;
    }

    const val = doc[key];
    if (cond instanceof RegExp) {
      if (typeof val !== 'string' || !cond.test(val)) return false;
      continue;
    }
    if (
      cond &&
      typeof cond === 'object' &&
      !(cond instanceof mongoose.Types.ObjectId) &&
      !(cond instanceof Date)
    ) {
      if ('$in' in cond && Array.isArray(cond.$in)) {
        const set = cond.$in.map((x: unknown) => String(x));
        if (!set.includes(String(val))) return false;
        continue;
      }
      if ('$ne' in cond) {
        if (String(val) === String(cond.$ne)) return false;
        continue;
      }
      if ('$lt' in cond) {
        if (!(Number(val) < Number(cond.$lt))) return false;
        continue;
      }
      if ('$lte' in cond) {
        if (!(Number(val) <= Number(cond.$lte))) return false;
        continue;
      }
      if ('$gt' in cond) {
        if (!(Number(val) > Number(cond.$gt))) return false;
        continue;
      }
      if ('$gte' in cond) {
        if (!(Number(val) >= Number(cond.$gte))) return false;
        continue;
      }
    }
    if (String(val) !== String(cond)) {
      return false;
    }
  }
  return true;
}

function makeQueryChain<T>(loader: () => T) {
  const exec = () => Promise.resolve(loader());
  const chain: Record<string, any> = {
    select: () => chain,
    sort: () => chain,
    limit: () => chain,
    session: () => chain,
    populate: () => chain,
    lean: () => exec(),
    then: (onFulfilled: any, onRejected: any) => exec().then(onFulfilled, onRejected),
  };
  return chain;
}

function makeMutableDoc(doc: PlainDoc): PlainDoc {
  return {
    ...doc,
    toJSON() {
      const out: PlainDoc = {};
      for (const [k, v] of Object.entries(this)) {
        if (typeof v !== 'function') out[k] = v;
      }
      return out;
    },
    toObject() {
      return this.toJSON();
    },
  };
}

function attachCollectionSpies(model: any, collection: PlainDoc[]) {
  vi.spyOn(model, 'find').mockImplementation((filter: Record<string, any> = {}) =>
    makeQueryChain(() =>
      collection
        .filter((doc) => matchesFilter(doc, filter))
        .map((doc) => makeMutableDoc(doc))
    )
  );
  vi.spyOn(model, 'findOne').mockImplementation(
    (filter: Record<string, any> = {}) =>
      makeQueryChain(() => {
        const found = collection.find((doc) => matchesFilter(doc, filter));
        return found ? makeMutableDoc(found) : null;
      })
  );
  vi.spyOn(model, 'findById').mockImplementation((id: unknown) =>
    makeQueryChain(() => {
      const found = collection.find((doc) => String(doc._id) === String(id));
      return found ? makeMutableDoc(found) : null;
    })
  );
  vi.spyOn(model, 'countDocuments').mockImplementation(
    (filter: Record<string, any> = {}) =>
      makeQueryChain(() =>
        collection.filter((doc) => matchesFilter(doc, filter)).length
      )
  );
  vi.spyOn(model, 'create').mockImplementation(async (docsOrDoc: any) => {
    const arr = Array.isArray(docsOrDoc) ? docsOrDoc : [docsOrDoc];
    const inserted = arr.map((item) => {
      const doc = {
        _id: item._id ?? new mongoose.Types.ObjectId(),
        createdAt: new Date(),
        updatedAt: new Date(),
        ...item,
      };
      collection.push(doc);
      return makeMutableDoc(doc);
    });
    return Array.isArray(docsOrDoc) ? inserted : inserted[0];
  });
  vi.spyOn(model, 'deleteMany').mockImplementation(
    async (filter: Record<string, any> = {}) => {
      let deletedCount = 0;
      for (let i = collection.length - 1; i >= 0; i -= 1) {
        if (matchesFilter(collection[i], filter)) {
          collection.splice(i, 1);
          deletedCount += 1;
        }
      }
      return { acknowledged: true, deletedCount };
    }
  );
  vi.spyOn(model, 'deleteOne').mockImplementation(
    async (filter: Record<string, any> = {}) => {
      const idx = collection.findIndex((doc) => matchesFilter(doc, filter));
      if (idx >= 0) {
        collection.splice(idx, 1);
        return { acknowledged: true, deletedCount: 1 };
      }
      return { acknowledged: true, deletedCount: 0 };
    }
  );
  vi.spyOn(model, 'findOneAndUpdate').mockImplementation(
    (
      filter: Record<string, any>,
      update: Record<string, any>,
      options: Record<string, any> = {}
    ) =>
      makeQueryChain(() => {
        let idx = collection.findIndex((doc) => matchesFilter(doc, filter));
        if (idx < 0 && options.upsert) {
          const base: PlainDoc = {
            _id: new mongoose.Types.ObjectId(),
            ...(update.$setOnInsert ?? {}),
          };
          collection.push(base);
          idx = collection.length - 1;
        }
        if (idx < 0) return null;
        const target = collection[idx];
        if (update.$set) {
          Object.assign(target, update.$set);
        }
        if (update.$inc) {
          for (const [k, delta] of Object.entries(update.$inc)) {
            target[k] = Number(target[k] ?? 0) + Number(delta);
          }
        }
        target.updatedAt = new Date();
        return makeMutableDoc(target);
      })
  );
}

interface TestHarnessConfig {
  activeModules?: PlatformModule[];
  maxCustomers?: number;
  initialCountedCustomers?: number;
  canMutateBusinessData?: boolean;
  shopPickupEnabled?: boolean;
}

function setupOnboardingHarness(config: TestHarnessConfig = {}) {
  const shopId = new mongoose.Types.ObjectId();
  const otherShopId = new mongoose.Types.ObjectId();
  const actorUserId = new mongoose.Types.ObjectId();
  const planId = new mongoose.Types.ObjectId();
  const employeeId = new mongoose.Types.ObjectId();
  const otherEmployeeId = new mongoose.Types.ObjectId();
  const routeId = new mongoose.Types.ObjectId();
  const otherRouteId = new mongoose.Types.ObjectId();
  const milkProductId = new mongoose.Types.ObjectId();
  const buffaloProductId = new mongoose.Types.ObjectId();
  const inactiveProductId = new mongoose.Types.ObjectId();
  const posOnlyProductId = new mongoose.Types.ObjectId();

  const activeModules = config.activeModules ?? [PLATFORM_MODULES.DELIVERY];
  const maxCustomers = config.maxCustomers ?? 100;

  const store = {
    shops: [
      {
        _id: shopId,
        shopCode: 'SHP-0001',
        shopName: 'Lakshmi Dairy',
        city: 'Hyderabad',
        state: 'Telangana',
        status: SHOP_STATUS.ACTIVE,
        enabledModules: [...activeModules],
        storePickupSettings: {
          enabled: Boolean(config.shopPickupEnabled),
        },
        posSettings: {
          enabled: activeModules.includes(PLATFORM_MODULES.POS),
        },
      },
      {
        _id: otherShopId,
        shopCode: 'SHP-0002',
        shopName: 'Other Dairy',
        city: 'Vijayawada',
        state: 'Andhra Pradesh',
        status: SHOP_STATUS.ACTIVE,
        enabledModules: [PLATFORM_MODULES.DELIVERY],
      },
    ] as PlainDoc[],
    plans: [
      {
        _id: planId,
        planCode: 'PRO',
        name: 'Professional',
        monthlyPricePaise: 99900,
        maxCustomers,
        maxEmployees: 10,
        includedModules: [...activeModules],
        availableModules: [
          PLATFORM_MODULES.DELIVERY,
          PLATFORM_MODULES.PICKUP,
          PLATFORM_MODULES.POS,
        ],
        isActive: true,
      },
    ] as PlainDoc[],
    shopSubscriptions: [
      {
        _id: new mongoose.Types.ObjectId(),
        shopId,
        planId,
        status: SUBSCRIPTION_STATUS.ACTIVE,
        customerLimitSnapshot: maxCustomers,
        employeeLimitSnapshot: 10,
        maxCustomers,
        maxEmployees: 10,
        moduleEntitlements: activeModules.map((mod) => ({
          module: mod,
          status: 'ACTIVE',
          source: 'SUBSCRIPTION_PLAN',
          effectiveFrom: new Date('2026-01-01T00:00:00.000Z'),
          expiresAt: null,
          revokedAt: null,
        })),
      },
    ] as PlainDoc[],
    counters: [
      {
        _id: new mongoose.Types.ObjectId(),
        shopId,
        countedCustomers: config.initialCountedCustomers ?? 0,
        activeEmployees: 1,
        customerSeq: config.initialCountedCustomers ?? 0,
        employeeSeq: 1,
        routeSeq: 1,
        productSeq: 4,
        subscriptionSeq: 0,
        lastReconciledAt: new Date(),
      },
    ] as PlainDoc[],
    users: [] as PlainDoc[],
    employees: [
      {
        _id: employeeId,
        shopId,
        employeeCode: 'EMP-0001',
        fullName: 'Ramesh Delivery',
        status: EMPLOYEE_PROFILE_STATUS.ACTIVE,
      },
      {
        _id: otherEmployeeId,
        shopId: otherShopId,
        employeeCode: 'EMP-0001',
        fullName: 'Foreign Employee',
        status: EMPLOYEE_PROFILE_STATUS.ACTIVE,
      },
    ] as PlainDoc[],
    routes: [
      {
        _id: routeId,
        shopId,
        routeCode: 'RTE-0001',
        routeName: 'Jubilee Route',
        locality: 'Jubilee Hills',
        status: ROUTE_STATUS.ACTIVE,
      },
      {
        _id: otherRouteId,
        shopId: otherShopId,
        routeCode: 'RTE-0001',
        routeName: 'Foreign Route',
        locality: 'Benz Circle',
        status: ROUTE_STATUS.ACTIVE,
      },
    ] as PlainDoc[],
    products: [
      {
        _id: milkProductId,
        shopId,
        productCode: 'PRD-0001',
        name: 'Fresh Cow Milk',
        category: 'MILK',
        baseUnit: 'ML',
        displayUnit: 'LITRE',
        pricingQuantityBase: 1000,
        minimumQuantityBase: 250,
        quantityStepBase: 250,
        status: PRODUCT_STATUS.ACTIVE,
        availableForSubscriptions: true,
        availableForPos: false,
      },
      {
        _id: buffaloProductId,
        shopId,
        productCode: 'PRD-0002',
        name: 'Buffalo Milk',
        category: 'MILK',
        baseUnit: 'ML',
        displayUnit: 'LITRE',
        pricingQuantityBase: 1000,
        minimumQuantityBase: 250,
        quantityStepBase: 250,
        status: PRODUCT_STATUS.ACTIVE,
        availableForSubscriptions: true,
        availableForPos: true,
      },
      {
        _id: inactiveProductId,
        shopId,
        productCode: 'PRD-0003',
        name: 'Old Skim Milk',
        category: 'MILK',
        baseUnit: 'ML',
        displayUnit: 'LITRE',
        pricingQuantityBase: 1000,
        minimumQuantityBase: 500,
        quantityStepBase: 500,
        status: PRODUCT_STATUS.INACTIVE,
        availableForSubscriptions: true,
        availableForPos: false,
      },
      {
        _id: posOnlyProductId,
        shopId,
        productCode: 'PRD-0004',
        name: 'Counter Lassi',
        category: 'BUTTERMILK',
        baseUnit: 'PIECE',
        displayUnit: 'PIECE',
        pricingQuantityBase: 1,
        minimumQuantityBase: 1,
        quantityStepBase: 1,
        status: PRODUCT_STATUS.ACTIVE,
        availableForSubscriptions: false,
        availableForPos: true,
      },
    ] as PlainDoc[],
    productPrices: [
      {
        _id: new mongoose.Types.ObjectId(),
        shopId,
        productId: milkProductId,
        pricePaise: 6000,
        pricingQuantityBase: 1000,
        effectiveFromDate: '2026-01-01',
        effectiveToDateExclusive: null,
        status: 'ACTIVE',
      },
      {
        _id: new mongoose.Types.ObjectId(),
        shopId,
        productId: buffaloProductId,
        pricePaise: 8000,
        pricingQuantityBase: 1000,
        effectiveFromDate: '2026-01-01',
        effectiveToDateExclusive: null,
        status: 'ACTIVE',
      },
    ] as PlainDoc[],
    customers: [] as PlainDoc[],
    customerStatusHistories: [] as PlainDoc[],
    assignmentHistories: [] as PlainDoc[],
    openingBalanceHistories: [] as PlainDoc[],
    subscriptions: [] as PlainDoc[],
    revisions: [] as PlainDoc[],
    idempotencyRequests: [] as PlainDoc[],
    auditLogs: [] as PlainDoc[],
  };

  vi.spyOn(databaseConfig, 'supportsMongoTransactions').mockResolvedValue(false);
  attachCollectionSpies(ShopModel, store.shops);
  attachCollectionSpies(PlanModel, store.plans);
  attachCollectionSpies(ShopSubscriptionModel, store.shopSubscriptions);
  attachCollectionSpies(ShopCounterModel, store.counters);
  attachCollectionSpies(UserModel, store.users);
  attachCollectionSpies(EmployeeProfileModel, store.employees);
  attachCollectionSpies(DeliveryRouteModel, store.routes);
  attachCollectionSpies(ProductModel, store.products);
  attachCollectionSpies(ProductPriceModel, store.productPrices);
  attachCollectionSpies(CustomerModel, store.customers);
  attachCollectionSpies(CustomerStatusHistoryModel, store.customerStatusHistories);
  attachCollectionSpies(CustomerAssignmentHistoryModel, store.assignmentHistories);
  attachCollectionSpies(OpeningBalanceHistoryModel, store.openingBalanceHistories);
  attachCollectionSpies(CustomerSubscriptionModel, store.subscriptions);
  attachCollectionSpies(CustomerSubscriptionRevisionModel, store.revisions);
  attachCollectionSpies(DeliveryOperationRequestModel, store.idempotencyRequests);
  attachCollectionSpies(AuditLogModel, store.auditLogs);

  const canMutate = config.canMutateBusinessData ?? true;

  const app = express();
  app.use(express.json());
  app.use((req: Request, _res, next) => {
    req.auth = {
      user: {
        _id: actorUserId,
        email: 'owner@lakshmidairy.in',
        fullName: 'Owner',
        role: USER_ROLES.SHOP_OWNER,
        shopId,
        status: 'ACTIVE',
      } as any,
      shop: store.shops[0] as any,
    };
    req.tenantShopId = shopId;
    req.subscriptionRecord = store.shopSubscriptions[0] as any;
    req.subscriptionState = {
      status: SUBSCRIPTION_STATUS.ACTIVE,
      effectiveStatus: canMutate ? 'ACTIVE' : 'EXPIRED',
      isReadOnly: !canMutate,
      canMutateBusinessData: canMutate,
      reason: canMutate ? null : 'Subscription has expired.',
    } as any;
    next();
  });

  app.post(
    '/api/shop/customers',
    requireRoles(USER_ROLES.SHOP_OWNER),
    requireWritableSubscription,
    validateRequest({ body: createCustomerSchema }),
    asyncHandler(handleCreateCustomer)
  );
  app.post(
    '/api/shop/customers/onboard',
    requireRoles(USER_ROLES.SHOP_OWNER),
    requireWritableSubscription,
    validateRequest({ body: onboardCustomerSchema }),
    asyncHandler(handleOnboardCustomer)
  );
  app.post(
    '/api/shop/customers/:id/subscriptions',
    requireRoles(USER_ROLES.SHOP_OWNER),
    requireWritableSubscription,
    validateRequest({
      params: idParamSchema,
      body: createCustomerSubscriptionSchema,
    }),
    asyncHandler(handleCreateCustomerSubscription)
  );
  app.use(errorHandler);

  return {
    app,
    store,
    ids: {
      shopId,
      otherShopId,
      employeeId,
      otherEmployeeId,
      routeId,
      otherRouteId,
      milkProductId,
      buffaloProductId,
      inactiveProductId,
      posOnlyProductId,
    },
  };
}

describe('Phase 8.14.2E — Single-Step Customer Onboarding', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('creates customer + daily morning subscription + assignment atomically with server-computed charge', async () => {
    const { app, store, ids } = setupOnboardingHarness();

    const res = await request(app)
      .post('/api/shop/customers/onboard')
      .send({
        idempotencyKey: 'onb-test-001',
        fullName: 'Srinivas Rao',
        mobile: '9876543210',
        addressLine1: 'Plot 42, Jubilee Hills',
        assignedEmployeeId: String(ids.employeeId),
        routeId: String(ids.routeId),
        subscription: {
          productId: String(ids.milkProductId),
          quantityBase: 500,
          shift: DELIVERY_SHIFTS.MORNING,
          startDate: '2026-04-01',
        },
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.customer.customerCode).toBe('CUST-0001');
    expect(res.body.data.customer.preferredShift).toBe(DELIVERY_SHIFTS.MORNING);
    expect(String(res.body.data.customer.assignedEmployeeId)).toBe(
      String(ids.employeeId)
    );
    expect(String(res.body.data.customer.routeId)).toBe(String(ids.routeId));
    expect(res.body.data.summary.subscriptionsCreatedCount).toBe(1);
    expect(res.body.data.summary.totalDailyQuantityBase).toBe(500);
    // 500 ml of ₹60/1000ml => 3000 paise (₹30)
    expect(res.body.data.summary.estimatedDailyChargePaise).toBe(3000);
    expect(store.customers).toHaveLength(1);
    expect(store.subscriptions).toHaveLength(1);
    expect(store.revisions).toHaveLength(1);
    expect(store.revisions[0].frequency).toBe(SUBSCRIPTION_FREQUENCIES.DAILY);
    expect(store.revisions[0].fulfilmentMode).toBe(
      SUBSCRIPTION_FULFILMENT_MODES.HOME_DELIVERY
    );
    expect(store.assignmentHistories).toHaveLength(1);
    expect(store.customerStatusHistories).toHaveLength(1);
    expect(store.counters[0].countedCustomers).toBe(1);
  });

  it('expands BOTH shifts into distinct MORNING and EVENING subscriptions with accurate daily totals', async () => {
    const { app, store, ids } = setupOnboardingHarness();

    const res = await request(app)
      .post('/api/shop/customers/onboard')
      .send({
        fullName: 'Padma Devi',
        mobile: '9876501234',
        addressLine1: '12-3B Road No 4',
        subscription: {
          productId: String(ids.milkProductId),
          quantityBase: 750,
          shift: DELIVERY_SHIFTS.BOTH,
          startDate: '2026-04-01',
        },
      });

    expect(res.status).toBe(201);
    expect(res.body.data.customer.preferredShift).toBe(DELIVERY_SHIFTS.BOTH);
    expect(res.body.data.summary.subscriptionsCreatedCount).toBe(2);
    expect(res.body.data.summary.shiftsCreated).toEqual([
      SUBSCRIPTION_DELIVERY_SHIFTS.MORNING,
      SUBSCRIPTION_DELIVERY_SHIFTS.EVENING,
    ]);
    expect(res.body.data.summary.totalDailyQuantityBase).toBe(1500);
    // 750 ml * 6000 / 1000 = 4500 paise per shift * 2 = 9000 paise
    expect(res.body.data.summary.estimatedDailyChargePaise).toBe(9000);
    expect(store.subscriptions).toHaveLength(2);
    expect(store.subscriptions.map((s) => s.deliveryShift)).toEqual([
      SUBSCRIPTION_DELIVERY_SHIFTS.MORNING,
      SUBSCRIPTION_DELIVERY_SHIFTS.EVENING,
    ]);
  });

  it('supports progressive disclosure options: custom weekdays, custom fixed rate, additional product, opening balance, and extra contact fields', async () => {
    const { app, store, ids } = setupOnboardingHarness();

    const res = await request(app)
      .post('/api/shop/customers/onboard')
      .send({
        fullName: 'Anil Kumar',
        mobile: '9988776655',
        alternateMobile: '9988776644',
        addressLine1: 'Flat 301, Royal Heights',
        flatNumber: '301',
        locality: 'Madhapur',
        deliverySequence: 4,
        openingBalanceType: 'DUE',
        openingBalancePaise: 45000,
        openingBalanceAsOfDate: '2026-04-01',
        openingBalanceNotes: 'March register',
        subscription: {
          productId: String(ids.milkProductId),
          quantityBase: 1000,
          shift: DELIVERY_SHIFTS.MORNING,
          frequency: SUBSCRIPTION_FREQUENCIES.SELECTED_WEEKDAYS,
          selectedWeekdays: ['MONDAY', 'WEDNESDAY', 'FRIDAY'],
          pricingMode: SUBSCRIPTION_PRICING_MODES.CUSTOMER_FIXED_RATE,
          fixedPricePaise: 5500,
          startDate: '2026-04-01',
        },
        additionalSubscriptions: [
          {
            productId: String(ids.buffaloProductId),
            quantityBase: 500,
            shift: DELIVERY_SHIFTS.EVENING,
            startDate: '2026-04-01',
          },
        ],
      });

    expect(res.status).toBe(201);
    expect(res.body.data.customer.preferredShift).toBe(DELIVERY_SHIFTS.BOTH);
    expect(res.body.data.customer.openingBalancePaise).toBe(45000);
    expect(res.body.data.customer.openingBalanceConsumed).toBe(false);
    expect(res.body.data.customer.locality).toBe('Madhapur');
    expect(res.body.data.summary.subscriptionsCreatedCount).toBe(2);
    // Morning 5500 + Evening (500/1000 * 8000 = 4000) = 9500 paise
    expect(res.body.data.summary.estimatedDailyChargePaise).toBe(9500);
    expect(store.openingBalanceHistories).toHaveLength(1);
    expect(store.revisions[0].selectedWeekdays).toEqual([
      'MONDAY',
      'WEDNESDAY',
      'FRIDAY',
    ]);
  });

  it('supports customer-only creation without subscription and preserves customer portal mobile identity without creating customer auth accounts', async () => {
    const { app, store } = setupOnboardingHarness({
      activeModules: [PLATFORM_MODULES.POS],
    });

    const res = await request(app)
      .post('/api/shop/customers/onboard')
      .send({
        fullName: 'Walkin Customer',
        mobile: '+91 98123 45678',
        addressLine1: 'Counter Buyer',
        subscription: null,
      });

    expect(res.status).toBe(201);
    expect(res.body.data.customer.mobile).toBe('9812345678');
    expect(res.body.data.customer.whatsappNumber).toBe('9812345678');
    expect(res.body.data.summary.subscriptionsCreatedCount).toBe(0);
    expect(res.body.data.summary.estimatedDailyChargePaise).toBe(0);
    expect(store.customers).toHaveLength(1);
    expect(store.subscriptions).toHaveLength(0);
    expect(store.users).toHaveLength(0);
  });

  it('rolls back customer, histories, audit logs, and plan capacity atomically when subscription creation fails mid-onboarding', async () => {
    const { app, store, ids } = setupOnboardingHarness();

    // Case A: Secondary line fails because product is POS-only
    const res = await request(app)
      .post('/api/shop/customers/onboard')
      .send({
        fullName: 'Atomic Fail User',
        mobile: '9871112233',
        addressLine1: 'Street 9',
        assignedEmployeeId: String(ids.employeeId),
        openingBalanceType: 'DUE',
        openingBalancePaise: 10000,
        subscription: {
          productId: String(ids.milkProductId),
          quantityBase: 500,
          shift: DELIVERY_SHIFTS.MORNING,
          startDate: '2026-04-01',
        },
        additionalSubscriptions: [
          {
            productId: String(ids.posOnlyProductId),
            quantityBase: 1,
            shift: DELIVERY_SHIFTS.EVENING,
            startDate: '2026-04-01',
          },
        ],
      });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('PRODUCT_NOT_SUBSCRIPTION_ELIGIBLE');
    expect(store.customers).toHaveLength(0);
    expect(store.subscriptions).toHaveLength(0);
    expect(store.revisions).toHaveLength(0);
    expect(store.customerStatusHistories).toHaveLength(0);
    expect(store.assignmentHistories).toHaveLength(0);
    expect(store.openingBalanceHistories).toHaveLength(0);
    expect(store.auditLogs).toHaveLength(0);
    expect(store.counters[0].countedCustomers).toBe(0);

    // Case B: Intra-batch overlapping shift for same product
    const overlapRes = await request(app)
      .post('/api/shop/customers/onboard')
      .send({
        fullName: 'Overlap User',
        mobile: '9871112233',
        addressLine1: 'Street 9',
        subscription: {
          productId: String(ids.milkProductId),
          quantityBase: 500,
          shift: DELIVERY_SHIFTS.BOTH,
          startDate: '2026-04-01',
        },
        additionalSubscriptions: [
          {
            productId: String(ids.milkProductId),
            quantityBase: 250,
            shift: DELIVERY_SHIFTS.MORNING,
            startDate: '2026-04-01',
          },
        ],
      });

    expect(overlapRes.status).toBe(409);
    expect(overlapRes.body.error.code).toBe('OVERLAPPING_CUSTOMER_SUBSCRIPTION');
    expect(store.customers).toHaveLength(0);
    expect(store.counters[0].countedCustomers).toBe(0);
  });

  it('rejects tampered client-submitted price/total fields via strict schema validation', async () => {
    const { app, ids } = setupOnboardingHarness();

    const res = await request(app)
      .post('/api/shop/customers/onboard')
      .send({
        fullName: 'Tamper Attempt',
        mobile: '9811122233',
        addressLine1: 'Road 1',
        estimatedDailyChargePaise: 100,
        subscription: {
          productId: String(ids.milkProductId),
          quantityBase: 1000,
          shift: DELIVERY_SHIFTS.MORNING,
          pricePaise: 1,
        },
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('enforces idempotency replays and rejects key reuse with modified payloads', async () => {
    const { app, store, ids } = setupOnboardingHarness();

    const payload = {
      idempotencyKey: 'idem-customer-onb-99',
      fullName: 'Idempotent Customer',
      mobile: '9844556677',
      addressLine1: 'Lane 7',
      subscription: {
        productId: String(ids.milkProductId),
        quantityBase: 500,
        shift: DELIVERY_SHIFTS.MORNING,
        startDate: '2026-04-01',
      },
    };

    const first = await request(app)
      .post('/api/shop/customers/onboard')
      .send(payload);
    expect(first.status).toBe(201);
    expect(first.body.data.idempotentReplay).toBe(false);

    const replay = await request(app)
      .post('/api/shop/customers/onboard')
      .send(payload);
    expect(replay.status).toBe(200);
    expect(replay.body.data.idempotentReplay).toBe(true);
    expect(replay.body.data.customer._id).toBe(first.body.data.customer._id);
    expect(store.customers).toHaveLength(1);
    expect(store.counters[0].countedCustomers).toBe(1);

    const conflict = await request(app)
      .post('/api/shop/customers/onboard')
      .send({
        ...payload,
        fullName: 'Different Name',
      });
    expect(conflict.status).toBe(409);
    expect(conflict.body.error.code).toBe('IDEMPOTENCY_KEY_CONFLICT');
  });

  it('enforces duplicate mobile checks (with allowSharedMobile override) and cross-tenant isolation', async () => {
    const { app, store, ids } = setupOnboardingHarness();

    const first = await request(app)
      .post('/api/shop/customers/onboard')
      .send({
        fullName: 'First Member',
        mobile: '9876511111',
        addressLine1: 'H.No 101',
      });
    expect(first.status).toBe(201);

    const dup = await request(app)
      .post('/api/shop/customers/onboard')
      .send({
        fullName: 'Second Member',
        mobile: '9876511111',
        addressLine1: 'H.No 101',
      });
    expect(dup.status).toBe(409);
    expect(dup.body.error.code).toBe('DUPLICATE_CUSTOMER_MOBILE');
    expect(store.customers).toHaveLength(1);

    const shared = await request(app)
      .post('/api/shop/customers/onboard')
      .send({
        fullName: 'Second Member',
        mobile: '9876511111',
        addressLine1: 'H.No 101',
        allowSharedMobile: true,
      });
    expect(shared.status).toBe(201);
    expect(store.customers).toHaveLength(2);

    // Cross-tenant foreign employee rejection
    const crossTenant = await request(app)
      .post('/api/shop/customers/onboard')
      .send({
        fullName: 'Foreign Assign',
        mobile: '9876522222',
        addressLine1: 'Road 2',
        assignedEmployeeId: String(ids.otherEmployeeId),
      });
    expect(crossTenant.status).toBe(400);
    expect(crossTenant.body.error.code).toBe('INVALID_EMPLOYEE_ASSIGNMENT');
    expect(store.customers).toHaveLength(2);
  });

  it('enforces plan customer capacity limit and expired subscription read-only protection', async () => {
    const fullHarness = setupOnboardingHarness({
      maxCustomers: 2,
      initialCountedCustomers: 2,
    });
    const capRes = await request(fullHarness.app)
      .post('/api/shop/customers/onboard')
      .send({
        fullName: 'Over Capacity',
        mobile: '9812312312',
        addressLine1: 'Street 1',
      });
    expect(capRes.status).toBe(403);
    expect(capRes.body.error.code).toBe('PLAN_CUSTOMER_LIMIT_REACHED');

    vi.restoreAllMocks();

    const expiredHarness = setupOnboardingHarness({
      canMutateBusinessData: false,
    });
    const expRes = await request(expiredHarness.app)
      .post('/api/shop/customers/onboard')
      .send({
        fullName: 'Readonly Blocked',
        mobile: '9812312313',
        addressLine1: 'Street 2',
      });
    expect(expRes.status).toBe(403);
    expect(expRes.body.error.code).toBe('SUBSCRIPTION_READ_ONLY');
  });

  it('enforces rollout flag & all 7 module combinations and keeps legacy endpoints working', async () => {
    const prevFlag = env.enableStorePickupSubscriptions;
    env.enableStorePickupSubscriptions = false;

    try {
      const combinations: PlatformModule[][] = [
        [PLATFORM_MODULES.DELIVERY],
        [PLATFORM_MODULES.PICKUP],
        [PLATFORM_MODULES.POS],
        [PLATFORM_MODULES.DELIVERY, PLATFORM_MODULES.PICKUP],
        [PLATFORM_MODULES.DELIVERY, PLATFORM_MODULES.POS],
        [PLATFORM_MODULES.PICKUP, PLATFORM_MODULES.POS],
        [
          PLATFORM_MODULES.DELIVERY,
          PLATFORM_MODULES.PICKUP,
          PLATFORM_MODULES.POS,
        ],
      ];

      for (const combo of combinations) {
        vi.restoreAllMocks();
        const { app, store, ids } = setupOnboardingHarness({
          activeModules: combo,
          shopPickupEnabled: true,
        });

        // Pickup subscription must stay gated while flag is false
        const pickupAttempt = await request(app)
          .post('/api/shop/customers/onboard')
          .send({
            fullName: 'Pickup Test',
            mobile: '9800011122',
            addressLine1: 'Colony 1',
            subscription: {
              productId: String(ids.milkProductId),
              quantityBase: 500,
              shift: DELIVERY_SHIFTS.MORNING,
              fulfilmentMode: SUBSCRIPTION_FULFILMENT_MODES.STORE_PICKUP,
            },
          });
        expect(pickupAttempt.status).toBe(
          combo.includes(PLATFORM_MODULES.PICKUP) ? 409 : 403
        );
        expect(store.customers).toHaveLength(0);

        // Customer-only succeeds across all 7 combinations; Home Delivery succeeds whenever DELIVERY is active
        const hasDelivery = combo.includes(PLATFORM_MODULES.DELIVERY);
        const res = await request(app)
          .post('/api/shop/customers/onboard')
          .send({
            fullName: 'Valid Combo User',
            mobile: '9800099988',
            addressLine1: 'Colony 2',
            ...(hasDelivery
              ? {
                  subscription: {
                    productId: String(ids.milkProductId),
                    quantityBase: 500,
                    shift: DELIVERY_SHIFTS.MORNING,
                    fulfilmentMode: SUBSCRIPTION_FULFILMENT_MODES.HOME_DELIVERY,
                    startDate: '2026-04-01',
                  },
                }
              : {}),
          });
        expect(res.status).toBe(201);
        expect(res.body.data.summary.subscriptionsCreatedCount).toBe(
          hasDelivery ? 1 : 0
        );
      }

      // Backward compatibility of legacy createCustomer + createSubscription endpoints
      vi.restoreAllMocks();
      const legacy = setupOnboardingHarness();
      const custRes = await request(legacy.app)
        .post('/api/shop/customers')
        .send({
          fullName: 'Legacy Path User',
          mobile: '9876540000',
          addressLine1: 'Old Colony',
        });
      expect(custRes.status).toBe(201);
      const subRes = await request(legacy.app)
        .post(`/api/shop/customers/${custRes.body.data.customer._id}/subscriptions`)
        .send({
          productId: String(legacy.ids.milkProductId),
          quantityBase: 500,
          frequency: SUBSCRIPTION_FREQUENCIES.DAILY,
          deliveryShift: SUBSCRIPTION_DELIVERY_SHIFTS.MORNING,
          pricingMode: SUBSCRIPTION_PRICING_MODES.STANDARD_RATE,
          startDate: '2026-04-01',
        });
      expect(subRes.status).toBe(201);
    } finally {
      env.enableStorePickupSubscriptions = prevFlag;
    }
  });
});
