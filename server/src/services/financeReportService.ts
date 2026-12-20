import type { Types } from 'mongoose';
import {
  ALLOCATION_STATUS,
  ALLOCATION_TARGET_TYPES,
  CUSTOMER_SUBSCRIPTION_STATUS,
  DELIVERY_BILLING_LOCK_STATUS,
  DELIVERY_ITEM_STATUS,
  EXPENSE_STATUS,
  FULFILMENT_MODES,
  INVOICE_PAYMENT_STATUS,
  INVOICE_STATUS,
  OPENING_BALANCE_TYPES,
  PAYMENT_METHODS,
  PAYMENT_STATUS,
  PICKUP_ITEM_STATUS,
  PRODUCT_DISPLAY_UNITS,
  SUBSCRIPTION_FULFILMENT_MODES,
  type FulfilmentMode,
  type InvoicePaymentStatus,
  type ProductBaseUnit,
  type ProductDisplayUnit,
} from '../constants/domain.ts';
import { BillingPeriodModel } from '../models/BillingPeriod.ts';
import { CustomerModel } from '../models/Customer.ts';
import { CustomerPaymentModel } from '../models/CustomerPayment.ts';
import { CustomerRefundModel } from '../models/CustomerRefund.ts';
import { CustomerSubscriptionModel } from '../models/CustomerSubscription.ts';
import { CustomerSubscriptionRevisionModel } from '../models/CustomerSubscriptionRevision.ts';
import { DeliveryItemModel } from '../models/DeliveryItem.ts';
import { EmployeeProfileModel } from '../models/EmployeeProfile.ts';
import { ExpenseModel } from '../models/Expense.ts';
import { InvoiceModel } from '../models/Invoice.ts';
import {
  PaymentAllocationModel,
  type IPaymentAllocation,
} from '../models/PaymentAllocation.ts';
import { ProductModel } from '../models/Product.ts';
import { UserModel } from '../models/User.ts';
import {
  diffBusinessDays,
  getIstBusinessDateString,
  getMonthCalendarRange,
  isValidBusinessDateString,
  isValidMonthString,
} from '../utils/dateTime.ts';
import { AppError } from '../utils/errors.ts';
import { normalizeSubscriptionFulfilmentMode } from '../utils/fulfilmentResolver.ts';
import {
  deriveEmployeeResponsibility,
  normalizeEmployeePermissions,
} from '../utils/permissions.ts';
import {
  resolveFulfilmentMode,
  resolvePickupItemStatus,
} from '../utils/pickupMath.ts';
import {
  CUSTOMER_ACCOUNT_ALLOCATION_SELECT,
  CUSTOMER_ACCOUNT_INVOICE_SELECT,
  computeAuthoritativeCustomerAccountsForShop,
} from './customerAccountService.ts';

function resolveMonthParam(monthInput?: string): string {
  const todayIst = getIstBusinessDateString();
  const month = monthInput?.trim() || todayIst.slice(0, 7);
  if (!isValidMonthString(month)) {
    throw new AppError(400, 'INVALID_MONTH', 'Month must be YYYY-MM.');
  }
  return month;
}

export async function getFinanceDashboard(
  shopId: Types.ObjectId | string,
  monthInput?: string
) {
  const todayIst = getIstBusinessDateString();
  const targetMonth = resolveMonthParam(monthInput);
  const currentMonth = todayIst.slice(0, 7);
  const monthRange = getMonthCalendarRange(targetMonth);
  const currentMonthRange = getMonthCalendarRange(currentMonth);

  const [
    customers,
    allInvoices,
    allActiveAllocations,
    monthPayments,
    monthExpenses,
    monthRefunds,
    targetMonthUnlockedDelivered,
    currentMonthUnlockedDelivered,
    pendingUnbilledCount,
    openBillingPeriod,
  ] = await Promise.all([
    CustomerModel.find({ shopId })
      .select(
        '_id customerCode fullName openingBalanceType openingBalancePaise openingBalanceConsumed openingBalanceAsOfDate'
      )
      .lean(),
    InvoiceModel.find({ shopId })
      .select(CUSTOMER_ACCOUNT_INVOICE_SELECT)
      .sort({ issueDate: 1, _id: 1 })
      .lean(),
    PaymentAllocationModel.find({
      shopId,
      allocationStatus: ALLOCATION_STATUS.ACTIVE,
    })
      .select(CUSTOMER_ACCOUNT_ALLOCATION_SELECT)
      .lean(),
    CustomerPaymentModel.find({
      shopId,
      paymentStatus: PAYMENT_STATUS.POSTED,
      paymentDate: {
        $gte: monthRange.startDate,
        $lt: monthRange.endDateExclusive,
      },
    })
      .select('amountPaise paymentMethod paymentDate')
      .lean(),
    ExpenseModel.find({
      shopId,
      expenseStatus: EXPENSE_STATUS.POSTED,
      expenseDate: {
        $gte: monthRange.startDate,
        $lt: monthRange.endDateExclusive,
      },
    })
      .select('amountPaise')
      .lean(),
    CustomerRefundModel.find({
      shopId,
      refundDate: {
        $gte: monthRange.startDate,
        $lt: monthRange.endDateExclusive,
      },
    })
      .select('amountPaise')
      .lean(),
    DeliveryItemModel.find({
      shopId,
      deliveryDate: {
        $gte: monthRange.startDate,
        $lt: monthRange.endDateExclusive,
      },
      status: DELIVERY_ITEM_STATUS.DELIVERED,
      billingLockStatus: { $ne: DELIVERY_BILLING_LOCK_STATUS.LOCKED },
    })
      .select('actualAmountPaise customerId deliveryDate')
      .lean(),
    DeliveryItemModel.find({
      shopId,
      deliveryDate: {
        $gte: currentMonthRange.startDate,
        $lt: currentMonthRange.endDateExclusive,
      },
      status: DELIVERY_ITEM_STATUS.DELIVERED,
      billingLockStatus: { $ne: DELIVERY_BILLING_LOCK_STATUS.LOCKED },
    })
      .select('actualAmountPaise')
      .lean(),
    DeliveryItemModel.countDocuments({
      shopId,
      deliveryDate: {
        $gte: monthRange.startDate,
        $lt: monthRange.endDateExclusive,
      },
      status: DELIVERY_ITEM_STATUS.PENDING,
    }),
    BillingPeriodModel.findOne({ shopId, billingMonth: targetMonth })
      .select('status')
      .lean(),
  ]);

  const accountSnapshots = await computeAuthoritativeCustomerAccountsForShop(
    shopId,
    {
      preloaded: {
        customers: customers as unknown as Array<
          Record<string, unknown> & { _id: Types.ObjectId }
        >,
        invoices: allInvoices as unknown as Array<Record<string, unknown>>,
        allocations: allActiveAllocations as unknown as Array<
          Record<string, unknown>
        >,
      },
    }
  );

  let totalCustomerOutstandingDuesPaise = 0;
  let totalCustomerAdvanceCreditsPaise = 0;
  let customersWithPendingDuesCount = 0;
  let customersWithAdvanceBalanceCount = 0;
  let unmigratedOpeningBalancesCount = 0;

  for (const cust of customers) {
    if (
      !cust.openingBalanceConsumed &&
      cust.openingBalanceType !== OPENING_BALANCE_TYPES.NONE &&
      cust.openingBalancePaise > 0
    ) {
      unmigratedOpeningBalancesCount += 1;
    }
    const snap = accountSnapshots.get(String(cust._id));
    if (!snap) continue;
    if (snap.netBalancePaise > 0) {
      totalCustomerOutstandingDuesPaise += snap.netBalancePaise;
      customersWithPendingDuesCount += 1;
    } else if (snap.netBalancePaise < 0) {
      totalCustomerAdvanceCreditsPaise += Math.abs(snap.netBalancePaise);
      customersWithAdvanceBalanceCount += 1;
    }
  }

  const allocByInvoice = new Map<string, number>();
  for (const al of allActiveAllocations) {
    if (al.targetType !== ALLOCATION_TARGET_TYPES.INVOICE) continue;
    const k = String(al.targetId);
    allocByInvoice.set(
      k,
      (allocByInvoice.get(k) ?? 0) + Number(al.allocatedAmountPaise ?? 0)
    );
  }

  let totalOverdueReceivablesPaise = 0;
  let overdueInvoicesCount = 0;
  let monthBilledAmountPaise = 0;
  let monthPostedInvoicesCount = 0;

  for (const inv of allInvoices) {
    if (inv.invoiceStatus !== INVOICE_STATUS.POSTED) continue;
    const invTotal = Number(inv.invoiceTotalPaise ?? 0);
    const remaining = Math.max(
      0,
      invTotal - (allocByInvoice.get(String(inv._id)) ?? 0)
    );
    const dueDate = String(inv.dueDate ?? '');
    if (remaining > 0 && isValidBusinessDateString(dueDate) && dueDate < todayIst) {
      totalOverdueReceivablesPaise += remaining;
      overdueInvoicesCount += 1;
    }
    if (inv.billingMonth === targetMonth) {
      monthBilledAmountPaise += invTotal;
      monthPostedInvoicesCount += 1;
    }
  }

  let monthCollectedAmountPaise = 0;
  let todayCollectedAmountPaise = 0;
  let todayPaymentsCount = 0;
  let cashCollectedPaise = 0;
  let upiCollectedPaise = 0;
  let chequeCollectedPaise = 0;
  let bankAndOtherCollectedPaise = 0;

  for (const pay of monthPayments) {
    const amt = Number(pay.amountPaise ?? 0);
    monthCollectedAmountPaise += amt;
    if (String(pay.paymentDate ?? '') === todayIst) {
      todayCollectedAmountPaise += amt;
      todayPaymentsCount += 1;
    }
    if (pay.paymentMethod === PAYMENT_METHODS.CASH) {
      cashCollectedPaise += amt;
    } else if (pay.paymentMethod === PAYMENT_METHODS.UPI) {
      upiCollectedPaise += amt;
    } else if (pay.paymentMethod === PAYMENT_METHODS.CHEQUE) {
      chequeCollectedPaise += amt;
    } else {
      bankAndOtherCollectedPaise += amt;
    }
  }

  const monthExpensesTotalPaise = monthExpenses.reduce(
    (s, e) => s + Number(e.amountPaise ?? 0),
    0
  );
  const monthRefundsTotalPaise = monthRefunds.reduce(
    (s, r) => s + Number(r.amountPaise ?? 0),
    0
  );

  const monthUnbilledDeliveredPaise = targetMonthUnlockedDelivered.reduce(
    (s, i) => s + Number(i.actualAmountPaise ?? 0),
    0
  );
  const currentMonthUnbilledDeliveredPaise = currentMonthUnlockedDelivered.reduce(
    (s, i) => s + Number(i.actualAmountPaise ?? 0),
    0
  );

  const netRecordedCashMovementPaise =
    monthCollectedAmountPaise - monthRefundsTotalPaise - monthExpensesTotalPaise;

  return {
    month: targetMonth,
    currentMonth,
    billingPeriodStatus: openBillingPeriod?.status ?? 'OPEN',
    historyBasis: 'CURRENT_CORRECTED_HISTORY' as const,
    historyNote:
      'Figures reflect currently active (non-reversed, non-voided) transactions filtered by their business dates.',
    metrics: {
      totalCustomerOutstandingDuesPaise,
      totalCustomerAdvanceCreditsPaise,
      customersWithPendingDuesCount,
      customersWithAdvanceBalanceCount,
      totalOverdueReceivablesPaise,
      overdueInvoicesCount,
      monthBilledAmountPaise,
      monthPostedInvoicesCount,
      monthCollectedAmountPaise,
      monthPaymentsCount: monthPayments.length,
      todayCollectedAmountPaise,
      todayPaymentsCount,
      monthExpensesTotalPaise,
      monthExpensesCount: monthExpenses.length,
      monthRefundsTotalPaise,
      netRecordedCashMovementPaise,
      simplifiedOperatingSurplusPaise: netRecordedCashMovementPaise,
      monthUnbilledDeliveredPaise,
      monthUnbilledDeliveredCount: targetMonthUnlockedDelivered.length,
      currentMonthUnbilledDeliveredPaise,
      currentMonthUnbilledDeliveredCount: currentMonthUnlockedDelivered.length,
      cashCollectedPaise,
      upiCollectedPaise,
      chequeCollectedPaise,
      bankAndOtherCollectedPaise,
      pendingUnbilledCount,
      unmigratedOpeningBalancesCount,
    },
  };
}

