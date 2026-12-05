import zlib from 'node:zlib';
import mongoose from 'mongoose';
import request from 'supertest';
import sharp from 'sharp';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

interface AnyDoc extends Record<string, unknown> {
  _id: mongoose.Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
}

const stores = {
  users: [] as AnyDoc[],
  shops: [] as AnyDoc[],
  shopLogoAssets: [] as AnyDoc[],
  plans: [] as AnyDoc[],
  subscriptions: [] as AnyDoc[],
  settings: [] as AnyDoc[],
  auditLogs: [] as AnyDoc[],
  employees: [] as AnyDoc[],
  routes: [] as AnyDoc[],
  customers: [] as AnyDoc[],
  customerStatusHistory: [] as AnyDoc[],
  customerAssignmentHistory: [] as AnyDoc[],
  openingBalanceHistory: [] as AnyDoc[],
  shopCounters: [] as AnyDoc[],
  importBatches: [] as AnyDoc[],
  products: [] as AnyDoc[],
  productPrices: [] as AnyDoc[],
  customerSubscriptions: [] as AnyDoc[],
  customerSubscriptionRevisions: [] as AnyDoc[],
  deliveryStops: [] as AnyDoc[],
  deliveryItems: [] as AnyDoc[],
  deliveryEvents: [] as AnyDoc[],
  deliveryOperationRequests: [] as AnyDoc[],
  customerDeliveryExceptions: [] as AnyDoc[],
  employeeLeaves: [] as AnyDoc[],
  temporaryDeliveryAssignments: [] as AnyDoc[],
  shopHolidays: [] as AnyDoc[],
  operationalExceptionEvents: [] as AnyDoc[],
  billingPeriods: [] as AnyDoc[],
  bulkBillingJobs: [] as AnyDoc[],
  customerAccountBalances: [] as AnyDoc[],
  customerLedgerEntries: [] as AnyDoc[],
  customerPayments: [] as AnyDoc[],
  customerRefunds: [] as AnyDoc[],
  expenses: [] as AnyDoc[],
  expenseCategories: [] as AnyDoc[],
  financialAdjustments: [] as AnyDoc[],
  financialAuditEvents: [] as AnyDoc[],
  financialOperationRequests: [] as AnyDoc[],
  invoices: [] as AnyDoc[],
  invoiceDeliverySources: [] as AnyDoc[],
  invoiceLines: [] as AnyDoc[],
  paymentAllocations: [] as AnyDoc[],
};

const mockRuntime = {
  dbConnected: true,
  pingOk: true,
  txSupported: false,
  dbName: 'dailydoodh_test_mock',
};

function getPathValue(doc: Record<string, unknown>, path: string): unknown {
  if (!path.includes('.')) return doc[path];
  const parts = path.split('.');
  let cur: unknown = doc;
  for (const part of parts) {
    if (cur === null || cur === undefined || typeof cur !== 'object') {
      return undefined;
    }
    cur = (cur as Record<string, unknown>)[part];
  }
  return cur;
}

function compareScalar(a: unknown, b: unknown): number {
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  const sa = String(a);
  const sb = String(b);
  return sa < sb ? -1 : sa > sb ? 1 : 0;
}

function matchesCondition(val: unknown, cond: unknown): boolean {
  if (cond instanceof RegExp) {
    return typeof val === 'string' && cond.test(val);
  }
  if (cond === null) {
    return val === null || val === undefined;
  }
  if (
    typeof cond === 'object' &&
    cond !== null &&
    !(cond instanceof mongoose.Types.ObjectId) &&
    !(cond instanceof Date)
  ) {
    const obj = cond as Record<string, unknown>;
    if ('$regex' in obj) {
      const rx = new RegExp(
        String(obj.$regex),
        typeof obj.$options === 'string' ? obj.$options : ''
      );
      if (typeof val !== 'string' || !rx.test(val)) return false;
    }
    if ('$in' in obj && Array.isArray(obj.$in)) {
      if (!obj.$in.map(String).includes(String(val))) return false;
    }
    if ('$nin' in obj && Array.isArray(obj.$nin)) {
      if (obj.$nin.map(String).includes(String(val))) return false;
    }
    if ('$ne' in obj) {
      if (obj.$ne === null) {
        if (val === null || val === undefined) return false;
      } else if (String(val) === String(obj.$ne)) {
        return false;
      }
    }
    if ('$exists' in obj) {
      const exists = val !== undefined;
      if (Boolean(obj.$exists) !== exists) return false;
    }
    if ('$lte' in obj) {
      if (val === null || val === undefined || compareScalar(val, obj.$lte) > 0) {
        return false;
      }
    }
    if ('$lt' in obj) {
      if (val === null || val === undefined || compareScalar(val, obj.$lt) >= 0) {
        return false;
      }
    }
    if ('$gte' in obj) {
      if (val === null || val === undefined || compareScalar(val, obj.$gte) < 0) {
        return false;
      }
    }
    if ('$gt' in obj) {
      if (val === null || val === undefined || compareScalar(val, obj.$gt) <= 0) {
        return false;
      }
    }
    if (
      '$regex' in obj ||
      '$in' in obj ||
      '$nin' in obj ||
      '$ne' in obj ||
      '$exists' in obj ||
      '$lte' in obj ||
      '$lt' in obj ||
      '$gte' in obj ||
      '$gt' in obj
    ) {
      return true;
    }
  }
  return String(val) === String(cond);
}

function matchesFilter(doc: AnyDoc, filter: Record<string, unknown>): boolean {
  for (const [key, cond] of Object.entries(filter)) {
    if (key === '$or' && Array.isArray(cond)) {
      if (!cond.some((sub) => matchesFilter(doc, sub as Record<string, unknown>))) {
        return false;
      }
      continue;
    }
    if (key === '$and' && Array.isArray(cond)) {
      if (!cond.every((sub) => matchesFilter(doc, sub as Record<string, unknown>))) {
        return false;
      }
      continue;
    }
    const val = getPathValue(doc, key);
    if (
      Array.isArray(val) &&
      !(
        typeof cond === 'object' &&
        cond !== null &&
        ('$in' in cond || '$nin' in cond)
      )
    ) {
      if (!val.some((elem) => matchesCondition(elem, cond))) {
        return false;
      }
      continue;
    }
    if (!matchesCondition(val, cond)) {
      return false;
    }
  }
  return true;
}

function applySelect(doc: AnyDoc, selectSpec?: string): AnyDoc {
  const copy: AnyDoc = { ...doc };
  if (!selectSpec) return copy;
  const tokens = selectSpec.trim().split(/\s+/).filter(Boolean);
  const inclusions = tokens.filter((t) => !t.startsWith('-') && !t.startsWith('+'));
  const exclusions = tokens.filter((t) => t.startsWith('-')).map((t) => t.slice(1));

  if (inclusions.length > 0) {
    const out: AnyDoc = { _id: copy._id };
    for (const field of inclusions) {
      if (field in copy) out[field] = copy[field];
    }
    return out;
  }
  for (const field of exclusions) {
    delete copy[field];
  }
  return copy;
}

function setPathValue(doc: Record<string, unknown>, path: string, value: unknown) {
  if (!path.includes('.')) {
    doc[path] = value;
    return;
  }
  const parts = path.split('.');
  let cur: Record<string, unknown> = doc;
  for (let i = 0; i < parts.length - 1; i += 1) {
    const key = parts[i];
    if (typeof cur[key] !== 'object' || cur[key] === null) {
      cur[key] = {};
    }
    cur = cur[key] as Record<string, unknown>;
  }
  cur[parts[parts.length - 1]] = value;
}

function applyUpdate(doc: AnyDoc, update: Record<string, unknown>) {
  if (update.$set && typeof update.$set === 'object') {
    for (const [k, v] of Object.entries(update.$set as Record<string, unknown>)) {
      setPathValue(doc, k, v);
    }
  }
  if (update.$inc && typeof update.$inc === 'object') {
    for (const [k, v] of Object.entries(update.$inc as Record<string, unknown>)) {
      const prev = Number(getPathValue(doc, k) ?? 0);
      setPathValue(doc, k, prev + Number(v));
    }
  }
  if (update.$setOnInsert && typeof update.$setOnInsert === 'object') {
    // No-op on update of existing doc
  }
  if (update.$unset && typeof update.$unset === 'object') {
    for (const k of Object.keys(update.$unset as Record<string, unknown>)) {
      delete doc[k];
    }
  }
  for (const [k, v] of Object.entries(update)) {
    if (!k.startsWith('$')) {
      setPathValue(doc, k, v);
    }
  }
  doc.updatedAt = new Date();
}

function stripMethods<T extends Record<string, unknown>>(obj: T): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (typeof v !== 'function') out[k] = v;
  }
  return out as T;
}

function wrapDoc(col: AnyDoc[], doc: AnyDoc, omitFields: string[]) {
  const wrapper: AnyDoc & {
    toJSON: () => AnyDoc;
    save: () => Promise<AnyDoc>;
  } = {
    ...stripMethods(doc),
    toJSON() {
      const copy = stripMethods(this);
      for (const f of omitFields) delete copy[f];
      return copy;
    },
    async save() {
      const updated = stripMethods(this);
      updated.updatedAt = new Date();
      Object.assign(doc, updated);
      const idx = col.findIndex((d) => String(d._id) === String(doc._id));
      if (idx >= 0) col[idx] = doc;
      else col.push(doc);
      return wrapper;
    },
  };
  return wrapper;
}

