import fs from 'node:fs';
import path from 'node:path';
import { Types } from 'mongoose';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { env } from '../src/config/env.ts';
import {
  ALLOCATION_STATUS,
  CUSTOMER_STATUS,
  INVOICE_LINE_TYPES,
  INVOICE_PAYMENT_STATUS,
  INVOICE_STATUS,
  INVOICE_TYPES,
  PAYMENT_METHODS,
  PAYMENT_STATUS,
  REFUND_STATUS,
  SHOP_STATUS,
  SUBSCRIPTION_STATUS,
} from '../src/constants/domain.ts';
import { CustomerModel } from '../src/models/Customer.ts';
import { CustomerPaymentModel } from '../src/models/CustomerPayment.ts';
import { CustomerRefundModel } from '../src/models/CustomerRefund.ts';
import { InvoiceModel } from '../src/models/Invoice.ts';
import { InvoiceLineModel } from '../src/models/InvoiceLine.ts';
import { PaymentAllocationModel } from '../src/models/PaymentAllocation.ts';
import { PlatformSettingsModel } from '../src/models/PlatformSettings.ts';
import { ShopModel } from '../src/models/Shop.ts';
import { ShopSubscriptionModel } from '../src/models/ShopSubscription.ts';
import * as customerAccountService from '../src/services/customerAccountService.ts';
import * as statementPdfService from '../src/services/customerAccountStatementPdfService.ts';
import * as statementService from '../src/services/customerAccountStatementService.ts';
import {
  CUSTOMER_UPI_CONFIRMATION_DISCLAIMER,
  getCustomerBillsOverview,
  getCustomerInvoiceDetail,
  getCustomerInvoicePdf,
  getCustomerPaymentReceiptPdf,
  getCustomerRefundReceiptPdf,
  getCustomerStatementPdf,
  getCustomerStatementSummary,
  listCustomerInvoices,
  listCustomerPayments,
  listCustomerRefunds,
} from '../src/services/customerBillsService.ts';
import * as invoicePdfService from '../src/services/invoicePdfService.ts';
import * as receiptPdfService from '../src/services/receiptPdfService.ts';
import * as upiQrService from '../src/services/upiQrService.ts';

function makeChain<T>(loader: () => T) {
  const exec = () => Promise.resolve(loader());
  const chain: Record<string, any> = {
    select: () => chain,
    sort: () => chain,
    skip: () => chain,
    limit: () => chain,
    lean: () => exec(),
    then: (onFulfilled: any, onRejected: any) =>
      exec().then(onFulfilled, onRejected),
  };
  return chain;
}