export type ReportFulfilmentFilter = 'ALL' | 'HOME_DELIVERY' | 'STORE_PICKUP';

export async function getBillingReport(
  shopId: Types.ObjectId | string,
  billingMonthInput?: string,
  fulfilmentModeInput?: ReportFulfilmentFilter
) {
  const month = resolveMonthParam(billingMonthInput);
  const fulfilmentMode: ReportFulfilmentFilter = fulfilmentModeInput ?? 'ALL';
  const todayIst = getIstBusinessDateString();

  const [invoices, allocations] = await Promise.all([
    InvoiceModel.find({ shopId, billingMonth: month })
      .select(
        '_id shopId customerId billingPeriodId billingMonth invoiceNumber invoiceType invoiceStatus issueDate dueDate periodStartDate periodEndDateExclusive customerSnapshot currency deliverySubtotalPaise homeDeliveryItemCount storePickupItemCount homeDeliverySubtotalPaise storePickupSubtotalPaise additionalChargePaise discountPaise invoiceTotalPaise previousOutstandingSnapshotPaise availableAdvanceSnapshotPaise advanceAppliedPaiseAtIssue deliveredCalendarDaysCount deliveredVisitsCount sourceDeliveryItemCount reissuedFromInvoiceId supplementsInvoiceId version postedAt voidedAt createdAt updatedAt'
      )
      .sort({ issueDate: 1, invoiceNumber: 1 })
      .lean(),
    PaymentAllocationModel.find({
      shopId,
      targetType: ALLOCATION_TARGET_TYPES.INVOICE,
      allocationStatus: ALLOCATION_STATUS.ACTIVE,
    })
      .select('targetId allocatedAmountPaise')
      .lean(),
  ]);

  const allocMap = new Map<string, number>();
  for (const a of allocations) {
    const k = String(a.targetId);
    allocMap.set(k, (allocMap.get(k) ?? 0) + Number(a.allocatedAmountPaise ?? 0));
  }

  let postedCount = 0;
  let voidedCount = 0;
  let totalBilledPaise = 0;
  let totalAllocatedPaise = 0;
  let totalRemainingPaise = 0;
  let homeDeliverySubtotalPaise = 0;
  let storePickupSubtotalPaise = 0;
  let homeDeliveryInvoicesCount = 0;
  let storePickupInvoicesCount = 0;
  let mixedInvoicesCount = 0;

  const enrichedAll = invoices.map((inv) => {
    const rawInv = inv as unknown as Record<string, unknown>;
    const sourceCount = Number(inv.sourceDeliveryItemCount ?? 0);
    const rawHomeCount = Number(rawInv.homeDeliveryItemCount ?? 0);
    const rawPickupCount = Number(rawInv.storePickupItemCount ?? 0);
    const deliverySubtotal = Number(inv.deliverySubtotalPaise ?? 0);
    // Preserve legacy invoices created before Phase 8.13.4 counters as Home Delivery.
    const homeDeliveryItemCount =
      rawHomeCount === 0 && rawPickupCount === 0 && sourceCount > 0
        ? sourceCount
        : rawHomeCount;
    const storePickupItemCount = rawPickupCount;
    const invHomeSubtotal =
      typeof rawInv.homeDeliverySubtotalPaise === 'number' &&
      (rawInv.homeDeliverySubtotalPaise > 0 || storePickupItemCount > 0)
        ? Number(rawInv.homeDeliverySubtotalPaise)
        : storePickupItemCount === 0
          ? deliverySubtotal
          : 0;
    const invPickupSubtotal = Number(rawInv.storePickupSubtotalPaise ?? 0);
    const fulfilmentComposition =
      homeDeliveryItemCount > 0 && storePickupItemCount > 0
        ? 'MIXED'
        : storePickupItemCount > 0
          ? 'STORE_PICKUP'
          : 'HOME_DELIVERY';

    const isPosted = inv.invoiceStatus === INVOICE_STATUS.POSTED;
    const invoiceTotal = Number(inv.invoiceTotalPaise ?? 0);
    const alloc = isPosted ? allocMap.get(String(inv._id)) ?? 0 : 0;
    const rem = isPosted ? Math.max(0, invoiceTotal - alloc) : 0;
    const dueDate = String(inv.dueDate ?? '');
    const isOverdue =
      isPosted &&
      rem > 0 &&
      isValidBusinessDateString(dueDate) &&
      dueDate < todayIst;
    const daysOverdue = isOverdue ? diffBusinessDays(todayIst, dueDate) : 0;
    const paymentStatus: InvoicePaymentStatus = !isPosted
      ? INVOICE_PAYMENT_STATUS.UNPAID
      : rem === 0
      ? INVOICE_PAYMENT_STATUS.PAID
      : alloc > 0
      ? INVOICE_PAYMENT_STATUS.PARTIALLY_PAID
      : INVOICE_PAYMENT_STATUS.UNPAID;

    const rawSnapshot =
      inv.customerSnapshot && typeof inv.customerSnapshot === 'object'
        ? (inv.customerSnapshot as unknown as Record<string, unknown>)
        : {};
    const customerSnapshot = {
      ...rawSnapshot,
      customerCode: String(rawSnapshot.customerCode ?? ''),
      fullName: String(rawSnapshot.fullName ?? 'Customer'),
      mobile: String(rawSnapshot.mobile ?? ''),
    };

    return {
      ...inv,
      _id: String(inv._id),
      invoiceTotalPaise: invoiceTotal,
      homeDeliveryItemCount,
      storePickupItemCount,
      homeDeliverySubtotalPaise: invHomeSubtotal,
      storePickupSubtotalPaise: invPickupSubtotal,
      fulfilmentComposition,
      customerSnapshot,
      allocatedAmountPaise: alloc,
      remainingAmountPaise: rem,
      paymentStatus,
      isOverdue,
      daysOverdue,
    };
  });

  const items = enrichedAll.filter((inv) => {
    if (fulfilmentMode === 'HOME_DELIVERY') {
      return inv.homeDeliveryItemCount > 0;
    }
    if (fulfilmentMode === 'STORE_PICKUP') {
      return inv.storePickupItemCount > 0;
    }
    return true;
  });

  for (const inv of items) {
    if (inv.invoiceStatus === INVOICE_STATUS.POSTED) {
      postedCount += 1;
      totalBilledPaise += inv.invoiceTotalPaise;
      totalAllocatedPaise += inv.allocatedAmountPaise;
      totalRemainingPaise += inv.remainingAmountPaise;
      homeDeliverySubtotalPaise += inv.homeDeliverySubtotalPaise;
      storePickupSubtotalPaise += inv.storePickupSubtotalPaise;
      if (inv.fulfilmentComposition === 'MIXED') {
        mixedInvoicesCount += 1;
      } else if (inv.fulfilmentComposition === 'STORE_PICKUP') {
        storePickupInvoicesCount += 1;
      } else {
        homeDeliveryInvoicesCount += 1;
      }
    } else if (inv.invoiceStatus === INVOICE_STATUS.VOIDED) {
      voidedCount += 1;
    }
  }

  return {
    billingMonth: month,
    fulfilmentMode,
    summary: {
      postedCount,
      voidedCount,
      totalBilledPaise,
      totalAllocatedPaise,
      totalRemainingPaise,
    },
    fulfilmentBreakdown: {
      homeDeliverySubtotalPaise,
      storePickupSubtotalPaise,
      homeDeliveryInvoicesCount,
      storePickupInvoicesCount,
      mixedInvoicesCount,
    },
    items,
  };
}