function makeQuery(
  col: AnyDoc[],
  docs: AnyDoc[],
  omitFields: string[],
  single: boolean
) {
  let result = [...docs];
  let isLean = false;
  let includeHidden = false;
  let selectFields: string[] | null = null;
  let limitVal: number | null = null;
  let skipVal = 0;
  const populateFields: string[] = [];

  const q = {
    select(sel: string | Record<string, 1 | 0>) {
      if (typeof sel === 'string') {
        if (sel.includes('+passwordHash')) includeHidden = true;
        if (!sel.startsWith('+') && !sel.startsWith('-')) {
          selectFields = sel.split(/\s+/).filter(Boolean);
        }
      }
      return q;
    },
    sort(spec: Record<string, 1 | -1>) {
      const entries = Object.entries(spec);
      result.sort((a, b) => {
        for (const [k, dir] of entries) {
          const av = getPathValue(a, k);
          const bv = getPathValue(b, k);
          if (av === bv) continue;
          if (av === undefined || av === null) return 1;
          if (bv === undefined || bv === null) return -1;
          const cmp = compareScalar(av, bv);
          if (cmp !== 0) return cmp * dir;
        }
        return 0;
      });
      return q;
    },
    skip(n: number) {
      skipVal = n;
      return q;
    },
    limit(n: number) {
      limitVal = n;
      return q;
    },
    populate(field: string) {
      populateFields.push(field);
      return q;
    },
    session() {
      return q;
    },
    lean() {
      isLean = true;
      return q;
    },
    then<TResult1 = unknown, TResult2 = never>(
      resolve?: ((val: unknown) => TResult1 | PromiseLike<TResult1>) | null,
      reject?: ((err: unknown) => TResult2 | PromiseLike<TResult2>) | null
    ) {
      try {
        let sliced = result.slice(skipVal);
        if (limitVal !== null) sliced = sliced.slice(0, limitVal);
        const mapped = sliced.map((d) => {
          const copy: AnyDoc = stripMethods(d);
          if (!includeHidden) {
            for (const f of omitFields) delete copy[f];
          }
          for (const pf of populateFields) {
            if (pf === 'planId') {
              copy.planId =
                stores.plans.find((p) => String(p._id) === String(copy.planId)) ??
                copy.planId;
            }
            if (pf === 'shopId') {
              copy.shopId =
                stores.shops.find((s) => String(s._id) === String(copy.shopId)) ??
                copy.shopId;
            }
          }
          if (selectFields) {
            const picked: AnyDoc = { _id: copy._id };
            for (const f of selectFields) {
              if (f in copy) picked[f] = copy[f];
            }
            return picked;
          }
          return isLean ? copy : wrapDoc(col, d, omitFields);
        });
        return Promise.resolve(single ? (mapped[0] ?? null) : mapped).then(resolve, reject);
      } catch (err) {
        return Promise.reject(err).then(resolve, reject);
      }
    },
  };
  return q;
}

interface UniqueSpec {
  fields: string[];
  partialFilter?: (doc: AnyDoc) => boolean;
}

function buildModelMock(
  getCollection: () => AnyDoc[],
  defaults: Record<string, unknown> = {},
  omitFields: string[] = [],
  compositeUniqueKeys: UniqueSpec[] = []
) {
  function insertItem(col: AnyDoc[], item: Record<string, unknown>) {
    const now = new Date();
    const doc: AnyDoc = {
      _id: (item._id as mongoose.Types.ObjectId) ?? new mongoose.Types.ObjectId(),
      createdAt: now,
      updatedAt: now,
      ...structuredClone(defaults),
      ...item,
    };
    for (const spec of compositeUniqueKeys) {
      if (spec.partialFilter && !spec.partialFilter(doc)) continue;
      const allPresent = spec.fields.every(
        (k) => doc[k] !== undefined && doc[k] !== null
      );
      if (allPresent) {
        const exists = col.some(
          (existing) =>
            (!spec.partialFilter || spec.partialFilter(existing)) &&
            spec.fields.every(
              (k) => String(getPathValue(existing, k)) === String(getPathValue(doc, k))
            )
        );
        if (exists) {
          const dupErr = new Error('E11000 duplicate key') as Error & {
            code: number;
          };
          dupErr.code = 11000;
          throw dupErr;
        }
      }
    }
    col.push(doc);
    return wrapDoc(col, doc, omitFields);
  }

  return {
    findOne(filter: Record<string, unknown> = {}) {
      const col = getCollection();
      const matched = col.filter((d) => matchesFilter(d, filter));
      return makeQuery(col, matched.slice(0, 1), omitFields, true);
    },
    findById(id: unknown) {
      const col = getCollection();
      const matched = col.filter((d) => String(d._id) === String(id));
      return makeQuery(col, matched.slice(0, 1), omitFields, true);
    },
    find(filter: Record<string, unknown> = {}) {
      const col = getCollection();
      const matched = col.filter((d) => matchesFilter(d, filter));
      return makeQuery(col, matched, omitFields, false);
    },
    countDocuments(filter: Record<string, unknown> = {}) {
      const count = getCollection().filter((d) => matchesFilter(d, filter)).length;
      const promise = Promise.resolve(count) as Promise<number> & {
        session: () => Promise<number>;
      };
      promise.session = () => promise;
      return promise;
    },
    async create(input: Record<string, unknown> | Record<string, unknown>[]) {
      const col = getCollection();
      const items = Array.isArray(input) ? input : [input];
      const created = items.map((item) => insertItem(col, item));
      return Array.isArray(input) ? created : created[0];
    },
    async insertMany(items: Record<string, unknown>[]) {
      const col = getCollection();
      return items.map((item) => insertItem(col, item));
    },
    updateOne(
      filter: Record<string, unknown>,
      update: Record<string, unknown>,
      options: { upsert?: boolean } = {}
    ) {
      const col = getCollection();
      let target = col.find((d) => matchesFilter(d, filter));
      let upserted = false;
      if (!target && options.upsert) {
        const now = new Date();
        target = {
          _id: new mongoose.Types.ObjectId(),
          createdAt: now,
          updatedAt: now,
          ...structuredClone(defaults),
          ...Object.fromEntries(
            Object.entries(filter).filter(
              ([k, v]) => !k.startsWith('$') && (typeof v !== 'object' || v instanceof mongoose.Types.ObjectId)
            )
          ),
          ...(update.$setOnInsert && typeof update.$setOnInsert === 'object'
            ? (update.$setOnInsert as Record<string, unknown>)
            : {}),
        };
        col.push(target);
        upserted = true;
      }
      if (target) applyUpdate(target, update);
      const res = {
        matchedCount: target && !upserted ? 1 : 0,
        modifiedCount: target && !upserted ? 1 : 0,
        upsertedCount: upserted ? 1 : 0,
      };
      const promise = Promise.resolve(res) as Promise<typeof res> & {
        session: () => Promise<typeof res>;
      };
      promise.session = () => promise;
      return promise;
    },
    updateMany(filter: Record<string, unknown>, update: Record<string, unknown>) {
      const col = getCollection();
      let modifiedCount = 0;
      for (const doc of col) {
        if (matchesFilter(doc, filter)) {
          applyUpdate(doc, update);
          modifiedCount += 1;
        }
      }
      const res = { matchedCount: modifiedCount, modifiedCount };
      const promise = Promise.resolve(res) as Promise<typeof res> & {
        session: () => Promise<typeof res>;
      };
      promise.session = () => promise;
      return promise;
    },
    findOneAndUpdate(
      filter: Record<string, unknown>,
      update: Record<string, unknown>,
      options: { upsert?: boolean; new?: boolean } = {}
    ) {
      const col = getCollection();
      let target = col.find((d) => matchesFilter(d, filter));
      if (!target && options.upsert) {
        const now = new Date();
        target = {
          _id: new mongoose.Types.ObjectId(),
          createdAt: now,
          updatedAt: now,
          ...structuredClone(defaults),
          ...Object.fromEntries(
            Object.entries(filter).filter(
              ([k, v]) => !k.startsWith('$') && (typeof v !== 'object' || v instanceof mongoose.Types.ObjectId)
            )
          ),
          ...(update.$setOnInsert && typeof update.$setOnInsert === 'object'
            ? (update.$setOnInsert as Record<string, unknown>)
            : {}),
        };
        col.push(target);
      }
      if (target) applyUpdate(target, update);
      return makeQuery(col, target ? [target] : [], omitFields, true);
    },
    deleteOne(filter: Record<string, unknown>) {
      const col = getCollection();
      const idx = col.findIndex((d) => matchesFilter(d, filter));
      const deletedCount = idx >= 0 ? 1 : 0;
      if (idx >= 0) col.splice(idx, 1);
      const res = { deletedCount };
      const promise = Promise.resolve(res) as Promise<typeof res> & {
        session: () => Promise<typeof res>;
      };
      promise.session = () => promise;
      return promise;
    },
    async exists(filter: Record<string, unknown>) {
      const found = getCollection().find((d) => matchesFilter(d, filter));
      return found ? { _id: found._id } : null;
    },
    async aggregate(pipeline: Array<Record<string, unknown>>) {
      let rows = [...getCollection()];
      for (const stage of pipeline) {
        if (stage.$match) {
          rows = rows.filter((d) => matchesFilter(d, stage.$match as Record<string, unknown>));
        }
        if (stage.$group) {
          const groupSpec = stage.$group as Record<string, unknown>;
          const idKey = groupSpec._id;
          const groups = new Map<string, Record<string, unknown>>();
          for (const row of rows) {
            const keyVal =
              typeof idKey === 'string' && idKey.startsWith('$')
                ? getPathValue(row, idKey.slice(1))
                : idKey;
            const mapKey = String(keyVal ?? '__null__');
            if (!groups.has(mapKey)) {
              const init: Record<string, unknown> = { _id: keyVal };
              for (const field of Object.keys(groupSpec)) {
                if (field !== '_id') init[field] = 0;
              }
              groups.set(mapKey, init);
            }
            const acc = groups.get(mapKey)!;
            for (const [field, expr] of Object.entries(groupSpec)) {
              if (field === '_id') continue;
              const opObj = expr as Record<string, unknown>;
              if ('$sum' in opObj) {
                const sumVal = opObj.$sum;
                if (sumVal === 1) {
                  acc[field] = Number(acc[field]) + 1;
                } else if (typeof sumVal === 'string' && sumVal.startsWith('$')) {
                  acc[field] = Number(acc[field]) + Number(getPathValue(row, sumVal.slice(1)) ?? 0);
                }
              }
            }
          }
          rows = Array.from(groups.values()) as AnyDoc[];
        }
      }
      return rows;
    },
    distinct(field: string, filter: Record<string, unknown> = {}) {
      const col = getCollection();
      const matched = col.filter((d) => matchesFilter(d, filter));
      const seen = new Set<string>();
      const out: unknown[] = [];
      for (const doc of matched) {
        const val = getPathValue(doc, field);
        if (val === undefined || val === null) continue;
        const key = String(val);
        if (!seen.has(key)) {
          seen.add(key);
          out.push(val);
        }
      }
      const promise = Promise.resolve(out) as Promise<unknown[]> & {
        session: () => Promise<unknown[]>;
      };
      promise.session = () => promise;
      return promise;
    },
  };
}

