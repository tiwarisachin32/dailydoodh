import { escapeCsvCell } from '../utils/sanitize.ts';

function paiseToInr(paise: number): string {
  return (paise / 100).toFixed(2);
}

function buildCsv(headers: string[], rows: Array<Array<unknown>>): string {
  const lines = [headers.map(escapeCsvCell).join(',')];
  for (const row of rows) {
    lines.push(row.map(escapeCsvCell).join(','));
  }
  return lines.join('\n');
}

export function buildMonthlyInvoicesCsv(
  items: Array<Record<string, unknown>>
): string {
  const headers = [
    'Invoice Number',
    'Billing Month',
    'Invoice Type',
    'Invoice Status',
    'Payment Status',
    'Fulfilment Composition',
    'Customer Code',
    'Customer Name',
    'Customer Mobile',
    'Issue Date',
    'Due Date',
    'Delivered Days',
    'Delivered Visits',
    'Home Delivery Items',
    'Store Pickup Items',
    'Home Delivery Subtotal (INR)',
    'Store Pickup Subtotal (INR)',
    'Delivery Subtotal (INR)',
    'Additional Charge (INR)',
    'Discount (INR)',
    'Invoice Total (INR)',
    'Allocated/Paid (INR)',
    'Remaining Due (INR)',
    'Invoice Total (Paise)',
    'Remaining Due (Paise)',
  ];
  const rows = items.map((inv) => {
    const cust = (inv.customerSnapshot as Record<string, unknown>) ?? {};
    const homeItems = Number(inv.homeDeliveryItemCount ?? 0);
    const pickupItems = Number(inv.storePickupItemCount ?? 0);
    const composition =
      (inv.fulfilmentComposition as string | undefined) ??
      (homeItems > 0 && pickupItems > 0
        ? 'MIXED'
        : pickupItems > 0
          ? 'STORE_PICKUP'
          : 'HOME_DELIVERY');
    return [
      inv.invoiceNumber ?? '',
      inv.billingMonth ?? '',
      inv.invoiceType ?? '',
      inv.invoiceStatus ?? '',
      inv.paymentStatus ?? '',
      composition,
      cust.customerCode ?? '',
      cust.fullName ?? '',
      cust.mobile ?? '',
      inv.issueDate ?? '',
      inv.dueDate ?? '',
      inv.deliveredCalendarDaysCount ?? 0,
      inv.deliveredVisitsCount ?? 0,
      homeItems,
      pickupItems,
      paiseToInr(Number(inv.homeDeliverySubtotalPaise ?? 0)),
      paiseToInr(Number(inv.storePickupSubtotalPaise ?? 0)),
      paiseToInr(Number(inv.deliverySubtotalPaise ?? 0)),
      paiseToInr(Number(inv.additionalChargePaise ?? 0)),
      paiseToInr(Number(inv.discountPaise ?? 0)),
      paiseToInr(Number(inv.invoiceTotalPaise ?? 0)),
      paiseToInr(Number(inv.allocatedAmountPaise ?? 0)),
      paiseToInr(Number(inv.remainingAmountPaise ?? 0)),
      Number(inv.invoiceTotalPaise ?? 0),
      Number(inv.remainingAmountPaise ?? 0),
    ];
  });
  return buildCsv(headers, rows);
}