export async function getOutstandingDuesReport(
  shopId: Types.ObjectId | string
) {
  const customers = await CustomerModel.find({ shopId })
    .sort({ customerCode: 1 })
    .select(
      '_id customerCode fullName mobile status routeId assignedEmployeeId openingBalanceType openingBalancePaise openingBalanceConsumed openingBalanceAsOfDate'
    )
    .lean();

  const accountSnapshots = await computeAuthoritativeCustomerAccountsForShop(
    shopId,
    {
      preloaded: {
        customers: customers as unknown as Array<
          Record<string, unknown> & { _id: Types.ObjectId }
        >,
      },
    }
  );

  const aging = {
    openingDuesPaise: 0,
    notYetDuePaise: 0,
    overdue1to30Paise: 0,
    overdue31to60Paise: 0,
    overdue61to90Paise: 0,
    overdueOver90Paise: 0,
  };

  let totalOutstandingPaise = 0;
  const rows: Array<{
    customerId: string;
    customerCode: string;
    fullName: string;
    mobile: string;
    status: string;
    netBalancePaise: number;
    outstandingObligationsPaise: number;
    unappliedAdvancePaise: number;
    openingDuePaise: number;
    notYetDuePaise: number;
    overduePaise: number;
    maxDaysOverdue: number;
  }> = [];

  for (const cust of customers) {
    const snap = accountSnapshots.get(String(cust._id));
    if (!snap) continue;
    if (snap.netBalancePaise <= 0 && snap.outstandingObligationsPaise <= 0) {
      continue;
    }

    let custOpeningDuePaise = 0;
    let custNotYetDuePaise = 0;
    let custOverduePaise = 0;
    let maxDaysOverdue = 0;

    for (const ob of snap.obligations) {
      if (ob.remainingAmountPaise <= 0) continue;
      if (ob.targetType === ALLOCATION_TARGET_TYPES.OPENING_DUE) {
        custOpeningDuePaise += ob.remainingAmountPaise;
        aging.openingDuesPaise += ob.remainingAmountPaise;
      } else if (!ob.isOverdue) {
        custNotYetDuePaise += ob.remainingAmountPaise;
        aging.notYetDuePaise += ob.remainingAmountPaise;
      } else {
        custOverduePaise += ob.remainingAmountPaise;
        maxDaysOverdue = Math.max(maxDaysOverdue, ob.daysOverdue);
        if (ob.daysOverdue <= 30) aging.overdue1to30Paise += ob.remainingAmountPaise;
        else if (ob.daysOverdue <= 60) aging.overdue31to60Paise += ob.remainingAmountPaise;
        else if (ob.daysOverdue <= 90) aging.overdue61to90Paise += ob.remainingAmountPaise;
        else aging.overdueOver90Paise += ob.remainingAmountPaise;
      }
    }

    totalOutstandingPaise += snap.netBalancePaise;
    rows.push({
      customerId: String(cust._id),
      customerCode: cust.customerCode,
      fullName: cust.fullName,
      mobile: cust.mobile,
      status: cust.status,
      netBalancePaise: snap.netBalancePaise,
      outstandingObligationsPaise: snap.outstandingObligationsPaise,
      unappliedAdvancePaise: snap.unappliedAdvancePaise,
      openingDuePaise: custOpeningDuePaise,
      notYetDuePaise: custNotYetDuePaise,
      overduePaise: custOverduePaise,
      maxDaysOverdue,
    });
  }

  rows.sort((a, b) => b.netBalancePaise - a.netBalancePaise);

  return {
    totalOutstandingPaise,
    customersCount: rows.length,
    aging,
    items: rows,
  };
}