vi.mock('../src/config/database.ts', () => ({
  isDatabaseConnected: () => mockRuntime.dbConnected,
  pingDatabase: async () => mockRuntime.pingOk,
  supportsMongoTransactions: async () => mockRuntime.txSupported,
  getConnectedDatabaseName: () => mockRuntime.dbName,
  getDatabaseStatus: () => ({
    state: mockRuntime.dbConnected ? 'connected' : 'disconnected',
    configured: true,
    dbName: mockRuntime.dbName,
    lastError: null,
  }),
  connectDatabase: async () => mockRuntime.dbConnected,
  disconnectDatabase: async () => {},
}));

vi.mock('../src/models/User.ts', () => ({
  UserModel: buildModelMock(
    () => stores.users,
    { status: 'ACTIVE', mustChangePassword: false, tokenVersion: 0, lastLoginAt: null },
    ['passwordHash']
  ),
}));
vi.mock('../src/models/Shop.ts', () => ({
  ShopModel: buildModelMock(() => stores.shops, {
    currency: 'INR',
    timezone: 'Asia/Kolkata',
    billingCycle: 'CALENDAR_MONTH',
    status: 'ACTIVE',
    morningDeliveryEnabled: true,
    eveningDeliveryEnabled: true,
    invoicePrefix: 'INV',
    paymentReceiptPrefix: 'RCPT',
    expensePrefix: 'EXP',
    defaultInvoiceDueDays: 7,
    defaultPaymentAllocationStrategy: 'OLDEST_DUE_FIRST',
    allowEmployeePaymentCollection: false,
    showPreviousBalanceOnInvoice: true,
    showPaymentInstructionsOnInvoice: true,
  }),
}));
vi.mock('../src/models/ShopLogoAsset.ts', () => ({
  SHOP_LOGO_ASSET_STATUS: { ACTIVE: 'ACTIVE', ARCHIVED: 'ARCHIVED' },
  ShopLogoAssetModel: buildModelMock(() => stores.shopLogoAssets, {
    status: 'ACTIVE',
  }),
}));
vi.mock('../src/models/Plan.ts', () => ({
  PlanModel: buildModelMock(() => stores.plans, { isActive: true, features: [] }),
}));
vi.mock('../src/models/ShopSubscription.ts', () => ({
  ShopSubscriptionModel: buildModelMock(() => stores.subscriptions, { status: 'TRIAL' }),
}));
vi.mock('../src/models/PlatformSettings.ts', () => ({
  PlatformSettingsModel: buildModelMock(() => stores.settings, {
    singletonKey: 'GLOBAL',
    applicationName: 'DailyDoodh',
    trialDurationMonths: 2,
    gracePeriodDays: 7,
    defaultCurrency: 'INR',
    defaultTimezone: 'Asia/Kolkata',
    maintenanceMode: false,
  }),
}));
vi.mock('../src/models/AuditLog.ts', () => ({
  AuditLogModel: buildModelMock(() => stores.auditLogs, { safeMetadata: {} }),
}));
vi.mock('../src/models/EmployeeProfile.ts', () => ({
  EmployeeProfileModel: buildModelMock(() => stores.employees, {
    status: 'ACTIVE',
    assignedRouteIds: [],
    leaveLockVersion: 0,
    permissions: {
      canViewAssignedCustomers: true,
      canMarkDelivery: true,
      canUpdateDeliveredQuantity: false,
      canRecordCustomerCancellation: false,
      canCollectPayment: false,
      canViewAssignedCustomerBalance: false,
      canAddExtraDeliveryItems: false,
      canUndoOwnDelivery: false,
      canBulkMarkDelivery: false,
    },
  }),
}));
vi.mock('../src/models/DeliveryRoute.ts', () => ({
  DeliveryRouteModel: buildModelMock(() => stores.routes, { status: 'ACTIVE' }),
}));
vi.mock('../src/models/Customer.ts', () => ({
  CustomerModel: buildModelMock(() => stores.customers, {
    status: 'ACTIVE',
    preferredShift: 'MORNING',
    openingBalancePaise: 0,
    openingBalanceType: 'NONE',
    openingBalanceConsumed: false,
    openingBalanceAsOfDate: null,
    subscriptionVersion: 0,
    exceptionLockVersion: 0,
  }),
}));
vi.mock('../src/models/CustomerStatusHistory.ts', () => ({
  CustomerStatusHistoryModel: buildModelMock(() => stores.customerStatusHistory, {
    safeMetadata: {},
  }),
}));
vi.mock('../src/models/CustomerAssignmentHistory.ts', () => ({
  CustomerAssignmentHistoryModel: buildModelMock(() => stores.customerAssignmentHistory),
}));
vi.mock('../src/models/OpeningBalanceHistory.ts', () => ({
  OpeningBalanceHistoryModel: buildModelMock(() => stores.openingBalanceHistory),
}));
vi.mock('../src/models/ShopCounter.ts', () => ({
  ShopCounterModel: buildModelMock(() => stores.shopCounters, {
    countedCustomers: 0,
    activeEmployees: 0,
    customerSeq: 0,
    employeeSeq: 0,
    routeSeq: 0,
    productSeq: 0,
    subscriptionSeq: 0,
    holidayLockVersion: 0,
    leaveLockVersion: 0,
    invoiceSeq: 0,
    paymentSeq: 0,
    refundSeq: 0,
    adjustmentSeq: 0,
    expenseSeq: 0,
    expenseCategorySeq: 0,
    ledgerEntrySeq: 0,
    bulkBillingJobSeq: 0,
  }),
}));
vi.mock('../src/models/CustomerImportBatch.ts', () => ({
  CustomerImportBatchModel: buildModelMock(() => stores.importBatches),
}));
vi.mock('../src/models/Product.ts', () => ({
  ProductModel: buildModelMock(() => stores.products, {
    status: 'ACTIVE',
    version: 1,
    pricingQuantityBase: 1000,
  }),
}));
vi.mock('../src/models/ProductPrice.ts', () => ({
  ProductPriceModel: buildModelMock(() => stores.productPrices, {
    status: 'ACTIVE',
    pricingQuantityBase: 1000,
  }),
}));
vi.mock('../src/models/CustomerSubscription.ts', () => ({
  CustomerSubscriptionModel: buildModelMock(() => stores.customerSubscriptions, {
    status: 'ACTIVE',
    version: 1,
  }),
}));
vi.mock('../src/models/CustomerSubscriptionRevision.ts', () => ({
  CustomerSubscriptionRevisionModel: buildModelMock(
    () => stores.customerSubscriptionRevisions,
    {
      lifecycleStatus: 'ACTIVE',
      selectedWeekdays: [],
      pricingMode: 'STANDARD_RATE',
    }
  ),
}));
vi.mock('../src/models/DeliveryStop.ts', () => ({
  DeliveryStopModel: buildModelMock(
    () => stores.deliveryStops,
    { status: 'PENDING', version: 1, deliverySequence: null },
    [],
    [{ fields: ['shopId', 'customerId', 'deliveryDate', 'deliveryShift'] }]
  ),
}));
vi.mock('../src/models/DeliveryItem.ts', () => ({
  DeliveryItemModel: buildModelMock(
    () => stores.deliveryItems,
    {
      status: 'PENDING',
      deliveredQuantityBase: 0,
      actualAmountPaise: 0,
      version: 1,
      billingLockStatus: 'UNLOCKED',
      lockedInvoiceId: null,
      lockedAt: null,
      lockedBy: null,
    },
    [],
    [{ fields: ['shopId', 'occurrenceKey'] }]
  ),
}));
vi.mock('../src/models/DeliveryEvent.ts', () => ({
  DeliveryEventModel: buildModelMock(() => stores.deliveryEvents, {}),
}));
vi.mock('../src/models/DeliveryOperationRequest.ts', () => ({
  DeliveryOperationRequestModel: buildModelMock(() => stores.deliveryOperationRequests, {
    status: 'COMPLETED',
    responseStatusCode: 200,
  }),
}));
vi.mock('../src/models/CustomerDeliveryException.ts', () => ({
  CustomerDeliveryExceptionModel: buildModelMock(
    () => stores.customerDeliveryExceptions,
    { status: 'SCHEDULED', version: 1, selectedWeekdays: [] }
  ),
}));
vi.mock('../src/models/EmployeeLeave.ts', () => ({
  EmployeeLeaveModel: buildModelMock(() => stores.employeeLeaves, {
    status: 'SCHEDULED',
    version: 1,
  }),
}));
vi.mock('../src/models/TemporaryDeliveryAssignment.ts', () => ({
  TemporaryDeliveryAssignmentModel: buildModelMock(
    () => stores.temporaryDeliveryAssignments,
    { status: 'ACTIVE', version: 1 }
  ),
}));
vi.mock('../src/models/ShopHoliday.ts', () => ({
  ShopHolidayModel: buildModelMock(() => stores.shopHolidays, {
    status: 'SCHEDULED',
    version: 1,
  }),
}));
vi.mock('../src/models/OperationalExceptionEvent.ts', () => ({
  OperationalExceptionEventModel: buildModelMock(() => stores.operationalExceptionEvents, {}),
}));
vi.mock('../src/models/BillingPeriod.ts', () => ({
  BillingPeriodModel: buildModelMock(
    () => stores.billingPeriods,
    {
      status: 'OPEN',
      version: 1,
      lockVersion: 1,
      totalGeneratedInvoices: 0,
      totalPostedInvoices: 0,
    },
    [],
    [{ fields: ['shopId', 'billingMonth'] }]
  ),
}));
vi.mock('../src/models/BulkBillingJob.ts', () => ({
  BulkBillingJobModel: buildModelMock(() => stores.bulkBillingJobs, {
    status: 'PENDING',
    items: [],
  }),
}));
vi.mock('../src/models/CustomerAccountBalance.ts', () => ({
  CustomerAccountBalanceModel: buildModelMock(
    () => stores.customerAccountBalances,
    { financeLockVersion: 1, netBalancePaise: 0 },
    [],
    [{ fields: ['shopId', 'customerId'] }]
  ),
}));
vi.mock('../src/models/CustomerLedgerEntry.ts', () => ({
  CustomerLedgerEntryModel: buildModelMock(() => stores.customerLedgerEntries, {}),
}));
vi.mock('../src/models/CustomerPayment.ts', () => ({
  CustomerPaymentModel: buildModelMock(
    () => stores.customerPayments,
    { paymentStatus: 'POSTED', version: 1, currency: 'INR' },
    [],
    [{ fields: ['shopId', 'paymentNumber'] }]
  ),
}));
vi.mock('../src/models/CustomerRefund.ts', () => ({
  CustomerRefundModel: buildModelMock(() => stores.customerRefunds, {
    refundStatus: 'POSTED',
    currency: 'INR',
  }),
}));
vi.mock('../src/models/Expense.ts', () => ({
  ExpenseModel: buildModelMock(() => stores.expenses, {
    expenseStatus: 'POSTED',
    paymentStatus: 'PAID',
    version: 1,
    currency: 'INR',
  }),
}));
vi.mock('../src/models/ExpenseCategory.ts', () => ({
  ExpenseCategoryModel: buildModelMock(() => stores.expenseCategories, {
    status: 'ACTIVE',
    isDefault: false,
  }),
}));
vi.mock('../src/models/FinancialAdjustment.ts', () => ({
  FinancialAdjustmentModel: buildModelMock(() => stores.financialAdjustments, {
    status: 'POSTED',
    version: 1,
    currency: 'INR',
    isRefundableCredit: false,
  }),
}));
vi.mock('../src/models/FinancialAuditEvent.ts', () => ({
  FinancialAuditEventModel: buildModelMock(() => stores.financialAuditEvents, {}),
}));
vi.mock('../src/models/FinancialOperationRequest.ts', () => ({
  FinancialOperationRequestModel: buildModelMock(
    () => stores.financialOperationRequests,
    { status: 'COMPLETED', responseStatusCode: 200 },
    [],
    [{ fields: ['shopId', 'actorUserId', 'operationType', 'idempotencyKey'] }]
  ),
}));
vi.mock('../src/models/Invoice.ts', () => ({
  InvoiceModel: buildModelMock(
    () => stores.invoices,
    {
      invoiceStatus: 'POSTED',
      invoiceType: 'REGULAR_MONTHLY',
      additionalChargePaise: 0,
      discountPaise: 0,
      advanceAppliedPaiseAtIssue: 0,
      version: 1,
      currency: 'INR',
    },
    [],
    [
      {
        fields: ['shopId', 'customerId', 'billingMonth'],
        partialFilter: (d) =>
          d.invoiceType === 'REGULAR_MONTHLY' && d.invoiceStatus === 'POSTED',
      },
    ]
  ),
}));
vi.mock('../src/models/InvoiceDeliverySource.ts', () => ({
  InvoiceDeliverySourceModel: buildModelMock(
    () => stores.invoiceDeliverySources,
    { sourceStatus: 'ACTIVE' },
    [],
    [
      {
        fields: ['shopId', 'deliveryItemId'],
        partialFilter: (d) => d.sourceStatus === 'ACTIVE',
      },
    ]
  ),
}));
vi.mock('../src/models/InvoiceLine.ts', () => ({
  InvoiceLineModel: buildModelMock(() => stores.invoiceLines, {}),
}));
vi.mock('../src/models/PaymentAllocation.ts', () => ({
  PaymentAllocationModel: buildModelMock(() => stores.paymentAllocations, {
    allocationStatus: 'ACTIVE',
  }),
}));

