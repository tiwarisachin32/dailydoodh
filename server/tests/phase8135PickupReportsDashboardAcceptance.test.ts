import mongoose from 'mongoose';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Request, Response } from 'express';
import {
  CUSTOMER_STATUS,
  CUSTOMER_SUBSCRIPTION_STATUS,
  CUSTOMER_DELIVERY_EXCEPTION_TYPES,
  DELIVERY_BILLING_LOCK_STATUS,
  DELIVERY_ITEM_STATUS,
  DELIVERY_RATE_STATUS,
  DELIVERY_STOP_STATUS,
  EMPLOYEE_PROFILE_STATUS,
  EMPLOYEE_RESPONSIBILITY_MODES,
  FULFILMENT_MODES,
  INVOICE_PAYMENT_STATUS,
  INVOICE_STATUS,
  PICKUP_ITEM_STATUS,
  PICKUP_STOP_STATUS,
  PRODUCT_BASE_UNITS,
  PRODUCT_DISPLAY_UNITS,
  PRODUCT_STATUS,
  SUBSCRIPTION_DELIVERY_SHIFTS,
  SUBSCRIPTION_FULFILMENT_MODES,
  SUBSCRIPTION_PRICING_MODES,
  USER_ROLES,
} from '../src/constants/domain.ts';
import { AuditLogModel } from '../src/models/AuditLog.ts';
import { BillingPeriodModel } from '../src/models/BillingPeriod.ts';
import { CustomerModel } from '../src/models/Customer.ts';
import { CustomerDeliveryExceptionModel } from '../src/models/CustomerDeliveryException.ts';
import { CustomerSubscriptionModel } from '../src/models/CustomerSubscription.ts';
import { CustomerSubscriptionRevisionModel } from '../src/models/CustomerSubscriptionRevision.ts';
import { DeliveryEventModel } from '../src/models/DeliveryEvent.ts';
import { DeliveryItemModel } from '../src/models/DeliveryItem.ts';
import { DeliveryOperationRequestModel } from '../src/models/DeliveryOperationRequest.ts';
import { DeliveryRouteModel } from '../src/models/DeliveryRoute.ts';
import { DeliveryStopModel } from '../src/models/DeliveryStop.ts';
import { EmployeeLeaveModel } from '../src/models/EmployeeLeave.ts';
import { EmployeeProfileModel } from '../src/models/EmployeeProfile.ts';
import { InvoiceModel } from '../src/models/Invoice.ts';
import { PaymentAllocationModel } from '../src/models/PaymentAllocation.ts';
import { ProductModel } from '../src/models/Product.ts';
import { ShopModel } from '../src/models/Shop.ts';
import { ShopHolidayModel } from '../src/models/ShopHoliday.ts';
import { ShopSubscriptionModel } from '../src/models/ShopSubscription.ts';
import { TemporaryDeliveryAssignmentModel } from '../src/models/TemporaryDeliveryAssignment.ts';
import { UserModel } from '../src/models/User.ts';
import { listInvoices } from '../src/services/billingService.ts';
import {
  createCustomerDeliveryException,
  updateCustomerDeliveryException,
} from '../src/services/customerDeliveryExceptionService.ts';
import { getShopDeliverySummary } from '../src/services/deliveryQueryService.ts';
import {
  buildFulfilmentOperationsCsv,
  buildMonthlyInvoicesCsv,
  buildUnbilledDeliveriesCsv,
} from '../src/services/financeCsvService.ts';
import {
  getBillingReport,
  getFulfilmentOperationsReport,
  getUnbilledDeliveriesReport,
} from '../src/services/financeReportService.ts';
import { confirmPickupItem } from '../src/services/pickupService.ts';
import { createCustomerSubscription } from '../src/services/customerSubscriptionService.ts';
import { getEmployeeDashboard } from '../src/controllers/employeeController.ts';
import { getShopDashboard } from '../src/controllers/shopController.ts';
import { buildPermissionsForResponsibility } from '../src/utils/permissions.ts';
import { getIstBusinessDateString } from '../src/utils/dateTime.ts';
import {
  billingSummaryQuerySchema,
  fulfilmentOperationsReportQuerySchema,
} from '../src/validators/schemas.ts';

function mockChain<T>(value: T) {
  const chain: Record<string, unknown> = {
    sort: () => chain,
    select: () => chain,
    session: () => chain,
    skip: () => chain,
    limit: () => chain,
    populate: () => chain,
    lean: async () => value,
    then: (resolve: (v: T) => unknown, reject?: (e: unknown) => unknown) =>
      Promise.resolve(value).then(resolve, reject),
  };
  return chain;
}

function stubNoTransaction() {
  vi.spyOn(mongoose, 'startSession').mockResolvedValue({
    withTransaction: async (fn: () => Promise<unknown>) => fn(),
    endSession: async () => undefined,
    inTransaction: () => false,
  } as unknown as mongoose.ClientSession);
}