export function buildCustomerLedgerCsv(params: {
  customer: Record<string, unknown>;
  openingBalanceBeforeRangePaise: number;
  items: Array<Record<string, unknown>>;
}): string {
  const headers = [
    'Customer Code',
    'Customer Name',
    'Entry Number',
    'Business Date',
    'Entry Type',
    'Description',
    'Debit (INR)',
    'Credit (INR)',
    'Running Balance (INR)',
    'Balance Type',
    'Debit (Paise)',
    'Credit (Paise)',
    'Running Balance (Paise)',
  ];
  const rows: Array<Array<unknown>> = [
    [
      params.customer.customerCode ?? '',
      params.customer.fullName ?? '',
      'OPENING',
      '',
      'OPENING_BALANCE_CARRIED',
      'Balance Carried Forward Before Date Filter',
      params.openingBalanceBeforeRangePaise > 0
        ? paiseToInr(params.openingBalanceBeforeRangePaise)
        : '0.00',
      params.openingBalanceBeforeRangePaise < 0
        ? paiseToInr(Math.abs(params.openingBalanceBeforeRangePaise))
        : '0.00',
      paiseToInr(Math.abs(params.openingBalanceBeforeRangePaise)),
      params.openingBalanceBeforeRangePaise > 0
        ? 'DUE'
        : params.openingBalanceBeforeRangePaise < 0
        ? 'ADVANCE'
        : 'SETTLED',
      params.openingBalanceBeforeRangePaise > 0
        ? params.openingBalanceBeforeRangePaise
        : 0,
      params.openingBalanceBeforeRangePaise < 0
        ? Math.abs(params.openingBalanceBeforeRangePaise)
        : 0,
      params.openingBalanceBeforeRangePaise,
    ],
  ];

  for (const row of params.items) {
    const rb = Number(row.runningBalancePaise ?? 0);
    rows.push([
      params.customer.customerCode ?? '',
      params.customer.fullName ?? '',
      row.entryNumber ?? '',
      row.businessDate ?? '',
      row.entryType ?? '',
      row.description ?? '',
      paiseToInr(Number(row.debitPaise ?? 0)),
      paiseToInr(Number(row.creditPaise ?? 0)),
      paiseToInr(Math.abs(rb)),
      row.runningBalanceLabel ?? '',
      Number(row.debitPaise ?? 0),
      Number(row.creditPaise ?? 0),
      rb,
    ]);
  }
  return buildCsv(headers, rows);
}

export function buildPaymentsHistoryCsv(
  items: Array<Record<string, unknown>>
): string {
  const headers = [
    'Receipt Number',
    'Payment Date',
    'Customer Code',
    'Customer Name',
    'Payment Method',
    'Reference Number',
    'Status',
    'Amount (INR)',
    'Allocated (INR)',
    'Unapplied Advance (INR)',
    'Amount (Paise)',
  ];
  const rows = items.map((p) => {
    const cust = (p.customer as Record<string, unknown>) ?? {};
    return [
      p.paymentNumber ?? '',
      p.paymentDate ?? '',
      cust.customerCode ?? '',
      cust.fullName ?? '',
      p.paymentMethod ?? '',
      p.referenceNumber ?? '',
      p.paymentStatus ?? '',
      paiseToInr(Number(p.amountPaise ?? 0)),
      paiseToInr(Number(p.allocatedAmountPaise ?? 0)),
      paiseToInr(Number(p.unappliedAmountPaise ?? 0)),
      Number(p.amountPaise ?? 0),
    ];
  });
  return buildCsv(headers, rows);
}

export function buildOutstandingDuesCsv(
  items: Array<Record<string, unknown>>
): string {
  const headers = [
    'Customer Code',
    'Customer Name',
    'Mobile',
    'Status',
    'Total Net Due (INR)',
    'Opening Dues (INR)',
    'Not Yet Due (INR)',
    'Overdue (INR)',
    'Max Days Overdue',
    'Net Due (Paise)',
  ];
  const rows = items.map((r) => [
    r.customerCode ?? '',
    r.fullName ?? '',
    r.mobile ?? '',
    r.status ?? '',
    paiseToInr(Number(r.netBalancePaise ?? 0)),
    paiseToInr(Number(r.openingDuePaise ?? 0)),
    paiseToInr(Number(r.notYetDuePaise ?? 0)),
    paiseToInr(Number(r.overduePaise ?? 0)),
    Number(r.maxDaysOverdue ?? 0),
    Number(r.netBalancePaise ?? 0),
  ]);
  return buildCsv(headers, rows);
}

