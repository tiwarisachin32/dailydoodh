import fs from 'node:fs';
import path from 'node:path';
import { Types } from 'mongoose';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getMobileBottomNavItemsForRole,
  getNavItemsForRole,
  resolveShopOperationalModules,
} from '../../src/layouts/navConfig.ts';
import type {
  PlatformModule,
  ResolvedShopModuleEntitlements,
  ResolvedSingleModuleState,
} from '../../src/types/api.ts';
import { BillingPeriodModel } from '../src/models/BillingPeriod.ts';
import { CustomerModel } from '../src/models/Customer.ts';
import { CustomerPaymentModel } from '../src/models/CustomerPayment.ts';
import { CustomerRefundModel } from '../src/models/CustomerRefund.ts';
import { DeliveryItemModel } from '../src/models/DeliveryItem.ts';
import { ExpenseModel } from '../src/models/Expense.ts';
import { InvoiceModel } from '../src/models/Invoice.ts';
import { PaymentAllocationModel } from '../src/models/PaymentAllocation.ts';
import { getFinanceDashboard } from '../src/services/financeReportService.ts';
import { getIstBusinessDateString } from '../src/utils/dateTime.ts';

function buildModuleEntitlements(
  activeModules: PlatformModule[],
  overrides: Partial<
    Record<PlatformModule, Partial<ResolvedSingleModuleState>>
  > = {}
): ResolvedShopModuleEntitlements {
  const mkDetail = (mod: PlatformModule): ResolvedSingleModuleState => {
    const isEntitled = activeModules.includes(mod);
    const custom = overrides[mod] ?? {};
    return {
      module: mod,
      entitled: isEntitled,
      entitlementStatus: isEntitled ? 'ACTIVE' : 'NOT_ENTITLED',
      source: isEntitled ? 'PLATFORM_GRANTED' : null,
      isComplimentary: false,
      effectiveFrom: isEntitled ? '2026-01-01' : null,
      expiresAt: null,
      reason: null,
      upcomingEntitlement: null,
      globalFlagEnabled: true,
      subscriptionWritable: true,
      shopEnabled: isEntitled,
      operationalEnabled: isEntitled,
      activeForOperations: isEntitled,
      blockingLayer: isEntitled ? 'NONE' : 'PLATFORM_NOT_ENTITLED',
      blockingReason: null,
      hasHistoricalAccess: true,
      ...custom,
    };
  };

  const delivery = mkDetail('DELIVERY');
  const pickup = mkDetail('PICKUP');
  const pos = mkDetail('POS');

  return {
    isLegacyDefault: false,
    evaluatedAt: '2026-04-01T00:00:00.000Z',
    activeModules,
    upcomingModules: [],
    expiredModules: [],
    revokedModules: [],
    canUseHomeDelivery: delivery.entitled,
    canUseStorePickup: pickup.entitled,
    canUseHybrid: delivery.entitled && pickup.entitled,
    canUsePos: pos.entitled,
    canMutateDelivery: delivery.entitled,
    canMutatePickup: pickup.entitled,
    canMutatePos: pos.entitled,
    modules: {
      DELIVERY: delivery,
      PICKUP: pickup,
      POS: pos,
    },
    rawEntitlements: [],
  };
}

const tr = (_key: string, opts?: { defaultValue?: string }) =>
  opts?.defaultValue ?? _key;

