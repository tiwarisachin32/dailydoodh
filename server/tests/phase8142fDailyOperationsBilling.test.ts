import fs from 'node:fs';
import path from 'node:path';
import mongoose, { Types } from 'mongoose';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  DELIVERY_ITEM_STATUS,
  DELIVERY_RATE_STATUS,
  DELIVERY_STOP_STATUS,
  FULFILMENT_MODES,
  PICKUP_ITEM_STATUS,
  PICKUP_STOP_STATUS,
  SUBSCRIPTION_DELIVERY_SHIFTS,
  USER_ROLES,
} from '../src/constants/domain.ts';
import { CustomerModel } from '../src/models/Customer.ts';
import { DeliveryItemModel } from '../src/models/DeliveryItem.ts';
import { DeliveryRouteModel } from '../src/models/DeliveryRoute.ts';
import { DeliveryStopModel } from '../src/models/DeliveryStop.ts';
import { EmployeeProfileModel } from '../src/models/EmployeeProfile.ts';
import { ShopModel } from '../src/models/Shop.ts';
import { UserModel } from '../src/models/User.ts';
import { listShopDeliveries } from '../src/services/deliveryQueryService.ts';
import { listDailyPickups } from '../src/services/pickupService.ts';
import {
  pickupListQuerySchema,
  shopDeliveriesQuerySchema,
} from '../src/validators/schemas.ts';

function matchesSimpleFilter(
  doc: Record<string, any>,
  filter: Record<string, any>
): boolean {
  for (const [key, cond] of Object.entries(filter)) {
    if (key === '$and' && Array.isArray(cond)) {
      if (!cond.every((sub) => matchesSimpleFilter(doc, sub))) return false;
      continue;
    }
    if (key === '$or' && Array.isArray(cond)) {
      if (!cond.some((sub) => matchesSimpleFilter(doc, sub))) return false;
      continue;
    }
    const val = doc[key];
    if (
      cond &&
      typeof cond === 'object' &&
      !(cond instanceof Types.ObjectId) &&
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
    }
    if (String(val) !== String(cond)) return false;
  }
  return true;
}

function makeChain<T>(loader: () => T) {
  const exec = () => Promise.resolve(loader());
  const chain: Record<string, any> = {
    select: () => chain,
    sort: () => chain,
    limit: () => chain,
    lean: () => exec(),
    then: (onFulfilled: any, onRejected: any) => exec().then(onFulfilled, onRejected),
  };
  return chain;
}

function flattenKeys(obj: Record<string, any>, prefix = ''): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, val] of Object.entries(obj)) {
    const nextKey = prefix ? `${prefix}.${key}` : key;
    if (val && typeof val === 'object' && !Array.isArray(val)) {
      Object.assign(result, flattenKeys(val, nextKey));
    } else {
      result[nextKey] = String(val);
    }
  }
  return result;
}

function extractPlaceholders(text: string): string[] {
  const matches = text.match(/\{\{[^}]+\}\}/g) ?? [];
  return Array.from(new Set(matches)).sort();
}

