import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileText,
  MessageCircle,
  RefreshCw,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { EmptyState } from '../../../components/EmptyState';
import { LoadingState } from '../../../components/LoadingState';
import { useAuth } from '../../../hooks/useAuth';
import { AppShell } from '../../../layouts/AppShell';
import { ApiClientError } from '../../../services/apiClient';
import { financeApi } from '../../../services/financeApi';
import {
  formatPaiseToInr,
  formatPaymentMethodLabel,
  getCurrentIstMonth,
  getPreviousIstMonth,
  getTodayIstIsoDate,
} from '../../../utils/formatters';
import {
  AccountStatementModal,
  type AccountStatementCustomerTarget,
} from './AccountStatementModal';
import {
  WhatsAppShareModal,
  type WhatsAppShareTarget,
} from './WhatsAppShareModal';

type ReportTab =
  | 'billing'
  | 'outstanding-dues'
  | 'collections'
  | 'advances'
  | 'expenses'
  | 'cash-movement'
  | 'unbilled'
  | 'opening-balances'
  | 'reconciliation';

const TABS: Array<[ReportTab, string]> = [
  ['billing', 'Billing Summary'],
  ['outstanding-dues', 'Outstanding Dues'],
  ['collections', 'Collections'],
  ['advances', 'Advances'],
  ['expenses', 'Expenses'],
  ['cash-movement', 'Cash Movement'],
  ['unbilled', 'Unbilled Deliveries'],
  ['opening-balances', 'Opening Balances'],
  ['reconciliation', 'Reconciliation Check'],
];

function ReportErrorAlert({
  error,
  fallbackMessage,
  onRetry,
}: {
  error: unknown;
  fallbackMessage: string;
  onRetry: () => void;
}) {
  const message =
    error instanceof ApiClientError
      ? error.message
      : error instanceof Error && error.message
      ? error.message
      : fallbackMessage;

  return (
    <div
      role="alert"
      className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800 flex flex-wrap items-center justify-between gap-2"
    >
      <div className="flex items-center gap-2">
        <AlertTriangle className="h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
        <span>{message}</span>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-red-300 bg-white px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
      >
        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Retry</span>
      </button>
    </div>
  );
}