describe('Phase 8.15.5 — Customer Bills and Payments (Read-Only)', () => {
  const originalPortalFlag = env.enableCustomerPortal;
  const shopId = new Types.ObjectId().toString();
  const otherShopId = new Types.ObjectId().toString();
  const customerId = new Types.ObjectId().toString();
  const otherCustomerId = new Types.ObjectId().toString();

  const mockActiveShop = (overrides: Record<string, unknown> = {}) => ({
    _id: new Types.ObjectId(shopId),
    shopCode: 'KAVERI',
    shopName: 'Kaveri Milk Depot',
    status: SHOP_STATUS.ACTIVE,
    timezone: 'Asia/Kolkata',
    currency: 'INR',
    mobile: '9876543210',
    whatsappNumber: '9876543210',
    upiId: 'kaveridairy@okicici',
    upiDisplayName: 'Kaveri Dairy',
    bankPaymentInstructions: 'Pay before 5th of every month.',
    documentBranding: { enableUpiQr: true, showUpiQrOnInvoices: true },
    ...overrides,
  });

  const mockCustomer = (overrides: Record<string, unknown> = {}) => ({
    _id: new Types.ObjectId(customerId),
    shopId: new Types.ObjectId(shopId),
    customerCode: 'CUST-001',
    fullName: 'Ravi Kumar',
    status: CUSTOMER_STATUS.ACTIVE,
    portalAccessStatus: 'ACTIVE',
    ...overrides,
  });

  const mockSubscription = (
    status: string = SUBSCRIPTION_STATUS.ACTIVE
  ) => {
    const nowMs = Date.now();
    const isExpired = status === SUBSCRIPTION_STATUS.EXPIRED;
    return {
      _id: new Types.ObjectId(),
      shopId: new Types.ObjectId(shopId),
      status,
      trialStartDate: new Date(nowMs - 90 * 86400_000),
      trialEndDate: new Date(nowMs - 60 * 86400_000),
      currentPeriodStart: new Date(nowMs - 40 * 86400_000),
      currentPeriodEnd: isExpired
        ? new Date(nowMs - 10 * 86400_000)
        : new Date(nowMs + 20 * 86400_000),
      graceEndsAt: isExpired ? new Date(nowMs - 5 * 86400_000) : null,
      billingCycle: 'MONTHLY',
      modules: {
        DELIVERY: {
          moduleCode: 'DELIVERY',
          status: isExpired ? 'EXPIRED' : 'ACTIVE',
          accessType: 'PAID',
          validFrom: new Date(nowMs - 40 * 86400_000),
          validUntil: isExpired
            ? new Date(nowMs - 10 * 86400_000)
            : new Date(nowMs + 20 * 86400_000),
        },
      },
      selectedModules: ['DELIVERY'],
      activeModules: isExpired ? [] : ['DELIVERY'],
    };
  };

  const mockAccountSnapshot = (
    overrides: Partial<customerAccountService.AuthoritativeCustomerAccountSnapshot> = {}
  ): customerAccountService.AuthoritativeCustomerAccountSnapshot => ({
    customerId,
    openingBalanceType: 'NONE',
    openingBalancePaise: 0,
    openingBalanceAsOfDate: null,
    openingBalanceConsumed: false,
    openingBalanceLedgerAnomaly: false,
    openingDuesOriginalPaise: 0,
    openingDuesRemainingPaise: 0,
    openingAdvancesOriginalPaise: 0,
    totalPostedInvoiceChargesPaise: 150000,
    totalVoidedInvoiceReversalsPaise: 0,
    totalDebitAdjustmentsPaise: 0,
    totalCreditAdjustmentsPaise: 0,
    totalValidPaymentsPaise: 100000,
    totalPaymentReversalsPaise: 0,
    totalRefundsPaise: 0,
    totalDebitsPaise: 150000,
    totalCreditsPaise: 100000,
    netBalancePaise: 50000,
    outstandingInvoicesPaise: 50000,
    outstandingDebitAdjustmentsPaise: 0,
    outstandingObligationsPaise: 50000,
    unappliedAdvancePaise: 0,
    refundableAdvancePaise: 0,
    nonRefundableCreditPaise: 0,
    invariantsSatisfied: true,
    obligations: [],
    creditSources: [],
    invoiceBalances: [],
    lastTransactionAt: new Date('2026-04-05T10:00:00Z'),
    ...overrides,
  });

  beforeEach(() => {
    env.enableCustomerPortal = true;
    vi.restoreAllMocks();
    vi.spyOn(PlatformSettingsModel, 'findOne').mockImplementation(
      () => makeChain(() => ({ graceDays: 3 })) as any
    );
  });

  afterEach(() => {
    env.enableCustomerPortal = originalPortalFlag;
    vi.restoreAllMocks();
  });

  it('blocks access when ENABLE_CUSTOMER_PORTAL is false', async () => {
    env.enableCustomerPortal = false;
    await expect(getCustomerBillsOverview(customerId, shopId)).rejects.toMatchObject({
      statusCode: 403,
    });
  });

  it('returns read-only overview distinguishing outstanding dues, invoice totals, advance balances, and fixed UPI URI without am=', async () => {
    const invoiceId = new Types.ObjectId().toString();
    vi.spyOn(CustomerModel, 'findOne').mockReturnValue(makeChain(() => mockCustomer()) as any);
    vi.spyOn(ShopModel, 'findById').mockReturnValue(makeChain(() => mockActiveShop()) as any);
    vi.spyOn(ShopSubscriptionModel, 'findOne').mockReturnValue(
      makeChain(() => mockSubscription(SUBSCRIPTION_STATUS.ACTIVE)) as any
    );
    vi.spyOn(customerAccountService, 'computeAuthoritativeCustomerAccount').mockResolvedValue(
      mockAccountSnapshot({
        outstandingObligationsPaise: 50000,
        outstandingInvoicesPaise: 50000,
        unappliedAdvancePaise: 20000,
        refundableAdvancePaise: 20000,
        netBalancePaise: 30000,
        invoiceBalances: [
          {
            invoiceId,
            invoiceNumber: 'INV-2026-04-001',
            billingMonth: '2026-04',
            invoiceType: INVOICE_TYPES.REGULAR_MONTHLY,
            invoiceStatus: INVOICE_STATUS.POSTED,
            issueDate: '2026-05-01',
            dueDate: '2026-05-07',
            invoiceTotalPaise: 150000,
            allocatedAmountPaise: 100000,
            remainingAmountPaise: 50000,
            paymentStatus: INVOICE_PAYMENT_STATUS.PARTIALLY_PAID,
            isOverdue: false,
            daysOverdue: 0,
          },
        ],
      })
    );
    vi.spyOn(InvoiceModel, 'findOne').mockReturnValue(
      makeChain(() => ({
        _id: invoiceId,
        invoiceNumber: 'INV-2026-04-001',
        billingMonth: '2026-04',
        invoiceType: INVOICE_TYPES.REGULAR_MONTHLY,
        invoiceStatus: INVOICE_STATUS.POSTED,
        issueDate: '2026-05-01',
        dueDate: '2026-05-07',
        periodStartDate: '2026-04-01',
        periodEndDateExclusive: '2026-05-01',
        currency: 'INR',
        deliverySubtotalPaise: 150000,
        additionalChargePaise: 0,
        discountPaise: 0,
        invoiceTotalPaise: 150000,
        previousOutstandingSnapshotPaise: 0,
        availableAdvanceSnapshotPaise: 0,
        advanceAppliedPaiseAtIssue: 0,
        deliveredCalendarDaysCount: 30,
        deliveredVisitsCount: 30,
        sourceDeliveryItemCount: 30,
      })) as any
    );
    vi.spyOn(InvoiceModel, 'countDocuments')
      .mockResolvedValueOnce(1 as any)
      .mockResolvedValueOnce(0 as any);
    vi.spyOn(CustomerPaymentModel, 'countDocuments').mockResolvedValue(2 as any);
    vi.spyOn(CustomerRefundModel, 'countDocuments').mockResolvedValue(0 as any);
    vi.spyOn(upiQrService, 'generateFixedUpiQrDataUrl').mockResolvedValue(
      'data:image/png;base64,FAKEQR'
    );

    const overview = await getCustomerBillsOverview(customerId, shopId);

    expect(overview.account.outstandingObligationsPaise).toBe(50000);
    expect(overview.account.unappliedAdvancePaise).toBe(20000);
    expect(overview.latestInvoice?.invoiceTotalPaise).toBe(150000);
    expect(overview.latestInvoice?.remainingPayablePaise).toBe(50000);
    expect(overview.latestInvoice?.paymentStatus).toBe('PARTIALLY_PAID');
    expect(overview.upi.available).toBe(true);
    expect(overview.upi.upiId).toBe('kaveridairy@okicici');
    expect(overview.upi.upiPaymentUri).toContain('upi://pay?');
    expect(overview.upi.upiPaymentUri).not.toMatch(/[?&]am=/i);
    expect(overview.upi.confirmationDisclaimer).toBe(
      CUSTOMER_UPI_CONFIRMATION_DISCLAIMER
    );
    expect(overview.upi.qrDataUrl).toBe('data:image/png;base64,FAKEQR');
  });

  it('suppresses UPI assistance when disabled, invalid, or when shop subscription is expired while preserving historical read-only access', async () => {
    vi.spyOn(CustomerModel, 'findOne').mockReturnValue(makeChain(() => mockCustomer()) as any);
    vi.spyOn(ShopModel, 'findById').mockReturnValue(
      makeChain(() =>
        mockActiveShop({
          documentBranding: { enableUpiQr: true, showUpiQrOnInvoices: true },
        })
      ) as any
    );
    vi.spyOn(ShopSubscriptionModel, 'findOne').mockReturnValue(
      makeChain(() => mockSubscription(SUBSCRIPTION_STATUS.EXPIRED)) as any
    );
    vi.spyOn(customerAccountService, 'computeAuthoritativeCustomerAccount').mockResolvedValue(
      mockAccountSnapshot()
    );
    vi.spyOn(InvoiceModel, 'findOne').mockReturnValue(makeChain(() => null) as any);
    vi.spyOn(InvoiceModel, 'countDocuments').mockResolvedValue(0 as any);
    vi.spyOn(CustomerPaymentModel, 'countDocuments').mockResolvedValue(0 as any);
    vi.spyOn(CustomerRefundModel, 'countDocuments').mockResolvedValue(0 as any);
    const qrSpy = vi.spyOn(upiQrService, 'generateFixedUpiQrDataUrl');

    const expiredOverview = await getCustomerBillsOverview(customerId, shopId);
    expect(expiredOverview.subscriptionState.isReadOnly).toBe(true);
    expect(expiredOverview.upi.available).toBe(false);
    expect(expiredOverview.upi.upiPaymentUri).toBeNull();
    expect(expiredOverview.upi.qrDataUrl).toBeNull();
    expect(qrSpy).not.toHaveBeenCalled();

    // Disabled UPI QR on active shop
    vi.spyOn(ShopModel, 'findById').mockReturnValue(
      makeChain(() =>
        mockActiveShop({ documentBranding: { enableUpiQr: false } })
      ) as any
    );
    vi.spyOn(ShopSubscriptionModel, 'findOne').mockReturnValue(
      makeChain(() => mockSubscription(SUBSCRIPTION_STATUS.ACTIVE)) as any
    );
    const disabledOverview = await getCustomerBillsOverview(customerId, shopId);
    expect(disabledOverview.upi.available).toBe(false);
    expect(disabledOverview.upi.qrDataUrl).toBeNull();
  });

  it('excludes DRAFT invoices from list/detail queries and preserves VOIDED invoices with safe fields', async () => {
    const voidedId = new Types.ObjectId().toString();
    vi.spyOn(CustomerModel, 'findOne').mockReturnValue(makeChain(() => mockCustomer()) as any);
    vi.spyOn(ShopModel, 'findById').mockReturnValue(makeChain(() => mockActiveShop()) as any);
    vi.spyOn(ShopSubscriptionModel, 'findOne').mockReturnValue(
      makeChain(() => mockSubscription(SUBSCRIPTION_STATUS.ACTIVE)) as any
    );
    vi.spyOn(customerAccountService, 'computeAuthoritativeCustomerAccount').mockResolvedValue(
      mockAccountSnapshot({ invoiceBalances: [] })
    );

    const findSpy = vi.spyOn(InvoiceModel, 'find').mockReturnValue(
      makeChain(() => [
        {
          _id: voidedId,
          invoiceNumber: 'INV-2026-03-002',
          billingMonth: '2026-03',
          invoiceType: INVOICE_TYPES.REGULAR_MONTHLY,
          invoiceStatus: INVOICE_STATUS.VOIDED,
          issueDate: '2026-04-01',
          dueDate: '2026-04-07',
          periodStartDate: '2026-03-01',
          periodEndDateExclusive: '2026-04-01',
          currency: 'INR',
          deliverySubtotalPaise: 90000,
          additionalChargePaise: 0,
          discountPaise: 0,
          invoiceTotalPaise: 90000,
          previousOutstandingSnapshotPaise: 0,
          availableAdvanceSnapshotPaise: 0,
          advanceAppliedPaiseAtIssue: 0,
          deliveredCalendarDaysCount: 15,
          deliveredVisitsCount: 15,
          sourceDeliveryItemCount: 15,
          voidedAt: new Date('2026-04-02T00:00:00Z'),
          voidReason: 'Rate corrected',
          voidedBy: new Types.ObjectId(),
          notes: 'Internal owner note must never leak',
        },
      ]) as any
    );
    vi.spyOn(InvoiceModel, 'countDocuments').mockResolvedValue(1 as any);

    const list = await listCustomerInvoices(customerId, shopId, { page: 1, limit: 10 });
    expect(findSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        shopId,
        customerId,
        invoiceStatus: { $in: [INVOICE_STATUS.POSTED, INVOICE_STATUS.VOIDED] },
      })
    );
    expect(list.items).toHaveLength(1);
    expect(list.items[0].invoiceStatus).toBe(INVOICE_STATUS.VOIDED);
    expect(list.items[0].paymentStatus).toBe('VOIDED');
    expect(list.items[0].remainingPayablePaise).toBe(0);
    expect(list.items[0].voidReason).toBe('Rate corrected');
    expect((list.items[0] as any).voidedBy).toBeUndefined();
    expect((list.items[0] as any).notes).toBeUndefined();

    // Invoice detail returns 404 for DRAFT or cross-customer invoices
    vi.spyOn(InvoiceModel, 'findOne').mockReturnValue(makeChain(() => null) as any);
    await expect(
      getCustomerInvoiceDetail(customerId, shopId, new Types.ObjectId().toString())
    ).rejects.toMatchObject({ statusCode: 404 });
  });

  it('returns invoice detail line items and payment allocations without leaking internal IDs or notes', async () => {
    const invoiceId = new Types.ObjectId().toString();
    const paymentId = new Types.ObjectId();
    vi.spyOn(CustomerModel, 'findOne').mockReturnValue(makeChain(() => mockCustomer()) as any);
    vi.spyOn(ShopModel, 'findById').mockReturnValue(makeChain(() => mockActiveShop()) as any);
    vi.spyOn(ShopSubscriptionModel, 'findOne').mockReturnValue(
      makeChain(() => mockSubscription(SUBSCRIPTION_STATUS.ACTIVE)) as any
    );
    vi.spyOn(InvoiceModel, 'findOne').mockReturnValue(
      makeChain(() => ({
        _id: new Types.ObjectId(invoiceId),
        invoiceNumber: 'INV-2026-04-010',
        billingMonth: '2026-04',
        invoiceType: INVOICE_TYPES.REGULAR_MONTHLY,
        invoiceStatus: INVOICE_STATUS.POSTED,
        issueDate: '2026-05-01',
        dueDate: '2026-05-07',
        periodStartDate: '2026-04-01',
        periodEndDateExclusive: '2026-05-01',
        currency: 'INR',
        deliverySubtotalPaise: 120000,
        additionalChargePaise: 0,
        discountPaise: 0,
        invoiceTotalPaise: 120000,
        previousOutstandingSnapshotPaise: 30000,
        availableAdvanceSnapshotPaise: 0,
        advanceAppliedPaiseAtIssue: 0,
        deliveredCalendarDaysCount: 20,
        deliveredVisitsCount: 20,
        sourceDeliveryItemCount: 20,
        customerSnapshot: {
          customerCode: 'CUST-001',
          fullName: 'Ravi Kumar',
          mobile: '9876543210',
          addressLine1: '12 Main Rd',
          city: 'Hyderabad',
          state: 'Telangana',
          status: 'ACTIVE',
        },
        notes: 'Admin secret note',
        createdBy: new Types.ObjectId(),
      })) as any
    );
    vi.spyOn(customerAccountService, 'computeAuthoritativeCustomerAccount').mockResolvedValue(
      mockAccountSnapshot({
        invoiceBalances: [
          {
            invoiceId,
            invoiceNumber: 'INV-2026-04-010',
            billingMonth: '2026-04',
            invoiceType: INVOICE_TYPES.REGULAR_MONTHLY,
            invoiceStatus: INVOICE_STATUS.POSTED,
            issueDate: '2026-05-01',
            dueDate: '2026-05-07',
            invoiceTotalPaise: 120000,
            allocatedAmountPaise: 50000,
            remainingAmountPaise: 70000,
            paymentStatus: INVOICE_PAYMENT_STATUS.PARTIALLY_PAID,
            isOverdue: false,
            daysOverdue: 0,
          },
        ],
      })
    );
    vi.spyOn(InvoiceLineModel, 'find').mockReturnValue(
      makeChain(() => [
        {
          _id: new Types.ObjectId(),
          lineType: INVOICE_LINE_TYPES.DELIVERY,
          productNameSnapshot: 'Buffalo Milk',
          baseUnit: 'ML',
          displayUnit: 'L',
          quantityBase: 20000,
          ratePaise: 6000,
          pricingQuantityBase: 1000,
          lineAmountPaise: 120000,
          deliveredOccurrenceCount: 20,
          description: 'Buffalo Milk deliveries',
        },
      ]) as any
    );
    vi.spyOn(PaymentAllocationModel, 'find').mockReturnValue(
      makeChain(() => [
        {
          _id: new Types.ObjectId(),
          allocationDate: '2026-05-02',
          allocatedAmountPaise: 50000,
          creditSourceType: 'PAYMENT',
          creditSourceId: paymentId,
          allocationStatus: ALLOCATION_STATUS.ACTIVE,
        },
      ]) as any
    );
    vi.spyOn(CustomerPaymentModel, 'find').mockReturnValue(
      makeChain(() => [{ _id: paymentId, paymentNumber: 'PAY-009' }]) as any
    );

    const detail = await getCustomerInvoiceDetail(customerId, shopId, invoiceId);
    expect(detail.invoice.previousOutstandingSnapshotPaise).toBe(30000);
    expect(detail.invoice.remainingPayablePaise).toBe(70000);
    expect(detail.lines[0].productName).toBe('Buffalo Milk');
    expect(detail.allocations[0].sourceLabel).toBe('Payment PAY-009');
    expect((detail.invoice as any).notes).toBeUndefined();
    expect((detail.invoice as any).createdBy).toBeUndefined();
  });

  it('lists payments and refunds safely without exposing internal notes or employee/admin IDs', async () => {
    vi.spyOn(CustomerModel, 'findOne').mockReturnValue(makeChain(() => mockCustomer()) as any);
    vi.spyOn(ShopModel, 'findById').mockReturnValue(makeChain(() => mockActiveShop()) as any);
    vi.spyOn(ShopSubscriptionModel, 'findOne').mockReturnValue(
      makeChain(() => mockSubscription(SUBSCRIPTION_STATUS.ACTIVE)) as any
    );

    vi.spyOn(CustomerPaymentModel, 'countDocuments').mockResolvedValue(2 as any);
    vi.spyOn(CustomerPaymentModel, 'find').mockReturnValue(
      makeChain(() => [
        {
          _id: new Types.ObjectId(),
          paymentNumber: 'PAY-001',
          amountPaise: 50000,
          currency: 'INR',
          paymentDate: '2026-04-05',
          paymentMethod: PAYMENT_METHODS.CHEQUE,
          referenceNumber: 'CHQ-1234',
          paymentStatus: PAYMENT_STATUS.POSTED,
          notes: 'Internal staff note',
          recordedByUserId: new Types.ObjectId(),
          collectedByEmployeeId: new Types.ObjectId(),
        },
        {
          _id: new Types.ObjectId(),
          paymentNumber: 'PAY-002',
          amountPaise: 30000,
          currency: 'INR',
          paymentDate: '2026-04-06',
          paymentMethod: PAYMENT_METHODS.UPI,
          referenceNumber: 'UTR-9999',
          paymentStatus: PAYMENT_STATUS.REVERSED,
          reversedAt: new Date('2026-04-07T00:00:00Z'),
          reversalReason: 'Duplicate entry',
          reversedBy: new Types.ObjectId(),
        },
      ]) as any
    );

    const payments = await listCustomerPayments(customerId, shopId);
    expect(payments.items).toHaveLength(2);
    expect(payments.items[0].paymentMethod).toBe(PAYMENT_METHODS.CHEQUE);
    expect(payments.items[0].paymentStatus).toBe(PAYMENT_STATUS.POSTED);
    expect((payments.items[0] as any).notes).toBeUndefined();
    expect((payments.items[0] as any).recordedByUserId).toBeUndefined();
    expect((payments.items[0] as any).collectedByEmployeeId).toBeUndefined();
    expect(payments.items[1].paymentStatus).toBe(PAYMENT_STATUS.REVERSED);
    expect(payments.items[1].reversalReason).toBe('Duplicate entry');
    expect((payments.items[1] as any).reversedBy).toBeUndefined();

    vi.spyOn(CustomerRefundModel, 'countDocuments').mockResolvedValue(1 as any);
    vi.spyOn(CustomerRefundModel, 'find').mockReturnValue(
      makeChain(() => [
        {
          _id: new Types.ObjectId(),
          refundNumber: 'REF-001',
          amountPaise: 15000,
          currency: 'INR',
          refundDate: '2026-04-08',
          refundMethod: PAYMENT_METHODS.UPI,
          referenceNumber: 'UTR-REF-1',
          reason: 'Customer moved out',
          refundStatus: REFUND_STATUS.POSTED,
          createdBy: new Types.ObjectId(),
          sourceCreditId: new Types.ObjectId(),
        },
      ]) as any
    );

    const refunds = await listCustomerRefunds(customerId, shopId);
    expect(refunds.items).toHaveLength(1);
    expect(refunds.items[0].refundNumber).toBe('REF-001');
    expect((refunds.items[0] as any).createdBy).toBeUndefined();
    expect((refunds.items[0] as any).sourceCreditId).toBeUndefined();
  });

  it('enforces ownership on invoice, payment receipt, refund receipt, and statement PDFs', async () => {
    vi.spyOn(CustomerModel, 'findOne').mockReturnValue(makeChain(() => mockCustomer()) as any);
    vi.spyOn(ShopModel, 'findById').mockReturnValue(makeChain(() => mockActiveShop()) as any);
    vi.spyOn(ShopSubscriptionModel, 'findOne').mockReturnValue(
      makeChain(() => mockSubscription(SUBSCRIPTION_STATUS.ACTIVE)) as any
    );

    // Cross-customer / draft invoice PDF rejected with 404
    const invPdfSpy = vi.spyOn(invoicePdfService, 'generateInvoicePdfBuffer');
    vi.spyOn(InvoiceModel, 'findOne').mockReturnValue(makeChain(() => null) as any);
    await expect(
      getCustomerInvoicePdf(customerId, shopId, new Types.ObjectId().toString())
    ).rejects.toMatchObject({ statusCode: 404 });
    expect(invPdfSpy).not.toHaveBeenCalled();

    // Cross-customer payment receipt PDF rejected with 404
    const payPdfSpy = vi.spyOn(receiptPdfService, 'generatePaymentReceiptPdfBuffer');
    vi.spyOn(CustomerPaymentModel, 'findOne').mockReturnValue(makeChain(() => null) as any);
    await expect(
      getCustomerPaymentReceiptPdf(otherCustomerId, shopId, new Types.ObjectId().toString())
    ).rejects.toMatchObject({ statusCode: 404 });
    expect(payPdfSpy).not.toHaveBeenCalled();

    // Cross-shop refund receipt PDF rejected with 404
    const refPdfSpy = vi.spyOn(receiptPdfService, 'generateRefundReceiptPdfBuffer');
    vi.spyOn(CustomerRefundModel, 'findOne').mockReturnValue(makeChain(() => null) as any);
    await expect(
      getCustomerRefundReceiptPdf(customerId, otherShopId, new Types.ObjectId().toString())
    ).rejects.toMatchObject({ statusCode: 404 });
    expect(refPdfSpy).not.toHaveBeenCalled();

    // Owned statement PDF succeeds and is scoped to authenticated customer/shop
    const stmtPdfSpy = vi
      .spyOn(statementPdfService, 'generateCustomerAccountStatementPdfBuffer')
      .mockResolvedValue({
        buffer: Buffer.from('%PDF-1.4'),
        filename: 'statement.pdf',
        pageCount: 1,
        statement: {} as any,
      });
    const pdf = await getCustomerStatementPdf(customerId, shopId, {
      fromDate: '2026-04-01',
      toDate: '2026-04-30',
    });
    expect(stmtPdfSpy).toHaveBeenCalledWith({
      shopId,
      customerId,
      fromDate: '2026-04-01',
      toDate: '2026-04-30',
    });
    expect(pdf.filename).toBe('statement.pdf');
  });

  it('sanitizes statement summary responses and omits internal migration/audit metadata', async () => {
    vi.spyOn(CustomerModel, 'findOne').mockReturnValue(makeChain(() => mockCustomer()) as any);
    vi.spyOn(ShopModel, 'findById').mockReturnValue(makeChain(() => mockActiveShop()) as any);
    vi.spyOn(ShopSubscriptionModel, 'findOne').mockReturnValue(
      makeChain(() => mockSubscription(SUBSCRIPTION_STATUS.ACTIVE)) as any
    );
    vi.spyOn(statementService, 'getCustomerAccountStatement').mockResolvedValue({
      customer: {
        _id: customerId,
        customerCode: 'CUST-001',
        fullName: 'Ravi Kumar',
        mobile: '9876543210',
        whatsappNumber: null,
        addressLine1: '12 Main Rd',
        locality: null,
        city: 'Hyderabad',
        state: 'Telangana',
        postalCode: null,
        status: 'ACTIVE',
        customerSince: '2026-01-01',
        openingBalanceType: 'NONE',
        openingBalancePaise: 0,
        openingBalanceAsOfDate: null,
        openingBalanceConsumed: false,
      },
      period: {
        fromDate: '2026-04-01',
        toDate: '2026-04-30',
        timeZone: 'Asia/Kolkata',
      },
      generatedAt: '2026-04-30T10:00:00Z',
      summary: {
        openingBalanceBeforeRangePaise: 0,
        openingBalanceBeforeRangeLabel: 'SETTLED',
        postedInvoicesPaise: 100000,
        voidedInvoiceReversalsPaise: 0,
        totalBilledPaise: 100000,
        paymentsReceivedPaise: 60000,
        paymentReversalsPaise: 0,
        totalPaymentsPaise: 60000,
        debitAdjustmentsPaise: 0,
        creditAdjustmentsPaise: 0,
        adjustmentReversalsDebitPaise: 0,
        adjustmentReversalsCreditPaise: 0,
        totalAdjustmentsNetPaise: 0,
        totalRefundsPaise: 0,
        periodDebitsPaise: 100000,
        periodCreditsPaise: 60000,
        closingBalanceAtEndDatePaise: 40000,
        closingBalanceAtEndDateLabel: 'DUE',
        currentAccountBalancePaise: 40000,
        currentAccountBalanceLabel: 'DUE',
        currentOutstandingObligationsPaise: 40000,
        currentUnappliedAdvancePaise: 0,
        hasActivityAfterEndDate: false,
        hasClosingVsCurrentDifference: false,
        transactionsCount: 1,
      },
      transactions: [
        {
          _id: 'tx-1',
          businessDate: '2026-04-05',
          postedAt: '2026-04-05T10:00:00Z',
          entryNumber: 'LED-1',
          referenceNumber: 'INV-001',
          entryType: 'INVOICE_POSTED',
          sourceType: 'INVOICE',
          sourceId: 'internal-src-id',
          relatedInvoiceId: 'inv-1',
          description: 'Monthly Invoice INV-001',
          debitPaise: 100000,
          creditPaise: 0,
          runningBalancePaise: 100000,
          runningBalanceLabel: 'DUE',
        },
      ],
      unmigratedOpeningBalance: {
        present: false,
        type: 'NONE',
        amountPaise: 0,
        asOfDate: null,
      },
      reconciliationVerified: true,
    });

    const stmt = await getCustomerStatementSummary(customerId, shopId, {
      fromDate: '2026-04-01',
      toDate: '2026-04-30',
    });
    expect(stmt.summary.closingBalanceAtEndDatePaise).toBe(40000);
    expect((stmt as any).unmigratedOpeningBalance).toBeUndefined();
    expect((stmt.transactions[0] as any).sourceId).toBeUndefined();
  });

  it('keeps all /bills routes strictly read-only, enables 5 customer nav items, and preserves 41 lazyNamed imports in AppRouter', () => {
    const routesSrc = fs.readFileSync(
      path.resolve('server/src/routes/customerRoutes.ts'),
      'utf8'
    );
    const billsRouteMutations = routesSrc.match(
      /customerRouter\.(post|put|patch|delete)\(\s*['"]\/bills/g
    );
    expect(billsRouteMutations).toBeNull();

    const shellSrc = fs.readFileSync(
      path.resolve('src/layouts/CustomerShell.tsx'),
      'utf8'
    );
    expect(shellSrc).toContain("to: '/customer/bills'");
    expect(shellSrc).toContain('grid-cols-5');
    expect(shellSrc).not.toMatch(/\/customer\/bills[\s\S]{0,160}implemented:\s*false/);

    const routerSrc = fs.readFileSync(
      path.resolve('src/app/AppRouter.tsx'),
      'utf8'
    );
    const lazyNamedMatches = [
      ...routerSrc.matchAll(
        /lazyNamed\(\s*\(\)\s*=>\s*import\(['"]([^'"]+)['"]\),\s*'([^']+)'/g
      ),
    ];
    expect(lazyNamedMatches.length).toBe(41);
    expect(routerSrc).toContain('path="/customer/bills"');
  });
});