export async function getCollectionsReport(params: {
  shopId: Types.ObjectId | string;
  fromDate?: string;
  toDate?: string;
}) {
  const todayIst = getIstBusinessDateString();
  const currentRange = getMonthCalendarRange(todayIst.slice(0, 7));
  const fromDate = params.fromDate?.trim() || currentRange.startDate;
  const toDate = params.toDate?.trim() || todayIst;

  const payments = await CustomerPaymentModel.find({
    shopId: params.shopId,
    paymentStatus: PAYMENT_STATUS.POSTED,
    paymentDate: { $gte: fromDate, $lte: toDate },
  })
    .select(
      '_id shopId customerId paymentNumber amountPaise currency paymentDate paymentMethod referenceNumber paymentStatus notes collectedByUserId collectedByEmployeeId recordedByUserId version createdAt updatedAt'
    )
    .sort({ paymentDate: -1, createdAt: -1 })
    .lean();

  const payIds = payments.map((p) => p._id);
  const custIds = Array.from(new Set(payments.map((p) => String(p.customerId))));

  const [customers, allocations] = await Promise.all([
    custIds.length > 0
      ? CustomerModel.find({ _id: { $in: custIds }, shopId: params.shopId })
          .select('_id customerCode fullName mobile')
          .lean()
      : Promise.resolve([]),
    (payIds.length > 0
      ? PaymentAllocationModel.find({
          shopId: params.shopId,
          creditSourceType: 'PAYMENT',
          creditSourceId: { $in: payIds },
          allocationStatus: ALLOCATION_STATUS.ACTIVE,
        })
          .select('creditSourceId targetType targetId allocatedAmountPaise')
          .lean()
      : Promise.resolve([])) as Promise<
      Array<
        Pick<
          IPaymentAllocation,
          'creditSourceId' | 'targetType' | 'targetId' | 'allocatedAmountPaise'
        >
      >
    >,
  ]);

  const invoiceTargetIds = Array.from(
    new Set(
      allocations
        .filter((a) => a.targetType === ALLOCATION_TARGET_TYPES.INVOICE)
        .map((a) => String(a.targetId))
    )
  );
  const invoices =
    invoiceTargetIds.length > 0
      ? await InvoiceModel.find({
          _id: { $in: invoiceTargetIds },
          shopId: params.shopId,
        })
          .select('_id invoiceNumber billingMonth')
          .lean()
      : [];

  const custMap = new Map(customers.map((c) => [String(c._id), c] as const));
  const invMap = new Map(invoices.map((i) => [String(i._id), i] as const));
  const allocsByPay = new Map<string, typeof allocations>();
  for (const a of allocations) {
    const k = String(a.creditSourceId);
    const list = allocsByPay.get(k) ?? [];
    list.push(a);
    allocsByPay.set(k, list);
  }

  const byMethod = new Map<string, { method: string; count: number; amountPaise: number }>();
  let totalCollectedPaise = 0;
  let previousMonthDuesCollectedPaise = 0;
  let currentPeriodDuesCollectedPaise = 0;
  let advanceOrUnappliedCollectedPaise = 0;

  const items = payments.map((pay) => {
    const pid = String(pay._id);
    const payMonth = pay.paymentDate.slice(0, 7);
    totalCollectedPaise += pay.amountPaise;

    const mBucket = byMethod.get(pay.paymentMethod) ?? {
      method: pay.paymentMethod,
      count: 0,
      amountPaise: 0,
    };
    mBucket.count += 1;
    mBucket.amountPaise += pay.amountPaise;
    byMethod.set(pay.paymentMethod, mBucket);

    const pAllocs = allocsByPay.get(pid) ?? [];
    let allocatedTotal = 0;
    let prevPeriodAllocated = 0;
    let samePeriodAllocated = 0;

    for (const al of pAllocs) {
      allocatedTotal += al.allocatedAmountPaise;
      if (al.targetType === ALLOCATION_TARGET_TYPES.OPENING_DUE) {
        prevPeriodAllocated += al.allocatedAmountPaise;
      } else if (al.targetType === ALLOCATION_TARGET_TYPES.INVOICE) {
        const inv = invMap.get(String(al.targetId));
        if (inv && inv.billingMonth < payMonth) {
          prevPeriodAllocated += al.allocatedAmountPaise;
        } else {
          samePeriodAllocated += al.allocatedAmountPaise;
        }
      } else {
        prevPeriodAllocated += al.allocatedAmountPaise;
      }
    }

    const unappliedPaise = Math.max(0, pay.amountPaise - allocatedTotal);
    previousMonthDuesCollectedPaise += prevPeriodAllocated;
    currentPeriodDuesCollectedPaise += samePeriodAllocated;
    advanceOrUnappliedCollectedPaise += unappliedPaise;

    return {
      ...pay,
      _id: pid,
      customer: custMap.get(String(pay.customerId)) ?? null,
      allocatedAmountPaise: allocatedTotal,
      unappliedAmountPaise: unappliedPaise,
      previousMonthDuesPaise: prevPeriodAllocated,
      currentPeriodDuesPaise: samePeriodAllocated,
    };
  });

  return {
    fromDate,
    toDate,
    historyBasis: 'CURRENT_CORRECTED_HISTORY' as const,
    historyNote:
      'Collections reflect currently valid (non-reversed) posted payments recorded within the selected payment date range.',
    summary: {
      totalCollectedPaise,
      paymentsCount: payments.length,
      previousMonthDuesCollectedPaise,
      currentPeriodDuesCollectedPaise,
      advanceOrUnappliedCollectedPaise,
    },
    byMethod: Array.from(byMethod.values()),
    items,
  };
}

export async function getAdvancesReport(shopId: Types.ObjectId | string) {
  const customers = await CustomerModel.find({ shopId })
    .sort({ customerCode: 1 })
    .select(
      '_id customerCode fullName mobile status openingBalanceType openingBalancePaise openingBalanceConsumed openingBalanceAsOfDate'
    )
    .lean();

  const accountSnapshots = await computeAuthoritativeCustomerAccountsForShop(
    shopId,
    {
      preloaded: {
        customers: customers as unknown as Array<
          Record<string, unknown> & { _id: Types.ObjectId }
        >,
      },
    }
  );

  let totalAdvanceBalancePaise = 0;
  const items: Array<{
    customerId: string;
    customerCode: string;
    fullName: string;
    mobile: string;
    status: string;
    unappliedAdvancePaise: number;
    netBalancePaise: number;
    creditSources: unknown[];
  }> = [];
  for (const cust of customers) {
    const snap = accountSnapshots.get(String(cust._id));
    if (!snap || snap.unappliedAdvancePaise <= 0) continue;
    totalAdvanceBalancePaise += snap.unappliedAdvancePaise;
    items.push({
      customerId: String(cust._id),
      customerCode: cust.customerCode,
      fullName: cust.fullName,
      mobile: cust.mobile,
      status: cust.status,
      unappliedAdvancePaise: snap.unappliedAdvancePaise,
      netBalancePaise: snap.netBalancePaise,
      creditSources: snap.creditSources,
    });
  }

  items.sort((a, b) => b.unappliedAdvancePaise - a.unappliedAdvancePaise);
  return {
    totalAdvanceBalancePaise,
    customersCount: items.length,
    items,
  };
}

export async function getExpensesReport(params: {
  shopId: Types.ObjectId | string;
  fromDate?: string;
  toDate?: string;
}) {
  const todayIst = getIstBusinessDateString();
  const currentRange = getMonthCalendarRange(todayIst.slice(0, 7));
  const fromDate = params.fromDate?.trim() || currentRange.startDate;
  const toDate = params.toDate?.trim() || todayIst;

  const expenses = await ExpenseModel.find({
    shopId: params.shopId,
    expenseStatus: EXPENSE_STATUS.POSTED,
    expenseDate: { $gte: fromDate, $lte: toDate },
  })
    .select(
      '_id expenseNumber expenseDate expenseCategoryId categoryNameSnapshot paymentMethod vendorName referenceNumber description expenseStatus amountPaise createdAt updatedAt'
    )
    .sort({ expenseDate: -1, createdAt: -1 })
    .lean();

  const byCategory = new Map<
    string,
    { categoryName: string; count: number; amountPaise: number }
  >();
  const byMethod = new Map<
    string,
    { method: string; count: number; amountPaise: number }
  >();
  let totalExpensesPaise = 0;

  for (const exp of expenses) {
    totalExpensesPaise += exp.amountPaise;
    const c = byCategory.get(exp.categoryNameSnapshot) ?? {
      categoryName: exp.categoryNameSnapshot,
      count: 0,
      amountPaise: 0,
    };
    c.count += 1;
    c.amountPaise += exp.amountPaise;
    byCategory.set(exp.categoryNameSnapshot, c);

    const m = byMethod.get(exp.paymentMethod) ?? {
      method: exp.paymentMethod,
      count: 0,
      amountPaise: 0,
    };
    m.count += 1;
    m.amountPaise += exp.amountPaise;
    byMethod.set(exp.paymentMethod, m);
  }

  return {
    fromDate,
    toDate,
    summary: {
      totalExpensesPaise,
      expensesCount: expenses.length,
    },
    byCategory: Array.from(byCategory.values()).sort(
      (a, b) => b.amountPaise - a.amountPaise
    ),
    byMethod: Array.from(byMethod.values()),
    items: expenses,
  };
}

