import fs from 'node:fs';
import path from 'node:path';
import mongoose, { type ClientSession } from 'mongoose';
import { beforeEach, describe, expect, it, vi } from 'vitest';

interface AnyDoc extends Record<string, unknown> {
  _id: mongoose.Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
}

const { stores, models, sessionTracker } = vi.hoisted(() => {
  const stores = {
    customers: [] as AnyDoc[],
    customerAccountBalances: [] as AnyDoc[],
    customerLedgerEntries: [] as AnyDoc[],
    customerPayments: [] as AnyDoc[],
    customerRefunds: [] as AnyDoc[],
    deliveryItems: [] as AnyDoc[],
    financialAdjustments: [] as AnyDoc[],
    financialAuditEvents: [] as AnyDoc[],
    invoices: [] as AnyDoc[],
    invoiceDeliverySources: [] as AnyDoc[],
    invoiceLines: [] as AnyDoc[],
    paymentAllocations: [] as AnyDoc[],
  };

  const sessionTracker = {
    activeCount: 0,
    maxConcurrent: 0,
    totalSessionQueries: 0,
    simulateDelayMs: 0,
    recordedCustomerIdBatchSizes: [] as number[],
  };

  function getPathValue(doc: Record<string, unknown>, pathKey: string): unknown {
    if (!pathKey.includes('.')) return doc[pathKey];
    const parts = pathKey.split('.');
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
      if ('$in' in obj || '$ne' in obj) {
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
      if (!matchesCondition(getPathValue(doc, key), cond)) return false;
    }
    return true;
  }

  function makeQuery(col: AnyDoc[], filter: Record<string, unknown>, single: boolean) {
    const docs = col.filter((d) => matchesFilter(d, filter));
    if (
      filter.customerId &&
      typeof filter.customerId === 'object' &&
      '$in' in filter.customerId &&
      Array.isArray((filter.customerId as { $in: unknown[] }).$in)
    ) {
      sessionTracker.recordedCustomerIdBatchSizes.push(
        (filter.customerId as { $in: unknown[] }).$in.length
      );
    }

    let result = [...docs];
    let selectFields: string[] | null = null;
    let boundSession: unknown = null;

    const q = {
      select(sel: string) {
        selectFields = sel
          .split(/\s+/)
          .filter((t) => Boolean(t) && !t.startsWith('-') && !t.startsWith('+'));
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
      session(s: unknown) {
        boundSession = s ?? null;
        return q;
      },
      lean() {
        return q;
      },
      then(resolve: (val: unknown) => void, reject?: (err: unknown) => void) {
        const executeAsync = async () => {
          if (boundSession) {
            sessionTracker.totalSessionQueries += 1;
            sessionTracker.activeCount += 1;
            if (sessionTracker.activeCount > sessionTracker.maxConcurrent) {
              sessionTracker.maxConcurrent = sessionTracker.activeCount;
            }
          }
          try {
            if (boundSession && sessionTracker.simulateDelayMs > 0) {
              await new Promise((r) => setTimeout(r, sessionTracker.simulateDelayMs));
            }
            const mapped = result.map((d) => {
              let copy: AnyDoc = { ...d };
              if (selectFields && selectFields.length > 0) {
                const picked: AnyDoc = { _id: copy._id };
                for (const f of selectFields) {
                  if (f in copy) picked[f] = copy[f];
                }
                copy = picked;
              }
              return copy;
            });
            return single ? mapped[0] ?? null : mapped;
          } finally {
            if (boundSession) {
              sessionTracker.activeCount -= 1;
            }
          }
        };

        executeAsync().then(resolve, reject);
      },
    };
    return q;
  }

  function createMockModel(col: AnyDoc[]) {
    return {
      find(filter: Record<string, unknown> = {}) {
        return makeQuery(col, filter, false);
      },
      findOne(filter: Record<string, unknown> = {}) {
        return makeQuery(col, filter, true);
      },
    };
  }

  return {
    stores,
    sessionTracker,
    models: {
      CustomerModel: createMockModel(stores.customers),
      CustomerAccountBalanceModel: createMockModel(stores.customerAccountBalances),
      CustomerLedgerEntryModel: createMockModel(stores.customerLedgerEntries),
      CustomerPaymentModel: createMockModel(stores.customerPayments),
      CustomerRefundModel: createMockModel(stores.customerRefunds),
      DeliveryItemModel: createMockModel(stores.deliveryItems),
      FinancialAdjustmentModel: createMockModel(stores.financialAdjustments),
      FinancialAuditEventModel: createMockModel(stores.financialAuditEvents),
      InvoiceModel: createMockModel(stores.invoices),
      InvoiceDeliverySourceModel: createMockModel(stores.invoiceDeliverySources),
      InvoiceLineModel: createMockModel(stores.invoiceLines),
      PaymentAllocationModel: createMockModel(stores.paymentAllocations),
    },
  };
});

vi.mock('../src/models/Customer.ts', () => ({ CustomerModel: models.CustomerModel }));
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
vi.mock('../src/models/DeliveryItem.ts', () => ({
  DeliveryItemModel: models.DeliveryItemModel,
}));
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

import {
  computeAuthoritativeCustomerAccount,
  computeAuthoritativeCustomerAccountFromRecords,
  computeAuthoritativeCustomerAccountsForShop,
} from '../src/services/customerAccountService.ts';
import { runFinancialReconciliationReport } from '../src/services/financialReconciliationService.ts';
import {
  ApiClientError,
  apiRequest,
  clearInFlightApiRequests,
  resetApiClientSessionState,
  setUnauthorizedHandler,
} from '../../src/services/apiClient.ts';
import {
  importWithChunkRecovery,
  isChunkLoadError,
  triggerGuardedChunkReload,
} from '../../src/utils/lazyChunkRecovery.ts';

function oid() {
  return new mongoose.Types.ObjectId();
}

describe('Phase 8.4.5 — Financial Safety, API Session Isolation & PWA Hardening', () => {
  beforeEach(() => {
    for (const arr of Object.values(stores)) {
      arr.length = 0;
    }
    sessionTracker.activeCount = 0;
    sessionTracker.maxConcurrent = 0;
    sessionTracker.totalSessionQueries = 0;
    sessionTracker.simulateDelayMs = 0;
    sessionTracker.recordedCustomerIdBatchSizes = [];
    resetApiClientSessionState();
    setUnauthorizedHandler(null);
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('1. handles >250 customers in bounded chunks with exact parity, ignores REVERSED allocations, and prevents cross-shop leakage', async () => {
    const shopA = oid();
    const shopB = oid();
    const customerIds: mongoose.Types.ObjectId[] = [];

    for (let i = 0; i < 260; i += 1) {
      const custId = oid();
      customerIds.push(custId);
      stores.customers.push({
        _id: custId,
        shopId: shopA,
        customerCode: `C-${String(i + 1).padStart(4, '0')}`,
        fullName: `Customer ${i + 1}`,
        openingBalanceType: i % 5 === 0 ? 'DUE' : 'NONE',
        openingBalancePaise: i % 5 === 0 ? 15000 : 0,
        openingBalanceConsumed: i % 5 === 0,
        openingBalanceAsOfDate: '2026-01-01',
      });

      if (i % 5 === 0) {
        stores.customerLedgerEntries.push({
          _id: oid(),
          shopId: shopA,
          customerId: custId,
          entryNumber: `LED-OP-${i}`,
          sourceType: 'OPENING_BALANCE',
          sourceId: custId,
          entryType: 'OPENING_DUE',
          direction: 'DEBIT',
          amountPaise: 15000,
          businessDate: '2026-01-01',
          postedAt: new Date('2026-01-01T01:00:00Z'),
        });
      }

      // Posted invoice + Voided invoice + Active/Reversed allocations + Refunds + Adjustments
      const postedInvId = oid();
      const voidInvId = oid();
      stores.invoices.push(
        {
          _id: postedInvId,
          shopId: shopA,
          customerId: custId,
          invoiceNumber: `INV-${i + 1}`,
          billingMonth: '2026-02',
          invoiceType: 'MONTHLY_CYCLE',
          invoiceStatus: 'POSTED',
          issueDate: '2026-03-01',
          dueDate: '2026-03-08',
          invoiceTotalPaise: 100000,
          postedAt: new Date('2026-03-01T02:00:00Z'),
        },
        {
          _id: voidInvId,
          shopId: shopA,
          customerId: custId,
          invoiceNumber: `INV-VOID-${i + 1}`,
          billingMonth: '2026-02',
          invoiceType: 'SUPPLEMENTAL',
          invoiceStatus: 'VOID',
          issueDate: '2026-03-02',
          dueDate: '2026-03-09',
          invoiceTotalPaise: 50000,
          postedAt: new Date('2026-03-02T02:00:00Z'),
        }
      );

      stores.customerLedgerEntries.push(
        {
          _id: oid(),
          shopId: shopA,
          customerId: custId,
          entryNumber: `LED-INV-${i}`,
          sourceType: 'INVOICE',
          sourceId: postedInvId,
          entryType: 'INVOICE_POSTED',
          direction: 'DEBIT',
          amountPaise: 100000,
          businessDate: '2026-03-01',
          postedAt: new Date('2026-03-01T02:00:00Z'),
        },
        {
          _id: oid(),
          shopId: shopA,
          customerId: custId,
          entryNumber: `LED-VOID1-${i}`,
          sourceType: 'INVOICE',
          sourceId: voidInvId,
          entryType: 'INVOICE_POSTED',
          direction: 'DEBIT',
          amountPaise: 50000,
          businessDate: '2026-03-02',
          postedAt: new Date('2026-03-02T02:00:00Z'),
        },
        {
          _id: oid(),
          shopId: shopA,
          customerId: custId,
          entryNumber: `LED-VOID2-${i}`,
          sourceType: 'INVOICE',
          sourceId: voidInvId,
          entryType: 'INVOICE_REVERSAL',
          direction: 'CREDIT',
          amountPaise: 50000,
          businessDate: '2026-03-02',
          postedAt: new Date('2026-03-02T03:00:00Z'),
        }
      );

      if (i % 2 === 0) {
        const payId = oid();
        stores.customerPayments.push({
          _id: payId,
          shopId: shopA,
          customerId: custId,
          paymentNumber: `RCPT-${i + 1}`,
          paymentDate: '2026-03-05',
          amountPaise: 120000,
          paymentStatus: 'POSTED',
          createdAt: new Date('2026-03-05T04:00:00Z'),
        });
        stores.customerLedgerEntries.push({
          _id: oid(),
          shopId: shopA,
          customerId: custId,
          entryNumber: `LED-PAY-${i}`,
          sourceType: 'PAYMENT',
          sourceId: payId,
          entryType: 'PAYMENT_RECEIVED',
          direction: 'CREDIT',
          amountPaise: 120000,
          businessDate: '2026-03-05',
          postedAt: new Date('2026-03-05T04:00:00Z'),
        });
        stores.paymentAllocations.push(
          {
            _id: oid(),
            shopId: shopA,
            customerId: custId,
            creditSourceType: 'PAYMENT',
            creditSourceId: payId,
            targetType: 'INVOICE',
            targetId: postedInvId,
            allocatedAmountPaise: 100000,
            allocationStatus: 'ACTIVE',
          },
          {
            _id: oid(),
            shopId: shopA,
            customerId: custId,
            creditSourceType: 'PAYMENT',
            creditSourceId: payId,
            targetType: 'INVOICE',
            targetId: postedInvId,
            allocatedAmountPaise: 15000,
            allocationStatus: 'REVERSED',
          }
        );

        if (i % 10 === 0) {
          const revPayId = oid();
          stores.customerPayments.push({
            _id: revPayId,
            shopId: shopA,
            customerId: custId,
            paymentNumber: `RCPT-REV-${i + 1}`,
            paymentDate: '2026-03-06',
            amountPaise: 30000,
            paymentStatus: 'REVERSED',
            createdAt: new Date('2026-03-06T04:00:00Z'),
          });
          stores.customerLedgerEntries.push(
            {
              _id: oid(),
              shopId: shopA,
              customerId: custId,
              entryNumber: `LED-RP1-${i}`,
              sourceType: 'PAYMENT',
              sourceId: revPayId,
              entryType: 'PAYMENT_RECEIVED',
              direction: 'CREDIT',
              amountPaise: 30000,
              businessDate: '2026-03-06',
              postedAt: new Date('2026-03-06T04:00:00Z'),
            },
            {
              _id: oid(),
              shopId: shopA,
              customerId: custId,
              entryNumber: `LED-RP2-${i}`,
              sourceType: 'PAYMENT',
              sourceId: revPayId,
              entryType: 'PAYMENT_REVERSAL',
              direction: 'DEBIT',
              amountPaise: 30000,
              businessDate: '2026-03-06',
              postedAt: new Date('2026-03-06T05:00:00Z'),
            }
          );

          const refundId = oid();
          stores.customerRefunds.push({
            _id: refundId,
            shopId: shopA,
            customerId: custId,
            refundNumber: `REF-${i}`,
            sourceCreditType: 'PAYMENT',
            sourceCreditId: payId,
            amountPaise: 5000,
          });
          stores.customerLedgerEntries.push({
            _id: oid(),
            shopId: shopA,
            customerId: custId,
            entryNumber: `LED-REF-${i}`,
            sourceType: 'REFUND',
            sourceId: refundId,
            entryType: 'CUSTOMER_REFUND',
            direction: 'DEBIT',
            amountPaise: 5000,
            businessDate: '2026-03-07',
            postedAt: new Date('2026-03-07T04:00:00Z'),
          });
        }
      }
    }

    // Seed cross-shop data in shopB to verify zero cross-shop leakage
    const shopBCustId = oid();
    stores.customers.push({
      _id: shopBCustId,
      shopId: shopB,
      customerCode: 'C-OTHER',
      fullName: 'Shop B Customer',
      openingBalanceType: 'NONE',
      openingBalancePaise: 0,
      openingBalanceConsumed: false,
    });
    stores.invoices.push({
      _id: oid(),
      shopId: shopB,
      customerId: shopBCustId,
      invoiceNumber: 'INV-B1',
      billingMonth: '2026-02',
      invoiceType: 'MONTHLY_CYCLE',
      invoiceStatus: 'POSTED',
      issueDate: '2026-03-01',
      dueDate: '2026-03-08',
      invoiceTotalPaise: 999900,
    });

    const batched = await computeAuthoritativeCustomerAccountsForShop(shopA);
    expect(batched.size).toBe(260);
    expect(batched.has(String(shopBCustId))).toBe(false);

    // 260 customers -> 2 chunks (250 + 10) across 6 collections = 12 chunk queries
    expect(sessionTracker.recordedCustomerIdBatchSizes.length).toBe(12);
    expect(Math.max(...sessionTracker.recordedCustomerIdBatchSizes)).toBe(250);
    expect(Math.min(...sessionTracker.recordedCustomerIdBatchSizes)).toBe(10);

    // Exact parity check against single-customer authoritative computation
    for (const sampleIdx of [0, 1, 10, 249, 250, 259]) {
      const cid = customerIds[sampleIdx];
      const single = await computeAuthoritativeCustomerAccount(shopA, cid);
      const batchSnap = batched.get(String(cid));
      expect(batchSnap).toEqual(single);
      expect(batchSnap?.invariantsSatisfied).toBe(true);
    }

    // Defensive guard when preloaded records contain wrong-shop items or REVERSED allocations
    const sampleCust = stores.customers[0];
    const defensiveSnap = computeAuthoritativeCustomerAccountFromRecords({
      customer: sampleCust,
      ledgerEntries: [],
      invoices: [],
      adjustments: [],
      payments: [
        {
          _id: oid(),
          paymentNumber: 'RCPT-DEF',
          paymentDate: '2026-03-01',
          amountPaise: 10000,
          paymentStatus: 'POSTED',
        },
      ],
      allocations: [
        {
          _id: oid(),
          creditSourceType: 'PAYMENT',
          creditSourceId: oid(),
          targetType: 'INVOICE',
          targetId: oid(),
          allocatedAmountPaise: 9000,
          allocationStatus: 'REVERSED',
        },
      ],
      refunds: [],
    });
    expect(defensiveSnap.unappliedAdvancePaise).toBe(10000);

    const preloadedWithForeignShop = await computeAuthoritativeCustomerAccountsForShop(
      shopA,
      {
        preloaded: {
          customers: [
            sampleCust as Record<string, unknown> & { _id: mongoose.Types.ObjectId },
            stores.customers.find((c) => String(c._id) === String(shopBCustId)) as Record<
              string,
              unknown
            > & { _id: mongoose.Types.ObjectId },
          ],
          ledgerEntries: [
            {
              _id: oid(),
              shopId: shopB,
              customerId: { _id: sampleCust._id },
              entryType: 'INVOICE_POSTED',
              direction: 'DEBIT',
              amountPaise: 777700,
              postedAt: new Date(),
            },
          ],
          invoices: [],
          adjustments: [],
          payments: [],
          allocations: [],
          refunds: [],
        },
      }
    );
    expect(preloadedWithForeignShop.size).toBe(1);
    expect(preloadedWithForeignShop.get(String(sampleCust._id))?.netBalancePaise).toBe(0);

    // Empty shop returns empty map cleanly
    const emptyShopSnap = await computeAuthoritativeCustomerAccountsForShop(oid());
    expect(emptyShopSnap.size).toBe(0);
  });

  it('2. executes ZERO parallel queries inside a MongoDB ClientSession for reconciliation & batched account calculation', async () => {
    const shopId = oid();
    for (let i = 0; i < 255; i += 1) {
      const custId = oid();
      stores.customers.push({
        _id: custId,
        shopId,
        customerCode: `SC-${i + 1}`,
        fullName: `Seq Cust ${i + 1}`,
        openingBalanceType: 'NONE',
        openingBalancePaise: 0,
        openingBalanceConsumed: false,
      });
    }

    sessionTracker.simulateDelayMs = 2;
    const fakeSession = { id: 'fake-tx-session' } as unknown as ClientSession;

    await runFinancialReconciliationReport(shopId, fakeSession);
    expect(sessionTracker.totalSessionQueries).toBeGreaterThan(0);
    expect(sessionTracker.maxConcurrent).toBe(1);

    sessionTracker.totalSessionQueries = 0;
    sessionTracker.maxConcurrent = 0;

    await computeAuthoritativeCustomerAccountsForShop(shopId, { session: fakeSession });
    expect(sessionTracker.totalSessionQueries).toBeGreaterThan(0);
    expect(sessionTracker.maxConcurrent).toBe(1);
  });

  it('3. enforces session epoch isolation in apiClient (no User A response/dedup leakage across logout/account switch), safe dedup cleanup, caller AbortSignal & no mutation retries', async () => {
    const unauthorizedCalls: Array<{ path: string; code: string }> = [];
    setUnauthorizedHandler((info) => unauthorizedCalls.push(info));

    // User A starts slow in-flight GET /api/shop/dashboard
    let resolveUserAResponse!: (res: Response) => void;
    let userASignal: AbortSignal | undefined;
    const fetchMock = vi.fn((_input: RequestInfo | URL, init?: RequestInit) => {
      if (fetchMock.mock.calls.length === 1) {
        userASignal = init?.signal as AbortSignal | undefined;
        return new Promise<Response>((resolve) => {
          resolveUserAResponse = resolve;
        });
      }
      return Promise.resolve(
        new Response(
          JSON.stringify({ success: true, data: { tenant: 'SHOP_B' } }),
          { status: 200, headers: { 'content-type': 'application/json' } }
        )
      );
    });
    vi.stubGlobal('fetch', fetchMock);

    const userAPromise = apiRequest<{ tenant: string }>('/api/shop/dashboard');

    // User logs out / switches to User B BEFORE User A's fetch settles
    resetApiClientSessionState();
    expect(userASignal?.aborted).toBe(true);

    // User B calls same URL concurrently while User A promise hasn't returned yet
    const userBResult = await apiRequest<{ tenant: string }>('/api/shop/dashboard');
    expect(userBResult.data.tenant).toBe('SHOP_B');
    expect(fetchMock).toHaveBeenCalledTimes(2);

    // Now even if User A's stale HTTP response resolves with Shop A data (or 401), it is rejected as SESSION_CHANGED without triggering unauthorizedHandler
    resolveUserAResponse(
      new Response(
        JSON.stringify({ success: true, data: { tenant: 'SHOP_A' } }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      )
    );
    await expect(userAPromise).rejects.toMatchObject({
      name: 'ApiClientError',
      code: 'SESSION_CHANGED',
    });
    expect(unauthorizedCalls).toHaveLength(0);

    // Failed GET removes its own dedup entry so next GET runs fresh
    clearInFlightApiRequests();
    let attemptNum = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        attemptNum += 1;
        if (attemptNum <= 2) {
          return new Response('Gateway Timeout', {
            status: 504,
            headers: { 'content-type': 'text/plain' },
          });
        }
        return new Response(
          JSON.stringify({ success: true, data: { ok: true } }),
          { status: 200, headers: { 'content-type': 'application/json' } }
        );
      })
    );

    await expect(apiRequest('/api/shop/billing/summary')).rejects.toMatchObject({
      statusCode: 504,
      code: 'INVALID_RESPONSE',
    });
    const nextTry = await apiRequest<{ ok: boolean }>('/api/shop/billing/summary');
    expect(nextTry.data.ok).toBe(true);

    // Caller AbortSignal rejects as REQUEST_ABORTED and never retries
    const callerController = new AbortController();
    let abortFetchCount = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url: RequestInfo | URL, init?: RequestInit) => {
        abortFetchCount += 1;
        expect(init?.signal).toBe(callerController.signal);
        callerController.abort();
        throw new DOMException('Aborted', 'AbortError');
      })
    );
    await expect(
      apiRequest('/api/shop/customers', { signal: callerController.signal })
    ).rejects.toMatchObject({
      name: 'ApiClientError',
      code: 'REQUEST_ABORTED',
    });
    expect(abortFetchCount).toBe(1);

    // Mutations (POST, PATCH, DELETE) NEVER retry on network or gateway failures
    for (const method of ['POST', 'PATCH', 'DELETE'] as const) {
      let mutCalls = 0;
      vi.stubGlobal(
        'fetch',
        vi.fn(async () => {
          mutCalls += 1;
          return new Response('Bad Gateway', {
            status: 502,
            headers: { 'content-type': 'text/plain' },
          });
        })
      );
      await expect(
        apiRequest('/api/shop/customers', { method })
      ).rejects.toBeInstanceOf(ApiClientError);
      expect(mutCalls).toBe(1);
    }
  });

  it('4. detects chunk load errors, retries dynamic import once, and prevents reload loops via cooldown', async () => {
    expect(
      isChunkLoadError(
        new TypeError('Failed to fetch dynamically imported module: /assets/Foo.js')
      )
    ).toBe(true);
    expect(
      isChunkLoadError(Object.assign(new Error('Loading chunk 12 failed'), { name: 'ChunkLoadError' }))
    ).toBe(true);
    expect(isChunkLoadError(new Error('Validation failed'))).toBe(false);

    // Transient failure recovers on 1 automatic retry without reloading
    let importCalls = 0;
    const recovered = await importWithChunkRecovery(
      async () => {
        importCalls += 1;
        if (importCalls === 1) {
          throw new TypeError('Failed to fetch dynamically imported module');
        }
        return { Page: 'OK' };
      },
      { retryDelayMs: 0 }
    );
    expect(recovered.Page).toBe('OK');
    expect(importCalls).toBe(2);

    // Persistent failure triggers guarded reload once, then cooldown prevents infinite loop
    const memStorage = new Map<string, string>();
    const storageStub = {
      getItem: (k: string) => memStorage.get(k) ?? null,
      setItem: (k: string, v: string) => {
        memStorage.set(k, v);
      },
    };
    let reloadCount = 0;
    const firstReload = triggerGuardedChunkReload(15_000, storageStub, () => {
      reloadCount += 1;
    });
    const secondReload = triggerGuardedChunkReload(15_000, storageStub, () => {
      reloadCount += 1;
    });
    expect(firstReload).toBe(true);
    expect(secondReload).toBe(false);
    expect(reloadCount).toBe(1);
  });

  it('5. verifies all 33 lazy routes, PWA manifest icons, and Render cold-start / ChunkErrorBoundary wiring', () => {
    const repoRoot = path.resolve(import.meta.dirname, '../..');
    const routerSource = fs.readFileSync(
      path.join(repoRoot, 'src/app/AppRouter.tsx'),
      'utf8'
    );
    const importMatches = [
      ...routerSource.matchAll(
        /lazyNamed\(\s*\(\)\s*=>\s*import\(['"]([^'"]+)['"]\),\s*'([^']+)'/g
      ),
    ];

    expect(importMatches.length).toBe(33);

    for (const [, relPath, exportName] of importMatches) {
      const targetFile = path.resolve(repoRoot, 'src/app', `${relPath}.tsx`);
      expect(fs.existsSync(targetFile)).toBe(true);
      const targetContent = fs.readFileSync(targetFile, 'utf8');
      expect(targetContent).toMatch(
        new RegExp(`export\\s+(?:function|const)\\s+${exportName}\\b`)
      );
    }

    expect(routerSource).toContain('ChunkErrorBoundary');
    expect(routerSource).toContain('lazyNamedWithRecovery');

    const mainSource = fs.readFileSync(path.join(repoRoot, 'src/main.tsx'), 'utf8');
    expect(mainSource).toContain('vite:preloadError');
    expect(mainSource).toContain('triggerGuardedChunkReload');

    const authCtxSource = fs.readFileSync(
      path.join(repoRoot, 'src/features/auth/AuthContext.tsx'),
      'utf8'
    );
    expect(authCtxSource).toContain('resetApiClientSessionState');
    expect(authCtxSource).toContain('error.statusCode === 0');
    expect(authCtxSource).toContain('error.statusCode >= 500');

    const manifestRaw = fs.readFileSync(
      path.join(repoRoot, 'public/manifest.webmanifest'),
      'utf8'
    );
    const manifest = JSON.parse(manifestRaw) as {
      icons: Array<{ src: string }>;
    };
    expect(manifest.icons.length).toBeGreaterThanOrEqual(2);
    for (const icon of manifest.icons) {
      const iconPath = path.join(repoRoot, 'public', icon.src.replace(/^\//, ''));
      expect(fs.existsSync(iconPath)).toBe(true);
    }
  });
});