describe('Phase 8.13.5 — Pickup Reports, Dashboard & Final Acceptance', () => {
  const shopId = new mongoose.Types.ObjectId();
  const ownerUserId = new mongoose.Types.ObjectId();
  const empUserId = new mongoose.Types.ObjectId();
  const homeEmpUserId = new mongoose.Types.ObjectId();
  const empProfileId = new mongoose.Types.ObjectId();
  const custHomeId = new mongoose.Types.ObjectId();
  const custPickupId = new mongoose.Types.ObjectId();
  const custMixedId = new mongoose.Types.ObjectId();
  const milkProdId = new mongoose.Types.ObjectId();
  const curdProdId = new mongoose.Types.ObjectId();

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // -------------------------------------------------------------------------
  // 1. Shop Owner Dashboard Delivery & Pickup Summary + Hiding Logic
  // -------------------------------------------------------------------------
  it('aggregates home delivery, pickup, partial pickup, cancelled/not-collected quantities, extras without double-counting, and product totals', async () => {
    const today = getIstBusinessDateString();

    vi.spyOn(DeliveryStopModel, 'find').mockReturnValue(
      mockChain([
        {
          _id: new mongoose.Types.ObjectId(),
          shopId,
          customerId: custHomeId,
          deliveryDate: today,
          deliveryShift: 'MORNING',
          fulfilmentMode: FULFILMENT_MODES.HOME_DELIVERY,
          hasMixedFulfilment: false,
          status: DELIVERY_STOP_STATUS.DELIVERED,
          pickupStatus: null,
        },
        {
          _id: new mongoose.Types.ObjectId(),
          shopId,
          customerId: custMixedId,
          deliveryDate: today,
          deliveryShift: 'MORNING',
          fulfilmentMode: FULFILMENT_MODES.HOME_DELIVERY,
          hasMixedFulfilment: true,
          status: DELIVERY_STOP_STATUS.PENDING,
          pickupStatus: PICKUP_STOP_STATUS.PARTIALLY_COLLECTED,
        },
        {
          _id: new mongoose.Types.ObjectId(),
          shopId,
          customerId: custPickupId,
          deliveryDate: today,
          deliveryShift: 'EVENING',
          fulfilmentMode: FULFILMENT_MODES.STORE_PICKUP,
          hasMixedFulfilment: false,
          status: DELIVERY_STOP_STATUS.PENDING,
          pickupStatus: PICKUP_STOP_STATUS.PENDING,
        },
      ]) as never
    );

    vi.spyOn(DeliveryItemModel, 'find').mockReturnValue(
      mockChain([
        // Home delivery: 1000ml scheduled & delivered = 1000ml (Rs 70)
        {
          _id: new mongoose.Types.ObjectId(),
          productId: milkProdId,
          productNameSnapshot: 'Buffalo Milk',
          baseUnitSnapshot: PRODUCT_BASE_UNITS.ML,
          displayUnitSnapshot: PRODUCT_DISPLAY_UNITS.LITRE,
          fulfilmentMode: FULFILMENT_MODES.HOME_DELIVERY,
          sourceType: 'SUBSCRIPTION',
          status: DELIVERY_ITEM_STATUS.DELIVERED,
          pickupStatus: null,
          scheduledQuantityBase: 1000,
          deliveredQuantityBase: 1000,
          extraQuantityBase: 0,
          estimatedAmountPaise: 7000,
          actualAmountPaise: 7000,
          rateStatus: DELIVERY_RATE_STATUS.RESOLVED,
        },
        // Home delivery: 500ml not delivered
        {
          _id: new mongoose.Types.ObjectId(),
          productId: milkProdId,
          productNameSnapshot: 'Buffalo Milk',
          baseUnitSnapshot: PRODUCT_BASE_UNITS.ML,
          displayUnitSnapshot: PRODUCT_DISPLAY_UNITS.LITRE,
          fulfilmentMode: FULFILMENT_MODES.HOME_DELIVERY,
          sourceType: 'SUBSCRIPTION',
          status: DELIVERY_ITEM_STATUS.NOT_DELIVERED,
          pickupStatus: null,
          scheduledQuantityBase: 500,
          deliveredQuantityBase: 0,
          extraQuantityBase: 0,
          estimatedAmountPaise: 3500,
          actualAmountPaise: 0,
          rateStatus: DELIVERY_RATE_STATUS.RESOLVED,
        },
        // Store pickup: 1000ml scheduled + 250ml inline extra -> deliveredQuantityBase = 1250ml total (Rs 87.50)
        // Must NOT double-count extraQuantityBase into deliveredQuantityBase!
        {
          _id: new mongoose.Types.ObjectId(),
          productId: milkProdId,
          productNameSnapshot: 'Buffalo Milk',
          baseUnitSnapshot: PRODUCT_BASE_UNITS.ML,
          displayUnitSnapshot: PRODUCT_DISPLAY_UNITS.LITRE,
          fulfilmentMode: FULFILMENT_MODES.STORE_PICKUP,
          sourceType: 'SUBSCRIPTION',
          status: DELIVERY_ITEM_STATUS.DELIVERED,
          pickupStatus: PICKUP_ITEM_STATUS.COLLECTED,
          scheduledQuantityBase: 1000,
          deliveredQuantityBase: 1250,
          extraQuantityBase: 250,
          estimatedAmountPaise: 7000,
          actualAmountPaise: 8750,
          rateStatus: DELIVERY_RATE_STATUS.RESOLVED,
        },
        // Store pickup partial: 1000ml scheduled, 600ml collected (shortfall 400ml, Rs 42)
        {
          _id: new mongoose.Types.ObjectId(),
          productId: milkProdId,
          productNameSnapshot: 'Buffalo Milk',
          baseUnitSnapshot: PRODUCT_BASE_UNITS.ML,
          displayUnitSnapshot: PRODUCT_DISPLAY_UNITS.LITRE,
          fulfilmentMode: FULFILMENT_MODES.STORE_PICKUP,
          sourceType: 'SUBSCRIPTION',
          status: DELIVERY_ITEM_STATUS.DELIVERED,
          pickupStatus: PICKUP_ITEM_STATUS.PARTIALLY_COLLECTED,
          scheduledQuantityBase: 1000,
          deliveredQuantityBase: 600,
          extraQuantityBase: 0,
          estimatedAmountPaise: 7000,
          actualAmountPaise: 4200,
          rateStatus: DELIVERY_RATE_STATUS.RESOLVED,
        },
        // Store pickup not collected: 500g curd
        {
          _id: new mongoose.Types.ObjectId(),
          productId: curdProdId,
          productNameSnapshot: 'Fresh Curd',
          baseUnitSnapshot: PRODUCT_BASE_UNITS.GRAM,
          displayUnitSnapshot: PRODUCT_DISPLAY_UNITS.KG,
          fulfilmentMode: FULFILMENT_MODES.STORE_PICKUP,
          sourceType: 'SUBSCRIPTION',
          status: DELIVERY_ITEM_STATUS.NOT_DELIVERED,
          pickupStatus: PICKUP_ITEM_STATUS.NOT_COLLECTED,
          scheduledQuantityBase: 500,
          deliveredQuantityBase: 0,
          extraQuantityBase: 0,
          estimatedAmountPaise: 4500,
          actualAmountPaise: 0,
          rateStatus: DELIVERY_RATE_STATUS.RESOLVED,
        },
        // Cancelled pickup: 500g curd (excluded from scheduled total, tracked in cancelled total)
        {
          _id: new mongoose.Types.ObjectId(),
          productId: curdProdId,
          productNameSnapshot: 'Fresh Curd',
          baseUnitSnapshot: PRODUCT_BASE_UNITS.GRAM,
          displayUnitSnapshot: PRODUCT_DISPLAY_UNITS.KG,
          fulfilmentMode: FULFILMENT_MODES.STORE_PICKUP,
          sourceType: 'SUBSCRIPTION',
          status: DELIVERY_ITEM_STATUS.CANCELLED,
          pickupStatus: PICKUP_ITEM_STATUS.CANCELLED,
          scheduledQuantityBase: 500,
          deliveredQuantityBase: 0,
          extraQuantityBase: 0,
          estimatedAmountPaise: 4500,
          actualAmountPaise: 0,
          rateStatus: DELIVERY_RATE_STATUS.RESOLVED,
        },
      ]) as never
    );

    const summary = await getShopDeliverySummary({
      shopId,
      date: today,
      shift: 'ALL',
    });

    expect(summary.stops.total).toBe(2);
    expect(summary.stops.delivered).toBe(1);
    expect(summary.stops.pending).toBe(1);

    expect(summary.pickup.stops.total).toBe(2);
    expect(summary.pickup.stops.partiallyCollected).toBe(1);
    expect(summary.pickup.stops.pending).toBe(1);

    expect(summary.pickup.items).toMatchObject({
      total: 4,
      collected: 1,
      partiallyCollected: 1,
      notCollected: 1,
      cancelled: 1,
      pending: 0,
    });

    // Critical check: extra 250ml is ALREADY in 1250ml, so pickupActualBase = 1250 + 600 = 1850ml (NOT 2100ml!)
    expect(summary.quantities).toMatchObject({
      homeDeliveryScheduledBase: 1500,
      homeDeliveryActualBase: 1000,
      homeDeliveryNotDeliveredBase: 500,
      pickupScheduledBase: 2500,
      pickupActualBase: 1850,
      pickupExtraIncludedBase: 250,
      pickupPartialShortfallBase: 400,
      pickupNotCollectedBase: 500,
      pickupCancelledBase: 500,
      combinedScheduledBase: 4000,
      combinedActualBase: 2850,
      combinedExtraIncludedBase: 250,
      combinedCancelledBase: 500,
      combinedNotCollectedOrDeliveredBase: 1000,
    });

    // Supply value: 7000 (home) + 8750 + 4200 (pickup) = 19950 paise (Rs 199.50)
    expect(summary.actualDeliveredAmountPaiseTotal).toBe(7000);
    expect(summary.storePickupActualCollectedAmountPaiseTotal).toBe(12950);
    expect(summary.combinedSupplyValuePaiseTotal).toBe(19950);

    const milk = summary.productTotals.find((p) => p.productName === 'Buffalo Milk');
    expect(milk).toMatchObject({
      scheduledQuantityBase: 1500,
      deliveredQuantityBase: 1000,
      pickupScheduledQuantityBase: 2000,
      pickupCollectedQuantityBase: 1850,
      combinedActualQuantityBase: 2850,
      extraQuantityBase: 250,
      notDeliveredQuantityBase: 500,
      notCollectedQuantityBase: 0,
      cancelledQuantityBase: 0,
      combinedSupplyValuePaise: 19950,
    });
  });

  it('keeps pickupEnabled=false and hasPickupActivity=false on Shop Dashboard for legacy home-delivery shops', async () => {
    const today = getIstBusinessDateString();

    vi.spyOn(ShopModel, 'findById').mockReturnValue(
      mockChain({
        _id: shopId,
        shopCode: 'SH-LEGACY',
        shopName: 'Legacy Dairy',
        status: 'ACTIVE',
        storePickupSettings: { enabled: false },
      }) as never
    );

    const req = {
      tenantShopId: shopId,
      auth: {
        user: { _id: ownerUserId, role: USER_ROLES.SHOP_OWNER },
        shop: {
          _id: shopId,
          shopCode: 'SH-LEGACY',
          shopName: 'Legacy Dairy',
          status: 'ACTIVE',
          storePickupSettings: { enabled: false },
          toJSON() {
            return this;
          },
        },
      },
      subscriptionRecord: {
        _id: new mongoose.Types.ObjectId(),
        status: 'ACTIVE',
        planId: { code: 'GROWTH', name: 'Growth', customerLimit: 100, employeeLimit: 3 },
      },
      subscriptionState: { effectiveStatus: 'ACTIVE', isReadOnly: false, warnings: [] },
    } as unknown as Request;

    // Mock parallel dependencies inside getShopDashboard
    const { ShopSubscriptionModel } = await import('../src/models/ShopSubscription.ts');
    const { PlatformSettingsModel } = await import('../src/models/PlatformSettings.ts');
    const { CustomerPaymentModel } = await import('../src/models/CustomerPayment.ts');
    const { CustomerRefundModel } = await import('../src/models/CustomerRefund.ts');
    const { ExpenseModel } = await import('../src/models/Expense.ts');

    vi.spyOn(ShopSubscriptionModel, 'findOne').mockReturnValue(
      mockChain({ planId: { code: 'GROWTH', name: 'Growth', customerLimit: 100, employeeLimit: 3 } }) as never
    );
    vi.spyOn(PlatformSettingsModel, 'findOne').mockReturnValue(mockChain(null) as never);
    vi.spyOn(CustomerModel, 'find').mockReturnValue(mockChain([]) as never);
    vi.spyOn(EmployeeProfileModel, 'find').mockReturnValue(mockChain([]) as never);
    vi.spyOn(UserModel, 'countDocuments').mockResolvedValue(0 as never);
    vi.spyOn(DeliveryRouteModel, 'countDocuments').mockResolvedValue(1 as never);
    vi.spyOn(ProductModel, 'find').mockReturnValue(mockChain([]) as never);
    vi.spyOn(CustomerSubscriptionModel, 'find').mockReturnValue(mockChain([]) as never);
    vi.spyOn(CustomerSubscriptionRevisionModel, 'find').mockReturnValue(mockChain([]) as never);
    vi.spyOn(CustomerDeliveryExceptionModel, 'find').mockReturnValue(mockChain([]) as never);
    vi.spyOn(ShopHolidayModel, 'find').mockReturnValue(mockChain([]) as never);
    vi.spyOn(EmployeeLeaveModel, 'find').mockReturnValue(mockChain([]) as never);
    vi.spyOn(TemporaryDeliveryAssignmentModel, 'find').mockReturnValue(mockChain([]) as never);
    vi.spyOn(DeliveryStopModel, 'find').mockReturnValue(
      mockChain([
        {
          _id: new mongoose.Types.ObjectId(),
          shopId,
          customerId: custHomeId,
          deliveryDate: today,
          deliveryShift: 'MORNING',
          fulfilmentMode: FULFILMENT_MODES.HOME_DELIVERY,
          hasMixedFulfilment: false,
          status: DELIVERY_STOP_STATUS.DELIVERED,
        },
      ]) as never
    );
    vi.spyOn(DeliveryItemModel, 'find').mockReturnValue(mockChain([]) as never);
    vi.spyOn(DeliveryItemModel, 'countDocuments').mockResolvedValue(0 as never);
    vi.spyOn(InvoiceModel, 'find').mockReturnValue(mockChain([]) as never);
    vi.spyOn(PaymentAllocationModel, 'find').mockReturnValue(mockChain([]) as never);
    vi.spyOn(CustomerPaymentModel, 'find').mockReturnValue(mockChain([]) as never);
    vi.spyOn(ExpenseModel, 'find').mockReturnValue(mockChain([]) as never);
    vi.spyOn(CustomerRefundModel, 'find').mockReturnValue(mockChain([]) as never);
    vi.spyOn(BillingPeriodModel, 'findOne').mockReturnValue(mockChain(null) as never);

    let capturedPayload: Record<string, unknown> | null = null;
    const res = {
      status: vi.fn(() => res),
      json: vi.fn((body: { data: Record<string, unknown> }) => {
        capturedPayload = body.data;
        return res;
      }),
    } as unknown as Response;

    await getShopDashboard(req, res);
    expect(capturedPayload).toBeTruthy();

    const phase4Summary = capturedPayload!.phase4Summary as Record<string, unknown>;
    expect(phase4Summary.pickupEnabled).toBe(false);
    expect(phase4Summary.hasPickupActivity).toBe(false);
    expect((phase4Summary.pickup as { items: { total: number } }).items.total).toBe(0);
  });

  // -------------------------------------------------------------------------
  // 2. Unified Monthly Billing Report, Fulfilment Filtering & CSV Exports
  // -------------------------------------------------------------------------
  it('filters billing report & invoices by fulfilmentMode with legacy fallback and formula-safe CSV export', async () => {
    const legacyHomeInvId = new mongoose.Types.ObjectId();
    const pickupInvId = new mongoose.Types.ObjectId();
    const mixedInvId = new mongoose.Types.ObjectId();

    const sampleInvoices = [
      // Legacy invoice (zero explicit homeDeliveryItemCount/storePickupItemCount -> treated as HOME_DELIVERY)
      {
        _id: legacyHomeInvId,
        shopId,
        customerId: custHomeId,
        billingMonth: '2026-12',
        invoiceNumber: 'INV-202612-0001',
        invoiceType: 'MONTHLY_CYCLE',
        invoiceStatus: INVOICE_STATUS.POSTED,
        paymentStatus: INVOICE_PAYMENT_STATUS.PAID,
        issueDate: '2026-12-31',
        dueDate: '2027-01-05',
        deliveredCalendarDaysCount: 30,
        deliveredVisitsCount: 30,
        homeDeliveryItemCount: 0,
        storePickupItemCount: 0,
        homeDeliverySubtotalPaise: 0,
        storePickupSubtotalPaise: 0,
        deliverySubtotalPaise: 210000,
        additionalChargePaise: 0,
        discountPaise: 0,
        invoiceTotalPaise: 210000,
        customerSnapshot: {
          customerCode: 'C-001',
          fullName: '=HYPERLINK("http://evil")',
          mobile: '9876543210',
        },
      },
      // Pure pickup invoice
      {
        _id: pickupInvId,
        shopId,
        customerId: custPickupId,
        billingMonth: '2026-12',
        invoiceNumber: 'INV-202612-0002',
        invoiceType: 'MONTHLY_CYCLE',
        invoiceStatus: INVOICE_STATUS.POSTED,
        paymentStatus: INVOICE_PAYMENT_STATUS.UNPAID,
        issueDate: '2026-12-31',
        dueDate: '2027-01-05',
        deliveredCalendarDaysCount: 25,
        deliveredVisitsCount: 25,
        homeDeliveryItemCount: 0,
        storePickupItemCount: 25,
        homeDeliverySubtotalPaise: 0,
        storePickupSubtotalPaise: 175000,
        deliverySubtotalPaise: 175000,
        additionalChargePaise: 0,
        discountPaise: 0,
        invoiceTotalPaise: 175000,
        customerSnapshot: {
          customerCode: 'C-002',
          fullName: 'Pickup Customer',
          mobile: '9876543211',
        },
      },
      // Mixed invoice (appears in BOTH HOME_DELIVERY and STORE_PICKUP filters)
      {
        _id: mixedInvId,
        shopId,
        customerId: custMixedId,
        billingMonth: '2026-12',
        invoiceNumber: 'INV-202612-0003',
        invoiceType: 'MONTHLY_CYCLE',
        invoiceStatus: INVOICE_STATUS.POSTED,
        paymentStatus: INVOICE_PAYMENT_STATUS.PARTIALLY_PAID,
        issueDate: '2026-12-31',
        dueDate: '2027-01-05',
        deliveredCalendarDaysCount: 28,
        deliveredVisitsCount: 35,
        homeDeliveryItemCount: 20,
        storePickupItemCount: 15,
        homeDeliverySubtotalPaise: 140000,
        storePickupSubtotalPaise: 105000,
        deliverySubtotalPaise: 245000,
        additionalChargePaise: 5000,
        discountPaise: 0,
        invoiceTotalPaise: 250000,
        customerSnapshot: {
          customerCode: 'C-003',
          fullName: 'Hybrid Customer',
          mobile: '9876543212',
        },
      },
    ];

    expect(
      billingSummaryQuerySchema.safeParse({
        billingMonth: '2026-12',
        fulfilmentMode: 'STORE_PICKUP',
      }).success
    ).toBe(true);

    vi.spyOn(InvoiceModel, 'find').mockImplementation(((query?: Record<string, unknown>) => {
      if (query && 'storePickupItemCount' in query) {
        return mockChain(
          sampleInvoices.filter((inv) => inv.storePickupItemCount > 0)
        ) as never;
      }
      return mockChain(sampleInvoices) as never;
    }) as never);
    vi.spyOn(InvoiceModel, 'countDocuments').mockResolvedValue(3 as never);
    vi.spyOn(PaymentAllocationModel, 'find').mockReturnValue(mockChain([]) as never);

    const pickupReport = await getBillingReport(shopId, '2026-12', 'STORE_PICKUP');
    expect(pickupReport.fulfilmentMode).toBe('STORE_PICKUP');
    expect(pickupReport.items).toHaveLength(2);
    expect(pickupReport.summary).toMatchObject({
      postedCount: 2,
      totalBilledPaise: 425000,
    });
    expect(pickupReport.fulfilmentBreakdown).toMatchObject({
      storePickupInvoicesCount: 1,
      mixedInvoicesCount: 1,
      homeDeliverySubtotalPaise: 140000,
      storePickupSubtotalPaise: 280000,
    });

    // Check ALL billing report computes legacy HOME_DELIVERY fallback, STORE_PICKUP, and MIXED
    const allBillingReport = await getBillingReport(shopId, '2026-12', 'ALL');
    expect(allBillingReport.items).toHaveLength(3);
    expect(
      allBillingReport.items.find((i) => i.invoiceNumber === 'INV-202612-0001')
        ?.fulfilmentComposition
    ).toBe('HOME_DELIVERY');
    expect(
      allBillingReport.items.find((i) => i.invoiceNumber === 'INV-202612-0002')
        ?.fulfilmentComposition
    ).toBe('STORE_PICKUP');
    expect(
      allBillingReport.items.find((i) => i.invoiceNumber === 'INV-202612-0003')
        ?.fulfilmentComposition
    ).toBe('MIXED');

    // Verify listInvoices ALL mode returns all 3 records
    const listedAll = await listInvoices({
      shopId,
      billingMonth: '2026-12',
      fulfilmentMode: 'ALL',
      page: 1,
      limit: 50,
    });
    expect(listedAll.items).toHaveLength(3);

    // CSV formula-injection neutralization check + fulfilment columns
    const csv = buildMonthlyInvoicesCsv(sampleInvoices as unknown as Array<Record<string, unknown>>);
    expect(csv).toContain('Fulfilment Composition');
    expect(csv).toContain('Home Delivery Subtotal (INR)');
    expect(csv).toContain('Store Pickup Subtotal (INR)');
    expect(csv).toContain("'=HYPERLINK");
    expect(csv).not.toMatch(/\n=HYPERLINK|,"=HYPERLINK/);
  });

  // -------------------------------------------------------------------------
  // 3. Unbilled Deliveries Report + CSV Filtering
  // -------------------------------------------------------------------------
  it('filters unbilled deliveries report by fulfilmentMode and exports extra quantities clearly', async () => {
    vi.spyOn(DeliveryItemModel, 'find').mockReturnValue(
      mockChain([
        {
          _id: new mongoose.Types.ObjectId(),
          customerId: custPickupId,
          productId: milkProdId,
          deliveryDate: '2026-12-10',
          deliveryShift: 'MORNING',
          fulfilmentMode: FULFILMENT_MODES.STORE_PICKUP,
          pickupStatus: PICKUP_ITEM_STATUS.COLLECTED,
          productNameSnapshot: 'Buffalo Milk',
          baseUnitSnapshot: PRODUCT_BASE_UNITS.ML,
          displayUnitSnapshot: PRODUCT_DISPLAY_UNITS.LITRE,
          scheduledQuantityBase: 1000,
          deliveredQuantityBase: 1250,
          extraQuantityBase: 250,
          actualAmountPaise: 8750,
          rateStatus: DELIVERY_RATE_STATUS.RESOLVED,
          billingLockStatus: DELIVERY_BILLING_LOCK_STATUS.UNLOCKED,
          status: DELIVERY_ITEM_STATUS.DELIVERED,
          sourceType: 'SUBSCRIPTION',
        },
      ]) as never
    );
    vi.spyOn(CustomerModel, 'find').mockReturnValue(
      mockChain([
        {
          _id: custPickupId,
          customerCode: 'C-002',
          fullName: '+Pickup Unbilled',
          mobile: '9999988888',
          openingBalanceAsOfDate: '2026-12-01',
        },
      ]) as never
    );

    const unbilled = await getUnbilledDeliveriesReport(
      shopId,
      '2026-12',
      FULFILMENT_MODES.STORE_PICKUP
    );
    expect(unbilled.fulfilmentMode).toBe(FULFILMENT_MODES.STORE_PICKUP);
    expect(unbilled.summary).toMatchObject({
      itemsCount: 1,
      totalUnbilledPaise: 8750,
      storePickupCount: 1,
      storePickupPaise: 8750,
      homeDeliveryCount: 0,
      homeDeliveryPaise: 0,
    });

    const csv = buildUnbilledDeliveriesCsv(unbilled.items as unknown as Array<Record<string, unknown>>);
    expect(csv).toContain('STORE_PICKUP');
    expect(csv).toContain('Included Extra Qty (Base)');
    expect(csv).toContain("'+Pickup Unbilled");
  });

  // -------------------------------------------------------------------------
  // 4. Fulfilment & Operations Report + CSV Export
  // -------------------------------------------------------------------------
  it('builds Fulfilment & Operations report covering daily quantities, hybrid/pickup subscriptions, non-financial employee activity, product consumption, and pending/uncollected list', async () => {
    expect(
      fulfilmentOperationsReportQuerySchema.safeParse({
        fromDate: '2026-12-01',
        toDate: '2026-12-10',
        fulfilmentMode: 'ALL',
        shift: 'ALL',
      }).success
    ).toBe(true);

    const mixedStaffUserId = new mongoose.Types.ObjectId();

    vi.spyOn(DeliveryItemModel, 'find').mockReturnValue(
      mockChain([
        {
          _id: new mongoose.Types.ObjectId(),
          customerId: custHomeId,
          productId: milkProdId,
          deliveryDate: '2026-12-10',
          deliveryShift: 'MORNING',
          fulfilmentMode: FULFILMENT_MODES.HOME_DELIVERY,
          sourceType: 'SUBSCRIPTION',
          status: DELIVERY_ITEM_STATUS.DELIVERED,
          pickupStatus: null,
          scheduledQuantityBase: 1000,
          deliveredQuantityBase: 1000,
          extraQuantityBase: 0,
          actualAmountPaise: 7000,
          deliveredBy: mixedStaffUserId,
          collectedBy: null,
        },
        {
          _id: new mongoose.Types.ObjectId(),
          customerId: custPickupId,
          productId: milkProdId,
          deliveryDate: '2026-12-10',
          deliveryShift: 'EVENING',
          fulfilmentMode: FULFILMENT_MODES.STORE_PICKUP,
          sourceType: 'SUBSCRIPTION',
          status: DELIVERY_ITEM_STATUS.DELIVERED,
          pickupStatus: PICKUP_ITEM_STATUS.PARTIALLY_COLLECTED,
          scheduledQuantityBase: 1000,
          deliveredQuantityBase: 750,
          extraQuantityBase: 250,
          actualAmountPaise: 5250,
          deliveredBy: mixedStaffUserId,
          collectedBy: mixedStaffUserId,
          completionReason: 'Counter stock short',
        },
      ]) as never
    );

    vi.spyOn(CustomerModel, 'find').mockReturnValue(
      mockChain([
        { _id: custHomeId, customerCode: 'C-001', fullName: 'Asha Home', mobile: '9000000001', status: CUSTOMER_STATUS.ACTIVE },
        { _id: custPickupId, customerCode: 'C-002', fullName: 'Ravi Pickup', mobile: '9000000002', status: CUSTOMER_STATUS.ACTIVE },
      ]) as never
    );
    vi.spyOn(ProductModel, 'find').mockReturnValue(
      mockChain([
        { _id: milkProdId, name: 'Buffalo Milk', baseUnit: PRODUCT_BASE_UNITS.ML, displayUnit: PRODUCT_DISPLAY_UNITS.LITRE, status: PRODUCT_STATUS.ACTIVE },
      ]) as never
    );
    vi.spyOn(CustomerSubscriptionModel, 'find').mockReturnValue(
      mockChain([
        {
          _id: new mongoose.Types.ObjectId(),
          customerId: custHomeId,
          productId: milkProdId,
          subscriptionCode: 'SUB-1',
          deliveryShift: SUBSCRIPTION_DELIVERY_SHIFTS.MORNING,
          fulfilmentMode: SUBSCRIPTION_FULFILMENT_MODES.HYBRID,
          hybridFulfilmentSchedule: { defaultMode: FULFILMENT_MODES.HOME_DELIVERY },
          status: CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE,
        },
        {
          _id: new mongoose.Types.ObjectId(),
          customerId: custPickupId,
          productId: milkProdId,
          subscriptionCode: 'SUB-2',
          deliveryShift: SUBSCRIPTION_DELIVERY_SHIFTS.EVENING,
          fulfilmentMode: SUBSCRIPTION_FULFILMENT_MODES.STORE_PICKUP,
          status: CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE,
        },
      ]) as never
    );
    vi.spyOn(EmployeeProfileModel, 'find').mockReturnValue(
      mockChain([
        {
          _id: empProfileId,
          userId: mixedStaffUserId,
          employeeCode: 'EMP-07',
          permissions: buildPermissionsForResponsibility(
            EMPLOYEE_RESPONSIBILITY_MODES.HOME_DELIVERY_AND_STORE_PICKUP
          ),
          status: EMPLOYEE_PROFILE_STATUS.ACTIVE,
        },
      ]) as never
    );
    vi.spyOn(UserModel, 'find').mockReturnValue(
      mockChain([
        { _id: mixedStaffUserId, name: 'Kiran Both', mobile: '9111111111' },
      ]) as never
    );
    vi.spyOn(CustomerSubscriptionRevisionModel, 'find').mockReturnValue(
      mockChain([]) as never
    );

    const ops = await getFulfilmentOperationsReport({
      shopId,
      fromDate: '2026-12-10',
      toDate: '2026-12-10',
      fulfilmentMode: 'ALL',
      shift: 'ALL',
    });

    expect(ops.summary).toMatchObject({
      homeDeliveryDeliveredCount: 1,
      pickupPartiallyCollectedCount: 1,
      pickupPartialShortfallQuantityBase: 250,
      totalScheduledQuantityBase: 2000,
      totalActualQuantityBase: 1750,
      totalExtraIncludedQuantityBase: 250,
      homeDeliverySupplyValuePaise: 7000,
      storePickupSupplyValuePaise: 5250,
      combinedMilkSupplyValuePaise: 12250,
    });

    // Hybrid + Store Pickup subscriptions enumerated accurately
    expect(ops.subscriptionModes.totals).toMatchObject({
      totalActiveOrPaused: 2,
      hybridCount: 1,
      storePickupCount: 1,
    });
    expect(ops.subscriptionModes.items[0].deliveryShift).toBe('MORNING');

    // Staff activity stays consolidated & non-financial (zero paise fields)
    expect(ops.employeeActivity).toHaveLength(1);
    expect(ops.employeeActivity[0]).toMatchObject({
      employeeCode: 'EMP-07',
      operationalResponsibility: EMPLOYEE_RESPONSIBILITY_MODES.HOME_DELIVERY_AND_STORE_PICKUP,
      homeDeliveryCompletedCount: 1,
      homeDeliveryQuantityBase: 1000,
      pickupPartiallyCollectedCount: 1,
      pickupQuantityBase: 750,
      totalActionsCount: 2,
    });
    expect((ops.employeeActivity[0] as unknown as Record<string, unknown>).supplyValuePaise).toBeUndefined();

    // Pending/uncollected catches partial shortfall of 250ml
    expect(ops.pendingAndUncollected).toHaveLength(1);
    expect(ops.pendingAndUncollected[0].uncollectedOrPendingQuantityBase).toBe(250);

    const opsCsv = buildFulfilmentOperationsCsv(ops as unknown as Parameters<typeof buildFulfilmentOperationsCsv>[0]);
    expect(opsCsv).toContain('DAILY_QUANTITY');
    expect(opsCsv).toContain('PRODUCT_CONSUMPTION');
    expect(opsCsv).toContain('EMPLOYEE_ACTIVITY');
    expect(opsCsv).toContain('PENDING_OR_UNCOLLECTED');
    expect(opsCsv).toContain('Kiran Both');
  });

  // -------------------------------------------------------------------------
  // 5. Employee Dashboard Isolation (Pickup-Only vs Dual-Role, Non-Financial)
  // -------------------------------------------------------------------------
  it('exposes non-financial todayPickupSummary to pickup-authorized staff and hides route/delivery counts for STORE_PICKUP_ONLY', async () => {
    const pickupPerms = buildPermissionsForResponsibility(
      EMPLOYEE_RESPONSIBILITY_MODES.STORE_PICKUP_ONLY
    );

    vi.spyOn(ShopSubscriptionModel, 'findOne').mockReturnValue(
      mockChain({
        status: 'ACTIVE',
        moduleEntitlements: [
          {
            module: 'DELIVERY',
            status: 'ACTIVE',
            source: 'PLATFORM_GRANTED',
            effectiveFrom: new Date('2025-01-01T00:00:00Z'),
            expiresAt: null,
            isComplimentary: false,
            reason: null,
          },
          {
            module: 'PICKUP',
            status: 'ACTIVE',
            source: 'PLATFORM_GRANTED',
            effectiveFrom: new Date('2025-01-01T00:00:00Z'),
            expiresAt: null,
            isComplimentary: false,
            reason: null,
          },
        ],
      }) as never
    );

    vi.spyOn(ShopModel, 'findById').mockReturnValue(
      mockChain({
        _id: shopId,
        shopCode: 'SH-1',
        shopName: 'Fresh Dairy',
        city: 'Hyderabad',
        state: 'Telangana',
        timezone: 'Asia/Kolkata',
        status: 'ACTIVE',
      }) as never
    );
    vi.spyOn(EmployeeProfileModel, 'findOne').mockReturnValue(
      mockChain({
        _id: empProfileId,
        shopId,
        userId: empUserId,
        employeeCode: 'EMP-PICK',
        assignedRouteIds: [],
        permissions: pickupPerms,
        status: EMPLOYEE_PROFILE_STATUS.ACTIVE,
      }) as never
    );
    vi.spyOn(EmployeeLeaveModel, 'find').mockReturnValue(mockChain([]) as never);
    vi.spyOn(DeliveryStopModel, 'countDocuments').mockResolvedValue(2 as never);
    vi.spyOn(DeliveryItemModel, 'find').mockReturnValue(
      mockChain([
        {
          status: DELIVERY_ITEM_STATUS.PENDING,
          pickupStatus: PICKUP_ITEM_STATUS.PENDING,
          scheduledQuantityBase: 1000,
          deliveredQuantityBase: 0,
          collectedBy: null,
          deliveredBy: null,
        },
        {
          status: DELIVERY_ITEM_STATUS.DELIVERED,
          pickupStatus: PICKUP_ITEM_STATUS.COLLECTED,
          scheduledQuantityBase: 500,
          deliveredQuantityBase: 500,
          collectedBy: empUserId,
          deliveredBy: empUserId,
        },
      ]) as never
    );

    const customerSpy = vi.spyOn(CustomerModel, 'countDocuments');

    const req = {
      tenantShopId: shopId,
      auth: {
        user: {
          _id: empUserId,
          role: USER_ROLES.DELIVERY_EMPLOYEE,
          toJSON: () => ({ _id: String(empUserId), name: 'Counter Staff', role: USER_ROLES.DELIVERY_EMPLOYEE }),
        },
      },
    } as unknown as Request;

    let payload: Record<string, unknown> | null = null;
    const res = {
      status: vi.fn(() => res),
      json: vi.fn((body: { data: Record<string, unknown> }) => {
        payload = body.data;
        return res;
      }),
    } as unknown as Response;

    await getEmployeeDashboard(req, res);

    // Pickup-only staff should NOT trigger customer route count queries or leak financial amounts
    expect(customerSpy).not.toHaveBeenCalled();
    expect(payload).toBeTruthy();
    expect(payload!.operationalResponsibility).toBe(
      EMPLOYEE_RESPONSIBILITY_MODES.STORE_PICKUP_ONLY
    );
    expect(payload!.deliveryAccessAvailable).toBe(false);
    expect(payload!.pickupAccessAvailable).toBe(true);
    expect(payload!.todayPickupSummary).toMatchObject({
      scheduledStopsCount: 2,
      scheduledItemsCount: 2,
      pendingCount: 1,
      collectedCount: 1,
      handledByEmployeeCount: 1,
    });
    const serialized = JSON.stringify(payload);
    expect(serialized).not.toMatch(/Paise|amount|price|revenue|subtotal|netBalance/i);

    // Also confirm HOME_DELIVERY_ONLY staff receives null todayPickupSummary
    vi.spyOn(EmployeeProfileModel, 'findOne').mockReturnValue(
      mockChain({
        _id: new mongoose.Types.ObjectId(),
        shopId,
        userId: homeEmpUserId,
        employeeCode: 'EMP-HOME',
        assignedRouteIds: [],
        permissions: buildPermissionsForResponsibility(
          EMPLOYEE_RESPONSIBILITY_MODES.HOME_DELIVERY_ONLY
        ),
        status: EMPLOYEE_PROFILE_STATUS.ACTIVE,
      }) as never
    );
    vi.spyOn(CustomerModel, 'countDocuments').mockResolvedValue(5 as never);
    vi.spyOn(DeliveryStopModel, 'find').mockReturnValue(mockChain([]) as never);
    vi.spyOn(TemporaryDeliveryAssignmentModel, 'find').mockReturnValue(mockChain([]) as never);

    let homePayload: Record<string, unknown> | null = null;
    const homeReq = {
      tenantShopId: shopId,
      auth: {
        user: {
          _id: homeEmpUserId,
          role: USER_ROLES.DELIVERY_EMPLOYEE,
          toJSON: () => ({ _id: String(homeEmpUserId), name: 'Home Rider', role: USER_ROLES.DELIVERY_EMPLOYEE }),
        },
      },
    } as unknown as Request;
    const homeRes = {
      status: vi.fn(() => homeRes),
      json: vi.fn((body: { data: Record<string, unknown> }) => {
        homePayload = body.data;
        return homeRes;
      }),
    } as unknown as Response;

    await getEmployeeDashboard(homeReq, homeRes);
    expect(homePayload!.deliveryAccessAvailable).toBe(true);
    expect(homePayload!.pickupAccessAvailable).toBe(false);
    expect(homePayload!.todayPickupSummary).toBeNull();
  });

  // -------------------------------------------------------------------------
  // 6. Activation Gating on FULFILMENT_OVERRIDE & Safe Disablement Behavior
  // -------------------------------------------------------------------------
  it('gates FULFILMENT_OVERRIDE -> STORE_PICKUP with 409 when disabled while keeping existing pickup confirmations functional', async () => {
    const futureDate = '2099-12-20';
    const futureEndDate = '2099-12-22';

    stubNoTransaction();
    vi.spyOn(ShopSubscriptionModel, 'findOne').mockReturnValue(
      mockChain({
        status: 'ACTIVE',
        moduleEntitlements: [
          {
            module: 'DELIVERY',
            status: 'ACTIVE',
            source: 'PLATFORM_GRANTED',
            effectiveFrom: new Date('2025-01-01T00:00:00Z'),
            expiresAt: null,
            isComplimentary: false,
            reason: null,
          },
          {
            module: 'PICKUP',
            status: 'ACTIVE',
            source: 'PLATFORM_GRANTED',
            effectiveFrom: new Date('2025-01-01T00:00:00Z'),
            expiresAt: null,
            isComplimentary: false,
            reason: null,
          },
        ],
      }) as never
    );
    vi.spyOn(DeliveryOperationRequestModel, 'findOne').mockReturnValue(mockChain(null) as never);
    vi.spyOn(BillingPeriodModel, 'findOne').mockReturnValue(mockChain(null) as never);
    vi.spyOn(BillingPeriodModel, 'find').mockReturnValue(mockChain([]) as never);
    vi.spyOn(DeliveryItemModel, 'countDocuments').mockReturnValue(mockChain(0) as never);
    vi.spyOn(CustomerDeliveryExceptionModel, 'find').mockReturnValue(mockChain([]) as never);
    vi.spyOn(CustomerModel, 'findOne').mockReturnValue(
      mockChain({
        _id: custHomeId,
        shopId,
        status: CUSTOMER_STATUS.ACTIVE,
        exceptionLockVersion: 1,
      }) as never
    );
    vi.spyOn(CustomerModel, 'findOneAndUpdate').mockReturnValue(
      mockChain({
        _id: custHomeId,
        shopId,
        status: CUSTOMER_STATUS.ACTIVE,
      }) as never
    );
    vi.spyOn(UserModel, 'findById').mockReturnValue(
      mockChain({
        _id: ownerUserId,
        name: 'Owner Name',
      }) as never
    );

    // 6a. Disabled gate blocks FULFILMENT_OVERRIDE -> STORE_PICKUP creation & modification
    vi.spyOn(ShopModel, 'findById').mockReturnValue(
      mockChain({
        _id: shopId,
        storePickupSettings: { enabled: false },
      }) as never
    );

    await expect(
      createCustomerDeliveryException({
        shopId,
        actorUserId: ownerUserId,
        actorRole: USER_ROLES.SHOP_OWNER,
        input: {
          customerId: String(custHomeId),
          exceptionType: CUSTOMER_DELIVERY_EXCEPTION_TYPES.FULFILMENT_OVERRIDE,
          overrideFulfilmentMode: FULFILMENT_MODES.STORE_PICKUP,
          startDate: futureDate,
          endDateInclusive: futureDate,
          reason: 'Customer visiting store',
        },
      })
    ).rejects.toMatchObject({
      statusCode: 409,
      code: 'STORE_PICKUP_ACTIVATION_GATED',
    });

    await expect(
      createCustomerSubscription(shopId, String(custHomeId), ownerUserId, {
        productId: String(milkProdId),
        quantityBase: 1000,
        frequency: 'DAILY',
        deliveryShift: SUBSCRIPTION_DELIVERY_SHIFTS.MORNING,
        fulfilmentMode: SUBSCRIPTION_FULFILMENT_MODES.HYBRID,
        hybridFulfilmentSchedule: {
          defaultMode: FULFILMENT_MODES.HOME_DELIVERY,
          weekdayModes: { SUNDAY: FULFILMENT_MODES.STORE_PICKUP },
        },
        pricingMode: SUBSCRIPTION_PRICING_MODES.STANDARD_RATE,
      })
    ).rejects.toMatchObject({
      statusCode: 409,
      code: 'STORE_PICKUP_ACTIVATION_GATED',
    });

    // Updating an existing STORE_PICKUP override while gated must also reject with 409
    vi.spyOn(CustomerDeliveryExceptionModel, 'findOne').mockReturnValue(
      mockChain({
        _id: new mongoose.Types.ObjectId(),
        shopId,
        customerId: custHomeId,
        exceptionType: CUSTOMER_DELIVERY_EXCEPTION_TYPES.FULFILMENT_OVERRIDE,
        overrideFulfilmentMode: FULFILMENT_MODES.STORE_PICKUP,
        startDate: futureDate,
        endDateInclusive: futureDate,
        status: 'SCHEDULED',
        version: 1,
      }) as never
    );

    await expect(
      updateCustomerDeliveryException({
        shopId,
        exceptionId: String(new mongoose.Types.ObjectId()),
        actorUserId: ownerUserId,
        actorRole: USER_ROLES.SHOP_OWNER,
        input: {
          endDateInclusive: futureEndDate,
        },
      })
    ).rejects.toMatchObject({
      statusCode: 409,
      code: 'STORE_PICKUP_ACTIVATION_GATED',
    });

    // 6b. Safe disablement: ALREADY existing pending pickup items can STILL be confirmed/completed!
    stubNoTransaction();
    vi.spyOn(BillingPeriodModel, 'findOne').mockReturnValue(mockChain(null) as never);
    vi.spyOn(DeliveryOperationRequestModel, 'findOne').mockReturnValue(mockChain(null) as never);
    vi.spyOn(DeliveryOperationRequestModel, 'create').mockResolvedValue([] as never);
    vi.spyOn(AuditLogModel, 'create').mockResolvedValue([] as never);
    vi.spyOn(DeliveryEventModel, 'create').mockResolvedValue([] as never);

    const existingStopId = new mongoose.Types.ObjectId();
    const existingItemId = new mongoose.Types.ObjectId();
    const itemDoc = {
      _id: existingItemId,
      shopId,
      deliveryStopId: existingStopId,
      customerId: custPickupId,
      productId: milkProdId,
      deliveryDate: '2026-12-10',
      deliveryShift: 'MORNING',
      fulfilmentMode: FULFILMENT_MODES.STORE_PICKUP,
      status: DELIVERY_ITEM_STATUS.PENDING,
      pickupStatus: PICKUP_ITEM_STATUS.PENDING,
      sourceType: 'SUBSCRIPTION',
      productNameSnapshot: 'Buffalo Milk',
      baseUnitSnapshot: PRODUCT_BASE_UNITS.ML,
      displayUnitSnapshot: PRODUCT_DISPLAY_UNITS.LITRE,
      scheduledQuantityBase: 1000,
      deliveredQuantityBase: 0,
      extraQuantityBase: 0,
      pricingModeSnapshot: 'STANDARD_RATE',
      pricePaiseSnapshot: 7000,
      pricingQuantityBaseSnapshot: 1000,
      rateStatus: DELIVERY_RATE_STATUS.RESOLVED,
      estimatedAmountPaise: 7000,
      actualAmountPaise: 0,
      billingLockStatus: DELIVERY_BILLING_LOCK_STATUS.UNLOCKED,
      version: 1,
    };

    vi.spyOn(DeliveryItemModel, 'findOne').mockReturnValue(mockChain(itemDoc) as never);
    vi.spyOn(DeliveryItemModel, 'findOneAndUpdate').mockReturnValue(
      mockChain({
        ...itemDoc,
        status: DELIVERY_ITEM_STATUS.DELIVERED,
        pickupStatus: PICKUP_ITEM_STATUS.COLLECTED,
        deliveredQuantityBase: 1000,
        actualAmountPaise: 7000,
        version: 2,
      }) as never
    );
    vi.spyOn(DeliveryItemModel, 'find').mockReturnValue(
      mockChain([
        {
          ...itemDoc,
          status: DELIVERY_ITEM_STATUS.DELIVERED,
          pickupStatus: PICKUP_ITEM_STATUS.COLLECTED,
        },
      ]) as never
    );
    vi.spyOn(DeliveryStopModel, 'findOne').mockReturnValue(
      mockChain({
        _id: existingStopId,
        shopId,
        fulfilmentMode: FULFILMENT_MODES.STORE_PICKUP,
        status: DELIVERY_STOP_STATUS.PENDING,
        pickupStatus: PICKUP_STOP_STATUS.PENDING,
        version: 1,
      }) as never
    );
    vi.spyOn(DeliveryStopModel, 'findOneAndUpdate').mockReturnValue(
      mockChain({
        _id: existingStopId,
        pickupStatus: PICKUP_STOP_STATUS.COLLECTED,
        version: 2,
      }) as never
    );
    vi.spyOn(DeliveryRouteModel, 'find').mockReturnValue(mockChain([]) as never);

    const confirmed = await confirmPickupItem({
      shopId,
      itemId: String(existingItemId),
      actorUserId: ownerUserId,
      actorRole: USER_ROLES.SHOP_OWNER,
      actualQuantityBase: 1000,
      includePricing: true,
    });

    expect(confirmed.item.pickupStatus).toBe(PICKUP_ITEM_STATUS.COLLECTED);
    expect(confirmed.stopPickupStatus).toBe(PICKUP_STOP_STATUS.COLLECTED);
  });
});