export async function getCashMovementReport(params: {
  shopId: Types.ObjectId | string;
  fromDate?: string;
  toDate?: string;
}) {
  const todayIst = getIstBusinessDateString();
  const currentRange = getMonthCalendarRange(todayIst.slice(0, 7));
  const fromDate = params.fromDate?.trim() || currentRange.startDate;
  const toDate = params.toDate?.trim() || todayIst;

  const [payments, expenses, refunds] = await Promise.all([
    CustomerPaymentModel.find({
      shopId: params.shopId,
      paymentStatus: PAYMENT_STATUS.POSTED,
      paymentDate: { $gte: fromDate, $lte: toDate },
    })
      .select('paymentNumber paymentDate paymentMethod amountPaise')
      .lean(),
    ExpenseModel.find({
      shopId: params.shopId,
      expenseStatus: EXPENSE_STATUS.POSTED,
      expenseDate: { $gte: fromDate, $lte: toDate },
    })
      .select('expenseNumber expenseDate paymentMethod categoryNameSnapshot amountPaise')
      .lean(),
    CustomerRefundModel.find({
      shopId: params.shopId,
      refundDate: { $gte: fromDate, $lte: toDate },
    })
      .select('refundNumber refundDate refundMethod amountPaise')
      .lean(),
  ]);

  const byMethod = new Map<
    string,
    { method: string; inflowPaise: number; outflowPaise: number; netPaise: number }
  >();
  const ensureMethod = (method: string) => {
    let row = byMethod.get(method);
    if (!row) {
      row = { method, inflowPaise: 0, outflowPaise: 0, netPaise: 0 };
      byMethod.set(method, row);
    }
    return row;
  };

  let totalInflowPaise = 0;
  let totalExpensesOutflowPaise = 0;
  let totalRefundsOutflowPaise = 0;

  for (const p of payments) {
    totalInflowPaise += p.amountPaise;
    const m = ensureMethod(p.paymentMethod);
    m.inflowPaise += p.amountPaise;
    m.netPaise += p.amountPaise;
  }
  for (const e of expenses) {
    totalExpensesOutflowPaise += e.amountPaise;
    const m = ensureMethod(e.paymentMethod);
    m.outflowPaise += e.amountPaise;
    m.netPaise -= e.amountPaise;
  }
  for (const r of refunds) {
    totalRefundsOutflowPaise += r.amountPaise;
    const m = ensureMethod(r.refundMethod);
    m.outflowPaise += r.amountPaise;
    m.netPaise -= r.amountPaise;
  }

  const netRecordedCashMovementPaise =
    totalInflowPaise - totalExpensesOutflowPaise - totalRefundsOutflowPaise;

  return {
    fromDate,
    toDate,
    historyBasis: 'CURRENT_CORRECTED_HISTORY' as const,
    historyNote:
      'Cash movement reflects net valid payment inflows minus paid expenses and customer refunds (excluding reversed/voided entries). It is not net profit.',
    summary: {
      totalInflowPaise,
      totalExpensesOutflowPaise,
      totalRefundsOutflowPaise,
      totalOutflowPaise: totalExpensesOutflowPaise + totalRefundsOutflowPaise,
      netRecordedCashMovementPaise,
      netCashFlowPaise: netRecordedCashMovementPaise,
    },
    byMethod: Array.from(byMethod.values()),
  };
}

export async function getUnbilledDeliveriesReport(
  shopId: Types.ObjectId | string,
  billingMonthInput?: string,
  fulfilmentModeInput?: ReportFulfilmentFilter
) {
  const month = billingMonthInput ? resolveMonthParam(billingMonthInput) : null;
  const fulfilmentMode: ReportFulfilmentFilter = fulfilmentModeInput ?? 'ALL';
  const filter: Record<string, unknown> = {
    shopId,
    status: DELIVERY_ITEM_STATUS.DELIVERED,
    billingLockStatus: { $ne: DELIVERY_BILLING_LOCK_STATUS.LOCKED },
  };
  if (month) {
    const r = getMonthCalendarRange(month);
    filter.deliveryDate = { $gte: r.startDate, $lt: r.endDateExclusive };
  }
  if (fulfilmentMode === FULFILMENT_MODES.STORE_PICKUP) {
    filter.fulfilmentMode = FULFILMENT_MODES.STORE_PICKUP;
  } else if (fulfilmentMode === FULFILMENT_MODES.HOME_DELIVERY) {
    filter.fulfilmentMode = { $ne: FULFILMENT_MODES.STORE_PICKUP };
  }

  const [items, customers] = await Promise.all([
    DeliveryItemModel.find(filter)
      .select(
        '_id customerId productId deliveryDate deliveryShift fulfilmentMode pickupStatus productNameSnapshot baseUnitSnapshot displayUnitSnapshot deliveredQuantityBase extraQuantityBase scheduledQuantityBase actualAmountPaise rateStatus billingLockStatus status sourceType'
      )
      .sort({ deliveryDate: 1, customerId: 1 })
      .lean(),
    CustomerModel.find({ shopId })
      .select('_id customerCode fullName mobile openingBalanceAsOfDate')
      .lean(),
  ]);

  const custMap = new Map(customers.map((c) => [String(c._id), c]));
  let totalUnbilledPaise = 0;
  let preCutoverPaise = 0;
  let homeDeliveryCount = 0;
  let homeDeliveryPaise = 0;
  let storePickupCount = 0;
  let storePickupPaise = 0;

  const enriched = items.map((item) => {
    const cust = custMap.get(String(item.customerId)) ?? null;
    const resolvedMode = resolveFulfilmentMode(item.fulfilmentMode);
    const isPreCutover = Boolean(
      cust?.openingBalanceAsOfDate &&
        item.deliveryDate < cust.openingBalanceAsOfDate
    );
    totalUnbilledPaise += item.actualAmountPaise;
    if (isPreCutover) preCutoverPaise += item.actualAmountPaise;
    if (resolvedMode === FULFILMENT_MODES.STORE_PICKUP) {
      storePickupCount += 1;
      storePickupPaise += item.actualAmountPaise;
    } else {
      homeDeliveryCount += 1;
      homeDeliveryPaise += item.actualAmountPaise;
    }
    return {
      ...item,
      _id: String(item._id),
      fulfilmentMode: resolvedMode,
      pickupStatus: item.pickupStatus ?? null,
      extraQuantityBase: Number(item.extraQuantityBase ?? 0),
      customer: cust,
      isPreCutover,
    };
  });

  return {
    billingMonth: month,
    fulfilmentMode,
    summary: {
      itemsCount: enriched.length,
      totalUnbilledPaise,
      preCutoverCount: enriched.filter((i) => i.isPreCutover).length,
      preCutoverPaise,
      billableCount: enriched.filter((i) => !i.isPreCutover).length,
      billablePaise: totalUnbilledPaise - preCutoverPaise,
      homeDeliveryCount,
      homeDeliveryPaise,
      storePickupCount,
      storePickupPaise,
    },
    items: enriched,
  };
}

