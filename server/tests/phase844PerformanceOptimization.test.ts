import mongoose from 'mongoose';
import { beforeEach, describe, expect, it, vi } from 'vitest';

interface AnyDoc extends Record<string, unknown> {
  _id: mongoose.Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
}

const { stores, models } = vi.hoisted(() => {
  const stores = {
    users: [] as AnyDoc[],
    shops: [] as AnyDoc[],
    plans: [] as AnyDoc[],
    subscriptions: [] as AnyDoc[],
    settings: [] as AnyDoc[],
    auditLogs: [] as AnyDoc[],
    employees: [] as AnyDoc[],
    routes: [] as AnyDoc[],
    customers: [] as AnyDoc[],
    customerStatusHistory: [] as AnyDoc[],
    customerSubscriptions: [] as AnyDoc[],
    customerSubscriptionRevisions: [] as AnyDoc[],
    products: [] as AnyDoc[],
    productPrices: [] as AnyDoc[],
    deliveryStops: [] as AnyDoc[],
    deliveryItems: [] as AnyDoc[],
    deliveryEvents: [] as AnyDoc[],
    customerDeliveryExceptions: [] as AnyDoc[],
    employeeLeaves: [] as AnyDoc[],
    temporaryDeliveryAssignments: [] as AnyDoc[],
    shopHolidays: [] as AnyDoc[],
    billingPeriods: [] as AnyDoc[],
    customerAccountBalances: [] as AnyDoc[],
    customerLedgerEntries: [] as AnyDoc[],
    customerPayments: [] as AnyDoc[],
    customerRefunds: [] as AnyDoc[],
    expenses: [] as AnyDoc[],
    financialAdjustments: [] as AnyDoc[],
    financialAuditEvents: [] as AnyDoc[],
    invoices: [] as AnyDoc[],
    invoiceDeliverySources: [] as AnyDoc[],
    invoiceLines: [] as AnyDoc[],
    paymentAllocations: [] as AnyDoc[],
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
    if (typeof cond === 'object' && cond !== null && !(cond instanceof Date)) {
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
      if ('$ne' in obj) {
        if (obj.$ne === null) {
          if (val === null || val === undefined) return false;
        } else if (String(val) === String(obj.$ne)) {
          return false;
        }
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
        '$ne' in obj ||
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
      if (!matchesCondition(getPathValue(doc, key), cond)) return false;
    }
    return true;
  }

  function wrapDoc(col: AnyDoc[], doc: AnyDoc, omitFields: string[]) {
    const wrapper = Object.assign(doc, {
      toJSON() {
        const copy: AnyDoc = { ...doc };
        for (const f of omitFields) delete copy[f];
        return copy;
      },
      async save() {
        doc.updatedAt = new Date();
        const idx = col.findIndex((d) => String(d._id) === String(doc._id));
        if (idx >= 0) col[idx] = doc;
        else col.push(doc);
        return wrapper;
      },
    });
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
    let excludeFields: string[] = [];
    let limitVal: number | null = null;
    let skipVal = 0;
    const populateFields: string[] = [];

    const q = {
      select(sel: string | Record<string, 1 | 0>) {
        if (typeof sel === 'string') {
          if (sel.includes('+passwordHash')) includeHidden = true;
          const tokens = sel.split(/\s+/).filter(Boolean);
          const negatives = tokens
            .filter((t) => t.startsWith('-'))
            .map((t) => t.slice(1));
          const positives = tokens.filter(
            (t) => !t.startsWith('-') && !t.startsWith('+')
          );
          if (positives.length > 0) selectFields = positives;
          if (negatives.length > 0) excludeFields = negatives;
        }
        return q;
      },
      sort(spec: Record<string, 1 | -1>) {
        const entries = Object.entries(spec);
        result.sort((a, b) => {
          for (const [k, dir] of entries) {
            const av = a[k];
            const bv = b[k];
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
      then(resolve: (val: unknown) => void, reject?: (err: unknown) => void) {
        try {
          let sliced = result.slice(skipVal);
          if (limitVal !== null) sliced = sliced.slice(0, limitVal);
          const mapped = sliced.map((d) => {
            let copy: AnyDoc = { ...d };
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
              copy = picked;
            }
            for (const ef of excludeFields) {
              delete copy[ef];
            }
            return isLean ? copy : wrapDoc(col, copy, omitFields);
          });
          resolve(single ? mapped[0] ?? null : mapped);
        } catch (err) {
          if (reject) reject(err);
          else throw err;
        }
      },
    };
    return q;
  }

  function createMockModel(
    col: AnyDoc[],
    omitFields: string[] = [],
    defaults: Record<string, unknown> = {}
  ) {
    return {
      find(filter: Record<string, unknown> = {}) {
        const matched = col.filter((d) => matchesFilter(d, filter));
        return makeQuery(col, matched, omitFields, false);
      },
      findOne(filter: Record<string, unknown> = {}) {
        const matched = col.filter((d) => matchesFilter(d, filter));
        return makeQuery(col, matched, omitFields, true);
      },
      findById(id: unknown) {
        const matched = col.filter((d) => String(d._id) === String(id));
        return makeQuery(col, matched, omitFields, true);
      },
      async countDocuments(filter: Record<string, unknown> = {}) {
        return col.filter((d) => matchesFilter(d, filter)).length;
      },
      async create(docsOrDoc: AnyDoc | AnyDoc[]) {
        const list = Array.isArray(docsOrDoc) ? docsOrDoc : [docsOrDoc];
        const created = list.map((item) => {
          const doc: AnyDoc = {
            ...defaults,
            ...item,
            _id: item._id ?? crypto.randomUUID().replace(/-/g, '').slice(0, 24),
            createdAt: item.createdAt ?? new Date(),
            updatedAt: item.updatedAt ?? new Date(),
          };
          col.push(doc);
          return wrapDoc(col, doc, omitFields);
        });
        return Array.isArray(docsOrDoc) ? created : created[0];
      },
      async findOneAndUpdate(
        filter: Record<string, unknown>,
        update: Record<string, unknown>
      ) {
        const doc = col.find((d) => matchesFilter(d, filter));
        if (!doc) return null;
        if (update.$set && typeof update.$set === 'object') {
          Object.assign(doc, update.$set);
        }
        if (update.$inc && typeof update.$inc === 'object') {
          for (const [k, v] of Object.entries(update.$inc)) {
            doc[k] = Number(doc[k] ?? 0) + Number(v);
          }
        }
        doc.updatedAt = new Date();
        return wrapDoc(col, doc, omitFields);
      },
    };
  }

  return {
    stores,
    models: {
      UserModel: createMockModel(stores.users, ['passwordHash']),
      ShopModel: createMockModel(stores.shops),
      PlanModel: createMockModel(stores.plans),
      ShopSubscriptionModel: createMockModel(stores.subscriptions),
      PlatformSettingsModel: createMockModel(stores.settings),
      AuditLogModel: createMockModel(stores.auditLogs),
      EmployeeProfileModel: createMockModel(stores.employees),
      DeliveryRouteModel: createMockModel(stores.routes),
      CustomerModel: createMockModel(stores.customers),
      CustomerStatusHistoryModel: createMockModel(stores.customerStatusHistory),
      CustomerSubscriptionModel: createMockModel(stores.customerSubscriptions),
      CustomerSubscriptionRevisionModel: createMockModel(
        stores.customerSubscriptionRevisions
      ),
      ProductModel: createMockModel(stores.products),
      ProductPriceModel: createMockModel(stores.productPrices),
      DeliveryStopModel: createMockModel(stores.deliveryStops),
      DeliveryItemModel: createMockModel(stores.deliveryItems),
      DeliveryEventModel: createMockModel(stores.deliveryEvents),
      CustomerDeliveryExceptionModel: createMockModel(
        stores.customerDeliveryExceptions
      ),
      EmployeeLeaveModel: createMockModel(stores.employeeLeaves),
      TemporaryDeliveryAssignmentModel: createMockModel(
        stores.temporaryDeliveryAssignments
      ),
      ShopHolidayModel: createMockModel(stores.shopHolidays),
      BillingPeriodModel: createMockModel(stores.billingPeriods),
      CustomerAccountBalanceModel: createMockModel(stores.customerAccountBalances),
      CustomerLedgerEntryModel: createMockModel(stores.customerLedgerEntries),
      CustomerPaymentModel: createMockModel(stores.customerPayments),
      CustomerRefundModel: createMockModel(stores.customerRefunds),
      ExpenseModel: createMockModel(stores.expenses),
      FinancialAdjustmentModel: createMockModel(stores.financialAdjustments),
      FinancialAuditEventModel: createMockModel(stores.financialAuditEvents),
      InvoiceModel: createMockModel(stores.invoices),
      InvoiceDeliverySourceModel: createMockModel(stores.invoiceDeliverySources),
      InvoiceLineModel: createMockModel(stores.invoiceLines),
      PaymentAllocationModel: createMockModel(stores.paymentAllocations),
    },
  };
});

const {
  CustomerModel,
  CustomerLedgerEntryModel,
  InvoiceModel,
  FinancialAdjustmentModel,
  CustomerPaymentModel,
  PaymentAllocationModel,
  CustomerRefundModel,
  ExpenseModel,
  DeliveryItemModel,
  EmployeeProfileModel,
  ProductModel,
  CustomerSubscriptionModel,
} = models;

vi.mock('../src/models/User.ts', () => ({ UserModel: models.UserModel }));
vi.mock('../src/models/Shop.ts', () => ({ ShopModel: models.ShopModel }));
vi.mock('../src/models/Plan.ts', () => ({ PlanModel: models.PlanModel }));
vi.mock('../src/models/ShopSubscription.ts', () => ({
  ShopSubscriptionModel: models.ShopSubscriptionModel,
}));
vi.mock('../src/models/PlatformSettings.ts', () => ({
  PlatformSettingsModel: models.PlatformSettingsModel,
}));
vi.mock('../src/models/AuditLog.ts', () => ({ AuditLogModel: models.AuditLogModel }));
vi.mock('../src/models/EmployeeProfile.ts', () => ({
  EmployeeProfileModel: models.EmployeeProfileModel,
}));
vi.mock('../src/models/DeliveryRoute.ts', () => ({
  DeliveryRouteModel: models.DeliveryRouteModel,
}));
vi.mock('../src/models/Customer.ts', () => ({
  CustomerModel: models.CustomerModel,
}));
vi.mock('../src/models/CustomerStatusHistory.ts', () => ({
  CustomerStatusHistoryModel: models.CustomerStatusHistoryModel,
}));
vi.mock('../src/models/CustomerSubscription.ts', () => ({
  CustomerSubscriptionModel: models.CustomerSubscriptionModel,
}));
vi.mock('../src/models/CustomerSubscriptionRevision.ts', () => ({
  CustomerSubscriptionRevisionModel: models.CustomerSubscriptionRevisionModel,
}));
vi.mock('../src/models/Product.ts', () => ({ ProductModel: models.ProductModel }));
vi.mock('../src/models/ProductPrice.ts', () => ({
  ProductPriceModel: models.ProductPriceModel,
}));
vi.mock('../src/models/DeliveryStop.ts', () => ({
  DeliveryStopModel: models.DeliveryStopModel,
}));
vi.mock('../src/models/DeliveryItem.ts', () => ({
  DeliveryItemModel: models.DeliveryItemModel,
}));
vi.mock('../src/models/DeliveryEvent.ts', () => ({
  DeliveryEventModel: models.DeliveryEventModel,
}));
vi.mock('../src/models/CustomerDeliveryException.ts', () => ({
  CustomerDeliveryExceptionModel: models.CustomerDeliveryExceptionModel,
}));
vi.mock('../src/models/EmployeeLeave.ts', () => ({
  EmployeeLeaveModel: models.EmployeeLeaveModel,
}));
vi.mock('../src/models/TemporaryDeliveryAssignment.ts', () => ({
  TemporaryDeliveryAssignmentModel: models.TemporaryDeliveryAssignmentModel,
}));
vi.mock('../src/models/ShopHoliday.ts', () => ({
  ShopHolidayModel: models.ShopHolidayModel,
}));
vi.mock('../src/models/BillingPeriod.ts', () => ({
  BillingPeriodModel: models.BillingPeriodModel,
}));
vi.mock('../src/models/CustomerAccountBalance.ts', () => ({
  CustomerAccountBalanceModel: models.CustomerAccountBalanceModel,
}));
vi.mock('../src/models/CustomerLedgerEntry.ts', () => ({
  CustomerLedgerEntryModel: models.CustomerLedgerEntryModel,
}));
vi.mock('../src/models/CustomerPayment.ts', () => ({
  CustomerPaymentModel: models.CustomerPaymentModel,
}));
vi.mock('../src/models/CustomerRefund.ts', () => ({
  CustomerRefundModel: models.CustomerRefundModel,
}));
vi.mock('../src/models/Expense.ts', () => ({ ExpenseModel: models.ExpenseModel }));
vi.mock('../src/models/FinancialAdjustment.ts', () => ({
  FinancialAdjustmentModel: models.FinancialAdjustmentModel,
}));
vi.mock('../src/models/FinancialAuditEvent.ts', () => ({
  FinancialAuditEventModel: models.FinancialAuditEventModel,
}));
vi.mock('../src/models/Invoice.ts', () => ({ InvoiceModel: models.InvoiceModel }));
vi.mock('../src/models/InvoiceDeliverySource.ts', () => ({
  InvoiceDeliverySourceModel: models.InvoiceDeliverySourceModel,
}));
vi.mock('../src/models/InvoiceLine.ts', () => ({
  InvoiceLineModel: models.InvoiceLineModel,
}));
vi.mock('../src/models/PaymentAllocation.ts', () => ({
  PaymentAllocationModel: models.PaymentAllocationModel,
}));

import { getShopDashboard } from '../src/controllers/shopController.ts';
import { getInvoiceDetail, listInvoices } from '../src/services/billingService.ts';
import {
  computeAuthoritativeCustomerAccount,
  computeAuthoritativeCustomerAccountsForShop,
} from '../src/services/customerAccountService.ts';
import {
  getAdvancesReport,
  getBillingReport,
  getCollectionsReport,
  getFinanceDashboard,
  getOutstandingDuesReport,
} from '../src/services/financeReportService.ts';
import { runFinancialReconciliationReport } from '../src/services/financialReconciliationService.ts';
import { listPayments } from '../src/services/paymentService.ts';
import {
  ApiClientError,
  apiRequest,
  clearInFlightApiRequests,
} from '../../src/services/apiClient.ts';

function oid() {
  return new mongoose.Types.ObjectId();
}

function seedMultiCustomerScenario(customerCount: number) {
  const shopA = oid();
  const shopB = oid();
  const ownerId = oid();
  const planId = oid();

  stores.shops.push(
    {
      _id: shopA,
      shopCode: 'SHP001',
      shopName: 'Kamdhenu Fresh Dairy',
      status: 'ACTIVE',
      city: 'Pune',
      state: 'Maharashtra',
    },
    {
      _id: shopB,
      shopCode: 'SHP002',
      shopName: 'Other Dairy Tenant',
      status: 'ACTIVE',
      city: 'Mumbai',
      state: 'Maharashtra',
    }
  );

  stores.plans.push({
    _id: planId,
    planCode: 'PRO',
    planName: 'Pro Plan',
    customerLimit: 500,
    employeeLimit: 25,
    isActive: true,
  });

  stores.subscriptions.push({
    _id: oid(),
    shopId: shopA,
    planId,
    status: 'ACTIVE',
    customerLimitSnapshot: 500,
    employeeLimitSnapshot: 25,
    startDate: new Date('2025-01-01T00:00:00Z'),
    endDate: new Date('2027-01-01T00:00:00Z'),
  });

  stores.settings.push({
    _id: oid(),
    singletonKey: 'GLOBAL',
    gracePeriodDays: 7,
    supportEmail: 'support@dailydoodh.in',
    supportMobile: '9999999999',
  });

  stores.employees.push(
    { _id: oid(), shopId: shopA, employeeCode: 'EMP001', fullName: 'Raju', status: 'ACTIVE' },
    { _id: oid(), shopId: shopA, employeeCode: 'EMP002', fullName: 'Mohan', status: 'INACTIVE' }
  );
  stores.products.push({
    _id: oid(),
    shopId: shopA,
    productCode: 'PRD001',
    name: 'Buffalo Milk',
    status: 'ACTIVE',
  });
  stores.routes.push({
    _id: oid(),
    shopId: shopA,
    routeCode: 'RT001',
    routeName: 'Kothrud',
    status: 'ACTIVE',
  });

  const customerIds: mongoose.Types.ObjectId[] = [];
  const invoiceIds: mongoose.Types.ObjectId[] = [];

  for (let i = 0; i < customerCount; i += 1) {
    const cid = oid();
    customerIds.push(cid);

    const hasOpeningDue = i % 3 === 0;
    const hasOpeningAdvance = i % 3 === 1;
    const openingType = hasOpeningDue
      ? 'DUE'
      : hasOpeningAdvance
      ? 'ADVANCE'
      : 'NONE';
    const openingPaise = hasOpeningDue ? 25000 : hasOpeningAdvance ? 40000 : 0;
    const openingConsumed = openingType !== 'NONE';

    stores.customers.push({
      _id: cid,
      shopId: shopA,
      customerCode: `CUS${String(i + 1).padStart(3, '0')}`,
      fullName: `Customer ${i + 1}`,
      mobile: `9800000${String(i).padStart(3, '0')}`,
      status: i === customerCount - 1 ? 'PAUSED' : 'ACTIVE',
      assignedEmployeeId: i % 2 === 0 ? stores.employees[0]._id : null,
      openingBalanceType: openingType,
      openingBalancePaise: openingPaise,
      openingBalanceConsumed: openingConsumed,
      openingBalanceAsOfDate: openingConsumed ? '2026-01-01' : null,
    });

    const invId = oid();
    invoiceIds.push(invId);
    const invTotal = 150000 + i * 1000;
    const invNum = `INV-202602-${String(i + 1).padStart(4, '0')}`;
    const isVoided = i % 5 === 4;

    stores.invoices.push({
      _id: invId,
      shopId: shopA,
      customerId: cid,
      billingPeriodId: oid(),
      billingMonth: '2026-02',
      invoiceNumber: invNum,
      invoiceType: 'REGULAR_MONTHLY',
      invoiceStatus: isVoided ? 'VOIDED' : 'POSTED',
      issueDate: '2026-03-01',
      dueDate: '2026-03-08',
      deliverySubtotalPaise: invTotal,
      additionalChargePaise: 0,
      discountPaise: 0,
      invoiceTotalPaise: invTotal,
      previousOutstandingSnapshotPaise: 0,
      availableAdvanceSnapshotPaise: 0,
      projectedAdvanceAppliedPaise: 0,
      projectedPayableAfterAdvancePaise: invTotal,
      paymentStatus: 'UNPAID',
      shopSnapshot: {
        shopName: 'Kamdhenu Fresh Dairy',
        shopCode: 'SHP001',
        heavyMetadataBlob: 'X'.repeat(2048),
      },
      customerSnapshot: {
        customerCode: `CUS${String(i + 1).padStart(3, '0')}`,
        fullName: `Customer ${i + 1}`,
        mobile: `9800000${String(i).padStart(3, '0')}`,
        addressLine1: 'Line 1',
      },
      createdAt: new Date(`2026-03-01T10:00:${String(i).padStart(2, '0')}Z`),
    });

    if (openingType === 'DUE') {
      stores.customerLedgerEntries.push({
        _id: oid(),
        shopId: shopA,
        customerId: cid,
        entryNumber: `LED-OBD-${i}`,
        businessDate: '2026-01-01',
        entryType: 'OPENING_DUE',
        direction: 'DEBIT',
        amountPaise: openingPaise,
        sourceType: 'OPENING_BALANCE',
        sourceId: cid,
        createdAt: new Date('2026-01-01T01:00:00Z'),
      });
    } else if (openingType === 'ADVANCE') {
      stores.customerLedgerEntries.push({
        _id: oid(),
        shopId: shopA,
        customerId: cid,
        entryNumber: `LED-OBA-${i}`,
        businessDate: '2026-01-01',
        entryType: 'OPENING_ADVANCE',
        direction: 'CREDIT',
        amountPaise: openingPaise,
        sourceType: 'OPENING_BALANCE',
        sourceId: cid,
        createdAt: new Date('2026-01-01T01:00:00Z'),
      });
    }

    stores.customerLedgerEntries.push({
      _id: oid(),
      shopId: shopA,
      customerId: cid,
      entryNumber: `LED-INV-${i}`,
      businessDate: '2026-03-01',
      entryType: 'INVOICE_POSTED',
      direction: 'DEBIT',
      amountPaise: invTotal,
      sourceType: 'INVOICE',
      sourceId: invId,
      createdAt: new Date('2026-03-01T10:00:00Z'),
    });

    if (isVoided) {
      stores.customerLedgerEntries.push({
        _id: oid(),
        shopId: shopA,
        customerId: cid,
        entryNumber: `LED-VOID-${i}`,
        businessDate: '2026-03-02',
        entryType: 'INVOICE_REVERSAL',
        direction: 'CREDIT',
        amountPaise: invTotal,
        sourceType: 'INVOICE',
        sourceId: invId,
        createdAt: new Date('2026-03-02T10:00:00Z'),
      });
    }

    const payId = oid();
    const payAmt = i % 2 === 0 ? 100000 : 220000;
    const isReversed = i === 2;

    stores.customerPayments.push({
      _id: payId,
      shopId: shopA,
      customerId: cid,
      paymentNumber: `PAY-${String(i + 1).padStart(4, '0')}`,
      amountPaise: payAmt,
      currency: 'INR',
      paymentDate: '2026-03-05',
      paymentMethod: i % 2 === 0 ? 'CASH' : 'UPI',
      paymentStatus: isReversed ? 'REVERSED' : 'POSTED',
      collectedByUserId: ownerId,
      recordedByUserId: ownerId,
      shopSnapshot: { shopName: 'Kamdhenu Fresh Dairy', largeLogo: 'Z'.repeat(1024) },
      customerSnapshot: { fullName: `Customer ${i + 1}` },
      receiptSnapshot: { footer: 'Thank you' },
      createdAt: new Date('2026-03-05T10:00:00Z'),
    });

    stores.customerLedgerEntries.push({
      _id: oid(),
      shopId: shopA,
      customerId: cid,
      entryNumber: `LED-PAY-${i}`,
      businessDate: '2026-03-05',
      entryType: 'PAYMENT_RECEIVED',
      direction: 'CREDIT',
      amountPaise: payAmt,
      sourceType: 'PAYMENT',
      sourceId: payId,
      createdAt: new Date('2026-03-05T10:00:00Z'),
    });

    if (isReversed) {
      stores.customerLedgerEntries.push({
        _id: oid(),
        shopId: shopA,
        customerId: cid,
        entryNumber: `LED-REV-${i}`,
        businessDate: '2026-03-06',
        entryType: 'PAYMENT_REVERSAL',
        direction: 'DEBIT',
        amountPaise: payAmt,
        sourceType: 'PAYMENT',
        sourceId: payId,
        createdAt: new Date('2026-03-06T10:00:00Z'),
      });
    } else if (!isVoided) {
      const allocAmt = Math.min(payAmt, invTotal);
      stores.paymentAllocations.push({
        _id: oid(),
        shopId: shopA,
        customerId: cid,
        creditSourceType: 'PAYMENT',
        creditSourceId: payId,
        targetType: 'INVOICE',
        targetId: invId,
        allocatedAmountPaise: allocAmt,
        allocationStatus: 'ACTIVE',
      });
    }

    if (i === 1) {
      const refId = oid();
      stores.customerRefunds.push({
        _id: refId,
        shopId: shopA,
        customerId: cid,
        refundNumber: 'REF-0001',
        refundDate: '2026-03-07',
        refundMethod: 'UPI',
        sourceCreditType: 'PAYMENT',
        sourceCreditId: payId,
        amountPaise: 5000,
        shopSnapshot: { shopName: 'Kamdhenu Fresh Dairy' },
        customerSnapshot: { fullName: 'Customer 2' },
        createdAt: new Date('2026-03-07T10:00:00Z'),
      });
      stores.customerLedgerEntries.push({
        _id: oid(),
        shopId: shopA,
        customerId: cid,
        entryNumber: 'LED-REF-1',
        businessDate: '2026-03-07',
        entryType: 'CUSTOMER_REFUND',
        direction: 'DEBIT',
        amountPaise: 5000,
        sourceType: 'REFUND',
        sourceId: refId,
        createdAt: new Date('2026-03-07T10:00:00Z'),
      });
    }

    if (i === 3) {
      const adjId = oid();
      stores.financialAdjustments.push({
        _id: adjId,
        shopId: shopA,
        customerId: cid,
        adjustmentNumber: 'ADJ-0001',
        adjustmentKind: 'MANUAL_DEBIT_CHARGE',
        direction: 'DEBIT',
        status: 'POSTED',
        businessDate: '2026-03-06',
        amountPaise: 12000,
        reason: 'Bottle deposit',
        createdAt: new Date('2026-03-06T12:00:00Z'),
      });
      stores.customerLedgerEntries.push({
        _id: oid(),
        shopId: shopA,
        customerId: cid,
        entryNumber: 'LED-ADJ-3',
        businessDate: '2026-03-06',
        entryType: 'DEBIT_ADJUSTMENT',
        direction: 'DEBIT',
        amountPaise: 12000,
        sourceType: 'ADJUSTMENT',
        sourceId: adjId,
        createdAt: new Date('2026-03-06T12:00:00Z'),
      });
    }
  }

  // Tenant B records that must NEVER leak into Shop A queries
  const custB = oid();
  stores.customers.push({
    _id: custB,
    shopId: shopB,
    customerCode: 'CUS999',
    fullName: 'Secret Tenant B Customer',
    mobile: '9111111111',
    status: 'ACTIVE',
    openingBalanceType: 'DUE',
    openingBalancePaise: 999900,
    openingBalanceConsumed: false,
  });
  stores.invoices.push({
    _id: oid(),
    shopId: shopB,
    customerId: custB,
    billingPeriodId: oid(),
    billingMonth: '2026-02',
    invoiceNumber: 'INV-SHOPB-0001',
    invoiceType: 'REGULAR_MONTHLY',
    invoiceStatus: 'POSTED',
    issueDate: '2026-03-01',
    dueDate: '2026-03-08',
    invoiceTotalPaise: 999900,
    paymentStatus: 'UNPAID',
    shopSnapshot: { shopName: 'Other Dairy Tenant' },
    customerSnapshot: { customerCode: 'CUS999', fullName: 'Secret Tenant B Customer', mobile: '9111111111' },
  });

  return { shopA, shopB, ownerId, customerIds, invoiceIds };
}

describe('Phase 8.4.4 — Database Performance, Query Scaling & Frontend Hardening', () => {
  beforeEach(() => {
    for (const arr of Object.values(stores)) {
      arr.length = 0;
    }
    clearInFlightApiRequests();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('1. batched computeAuthoritativeCustomerAccountsForShop matches single-customer computeAuthoritativeCustomerAccount 100% across all edge cases', async () => {
    const { shopA, customerIds } = seedMultiCustomerScenario(15);

    const batched = await computeAuthoritativeCustomerAccountsForShop(shopA);
    expect(batched.size).toBe(15);

    for (const cid of customerIds) {
      const single = await computeAuthoritativeCustomerAccount(shopA, cid);
      const fromBatch = batched.get(String(cid));
      expect(fromBatch).toBeDefined();
      expect(fromBatch).toEqual(single);
      expect(fromBatch!.invariantsSatisfied).toBe(true);
    }
  });

  it('2. eliminates N+1 database queries across 15+ customers in reports, finance dashboard, and reconciliation', async () => {
    const { shopA } = seedMultiCustomerScenario(15);

    const findSpies = [
      vi.spyOn(CustomerModel, 'find'),
      vi.spyOn(CustomerLedgerEntryModel, 'find'),
      vi.spyOn(InvoiceModel, 'find'),
      vi.spyOn(FinancialAdjustmentModel, 'find'),
      vi.spyOn(CustomerPaymentModel, 'find'),
      vi.spyOn(PaymentAllocationModel, 'find'),
      vi.spyOn(CustomerRefundModel, 'find'),
      vi.spyOn(ExpenseModel, 'find'),
      vi.spyOn(DeliveryItemModel, 'find'),
    ];
    const countSpy = vi.spyOn(DeliveryItemModel, 'countDocuments');

    const duesReport = await getOutstandingDuesReport(shopA);
    const duesCalls = findSpies.reduce((sum, s) => sum + s.mock.calls.length, 0);
    expect(duesReport.items.length).toBeGreaterThan(0);
    expect(duesCalls).toBeLessThanOrEqual(9); // O(1) constant vs 7*15 + 1 = 106

    const expectedSnaps = Array.from(
      (await computeAuthoritativeCustomerAccountsForShop(shopA)).values()
    );
    const expectedNetDues = expectedSnaps.reduce(
      (s, snap) => (snap.netBalancePaise > 0 ? s + snap.netBalancePaise : s),
      0
    );
    const expectedNetAdvances = expectedSnaps.reduce(
      (s, snap) => (snap.netBalancePaise < 0 ? s + Math.abs(snap.netBalancePaise) : s),
      0
    );
    const expectedUnappliedAdvance = expectedSnaps.reduce(
      (s, snap) => s + snap.unappliedAdvancePaise,
      0
    );

    findSpies.forEach((s) => s.mockClear());
    const advancesReport = await getAdvancesReport(shopA);
    const advancesCalls = findSpies.reduce((sum, s) => sum + s.mock.calls.length, 0);
    expect(advancesReport.items.length).toBeGreaterThan(0);
    expect(advancesReport.totalAdvanceBalancePaise).toBe(expectedUnappliedAdvance);
    expect(advancesCalls).toBeLessThanOrEqual(9);

    findSpies.forEach((s) => s.mockClear());
    countSpy.mockClear();
    const financeDash = await getFinanceDashboard(shopA, '2026-03');
    const dashCalls =
      findSpies.reduce((sum, s) => sum + s.mock.calls.length, 0) +
      countSpy.mock.calls.length;
    expect(financeDash.metrics.totalCustomerOutstandingDuesPaise).toBe(
      expectedNetDues
    );
    expect(financeDash.metrics.totalCustomerAdvanceCreditsPaise).toBe(
      expectedNetAdvances
    );
    expect(dashCalls).toBeLessThanOrEqual(13); // O(1) constant 13 vs 7*15 + 9 = 114

    findSpies.forEach((s) => s.mockClear());
    const recon = await runFinancialReconciliationReport(shopA);
    const reconCalls = findSpies.reduce((sum, s) => sum + s.mock.calls.length, 0);
    expect(recon.summary.customersChecked).toBe(15);
    expect(reconCalls).toBeLessThanOrEqual(9); // 0 per-customer queries
  });

  it('3. omits heavy shopSnapshot/receiptSnapshot in list/report responses, preserves detail snapshots, paginates invoices at DB level, and enforces tenant isolation', async () => {
    const { shopA, invoiceIds } = seedMultiCustomerScenario(15);

    const listRes = await listInvoices({
      shopId: shopA,
      page: 2,
      limit: 4,
      includeAllItems: false,
    });
    expect(listRes.items.length).toBe(4);
    expect(listRes.pagination.total).toBe(15);
    expect(listRes.pagination.totalPages).toBe(4);
    for (const row of listRes.items) {
      const rec = row as Record<string, unknown>;
      expect(String(rec.invoiceNumber ?? '')).not.toContain('SHOPB');
      expect(rec.shopSnapshot).toBeUndefined();
    }

    // Invoice detail still includes full shopSnapshot for print/PDF
    const detail = await getInvoiceDetail(shopA, String(invoiceIds[0]));
    expect((detail.invoice as Record<string, unknown>).shopSnapshot).toBeDefined();

    const billingReport = await getBillingReport(shopA, '2026-02');
    expect(billingReport.items.length).toBe(15);
    for (const inv of billingReport.items) {
      expect((inv as Record<string, unknown>).shopSnapshot).toBeUndefined();
    }

    const collectionsReport = await getCollectionsReport({
      shopId: shopA,
      fromDate: '2026-03-01',
      toDate: '2026-03-31',
    });
    expect(collectionsReport.items.length).toBe(14);
    for (const p of collectionsReport.items) {
      expect((p as Record<string, unknown>).shopSnapshot).toBeUndefined();
      expect((p as Record<string, unknown>).customerSnapshot).toBeUndefined();
      expect((p as Record<string, unknown>).receiptSnapshot).toBeUndefined();
    }

    const paymentsList = await listPayments({ shopId: shopA, page: 1, limit: 10 });
    expect(paymentsList.items.length).toBe(10);
    for (const p of paymentsList.items) {
      expect((p as Record<string, unknown>).shopSnapshot).toBeUndefined();
      expect((p as Record<string, unknown>).receiptSnapshot).toBeUndefined();
    }
  });

  it('4. consolidates getShopDashboard queries while preserving exact customer/employee/product/subscription counts', async () => {
    const { shopA } = seedMultiCustomerScenario(6);

    const custFindSpy = vi.spyOn(CustomerModel, 'find');
    const custCountSpy = vi.spyOn(CustomerModel, 'countDocuments');
    const empFindSpy = vi.spyOn(EmployeeProfileModel, 'find');
    const empCountSpy = vi.spyOn(EmployeeProfileModel, 'countDocuments');
    const prodFindSpy = vi.spyOn(ProductModel, 'find');
    const prodCountSpy = vi.spyOn(ProductModel, 'countDocuments');
    const subFindSpy = vi.spyOn(CustomerSubscriptionModel, 'find');

    const req = {
      tenantShopId: shopA,
      auth: {
        shop: stores.shops[0],
      },
      subscriptionState: {
        effectiveStatus: 'ACTIVE',
        canMutateBusinessData: true,
        isReadOnly: false,
      },
    } as unknown as Parameters<typeof getShopDashboard>[0];

    let statusCode = 200;
    let body: Record<string, unknown> = {};
    const res = {
      status(code: number) {
        statusCode = code;
        return this;
      },
      json(payload: Record<string, unknown>) {
        body = payload;
        return this;
      },
    } as unknown as Parameters<typeof getShopDashboard>[1];

    await getShopDashboard(req, res);

    expect(statusCode).toBe(200);
    expect(body.success).toBe(true);
    const data = body.data as Record<string, unknown>;
    const stats = data.stats as Record<string, number>;
    expect(stats.totalRegisteredCustomers).toBe(6);
    expect(stats.activeCustomers).toBe(5);
    expect(stats.pausedCustomers).toBe(1);
    expect(stats.activeEmployees).toBe(1);
    expect(stats.inactiveEmployees).toBe(1);
    expect(stats.activeDeliveryRoutes).toBe(1);

    // Consolidated into single find() per collection instead of redundant countDocuments()
    expect(custCountSpy).not.toHaveBeenCalled();
    expect(empCountSpy).not.toHaveBeenCalled();
    expect(prodCountSpy).not.toHaveBeenCalled();
    expect(empFindSpy.mock.calls.length).toBeLessThanOrEqual(3);
    expect(prodFindSpy.mock.calls.length).toBeLessThanOrEqual(2);
    expect(custFindSpy.mock.calls.length).toBeLessThanOrEqual(4);
    expect(subFindSpy.mock.calls.length).toBeLessThanOrEqual(3);
  });

  it('5. apiClient deduplicates concurrent GETs, retries GET once on cold-start 503, NEVER retries POST mutations, and enforces request timeouts', async () => {
    // 5a. Concurrent identical GETs share 1 fetch()
    let getFetchCount = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        getFetchCount += 1;
        await new Promise((r) => setTimeout(r, 15));
        return new Response(JSON.stringify({ success: true, data: { ok: true } }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      })
    );

    const [r1, r2] = await Promise.all([
      apiRequest<{ ok: boolean }>('/api/shop/billing/summary?month=2026-03'),
      apiRequest<{ ok: boolean }>('/api/shop/billing/summary?month=2026-03'),
    ]);
    expect(getFetchCount).toBe(1);
    expect(r1.data.ok).toBe(true);
    expect(r2.data.ok).toBe(true);

    // 5b. Safe GET retries once on transient 503 gateway cold start
    let retryAttempt = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        retryAttempt += 1;
        if (retryAttempt === 1) {
          return new Response('Service Unavailable', {
            status: 503,
            headers: { 'content-type': 'text/plain' },
          });
        }
        return new Response(JSON.stringify({ success: true, data: { recovered: true } }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      })
    );

    const recovered = await apiRequest<{ recovered: boolean }>('/api/ready');
    expect(retryAttempt).toBe(2);
    expect(recovered.data.recovered).toBe(true);

    // 5c. Non-idempotent POST NEVER retries automatically on 503 or network failure
    let postAttempts = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        postAttempts += 1;
        return new Response(
          JSON.stringify({
            success: false,
            error: { code: 'GATEWAY_TIMEOUT', message: 'Upstream 503' },
          }),
          {
            status: 503,
            headers: { 'content-type': 'application/json' },
          }
        );
      })
    );

    await expect(
      apiRequest('/api/shop/payments', {
        method: 'POST',
        body: JSON.stringify({ amountPaise: 50000 }),
      })
    ).rejects.toBeInstanceOf(ApiClientError);
    expect(postAttempts).toBe(1);

    // 5d. Request exceeding timeoutMs aborts cleanly with REQUEST_TIMEOUT
    vi.stubGlobal(
      'fetch',
      vi.fn(
        (_input: RequestInfo | URL, init?: RequestInit) =>
          new Promise<Response>((_resolve, reject) => {
            init?.signal?.addEventListener('abort', () => {
              reject(new DOMException('The operation was aborted.', 'AbortError'));
            });
          })
      )
    );

    await expect(
      apiRequest('/api/shop/customers', {
        method: 'POST',
        body: JSON.stringify({ fullName: 'Test' }),
        timeoutMs: 25,
      })
    ).rejects.toMatchObject({
      statusCode: 504,
      code: 'REQUEST_TIMEOUT',
    });
  });
});