export function buildAdvancesCsv(items: Array<Record<string, unknown>>): string {
  const headers = [
    'Customer Code',
    'Customer Name',
    'Mobile',
    'Status',
    'Unapplied Advance Credit (INR)',
    'Unapplied Advance Credit (Paise)',
  ];
  const rows = items.map((r) => [
    r.customerCode ?? '',
    r.fullName ?? '',
    r.mobile ?? '',
    r.status ?? '',
    paiseToInr(Number(r.unappliedAdvancePaise ?? 0)),
    Number(r.unappliedAdvancePaise ?? 0),
  ]);
  return buildCsv(headers, rows);
}

export function buildExpensesCsv(items: Array<Record<string, unknown>>): string {
  const headers = [
    'Expense Number',
    'Expense Date',
    'Category',
    'Vendor Name',
    'Payment Method',
    'Reference Number',
    'Description',
    'Status',
    'Amount (INR)',
    'Amount (Paise)',
  ];
  const rows = items.map((e) => [
    e.expenseNumber ?? '',
    e.expenseDate ?? '',
    e.categoryNameSnapshot ?? '',
    e.vendorName ?? '',
    e.paymentMethod ?? '',
    e.referenceNumber ?? '',
    e.description ?? '',
    e.expenseStatus ?? '',
    paiseToInr(Number(e.amountPaise ?? 0)),
    Number(e.amountPaise ?? 0),
  ]);
  return buildCsv(headers, rows);
}

export function buildCashMovementCsv(
  byMethod: Array<Record<string, unknown>>,
  fromDate: string,
  toDate: string
): string {
  const headers = [
    'From Date',
    'To Date',
    'Payment Method',
    'Inflow / Collections (INR)',
    'Outflow / Expenses & Refunds (INR)',
    'Net Cash Movement (INR)',
  ];
  const rows = byMethod.map((m) => [
    fromDate,
    toDate,
    m.method ?? '',
    paiseToInr(Number(m.inflowPaise ?? 0)),
    paiseToInr(Number(m.outflowPaise ?? 0)),
    paiseToInr(Number(m.netPaise ?? 0)),
  ]);
  return buildCsv(headers, rows);
}

export function buildUnbilledDeliveriesCsv(
  items: Array<Record<string, unknown>>
): string {
  const headers = [
    'Delivery Date',
    'Shift',
    'Fulfilment Mode',
    'Pickup Status',
    'Customer Code',
    'Customer Name',
    'Product Name',
    'Delivered/Collected Qty (Base)',
    'Included Extra Qty (Base)',
    'Unit',
    'Amount (INR)',
    'Amount (Paise)',
    'Pre-Cutover Excluded',
  ];
  const rows = items.map((d) => {
    const cust = (d.customer as Record<string, unknown>) ?? {};
    return [
      d.deliveryDate ?? '',
      d.deliveryShift ?? '',
      d.fulfilmentMode ?? 'HOME_DELIVERY',
      d.pickupStatus ?? '',
      cust.customerCode ?? '',
      cust.fullName ?? '',
      d.productNameSnapshot ?? '',
      Number(d.deliveredQuantityBase ?? 0),
      Number(d.extraQuantityBase ?? 0),
      d.baseUnitSnapshot ?? '',
      paiseToInr(Number(d.actualAmountPaise ?? 0)),
      Number(d.actualAmountPaise ?? 0),
      d.isPreCutover ? 'YES' : 'NO',
    ];
  });
  return buildCsv(headers, rows);
}