import { createApiApp } from '../src/app.ts';
import {
  resetManagedBootstrapStatusForTesting,
  setRuntimeStartupPhase,
} from '../src/services/bootstrapService.ts';
import { computeAuthoritativeCustomerAccount } from '../src/services/customerAccountService.ts';
import { runFinancialReconciliationReport } from '../src/services/financialReconciliationService.ts';
import { ensureDefaultPlansAndSettings } from '../src/services/initService.ts';
import {
  generatePaymentReceiptPdfBuffer,
  generateRefundReceiptPdfBuffer,
} from '../src/services/receiptPdfService.ts';
import { getIstBusinessDateString } from '../src/utils/dateTime.ts';
import { hashPassword } from '../src/utils/password.ts';
import {
  formatPaiseInWordsIndian,
  formatPaymentMethodPdfLabel,
  maskTransactionReference,
  sanitizePdfFilename,
} from '../src/utils/pdfShared.ts';

const app = createApiApp();
const originalFetch = globalThis.fetch;

function binaryParser(
  res: request.Response,
  callback: (err: Error | null, data: Buffer) => void
) {
  const chunks: Buffer[] = [];
  res.on('data', (chunk: Buffer) => chunks.push(chunk));
  res.on('end', () => callback(null, Buffer.concat(chunks)));
  res.on('error', (err) => callback(err, Buffer.alloc(0)));
}

/**
 * Parse PDF objects, build a per-font-object ToUnicode CMap table, and decode
 * all page content streams using the active font (/F1, /F2, ... Tf) so that
 * NotoSans-Regular & NotoSans-Bold glyphs decode accurately without collisions.
 */
function parseToUnicodeCmap(cmapText: string): Map<string, string> {
  const map = new Map<string, string>();
  const hexToString = (uniHexRaw: string): string => {
    const uniHex = uniHexRaw.replace(/\s+/g, '');
    const codeUnits: number[] = [];
    for (let i = 0; i < uniHex.length; i += 4) {
      codeUnits.push(parseInt(uniHex.slice(i, i + 4), 16));
    }
    return String.fromCharCode(...codeUnits);
  };
  for (const block of cmapText.matchAll(/beginbfchar([\s\S]*?)endbfchar/g)) {
    for (const pair of block[1].matchAll(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f\s]+)>/g)) {
      map.set(pair[1].toUpperCase(), hexToString(pair[2]));
    }
  }
  for (const block of cmapText.matchAll(/beginbfrange([\s\S]*?)endbfrange/g)) {
    let remaining = block[1];
    // Form 1: <start> <end> [<u0> <u1> ...]
    remaining = remaining.replace(
      /<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*\[([^\]]+)\]/g,
      (_full, startHex: string, _endHex: string, listStr: string) => {
        const start = parseInt(startHex, 16);
        const padLen = startHex.length;
        const targets = Array.from(listStr.matchAll(/<([0-9A-Fa-f\s]+)>/g)).map(
          (m) => m[1]
        );
        for (let offset = 0; offset < targets.length; offset += 1) {
          const gid = (start + offset).toString(16).toUpperCase().padStart(padLen, '0');
          map.set(gid, hexToString(targets[offset]));
        }
        return '';
      }
    );
    // Form 2: <start> <end> <destStart>
    for (const range of remaining.matchAll(
      /<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f\s]+)>/g
    )) {
      const start = parseInt(range[1], 16);
      const end = parseInt(range[2], 16);
      const destStart = parseInt(range[3].replace(/\s+/g, ''), 16);
      const padLen = range[1].length;
      for (let offset = 0; offset <= end - start; offset += 1) {
        const gid = (start + offset).toString(16).toUpperCase().padStart(padLen, '0');
        map.set(gid, String.fromCharCode(destStart + offset));
      }
    }
  }
  return map;
}

function extractPdfReadableText(pdfBuffer: Buffer): string {
  const latin1 = pdfBuffer.toString('latin1');
  const objRegex = /(\d+)\s+0\s+obj([\s\S]*?)endobj/g;
  const objects = new Map<number, { raw: string; inflatedStream: string | null }>();

  let objMatch: RegExpExecArray | null;
  while ((objMatch = objRegex.exec(latin1)) !== null) {
    const objId = Number(objMatch[1]);
    const raw = objMatch[2];
    let inflatedStream: string | null = null;
    const streamMatch = raw.match(/<<([\s\S]*?)>>\s*stream\r?\n([\s\S]*?)\r?\n?endstream/);
    if (streamMatch && !streamMatch[1].includes('/Subtype /Image')) {
      const streamBuf = Buffer.from(streamMatch[2], 'latin1');
      if (streamMatch[1].includes('/FlateDecode')) {
        try {
          inflatedStream = zlib.inflateSync(streamBuf).toString('latin1');
        } catch {
          inflatedStream = null;
        }
      } else {
        inflatedStream = streamMatch[2];
      }
    }
    objects.set(objId, { raw, inflatedStream });
  }

  // Map font object ID -> ToUnicode CMap
  const fontCmapByObjId = new Map<number, Map<string, string>>();
  for (const [objId, obj] of objects.entries()) {
    const toUniMatch = obj.raw.match(/\/ToUnicode\s+(\d+)\s+0\s+R/);
    if (toUniMatch) {
      const cmapObj = objects.get(Number(toUniMatch[1]));
      if (cmapObj?.inflatedStream && cmapObj.inflatedStream.includes('begincmap')) {
        fontCmapByObjId.set(objId, parseToUnicodeCmap(cmapObj.inflatedStream));
      }
    }
  }

  // Map font resource key (/F1, /F2, ...) -> font CMap from Page/Resources dicts
  const fontKeyToCmap = new Map<string, Map<string, string>>();
  for (const obj of objects.values()) {
    for (const refMatch of obj.raw.matchAll(/\/(F\d+)\s+(\d+)\s+0\s+R/g)) {
      const fontKey = refMatch[1];
      const cmap = fontCmapByObjId.get(Number(refMatch[2]));
      if (cmap) {
        fontKeyToCmap.set(fontKey, cmap);
      }
    }
  }

  const decodeHex = (hexRaw: string, activeCmap: Map<string, string> | undefined): string => {
    if (!activeCmap) return '';
    const hex = hexRaw.toUpperCase();
    let out = '';
    for (let i = 0; i < hex.length; i += 4) {
      const gid = hex.slice(i, i + 4);
      out += activeCmap.get(gid) ?? '';
    }
    return out;
  };

  // Walk content streams (everything not a CMap)
  const extractedLines: string[] = [];
  for (const obj of objects.values()) {
    const text = obj.inflatedStream;
    if (!text || text.includes('begincmap')) continue;
    let activeFontKey = 'F1';
    const tokens: string[] = [];
    const opRegex =
      /\/(F\d+)\s+[0-9.]+\s+Tf|<([0-9A-Fa-f]+)>\s*Tj|\[([^\]]+)\]\s*TJ|\(([^()]*)\)\s*Tj/g;
    let op: RegExpExecArray | null;
    while ((op = opRegex.exec(text)) !== null) {
      if (op[1]) {
        activeFontKey = op[1];
      } else if (op[2]) {
        const s = decodeHex(op[2], fontKeyToCmap.get(activeFontKey));
        if (s) tokens.push(s);
      } else if (op[3]) {
        let arrOut = '';
        const cmap = fontKeyToCmap.get(activeFontKey);
        for (const inner of op[3].matchAll(/<([0-9A-Fa-f]+)>|\(([^()]*)\)/g)) {
          if (inner[1]) {
            arrOut += decodeHex(inner[1], cmap);
          } else if (inner[2]) {
            arrOut += inner[2];
          }
        }
        if (arrOut) tokens.push(arrOut);
      } else if (op[4]) {
        tokens.push(op[4]);
      }
    }
    if (tokens.length > 0) {
      extractedLines.push(tokens.join(' '));
    }
  }

  return extractedLines.join(' ').replace(/\s+/g, ' ').trim();
}