export async function getFulfilmentOperationsReport(params: {
  shopId: Types.ObjectId | string;
  fromDate?: string;
  toDate?: string;
  month?: string;
  fulfilmentMode?: ReportFulfilmentFilter;
  shift?: 'ALL' | 'MORNING' | 'EVENING';
  search?: string;
}) {
  const todayIst = getIstBusinessDateString();
  let fromDate: string;
  let toDate: string;

  if (params.fromDate && params.toDate) {
    fromDate = params.fromDate;
    toDate = params.toDate;
  } else if (params.month) {
    const r = getMonthCalendarRange(resolveMonthParam(params.month));
    fromDate = r.startDate;
    toDate = r.endDate;
  } else {
    const r = getMonthCalendarRange(todayIst.slice(0, 7));
    fromDate = params.fromDate ?? r.startDate;
    toDate = params.toDate ?? todayIst;
  }

  if (!isValidBusinessDateString(fromDate) || !isValidBusinessDateString(toDate)) {
    throw new AppError(400, 'INVALID_DATE_RANGE', 'Report dates must be YYYY-MM-DD.');
  }
  if (fromDate > toDate) {
    throw new AppError(
      400,
      'INVALID_DATE_RANGE',
      'Start date must be on or before end date.'
    );
  }
  if (diffBusinessDays(toDate, fromDate) > 366) {
    throw new AppError(
      400,
      'DATE_RANGE_TOO_LARGE',
      'Fulfilment operations report range cannot exceed 366 days.'
    );
  }

  const fulfilmentMode: ReportFulfilmentFilter = params.fulfilmentMode ?? 'ALL';
  const shift: 'ALL' | 'MORNING' | 'EVENING' = params.shift ?? 'ALL';
  const searchTerm = params.search?.trim().toLowerCase() ?? '';

  const itemFilter: Record<string, unknown> = {
    shopId: params.shopId,
    deliveryDate: { $gte: fromDate, $lte: toDate },
  };
  if (shift !== 'ALL') {
    itemFilter.deliveryShift = shift;
  }
  if (fulfilmentMode === FULFILMENT_MODES.STORE_PICKUP) {
    itemFilter.fulfilmentMode = FULFILMENT_MODES.STORE_PICKUP;
  } else if (fulfilmentMode === FULFILMENT_MODES.HOME_DELIVERY) {
    itemFilter.fulfilmentMode = { $ne: FULFILMENT_MODES.STORE_PICKUP };
  }

  const [items, customers, products, subscriptions, employeeProfiles] =
    await Promise.all([
      DeliveryItemModel.find(itemFilter)
        .select(
          '_id customerId productId deliveryDate deliveryShift fulfilmentMode sourceType status pickupStatus scheduledQuantityBase deliveredQuantityBase extraQuantityBase actualAmountPaise deliveredBy collectedBy completionReason exceptionCode'
        )
        .sort({ deliveryDate: 1, deliveryShift: 1 })
        .lean(),
      CustomerModel.find({ shopId: params.shopId })
        .select('_id customerCode fullName mobile status')
        .lean(),
      ProductModel.find({ shopId: params.shopId })
        .select('_id name baseUnit displayUnit status')
        .lean(),
      CustomerSubscriptionModel.find({
        shopId: params.shopId,
        status: {
          $in: [
            CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE,
            CUSTOMER_SUBSCRIPTION_STATUS.PAUSED,
          ],
        },
      })
        .select(
          '_id customerId productId subscriptionCode deliveryShift fulfilmentMode hybridFulfilmentSchedule status'
        )
        .sort({ subscriptionCode: 1 })
        .lean(),
      EmployeeProfileModel.find({ shopId: params.shopId })
        .select('_id userId employeeCode permissions status')
        .lean(),
    ]);

  const userIds = Array.from(
    new Set([
      ...employeeProfiles.map((e) => String(e.userId)),
      ...items
        .map((it) => (it.deliveredBy ? String(it.deliveredBy) : null))
        .filter((v): v is string => Boolean(v)),
      ...items
        .map((it) => (it.collectedBy ? String(it.collectedBy) : null))
        .filter((v): v is string => Boolean(v)),
    ])
  );

  const subIds = subscriptions.map((s) => s._id);
  const [users, revisions] = await Promise.all([
    userIds.length > 0
      ? UserModel.find({ _id: { $in: userIds } })
          .select('_id name mobile')
          .lean()
      : Promise.resolve([]),
    subIds.length > 0
      ? CustomerSubscriptionRevisionModel.find({
          shopId: params.shopId,
          subscriptionId: { $in: subIds },
        })
          .sort({ revisionNumber: -1 })
          .select('subscriptionId quantityBase')
          .lean()
      : Promise.resolve([]),
  ]);

  const custMap = new Map(customers.map((c) => [String(c._id), c] as const));
  const prodMap = new Map(products.map((p) => [String(p._id), p] as const));
  const userMap = new Map(users.map((u) => [String(u._id), u] as const));
  const latestQtyBySub = new Map<string, number>();
  for (const rev of revisions) {
    const k = String(rev.subscriptionId);
    if (!latestQtyBySub.has(k)) {
      latestQtyBySub.set(k, Number(rev.quantityBase ?? 0));
    }
  }

  const matchesSearch = (
    customer: (typeof customers)[number] | undefined,
    productName: string
  ) => {
    if (!searchTerm) return true;
    return (
      (customer?.fullName ?? '').toLowerCase().includes(searchTerm) ||
      (customer?.customerCode ?? '').toLowerCase().includes(searchTerm) ||
      (customer?.mobile ?? '').toLowerCase().includes(searchTerm) ||
      productName.toLowerCase().includes(searchTerm)
    );
  };

  const summary = {
    totalItemsCount: 0,
    homeDeliveryScheduledCount: 0,
    homeDeliveryDeliveredCount: 0,
    homeDeliveryPendingCount: 0,
    homeDeliveryNotDeliveredCount: 0,
    homeDeliveryCancelledCount: 0,
    pickupScheduledCount: 0,
    pickupCollectedCount: 0,
    pickupPartiallyCollectedCount: 0,
    pickupPendingCount: 0,
    pickupNotCollectedCount: 0,
    pickupCancelledCount: 0,
    totalScheduledQuantityBase: 0,
    totalActualQuantityBase: 0,
    totalExtraIncludedQuantityBase: 0,
    totalCancelledQuantityBase: 0,
    totalNotCollectedOrDeliveredQuantityBase: 0,
    pickupPartialShortfallQuantityBase: 0,
    homeDeliverySupplyValuePaise: 0,
    storePickupSupplyValuePaise: 0,
    combinedMilkSupplyValuePaise: 0,
  };

  interface DailyRow {
    date: string;
    homeDeliveryScheduledCount: number;
    homeDeliveryDeliveredCount: number;
    pickupScheduledCount: number;
    pickupCollectedCount: number;
    pickupPartiallyCollectedCount: number;
    pendingCount: number;
    notCollectedOrDeliveredCount: number;
    cancelledCount: number;
    scheduledQuantityBase: number;
    actualQuantityBase: number;
    extraIncludedQuantityBase: number;
    supplyValuePaise: number;
  }

  interface ProductRow {
    productId: string;
    productName: string;
    baseUnit: ProductBaseUnit;
    displayUnit: ProductDisplayUnit;
    scheduledQuantityBase: number;
    homeDeliveredQuantityBase: number;
    pickupCollectedQuantityBase: number;
    combinedActualQuantityBase: number;
    extraIncludedQuantityBase: number;
    notDeliveredQuantityBase: number;
    notCollectedQuantityBase: number;
    cancelledQuantityBase: number;
    homeDeliveryCount: number;
    pickupCount: number;
    supplyValuePaise: number;
  }

  interface EmployeeRow {
    employeeProfileId: string | null;
    userId: string;
    employeeCode: string;
    fullName: string;
    operationalResponsibility: string;
    homeDeliveryCompletedCount: number;
    homeDeliveryNotDeliveredCount: number;
    homeDeliveryQuantityBase: number;
    pickupCollectedCount: number;
    pickupPartiallyCollectedCount: number;
    pickupNotCollectedCount: number;
    pickupQuantityBase: number;
    totalActionsCount: number;
  }

  const dailyMap = new Map<string, DailyRow>();
  const productAgg = new Map<string, ProductRow>();
  const employeeAgg = new Map<string, EmployeeRow>();

  for (const emp of employeeProfiles) {
    const uid = String(emp.userId);
    const u = userMap.get(uid);
    const perms = normalizeEmployeePermissions(emp.permissions);
    employeeAgg.set(uid, {
      employeeProfileId: String(emp._id),
      userId: uid,
      employeeCode: emp.employeeCode,
      fullName: u?.name ?? emp.employeeCode,
      operationalResponsibility: deriveEmployeeResponsibility(perms),
      homeDeliveryCompletedCount: 0,
      homeDeliveryNotDeliveredCount: 0,
      homeDeliveryQuantityBase: 0,
      pickupCollectedCount: 0,
      pickupPartiallyCollectedCount: 0,
      pickupNotCollectedCount: 0,
      pickupQuantityBase: 0,
      totalActionsCount: 0,
    });
  }

  const pendingAndUncollected: Array<{
    itemId: string;
    deliveryDate: string;
    deliveryShift: string;
    fulfilmentMode: FulfilmentMode;
    status: string;
    pickupStatus: string | null;
    customerId: string;
    customerCode: string;
    customerName: string;
    productName: string;
    baseUnit: ProductBaseUnit;
    displayUnit: ProductDisplayUnit;
    scheduledQuantityBase: number;
    deliveredQuantityBase: number;
    uncollectedOrPendingQuantityBase: number;
    reason: string | null;
  }> = [];

  for (const item of items) {
    const cust = custMap.get(String(item.customerId));
    if (!matchesSearch(cust, item.productNameSnapshot)) continue;

    const mode = resolveFulfilmentMode(item.fulfilmentMode);
    const scheduledQty = Number(item.scheduledQuantityBase ?? 0);
    const isCompletedDelivered = item.status === DELIVERY_ITEM_STATUS.DELIVERED;
    const actualQty = isCompletedDelivered
      ? Number(item.deliveredQuantityBase ?? 0)
      : 0;
    const extraIncludedQty = isCompletedDelivered
      ? item.sourceType === 'EXTRA_ORDER'
        ? actualQty
        : Math.min(actualQty, Math.max(0, Number(item.extraQuantityBase ?? 0)))
      : 0;
    const supplyAmt = isCompletedDelivered ? Number(item.actualAmountPaise ?? 0) : 0;

    summary.totalItemsCount += 1;

    const dayRow = dailyMap.get(item.deliveryDate) ?? {
      date: item.deliveryDate,
      homeDeliveryScheduledCount: 0,
      homeDeliveryDeliveredCount: 0,
      pickupScheduledCount: 0,
      pickupCollectedCount: 0,
      pickupPartiallyCollectedCount: 0,
      pendingCount: 0,
      notCollectedOrDeliveredCount: 0,
      cancelledCount: 0,
      scheduledQuantityBase: 0,
      actualQuantityBase: 0,
      extraIncludedQuantityBase: 0,
      supplyValuePaise: 0,
    };

    const pk = String(item.productId);
    const prodRow = productAgg.get(pk) ?? {
      productId: pk,
      productName: item.productNameSnapshot,
      baseUnit: item.baseUnitSnapshot,
      displayUnit: item.displayUnitSnapshot ?? PRODUCT_DISPLAY_UNITS.LITRE,
      scheduledQuantityBase: 0,
      homeDeliveredQuantityBase: 0,
      pickupCollectedQuantityBase: 0,
      combinedActualQuantityBase: 0,
      extraIncludedQuantityBase: 0,
      notDeliveredQuantityBase: 0,
      notCollectedQuantityBase: 0,
      cancelledQuantityBase: 0,
      homeDeliveryCount: 0,
      pickupCount: 0,
      supplyValuePaise: 0,
    };

    if (mode === FULFILMENT_MODES.HOME_DELIVERY) {
      summary.homeDeliveryScheduledCount += 1;
      dayRow.homeDeliveryScheduledCount += 1;
      prodRow.homeDeliveryCount += 1;

      if (item.status === DELIVERY_ITEM_STATUS.DELIVERED) {
        summary.homeDeliveryDeliveredCount += 1;
        dayRow.homeDeliveryDeliveredCount += 1;
      } else if (item.status === DELIVERY_ITEM_STATUS.PENDING) {
        summary.homeDeliveryPendingCount += 1;
        dayRow.pendingCount += 1;
      } else if (item.status === DELIVERY_ITEM_STATUS.NOT_DELIVERED) {
        summary.homeDeliveryNotDeliveredCount += 1;
        dayRow.notCollectedOrDeliveredCount += 1;
        summary.totalNotCollectedOrDeliveredQuantityBase += scheduledQty;
        prodRow.notDeliveredQuantityBase += scheduledQty;
      } else if (item.status === DELIVERY_ITEM_STATUS.CANCELLED) {
        summary.homeDeliveryCancelledCount += 1;
        dayRow.cancelledCount += 1;
      }

      if (item.status !== DELIVERY_ITEM_STATUS.CANCELLED) {
        summary.totalScheduledQuantityBase += scheduledQty;
        dayRow.scheduledQuantityBase += scheduledQty;
        prodRow.scheduledQuantityBase += scheduledQty;
      } else {
        summary.totalCancelledQuantityBase += scheduledQty;
        prodRow.cancelledQuantityBase += scheduledQty;
      }

      if (isCompletedDelivered) {
        summary.totalActualQuantityBase += actualQty;
        summary.totalExtraIncludedQuantityBase += extraIncludedQty;
        summary.homeDeliverySupplyValuePaise += supplyAmt;
        summary.combinedMilkSupplyValuePaise += supplyAmt;
        dayRow.actualQuantityBase += actualQty;
        dayRow.extraIncludedQuantityBase += extraIncludedQty;
        dayRow.supplyValuePaise += supplyAmt;
        prodRow.homeDeliveredQuantityBase += actualQty;
        prodRow.combinedActualQuantityBase += actualQty;
        prodRow.extraIncludedQuantityBase += extraIncludedQty;
        prodRow.supplyValuePaise += supplyAmt;
      }

      const actorUid = item.deliveredBy ? String(item.deliveredBy) : '';
      if (
        actorUid &&
        (item.status === DELIVERY_ITEM_STATUS.DELIVERED ||
          item.status === DELIVERY_ITEM_STATUS.NOT_DELIVERED)
      ) {
        const u = userMap.get(actorUid);
        const empRow = employeeAgg.get(actorUid) ?? {
          employeeProfileId: null,
          userId: actorUid,
          employeeCode: 'STAFF',
          fullName: u?.name ?? 'Shop / Staff',
          operationalResponsibility: 'HOME_DELIVERY_ONLY',
          homeDeliveryCompletedCount: 0,
          homeDeliveryNotDeliveredCount: 0,
          homeDeliveryQuantityBase: 0,
          pickupCollectedCount: 0,
          pickupPartiallyCollectedCount: 0,
          pickupNotCollectedCount: 0,
          pickupQuantityBase: 0,
          totalActionsCount: 0,
        };
        if (item.status === DELIVERY_ITEM_STATUS.DELIVERED) {
          empRow.homeDeliveryCompletedCount += 1;
          empRow.homeDeliveryQuantityBase += actualQty;
        } else {
          empRow.homeDeliveryNotDeliveredCount += 1;
        }
        empRow.totalActionsCount += 1;
        employeeAgg.set(actorUid, empRow);
      }

      if (item.status !== DELIVERY_ITEM_STATUS.DELIVERED) {
        pendingAndUncollected.push({
          itemId: String(item._id),
          deliveryDate: item.deliveryDate,
          deliveryShift: item.deliveryShift,
          fulfilmentMode: mode,
          status: item.status,
          pickupStatus: null,
          customerId: String(item.customerId),
          customerCode: cust?.customerCode ?? '',
          customerName: cust?.fullName ?? 'Customer',
          productName: item.productNameSnapshot,
          baseUnit: item.baseUnitSnapshot,
          displayUnit: item.displayUnitSnapshot ?? PRODUCT_DISPLAY_UNITS.LITRE,
          scheduledQuantityBase: scheduledQty,
          deliveredQuantityBase: 0,
          uncollectedOrPendingQuantityBase: scheduledQty,
          reason: item.completionReason ?? item.exceptionCode ?? null,
        });
      }
    } else {
      const pStatus = resolvePickupItemStatus({
        pickupStatus: item.pickupStatus ?? null,
        status: item.status,
        scheduledQuantityBase: scheduledQty,
        deliveredQuantityBase: Number(item.deliveredQuantityBase ?? 0),
      });

      summary.pickupScheduledCount += 1;
      dayRow.pickupScheduledCount += 1;
      prodRow.pickupCount += 1;

      if (pStatus === PICKUP_ITEM_STATUS.COLLECTED) {
        summary.pickupCollectedCount += 1;
        dayRow.pickupCollectedCount += 1;
      } else if (pStatus === PICKUP_ITEM_STATUS.PARTIALLY_COLLECTED) {
        summary.pickupPartiallyCollectedCount += 1;
        dayRow.pickupPartiallyCollectedCount += 1;
        const shortfall = Math.max(0, scheduledQty - actualQty);
        summary.pickupPartialShortfallQuantityBase += shortfall;
      } else if (pStatus === PICKUP_ITEM_STATUS.PENDING) {
        summary.pickupPendingCount += 1;
        dayRow.pendingCount += 1;
      } else if (pStatus === PICKUP_ITEM_STATUS.NOT_COLLECTED) {
        summary.pickupNotCollectedCount += 1;
        dayRow.notCollectedOrDeliveredCount += 1;
        summary.totalNotCollectedOrDeliveredQuantityBase += scheduledQty;
        prodRow.notCollectedQuantityBase += scheduledQty;
      } else if (pStatus === PICKUP_ITEM_STATUS.CANCELLED) {
        summary.pickupCancelledCount += 1;
        dayRow.cancelledCount += 1;
      }

      if (pStatus !== PICKUP_ITEM_STATUS.CANCELLED) {
        summary.totalScheduledQuantityBase += scheduledQty;
        dayRow.scheduledQuantityBase += scheduledQty;
        prodRow.scheduledQuantityBase += scheduledQty;
      } else {
        summary.totalCancelledQuantityBase += scheduledQty;
        prodRow.cancelledQuantityBase += scheduledQty;
      }

      if (isCompletedDelivered) {
        summary.totalActualQuantityBase += actualQty;
        summary.totalExtraIncludedQuantityBase += extraIncludedQty;
        summary.storePickupSupplyValuePaise += supplyAmt;
        summary.combinedMilkSupplyValuePaise += supplyAmt;
        dayRow.actualQuantityBase += actualQty;
        dayRow.extraIncludedQuantityBase += extraIncludedQty;
        dayRow.supplyValuePaise += supplyAmt;
        prodRow.pickupCollectedQuantityBase += actualQty;
        prodRow.combinedActualQuantityBase += actualQty;
        prodRow.extraIncludedQuantityBase += extraIncludedQty;
        prodRow.supplyValuePaise += supplyAmt;
      }

      const collectorUid = item.collectedBy
        ? String(item.collectedBy)
        : item.deliveredBy
          ? String(item.deliveredBy)
          : '';
      if (
        collectorUid &&
        (pStatus === PICKUP_ITEM_STATUS.COLLECTED ||
          pStatus === PICKUP_ITEM_STATUS.PARTIALLY_COLLECTED ||
          pStatus === PICKUP_ITEM_STATUS.NOT_COLLECTED)
      ) {
        const u = userMap.get(collectorUid);
        const empRow = employeeAgg.get(collectorUid) ?? {
          employeeProfileId: null,
          userId: collectorUid,
          employeeCode: 'STAFF',
          fullName: u?.name ?? 'Shop / Staff',
          operationalResponsibility: 'STORE_PICKUP_ONLY',
          homeDeliveryCompletedCount: 0,
          homeDeliveryNotDeliveredCount: 0,
          homeDeliveryQuantityBase: 0,
          pickupCollectedCount: 0,
          pickupPartiallyCollectedCount: 0,
          pickupNotCollectedCount: 0,
          pickupQuantityBase: 0,
          totalActionsCount: 0,
        };
        if (pStatus === PICKUP_ITEM_STATUS.COLLECTED) {
          empRow.pickupCollectedCount += 1;
          empRow.pickupQuantityBase += actualQty;
        } else if (pStatus === PICKUP_ITEM_STATUS.PARTIALLY_COLLECTED) {
          empRow.pickupPartiallyCollectedCount += 1;
          empRow.pickupQuantityBase += actualQty;
        } else if (pStatus === PICKUP_ITEM_STATUS.NOT_COLLECTED) {
          empRow.pickupNotCollectedCount += 1;
        }
        empRow.totalActionsCount += 1;
        employeeAgg.set(collectorUid, empRow);
      }

      if (pStatus !== PICKUP_ITEM_STATUS.COLLECTED) {
        const shortfallOrPending =
          pStatus === PICKUP_ITEM_STATUS.PARTIALLY_COLLECTED
            ? Math.max(0, scheduledQty - actualQty)
            : scheduledQty;
        pendingAndUncollected.push({
          itemId: String(item._id),
          deliveryDate: item.deliveryDate,
          deliveryShift: item.deliveryShift,
          fulfilmentMode: mode,
          status: item.status,
          pickupStatus: pStatus,
          customerId: String(item.customerId),
          customerCode: cust?.customerCode ?? '',
          customerName: cust?.fullName ?? 'Customer',
          productName: item.productNameSnapshot,
          baseUnit: item.baseUnitSnapshot,
          displayUnit: item.displayUnitSnapshot ?? PRODUCT_DISPLAY_UNITS.LITRE,
          scheduledQuantityBase: scheduledQty,
          deliveredQuantityBase: actualQty,
          uncollectedOrPendingQuantityBase: shortfallOrPending,
          reason: item.completionReason ?? item.exceptionCode ?? null,
        });
      }
    }

    dailyMap.set(item.deliveryDate, dayRow);
    productAgg.set(pk, prodRow);
  }

  const subscriptionTotals = {
    totalActiveOrPaused: 0,
    homeDeliveryCount: 0,
    storePickupCount: 0,
    hybridCount: 0,
    activeCount: 0,
    pausedCount: 0,
  };
  const subscriptionItems: Array<{
    subscriptionId: string;
    subscriptionCode: string;
    customerId: string;
    customerCode: string;
    customerName: string;
    customerMobile: string;
    productName: string;
    deliveryShift: string;
    quantityBase: number;
    baseUnit: ProductBaseUnit;
    displayUnit: ProductDisplayUnit;
    status: string;
    fulfilmentMode: string;
    hybridDefaultMode: string | null;
  }> = [];

  for (const sub of subscriptions) {
    if (shift !== 'ALL' && sub.deliveryShift !== shift) continue;
    const cust = custMap.get(String(sub.customerId));
    const prod = prodMap.get(String(sub.productId));
    const productName = prod?.name ?? 'Product';
    if (!matchesSearch(cust, productName)) continue;

    const subMode = normalizeSubscriptionFulfilmentMode(sub.fulfilmentMode);
    if (
      fulfilmentMode === FULFILMENT_MODES.HOME_DELIVERY &&
      subMode === SUBSCRIPTION_FULFILMENT_MODES.STORE_PICKUP
    ) {
      continue;
    }
    if (
      fulfilmentMode === FULFILMENT_MODES.STORE_PICKUP &&
      subMode === SUBSCRIPTION_FULFILMENT_MODES.HOME_DELIVERY
    ) {
      continue;
    }

    subscriptionTotals.totalActiveOrPaused += 1;
    if (sub.status === CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE) {
      subscriptionTotals.activeCount += 1;
    } else {
      subscriptionTotals.pausedCount += 1;
    }
    if (subMode === SUBSCRIPTION_FULFILMENT_MODES.HOME_DELIVERY) {
      subscriptionTotals.homeDeliveryCount += 1;
    } else if (subMode === SUBSCRIPTION_FULFILMENT_MODES.STORE_PICKUP) {
      subscriptionTotals.storePickupCount += 1;
    } else {
      subscriptionTotals.hybridCount += 1;
    }

    subscriptionItems.push({
      subscriptionId: String(sub._id),
      subscriptionCode: sub.subscriptionCode,
      customerId: String(sub.customerId),
      customerCode: cust?.customerCode ?? '',
      customerName: cust?.fullName ?? 'Customer',
      customerMobile: cust?.mobile ?? '',
      productName,
      deliveryShift: sub.deliveryShift,
      quantityBase: latestQtyBySub.get(String(sub._id)) ?? 0,
      baseUnit: prod?.baseUnit ?? 'ML',
      displayUnit: prod?.displayUnit ?? PRODUCT_DISPLAY_UNITS.LITRE,
      status: sub.status,
      fulfilmentMode: subMode,
      hybridDefaultMode: sub.hybridFulfilmentSchedule?.defaultMode ?? null,
    });
  }

  return {
    fromDate,
    toDate,
    fulfilmentMode,
    shift,
    summary,
    dailySeries: Array.from(dailyMap.values()).sort((a, b) =>
      a.date.localeCompare(b.date)
    ),
    subscriptionModes: {
      totals: subscriptionTotals,
      items: subscriptionItems.slice(0, 300),
    },
    employeeActivity: Array.from(employeeAgg.values())
      .filter((e) => {
        if (fulfilmentMode === FULFILMENT_MODES.HOME_DELIVERY) {
          return (
            e.operationalResponsibility !== 'STORE_PICKUP_ONLY' ||
            e.homeDeliveryCompletedCount > 0 ||
            e.homeDeliveryNotDeliveredCount > 0
          );
        }
        if (fulfilmentMode === FULFILMENT_MODES.STORE_PICKUP) {
          return (
            e.operationalResponsibility !== 'HOME_DELIVERY_ONLY' ||
            e.pickupCollectedCount > 0 ||
            e.pickupPartiallyCollectedCount > 0 ||
            e.pickupNotCollectedCount > 0
          );
        }
        return true;
      })
      .sort((a, b) => b.totalActionsCount - a.totalActionsCount || a.fullName.localeCompare(b.fullName)),
    productConsumption: Array.from(productAgg.values()).sort((a, b) =>
      a.productName.localeCompare(b.productName)
    ),
    pendingAndUncollected: pendingAndUncollected
      .sort((a, b) => {
        const d = b.deliveryDate.localeCompare(a.deliveryDate);
        if (d !== 0) return d;
        const s = a.deliveryShift.localeCompare(b.deliveryShift);
        if (s !== 0) return s;
        return a.customerName.localeCompare(b.customerName);
      })
      .slice(0, 300),
  };
}

