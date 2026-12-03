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
    'Customer Code',
    'Customer Name',
    'Customer Mobile',
    'Issue Date',
    'Due Date',
    'Delivered Days',
    'Delivered Visits',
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
    return [
      inv.invoiceNumber ?? '',
      inv.billingMonth ?? '',
      inv.invoiceType ?? '',
      inv.invoiceStatus ?? '',
      inv.paymentStatus ?? '',
      cust.customerCode ?? '',
      cust.fullName ?? '',
      cust.mobile ?? '',
      inv.issueDate ?? '',
      inv.dueDate ?? '',
      inv.deliveredCalendarDaysCount ?? 0,
      inv.deliveredVisitsCount ?? 0,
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
    'Customer Code',
    'Customer Name',
    'Product Name',
    'Delivered Qty (Base)',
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
      cust.customerCode ?? '',
      cust.fullName ?? '',
      d.productNameSnapshot ?? '',
      Number(d.deliveredQuantityBase ?? 0),
      d.baseUnitSnapshot ?? '',
      paiseToInr(Number(d.actualAmountPaise ?? 0)),
      Number(d.actualAmountPaise ?? 0),
      d.isPreCutover ? 'YES' : 'NO',
    ];
  });
  return buildCsv(headers, rows);
}