export function FinanceReportsPage() {
  const { subscriptionState } = useAuth();
  const isReadOnly = Boolean(subscriptionState?.isReadOnly);
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();

  const initialTabParam = searchParams.get('tab') as ReportTab | null;
  const [tab, setTab] = useState<ReportTab>(
    initialTabParam && TABS.some(([k]) => k === initialTabParam)
      ? initialTabParam
      : 'outstanding-dues'
  );

  const currentMonth = getCurrentIstMonth();
  const [billingMonth, setBillingMonth] = useState(getPreviousIstMonth());
  const [whatsappTarget, setWhatsappTarget] =
    useState<WhatsAppShareTarget | null>(null);
  const [statementCustomer, setStatementCustomer] =
    useState<AccountStatementCustomerTarget | null>(null);
  const [unbilledMonth, setUnbilledMonth] = useState('');
  const [fromDate, setFromDate] = useState(`${currentMonth}-01`);
  const [toDate, setToDate] = useState(getTodayIstIsoDate());

  const [migrationConfirm, setMigrationConfirm] = useState(false);
  const [migrationFeedback, setMigrationFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const billingReportQuery = useQuery({
    queryKey: ['report-billing', billingMonth],
    queryFn: () => financeApi.getBillingReport(billingMonth),
    enabled: tab === 'billing',
  });

  const duesQuery = useQuery({
    queryKey: ['report-dues'],
    queryFn: () => financeApi.getOutstandingDuesReport(),
    enabled: tab === 'outstanding-dues',
  });

  const collectionsQuery = useQuery({
    queryKey: ['report-collections', fromDate, toDate],
    queryFn: () => financeApi.getCollectionsReport({ fromDate, toDate }),
    enabled: tab === 'collections',
  });

  const advancesQuery = useQuery({
    queryKey: ['report-advances'],
    queryFn: () => financeApi.getAdvancesReport(),
    enabled: tab === 'advances',
  });

  const expensesReportQuery = useQuery({
    queryKey: ['report-expenses', fromDate, toDate],
    queryFn: () => financeApi.getExpensesReport({ fromDate, toDate }),
    enabled: tab === 'expenses',
  });

  const cashQuery = useQuery({
    queryKey: ['report-cash-movement', fromDate, toDate],
    queryFn: () => financeApi.getCashMovementReport({ fromDate, toDate }),
    enabled: tab === 'cash-movement',
  });

  const unbilledQuery = useQuery({
    queryKey: ['report-unbilled', unbilledMonth],
    queryFn: () =>
      financeApi.getUnbilledDeliveriesReport(unbilledMonth || undefined),
    enabled: tab === 'unbilled',
  });

  const openingPreviewQuery = useQuery({
    queryKey: ['opening-balances-preview'],
    queryFn: () => financeApi.previewOpeningBalancesMigration(),
    enabled: tab === 'opening-balances',
  });

  const reconciliationQuery = useQuery({
    queryKey: ['finance-reconciliation'],
    queryFn: () => financeApi.getReconciliationReport(),
    enabled: tab === 'reconciliation',
  });

  const initializeOpeningMutation = useMutation({
    mutationFn: () =>
      financeApi.initializeOpeningBalances({
        confirm: true,
        operationId: crypto.randomUUID(),
      }),
    onSuccess: async (res) => {
      setMigrationConfirm(false);
      setMigrationFeedback({
        type: 'success',
        text: `Imported ${res.initializedCount} opening balance(s) into the ledger (${res.skippedCount} skipped).`,
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['opening-balances-preview'] }),
        queryClient.invalidateQueries({ queryKey: ['finance-dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['finance-reconciliation'] }),
      ]);
    },
    onError: (err) => {
      setMigrationFeedback({
        type: 'error',
        text:
          err instanceof ApiClientError
            ? err.message
            : 'Unable to initialize opening balances.',
      });
    },
  });

  return (
    <AppShell title="Financial Reports & Reconciliation">
      <div className="space-y-6">
        <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-3">
          {TABS.map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`min-h-[38px] rounded-xl px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                tab === key
                  ? 'bg-teal-700 text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* 1. Billing Summary */}
        {tab === 'billing' && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-slate-900">
                Monthly Billing Summary
              </h2>
              <input
                type="month"
                value={billingMonth}
                onChange={(e) => {
                  if (e.target.value) setBillingMonth(e.target.value);
                }}
                className="min-h-[38px] rounded-xl border border-slate-300 px-3 font-mono text-xs bg-white"
              />
            </div>

            {billingReportQuery.isLoading && <LoadingState label="Loading report" />}

            {billingReportQuery.isError && (
              <ReportErrorAlert
                error={billingReportQuery.error}
                fallbackMessage="Unable to load monthly billing summary."
                onRetry={() => void billingReportQuery.refetch()}
              />
            )}

            {billingReportQuery.data && (
              <>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <p className="text-[11px] text-slate-500">Posted Bills</p>
                    <p className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                      {billingReportQuery.data.summary.postedCount}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <p className="text-[11px] text-slate-500">Voided Bills</p>
                    <p className="mt-1 font-mono text-lg font-bold text-slate-700 tabular-nums">
                      {billingReportQuery.data.summary.voidedCount}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <p className="text-[11px] text-slate-500">Total Billed</p>
                    <p className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                      {formatPaiseToInr(
                        billingReportQuery.data.summary.totalBilledPaise
                      )}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <p className="text-[11px] text-slate-500">Collected / Applied</p>
                    <p className="mt-1 font-mono text-lg font-bold text-emerald-700 tabular-nums">
                      {formatPaiseToInr(
                        billingReportQuery.data.summary.totalAllocatedPaise
                      )}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <p className="text-[11px] text-slate-500">Remaining Due</p>
                    <p className="mt-1 font-mono text-lg font-bold text-red-700 tabular-nums">
                      {formatPaiseToInr(
                        billingReportQuery.data.summary.totalRemainingPaise
                      )}
                    </p>
                  </div>
                </div>

                {billingReportQuery.data.items.length === 0 ? (
                  <EmptyState
                    title={`No monthly bills for ${billingReportQuery.data.billingMonth}`}
                    description="Bills generated for this billing month will appear here."
                  />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                      <thead className="bg-slate-50 text-slate-600">
                        <tr>
                          <th className="px-3 py-2 font-semibold">Bill #</th>
                          <th className="px-3 py-2 font-semibold">Customer</th>
                          <th className="px-3 py-2 font-semibold text-right">
                            Total
                          </th>
                          <th className="px-3 py-2 font-semibold text-right">
                            Remaining
                          </th>
                          <th className="px-3 py-2 font-semibold">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {billingReportQuery.data.items.map((inv) => {
                          const resolvedPaymentStatus =
                            inv.paymentStatus ??
                            (Number(inv.remainingAmountPaise ?? 0) === 0
                              ? 'PAID'
                              : Number(inv.allocatedAmountPaise ?? 0) > 0
                              ? 'PARTIALLY_PAID'
                              : 'UNPAID');
                          return (
                            <tr key={inv._id}>
                              <td className="px-3 py-2 font-mono">
                                <Link
                                  to={`/shop/invoices/${inv._id}`}
                                  className="font-semibold text-teal-700 hover:underline"
                                >
                                  {inv.invoiceNumber ?? inv._id.slice(-6)}
                                </Link>
                              </td>
                              <td className="px-3 py-2">
                                {inv.customerSnapshot?.fullName ?? 'Customer'}
                              </td>
                              <td className="px-3 py-2 text-right font-mono tabular-nums">
                                {formatPaiseToInr(inv.invoiceTotalPaise)}
                              </td>
                              <td className="px-3 py-2 text-right font-mono tabular-nums">
                                {inv.invoiceStatus === 'VOIDED'
                                  ? '—'
                                  : formatPaiseToInr(inv.remainingAmountPaise)}
                              </td>
                              <td className="px-3 py-2">
                                {inv.invoiceStatus === 'VOIDED'
                                  ? 'Voided'
                                  : resolvedPaymentStatus.replace(/_/g, ' ')}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}
          </section>
        )}

        {/* 2. Outstanding Dues & Aging */}
        {tab === 'outstanding-dues' && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Outstanding Dues &amp; Aging
                </h2>
                <p className="text-xs text-slate-600">
                  Open customer receivables grouped by due-date age brackets.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void financeApi.exportOutstandingDuesCsv()}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                <Download className="h-4 w-4" />
                <span>Export CSV</span>
              </button>
            </div>

            {duesQuery.isLoading && <LoadingState label="Loading dues report" />}

            {duesQuery.isError && (
              <ReportErrorAlert
                error={duesQuery.error}
                fallbackMessage="Unable to load outstanding dues report."
                onRetry={() => void duesQuery.refetch()}
              />
            )}

            {duesQuery.data && (
              <>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-[11px] text-slate-500">Opening Dues</p>
                    <p className="mt-1 font-mono text-sm font-bold text-slate-900 tabular-nums">
                      {formatPaiseToInr(duesQuery.data.aging.openingDuesPaise)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-[11px] text-slate-500">Not Yet Due</p>
                    <p className="mt-1 font-mono text-sm font-bold text-slate-900 tabular-nums">
                      {formatPaiseToInr(duesQuery.data.aging.notYetDuePaise)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-[11px] text-slate-500">1–30 Days</p>
                    <p className="mt-1 font-mono text-sm font-bold text-amber-800 tabular-nums">
                      {formatPaiseToInr(duesQuery.data.aging.overdue1to30Paise)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-[11px] text-slate-500">31–60 Days</p>
                    <p className="mt-1 font-mono text-sm font-bold text-amber-900 tabular-nums">
                      {formatPaiseToInr(duesQuery.data.aging.overdue31to60Paise)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-[11px] text-slate-500">61–90 Days</p>
                    <p className="mt-1 font-mono text-sm font-bold text-red-700 tabular-nums">
                      {formatPaiseToInr(duesQuery.data.aging.overdue61to90Paise)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-[11px] text-slate-500">&gt;90 Days</p>
                    <p className="mt-1 font-mono text-sm font-bold text-red-800 tabular-nums">
                      {formatPaiseToInr(duesQuery.data.aging.overdueOver90Paise)}
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                    <thead className="bg-slate-50 text-slate-600">
                      <tr>
                        <th className="px-3 py-2 font-semibold">Customer</th>
                        <th className="px-3 py-2 font-semibold text-right">
                          Opening Due
                        </th>
                        <th className="px-3 py-2 font-semibold text-right">
                          Not Yet Due
                        </th>
                        <th className="px-3 py-2 font-semibold text-right">
                          Overdue
                        </th>
                        <th className="px-3 py-2 font-semibold text-right">
                          Net Due
                        </th>
                        <th className="px-3 py-2 font-semibold text-right">
                          Action
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {duesQuery.data.items.map((row) => (
                        <tr key={row.customerId}>
                          <td className="px-3 py-2">
                            <Link
                              to={`/shop/customers/${row.customerId}`}
                              className="font-semibold text-teal-700 hover:underline"
                            >
                              {row.fullName}
                            </Link>
                            <p className="font-mono text-[11px] text-slate-500">
                              {row.customerCode} · {row.mobile}
                            </p>
                          </td>
                          <td className="px-3 py-2 text-right font-mono tabular-nums">
                            {formatPaiseToInr(row.openingDuePaise)}
                          </td>
                          <td className="px-3 py-2 text-right font-mono tabular-nums">
                            {formatPaiseToInr(row.notYetDuePaise)}
                          </td>
                          <td className="px-3 py-2 text-right font-mono tabular-nums text-red-700">
                            {formatPaiseToInr(row.overduePaise)}
                            {row.maxDaysOverdue > 0
                              ? ` (${row.maxDaysOverdue}d)`
                              : ''}
                          </td>
                          <td className="px-3 py-2 text-right font-mono font-semibold tabular-nums">
                            {formatPaiseToInr(row.netBalancePaise)}
                          </td>
                          <td className="px-3 py-2 text-right">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setStatementCustomer({
                                    _id: row.customerId,
                                    customerCode: row.customerCode,
                                    fullName: row.fullName,
                                    status: row.status,
                                    mobile: row.mobile,
                                  })
                                }
                                className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                              >
                                <FileText
                                  className="h-3.5 w-3.5 text-teal-700"
                                  aria-hidden="true"
                                />
                                <span>Statement</span>
                              </button>
                              {row.netBalancePaise > 0 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setWhatsappTarget({
                                      type: 'OUTSTANDING_REMINDER',
                                      customerId: row.customerId,
                                      titleHint: `Payment Reminder · ${row.fullName}`,
                                    })
                                  }
                                  className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap cursor-pointer"
                                >
                                  <MessageCircle
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                  <span>Remind</span>
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>
        )}

        {/* 3. Collections Report */}
        {tab === 'collections' && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-slate-900">
                Collections Breakdown
              </h2>
              <div className="flex flex-wrap gap-2">
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="min-h-[38px] rounded-xl border border-slate-300 px-2.5 font-mono text-xs bg-white"
                />
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="min-h-[38px] rounded-xl border border-slate-300 px-2.5 font-mono text-xs bg-white"
                />
              </div>
            </div>

            {collectionsQuery.isLoading && (
              <LoadingState label="Loading collections report" />
            )}

            {collectionsQuery.isError && (
              <ReportErrorAlert
                error={collectionsQuery.error}
                fallbackMessage="Unable to load collections report."
                onRetry={() => void collectionsQuery.refetch()}
              />
            )}

            {collectionsQuery.data && (
              <>
                {collectionsQuery.data.historyNote && (
                  <p className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
                    {collectionsQuery.data.historyNote}
                  </p>
                )}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <p className="text-[11px] text-slate-500">Total Collected</p>
                    <p className="mt-1 font-mono text-lg font-bold text-emerald-700 tabular-nums">
                      {formatPaiseToInr(
                        collectionsQuery.data.summary.totalCollectedPaise
                      )}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <p className="text-[11px] text-slate-500">
                      Previous Month / Opening Dues
                    </p>
                    <p className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                      {formatPaiseToInr(
                        collectionsQuery.data.summary.previousMonthDuesCollectedPaise
                      )}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <p className="text-[11px] text-slate-500">
                      Current Period Dues
                    </p>
                    <p className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                      {formatPaiseToInr(
                        collectionsQuery.data.summary.currentPeriodDuesCollectedPaise
                      )}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <p className="text-[11px] text-slate-500">
                      Advance / Unapplied
                    </p>
                    <p className="mt-1 font-mono text-lg font-bold text-sky-700 tabular-nums">
                      {formatPaiseToInr(
                        collectionsQuery.data.summary.advanceOrUnappliedCollectedPaise
                      )}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                  {collectionsQuery.data.byMethod.map((m) => (
                    <div
                      key={m.method}
                      className="rounded-xl border border-slate-200 p-3 text-xs"
                    >
                      <p className="text-slate-500">
                        {formatPaymentMethodLabel(m.method)}
                      </p>
                      <p className="mt-1 font-mono font-bold text-slate-900 tabular-nums">
                        {formatPaiseToInr(m.amountPaise)}
                      </p>
                      <p className="text-[11px] text-slate-500 tabular-nums">
                        {m.count} receipts
                      </p>
                    </div>
                  ))}
                </div>
              </>
            )}
          </section>
        )}

        {/* 4. Advances */}
        {tab === 'advances' && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Customer Advance Balances
                </h2>
                <p className="text-xs text-slate-600">
                  Customers holding unapplied advance credits available for upcoming bills or refunds.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void financeApi.exportAdvancesCsv()}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                <Download className="h-4 w-4" />
                <span>Export CSV</span>
              </button>
            </div>

            {advancesQuery.isLoading && (
              <LoadingState label="Loading advances report" />
            )}

            {advancesQuery.isError && (
              <ReportErrorAlert
                error={advancesQuery.error}
                fallbackMessage="Unable to load customer advances report."
                onRetry={() => void advancesQuery.refetch()}
              />
            )}

            {advancesQuery.data && (
              <>
                <div className="rounded-xl bg-slate-50 p-3.5 text-xs">
                  <span className="text-slate-600">Total Advance Liability: </span>
                  <span className="font-mono text-base font-bold text-emerald-700 tabular-nums">
                    {formatPaiseToInr(advancesQuery.data.totalAdvanceBalancePaise)}
                  </span>
                  <span className="text-slate-500 ml-2 tabular-nums">
                    ({advancesQuery.data.customersCount} customers)
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                    <thead className="bg-slate-50 text-slate-600">
                      <tr>
                        <th className="px-3 py-2 font-semibold">Customer</th>
                        <th className="px-3 py-2 font-semibold text-right">
                          Unapplied Advance
                        </th>
                        <th className="px-3 py-2 font-semibold">Sources</th>
                        <th className="px-3 py-2 font-semibold text-right">
                          Action
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {advancesQuery.data.items.map((row) => (
                        <tr key={row.customerId}>
                          <td className="px-3 py-2">
                            <Link
                              to={`/shop/customers/${row.customerId}`}
                              className="font-semibold text-teal-700 hover:underline"
                            >
                              {row.fullName}
                            </Link>
                            <p className="font-mono text-[11px] text-slate-500">
                              {row.customerCode}
                            </p>
                          </td>
                          <td className="px-3 py-2 text-right font-mono font-semibold tabular-nums text-emerald-700">
                            {formatPaiseToInr(row.unappliedAdvancePaise)}
                          </td>
                          <td className="px-3 py-2 text-slate-600">
                            {row.creditSources
                              .map(
                                (cs) =>
                                  `${cs.label}${cs.isRefundable === false ? ' [Promo / Non-Refundable]' : ''}: ${formatPaiseToInr(cs.availableAmountPaise)}`
                              )
                              .join(' · ')}
                          </td>
                          <td className="px-3 py-2 text-right">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setStatementCustomer({
                                    _id: row.customerId,
                                    customerCode: row.customerCode,
                                    fullName: row.fullName,
                                    status: row.status,
                                    mobile: row.mobile,
                                  })
                                }
                                className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                              >
                                <FileText
                                  className="h-3.5 w-3.5 text-teal-700"
                                  aria-hidden="true"
                                />
                                <span>Statement</span>
                              </button>
                              {row.unappliedAdvancePaise > 0 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setWhatsappTarget({
                                      type: 'ADVANCE_BALANCE',
                                      customerId: row.customerId,
                                      titleHint: `Advance Update · ${row.fullName}`,
                                    })
                                  }
                                  className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap cursor-pointer"
                                >
                                  <MessageCircle
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                  <span>Notify</span>
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>
        )}

        {/* 5. Expenses Report */}
        {tab === 'expenses' && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-slate-900">
                Expenses Summary
              </h2>
              <div className="flex flex-wrap gap-2">
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="min-h-[38px] rounded-xl border border-slate-300 px-2.5 font-mono text-xs bg-white"
                />
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="min-h-[38px] rounded-xl border border-slate-300 px-2.5 font-mono text-xs bg-white"
                />
              </div>
            </div>

            {expensesReportQuery.isLoading && (
              <LoadingState label="Loading expenses report" />
            )}

            {expensesReportQuery.isError && (
              <ReportErrorAlert
                error={expensesReportQuery.error}
                fallbackMessage="Unable to load expenses report."
                onRetry={() => void expensesReportQuery.refetch()}
              />
            )}

            {expensesReportQuery.data && (
              <>
                <div className="rounded-xl bg-slate-50 p-3.5 text-xs">
                  <span className="text-slate-600">Total Posted Expenses: </span>
                  <span className="font-mono text-base font-bold text-slate-900 tabular-nums">
                    {formatPaiseToInr(
                      expensesReportQuery.data.summary.totalExpensesPaise
                    )}
                  </span>
                  <span className="text-slate-500 ml-2 tabular-nums">
                    ({expensesReportQuery.data.summary.expensesCount} entries)
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-slate-200 p-4 space-y-2 text-xs">
                    <h3 className="font-semibold text-slate-900">By Category</h3>
                    {expensesReportQuery.data.byCategory.map((c) => (
                      <div
                        key={c.categoryName}
                        className="flex justify-between py-1 border-b border-slate-100 last:border-0"
                      >
                        <span>
                          {c.categoryName} ({c.count})
                        </span>
                        <span className="font-mono font-semibold tabular-nums">
                          {formatPaiseToInr(c.amountPaise)}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="rounded-xl border border-slate-200 p-4 space-y-2 text-xs">
                    <h3 className="font-semibold text-slate-900">
                      By Payment Mode
                    </h3>
                    {expensesReportQuery.data.byMethod.map((m) => (
                      <div
                        key={m.method}
                        className="flex justify-between py-1 border-b border-slate-100 last:border-0"
                      >
                        <span>
                          {formatPaymentMethodLabel(m.method)} ({m.count})
                        </span>
                        <span className="font-mono font-semibold tabular-nums">
                          {formatPaiseToInr(m.amountPaise)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </section>
        )}

        {/* 6. Cash Movement */}
        {tab === 'cash-movement' && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-slate-900">
                Cash &amp; UPI Inflow / Outflow Movement
              </h2>
              <div className="flex flex-wrap gap-2">
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="min-h-[38px] rounded-xl border border-slate-300 px-2.5 font-mono text-xs bg-white"
                />
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="min-h-[38px] rounded-xl border border-slate-300 px-2.5 font-mono text-xs bg-white"
                />
                <button
                  type="button"
                  onClick={() =>
                    void financeApi.exportCashMovementCsv({ fromDate, toDate })
                  }
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                >
                  <Download className="h-4 w-4" />
                  <span>Export CSV</span>
                </button>
              </div>
            </div>

            {cashQuery.isLoading && (
              <LoadingState label="Loading cash movement" />
            )}

            {cashQuery.isError && (
              <ReportErrorAlert
                error={cashQuery.error}
                fallbackMessage="Unable to load cash movement report."
                onRetry={() => void cashQuery.refetch()}
              />
            )}

            {cashQuery.data && (
              <>
                {cashQuery.data.historyNote && (
                  <p className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
                    {cashQuery.data.historyNote}
                  </p>
                )}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <p className="text-[11px] text-slate-500">Total Inflow</p>
                    <p className="mt-1 font-mono text-lg font-bold text-emerald-700 tabular-nums">
                      {formatPaiseToInr(cashQuery.data.summary.totalInflowPaise)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <p className="text-[11px] text-slate-500">
                      Expenses Outflow
                    </p>
                    <p className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                      {formatPaiseToInr(
                        cashQuery.data.summary.totalExpensesOutflowPaise
                      )}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <p className="text-[11px] text-slate-500">Refunds Outflow</p>
                    <p className="mt-1 font-mono text-lg font-bold text-amber-800 tabular-nums">
                      {formatPaiseToInr(
                        cashQuery.data.summary.totalRefundsOutflowPaise
                      )}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <p className="text-[11px] text-slate-500">
                      Net Recorded Cash Movement (Not Profit)
                    </p>
                    <p className="mt-1 font-mono text-lg font-bold text-teal-800 tabular-nums">
                      {formatPaiseToInr(
                        cashQuery.data.summary.netRecordedCashMovementPaise ??
                          cashQuery.data.summary.netCashFlowPaise
                      )}
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                    <thead className="bg-slate-50 text-slate-600">
                      <tr>
                        <th className="px-3 py-2 font-semibold">Payment Mode</th>
                        <th className="px-3 py-2 font-semibold text-right">
                          Inflow
                        </th>
                        <th className="px-3 py-2 font-semibold text-right">
                          Outflow
                        </th>
                        <th className="px-3 py-2 font-semibold text-right">
                          Net
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {cashQuery.data.byMethod.map((row) => (
                        <tr key={row.method}>
                          <td className="px-3 py-2 font-semibold text-slate-900">
                            {formatPaymentMethodLabel(row.method)}
                          </td>
                          <td className="px-3 py-2 text-right font-mono tabular-nums text-emerald-700">
                            {formatPaiseToInr(row.inflowPaise)}
                          </td>
                          <td className="px-3 py-2 text-right font-mono tabular-nums text-red-700">
                            {formatPaiseToInr(row.outflowPaise)}
                          </td>
                          <td className="px-3 py-2 text-right font-mono font-semibold tabular-nums">
                            {formatPaiseToInr(row.netPaise)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>
        )}

        {/* 7. Unbilled Deliveries */}
        {tab === 'unbilled' && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-slate-900">
                Unbilled Delivered Items
              </h2>
              <div className="flex flex-wrap gap-2">
                <input
                  type="month"
                  value={unbilledMonth}
                  onChange={(e) => setUnbilledMonth(e.target.value)}
                  className="min-h-[38px] rounded-xl border border-slate-300 px-3 font-mono text-xs bg-white"
                />
                <button
                  type="button"
                  onClick={() =>
                    void financeApi.exportUnbilledDeliveriesCsv(
                      unbilledMonth || undefined
                    )
                  }
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                >
                  <Download className="h-4 w-4" />
                  <span>Export CSV</span>
                </button>
              </div>
            </div>

            {unbilledQuery.isLoading && (
              <LoadingState label="Loading unbilled deliveries" />
            )}

            {unbilledQuery.isError && (
              <ReportErrorAlert
                error={unbilledQuery.error}
                fallbackMessage="Unable to load unbilled deliveries report."
                onRetry={() => void unbilledQuery.refetch()}
              />
            )}

            {unbilledQuery.data && (
              <>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <p className="text-[11px] text-slate-500">Billable Unbilled</p>
                    <p className="mt-1 font-mono text-lg font-bold text-teal-700 tabular-nums">
                      {formatPaiseToInr(unbilledQuery.data.summary.billablePaise)}
                    </p>
                    <p className="text-[11px] text-slate-500 tabular-nums">
                      {unbilledQuery.data.summary.billableCount} items
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <p className="text-[11px] text-slate-500">
                      Pre-Cutover Excluded
                    </p>
                    <p className="mt-1 font-mono text-lg font-bold text-slate-700 tabular-nums">
                      {formatPaiseToInr(
                        unbilledQuery.data.summary.preCutoverPaise
                      )}
                    </p>
                    <p className="text-[11px] text-slate-500 tabular-nums">
                      {unbilledQuery.data.summary.preCutoverCount} items
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3.5 col-span-2 sm:col-span-1">
                    <p className="text-[11px] text-slate-500">Total Unlocked</p>
                    <p className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                      {formatPaiseToInr(
                        unbilledQuery.data.summary.totalUnbilledPaise
                      )}
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                    <thead className="bg-slate-50 text-slate-600">
                      <tr>
                        <th className="px-3 py-2 font-semibold">Date / Shift</th>
                        <th className="px-3 py-2 font-semibold">Customer</th>
                        <th className="px-3 py-2 font-semibold">Product</th>
                        <th className="px-3 py-2 font-semibold">Cutover</th>
                        <th className="px-3 py-2 font-semibold text-right">
                          Amount
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {unbilledQuery.data.items.slice(0, 100).map((it) => (
                        <tr key={it._id}>
                          <td className="px-3 py-2 font-mono">
                            {it.deliveryDate} · {it.deliveryShift}
                          </td>
                          <td className="px-3 py-2">
                            {it.customer?.fullName ?? 'Customer'}
                          </td>
                          <td className="px-3 py-2">{it.productNameSnapshot}</td>
                          <td className="px-3 py-2">
                            {it.isPreCutover ? 'Pre-Cutover' : 'Billable'}
                          </td>
                          <td className="px-3 py-2 text-right font-mono font-semibold tabular-nums">
                            {formatPaiseToInr(it.actualAmountPaise)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>
        )}

        {/* 8. Opening Balances Migration */}
        {tab === 'opening-balances' && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Opening Balance Review &amp; Safe Ledger Import
              </h2>
              <p className="text-xs text-slate-600">
                Explicitly initializes Phase 2 customer opening dues/advances into the Phase 6 ledger while checking for pre-cutover delivery overlap.
              </p>
            </div>

            {migrationFeedback && (
              <div
                className={`rounded-xl border p-3 text-xs flex items-center gap-2 ${
                  migrationFeedback.type === 'success'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                    : 'border-red-200 bg-red-50 text-red-800'
                }`}
              >
                {migrationFeedback.type === 'success' ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                )}
                <span>{migrationFeedback.text}</span>
              </div>
            )}

            {openingPreviewQuery.isLoading && (
              <LoadingState label="Reviewing opening balances" />
            )}

            {openingPreviewQuery.isError && (
              <ReportErrorAlert
                error={openingPreviewQuery.error}
                fallbackMessage="Unable to load opening balance review."
                onRetry={() => void openingPreviewQuery.refetch()}
              />
            )}

            {openingPreviewQuery.data && (
              <>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <p className="text-[11px] text-slate-500">Pending Dues</p>
                    <p className="mt-1 font-mono text-lg font-bold text-red-700 tabular-nums">
                      {formatPaiseToInr(
                        openingPreviewQuery.data.summary.totalPendingDuesPaise
                      )}
                    </p>
                    <p className="text-[11px] text-slate-500 tabular-nums">
                      {openingPreviewQuery.data.summary.pendingDuesCount} customers
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <p className="text-[11px] text-slate-500">
                      Pending Advances
                    </p>
                    <p className="mt-1 font-mono text-lg font-bold text-emerald-700 tabular-nums">
                      {formatPaiseToInr(
                        openingPreviewQuery.data.summary.totalPendingAdvancesPaise
                      )}
                    </p>
                    <p className="text-[11px] text-slate-500 tabular-nums">
                      {openingPreviewQuery.data.summary.pendingAdvancesCount}{' '}
                      customers
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <p className="text-[11px] text-slate-500">
                      Already Imported
                    </p>
                    <p className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                      {openingPreviewQuery.data.summary.alreadyConsumedCount}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <p className="text-[11px] text-slate-500">
                      Pre-Cutover Overlaps
                    </p>
                    <p className="mt-1 font-mono text-lg font-bold text-amber-800 tabular-nums">
                      {openingPreviewQuery.data.summary.overlapCount}
                    </p>
                  </div>
                </div>

                {!isReadOnly &&
                  openingPreviewQuery.data.summary.pendingDuesCount +
                    openingPreviewQuery.data.summary.pendingAdvancesCount >
                    0 && (
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                      <label className="flex items-start gap-2 text-xs text-slate-800 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={migrationConfirm}
                          onChange={(e) => setMigrationConfirm(e.target.checked)}
                          className="mt-0.5 h-4 w-4 accent-teal-700"
                        />
                        <span>
                          I have reviewed the opening balance list and pre-cutover cutoffs ({openingPreviewQuery.data.cutoverConvention}) and confirm importing pending balances into the ledger.
                        </span>
                      </label>
                      <button
                        type="button"
                        disabled={
                          !migrationConfirm || initializeOpeningMutation.isPending
                        }
                        onClick={() => initializeOpeningMutation.mutate()}
                        className="min-h-[40px] rounded-xl bg-teal-700 px-4 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
                      >
                        {initializeOpeningMutation.isPending
                          ? 'Importing...'
                          : 'Initialize Opening Balances'}
                      </button>
                    </div>
                  )}

                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                    <thead className="bg-slate-50 text-slate-600">
                      <tr>
                        <th className="px-3 py-2 font-semibold">Customer</th>
                        <th className="px-3 py-2 font-semibold">Type</th>
                        <th className="px-3 py-2 font-semibold text-right">
                          Amount
                        </th>
                        <th className="px-3 py-2 font-semibold">As Of Date</th>
                        <th className="px-3 py-2 font-semibold">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {openingPreviewQuery.data.items.map((item) => (
                        <tr key={item.customerId}>
                          <td className="px-3 py-2">
                            <Link
                              to={`/shop/customers/${item.customerId}`}
                              className="font-semibold text-teal-700 hover:underline"
                            >
                              {item.fullName}
                            </Link>
                            <p className="font-mono text-[11px] text-slate-500">
                              {item.customerCode}
                            </p>
                          </td>
                          <td className="px-3 py-2">{item.openingBalanceType}</td>
                          <td className="px-3 py-2 text-right font-mono font-semibold tabular-nums">
                            {formatPaiseToInr(item.openingBalancePaise)}
                          </td>
                          <td className="px-3 py-2 font-mono">
                            {item.openingBalanceAsOfDate ?? '—'}
                          </td>
                          <td className="px-3 py-2">
                            {item.openingBalanceConsumed
                              ? `Imported (${item.ledgerEntryNumber ?? 'Done'})`
                              : item.preCutoverUnbilledDeliveriesCount > 0
                              ? `Pending · ${item.preCutoverUnbilledDeliveriesCount} pre-cutover`
                              : 'Pending Import'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>
        )}

        {/* 9. Reconciliation Check */}
        {tab === 'reconciliation' && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Financial Invariant &amp; Reconciliation Check
                </h2>
                <p className="text-xs text-slate-600">
                  Read-only audit comparing customer ledgers, invoices, allocations, refunds, and locked deliveries.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void reconciliationQuery.refetch()}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                <RefreshCw className="h-4 w-4" />
                <span>Re-run Check</span>
              </button>
            </div>

            {reconciliationQuery.isLoading && (
              <LoadingState label="Running financial invariant checks" />
            )}

            {reconciliationQuery.isError && (
              <ReportErrorAlert
                error={reconciliationQuery.error}
                fallbackMessage="Unable to run financial reconciliation check."
                onRetry={() => void reconciliationQuery.refetch()}
              />
            )}

            {reconciliationQuery.data && (
              <>
                <div
                  className={`rounded-xl border p-4 text-xs flex items-center gap-2.5 ${
                    reconciliationQuery.data.healthy
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                      : 'border-red-200 bg-red-50 text-red-900'
                  }`}
                >
                  {reconciliationQuery.data.healthy ? (
                    <CheckCircle2 className="h-5 w-5 shrink-0" />
                  ) : (
                    <AlertTriangle className="h-5 w-5 shrink-0" />
                  )}
                  <div>
                    <p className="font-semibold">
                      {reconciliationQuery.data.healthy
                        ? 'All financial invariants passed cleanly.'
                        : `${reconciliationQuery.data.summary.errorCount} error(s) and ${reconciliationQuery.data.summary.warningCount} warning(s) detected.`}
                    </p>
                    <p className="font-mono text-[11px] mt-0.5">
                      Checked {reconciliationQuery.data.summary.customersChecked}{' '}
                      customers · {reconciliationQuery.data.summary.invoicesChecked}{' '}
                      invoices · {reconciliationQuery.data.summary.paymentsChecked}{' '}
                      payments ·{' '}
                      {reconciliationQuery.data.summary.lockedDeliveryItemsChecked}{' '}
                      locked deliveries
                    </p>
                  </div>
                </div>

                {reconciliationQuery.data.anomalies.length > 0 && (
                  <div className="space-y-2 text-xs">
                    {reconciliationQuery.data.anomalies.map((an, idx) => (
                      <div
                        key={`${an.invariantCode}-${an.entityId}-${idx}`}
                        className="rounded-xl border border-slate-200 p-3 flex items-start justify-between gap-3"
                      >
                        <div>
                          <p className="font-mono font-semibold text-slate-900">
                            [{an.severity}] {an.invariantCode} ({an.entityType})
                          </p>
                          <p className="text-slate-700 mt-0.5">{an.message}</p>
                        </div>
                        <span className="font-mono text-[11px] text-slate-500">
                          {an.entityId}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </section>
        )}
      </div>
      {whatsappTarget && (
        <WhatsAppShareModal
          target={whatsappTarget}
          onClose={() => setWhatsappTarget(null)}
        />
      )}
      {statementCustomer && (
        <AccountStatementModal
          customer={statementCustomer}
          onClose={() => setStatementCustomer(null)}
        />
      )}
    </AppShell>
  );
}
