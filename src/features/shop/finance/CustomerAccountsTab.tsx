import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Banknote,
  Download,
  Eye,
  FileText,
  MessageCircle,
  Printer,
  RotateCcw,
  SlidersHorizontal,
  Undo2,
  X,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { LoadingState } from '../../../components/LoadingState';
import { ApiClientError } from '../../../services/apiClient';
import { financeApi } from '../../../services/financeApi';
import type {
  CustomerRecord,
  FinancialAdjustmentRecord,
  InvoiceRecord,
} from '../../../types/api';
import {
  formatPaiseToInr,
  formatPaymentMethodLabel,
  formatSignedPaiseAccountLabel,
  getPreviousIstMonth,
} from '../../../utils/formatters';
import { AccountStatementModal } from './AccountStatementModal';
import { CustomerRefundModal } from './CustomerRefundModal';
import { FinancialAdjustmentModal } from './FinancialAdjustmentModal';
import { InvoicePreviewModal } from './InvoicePreviewModal';
import { PaymentFormModal } from './PaymentFormModal';
import { ReceiptPdfPreviewModal } from './ReceiptPdfPreviewModal';
import {
  WhatsAppShareModal,
  type WhatsAppShareTarget,
} from './WhatsAppShareModal';

type SubView = 'ledger' | 'invoices' | 'payments' | 'adjustments';