async function createSampleImage(
  format: 'png' | 'jpeg' = 'png',
  width = 72,
  height = 36
): Promise<Buffer> {
  const pipe = sharp({
    create: {
      width,
      height,
      channels: format === 'jpeg' ? 3 : 4,
      background: { r: 0, g: 137, b: 123, alpha: 1 },
    },
  });
  return format === 'png' ? pipe.png().toBuffer() : pipe.jpeg().toBuffer();
}

async function seedFixture() {
  await ensureDefaultPlansAndSettings();
  const plan = stores.plans[0];
  const shopAId = new mongoose.Types.ObjectId();
  const shopBId = new mongoose.Types.ObjectId();
  const ownerAId = new mongoose.Types.ObjectId();
  const ownerBId = new mongoose.Types.ObjectId();
  const empAUserId = new mongoose.Types.ObjectId();
  const customerId = new mongoose.Types.ObjectId();

  stores.shops.push(
    {
      _id: shopAId,
      shopCode: 'SHP101',
      shopName: 'Amrit Fresh Dairy',
      displayName: 'Amrit A2 Dairy',
      tagline: 'Pure Farm Milk Every Morning',
      ownerName: 'Vikram Desai',
      mobile: '+919876501111',
      contactMobile: '+919876501111',
      whatsappNumber: '+919876502222',
      email: 'amrit@example.com',
      address: '21 Milk Market',
      businessAddress: '21 Milk Market, Navrangpura, Ahmedabad 380009',
      locality: 'Navrangpura',
      city: 'Ahmedabad',
      state: 'Gujarat',
      postalCode: '380009',
      primaryColor: '#00897B',
      accentColor: '#0F172A',
      invoiceFooterNote: 'Thank you for trusting Amrit A2 Dairy.',
      termsAndConditions: 'Receipts remain subject to bank clearance where applicable.',
      showLogo: true,
      showCustomerMobileAndAddress: true,
      showDeliverySummary: true,
      showPoweredByDailyDoodh: true,
      invoicePrefix: 'INV',
      paymentReceiptPrefix: 'RCPT',
      expensePrefix: 'EXP',
      defaultInvoiceDueDays: 7,
      status: 'ACTIVE',
    },
    {
      _id: shopBId,
      shopCode: 'SHP102',
      shopName: 'Kamdhenu Dairy',
      ownerName: 'Suresh Shah',
      mobile: '+919876509999',
      email: 'kamdhenu@example.com',
      address: '99 Station Road',
      city: 'Surat',
      state: 'Gujarat',
      postalCode: '395001',
      invoicePrefix: 'KMD',
      paymentReceiptPrefix: 'KRCP',
      status: 'ACTIVE',
    }
  );

  const trialEndsAt = new Date(Date.now() + 30 * 86400_000);
  stores.subscriptions.push(
    {
      _id: new mongoose.Types.ObjectId(),
      shopId: shopAId,
      planId: plan._id,
      status: 'ACTIVE',
      trialEndsAt,
      currentPeriodEnd: trialEndsAt,
    },
    {
      _id: new mongoose.Types.ObjectId(),
      shopId: shopBId,
      planId: plan._id,
      status: 'ACTIVE',
      trialEndsAt,
      currentPeriodEnd: trialEndsAt,
    }
  );

  stores.shopCounters.push(
    {
      _id: new mongoose.Types.ObjectId(),
      shopId: shopAId,
      customerSeq: 1,
      employeeSeq: 1,
      invoiceSeq: 1,
      ledgerEntrySeq: 1,
      paymentSeq: 0,
      refundSeq: 0,
    },
    {
      _id: new mongoose.Types.ObjectId(),
      shopId: shopBId,
      customerSeq: 1,
      invoiceSeq: 1,
      paymentSeq: 0,
      refundSeq: 0,
    }
  );

  const passHash = await hashPassword('Pass@1234');
  stores.users.push(
    {
      _id: ownerAId,
      role: 'SHOP_OWNER',
      shopId: shopAId,
      name: 'Vikram Desai',
      mobile: '+919876501111',
      email: 'owner.a@example.com',
      passwordHash: passHash,
      status: 'ACTIVE',
      mustChangePassword: false,
      tokenVersion: 0,
    },
    {
      _id: ownerBId,
      role: 'SHOP_OWNER',
      shopId: shopBId,
      name: 'Suresh Shah',
      mobile: '+919876509999',
      email: 'owner.b@example.com',
      passwordHash: passHash,
      status: 'ACTIVE',
      mustChangePassword: false,
      tokenVersion: 0,
    },
    {
      _id: empAUserId,
      role: 'DELIVERY_EMPLOYEE',
      shopId: shopAId,
      name: 'Raju Staff',
      mobile: '9876503333',
      passwordHash: passHash,
      status: 'ACTIVE',
      mustChangePassword: false,
      tokenVersion: 0,
    }
  );

  stores.employees.push({
    _id: new mongoose.Types.ObjectId(),
    shopId: shopAId,
    userId: empAUserId,
    employeeCode: 'EMP001',
    fullName: 'Raju Staff',
    mobile: '9876503333',
    status: 'ACTIVE',
  });

  stores.customers.push({
    _id: customerId,
    shopId: shopAId,
    customerCode: 'CUST-0001',
    fullName: 'Meera Joshi',
    mobile: '+919822200011',
    addressLine1: 'C-12 Riverfront Enclave',
    locality: 'Paldi',
    city: 'Ahmedabad',
    state: 'Gujarat',
    postalCode: '380007',
    status: 'ACTIVE',
    openingBalancePaise: 0,
    openingBalanceType: 'NONE',
    openingBalanceConsumed: false,
  });

  stores.customerAccountBalances.push({
    _id: new mongoose.Types.ObjectId(),
    shopId: shopAId,
    customerId,
    netBalancePaise: 0,
    financeLockVersion: 1,
  });

  return { shopAId, shopBId, ownerAId, ownerBId, empAUserId, customerId };
}

function seedPostedInvoiceForCustomer(params: {
  shopId: mongoose.Types.ObjectId;
  customerId: mongoose.Types.ObjectId;
  invoiceNumber: string;
  billingMonth: string;
  amountPaise: number;
  issueDate?: string;
}) {
  const invoiceId = new mongoose.Types.ObjectId();
  const periodId = new mongoose.Types.ObjectId();
  const issueDate = params.issueDate ?? `${params.billingMonth}-01`;

  stores.invoices.push({
    _id: invoiceId,
    shopId: params.shopId,
    customerId: params.customerId,
    billingPeriodId: periodId,
    billingMonth: params.billingMonth,
    invoiceNumber: params.invoiceNumber,
    invoiceType: 'REGULAR_MONTHLY',
    invoiceStatus: 'POSTED',
    issueDate,
    dueDate: `${params.billingMonth}-08`,
    periodStartDate: issueDate,
    periodEndDateExclusive: `${params.billingMonth}-28`,
    deliverySubtotalPaise: params.amountPaise,
    additionalChargePaise: 0,
    discountPaise: 0,
    invoiceTotalPaise: params.amountPaise,
    currency: 'INR',
    customerSnapshot: {
      customerCode: 'CUST-0001',
      fullName: 'Meera Joshi',
    },
    shopSnapshot: {
      shopName: 'Amrit Fresh Dairy',
    },
  });

  stores.customerLedgerEntries.push({
    _id: new mongoose.Types.ObjectId(),
    shopId: params.shopId,
    customerId: params.customerId,
    entryNumber: `LDG-${stores.customerLedgerEntries.length + 1}`,
    entryDate: issueDate,
    entryType: 'INVOICE_POSTED',
    direction: 'DEBIT',
    amountPaise: params.amountPaise,
    sourceType: 'INVOICE',
    sourceId: invoiceId,
    description: `Invoice ${params.invoiceNumber} posted`,
    postedBy: new mongoose.Types.ObjectId(),
  });

  const bal = stores.customerAccountBalances.find(
    (b) => String(b.shopId) === String(params.shopId) && String(b.customerId) === String(params.customerId)
  );
  if (bal) {
    bal.netBalancePaise = Number(bal.netBalancePaise) + params.amountPaise;
  }

  return invoiceId;
}

async function login(identifier: string) {
  const agent = request.agent(app);
  const res = await agent
    .post('/api/auth/login')
    .set('X-Requested-With', 'DailyDoodh')
    .send({ identifier, password: 'Pass@1234' });
  expect(res.status).toBe(200);
  return agent;
}

