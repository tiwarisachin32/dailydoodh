import type { Types } from 'mongoose';
import {
  ALLOCATION_STATUS,
  ALLOCATION_TARGET_TYPES,
  DELIVERY_BILLING_LOCK_STATUS,
  DELIVERY_ITEM_STATUS,
  EXPENSE_STATUS,
  INVOICE_PAYMENT_STATUS,
  INVOICE_STATUS,
  OPENING_BALANCE_TYPES,
  PAYMENT_METHODS,
  PAYMENT_STATUS,
  type InvoicePaymentStatus,
} from '../constants/domain.ts';
import { BillingPeriodModel } from '../models/BillingPeriod.ts';
import { CustomerModel } from '../models/Customer.ts';
import { CustomerPaymentModel } from '../models/CustomerPayment.ts';
import { CustomerRefundModel } from '../models/CustomerRefund.ts';
import { DeliveryItemModel } from '../models/DeliveryItem.ts';
import { ExpenseModel } from '../models/Expense.ts';
import { InvoiceModel } from '../models/Invoice.ts';
import { PaymentAllocationModel } from '../models/PaymentAllocation.ts';
import {
  diffBusinessDays,
  getIstBusinessDateString,
  getMonthCalendarRange,
  isValidBusinessDateString,
  isValidMonthString,
} from '../utils/dateTime.ts';
import { AppError } from '../utils/errors.ts';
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
      .select('amountPaise paymentMethod')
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
  let cashCollectedPaise = 0;
  let upiCollectedPaise = 0;
  let chequeCollectedPaise = 0;
  let bankAndOtherCollectedPaise = 0;

  for (const pay of monthPayments) {
    const amt = Number(pay.amountPaise ?? 0);
    monthCollectedAmountPaise += amt;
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

export async function getBillingReport(
  shopId: Types.ObjectId | string,
  billingMonthInput?: string
) {
  const month = resolveMonthParam(billingMonthInput);
  const todayIst = getIstBusinessDateString();

  const [invoices, allocations] = await Promise.all([
    InvoiceModel.find({ shopId, billingMonth: month })
      .select(
        '_id shopId customerId billingPeriodId billingMonth invoiceNumber invoiceType invoiceStatus issueDate dueDate periodStartDate periodEndDateExclusive customerSnapshot currency deliverySubtotalPaise additionalChargePaise discountPaise invoiceTotalPaise previousOutstandingSnapshotPaise availableAdvanceSnapshotPaise advanceAppliedPaiseAtIssue deliveredCalendarDaysCount deliveredVisitsCount sourceDeliveryItemCount reissuedFromInvoiceId supplementsInvoiceId version postedAt voidedAt createdAt updatedAt'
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

  const items = invoices.map((inv) => {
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

    if (isPosted) {
      postedCount += 1;
      totalBilledPaise += invoiceTotal;
      totalAllocatedPaise += alloc;
      totalRemainingPaise += rem;
    } else if (inv.invoiceStatus === INVOICE_STATUS.VOIDED) {
      voidedCount += 1;
    }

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
      customerSnapshot,
      allocatedAmountPaise: alloc,
      remainingAmountPaise: rem,
      paymentStatus,
      isOverdue,
      daysOverdue,
    };
  });

  return {
    billingMonth: month,
    summary: {
      postedCount,
      voidedCount,
      totalBilledPaise,
      totalAllocatedPaise,
      totalRemainingPaise,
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
  const rows = [];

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
      : [],
    payIds.length > 0
      ? PaymentAllocationModel.find({
          shopId: params.shopId,
          creditSourceType: 'PAYMENT',
          creditSourceId: { $in: payIds },
          allocationStatus: ALLOCATION_STATUS.ACTIVE,
        })
          .select('creditSourceId targetType targetId allocatedAmountPaise')
          .lean()
      : [],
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

  const custMap = new Map(customers.map((c) => [String(c._id), c]));
  const invMap = new Map(invoices.map((i) => [String(i._id), i]));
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
  const items = [];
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
  billingMonthInput?: string
) {
  const month = billingMonthInput ? resolveMonthParam(billingMonthInput) : null;
  const filter: Record<string, unknown> = {
    shopId,
    status: DELIVERY_ITEM_STATUS.DELIVERED,
    billingLockStatus: { $ne: DELIVERY_BILLING_LOCK_STATUS.LOCKED },
  };
  if (month) {
    const r = getMonthCalendarRange(month);
    filter.deliveryDate = { $gte: r.startDate, $lt: r.endDateExclusive };
  }

  const [items, customers] = await Promise.all([
    DeliveryItemModel.find(filter)
      .select(
        '_id customerId productId deliveryDate deliveryShift productNameSnapshot baseUnitSnapshot displayUnitSnapshot deliveredQuantityBase scheduledQuantityBase actualAmountPaise rateStatus billingLockStatus status sourceType'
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

  const enriched = items.map((item) => {
    const cust = custMap.get(String(item.customerId)) ?? null;
    const isPreCutover = Boolean(
      cust?.openingBalanceAsOfDate &&
        item.deliveryDate < cust.openingBalanceAsOfDate
    );
    totalUnbilledPaise += item.actualAmountPaise;
    if (isPreCutover) preCutoverPaise += item.actualAmountPaise;
    return {
      ...item,
      _id: String(item._id),
      customer: cust,
      isPreCutover,
    };
  });

  return {
    billingMonth: month,
    summary: {
      itemsCount: enriched.length,
      totalUnbilledPaise,
      preCutoverCount: enriched.filter((i) => i.isPreCutover).length,
      preCutoverPaise,
      billableCount: enriched.filter((i) => !i.isPreCutover).length,
      billablePaise: totalUnbilledPaise - preCutoverPaise,
    },
    items: enriched,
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