export async function getInvoiceOverdueSummary(
  shopId: Types.ObjectId | string
) {
  const todayIst = getIstBusinessDateString();
  const [invoices, allocations] = await Promise.all([
    InvoiceModel.find({
      shopId,
      invoiceStatus: INVOICE_STATUS.POSTED,
      dueDate: { $lt: todayIst },
    })
      .select('_id invoiceNumber dueDate invoiceTotalPaise')
      .lean(),
    PaymentAllocationModel.find({
      shopId,
      targetType: ALLOCATION_TARGET_TYPES.INVOICE,
      allocationStatus: ALLOCATION_STATUS.ACTIVE,
    })
      .select('targetId allocatedAmountPaise')
      .lean(),
  ]);
  const allocMap = new Map<string, number>();
  for (const a of allocations) {
    const k = String(a.targetId);
    allocMap.set(k, (allocMap.get(k) ?? 0) + a.allocatedAmountPaise);
  }
  return invoices
    .map((inv) => {
      const rem = Math.max(
        0,
        inv.invoiceTotalPaise - (allocMap.get(String(inv._id)) ?? 0)
      );
      return {
        invoiceId: String(inv._id),
        invoiceNumber: inv.invoiceNumber,
        dueDate: inv.dueDate,
        remainingAmountPaise: rem,
        daysOverdue: diffBusinessDays(todayIst, inv.dueDate),
      };
    })
    .filter((i) => i.remainingAmountPaise > 0);
}