describe('Phase 7.3 — Payment & Refund Receipt PDFs & Pending Refund Acceptance', () => {
  beforeEach(() => {
    for (const key of Object.keys(stores) as Array<keyof typeof stores>) {
      stores[key].length = 0;
    }
    mockRuntime.dbConnected = true;
    mockRuntime.pingOk = true;
    mockRuntime.txSupported = false;
    setRuntimeStartupPhase('READY');
    resetManagedBootstrapStatusForTesting();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  describe('1. Unit helpers (Indian numbering words, masking, payment method labels, filename safety)', () => {
    it('formats paise into Indian Rupee words with Thousand / Lakh / Crore accurately', () => {
      expect(formatPaiseInWordsIndian(0)).toBe('Rupees Zero Only');
      expect(formatPaiseInWordsIndian(100000)).toBe('Rupees One Thousand Only');
      expect(formatPaiseInWordsIndian(125050)).toBe(
        'Rupees One Thousand Two Hundred Fifty and Fifty Paise Only'
      );
      expect(formatPaiseInWordsIndian(10000000)).toBe('Rupees One Lakh Only');
      expect(formatPaiseInWordsIndian(1250000000)).toBe(
        'Rupees One Crore Twenty Five Lakh Only'
      );
      expect(formatPaiseInWordsIndian(-30000)).toBe('Minus Rupees Three Hundred Only');
    });

    it('masks transaction references safely without exposing raw references', () => {
      expect(maskTransactionReference(null)).toBeNull();
      expect(maskTransactionReference('   ')).toBeNull();
      expect(maskTransactionReference('1234')).toBe('****');
      expect(maskTransactionReference('AB12CD')).toBe('****CD');
      expect(maskTransactionReference('UTR-9876543210')).toBe('****3210');
      expect(maskTransactionReference('CHQ-99887766')).toBe('****7766');
      expect(maskTransactionReference('UTR-9876543210')).not.toContain('987654');
    });

    it('formats payment method labels and sanitizes PDF filenames', () => {
      expect(formatPaymentMethodPdfLabel('CASH')).toBe('Cash');
      expect(formatPaymentMethodPdfLabel('UPI')).toBe('UPI');
      expect(formatPaymentMethodPdfLabel('BANK_TRANSFER')).toBe('Bank Transfer');
      expect(formatPaymentMethodPdfLabel('CHEQUE')).toBe('Cheque (Cleared)');
      expect(formatPaymentMethodPdfLabel('OTHER')).toBe('Other');
      expect(sanitizePdfFilename('RCPT/2026\r\n;bad"name')).toBe(
        'RCPT-2026-bad-name.pdf'
      );
    });
  });

  describe('2. Payment Receipt PDF generation, snapshots, security, and edge cases', () => {
    it('generates an A4 payment receipt PDF with immutable snapshots, masked reference, Indian words, and zero mutations', async () => {
      const fx = await seedFixture();
      const invoiceId = seedPostedInvoiceForCustomer({
        shopId: fx.shopAId,
        customerId: fx.customerId,
        invoiceNumber: 'INV-2026-0001',
        billingMonth: '2026-09',
        amountPaise: 70000,
      });

      const ownerAgent = await login('owner.a@example.com');
      const fetchSpy = vi.fn();
      globalThis.fetch = fetchSpy as unknown as typeof fetch;

      // Record ₹1,000 payment => ₹700 auto-allocated to INV-2026-0001 + ₹300 advance
      const payRes = await ownerAgent
        .post('/api/shop/payments')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          customerId: String(fx.customerId),
          amountPaise: 100000,
          paymentDate: getIstBusinessDateString(),
          paymentMethod: 'UPI',
          referenceNumber: 'UTR-445566778899',
          notes: 'Paid via QR counter',
          allocationStrategy: 'OLDEST_DUE_FIRST',
          operationId: new mongoose.Types.ObjectId().toHexString(),
        });

      expect(payRes.status).toBe(201);
      const paymentDoc = stores.customerPayments[0];
      expect(paymentDoc.shopSnapshot).toBeDefined();
      expect(paymentDoc.customerSnapshot).toBeDefined();
      expect(paymentDoc.receiptSnapshot).toBeDefined();

      const snapBefore = {
        payments: structuredClone(stores.customerPayments),
        allocations: structuredClone(stores.paymentAllocations),
        ledger: structuredClone(stores.customerLedgerEntries),
        balances: structuredClone(stores.customerAccountBalances),
        counters: structuredClone(stores.shopCounters),
      };

      const inlineRes = await ownerAgent
        .get(`/api/shop/payments/${paymentDoc._id}/pdf`)
        .buffer(true)
        .parse(binaryParser);

      expect(inlineRes.status).toBe(200);
      expect(inlineRes.headers['content-type']).toContain('application/pdf');
      expect(inlineRes.headers['content-disposition']).toMatch(
        new RegExp(
          `^inline; filename="DailyDoodh-${paymentDoc.paymentNumber}-${paymentDoc.paymentDate}\\.pdf"$`
        )
      );
      expect(inlineRes.headers['cache-control']).toBe('private, no-store');
      expect(inlineRes.headers['x-content-type-options']).toBe('nosniff');

      const buf = inlineRes.body as Buffer;
      expect(buf.subarray(0, 5).toString('latin1')).toBe('%PDF-');
      expect(buf.toString('latin1')).toContain('[0 0 595.28 841.89]');
      expect(buf.toString('latin1')).toContain('NotoSans');

      const text = extractPdfReadableText(buf);
      expect(text).toContain('PAYMENT RECEIPT');
      expect(text).toContain(String(paymentDoc.paymentNumber));
      expect(text).toContain('Amrit A2 Dairy');
      expect(text).toContain('Meera Joshi');
      expect(text).toContain('CUST-0001');
      expect(text).toContain('Rupees One Thousand Only');
      expect(text).toContain('****8899');
      expect(text).not.toContain('UTR-445566778899');
      expect(text).toContain('INV-2026-0001');
      expect(text).toContain('Page 1 of 1');
      expect(text).toContain('DailyDoodh');

      // Attachment mode header check
      const dlRes = await ownerAgent
        .get(`/api/shop/payments/${paymentDoc._id}/pdf?download=1`)
        .buffer(true)
        .parse(binaryParser);
      expect(dlRes.status).toBe(200);
      expect(dlRes.headers['content-disposition']).toMatch(
        new RegExp(
          `^attachment; filename="DailyDoodh-${paymentDoc.paymentNumber}-${paymentDoc.paymentDate}\\.pdf"$`
        )
      );

      // Strictly read-only & no outbound HTTP calls
      expect(fetchSpy).not.toHaveBeenCalled();
      expect(stores.customerPayments).toEqual(snapBefore.payments);
      expect(stores.paymentAllocations).toEqual(snapBefore.allocations);
      expect(stores.customerLedgerEntries).toEqual(snapBefore.ledger);
      expect(stores.customerAccountBalances).toEqual(snapBefore.balances);
      expect(stores.shopCounters).toEqual(snapBefore.counters);
      expect(invoiceId).toBeDefined();
    });

    it('renders unapplied advance receipts & cleared cheque receipts, and preserves posting snapshot even after later unallocation', async () => {
      const fx = await seedFixture();
      const invId = seedPostedInvoiceForCustomer({
        shopId: fx.shopAId,
        customerId: fx.customerId,
        invoiceNumber: 'INV-2026-0002',
        billingMonth: '2026-09',
        amountPaise: 50000,
      });

      const ownerAgent = await login('owner.a@example.com');

      // 1. Cleared cheque payment of ₹800 => ₹500 allocated to INV-2026-0002, ₹300 advance
      const chqRes = await ownerAgent
        .post('/api/shop/payments')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          customerId: String(fx.customerId),
          amountPaise: 80000,
          paymentDate: getIstBusinessDateString(),
          paymentMethod: 'CHEQUE',
          referenceNumber: 'CHQ-11223344',
          allocationStrategy: 'OLDEST_DUE_FIRST',
          operationId: new mongoose.Types.ObjectId().toHexString(),
        });
      expect(chqRes.status).toBe(201);
      const chqPaymentId = chqRes.body.data.payment._id;

      // Unallocate later
      const unallocRes = await ownerAgent
        .post(`/api/shop/payments/${chqPaymentId}/unallocate`)
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          reason: 'Re-allocating to corrected bill',
          confirm: true,
          operationId: new mongoose.Types.ObjectId().toHexString(),
        });
      expect(unallocRes.status).toBe(200);

      const pdfAfterUnalloc = await generatePaymentReceiptPdfBuffer(
        fx.shopAId,
        String(chqPaymentId)
      );
      const text = extractPdfReadableText(pdfAfterUnalloc.buffer);
      expect(text).toContain('Cheque (Cleared)');
      expect(text).toContain('****3344');
      expect(text).not.toContain('CHQ-11223344');
      // Original posting-time snapshot still preserved!
      expect(text).toContain('ORIGINAL POSTING BREAKDOWN');
      expect(text).toContain('INV-2026-0002');
      // Current live status also shown distinctly
      expect(text).toContain('CURRENT LIVE STATUS');
      expect(text).toContain('Unapplied');

      // 2. Pure unapplied advance receipt
      const advRes = await ownerAgent
        .post('/api/shop/payments')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          customerId: String(fx.customerId),
          amountPaise: 40000,
          paymentDate: getIstBusinessDateString(),
          paymentMethod: 'CASH',
          allocationStrategy: 'MANUAL',
          manualAllocations: [],
          operationId: new mongoose.Types.ObjectId().toHexString(),
        });
      expect(advRes.status).toBe(201);
      const advPdf = await generatePaymentReceiptPdfBuffer(
        fx.shopAId,
        String(advRes.body.data.payment._id)
      );
      const advText = extractPdfReadableText(advPdf.buffer);
      expect(advText).toContain('Rupees Four Hundred Only');
      expect(advText).toContain('Advance Portion');
      expect(invId).toBeDefined();
    });

    it('renders REVERSED watermark and reversal details for reversed payments', async () => {
      const fx = await seedFixture();
      const ownerAgent = await login('owner.a@example.com');

      const payRes = await ownerAgent
        .post('/api/shop/payments')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          customerId: String(fx.customerId),
          amountPaise: 60000,
          paymentDate: getIstBusinessDateString(),
          paymentMethod: 'BANK_TRANSFER',
          referenceNumber: 'NEFT-77889900',
          allocationStrategy: 'MANUAL',
          manualAllocations: [],
          operationId: new mongoose.Types.ObjectId().toHexString(),
        });
      expect(payRes.status).toBe(201);
      const paymentId = payRes.body.data.payment._id;

      const revRes = await ownerAgent
        .post(`/api/shop/payments/${paymentId}/reverse`)
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          expectedVersion: 1,
          reason: 'Duplicate entry posted in error',
          confirm: true,
          operationId: new mongoose.Types.ObjectId().toHexString(),
        });
      expect(revRes.status).toBe(200);

      const revPdf = await generatePaymentReceiptPdfBuffer(fx.shopAId, String(paymentId));
      const text = extractPdfReadableText(revPdf.buffer);
      expect(text).toContain('PAYMENT RECEIPT (REVERSED)');
      expect(text).toContain('REVERSED');
      expect(text).toContain('Duplicate entry posted in error');
    });

    it('preserves snapshotted shop branding & archived logo after branding edits and respects visibility toggles', async () => {
      const fx = await seedFixture();
      const ownerAgent = await login('owner.a@example.com');

      // Upload logo v1
      const logoV1 = await createSampleImage('png');
      const up1 = await ownerAgent
        .post('/api/shop/document-settings/logo')
        .set('X-Requested-With', 'DailyDoodh')
        .attach('logo', logoV1, { filename: 'v1.png', contentType: 'image/png' });
      expect(up1.status).toBe(200);
      const assetV1Id = up1.body.data.documentSettings.logoAssetId;

      // Record payment while v1 branding & logo are active
      const payRes = await ownerAgent
        .post('/api/shop/payments')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          customerId: String(fx.customerId),
          amountPaise: 25000,
          paymentDate: getIstBusinessDateString(),
          paymentMethod: 'CASH',
          allocationStrategy: 'MANUAL',
          manualAllocations: [],
          operationId: new mongoose.Types.ObjectId().toHexString(),
        });
      expect(payRes.status).toBe(201);
      const paymentId = payRes.body.data.payment._id;

      // Change branding, toggle privacy flags, and remove logo completely
      await ownerAgent
        .patch('/api/shop/document-settings')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          displayName: 'Completely Renamed Dairy',
          tagline: 'New Tagline Should Not Affect Old Receipt',
          showCustomerMobileAndAddress: false,
          showPoweredByDailyDoodh: false,
        });
      await ownerAgent
        .delete('/api/shop/document-settings/logo')
        .set('X-Requested-With', 'DailyDoodh');

      // Historical receipt still embeds archived v1 logo and uses old snapshotted shop name!
      const oldPdf = await generatePaymentReceiptPdfBuffer(fx.shopAId, String(paymentId));
      expect(oldPdf.buffer.toString('latin1')).toContain('/Subtype /Image');
      const oldText = extractPdfReadableText(oldPdf.buffer);
      expect(oldText).toContain('Amrit A2 Dairy');
      expect(oldText).not.toContain('Completely Renamed Dairy');
      expect(stores.shopLogoAssets.find((a) => String(a._id) === assetV1Id)?.status).toBe(
        'ARCHIVED'
      );

      // New payment recorded AFTER privacy toggles hides customer mobile/address & Powered by DailyDoodh
      const pay2Res = await ownerAgent
        .post('/api/shop/payments')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          customerId: String(fx.customerId),
          amountPaise: 15000,
          paymentDate: getIstBusinessDateString(),
          paymentMethod: 'CASH',
          allocationStrategy: 'MANUAL',
          manualAllocations: [],
          operationId: new mongoose.Types.ObjectId().toHexString(),
        });
      expect(pay2Res.status).toBe(201);
      const newPdf = await generatePaymentReceiptPdfBuffer(
        fx.shopAId,
        String(pay2Res.body.data.payment._id)
      );
      const newText = extractPdfReadableText(newPdf.buffer);
      expect(newText).toContain('Completely Renamed Dairy');
      expect(newText).toContain('Meera Joshi');
      expect(newText).toContain('CUST-0001');
      expect(newText).not.toContain('98222');
      expect(newText).not.toContain('Riverfront Enclave');
      expect(newText).not.toContain('Powered by DailyDoodh');
    });

    it('reconstructs legacy payment records missing snapshots safely without fabricating posting breakdown', async () => {
      const fx = await seedFixture();
      const legacyPayId = new mongoose.Types.ObjectId();

      stores.customerPayments.push({
        _id: legacyPayId,
        shopId: fx.shopAId,
        customerId: fx.customerId,
        paymentNumber: 'RCPT-LEGACY-0001',
        paymentDate: '2026-08-10',
        amountPaise: 55000,
        currency: 'INR',
        paymentMethod: 'UPI',
        referenceNumber: 'UPI-1234567890',
        paymentStatus: 'POSTED',
        recordedBy: fx.ownerAId,
        recordedByRole: 'SHOP_OWNER',
      });

      const res = await generatePaymentReceiptPdfBuffer(fx.shopAId, String(legacyPayId));
      expect(res.isLegacyReconstructed).toBe(true);
      expect(res.buffer.subarray(0, 5).toString('latin1')).toBe('%PDF-');
      const text = extractPdfReadableText(res.buffer);
      expect(text).toContain('RCPT-LEGACY-0001');
      expect(text).toContain('Legacy Receipt Record');
      expect(text).toContain('****7890');
      expect(text).not.toContain('UPI-1234567890');
    });

    it('blocks unauthorized, employee, cross-shop owner, and invalid-id PDF downloads', async () => {
      const fx = await seedFixture();
      const ownerAAgent = await login('owner.a@example.com');
      const ownerBAgent = await login('owner.b@example.com');
      const empAgent = await login('9876503333');

      const payRes = await ownerAAgent
        .post('/api/shop/payments')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          customerId: String(fx.customerId),
          amountPaise: 20000,
          paymentDate: getIstBusinessDateString(),
          paymentMethod: 'CASH',
          allocationStrategy: 'MANUAL',
          manualAllocations: [],
          operationId: new mongoose.Types.ObjectId().toHexString(),
        });
      const paymentId = payRes.body.data.payment._id;

      expect((await request(app).get(`/api/shop/payments/${paymentId}/pdf`)).status).toBe(401);
      expect((await empAgent.get(`/api/shop/payments/${paymentId}/pdf`)).status).toBe(403);
      expect((await ownerBAgent.get(`/api/shop/payments/${paymentId}/pdf`)).status).toBe(404);
      expect((await ownerAAgent.get('/api/shop/payments/not-an-object-id/pdf')).status).toBe(
        400
      );
    });
  });

  describe('3. Pending Refund Acceptance E2E & Refund Receipt PDF verification', () => {
    it('executes full Refund Acceptance workflow: ₹1,000 advance -> ₹300 refund -> ₹700 remaining -> ₹800 rejected -> idempotent replay -> reports & reconciliation -> Refund PDF', async () => {
      const fx = await seedFixture();
      const ownerAgent = await login('owner.a@example.com');
      const businessDate = getIstBusinessDateString();

      // Step 1: Verify initial net balance is ₹0
      const initAcc = await computeAuthoritativeCustomerAccount(fx.shopAId, fx.customerId);
      expect(initAcc.netBalancePaise).toBe(0);
      expect(initAcc.unappliedAdvancePaise).toBe(0);

      // Step 2: Record ₹1,000 advance payment
      const payRes = await ownerAgent
        .post('/api/shop/payments')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          customerId: String(fx.customerId),
          amountPaise: 100000,
          paymentDate: businessDate,
          paymentMethod: 'UPI',
          referenceNumber: 'UTR-ADV100000',
          allocationStrategy: 'MANUAL',
          manualAllocations: [],
          operationId: new mongoose.Types.ObjectId().toHexString(),
        });
      expect(payRes.status).toBe(201);
      const paymentNumber = payRes.body.data.payment.paymentNumber;

      const afterPayAcc = await computeAuthoritativeCustomerAccount(fx.shopAId, fx.customerId);
      expect(afterPayAcc.unappliedAdvancePaise).toBe(100000);
      expect(afterPayAcc.netBalancePaise).toBe(-100000);

      // Step 3: Refund ₹300 via Cleared Cheque with identical operationId for idempotency test
      const refundOpId = new mongoose.Types.ObjectId().toHexString();
      const refundPayload = {
        customerId: String(fx.customerId),
        amountPaise: 30000,
        refundDate: businessDate,
        refundMethod: 'CHEQUE',
        referenceNumber: 'CHQ-99887766',
        reason: 'Customer shifting locality',
        operationId: refundOpId,
      };
      const refundRes = await ownerAgent
        .post('/api/shop/customer-refunds')
        .set('X-Requested-With', 'DailyDoodh')
        .send(refundPayload);

      expect(refundRes.status).toBe(201);
      const refund = refundRes.body.data.refund;
      expect(refund.amountPaise).toBe(30000);
      expect(refund.refundMethod).toBe('CHEQUE');
      expect(refund.refundNumber).toBeTruthy();

      const storedRefund = stores.customerRefunds.find(
        (r) => String(r._id) === String(refund._id)
      )!;
      expect(storedRefund.shopSnapshot).toBeDefined();
      expect(storedRefund.customerSnapshot).toBeDefined();
      expect(storedRefund.receiptSnapshot).toBeDefined();
      expect((storedRefund.receiptSnapshot as Record<string, unknown>).remainingUnappliedAdvanceAfterPaise).toBe(
        70000
      );

      // Verify remaining advance is ₹700 and netBalance is -₹700
      const afterRefundAcc = await computeAuthoritativeCustomerAccount(fx.shopAId, fx.customerId);
      expect(afterRefundAcc.unappliedAdvancePaise).toBe(70000);
      expect(afterRefundAcc.netBalancePaise).toBe(-70000);

      // Step 4: Over-refund ₹800 (> ₹700) must be rejected cleanly
      const overRefundRes = await ownerAgent
        .post('/api/shop/customer-refunds')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          customerId: String(fx.customerId),
          amountPaise: 80000,
          refundDate: businessDate,
          refundMethod: 'CASH',
          reason: 'Attempt over refund',
          operationId: new mongoose.Types.ObjectId().toHexString(),
        });
      expect(overRefundRes.status).toBe(409);
      expect(overRefundRes.body.error.code).toBe('INSUFFICIENT_UNAPPLIED_ADVANCE');

      // Step 5: Idempotent replay with same operationId returns original refund without double-debit
      const replayRes = await ownerAgent
        .post('/api/shop/customer-refunds')
        .set('X-Requested-With', 'DailyDoodh')
        .send(refundPayload);
      expect([200, 201]).toContain(replayRes.status);
      expect(String(replayRes.body.data.refund._id)).toBe(String(refund._id));
      expect(stores.customerRefunds).toHaveLength(1);

      const accAfterReplay = await computeAuthoritativeCustomerAccount(fx.shopAId, fx.customerId);
      expect(accAfterReplay.unappliedAdvancePaise).toBe(70000);
      expect(accAfterReplay.netBalancePaise).toBe(-70000);

      // Step 6: Verify customer ledger, collections, advances, cash-movement, dashboard, & reconciliation reports
      const ledgerRes = await ownerAgent.get(`/api/shop/customers/${fx.customerId}/ledger`);
      expect(ledgerRes.status).toBe(200);
      const ledgerEntries = ledgerRes.body.data.items as Array<Record<string, unknown>>;
      expect(ledgerEntries.some((e) => e.entryType === 'PAYMENT_RECEIVED')).toBe(true);
      expect(ledgerEntries.some((e) => e.entryType === 'CUSTOMER_REFUND')).toBe(true);

      const collectionsRes = await ownerAgent.get(
        `/api/shop/reports/collections?fromDate=${businessDate}&toDate=${businessDate}`
      );
      expect(collectionsRes.status).toBe(200);
      expect(collectionsRes.body.data.summary.totalCollectedPaise).toBe(100000);

      const advancesRes = await ownerAgent.get('/api/shop/reports/advances');
      expect(advancesRes.status).toBe(200);
      expect(advancesRes.body.data.totalAdvanceBalancePaise).toBe(70000);

      const cashMovementRes = await ownerAgent.get(
        `/api/shop/reports/cash-movement?fromDate=${businessDate}&toDate=${businessDate}`
      );
      expect(cashMovementRes.status).toBe(200);
      expect(cashMovementRes.body.data.summary.totalInflowPaise).toBe(100000);
      expect(cashMovementRes.body.data.summary.totalRefundsOutflowPaise).toBe(30000);
      expect(cashMovementRes.body.data.summary.netCashFlowPaise).toBe(70000);

      const dashboardRes = await ownerAgent.get(
        `/api/shop/finance/dashboard?month=${businessDate.slice(0, 7)}`
      );
      expect(dashboardRes.status).toBe(200);
      expect(dashboardRes.body.data.metrics.totalCustomerAdvanceCreditsPaise).toBe(70000);
      expect(dashboardRes.body.data.metrics.monthRefundsTotalPaise).toBe(30000);

      const reconReport = await runFinancialReconciliationReport(fx.shopAId);
      expect(reconReport.healthy).toBe(true);
      expect(reconReport.anomalies).toHaveLength(0);

      // Step 7: Download & verify Refund Receipt PDF (strictly read-only)
      const refundSnapshotsBefore = {
        refunds: structuredClone(stores.customerRefunds),
        ledger: structuredClone(stores.customerLedgerEntries),
        balances: structuredClone(stores.customerAccountBalances),
        counters: structuredClone(stores.shopCounters),
      };

      const pdfHttpRes = await ownerAgent
        .get(`/api/shop/customer-refunds/${refund._id}/pdf`)
        .buffer(true)
        .parse(binaryParser);
      expect(pdfHttpRes.status).toBe(200);
      expect(pdfHttpRes.headers['content-type']).toContain('application/pdf');
      expect(pdfHttpRes.headers['content-disposition']).toMatch(
        new RegExp(
          `^inline; filename="DailyDoodh-${refund.refundNumber}-${refund.refundDate}\\.pdf"$`
        )
      );
      expect(pdfHttpRes.headers['cache-control']).toBe('private, no-store');
      expect(pdfHttpRes.headers['x-content-type-options']).toBe('nosniff');

      const pdfBuf = pdfHttpRes.body as Buffer;
      expect(pdfBuf.subarray(0, 5).toString('latin1')).toBe('%PDF-');
      expect(pdfBuf.toString('latin1')).toContain('[0 0 595.28 841.89]');

      const pdfText = extractPdfReadableText(pdfBuf);
      expect(pdfText).toContain('REFUND RECEIPT');
      expect(pdfText).toContain(String(refund.refundNumber));
      expect(pdfText).toContain('Rupees Three Hundred Only');
      expect(pdfText).toContain('Cheque (Cleared)');
      expect(pdfText).toContain('****7766');
      expect(pdfText).not.toContain('CHQ-99887766');
      expect(pdfText).toContain('Customer shifting locality');
      expect(pdfText).toContain(paymentNumber);
      expect(pdfText).toContain('Remaining Unapplied Advance');
      expect(pdfText).toContain('external bank, UPI, or cheque clearing');
      expect(pdfText).toContain('Page 1 of 1');

      // Attachment mode + zero mutations
      const pdfDlRes = await ownerAgent
        .get(`/api/shop/customer-refunds/${refund._id}/pdf?download=1`)
        .buffer(true)
        .parse(binaryParser);
      expect(pdfDlRes.status).toBe(200);
      expect(pdfDlRes.headers['content-disposition']).toMatch(
        new RegExp(
          `^attachment; filename="DailyDoodh-${refund.refundNumber}-${refund.refundDate}\\.pdf"$`
        )
      );

      expect(stores.customerRefunds).toEqual(refundSnapshotsBefore.refunds);
      expect(stores.customerLedgerEntries).toEqual(refundSnapshotsBefore.ledger);
      expect(stores.customerAccountBalances).toEqual(refundSnapshotsBefore.balances);
      expect(stores.shopCounters).toEqual(refundSnapshotsBefore.counters);
    });

    it('renders multi-source refunds, legacy refund reconstruction, and blocks employee / cross-shop refund PDF access', async () => {
      const fx = await seedFixture();
      const ownerAAgent = await login('owner.a@example.com');
      const ownerBAgent = await login('owner.b@example.com');
      const empAgent = await login('9876503333');
      const businessDate = getIstBusinessDateString();

      // Create two ₹400 advance payments -> refund ₹650 spanning both receipts
      const p1Res = await ownerAAgent
        .post('/api/shop/payments')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          customerId: String(fx.customerId),
          amountPaise: 40000,
          paymentDate: businessDate,
          paymentMethod: 'CASH',
          allocationStrategy: 'MANUAL',
          manualAllocations: [],
          operationId: new mongoose.Types.ObjectId().toHexString(),
        });
      const p2Res = await ownerAAgent
        .post('/api/shop/payments')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          customerId: String(fx.customerId),
          amountPaise: 40000,
          paymentDate: businessDate,
          paymentMethod: 'UPI',
          referenceNumber: 'UPI-SECOND001',
          allocationStrategy: 'MANUAL',
          manualAllocations: [],
          operationId: new mongoose.Types.ObjectId().toHexString(),
        });
      const p1Num = p1Res.body.data.payment.paymentNumber;
      const p2Num = p2Res.body.data.payment.paymentNumber;

      const multiRefundRes = await ownerAAgent
        .post('/api/shop/customer-refunds')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          customerId: String(fx.customerId),
          amountPaise: 65000,
          refundDate: businessDate,
          refundMethod: 'BANK_TRANSFER',
          referenceNumber: 'IMPS-55667788',
          reason: 'Account closure final refund',
          operationId: new mongoose.Types.ObjectId().toHexString(),
        });
      expect(multiRefundRes.status).toBe(201);
      const multiRefundId = multiRefundRes.body.data.refund._id;

      const multiPdf = await generateRefundReceiptPdfBuffer(
        fx.shopAId,
        String(multiRefundId)
      );
      const multiText = extractPdfReadableText(multiPdf.buffer);
      expect(multiText).toContain(p1Num);
      expect(multiText).toContain(p2Num);
      expect(multiText).toContain('****7788');
      expect(multiText).not.toContain('IMPS-55667788');
      expect(multiText).toContain('Rupees Six Hundred Fifty Only');

      // Cross-shop & employee authorization checks on refund PDF
      expect(
        (await request(app).get(`/api/shop/customer-refunds/${multiRefundId}/pdf`)).status
      ).toBe(401);
      expect(
        (await empAgent.get(`/api/shop/customer-refunds/${multiRefundId}/pdf`)).status
      ).toBe(403);
      expect(
        (await ownerBAgent.get(`/api/shop/customer-refunds/${multiRefundId}/pdf`)).status
      ).toBe(404);

      // Legacy refund record without snapshots
      const legacyRefundId = new mongoose.Types.ObjectId();
      stores.customerRefunds.push({
        _id: legacyRefundId,
        shopId: fx.shopAId,
        customerId: fx.customerId,
        refundNumber: 'REF-LEGACY-0001',
        refundDate: '2026-08-15',
        amountPaise: 12500,
        currency: 'INR',
        refundMethod: 'CASH',
        reason: 'Legacy advance refund',
        sourceCreditType: 'PAYMENT',
        sourceCreditId: new mongoose.Types.ObjectId(p1Res.body.data.payment._id),
        sourceAllocations: [
          {
            sourceCreditType: 'PAYMENT',
            sourceCreditId: new mongoose.Types.ObjectId(p1Res.body.data.payment._id),
            amountPaise: 12500,
          },
        ],
        refundStatus: 'POSTED',
        createdBy: fx.ownerAId,
      });

      const legacyPdf = await generateRefundReceiptPdfBuffer(
        fx.shopAId,
        String(legacyRefundId)
      );
      expect(legacyPdf.isLegacyReconstructed).toBe(true);
      const legacyText = extractPdfReadableText(legacyPdf.buffer);
      expect(legacyText).toContain('REF-LEGACY-0001');
      expect(legacyText).toContain('Legacy Refund Record');
      expect(legacyText).toContain(p1Num);
    });
  });
});