export function CustomerAccountsTab({
  customer,
  isReadOnly,
}: {
  customer: CustomerRecord;
  isReadOnly: boolean;
}) {
  const queryClient = useQueryClient();
  const [subView, setSubView] = useState<SubView>('ledger');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [ledgerPage, setLedgerPage] = useState(1);

  const [billModalOpen, setBillModalOpen] = useState(false);
  const [statementModalOpen, setStatementModalOpen] = useState(false);
  const [billMonth, setBillMonth] = useState(getPreviousIstMonth());
  const [payModal, setPayModal] = useState<{
    amountPaise?: number;
    targetInvoiceId?: string;
  } | null>(null);
  const [adjModalOpen, setAdjModalOpen] = useState(false);
  const [refundModalOpen, setRefundModalOpen] = useState(false);
  const [reverseAdjTarget, setReverseAdjTarget] =
    useState<FinancialAdjustmentRecord | null>(null);
  const [reverseAdjReason, setReverseAdjReason] = useState('');
  const [reverseAdjConfirm, setReverseAdjConfirm] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [downloadingPdfId, setDownloadingPdfId] = useState<string | null>(null);
  const [receiptPreview, setReceiptPreview] = useState<{
    kind: 'payment' | 'refund';
    recordId: string;
    receiptNumber?: string | null;
    dateLabel?: string | null;
    autoPrint: boolean;
  } | null>(null);
  const [whatsappTarget, setWhatsappTarget] =
    useState<WhatsAppShareTarget | null>(null);

  const handleDownloadReceiptPdf = async (
    kind: 'payment' | 'refund',
    recordId: string
  ) => {
    if (downloadingPdfId) return;
    setDownloadingPdfId(recordId);
    setFeedbackError(null);
    try {
      if (kind === 'refund') {
        await financeApi.downloadRefundReceiptPdf(recordId);
      } else {
        await financeApi.downloadPaymentReceiptPdf(recordId);
      }
    } catch (err) {
      setFeedbackError(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to download receipt PDF.'
      );
    } finally {
      setDownloadingPdfId(null);
    }
  };

  const accountQuery = useQuery({
    queryKey: ['customer-account', customer._id],
    queryFn: () => financeApi.getCustomerAccount(customer._id),
  });

  const ledgerQuery = useQuery({
    queryKey: ['customer-ledger', customer._id, fromDate, toDate, ledgerPage],
    queryFn: () =>
      financeApi.getCustomerLedger(customer._id, {
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
        page: ledgerPage,
        limit: 50,
      }),
    enabled: subView === 'ledger',
  });

  const invoicesQuery = useQuery({
    queryKey: ['shop-invoices', 'customer', customer._id],
    queryFn: () =>
      financeApi.listInvoices({ customerId: customer._id, limit: 100 }),
    enabled: subView === 'invoices',
  });

  const paymentsQuery = useQuery({
    queryKey: ['shop-payments', 'customer', customer._id],
    queryFn: () =>
      financeApi.listPayments({ customerId: customer._id, limit: 100 }),
    enabled: subView === 'payments',
  });

  const adjustmentsQuery = useQuery({
    queryKey: ['financial-adjustments', customer._id],
    queryFn: () =>
      financeApi.listFinancialAdjustments({ customerId: customer._id }),
    enabled: subView === 'adjustments',
  });

  const refundsQuery = useQuery({
    queryKey: ['customer-refunds', customer._id],
    queryFn: () => financeApi.listCustomerRefunds(customer._id),
    enabled: subView === 'adjustments',
  });

  const reverseAdjMutation = useMutation({
    mutationFn: (adj: FinancialAdjustmentRecord) =>
      financeApi.reverseFinancialAdjustment(adj._id, {
        expectedVersion: adj.version,
        reason: reverseAdjReason.trim(),
        confirm: true,
      }),
    onSuccess: async () => {
      setReverseAdjTarget(null);
      setReverseAdjReason('');
      setReverseAdjConfirm(false);
      setFeedbackError(null);
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['financial-adjustments', customer._id],
        }),
        queryClient.invalidateQueries({
          queryKey: ['customer-account', customer._id],
        }),
        queryClient.invalidateQueries({
          queryKey: ['customer-ledger', customer._id],
        }),
        queryClient.invalidateQueries({ queryKey: ['shop-invoices'] }),
        queryClient.invalidateQueries({ queryKey: ['invoices'] }),
        queryClient.invalidateQueries({ queryKey: ['finance-reconciliation'] }),
        queryClient.invalidateQueries({ queryKey: ['finance-dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-dashboard'] }),
      ]);
    },
    onError: (err) => {
      setFeedbackError(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to reverse financial adjustment.'
      );
      setReverseAdjTarget(null);
    },
  });

  const overview = accountQuery.data;
  const account = overview?.account;
  const netLabel = account
    ? formatSignedPaiseAccountLabel(account.netBalancePaise)
    : null;

  return (
    <div className="space-y-5">
      {accountQuery.isLoading && <LoadingState label="Loading customer account" />}

      {accountQuery.isError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-800">
          {accountQuery.error instanceof Error
            ? accountQuery.error.message
            : 'Unable to load customer account summary.'}
        </div>
      )}

      {overview && account && netLabel && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
          {!customer.openingBalanceConsumed &&
            customer.openingBalanceType !== 'NONE' &&
            customer.openingBalancePaise > 0 && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>
                    Opening balance ({formatPaiseToInr(customer.openingBalancePaise)}{' '}
                    {customer.openingBalanceType}) has not yet been imported into the financial ledger.
                  </span>
                </div>
                <Link
                  to="/shop/reports?tab=opening-balances"
                  className="font-semibold text-amber-950 underline"
                >
                  Review &amp; Import
                </Link>
              </div>
            )}

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl bg-slate-50 p-3.5">
              <p className="text-[11px] font-medium text-slate-500">
                Net Account Balance
              </p>
              <p
                className={`mt-1 font-mono text-lg font-bold tabular-nums ${
                  netLabel.tone === 'due'
                    ? 'text-red-700'
                    : netLabel.tone === 'advance'
                    ? 'text-emerald-700'
                    : 'text-slate-900'
                }`}
              >
                {netLabel.text}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3.5">
              <p className="text-[11px] font-medium text-slate-500">
                Open Unpaid Dues
              </p>
              <p className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                {formatPaiseToInr(account.outstandingObligationsPaise)}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                {account.obligations.length} open item(s)
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3.5">
              <p className="text-[11px] font-medium text-slate-500">
                Unapplied Advance
              </p>
              <p className="mt-1 font-mono text-lg font-bold text-emerald-700 tabular-nums">
                {formatPaiseToInr(account.unappliedAdvancePaise)}
              </p>
              {(account.nonRefundableCreditPaise ?? 0) > 0 && (
                <p className="mt-0.5 text-[11px] text-amber-800 tabular-nums">
                  {formatPaiseToInr(account.refundableAdvancePaise ?? 0)} refundable ·{' '}
                  {formatPaiseToInr(account.nonRefundableCreditPaise ?? 0)} promo/non-refundable
                </p>
              )}
            </div>
            <div className="rounded-xl bg-slate-50 p-3.5">
              <p className="text-[11px] font-medium text-slate-500">
                Current Month Unbilled
              </p>
              <p className="mt-1 font-mono text-lg font-bold text-teal-700 tabular-nums">
                {formatPaiseToInr(overview.currentMonthUnbilledDeliveredPaise)}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                {overview.currentMonthUnbilledDeliveredCount} delivered items
              </p>
            </div>
          </div>

          {!isReadOnly && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <div className="inline-flex items-center gap-1.5">
                <input
                  type="month"
                  value={billMonth}
                  onChange={(e) => {
                    if (e.target.value) setBillMonth(e.target.value);
                  }}
                  aria-label="Billing month"
                  className="min-h-[38px] rounded-xl border border-slate-300 px-2.5 font-mono text-xs bg-white"
                />
                <button
                  type="button"
                  onClick={() => setBillModalOpen(true)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                >
                  <FileText className="h-3.5 w-3.5 text-teal-700" />
                  <span>Preview / Bill Month</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setPayModal({})}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap cursor-pointer"
              >
                <Banknote className="h-3.5 w-3.5" />
                <span>Record Payment</span>
              </button>

              <button
                type="button"
                onClick={() => setAdjModalOpen(true)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Add Adjustment</span>
              </button>

              {(account.refundableAdvancePaise ?? account.unappliedAdvancePaise) > 0 && (
                <button
                  type="button"
                  onClick={() => setRefundModalOpen(true)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 whitespace-nowrap cursor-pointer"
                >
                  <Undo2 className="h-3.5 w-3.5" />
                  <span>Issue Refund</span>
                </button>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => setStatementModalOpen(true)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
            >
              <FileText className="h-3.5 w-3.5 text-teal-700" />
              <span>Account Statement</span>
            </button>

            {account.netBalancePaise > 0 && (
              <button
                type="button"
                onClick={() =>
                  setWhatsappTarget({
                    type: 'OUTSTANDING_REMINDER',
                    customerId: customer._id,
                    titleHint: `Payment Reminder · ${customer.fullName}`,
                  })
                }
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap cursor-pointer"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>Send Payment Reminder (WhatsApp)</span>
              </button>
            )}

            {account.netBalancePaise < 0 && account.unappliedAdvancePaise > 0 && (
              <button
                type="button"
                onClick={() =>
                  setWhatsappTarget({
                    type: 'ADVANCE_BALANCE',
                    customerId: customer._id,
                    titleHint: `Advance Update · ${customer.fullName}`,
                  })
                }
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap cursor-pointer"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>Share Advance Balance (WhatsApp)</span>
              </button>
            )}
          </div>
        </section>
      )}

      {feedbackError && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
          {feedbackError}
        </div>
      )}

      {/* Sub-view switcher */}
      <div className="flex flex-wrap items-center gap-1.5">
        {(
          [
            ['ledger', 'Account Ledger'],
            ['invoices', 'Invoices'],
            ['payments', 'Payments'],
            ['adjustments', 'Adjustments & Refunds'],
          ] as Array<[SubView, string]>
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setSubView(key)}
            className={`min-h-[36px] rounded-xl px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer ${
              subView === key
                ? 'bg-slate-900 text-white'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Ledger View */}
      {subView === 'ledger' && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-slate-900">
              Chronological Customer Ledger
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="date"
                value={fromDate}
                onChange={(e) => {
                  setFromDate(e.target.value);
                  setLedgerPage(1);
                }}
                aria-label="Ledger from date"
                className="min-h-[36px] rounded-xl border border-slate-300 px-2.5 font-mono text-xs bg-white"
              />
              <input
                type="date"
                value={toDate}
                onChange={(e) => {
                  setToDate(e.target.value);
                  setLedgerPage(1);
                }}
                aria-label="Ledger to date"
                className="min-h-[36px] rounded-xl border border-slate-300 px-2.5 font-mono text-xs bg-white"
              />
              <button
                type="button"
                onClick={() => setStatementModalOpen(true)}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-teal-300 bg-teal-50 px-3 text-xs font-semibold text-teal-800 hover:bg-teal-100 cursor-pointer"
              >
                <FileText className="h-3.5 w-3.5" />
                <span>Statement PDF / Share</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  void financeApi.exportCustomerLedgerCsv(
                    customer._id,
                    customer.customerCode,
                    {
                      fromDate: fromDate || undefined,
                      toDate: toDate || undefined,
                    }
                  )
                }
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export CSV</span>
              </button>
            </div>
          </div>

          {ledgerQuery.isLoading && <LoadingState label="Loading ledger entries" />}

          {ledgerQuery.data && (
            <>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-3 py-2 font-semibold">Date</th>
                      <th className="px-3 py-2 font-semibold">Entry #</th>
                      <th className="px-3 py-2 font-semibold">Description</th>
                      <th className="px-3 py-2 font-semibold text-right">
                        Debit (Charge)
                      </th>
                      <th className="px-3 py-2 font-semibold text-right">
                        Credit (Paid)
                      </th>
                      <th className="px-3 py-2 font-semibold text-right">
                        Running Balance
                      </th>
                      <th className="px-3 py-2 font-semibold text-right">
                        Receipt
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {fromDate && (
                      <tr className="bg-slate-50/80 font-semibold">
                        <td className="px-3 py-2 font-mono">{fromDate}</td>
                        <td className="px-3 py-2 font-mono text-slate-500">
                          CARRY-FWD
                        </td>
                        <td className="px-3 py-2 text-slate-800">
                          Opening Balance Before Range
                        </td>
                        <td className="px-3 py-2 text-right font-mono">—</td>
                        <td className="px-3 py-2 text-right font-mono">—</td>
                        <td className="px-3 py-2 text-right font-mono tabular-nums">
                          {
                            formatSignedPaiseAccountLabel(
                              ledgerQuery.data.openingBalanceBeforeRangePaise
                            ).text
                          }
                        </td>
                        <td className="px-3 py-2 text-right font-mono">—</td>
                      </tr>
                    )}

                    {ledgerQuery.data.items.length === 0 ? (
                      <tr>
                        <td
                          colSpan={7}
                          className="px-3 py-6 text-center text-slate-500"
                        >
                          No ledger entries in this date range.
                        </td>
                      </tr>
                    ) : (
                      ledgerQuery.data.items.map((row) => {
                        const bal = formatSignedPaiseAccountLabel(
                          row.runningBalancePaise
                        );
                        const canViewReceipt =
                          (row.sourceType === 'PAYMENT' ||
                            row.sourceType === 'REFUND') &&
                          Boolean(row.sourceId);
                        const receiptKind =
                          row.sourceType === 'REFUND' ? 'refund' : 'payment';
                        return (
                          <tr key={row._id} className="hover:bg-slate-50/70">
                            <td className="px-3 py-2 font-mono tabular-nums text-slate-700">
                              {row.businessDate}
                            </td>
                            <td className="px-3 py-2 font-mono text-slate-700">
                              {row.entryNumber}
                            </td>
                            <td className="px-3 py-2 text-slate-900">
                              {row.description}
                            </td>
                            <td className="px-3 py-2 text-right font-mono tabular-nums text-red-700">
                              {row.debitPaise > 0
                                ? formatPaiseToInr(row.debitPaise)
                                : '—'}
                            </td>
                            <td className="px-3 py-2 text-right font-mono tabular-nums text-emerald-700">
                              {row.creditPaise > 0
                                ? formatPaiseToInr(row.creditPaise)
                                : '—'}
                            </td>
                            <td className="px-3 py-2 text-right font-mono font-semibold tabular-nums">
                              {bal.text}
                            </td>
                            <td className="px-3 py-2 text-right">
                              {canViewReceipt ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setReceiptPreview({
                                      kind: receiptKind,
                                      recordId: row.sourceId,
                                      receiptNumber: row.entryNumber,
                                      dateLabel: row.businessDate,
                                      autoPrint: false,
                                    })
                                  }
                                  className="inline-flex min-h-[28px] items-center gap-1 rounded-lg border border-teal-200 bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-800 hover:bg-teal-100 whitespace-nowrap cursor-pointer"
                                >
                                  <Eye className="h-3 w-3" aria-hidden="true" />
                                  <span>PDF</span>
                                </button>
                              ) : (
                                <span className="text-slate-400">—</span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}

                    <tr className="bg-slate-50 font-bold border-t border-slate-200">
                      <td colSpan={3} className="px-3 py-2.5 text-slate-800">
                        Period Totals &amp; Closing Balance
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums text-red-700">
                        {formatPaiseToInr(ledgerQuery.data.periodDebitsPaise)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums text-emerald-700">
                        {formatPaiseToInr(ledgerQuery.data.periodCreditsPaise)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-900">
                        {
                          formatSignedPaiseAccountLabel(
                            ledgerQuery.data.closingBalancePaise
                          ).text
                        }
                      </td>
                      <td className="px-3 py-2.5" />
                    </tr>
                  </tbody>
                </table>
              </div>

              {ledgerQuery.data.pagination.totalPages > 1 && (
                <div className="flex items-center justify-between text-xs text-slate-600">
                  <span className="tabular-nums">
                    Page {ledgerQuery.data.pagination.page} of{' '}
                    {ledgerQuery.data.pagination.totalPages}
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={ledgerPage <= 1}
                      onClick={() => setLedgerPage((p) => Math.max(1, p - 1))}
                      className="min-h-[34px] rounded-lg border border-slate-300 px-3 font-semibold disabled:opacity-40 cursor-pointer"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={
                        ledgerPage >= ledgerQuery.data.pagination.totalPages
                      }
                      onClick={() => setLedgerPage((p) => p + 1)}
                      className="min-h-[34px] rounded-lg border border-slate-300 px-3 font-semibold disabled:opacity-40 cursor-pointer"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      )}

      {/* Customer Invoices View */}
      {subView === 'invoices' && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">
            Customer Invoices
          </h3>
          {invoicesQuery.isLoading ? (
            <LoadingState label="Loading customer bills" />
          ) : (invoicesQuery.data?.items.length ?? 0) === 0 ? (
            <p className="text-xs text-slate-500">
              No monthly bills generated for this customer yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Bill #</th>
                    <th className="px-3 py-2 font-semibold">Month</th>
                    <th className="px-3 py-2 font-semibold">Due Date</th>
                    <th className="px-3 py-2 font-semibold text-right">Total</th>
                    <th className="px-3 py-2 font-semibold text-right">
                      Remaining
                    </th>
                    <th className="px-3 py-2 font-semibold">Status</th>
                    <th className="px-3 py-2 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {invoicesQuery.data!.items.map((inv: InvoiceRecord) => (
                    <tr key={inv._id}>
                      <td className="px-3 py-2 font-mono">
                        <Link
                          to={`/shop/invoices/${inv._id}`}
                          className="font-semibold text-teal-700 hover:underline"
                        >
                          {inv.invoiceNumber ?? inv._id.slice(-6)}
                        </Link>
                      </td>
                      <td className="px-3 py-2 font-mono">{inv.billingMonth}</td>
                      <td className="px-3 py-2 font-mono">{inv.dueDate}</td>
                      <td className="px-3 py-2 text-right font-mono font-semibold tabular-nums">
                        {formatPaiseToInr(inv.invoiceTotalPaise)}
                      </td>
                      <td className="px-3 py-2 text-right font-mono font-semibold tabular-nums">
                        {inv.invoiceStatus === 'VOIDED'
                          ? '—'
                          : formatPaiseToInr(inv.remainingAmountPaise)}
                      </td>
                      <td className="px-3 py-2">
                        {inv.invoiceStatus === 'VOIDED'
                          ? 'Voided'
                          : (inv.paymentStatus ?? 'UNPAID').replace(/_/g, ' ')}
                      </td>
                      <td className="px-3 py-2 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          {inv.invoiceStatus === 'POSTED' && (
                            <button
                              type="button"
                              onClick={() =>
                                setWhatsappTarget({
                                  type: 'MONTHLY_INVOICE',
                                  invoiceId: inv._id,
                                  titleHint: `Share ${inv.invoiceNumber ?? 'Monthly Bill'}`,
                                })
                              }
                              className="inline-flex min-h-[28px] items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap cursor-pointer"
                            >
                              <MessageCircle className="h-3 w-3" aria-hidden="true" />
                              <span>WhatsApp</span>
                            </button>
                          )}
                          {!isReadOnly &&
                            inv.invoiceStatus === 'POSTED' &&
                            inv.remainingAmountPaise > 0 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setPayModal({
                                    amountPaise: inv.remainingAmountPaise,
                                    targetInvoiceId: inv._id,
                                  })
                                }
                                className="text-teal-700 font-semibold hover:underline cursor-pointer"
                              >
                                Pay Bill
                              </button>
                            )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Customer Payments View */}
      {subView === 'payments' && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">
            Customer Payments
          </h3>
          {paymentsQuery.isLoading ? (
            <LoadingState label="Loading customer payments" />
          ) : (paymentsQuery.data?.items.length ?? 0) === 0 ? (
            <p className="text-xs text-slate-500">
              No payments recorded for this customer yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Receipt #</th>
                    <th className="px-3 py-2 font-semibold">Date</th>
                    <th className="px-3 py-2 font-semibold">Mode</th>
                    <th className="px-3 py-2 font-semibold text-right">Amount</th>
                    <th className="px-3 py-2 font-semibold text-right">
                      Unapplied
                    </th>
                    <th className="px-3 py-2 font-semibold">Status</th>
                    <th className="px-3 py-2 font-semibold text-right">
                      Receipt PDF
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paymentsQuery.data!.items.map((p) => (
                    <tr key={p._id}>
                      <td className="px-3 py-2 font-mono">
                        <Link
                          to={`/shop/payments/${p._id}`}
                          className="font-semibold text-teal-700 hover:underline"
                        >
                          {p.paymentNumber}
                        </Link>
                      </td>
                      <td className="px-3 py-2 font-mono">{p.paymentDate}</td>
                      <td className="px-3 py-2">
                        {formatPaymentMethodLabel(p.paymentMethod)}
                      </td>
                      <td className="px-3 py-2 text-right font-mono font-semibold tabular-nums">
                        {formatPaiseToInr(p.amountPaise)}
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">
                        {formatPaiseToInr(p.unappliedAmountPaise)}
                      </td>
                      <td className="px-3 py-2">{p.paymentStatus}</td>
                      <td className="px-3 py-2 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setReceiptPreview({
                                kind: 'payment',
                                recordId: p._id,
                                receiptNumber: p.paymentNumber,
                                dateLabel: p.paymentDate,
                                autoPrint: false,
                              })
                            }
                            className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-800 hover:bg-teal-100 whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Preview</span>
                          </button>
                          <button
                            type="button"
                            disabled={downloadingPdfId === p._id}
                            onClick={() =>
                              void handleDownloadReceiptPdf('payment', p._id)
                            }
                            className="inline-flex min-h-[30px] items-center gap-1 rounded-lg bg-teal-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-teal-800 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Download className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>
                              {downloadingPdfId === p._id ? 'Saving...' : 'PDF'}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setReceiptPreview({
                                kind: 'payment',
                                recordId: p._id,
                                receiptNumber: p.paymentNumber,
                                dateLabel: p.paymentDate,
                                autoPrint: true,
                              })
                            }
                            className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Print</span>
                          </button>
                          {p.paymentStatus === 'POSTED' && (
                            <button
                              type="button"
                              onClick={() =>
                                setWhatsappTarget({
                                  type: 'PAYMENT_RECEIPT',
                                  paymentId: p._id,
                                  titleHint: `Share ${p.paymentNumber}`,
                                })
                              }
                              className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>WhatsApp</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Adjustments & Refunds View */}
      {subView === 'adjustments' && (
        <div className="space-y-4">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">
              Financial Adjustments
            </h3>
            {adjustmentsQuery.isLoading ? (
              <LoadingState label="Loading adjustments" />
            ) : (adjustmentsQuery.data?.length ?? 0) === 0 ? (
              <p className="text-xs text-slate-500">
                No manual credits or debit charges recorded.
              </p>
            ) : (
              <div className="space-y-2 text-xs">
                {adjustmentsQuery.data!.map((adj) => (
                  <div
                    key={adj._id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">
                        <span className="font-mono mr-1.5">
                          {adj.adjustmentNumber}
                        </span>
                        {adj.direction} ({adj.adjustmentKind.replace(/_/g, ' ')})
                        {' — '}
                        <span className="font-mono">
                          {formatPaiseToInr(adj.amountPaise)}
                        </span>
                      </p>
                      <p className="text-slate-600 mt-0.5">
                        {adj.effectiveDate} · {adj.reason}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={
                          adj.status === 'POSTED'
                            ? 'font-semibold text-emerald-700'
                            : 'font-semibold text-slate-500'
                        }
                      >
                        {adj.status}
                      </span>
                      {!isReadOnly && adj.status === 'POSTED' && (
                        <button
                          type="button"
                          onClick={() => {
                            setReverseAdjTarget(adj);
                            setReverseAdjReason('');
                            setReverseAdjConfirm(false);
                          }}
                          className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-red-200 px-2.5 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>Reverse</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">
              Customer Refunds
            </h3>
            {refundsQuery.isLoading ? (
              <LoadingState label="Loading refunds" />
            ) : (refundsQuery.data?.length ?? 0) === 0 ? (
              <p className="text-xs text-slate-500">
                No advance refunds issued to this customer.
              </p>
            ) : (
              <div className="space-y-2 text-xs">
                {refundsQuery.data!.map((rf) => (
                  <div
                    key={rf._id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">
                        <span className="font-mono mr-1.5">
                          {rf.refundNumber}
                        </span>
                        {formatPaiseToInr(rf.amountPaise)} (
                        {formatPaymentMethodLabel(rf.refundMethod)})
                      </p>
                      <p className="text-slate-600 mt-0.5">
                        {rf.refundDate} · {rf.reason}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-slate-700 mr-1">
                        {rf.refundStatus}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setReceiptPreview({
                            kind: 'refund',
                            recordId: rf._id,
                            receiptNumber: rf.refundNumber,
                            dateLabel: rf.refundDate,
                            autoPrint: false,
                          })
                        }
                        className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-800 hover:bg-teal-100 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>View Refund Receipt</span>
                      </button>
                      <button
                        type="button"
                        disabled={downloadingPdfId === rf._id}
                        onClick={() =>
                          void handleDownloadReceiptPdf('refund', rf._id)
                        }
                        className="inline-flex min-h-[32px] items-center gap-1 rounded-lg bg-teal-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-teal-800 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {downloadingPdfId === rf._id ? 'Saving...' : 'Download PDF'}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setReceiptPreview({
                            kind: 'refund',
                            recordId: rf._id,
                            receiptNumber: rf.refundNumber,
                            dateLabel: rf.refundDate,
                            autoPrint: true,
                          })
                        }
                        className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Print A4</span>
                      </button>
                      {rf.refundStatus === 'POSTED' && (
                        <button
                          type="button"
                          onClick={() =>
                            setWhatsappTarget({
                              type: 'REFUND_RECEIPT',
                              refundId: rf._id,
                              titleHint: `Share ${rf.refundNumber}`,
                            })
                          }
                          className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>WhatsApp</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {billModalOpen && (
        <InvoicePreviewModal
          customerId={customer._id}
          customerName={customer.fullName}
          billingMonth={billMonth}
          onClose={() => setBillModalOpen(false)}
        />
      )}

      {payModal && (
        <PaymentFormModal
          initialCustomerId={customer._id}
          initialCustomerName={customer.fullName}
          initialAmountPaise={payModal.amountPaise}
          initialTargetInvoiceId={payModal.targetInvoiceId}
          onClose={() => setPayModal(null)}
        />
      )}

      {adjModalOpen && (
        <FinancialAdjustmentModal
          customerId={customer._id}
          customerName={customer.fullName}
          onClose={() => setAdjModalOpen(false)}
        />
      )}

      {refundModalOpen && account && (
        <CustomerRefundModal
          customerId={customer._id}
          customerName={customer.fullName}
          unappliedAdvancePaise={account.unappliedAdvancePaise}
          refundableAdvancePaise={account.refundableAdvancePaise}
          creditSources={account.creditSources}
          onClose={() => setRefundModalOpen(false)}
        />
      )}

      {reverseAdjTarget && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              if (!reverseAdjConfirm) return;
              reverseAdjMutation.mutate(reverseAdjTarget);
            }}
            className="w-full max-w-md rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200 p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">
                Reverse Adjustment ({reverseAdjTarget.adjustmentNumber})
              </h3>
              <button
                type="button"
                onClick={() => setReverseAdjTarget(null)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Reversal Reason *
              </label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={300}
                value={reverseAdjReason}
                onChange={(e) => setReverseAdjReason(e.target.value)}
                placeholder="e.g., Entered under wrong customer"
                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
            <label className="flex items-start gap-2 text-xs text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={reverseAdjConfirm}
                onChange={(e) => setReverseAdjConfirm(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-red-700"
              />
              <span>I confirm reversing this adjustment.</span>
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReverseAdjTarget(null)}
                className="min-h-[40px] rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={
                  !reverseAdjConfirm ||
                  reverseAdjReason.trim().length < 3 ||
                  reverseAdjMutation.isPending
                }
                className="min-h-[40px] rounded-xl bg-red-700 px-4 text-xs font-semibold text-white hover:bg-red-800 disabled:opacity-50 cursor-pointer"
              >
                {reverseAdjMutation.isPending
                  ? 'Reversing...'
                  : 'Confirm Reversal'}
              </button>
            </div>
          </form>
        </div>
      )}
      {receiptPreview && (
        <ReceiptPdfPreviewModal
          kind={receiptPreview.kind}
          recordId={receiptPreview.recordId}
          receiptNumber={receiptPreview.receiptNumber}
          customerName={customer.fullName}
          dateLabel={receiptPreview.dateLabel}
          autoPrint={receiptPreview.autoPrint}
          onClose={() => setReceiptPreview(null)}
        />
      )}
      {whatsappTarget && (
        <WhatsAppShareModal
          target={whatsappTarget}
          onClose={() => setWhatsappTarget(null)}
        />
      )}
      {statementModalOpen && (
        <AccountStatementModal
          customer={customer}
          initialFromDate={fromDate || undefined}
          initialToDate={toDate || undefined}
          onClose={() => setStatementModalOpen(false)}
        />
      )}
    </div>
  );
}