describe('Phase 8.14.2D — Simplified UI & Navigation', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('caps Shop Owner navigation at <= 5 identical items across desktop & mobile and handles all 7 module combinations', () => {
    const combinations: Array<{
      modules: PlatformModule[];
      expectedSlot3Path: string;
      expectedSlot3Label: string;
    }> = [
      {
        modules: ['DELIVERY'],
        expectedSlot3Path: '/shop/deliveries',
        expectedSlot3Label: 'Delivery',
      },
      {
        modules: ['PICKUP'],
        expectedSlot3Path: '/shop/pickups',
        expectedSlot3Label: 'Pickup',
      },
      {
        modules: ['POS'],
        expectedSlot3Path: '/shop/pos',
        expectedSlot3Label: 'POS',
      },
      {
        modules: ['DELIVERY', 'PICKUP'],
        expectedSlot3Path: '/shop/operations',
        expectedSlot3Label: 'Operations',
      },
      {
        modules: ['DELIVERY', 'POS'],
        expectedSlot3Path: '/shop/operations',
        expectedSlot3Label: 'Operations',
      },
      {
        modules: ['PICKUP', 'POS'],
        expectedSlot3Path: '/shop/operations',
        expectedSlot3Label: 'Operations',
      },
      {
        modules: ['DELIVERY', 'PICKUP', 'POS'],
        expectedSlot3Path: '/shop/operations',
        expectedSlot3Label: 'Operations',
      },
    ];

    for (const combo of combinations) {
      const moduleEntitlements = buildModuleEntitlements(combo.modules);
      const desktop = getNavItemsForRole('SHOP_OWNER', tr, {
        moduleEntitlements,
      });
      const mobile = getMobileBottomNavItemsForRole('SHOP_OWNER', tr, {
        moduleEntitlements,
      });

      expect(desktop.length).toBe(5);
      expect(mobile.length).toBe(5);
      expect(desktop.map((i) => ({ to: i.to, label: i.label }))).toEqual(
        mobile.map((i) => ({ to: i.to, label: i.shortLabel }))
      );
      expect(desktop.map((i) => i.to)).toEqual([
        '/shop',
        '/shop/customers',
        combo.expectedSlot3Path,
        '/shop/billing',
        '/shop/more',
      ]);
      expect(desktop.map((i) => i.label)).toEqual([
        'Home',
        'Customers',
        combo.expectedSlot3Label,
        'Billing',
        'More',
      ]);
    }
  });

  it('respects rollout gates and subscription read-only state without removing Home, Customers, Billing, or More', () => {
    // Rollout gate off on PICKUP & POS -> falls back to single DELIVERY
    const gatedEntitlements = buildModuleEntitlements(
      ['DELIVERY', 'PICKUP', 'POS'],
      {
        PICKUP: { globalFlagEnabled: false },
        POS: { globalFlagEnabled: false },
      }
    );
    expect(
      resolveShopOperationalModules({ moduleEntitlements: gatedEntitlements })
    ).toEqual(['DELIVERY']);
    const gatedNav = getNavItemsForRole('SHOP_OWNER', tr, {
      moduleEntitlements: gatedEntitlements,
    });
    expect(gatedNav.map((i) => i.to)).toEqual([
      '/shop',
      '/shop/customers',
      '/shop/deliveries',
      '/shop/billing',
      '/shop/more',
    ]);

    // Expired/read-only subscription -> operational tab hidden, historical home/customers/billing/more preserved
    const readOnlyNav = getNavItemsForRole('SHOP_OWNER', tr, {
      moduleEntitlements: buildModuleEntitlements(['DELIVERY', 'PICKUP']),
      subscriptionState: { isReadOnly: true, effectiveStatus: 'EXPIRED' },
    });
    expect(readOnlyNav.map((i) => i.to)).toEqual([
      '/shop',
      '/shop/customers',
      '/shop/billing',
      '/shop/more',
    ]);
  });

  it('gates Employee navigation strictly by permissions, shop entitlements, rollout flags, and subscription status', () => {
    const allModules = buildModuleEntitlements(['DELIVERY', 'PICKUP', 'POS']);

    const fullEmployee = getNavItemsForRole('DELIVERY_EMPLOYEE', tr, {
      employeePermissions: {
        canHandleHomeDelivery: true,
        canHandleStorePickup: true,
        canHandlePosSales: true,
      },
      moduleEntitlements: allModules,
    });
    expect(fullEmployee.length).toBeLessThanOrEqual(5);
    expect(fullEmployee.map((i) => i.to)).toEqual([
      '/employee',
      '/employee/deliveries',
      '/employee/pickups',
      '/employee/pos',
      '/employee/profile',
    ]);
    expect(
      fullEmployee.some(
        (i) => i.to.startsWith('/shop') || i.to.startsWith('/admin')
      )
    ).toBe(false);

    // Pickup flag closed platform-wide hides /employee/pickups even if staff permission exists
    const pickupClosedNav = getNavItemsForRole('DELIVERY_EMPLOYEE', tr, {
      employeePermissions: {
        canHandleHomeDelivery: false,
        canHandleStorePickup: true,
        canHandlePosSales: true,
      },
      moduleEntitlements: buildModuleEntitlements(['PICKUP', 'POS'], {
        PICKUP: { globalFlagEnabled: false },
      }),
    });
    expect(pickupClosedNav.map((i) => i.to)).toEqual([
      '/employee/pos',
      '/employee/profile',
    ]);

    // Read-only subscription leaves only Profile for employee
    const empReadOnly = getNavItemsForRole('DELIVERY_EMPLOYEE', tr, {
      employeePermissions: {
        canHandleHomeDelivery: true,
        canHandleStorePickup: true,
        canHandlePosSales: true,
      },
      moduleEntitlements: allModules,
      subscriptionState: { isReadOnly: true, effectiveStatus: 'EXPIRED' },
    });
    expect(empReadOnly.map((i) => i.to)).toEqual(['/employee/profile']);
  });

  it('computes todayCollectedAmountPaise and todayPaymentsCount inside getFinanceDashboard without extra queries', async () => {
    const todayIst = getIstBusinessDateString();
    const currentMonth = todayIst.slice(0, 7);
    const otherDayInMonth =
      todayIst.endsWith('-01') ? `${currentMonth}-02` : `${currentMonth}-01`;
    const shopId = new Types.ObjectId();

    const makeFindChain = (rows: unknown[]) =>
      ({
        select: vi.fn().mockReturnValue({
          sort: vi.fn().mockReturnValue({
            lean: vi.fn().mockResolvedValue(rows),
          }),
          lean: vi.fn().mockResolvedValue(rows),
        }),
      }) as never;

    vi.spyOn(CustomerModel, 'find').mockReturnValue(makeFindChain([]));
    vi.spyOn(InvoiceModel, 'find').mockReturnValue(makeFindChain([]));
    vi.spyOn(PaymentAllocationModel, 'find').mockReturnValue(makeFindChain([]));
    vi.spyOn(CustomerPaymentModel, 'find').mockReturnValue(
      makeFindChain([
        { amountPaise: 25000, paymentMethod: 'CASH', paymentDate: todayIst },
        { amountPaise: 15000, paymentMethod: 'UPI', paymentDate: todayIst },
        {
          amountPaise: 50000,
          paymentMethod: 'CASH',
          paymentDate: otherDayInMonth,
        },
      ])
    );
    vi.spyOn(ExpenseModel, 'find').mockReturnValue(makeFindChain([]));
    vi.spyOn(CustomerRefundModel, 'find').mockReturnValue(makeFindChain([]));
    vi.spyOn(DeliveryItemModel, 'find').mockReturnValue(makeFindChain([]));
    vi.spyOn(DeliveryItemModel, 'countDocuments').mockResolvedValue(0 as never);
    vi.spyOn(BillingPeriodModel, 'findOne').mockReturnValue({
      select: vi.fn().mockReturnValue({
        lean: vi.fn().mockResolvedValue(null),
      }),
    } as never);

    const dashboard = await getFinanceDashboard(shopId, currentMonth);
    expect(dashboard.metrics.todayCollectedAmountPaise).toBe(40000);
    expect(dashboard.metrics.todayPaymentsCount).toBe(2);
    expect(dashboard.metrics.monthCollectedAmountPaise).toBe(90000);
  });

  it('preserves Operations Hub, grouped More directory, and documentation', () => {
    const repoRoot = path.resolve(process.cwd());
    expect(
      fs.existsSync(path.join(repoRoot, 'docs/SIMPLIFIED_UI_NAVIGATION.md'))
    ).toBe(true);
    const appRouterSrc = fs.readFileSync(
      path.join(repoRoot, 'src/app/AppRouter.tsx'),
      'utf8'
    );
    expect(appRouterSrc).toContain('/shop/operations');
    expect(appRouterSrc).toContain('expiredModules');

    const morePageSrc = fs.readFileSync(
      path.join(repoRoot, 'src/features/shop/ShopMorePage.tsx'),
      'utf8'
    );
    for (const preservedRoute of [
      '/shop/employees',
      '/shop/products',
      '/shop/subscriptions',
      '/shop/routes',
      '/shop/payments',
      '/shop/billing',
      '/shop/expenses',
      '/shop/reports',
      '/shop/deliveries',
      '/shop/pickups',
      '/shop/pos',
      '/shop/requirements',
      '/shop/operations/calendar',
      '/shop/holidays',
      '/shop/subscription',
      '/shop/settings',
      '/shop/setup',
    ]) {
      expect(morePageSrc).toContain(preservedRoute);
    }
  });
});