describe('Phase 8.14.2F — Simplified Daily Operations, Billing, Payments & Setup', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('validates PENDING, COMPLETED, ALL, and granular status filters across delivery & pickup schemas', () => {
    for (const status of [
      'ALL',
      'PENDING',
      'PARTIALLY_COMPLETED',
      'COMPLETED',
      'DELIVERED',
      'NOT_DELIVERED',
      'CANCELLED',
      'COMPLETED_WITH_EXCEPTIONS',
    ]) {
      const parsed = shopDeliveriesQuerySchema.safeParse({ status });
      expect(parsed.success).toBe(true);
    }

    for (const status of [
      'ALL',
      'PENDING',
      'COMPLETED',
      'COLLECTED',
      'PARTIALLY_COLLECTED',
      'NOT_COLLECTED',
      'CANCELLED',
    ]) {
      const parsed = pickupListQuerySchema.safeParse({ status });
      expect(parsed.success).toBe(true);
    }

    expect(
      shopDeliveriesQuerySchema.safeParse({ status: 'UNKNOWN_STATUS' }).success
    ).toBe(false);
    expect(
      pickupListQuerySchema.safeParse({ status: 'UNKNOWN_STATUS' }).success
    ).toBe(false);
  });

  it('filters listShopDeliveries cleanly for PENDING, COMPLETED, and exact statuses with tenant isolation', async () => {
    const shopId = new Types.ObjectId();
    const otherShopId = new Types.ObjectId();
    const today = '2026-04-18';

    const stops = [
      {
        _id: new Types.ObjectId(),
        shopId,
        customerId: new Types.ObjectId(),
        deliveryDate: today,
        deliveryShift: SUBSCRIPTION_DELIVERY_SHIFTS.MORNING,
        fulfilmentMode: FULFILMENT_MODES.HOME_DELIVERY,
        customerNameSnapshot: 'Aarav Pending',
        customerMobileSnapshot: '9876543210',
        deliveryAddressSnapshot: 'Plot 1',
        status: DELIVERY_STOP_STATUS.PENDING,
        version: 1,
        generatedAt: new Date(),
      },
      {
        _id: new Types.ObjectId(),
        shopId,
        customerId: new Types.ObjectId(),
        deliveryDate: today,
        deliveryShift: SUBSCRIPTION_DELIVERY_SHIFTS.MORNING,
        fulfilmentMode: FULFILMENT_MODES.HOME_DELIVERY,
        customerNameSnapshot: 'Bhavna Partial',
        customerMobileSnapshot: '9876543211',
        deliveryAddressSnapshot: 'Plot 2',
        status: DELIVERY_STOP_STATUS.PARTIALLY_COMPLETED,
        version: 1,
        generatedAt: new Date(),
      },
      {
        _id: new Types.ObjectId(),
        shopId,
        customerId: new Types.ObjectId(),
        deliveryDate: today,
        deliveryShift: SUBSCRIPTION_DELIVERY_SHIFTS.MORNING,
        fulfilmentMode: FULFILMENT_MODES.HOME_DELIVERY,
        customerNameSnapshot: 'Charan Delivered',
        customerMobileSnapshot: '9876543212',
        deliveryAddressSnapshot: 'Plot 3',
        status: DELIVERY_STOP_STATUS.DELIVERED,
        version: 1,
        generatedAt: new Date(),
      },
      {
        _id: new Types.ObjectId(),
        shopId,
        customerId: new Types.ObjectId(),
        deliveryDate: today,
        deliveryShift: SUBSCRIPTION_DELIVERY_SHIFTS.MORNING,
        fulfilmentMode: FULFILMENT_MODES.HOME_DELIVERY,
        customerNameSnapshot: 'Deepa ExceptionDone',
        customerMobileSnapshot: '9876543213',
        deliveryAddressSnapshot: 'Plot 4',
        status: DELIVERY_STOP_STATUS.COMPLETED_WITH_EXCEPTIONS,
        version: 1,
        generatedAt: new Date(),
      },
      {
        _id: new Types.ObjectId(),
        shopId: otherShopId,
        customerId: new Types.ObjectId(),
        deliveryDate: today,
        deliveryShift: SUBSCRIPTION_DELIVERY_SHIFTS.MORNING,
        fulfilmentMode: FULFILMENT_MODES.HOME_DELIVERY,
        customerNameSnapshot: 'Other Shop Isolated',
        customerMobileSnapshot: '9876543299',
        deliveryAddressSnapshot: 'Plot 99',
        status: DELIVERY_STOP_STATUS.PENDING,
        version: 1,
        generatedAt: new Date(),
      },
    ];

    vi.spyOn(DeliveryStopModel, 'find').mockImplementation(((filter: any) =>
      makeChain(() => stops.filter((s) => matchesSimpleFilter(s, filter)))
    ) as any);
    vi.spyOn(DeliveryItemModel, 'find').mockReturnValue(makeChain(() => []) as any);
    vi.spyOn(EmployeeProfileModel, 'find').mockReturnValue(makeChain(() => []) as any);
    vi.spyOn(DeliveryRouteModel, 'find').mockReturnValue(makeChain(() => []) as any);
    vi.spyOn(CustomerModel, 'find').mockReturnValue(makeChain(() => []) as any);

    const pendingRes = await listShopDeliveries({
      shopId,
      date: today,
      status: 'PENDING',
      page: 1,
      limit: 50,
    });
    expect(pendingRes.items.map((s) => s.customerNameSnapshot)).toEqual([
      'Aarav Pending',
      'Bhavna Partial',
    ]);

    const completedRes = await listShopDeliveries({
      shopId,
      date: today,
      status: 'COMPLETED',
      page: 1,
      limit: 50,
    });
    expect(completedRes.items.map((s) => s.customerNameSnapshot)).toEqual([
      'Charan Delivered',
      'Deepa ExceptionDone',
    ]);

    const exactDeliveredRes = await listShopDeliveries({
      shopId,
      date: today,
      status: DELIVERY_STOP_STATUS.DELIVERED,
      page: 1,
      limit: 50,
    });
    expect(exactDeliveredRes.items.map((s) => s.customerNameSnapshot)).toEqual([
      'Charan Delivered',
    ]);
  });

  it('filters listDailyPickups cleanly for COMPLETED vs PENDING while preserving full day summary & hiding employee pricing', async () => {
    const shopId = new Types.ObjectId();
    const today = '2026-04-18';
    const stopPendingId = new Types.ObjectId();
    const stopCollectedId = new Types.ObjectId();
    const customerPendingId = new Types.ObjectId();
    const customerCollectedId = new Types.ObjectId();

    const stops = [
      {
        _id: stopPendingId,
        shopId,
        customerId: customerPendingId,
        customerNameSnapshot: 'Pending Pickup Customer',
        customerMobileSnapshot: '9876500001',
        deliveryDate: today,
        deliveryShift: SUBSCRIPTION_DELIVERY_SHIFTS.MORNING,
        fulfilmentMode: FULFILMENT_MODES.STORE_PICKUP,
        hasMixedFulfilment: false,
        pickupStatus: PICKUP_STOP_STATUS.PENDING,
        version: 1,
      },
      {
        _id: stopCollectedId,
        shopId,
        customerId: customerCollectedId,
        customerNameSnapshot: 'Collected Pickup Customer',
        customerMobileSnapshot: '9876500002',
        deliveryDate: today,
        deliveryShift: SUBSCRIPTION_DELIVERY_SHIFTS.MORNING,
        fulfilmentMode: FULFILMENT_MODES.STORE_PICKUP,
        hasMixedFulfilment: false,
        pickupStatus: PICKUP_STOP_STATUS.COLLECTED,
        version: 1,
      },
    ];

    const items = [
      {
        _id: new Types.ObjectId(),
        shopId,
        deliveryStopId: stopPendingId,
        customerId: customerPendingId,
        deliveryDate: today,
        deliveryShift: SUBSCRIPTION_DELIVERY_SHIFTS.MORNING,
        productId: new Types.ObjectId(),
        fulfilmentMode: FULFILMENT_MODES.STORE_PICKUP,
        sourceType: 'RECURRING',
        productNameSnapshot: 'Cow Milk',
        baseUnitSnapshot: 'ML',
        displayUnitSnapshot: 'LITRE',
        scheduledQuantityBase: 1000,
        deliveredQuantityBase: 0,
        status: DELIVERY_ITEM_STATUS.PENDING,
        pickupStatus: PICKUP_ITEM_STATUS.PENDING,
        pricePaiseSnapshot: 6500,
        actualAmountPaise: 0,
        rateStatus: DELIVERY_RATE_STATUS.RESOLVED,
        version: 1,
      },
      {
        _id: new Types.ObjectId(),
        shopId,
        deliveryStopId: stopCollectedId,
        customerId: customerCollectedId,
        deliveryDate: today,
        deliveryShift: SUBSCRIPTION_DELIVERY_SHIFTS.MORNING,
        productId: new Types.ObjectId(),
        fulfilmentMode: FULFILMENT_MODES.STORE_PICKUP,
        sourceType: 'RECURRING',
        productNameSnapshot: 'Buffalo Milk',
        baseUnitSnapshot: 'ML',
        displayUnitSnapshot: 'LITRE',
        scheduledQuantityBase: 1000,
        deliveredQuantityBase: 1000,
        status: DELIVERY_ITEM_STATUS.DELIVERED,
        pickupStatus: PICKUP_ITEM_STATUS.COLLECTED,
        pricePaiseSnapshot: 8000,
        actualAmountPaise: 8000,
        rateStatus: DELIVERY_RATE_STATUS.RESOLVED,
        version: 1,
      },
    ];

    vi.spyOn(DeliveryStopModel, 'find').mockImplementation(((filter: any) =>
      makeChain(() => stops.filter((s) => matchesSimpleFilter(s, filter)))
    ) as any);
    vi.spyOn(DeliveryItemModel, 'find').mockImplementation(((filter: any) =>
      makeChain(() => items.filter((it) => matchesSimpleFilter(it, filter)))
    ) as any);
    vi.spyOn(CustomerModel, 'find').mockReturnValue(
      makeChain(() => [
        { _id: customerPendingId, customerCode: 'CUST-0001' },
        { _id: customerCollectedId, customerCode: 'CUST-0002' },
      ]) as any
    );
    vi.spyOn(UserModel, 'find').mockReturnValue(makeChain(() => []) as any);
    vi.spyOn(ShopModel, 'findById').mockReturnValue(
      makeChain(() => ({ _id: shopId, storePickupSettings: { enabled: false } })) as any
    );

    const completedRes = await listDailyPickups({
      shopId,
      date: today,
      status: 'COMPLETED',
      page: 1,
      limit: 50,
      includePricing: false,
      actorUserId: new mongoose.Types.ObjectId(),
      actorRole: USER_ROLES.DELIVERY_EMPLOYEE,
      employeePermissions: {
        canHandleStorePickup: true,
        canViewPickupQueue: true,
      } as any,
    });

    expect(completedRes.summary.pendingCount).toBe(1);
    expect(completedRes.summary.collectedCount).toBe(1);
    expect(completedRes.stops).toHaveLength(1);
    expect(completedRes.stops[0].customerNameSnapshot).toBe(
      'Collected Pickup Customer'
    );
    // Strict non-financial boundary for employee queries
    expect(completedRes.stops[0].items[0]).not.toHaveProperty('pricePaiseSnapshot');
    expect(completedRes.stops[0].items[0]).not.toHaveProperty('actualAmountPaise');

    const pendingRes = await listDailyPickups({
      shopId,
      date: today,
      status: 'PENDING',
      page: 1,
      limit: 50,
      includePricing: true,
      actorUserId: new mongoose.Types.ObjectId(),
      actorRole: USER_ROLES.SHOP_OWNER,
    });
    expect(pendingRes.stops).toHaveLength(1);
    expect(pendingRes.stops[0].customerNameSnapshot).toBe(
      'Pending Pickup Customer'
    );
  });

  it('verifies simplified UI workflows, progressive disclosure defaults, and Phase 8.14.2F documentation', () => {
    const repoRoot = path.resolve(process.cwd());
    expect(
      fs.existsSync(path.join(repoRoot, 'docs/SIMPLIFIED_DAILY_OPERATIONS.md'))
    ).toBe(true);

    const deliveriesSrc = fs.readFileSync(
      path.join(repoRoot, 'src/features/shop/DeliveriesPage.tsx'),
      'utf8'
    );
    expect(deliveriesSrc).toContain("useState<string>('PENDING')");
    expect(deliveriesSrc).toContain('tabPendingCount');
    expect(deliveriesSrc).toContain('tabCompletedCount');
    expect(deliveriesSrc).toContain('showAdvancedFilters');

    const pickupsSrc = fs.readFileSync(
      path.join(repoRoot, 'src/features/pickups/DailyPickupQueueView.tsx'),
      'utf8'
    );
    expect(pickupsSrc).toContain("useState<StatusFilter>('PENDING')");
    expect(pickupsSrc).toContain('quickFilters.completedCount');

    const invoicesSrc = fs.readFileSync(
      path.join(repoRoot, 'src/features/shop/finance/MonthlyInvoicesPage.tsx'),
      'utf8'
    );
    expect(invoicesSrc).toContain('simplified.step1Title');
    expect(invoicesSrc).toContain('simplified.step2Title');
    expect(invoicesSrc).toContain('simplified.step3Title');
    expect(invoicesSrc).toContain('simplified.blockersTitle');

    const paymentFormSrc = fs.readFileSync(
      path.join(repoRoot, 'src/features/shop/finance/PaymentFormModal.tsx'),
      'utf8'
    );
    expect(paymentFormSrc).toContain('fillFullDue');
    expect(paymentFormSrc).toContain("paymentMethod === 'CASH'");
    expect(paymentFormSrc).toContain("paymentMethod === 'UPI'");
    expect(paymentFormSrc).toContain('receiptStep.title');

    const employeesSrc = fs.readFileSync(
      path.join(repoRoot, 'src/features/shop/EmployeesListPage.tsx'),
      'utf8'
    );
    expect(employeesSrc).toContain('showAdvancedEmployeeFields');

    const productFormSrc = fs.readFileSync(
      path.join(repoRoot, 'src/features/shop/ProductFormModal.tsx'),
      'utf8'
    );
    expect(productFormSrc).toContain('showAdvancedFields');
    expect(productFormSrc).toContain('advancedOptionsToggle');
  });

  it('maintains 100% EN / HI / TE key and placeholder parity across updated namespaces', async () => {
    const repoRoot = path.resolve(process.cwd());
    const namespaces = [
      'common.ts',
      'employee.ts',
      'shopSections/operations.ts',
      'shopSections/staff.ts',
      'shopSections/catalog.ts',
      'financeSections/invoices.ts',
      'financeSections/payments.ts',
    ];

    for (const rel of namespaces) {
      const enMod = await import(
        path.join(repoRoot, 'src/i18n/locales/en-IN', rel)
      );
      const hiMod = await import(
        path.join(repoRoot, 'src/i18n/locales/hi-IN', rel)
      );
      const teMod = await import(
        path.join(repoRoot, 'src/i18n/locales/te-IN', rel)
      );

      const enFlat = flattenKeys(enMod.default);
      const hiFlat = flattenKeys(hiMod.default);
      const teFlat = flattenKeys(teMod.default);

      const enKeys = Object.keys(enFlat).sort();
      expect(Object.keys(hiFlat).sort(), `${rel} hi-IN keys`).toEqual(enKeys);
      expect(Object.keys(teFlat).sort(), `${rel} te-IN keys`).toEqual(enKeys);

      for (const k of enKeys) {
        const expectedVars = extractPlaceholders(enFlat[k]);
        expect(extractPlaceholders(hiFlat[k]), `${rel} hi-IN vars for ${k}`).toEqual(
          expectedVars
        );
        expect(extractPlaceholders(teFlat[k]), `${rel} te-IN vars for ${k}`).toEqual(
          expectedVars
        );
      }
    }
  });
});