export function buildFulfilmentOperationsCsv(report: {
  fromDate: string;
  toDate: string;
  fulfilmentMode: string;
  shift: string;
  dailySeries: Array<Record<string, unknown>>;
  productConsumption: Array<Record<string, unknown>>;
  employeeActivity: Array<Record<string, unknown>>;
  pendingAndUncollected: Array<Record<string, unknown>>;
}): string {
  const headers = [
    'Section',
    'Date / Scope',
    'Shift / Code',
    'Fulfilment Mode',
    'Name / Product',
    'Status / Responsibility',
    'Scheduled / Home Delivered Count',
    'Pickup Collected Count',
    'Partial / Pending Count',
    'Not Delivered / Not Collected Count',
    'Cancelled Count',
    'Scheduled Qty (Base)',
    'Actual Qty (Base)',
    'Included Extra Qty (Base)',
    'Unit',
    'Milk Supply Value (INR)',
  ];

  const rows: Array<Array<unknown>> = [];

  for (const day of report.dailySeries) {
    rows.push([
      'DAILY_QUANTITY',
      day.date ?? '',
      report.shift,
      report.fulfilmentMode,
      'Daily Total',
      'SUMMARY',
      day.homeDeliveryDeliveredCount ?? 0,
      day.pickupCollectedCount ?? 0,
      Number(day.pickupPartiallyCollectedCount ?? 0) +
        Number(day.pendingCount ?? 0),
      day.notCollectedOrDeliveredCount ?? 0,
      day.cancelledCount ?? 0,
      day.scheduledQuantityBase ?? 0,
      day.actualQuantityBase ?? 0,
      day.extraIncludedQuantityBase ?? 0,
      'BASE',
      paiseToInr(Number(day.supplyValuePaise ?? 0)),
    ]);
  }

  for (const prod of report.productConsumption) {
    rows.push([
      'PRODUCT_CONSUMPTION',
      `${report.fromDate}..${report.toDate}`,
      report.shift,
      report.fulfilmentMode,
      prod.productName ?? '',
      'PRODUCT',
      prod.homeDeliveryCount ?? 0,
      prod.pickupCount ?? 0,
      0,
      Number(prod.notDeliveredQuantityBase ?? 0) +
        Number(prod.notCollectedQuantityBase ?? 0),
      prod.cancelledQuantityBase ?? 0,
      prod.scheduledQuantityBase ?? 0,
      prod.combinedActualQuantityBase ?? 0,
      prod.extraIncludedQuantityBase ?? 0,
      prod.baseUnit ?? '',
      paiseToInr(Number(prod.supplyValuePaise ?? 0)),
    ]);
  }

  for (const emp of report.employeeActivity) {
    rows.push([
      'EMPLOYEE_ACTIVITY',
      `${report.fromDate}..${report.toDate}`,
      emp.employeeCode ?? '',
      'EMPLOYEE',
      emp.fullName ?? '',
      emp.operationalResponsibility ?? '',
      emp.homeDeliveryCompletedCount ?? 0,
      emp.pickupCollectedCount ?? 0,
      emp.pickupPartiallyCollectedCount ?? 0,
      Number(emp.homeDeliveryNotDeliveredCount ?? 0) +
        Number(emp.pickupNotCollectedCount ?? 0),
      0,
      0,
      Number(emp.homeDeliveryQuantityBase ?? 0) +
        Number(emp.pickupQuantityBase ?? 0),
      0,
      'BASE',
      '0.00',
    ]);
  }

  for (const item of report.pendingAndUncollected) {
    rows.push([
      'PENDING_OR_UNCOLLECTED',
      item.deliveryDate ?? '',
      `${item.deliveryShift ?? ''} (${item.customerCode ?? ''})`,
      item.fulfilmentMode ?? '',
      `${item.customerName ?? ''} - ${item.productName ?? ''}`,
      item.pickupStatus ?? item.status ?? '',
      0,
      0,
      item.uncollectedOrPendingQuantityBase ?? 0,
      0,
      0,
      item.scheduledQuantityBase ?? 0,
      item.deliveredQuantityBase ?? 0,
      0,
      item.baseUnit ?? '',
      '0.00',
    ]);
  }

  return buildCsv(headers, rows);
}

