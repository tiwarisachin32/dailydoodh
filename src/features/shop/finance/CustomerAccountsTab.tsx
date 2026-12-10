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
import { useTranslation } from 'react-i18next';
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
  const { t } = useTranslation(['finance', 'common']);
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
          : t('finance:accounts.tab.receiptPdfError')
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
          : t('finance:accounts.tab.reverseAdjustmentError')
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
      {accountQuery.isLoading && (
        <LoadingState label={t('finance:accounts.tab.loading')} />
      )}

      {accountQuery.isError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-800">
          {accountQuery.error instanceof Error
            ? accountQuery.error.message
            : t('finance:accounts.tab.loadError')}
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
                    {t('finance:accounts.tab.unmigratedWarning', {
                      amount: formatPaiseToInr(customer.openingBalancePaise),
                      type: customer.openingBalanceType,
                    })}
                  </span>
                </div>
                <Link
                  to="/shop/reports?tab=opening-balances"
                  className="font-semibold text-amber-950 underline"
                >
                  {t('finance:accounts.tab.reviewAndImport')}
                </Link>
              </div>
            )}

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl bg-slate-50 p-3.5">
              <p className="text-[11px] font-medium text-slate-500">
                {t('finance:accounts.tab.kpi.netBalance')}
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
                {t('finance:accounts.tab.kpi.openDues')}
              </p>
              <p className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                {formatPaiseToInr(account.outstandingObligationsPaise)}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                {t('finance:accounts.tab.kpi.openItemsCount', {
                  count: account.obligations.length,
                })}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3.5">
              <p className="text-[11px] font-medium text-slate-500">
                {t('finance:accounts.tab.kpi.unappliedAdvance')}
              </p>
              <p className="mt-1 font-mono text-lg font-bold text-emerald-700 tabular-nums">
                {formatPaiseToInr(account.unappliedAdvancePaise)}
              </p>
              {(account.nonRefundableCreditPaise ?? 0) > 0 && (
                <p className="mt-0.5 text-[11px] text-amber-800 tabular-nums">
                  {t('finance:accounts.tab.kpi.advanceBreakdown', {
                    refundable: formatPaiseToInr(account.refundableAdvancePaise ?? 0),
                    nonRefundable: formatPaiseToInr(
                      account.nonRefundableCreditPaise ?? 0
                    ),
                  })}
                </p>
              )}
            </div>
            <div className="rounded-xl bg-slate-50 p-3.5">
              <p className="text-[11px] font-medium text-slate-500">
                {t('finance:accounts.tab.kpi.currentMonthUnbilled')}
              </p>
              <p className="mt-1 font-mono text-lg font-bold text-teal-700 tabular-nums">
                {formatPaiseToInr(overview.currentMonthUnbilledDeliveredPaise)}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                {t('finance:accounts.tab.kpi.deliveredItemsCount', {
                  count: overview.currentMonthUnbilledDeliveredCount,
                })}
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
                  aria-label={t('finance:accounts.tab.actions.billingMonthAria')}
                  className="min-h-[38px] rounded-xl border border-slate-300 px-2.5 font-mono text-xs bg-white"
                />
                <button
                  type="button"
                  onClick={() => setBillModalOpen(true)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                >
                  <FileText className="h-3.5 w-3.5 text-teal-700" />
                  <span>{t('finance:accounts.tab.actions.previewBillMonth')}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setPayModal({})}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap cursor-pointer"
              >
                <Banknote className="h-3.5 w-3.5" />
                <span>{t('finance:accounts.tab.actions.recordPayment')}</span>
              </button>

              <button
                type="button"
                onClick={() => setAdjModalOpen(true)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>{t('finance:accounts.tab.actions.addAdjustment')}</span>
              </button>

              {(account.refundableAdvancePaise ?? account.unappliedAdvancePaise) > 0 && (
                <button
                  type="button"
                  onClick={() => setRefundModalOpen(true)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 whitespace-nowrap cursor-pointer"
                >
                  <Undo2 className="h-3.5 w-3.5" />
                  <span>{t('finance:accounts.tab.actions.issueRefund')}</span>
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
              <span>{t('finance:accounts.tab.actions.accountStatement')}</span>
            </button>

            {account.netBalancePaise > 0 && (
              <button
                type="button"
                onClick={() =>
                  setWhatsappTarget({
                    type: 'OUTSTANDING_REMINDER',
                    customerId: customer._id,
                    titleHint: t('finance:accounts.tab.actions.reminderHint', {
                      name: customer.fullName,
                    }),
                  })
                }
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap cursor-pointer"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>
                  {t('finance:accounts.tab.actions.sendReminderWhatsapp')}
                </span>
              </button>
            )}

            {account.netBalancePaise < 0 && account.unappliedAdvancePaise > 0 && (
              <button
                type="button"
                onClick={() =>
                  setWhatsappTarget({
                    type: 'ADVANCE_BALANCE',
                    customerId: customer._id,
                    titleHint: t('finance:accounts.tab.actions.advanceHint', {
                      name: customer.fullName,
                    }),
                  })
                }
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap cursor-pointer"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>
                  {t('finance:accounts.tab.actions.shareAdvanceWhatsapp')}
                </span>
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
        {(['ledger', 'invoices', 'payments', 'adjustments'] as SubView[]).map(
          (key) => (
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
              {t(`finance:accounts.tab.subViews.${key}`)}
            </button>
          )
        )}
      </div>

      {/* Ledger View */}
      {subView === 'ledger' && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-slate-900">
              {t('finance:accounts.tab.ledger.heading')}
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="date"
                value={fromDate}
                onChange={(e) => {
                  setFromDate(e.target.value);
                  setLedgerPage(1);
                }}
                aria-label={t('finance:accounts.tab.ledger.fromDateAria')}
                className="min-h-[36px] rounded-xl border border-slate-300 px-2.5 font-mono text-xs bg-white"
              />
              <input
                type="date"
                value={toDate}
                onChange={(e) => {
                  setToDate(e.target.value);
                  setLedgerPage(1);
                }}
                aria-label={t('finance:accounts.tab.ledger.toDateAria')}
                className="min-h-[36px] rounded-xl border border-slate-300 px-2.5 font-mono text-xs bg-white"
              />
              <button
                type="button"
                onClick={() => setStatementModalOpen(true)}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-teal-300 bg-teal-50 px-3 text-xs font-semibold text-teal-800 hover:bg-teal-100 cursor-pointer"
              >
                <FileText className="h-3.5 w-3.5" />
                <span>{t('finance:accounts.tab.ledger.statementPdfShare')}</span>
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
                <span>{t('finance:accounts.tab.ledger.exportCsv')}</span>
              </button>
            </div>
          </div>

          {ledgerQuery.isLoading && (
            <LoadingState label={t('finance:accounts.tab.ledger.loading')} />
          )}

          {ledgerQuery.data && (
            <>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-3 py-2 font-semibold">
                        {t('finance:accounts.tab.ledger.columns.date')}
                      </th>
                      <th className="px-3 py-2 font-semibold">
                        {t('finance:accounts.tab.ledger.columns.entryNumber')}
                      </th>
                      <th className="px-3 py-2 font-semibold">
                        {t('finance:accounts.tab.ledger.columns.description')}
                      </th>
                      <th className="px-3 py-2 font-semibold text-right">
                        {t('finance:accounts.tab.ledger.columns.debit')}
                      </th>
                      <th className="px-3 py-2 font-semibold text-right">
                        {t('finance:accounts.tab.ledger.columns.credit')}
                      </th>
                      <th className="px-3 py-2 font-semibold text-right">
                        {t('finance:accounts.tab.ledger.columns.runningBalance')}
                      </th>
                      <th className="px-3 py-2 font-semibold text-right">
                        {t('finance:accounts.tab.ledger.columns.receipt')}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {fromDate && (
                      <tr className="bg-slate-50/80 font-semibold">
                        <td className="px-3 py-2 font-mono">{fromDate}</td>
                        <td className="px-3 py-2 font-mono text-slate-500">
                          {t('finance:accounts.tab.ledger.carryForwardTag')}
                        </td>
                        <td className="px-3 py-2 text-slate-800">
                          {t('finance:accounts.tab.ledger.openingBeforeRange')}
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
                          {t('finance:accounts.tab.ledger.empty')}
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
                                  <span>{t('finance:accounts.tab.ledger.pdfButton')}</span>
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
                        {t('finance:accounts.tab.ledger.periodTotals')}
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
                    {t('finance:accounts.tab.ledger.pagination', {
                      page: ledgerQuery.data.pagination.page,
                      totalPages: ledgerQuery.data.pagination.totalPages,
                    })}
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={ledgerPage <= 1}
                      onClick={() => setLedgerPage((p) => Math.max(1, p - 1))}
                      className="min-h-[34px] rounded-lg border border-slate-300 px-3 font-semibold disabled:opacity-40 cursor-pointer"
                    >
                      {t('finance:accounts.tab.ledger.previous')}
                    </button>
                    <button
                      type="button"
                      disabled={
                        ledgerPage >= ledgerQuery.data.pagination.totalPages
                      }
                      onClick={() => setLedgerPage((p) => p + 1)}
                      className="min-h-[34px] rounded-lg border border-slate-300 px-3 font-semibold disabled:opacity-40 cursor-pointer"
                    >
                      {t('finance:accounts.tab.ledger.next')}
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
            {t('finance:accounts.tab.invoices.heading')}
          </h3>
          {invoicesQuery.isLoading ? (
            <LoadingState label={t('finance:accounts.tab.invoices.loading')} />
          ) : (invoicesQuery.data?.items.length ?? 0) === 0 ? (
            <p className="text-xs text-slate-500">
              {t('finance:accounts.tab.invoices.empty')}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-3 py-2 font-semibold">
                      {t('finance:accounts.tab.invoices.columns.billNumber')}
                    </th>
                    <th className="px-3 py-2 font-semibold">
                      {t('finance:accounts.tab.invoices.columns.month')}
                    </th>
                    <th className="px-3 py-2 font-semibold">
                      {t('finance:accounts.tab.invoices.columns.dueDate')}
                    </th>
                    <th className="px-3 py-2 font-semibold text-right">
                      {t('finance:accounts.tab.invoices.columns.total')}
                    </th>
                    <th className="px-3 py-2 font-semibold text-right">
                      {t('finance:accounts.tab.invoices.columns.remaining')}
                    </th>
                    <th className="px-3 py-2 font-semibold">
                      {t('finance:accounts.tab.invoices.columns.status')}
                    </th>
                    <th className="px-3 py-2 font-semibold text-right">
                      {t('finance:accounts.tab.invoices.columns.action')}
                    </th>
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
                          ? t('finance:invoices.invoiceStatus.VOIDED')
                          : t(
                              `finance:invoices.paymentStatus.${inv.paymentStatus ?? 'UNPAID'}`,
                              {
                                defaultValue: (inv.paymentStatus ?? 'UNPAID').replace(
                                  /_/g,
                                  ' '
                                ),
                              }
                            )}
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
                                  titleHint: t(
                                    'finance:accounts.tab.invoices.shareHint',
                                    {
                                      label:
                                        inv.invoiceNumber ??
                                        t(
                                          'finance:accounts.tab.invoices.monthlyBillFallback'
                                        ),
                                    }
                                  ),
                                })
                              }
                              className="inline-flex min-h-[28px] items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap cursor-pointer"
                            >
                              <MessageCircle className="h-3 w-3" aria-hidden="true" />
                              <span>{t('finance:accounts.tab.invoices.whatsapp')}</span>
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
                                {t('finance:accounts.tab.invoices.payBill')}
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
            {t('finance:accounts.tab.payments.heading')}
          </h3>
          {paymentsQuery.isLoading ? (
            <LoadingState label={t('finance:accounts.tab.payments.loading')} />
          ) : (paymentsQuery.data?.items.length ?? 0) === 0 ? (
            <p className="text-xs text-slate-500">
              {t('finance:accounts.tab.payments.empty')}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-3 py-2 font-semibold">
                      {t('finance:accounts.tab.payments.columns.receiptNumber')}
                    </th>
                    <th className="px-3 py-2 font-semibold">
                      {t('finance:accounts.tab.payments.columns.date')}
                    </th>
                    <th className="px-3 py-2 font-semibold">
                      {t('finance:accounts.tab.payments.columns.mode')}
                    </th>
                    <th className="px-3 py-2 font-semibold text-right">
                      {t('finance:accounts.tab.payments.columns.amount')}
                    </th>
                    <th className="px-3 py-2 font-semibold text-right">
                      {t('finance:accounts.tab.payments.columns.unapplied')}
                    </th>
                    <th className="px-3 py-2 font-semibold">
                      {t('finance:accounts.tab.payments.columns.status')}
                    </th>
                    <th className="px-3 py-2 font-semibold text-right">
                      {t('finance:accounts.tab.payments.columns.receiptPdf')}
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
                      <td className="px-3 py-2">
                        {t(`finance:payments.paymentStatus.${p.paymentStatus}`, {
                          defaultValue: p.paymentStatus,
                        })}
                      </td>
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
                            <span>{t('finance:accounts.tab.payments.preview')}</span>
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
                              {downloadingPdfId === p._id
                                ? t('finance:accounts.tab.payments.saving')
                                : t('finance:accounts.tab.payments.pdf')}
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
                            <span>{t('finance:accounts.tab.payments.print')}</span>
                          </button>
                          {p.paymentStatus === 'POSTED' && (
                            <button
                              type="button"
                              onClick={() =>
                                setWhatsappTarget({
                                  type: 'PAYMENT_RECEIPT',
                                  paymentId: p._id,
                                  titleHint: t(
                                    'finance:accounts.tab.payments.shareHint',
                                    { number: p.paymentNumber }
                                  ),
                                })
                              }
                              className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>{t('finance:accounts.tab.payments.whatsapp')}</span>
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
              {t('finance:accounts.tab.adjustmentsSection.heading')}
            </h3>
            {adjustmentsQuery.isLoading ? (
              <LoadingState
                label={t('finance:accounts.tab.adjustmentsSection.loading')}
              />
            ) : (adjustmentsQuery.data?.length ?? 0) === 0 ? (
              <p className="text-xs text-slate-500">
                {t('finance:accounts.tab.adjustmentsSection.empty')}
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
                        {t(`finance:accounts.ledgerDirection.${adj.direction}`, {
                          defaultValue: adj.direction,
                        })}{' '}
                        (
                        {t(`finance:accounts.adjustmentKind.${adj.adjustmentKind}`, {
                          defaultValue: adj.adjustmentKind.replace(/_/g, ' '),
                        })}
                        )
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
                        {t(`finance:accounts.recordStatus.${adj.status}`, {
                          defaultValue: adj.status,
                        })}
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
                          <span>
                            {t('finance:accounts.tab.adjustmentsSection.reverse')}
                          </span>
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
              {t('finance:accounts.tab.refundsSection.heading')}
            </h3>
            {refundsQuery.isLoading ? (
              <LoadingState
                label={t('finance:accounts.tab.refundsSection.loading')}
              />
            ) : (refundsQuery.data?.length ?? 0) === 0 ? (
              <p className="text-xs text-slate-500">
                {t('finance:accounts.tab.refundsSection.empty')}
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
                        {t(`finance:accounts.recordStatus.${rf.refundStatus}`, {
                          defaultValue: rf.refundStatus,
                        })}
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
                        <span>
                          {t('finance:accounts.tab.refundsSection.viewReceipt')}
                        </span>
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
                          {downloadingPdfId === rf._id
                            ? t('finance:accounts.tab.refundsSection.saving')
                            : t('finance:accounts.tab.refundsSection.downloadPdf')}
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
                        <span>
                          {t('finance:accounts.tab.refundsSection.printA4')}
                        </span>
                      </button>
                      {rf.refundStatus === 'POSTED' && (
                        <button
                          type="button"
                          onClick={() =>
                            setWhatsappTarget({
                              type: 'REFUND_RECEIPT',
                              refundId: rf._id,
                              titleHint: t(
                                'finance:accounts.tab.refundsSection.shareHint',
                                { number: rf.refundNumber }
                              ),
                            })
                          }
                          className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            {t('finance:accounts.tab.refundsSection.whatsapp')}
                          </span>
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
                {t('finance:accounts.tab.reverseAdjustmentModal.title', {
                  number: reverseAdjTarget.adjustmentNumber,
                })}
              </h3>
              <button
                type="button"
                onClick={() => setReverseAdjTarget(null)}
                aria-label={t('common:actions.close')}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t('finance:accounts.tab.reverseAdjustmentModal.reasonLabel')}
              </label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={300}
                value={reverseAdjReason}
                onChange={(e) => setReverseAdjReason(e.target.value)}
                placeholder={t(
                  'finance:accounts.tab.reverseAdjustmentModal.reasonPlaceholder'
                )}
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
              <span>
                {t('finance:accounts.tab.reverseAdjustmentModal.confirmLabel')}
              </span>
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReverseAdjTarget(null)}
                className="min-h-[40px] rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                {t('common:actions.cancel')}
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
                  ? t('finance:accounts.tab.reverseAdjustmentModal.submitting')
                  : t('finance:accounts.tab.reverseAdjustmentModal.submit')}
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
