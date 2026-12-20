import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  FileText,
  MessageCircle,
  RefreshCw,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router-dom';
import { EmptyState } from '../../../components/EmptyState';
import { LoadingState } from '../../../components/LoadingState';
import { useAuth } from '../../../hooks/useAuth';
import { AppShell } from '../../../layouts/AppShell';
import { ApiClientError } from '../../../services/apiClient';
import { financeApi } from '../../../services/financeApi';
import type { ReportFulfilmentModeFilter } from '../../../types/api';
import {
  formatPaiseToInr,
  formatPaymentMethodLabel,
  formatQuantityWithUnit,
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
  | 'fulfilment-operations'
  | 'outstanding-dues'
  | 'collections'
  | 'advances'
  | 'expenses'
  | 'cash-movement'
  | 'unbilled'
  | 'opening-balances'
  | 'reconciliation';

const PRIMARY_REPORT_TABS: ReportTab[] = [
  'outstanding-dues',
  'collections',
  'billing',
  'expenses',
  'unbilled',
];

const ADVANCED_REPORT_TABS: ReportTab[] = [
  'advances',
  'cash-movement',
  'fulfilment-operations',
  'opening-balances',
  'reconciliation',
];

const TAB_KEYS: ReportTab[] = [
  ...PRIMARY_REPORT_TABS,
  ...ADVANCED_REPORT_TABS,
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
  const { t } = useTranslation(['common']);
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
        <span>{t('common:actions.retry')}</span>
      </button>
    </div>
  );
}

export function FinanceReportsPage() {
  const { t } = useTranslation(['finance', 'common']);
  const { subscriptionState } = useAuth();
  const isReadOnly = Boolean(subscriptionState?.isReadOnly);
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();

  const initialTabParam = searchParams.get('tab') as ReportTab | null;
  const [tab, setTab] = useState<ReportTab>(
    initialTabParam && TAB_KEYS.includes(initialTabParam)
      ? initialTabParam
      : 'outstanding-dues'
  );
  const [showAdvancedTabs, setShowAdvancedTabs] = useState(() =>
    Boolean(initialTabParam && ADVANCED_REPORT_TABS.includes(initialTabParam))
  );

  const currentMonth = getCurrentIstMonth();
  const [billingMonth, setBillingMonth] = useState(getPreviousIstMonth());
  const [whatsappTarget, setWhatsappTarget] =
    useState<WhatsAppShareTarget | null>(null);
  const [statementCustomer, setStatementCustomer] =
    useState<AccountStatementCustomerTarget | null>(null);
  const [unbilledMonth, setUnbilledMonth] = useState('');
  const [billingFulfilmentMode, setBillingFulfilmentMode] =
    useState<ReportFulfilmentModeFilter>('ALL');
  const [unbilledFulfilmentMode, setUnbilledFulfilmentMode] =
    useState<ReportFulfilmentModeFilter>('ALL');
  const [opsFulfilmentMode, setOpsFulfilmentMode] =
    useState<ReportFulfilmentModeFilter>('ALL');
  const [opsShift, setOpsShift] = useState<'ALL' | 'MORNING' | 'EVENING'>('ALL');
  const [opsSearch, setOpsSearch] = useState('');
  const [fromDate, setFromDate] = useState(`${currentMonth}-01`);
  const [toDate, setToDate] = useState(getTodayIstIsoDate());

  const [migrationConfirm, setMigrationConfirm] = useState(false);
  const [migrationFeedback, setMigrationFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const billingReportQuery = useQuery({
    queryKey: ['report-billing', billingMonth, billingFulfilmentMode],
    queryFn: () =>
      financeApi.getBillingReport(billingMonth, billingFulfilmentMode),
    enabled: tab === 'billing',
  });

  const opsReportQuery = useQuery({
    queryKey: [
      'report-fulfilment-operations',
      fromDate,
      toDate,
      opsFulfilmentMode,
      opsShift,
      opsSearch,
    ],
    queryFn: () =>
      financeApi.getFulfilmentOperationsReport({
        fromDate,
        toDate,
        fulfilmentMode: opsFulfilmentMode,
        shift: opsShift,
        search: opsSearch.trim() || undefined,
      }),
    enabled: tab === 'fulfilment-operations',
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
    queryKey: ['report-unbilled', unbilledMonth, unbilledFulfilmentMode],
    queryFn: () =>
      financeApi.getUnbilledDeliveriesReport(
        unbilledMonth || undefined,
        unbilledFulfilmentMode
      ),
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
        text: t('finance:expensesReports.reports.openingBalances.importSuccess', {
          initialized: res.initializedCount,
          skipped: res.skippedCount,
        }),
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
            : t('finance:expensesReports.reports.openingBalances.importError'),
      });
    },
  });

  return (
    <AppShell title={t('finance:expensesReports.reports.pageTitle')}>
      <div className="space-y-6">
        <div className="space-y-2 border-b border-slate-200 pb-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {PRIMARY_REPORT_TABS.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`min-h-[40px] rounded-xl px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                  tab === key
                    ? 'bg-teal-700 text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {t(`finance:expensesReports.reports.tabs.${key}`)}
              </button>
            ))}

            <button
              type="button"
              aria-expanded={showAdvancedTabs}
              onClick={() => setShowAdvancedTabs((prev) => !prev)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {showAdvancedTabs ? (
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>
                {showAdvancedTabs
                  ? t('finance:expensesReports.reports.simplified.moreReportsHide')
                  : t(
                      'finance:expensesReports.reports.simplified.moreReportsShow',
                      { count: ADVANCED_REPORT_TABS.length }
                    )}
              </span>
            </button>
          </div>

          {showAdvancedTabs && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {ADVANCED_REPORT_TABS.map((key) => (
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
                  {t(`finance:expensesReports.reports.tabs.${key}`)}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 1. Billing Summary */}
        {tab === 'billing' && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-slate-900">
                {t('finance:expensesReports.reports.billing.heading')}
              </h2>
              <div className="flex flex-wrap gap-2">
                <select
                  aria-label={t(
                    'finance:expensesReports.reports.fulfilmentFilterAria'
                  )}
                  value={billingFulfilmentMode}
                  onChange={(e) =>
                    setBillingFulfilmentMode(
                      e.target.value as ReportFulfilmentModeFilter
                    )
                  }
                  className="min-h-[38px] rounded-xl border border-slate-300 px-3 text-xs font-medium bg-white"
                >
                  <option value="ALL">
                    {t('finance:expensesReports.reports.fulfilmentModes.ALL')}
                  </option>
                  <option value="HOME_DELIVERY">
                    {t(
                      'finance:expensesReports.reports.fulfilmentModes.HOME_DELIVERY'
                    )}
                  </option>
                  <option value="STORE_PICKUP">
                    {t(
                      'finance:expensesReports.reports.fulfilmentModes.STORE_PICKUP'
                    )}
                  </option>
                </select>
                <input
                  type="month"
                  value={billingMonth}
                  onChange={(e) => {
                    if (e.target.value) setBillingMonth(e.target.value);
                  }}
                  className="min-h-[38px] rounded-xl border border-slate-300 px-3 font-mono text-xs bg-white"
                />
                <button
                  type="button"
                  onClick={() =>
                    void financeApi.exportBillingReportCsv(
                      billingMonth,
                      billingFulfilmentMode
                    )
                  }
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                >
                  <Download className="h-4 w-4" />
                  <span>{t('finance:expensesReports.reports.exportCsv')}</span>
                </button>
              </div>
            </div>

            {billingReportQuery.isLoading && (
              <LoadingState label={t('finance:expensesReports.reports.billing.loading')} />
            )}

            {billingReportQuery.isError && (
              <ReportErrorAlert
                error={billingReportQuery.error}
                fallbackMessage={t('finance:expensesReports.reports.billing.loadError')}
                onRetry={() => void billingReportQuery.refetch()}
              />
            )}

            {billingReportQuery.data && (
              <>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <p className="text-[11px] text-slate-500">
                      {t('finance:expensesReports.reports.billing.postedBills')}
                    </p>
                    <p className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                      {billingReportQuery.data.summary.postedCount}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <p className="text-[11px] text-slate-500">
                      {t('finance:expensesReports.reports.billing.voidedBills')}
                    </p>
                    <p className="mt-1 font-mono text-lg font-bold text-slate-700 tabular-nums">
                      {billingReportQuery.data.summary.voidedCount}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <p className="text-[11px] text-slate-500">
                      {t('finance:expensesReports.reports.billing.totalBilled')}
                    </p>
                    <p className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                      {formatPaiseToInr(
                        billingReportQuery.data.summary.totalBilledPaise
                      )}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <p className="text-[11px] text-slate-500">
                      {t('finance:expensesReports.reports.billing.collectedApplied')}
                    </p>
                    <p className="mt-1 font-mono text-lg font-bold text-emerald-700 tabular-nums">
                      {formatPaiseToInr(
                        billingReportQuery.data.summary.totalAllocatedPaise
                      )}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <p className="text-[11px] text-slate-500">
                      {t('finance:expensesReports.reports.billing.remainingDue')}
                    </p>
                    <p className="mt-1 font-mono text-lg font-bold text-red-700 tabular-nums">
                      {formatPaiseToInr(
                        billingReportQuery.data.summary.totalRemainingPaise
                      )}
                    </p>
                  </div>
                </div>

                {billingReportQuery.data.fulfilmentBreakdown &&
                  (billingReportQuery.data.fulfilmentBreakdown
                    .storePickupSubtotalPaise > 0 ||
                    billingReportQuery.data.fulfilmentBreakdown
                      .storePickupInvoicesCount > 0 ||
                    billingReportQuery.data.fulfilmentBreakdown
                      .mixedInvoicesCount > 0) && (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                      <p className="text-[11px] text-slate-500">
                        {t(
                          'finance:expensesReports.reports.billing.homeDeliverySubtotal'
                        )}
                      </p>
                      <p className="mt-1 font-mono text-base font-bold text-slate-900 tabular-nums">
                        {formatPaiseToInr(
                          billingReportQuery.data.fulfilmentBreakdown
                            .homeDeliverySubtotalPaise
                        )}
                      </p>
                      <p className="text-[11px] text-slate-500 tabular-nums">
                        {t(
                          'finance:expensesReports.reports.billing.invoicesCountSub',
                          {
                            count:
                              billingReportQuery.data.fulfilmentBreakdown
                                .homeDeliveryInvoicesCount,
                          }
                        )}
                      </p>
                    </div>
                    <div className="rounded-xl border border-teal-200 bg-teal-50/40 p-3.5">
                      <p className="text-[11px] text-slate-600">
                        {t(
                          'finance:expensesReports.reports.billing.storePickupSubtotal'
                        )}
                      </p>
                      <p className="mt-1 font-mono text-base font-bold text-teal-800 tabular-nums">
                        {formatPaiseToInr(
                          billingReportQuery.data.fulfilmentBreakdown
                            .storePickupSubtotalPaise
                        )}
                      </p>
                      <p className="text-[11px] text-slate-600 tabular-nums">
                        {t(
                          'finance:expensesReports.reports.billing.pickupMixedCountSub',
                          {
                            pickup:
                              billingReportQuery.data.fulfilmentBreakdown
                                .storePickupInvoicesCount,
                            mixed:
                              billingReportQuery.data.fulfilmentBreakdown
                                .mixedInvoicesCount,
                          }
                        )}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                      <p className="text-[11px] text-slate-500">
                        {t(
                          'finance:expensesReports.reports.billing.mixedInvoices'
                        )}
                      </p>
                      <p className="mt-1 font-mono text-base font-bold text-slate-900 tabular-nums">
                        {billingReportQuery.data.fulfilmentBreakdown
                          .mixedInvoicesCount}
                      </p>
                    </div>
                  </div>
                )}

                {billingReportQuery.data.items.length === 0 ? (
                  <EmptyState
                    title={t('finance:expensesReports.reports.billing.emptyTitle', {
                      month: billingReportQuery.data.billingMonth,
                    })}
                    description={t(
                      'finance:expensesReports.reports.billing.emptyDescription'
                    )}
                  />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                      <thead className="bg-slate-50 text-slate-600">
                        <tr>
                          <th className="px-3 py-2 font-semibold">
                            {t('finance:expensesReports.reports.billing.table.billNumber')}
                          </th>
                          <th className="px-3 py-2 font-semibold">
                            {t('finance:expensesReports.reports.billing.table.customer')}
                          </th>
                          <th className="px-3 py-2 font-semibold">
                            {t('finance:expensesReports.reports.billing.table.fulfilment')}
                          </th>
                          <th className="px-3 py-2 font-semibold text-right">
                            {t('finance:expensesReports.reports.billing.table.total')}
                          </th>
                          <th className="px-3 py-2 font-semibold text-right">
                            {t('finance:expensesReports.reports.billing.table.remaining')}
                          </th>
                          <th className="px-3 py-2 font-semibold">
                            {t('finance:expensesReports.reports.billing.table.status')}
                          </th>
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
                          const composition =
                            inv.fulfilmentComposition ?? 'HOME_DELIVERY';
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
                                {inv.customerSnapshot?.fullName ??
                                  t('finance:expensesReports.reports.customerFallback')}
                              </td>
                              <td className="px-3 py-2 text-[11px] text-slate-700">
                                <div>
                                  {t(
                                    `finance:expensesReports.reports.fulfilmentModes.${composition}`,
                                    { defaultValue: composition }
                                  )}
                                </div>
                                {(inv.storePickupItemCount ?? 0) > 0 && (
                                  <div className="font-mono text-[10px] text-slate-500 tabular-nums">
                                    {inv.homeDeliveryItemCount ?? 0}H /{' '}
                                    {inv.storePickupItemCount ?? 0}P
                                  </div>
                                )}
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
                                  ? t('finance:invoices.invoiceStatus.VOIDED')
                                  : t(
                                      `finance:invoices.paymentStatus.${resolvedPaymentStatus}`,
                                      {
                                        defaultValue: resolvedPaymentStatus.replace(
                                          /_/g,
                                          ' '
                                        ),
                                      }
                                    )}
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

        {/* 1B. Fulfilment & Operations Report */}
        {tab === 'fulfilment-operations' && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  {t('finance:expensesReports.reports.operations.heading')}
                </h2>
                <p className="text-xs text-slate-600">
                  {t('finance:expensesReports.reports.operations.subtitle')}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <input
                  type="date"
                  aria-label={t('finance:expensesReports.expenses.page.filters.fromDateAria')}
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="min-h-[38px] rounded-xl border border-slate-300 px-3 font-mono text-xs bg-white"
                />
                <input
                  type="date"
                  aria-label={t('finance:expensesReports.expenses.page.filters.toDateAria')}
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="min-h-[38px] rounded-xl border border-slate-300 px-3 font-mono text-xs bg-white"
                />
                <select
                  aria-label={t('finance:expensesReports.reports.fulfilmentFilterAria')}
                  value={opsFulfilmentMode}
                  onChange={(e) =>
                    setOpsFulfilmentMode(
                      e.target.value as ReportFulfilmentModeFilter
                    )
                  }
                  className="min-h-[38px] rounded-xl border border-slate-300 px-3 text-xs font-medium bg-white"
                >
                  <option value="ALL">
                    {t('finance:expensesReports.reports.fulfilmentModes.ALL')}
                  </option>
                  <option value="HOME_DELIVERY">
                    {t('finance:expensesReports.reports.fulfilmentModes.HOME_DELIVERY')}
                  </option>
                  <option value="STORE_PICKUP">
                    {t('finance:expensesReports.reports.fulfilmentModes.STORE_PICKUP')}
                  </option>
                </select>
                <select
                  aria-label={t('finance:expensesReports.reports.operations.shiftFilterAria')}
                  value={opsShift}
                  onChange={(e) =>
                    setOpsShift(e.target.value as 'ALL' | 'MORNING' | 'EVENING')
                  }
                  className="min-h-[38px] rounded-xl border border-slate-300 px-3 text-xs font-medium bg-white"
                >
                  <option value="ALL">
                    {t('finance:expensesReports.reports.operations.shifts.ALL')}
                  </option>
                  <option value="MORNING">
                    {t('finance:expensesReports.reports.operations.shifts.MORNING')}
                  </option>
                  <option value="EVENING">
                    {t('finance:expensesReports.reports.operations.shifts.EVENING')}
                  </option>
                </select>
                <input
                  type="search"
                  value={opsSearch}
                  onChange={(e) => setOpsSearch(e.target.value)}
                  placeholder={t(
                    'finance:expensesReports.reports.operations.searchPlaceholder'
                  )}
                  className="min-h-[38px] rounded-xl border border-slate-300 px-3 text-xs bg-white"
                />
                <button
                  type="button"
                  onClick={() =>
                    void financeApi.exportFulfilmentOperationsCsv({
                      fromDate,
                      toDate,
                      fulfilmentMode: opsFulfilmentMode,
                      shift: opsShift,
                      search: opsSearch.trim() || undefined,
                    })
                  }
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                >
                  <Download className="h-4 w-4" />
                  <span>{t('finance:expensesReports.reports.exportCsv')}</span>
                </button>
              </div>
            </div>

            {opsReportQuery.isLoading && (
              <LoadingState
                label={t('finance:expensesReports.reports.operations.loading')}
              />
            )}

            {opsReportQuery.isError && (
              <ReportErrorAlert
                error={opsReportQuery.error}
                fallbackMessage={t(
                  'finance:expensesReports.reports.operations.loadError'
                )}
                onRetry={() => void opsReportQuery.refetch()}
              />
            )}

            {opsReportQuery.data && (
              <div className="space-y-6">
                {/* Operational & Supply Value KPIs */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <p className="text-[11px] text-slate-500">
                      {t('finance:expensesReports.reports.operations.homeSummaryCard')}
                    </p>
                    <p className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                      {opsReportQuery.data.summary.homeDeliveryDeliveredCount} /{' '}
                      {opsReportQuery.data.summary.homeDeliveryScheduledCount}
                    </p>
                    <p className="text-[11px] text-slate-500 tabular-nums">
                      {t('finance:expensesReports.reports.operations.homeSummarySub', {
                        pending: opsReportQuery.data.summary.homeDeliveryPendingCount,
                        notDeliv:
                          opsReportQuery.data.summary.homeDeliveryNotDeliveredCount,
                      })}
                    </p>
                  </div>
                  <div className="rounded-xl bg-teal-50/50 p-3.5">
                    <p className="text-[11px] text-slate-600">
                      {t('finance:expensesReports.reports.operations.pickupSummaryCard')}
                    </p>
                    <p className="mt-1 font-mono text-lg font-bold text-teal-800 tabular-nums">
                      {opsReportQuery.data.summary.pickupCollectedCount +
                        opsReportQuery.data.summary.pickupPartiallyCollectedCount}{' '}
                      / {opsReportQuery.data.summary.pickupScheduledCount}
                    </p>
                    <p className="text-[11px] text-slate-600 tabular-nums">
                      {t('finance:expensesReports.reports.operations.pickupSummarySub', {
                        partial:
                          opsReportQuery.data.summary.pickupPartiallyCollectedCount,
                        pending: opsReportQuery.data.summary.pickupPendingCount,
                        notColl: opsReportQuery.data.summary.pickupNotCollectedCount,
                      })}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <p className="text-[11px] text-slate-500">
                      {t('finance:expensesReports.reports.operations.supplyValueCard')}
                    </p>
                    <p className="mt-1 font-mono text-lg font-bold text-emerald-700 tabular-nums">
                      {formatPaiseToInr(
                        opsReportQuery.data.summary.combinedMilkSupplyValuePaise
                      )}
                    </p>
                    <p className="text-[11px] text-slate-500 tabular-nums">
                      {t('finance:expensesReports.reports.operations.supplyValueSub', {
                        home: formatPaiseToInr(
                          opsReportQuery.data.summary.homeDeliverySupplyValuePaise
                        ),
                        pickup: formatPaiseToInr(
                          opsReportQuery.data.summary.storePickupSupplyValuePaise
                        ),
                      })}
                    </p>
                  </div>
                  <div className="rounded-xl bg-amber-50/50 p-3.5">
                    <p className="text-[11px] text-slate-600">
                      {t('finance:expensesReports.reports.operations.subsModeCard')}
                    </p>
                    <p className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                      {
                        opsReportQuery.data.subscriptionModes.totals
                          .totalActiveOrPaused
                      }
                    </p>
                    <p className="text-[11px] text-slate-600 tabular-nums">
                      {t('finance:expensesReports.reports.operations.subsModeSub', {
                        home:
                          opsReportQuery.data.subscriptionModes.totals
                            .homeDeliveryCount,
                        pickup:
                          opsReportQuery.data.subscriptionModes.totals
                            .storePickupCount,
                        hybrid:
                          opsReportQuery.data.subscriptionModes.totals.hybridCount,
                      })}
                    </p>
                  </div>
                </div>

                {/* Product Consumption Breakdown */}
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold text-slate-900">
                    {t(
                      'finance:expensesReports.reports.operations.productConsumptionTitle'
                    )}
                  </h3>
                  {opsReportQuery.data.productConsumption.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      {t('finance:expensesReports.reports.operations.noRecords')}
                    </p>
                  ) : (
                    <div className="overflow-x-auto rounded-xl border border-slate-200">
                      <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                        <thead className="bg-slate-50 text-slate-600">
                          <tr>
                            <th className="px-3 py-2 font-semibold">
                              {t(
                                'finance:expensesReports.reports.operations.cols.product'
                              )}
                            </th>
                            <th className="px-3 py-2 font-semibold">
                              {t(
                                'finance:expensesReports.reports.operations.cols.scheduled'
                              )}
                            </th>
                            <th className="px-3 py-2 font-semibold">
                              {t(
                                'finance:expensesReports.reports.operations.cols.homeDelivered'
                              )}
                            </th>
                            <th className="px-3 py-2 font-semibold">
                              {t(
                                'finance:expensesReports.reports.operations.cols.pickupCollected'
                              )}
                            </th>
                            <th className="px-3 py-2 font-semibold">
                              {t(
                                'finance:expensesReports.reports.operations.cols.combinedActual'
                              )}
                            </th>
                            <th className="px-3 py-2 font-semibold">
                              {t(
                                'finance:expensesReports.reports.operations.cols.extraIncluded'
                              )}
                            </th>
                            <th className="px-3 py-2 font-semibold">
                              {t(
                                'finance:expensesReports.reports.operations.cols.uncollectedCancelled'
                              )}
                            </th>
                            <th className="px-3 py-2 font-semibold text-right">
                              {t(
                                'finance:expensesReports.reports.operations.cols.supplyValue'
                              )}
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {opsReportQuery.data.productConsumption.map((p) => (
                            <tr key={p.productId}>
                              <td className="px-3 py-2 font-medium text-slate-900">
                                {p.productName}
                              </td>
                              <td className="px-3 py-2 font-mono tabular-nums">
                                {formatQuantityWithUnit(
                                  p.scheduledQuantityBase,
                                  p.baseUnit,
                                  p.displayUnit
                                )}
                              </td>
                              <td className="px-3 py-2 font-mono tabular-nums">
                                {formatQuantityWithUnit(
                                  p.homeDeliveredQuantityBase,
                                  p.baseUnit,
                                  p.displayUnit
                                )}
                              </td>
                              <td className="px-3 py-2 font-mono tabular-nums">
                                {formatQuantityWithUnit(
                                  p.pickupCollectedQuantityBase,
                                  p.baseUnit,
                                  p.displayUnit
                                )}
                              </td>
                              <td className="px-3 py-2 font-mono font-semibold text-emerald-800 tabular-nums">
                                {formatQuantityWithUnit(
                                  p.combinedActualQuantityBase,
                                  p.baseUnit,
                                  p.displayUnit
                                )}
                              </td>
                              <td className="px-3 py-2 font-mono tabular-nums">
                                {p.extraIncludedQuantityBase > 0
                                  ? formatQuantityWithUnit(
                                      p.extraIncludedQuantityBase,
                                      p.baseUnit,
                                      p.displayUnit
                                    )
                                  : '—'}
                              </td>
                              <td className="px-3 py-2 font-mono text-[11px] tabular-nums">
                                {formatQuantityWithUnit(
                                  p.notDeliveredQuantityBase +
                                    p.notCollectedQuantityBase,
                                  p.baseUnit,
                                  p.displayUnit
                                )}{' '}
                                /{' '}
                                {formatQuantityWithUnit(
                                  p.cancelledQuantityBase,
                                  p.baseUnit,
                                  p.displayUnit
                                )}
                              </td>
                              <td className="px-3 py-2 text-right font-mono font-semibold tabular-nums">
                                {formatPaiseToInr(p.supplyValuePaise)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Daily Operations Series */}
                {opsReportQuery.data.dailySeries.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-sm font-semibold text-slate-900">
                      {t(
                        'finance:expensesReports.reports.operations.dailySeriesTitle'
                      )}
                    </h3>
                    <div className="overflow-x-auto rounded-xl border border-slate-200">
                      <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                        <thead className="bg-slate-50 text-slate-600">
                          <tr>
                            <th className="px-3 py-2 font-semibold">
                              {t('finance:expensesReports.reports.operations.cols.date')}
                            </th>
                            <th className="px-3 py-2 font-semibold">
                              {t(
                                'finance:expensesReports.reports.operations.cols.homeCounts'
                              )}
                            </th>
                            <th className="px-3 py-2 font-semibold">
                              {t(
                                'finance:expensesReports.reports.operations.cols.pickupCounts'
                              )}
                            </th>
                            <th className="px-3 py-2 font-semibold">
                              {t(
                                'finance:expensesReports.reports.operations.cols.pendingExcCanc'
                              )}
                            </th>
                            <th className="px-3 py-2 font-semibold text-right">
                              {t(
                                'finance:expensesReports.reports.operations.cols.supplyValue'
                              )}
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {opsReportQuery.data.dailySeries.map((day) => (
                            <tr key={day.date}>
                              <td className="px-3 py-2 font-mono">{day.date}</td>
                              <td className="px-3 py-2 font-mono tabular-nums">
                                {day.homeDeliveryDeliveredCount} /{' '}
                                {day.homeDeliveryScheduledCount}
                              </td>
                              <td className="px-3 py-2 font-mono tabular-nums">
                                {day.pickupCollectedCount +
                                  day.pickupPartiallyCollectedCount}{' '}
                                / {day.pickupScheduledCount} (
                                {day.pickupPartiallyCollectedCount})
                              </td>
                              <td className="px-3 py-2 font-mono tabular-nums">
                                {day.pendingCount} /{' '}
                                {day.notCollectedOrDeliveredCount} /{' '}
                                {day.cancelledCount}
                              </td>
                              <td className="px-3 py-2 text-right font-mono font-semibold tabular-nums">
                                {formatPaiseToInr(day.supplyValuePaise)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Employee Delivery & Pickup Activity (Non-Financial) */}
                {opsReportQuery.data.employeeActivity.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-sm font-semibold text-slate-900">
                      {t(
                        'finance:expensesReports.reports.operations.employeeActivityTitle'
                      )}
                    </h3>
                    <div className="overflow-x-auto rounded-xl border border-slate-200">
                      <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                        <thead className="bg-slate-50 text-slate-600">
                          <tr>
                            <th className="px-3 py-2 font-semibold">
                              {t(
                                'finance:expensesReports.reports.operations.cols.staff'
                              )}
                            </th>
                            <th className="px-3 py-2 font-semibold">
                              {t(
                                'finance:expensesReports.reports.operations.cols.responsibility'
                              )}
                            </th>
                            <th className="px-3 py-2 font-semibold">
                              {t(
                                'finance:expensesReports.reports.operations.cols.homeActivity'
                              )}
                            </th>
                            <th className="px-3 py-2 font-semibold">
                              {t(
                                'finance:expensesReports.reports.operations.cols.pickupActivity'
                              )}
                            </th>
                            <th className="px-3 py-2 font-semibold text-right">
                              {t(
                                'finance:expensesReports.reports.operations.cols.totalActions'
                              )}
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {opsReportQuery.data.employeeActivity.map((emp) => (
                            <tr key={emp.userId}>
                              <td className="px-3 py-2">
                                <span className="font-medium text-slate-900">
                                  {emp.fullName}
                                </span>{' '}
                                <span className="font-mono text-[11px] text-slate-500">
                                  ({emp.employeeCode})
                                </span>
                              </td>
                              <td className="px-3 py-2 text-[11px] text-slate-700">
                                {emp.operationalResponsibility.replace(/_/g, ' ')}
                              </td>
                              <td className="px-3 py-2 font-mono tabular-nums">
                                {emp.homeDeliveryCompletedCount} deliv ·{' '}
                                {emp.homeDeliveryNotDeliveredCount} exc
                              </td>
                              <td className="px-3 py-2 font-mono tabular-nums">
                                {emp.pickupCollectedCount} coll ·{' '}
                                {emp.pickupPartiallyCollectedCount} part ·{' '}
                                {emp.pickupNotCollectedCount} missed
                              </td>
                              <td className="px-3 py-2 text-right font-mono font-semibold tabular-nums">
                                {emp.totalActionsCount}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Pending & Uncollected Quantities */}
                {opsReportQuery.data.pendingAndUncollected.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-sm font-semibold text-slate-900">
                      {t(
                        'finance:expensesReports.reports.operations.pendingUncollectedTitle'
                      )}
                    </h3>
                    <div className="overflow-x-auto rounded-xl border border-slate-200">
                      <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                        <thead className="bg-slate-50 text-slate-600">
                          <tr>
                            <th className="px-3 py-2 font-semibold">
                              {t(
                                'finance:expensesReports.reports.unbilled.table.dateShift'
                              )}
                            </th>
                            <th className="px-3 py-2 font-semibold">
                              {t(
                                'finance:expensesReports.reports.unbilled.table.customer'
                              )}
                            </th>
                            <th className="px-3 py-2 font-semibold">
                              {t(
                                'finance:expensesReports.reports.unbilled.table.product'
                              )}
                            </th>
                            <th className="px-3 py-2 font-semibold">
                              {t(
                                'finance:expensesReports.reports.billing.table.fulfilment'
                              )}
                            </th>
                            <th className="px-3 py-2 font-semibold">
                              {t(
                                'finance:expensesReports.reports.billing.table.status'
                              )}
                            </th>
                            <th className="px-3 py-2 font-semibold text-right">
                              {t(
                                'finance:expensesReports.reports.operations.cols.pendingQty'
                              )}
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {opsReportQuery.data.pendingAndUncollected
                            .slice(0, 100)
                            .map((row) => (
                              <tr key={row.itemId}>
                                <td className="px-3 py-2 font-mono">
                                  {row.deliveryDate} ·{' '}
                                  {t(`common:shifts.${row.deliveryShift}`, {
                                    defaultValue: row.deliveryShift,
                                  })}
                                </td>
                                <td className="px-3 py-2">
                                  {row.customerName}{' '}
                                  <span className="font-mono text-[11px] text-slate-500">
                                    ({row.customerCode})
                                  </span>
                                </td>
                                <td className="px-3 py-2">{row.productName}</td>
                                <td className="px-3 py-2 text-[11px]">
                                  {t(
                                    `finance:expensesReports.reports.fulfilmentModes.${row.fulfilmentMode}`,
                                    { defaultValue: row.fulfilmentMode }
                                  )}
                                </td>
                                <td className="px-3 py-2 font-mono text-[11px]">
                                  {row.pickupStatus ?? row.status}
                                </td>
                                <td className="px-3 py-2 text-right font-mono font-semibold tabular-nums">
                                  {formatQuantityWithUnit(
                                    row.uncollectedOrPendingQuantityBase,
                                    row.baseUnit,
                                    row.displayUnit
                                  )}
                                </td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Customer Subscriptions by Fulfilment Mode */}
                {opsReportQuery.data.subscriptionModes.items.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-sm font-semibold text-slate-900">
                      {t(
                        'finance:expensesReports.reports.operations.subscriptionModesTitle'
                      )}
                    </h3>
                    <div className="overflow-x-auto rounded-xl border border-slate-200">
                      <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                        <thead className="bg-slate-50 text-slate-600">
                          <tr>
                            <th className="px-3 py-2 font-semibold">
                              {t(
                                'finance:expensesReports.reports.unbilled.table.customer'
                              )}
                            </th>
                            <th className="px-3 py-2 font-semibold">
                              {t(
                                'finance:expensesReports.reports.unbilled.table.product'
                              )}
                            </th>
                            <th className="px-3 py-2 font-semibold">
                              {t(
                                'finance:expensesReports.reports.operations.cols.qtyShift'
                              )}
                            </th>
                            <th className="px-3 py-2 font-semibold">
                              {t(
                                'finance:expensesReports.reports.billing.table.fulfilment'
                              )}
                            </th>
                            <th className="px-3 py-2 font-semibold">
                              {t(
                                'finance:expensesReports.reports.billing.table.status'
                              )}
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {opsReportQuery.data.subscriptionModes.items
                            .slice(0, 100)
                            .map((sub) => (
                              <tr key={sub.subscriptionId}>
                                <td className="px-3 py-2">
                                  {sub.customerName}{' '}
                                  <span className="font-mono text-[11px] text-slate-500">
                                    ({sub.customerCode})
                                  </span>
                                </td>
                                <td className="px-3 py-2">{sub.productName}</td>
                                <td className="px-3 py-2 font-mono tabular-nums">
                                  {formatQuantityWithUnit(
                                    sub.quantityBase,
                                    sub.baseUnit,
                                    sub.displayUnit
                                  )}{' '}
                                  ·{' '}
                                  {t(`common:shifts.${sub.deliveryShift}`, {
                                    defaultValue: sub.deliveryShift,
                                  })}
                                </td>
                                <td className="px-3 py-2 font-mono text-[11px]">
                                  {sub.fulfilmentMode}
                                  {sub.hybridDefaultMode
                                    ? ` (${sub.hybridDefaultMode})`
                                    : ''}
                                </td>
                                <td className="px-3 py-2 font-mono text-[11px]">
                                  {sub.status}
                                </td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {/* 2. Outstanding Dues & Aging */}
        {tab === 'outstanding-dues' && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  {t('finance:expensesReports.reports.dues.heading')}
                </h2>
                <p className="text-xs text-slate-600">
                  {t('finance:expensesReports.reports.dues.subtitle')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void financeApi.exportOutstandingDuesCsv()}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                <Download className="h-4 w-4" />
                <span>{t('finance:expensesReports.reports.exportCsv')}</span>
              </button>
            </div>

            {duesQuery.isLoading && (
              <LoadingState label={t('finance:expensesReports.reports.dues.loading')} />
            )}

            {duesQuery.isError && (
              <ReportErrorAlert
                error={duesQuery.error}
                fallbackMessage={t('finance:expensesReports.reports.dues.loadError')}
                onRetry={() => void duesQuery.refetch()}
              />
            )}

            {duesQuery.data && (
              <>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-[11px] text-slate-500">
                      {t('finance:expensesReports.reports.dues.aging.openingDues')}
                    </p>
                    <p className="mt-1 font-mono text-sm font-bold text-slate-900 tabular-nums">
                      {formatPaiseToInr(duesQuery.data.aging.openingDuesPaise)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-[11px] text-slate-500">
                      {t('finance:expensesReports.reports.dues.aging.notYetDue')}
                    </p>
                    <p className="mt-1 font-mono text-sm font-bold text-slate-900 tabular-nums">
                      {formatPaiseToInr(duesQuery.data.aging.notYetDuePaise)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-[11px] text-slate-500">
                      {t('finance:expensesReports.reports.dues.aging.overdue1to30')}
                    </p>
                    <p className="mt-1 font-mono text-sm font-bold text-amber-800 tabular-nums">
                      {formatPaiseToInr(duesQuery.data.aging.overdue1to30Paise)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-[11px] text-slate-500">
                      {t('finance:expensesReports.reports.dues.aging.overdue31to60')}
                    </p>
                    <p className="mt-1 font-mono text-sm font-bold text-amber-900 tabular-nums">
                      {formatPaiseToInr(duesQuery.data.aging.overdue31to60Paise)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-[11px] text-slate-500">
                      {t('finance:expensesReports.reports.dues.aging.overdue61to90')}
                    </p>
                    <p className="mt-1 font-mono text-sm font-bold text-red-700 tabular-nums">
                      {formatPaiseToInr(duesQuery.data.aging.overdue61to90Paise)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-[11px] text-slate-500">
                      {t('finance:expensesReports.reports.dues.aging.overdueOver90')}
                    </p>
                    <p className="mt-1 font-mono text-sm font-bold text-red-800 tabular-nums">
                      {formatPaiseToInr(duesQuery.data.aging.overdueOver90Paise)}
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                    <thead className="bg-slate-50 text-slate-600">
                      <tr>
                        <th className="px-3 py-2 font-semibold">
                          {t('finance:expensesReports.reports.dues.table.customer')}
                        </th>
                        <th className="px-3 py-2 font-semibold text-right">
                          {t('finance:expensesReports.reports.dues.table.openingDue')}
                        </th>
                        <th className="px-3 py-2 font-semibold text-right">
                          {t('finance:expensesReports.reports.dues.table.notYetDue')}
                        </th>
                        <th className="px-3 py-2 font-semibold text-right">
                          {t('finance:expensesReports.reports.dues.table.overdue')}
                        </th>
                        <th className="px-3 py-2 font-semibold text-right">
                          {t('finance:expensesReports.reports.dues.table.netDue')}
                        </th>
                        <th className="px-3 py-2 font-semibold text-right">
                          {t('finance:expensesReports.reports.dues.table.action')}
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
                              ? ` ${t('finance:expensesReports.reports.dues.daysShort', {
                                  days: row.maxDaysOverdue,
                                })}`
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
                                <span>
                                  {t('finance:expensesReports.reports.dues.statement')}
                                </span>
                              </button>
                              {row.netBalancePaise > 0 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setWhatsappTarget({
                                      type: 'OUTSTANDING_REMINDER',
                                      customerId: row.customerId,
                                      titleHint: t(
                                        'finance:expensesReports.reports.dues.reminderHint',
                                        { name: row.fullName }
                                      ),
                                    })
                                  }
                                  className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap cursor-pointer"
                                >
                                  <MessageCircle
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                  <span>
                                    {t('finance:expensesReports.reports.dues.remind')}
                                  </span>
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
                {t('finance:expensesReports.reports.collections.heading')}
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
              <LoadingState
                label={t('finance:expensesReports.reports.collections.loading')}
              />
            )}

            {collectionsQuery.isError && (
              <ReportErrorAlert
                error={collectionsQuery.error}
                fallbackMessage={t(
                  'finance:expensesReports.reports.collections.loadError'
                )}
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
                    <p className="text-[11px] text-slate-500">
                      {t('finance:expensesReports.reports.collections.totalCollected')}
                    </p>
                    <p className="mt-1 font-mono text-lg font-bold text-emerald-700 tabular-nums">
                      {formatPaiseToInr(
                        collectionsQuery.data.summary.totalCollectedPaise
                      )}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <p className="text-[11px] text-slate-500">
                      {t('finance:expensesReports.reports.collections.previousDues')}
                    </p>
                    <p className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                      {formatPaiseToInr(
                        collectionsQuery.data.summary.previousMonthDuesCollectedPaise
                      )}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <p className="text-[11px] text-slate-500">
                      {t('finance:expensesReports.reports.collections.currentDues')}
                    </p>
                    <p className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                      {formatPaiseToInr(
                        collectionsQuery.data.summary.currentPeriodDuesCollectedPaise
                      )}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <p className="text-[11px] text-slate-500">
                      {t(
                        'finance:expensesReports.reports.collections.advanceUnapplied'
                      )}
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
                        {t(
                          'finance:expensesReports.reports.collections.receiptsCount',
                          { count: m.count }
                        )}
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
                  {t('finance:expensesReports.reports.advances.heading')}
                </h2>
                <p className="text-xs text-slate-600">
                  {t('finance:expensesReports.reports.advances.subtitle')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void financeApi.exportAdvancesCsv()}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                <Download className="h-4 w-4" />
                <span>{t('finance:expensesReports.reports.exportCsv')}</span>
              </button>
            </div>

            {advancesQuery.isLoading && (
              <LoadingState
                label={t('finance:expensesReports.reports.advances.loading')}
              />
            )}

            {advancesQuery.isError && (
              <ReportErrorAlert
                error={advancesQuery.error}
                fallbackMessage={t(
                  'finance:expensesReports.reports.advances.loadError'
                )}
                onRetry={() => void advancesQuery.refetch()}
              />
            )}

            {advancesQuery.data && (
              <>
                <div className="rounded-xl bg-slate-50 p-3.5 text-xs">
                  <span className="text-slate-600">
                    {t('finance:expensesReports.reports.advances.totalLiability')}{' '}
                  </span>
                  <span className="font-mono text-base font-bold text-emerald-700 tabular-nums">
                    {formatPaiseToInr(advancesQuery.data.totalAdvanceBalancePaise)}
                  </span>
                  <span className="text-slate-500 ml-2 tabular-nums">
                    {t('finance:expensesReports.reports.advances.customersCount', {
                      count: advancesQuery.data.customersCount,
                    })}
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                    <thead className="bg-slate-50 text-slate-600">
                      <tr>
                        <th className="px-3 py-2 font-semibold">
                          {t('finance:expensesReports.reports.advances.table.customer')}
                        </th>
                        <th className="px-3 py-2 font-semibold text-right">
                          {t(
                            'finance:expensesReports.reports.advances.table.unappliedAdvance'
                          )}
                        </th>
                        <th className="px-3 py-2 font-semibold">
                          {t('finance:expensesReports.reports.advances.table.sources')}
                        </th>
                        <th className="px-3 py-2 font-semibold text-right">
                          {t('finance:expensesReports.reports.advances.table.action')}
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
                                  `${cs.label}${
                                    cs.isRefundable === false
                                      ? t(
                                          'finance:expensesReports.reports.advances.promoTag'
                                        )
                                      : ''
                                  }: ${formatPaiseToInr(cs.availableAmountPaise)}`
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
                                <span>
                                  {t(
                                    'finance:expensesReports.reports.advances.statement'
                                  )}
                                </span>
                              </button>
                              {row.unappliedAdvancePaise > 0 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setWhatsappTarget({
                                      type: 'ADVANCE_BALANCE',
                                      customerId: row.customerId,
                                      titleHint: t(
                                        'finance:expensesReports.reports.advances.advanceHint',
                                        { name: row.fullName }
                                      ),
                                    })
                                  }
                                  className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap cursor-pointer"
                                >
                                  <MessageCircle
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                  <span>
                                    {t(
                                      'finance:expensesReports.reports.advances.notify'
                                    )}
                                  </span>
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
                {t('finance:expensesReports.reports.expensesSummary.heading')}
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
              <LoadingState
                label={t(
                  'finance:expensesReports.reports.expensesSummary.loading'
                )}
              />
            )}

            {expensesReportQuery.isError && (
              <ReportErrorAlert
                error={expensesReportQuery.error}
                fallbackMessage={t(
                  'finance:expensesReports.reports.expensesSummary.loadError'
                )}
                onRetry={() => void expensesReportQuery.refetch()}
              />
            )}

            {expensesReportQuery.data && (
              <>
                <div className="rounded-xl bg-slate-50 p-3.5 text-xs">
                  <span className="text-slate-600">
                    {t(
                      'finance:expensesReports.reports.expensesSummary.totalPosted'
                    )}{' '}
                  </span>
                  <span className="font-mono text-base font-bold text-slate-900 tabular-nums">
                    {formatPaiseToInr(
                      expensesReportQuery.data.summary.totalExpensesPaise
                    )}
                  </span>
                  <span className="text-slate-500 ml-2 tabular-nums">
                    {t(
                      'finance:expensesReports.reports.expensesSummary.entriesCount',
                      { count: expensesReportQuery.data.summary.expensesCount }
                    )}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-slate-200 p-4 space-y-2 text-xs">
                    <h3 className="font-semibold text-slate-900">
                      {t(
                        'finance:expensesReports.reports.expensesSummary.byCategory'
                      )}
                    </h3>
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
                      {t(
                        'finance:expensesReports.reports.expensesSummary.byMethod'
                      )}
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
                {t('finance:expensesReports.reports.cashMovement.heading')}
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
                  <span>{t('finance:expensesReports.reports.exportCsv')}</span>
                </button>
              </div>
            </div>

            {cashQuery.isLoading && (
              <LoadingState
                label={t('finance:expensesReports.reports.cashMovement.loading')}
              />
            )}

            {cashQuery.isError && (
              <ReportErrorAlert
                error={cashQuery.error}
                fallbackMessage={t(
                  'finance:expensesReports.reports.cashMovement.loadError'
                )}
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
                    <p className="text-[11px] text-slate-500">
                      {t(
                        'finance:expensesReports.reports.cashMovement.totalInflow'
                      )}
                    </p>
                    <p className="mt-1 font-mono text-lg font-bold text-emerald-700 tabular-nums">
                      {formatPaiseToInr(cashQuery.data.summary.totalInflowPaise)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <p className="text-[11px] text-slate-500">
                      {t(
                        'finance:expensesReports.reports.cashMovement.expensesOutflow'
                      )}
                    </p>
                    <p className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                      {formatPaiseToInr(
                        cashQuery.data.summary.totalExpensesOutflowPaise
                      )}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <p className="text-[11px] text-slate-500">
                      {t(
                        'finance:expensesReports.reports.cashMovement.refundsOutflow'
                      )}
                    </p>
                    <p className="mt-1 font-mono text-lg font-bold text-amber-800 tabular-nums">
                      {formatPaiseToInr(
                        cashQuery.data.summary.totalRefundsOutflowPaise
                      )}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <p className="text-[11px] text-slate-500">
                      {t(
                        'finance:expensesReports.reports.cashMovement.netMovement'
                      )}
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
                        <th className="px-3 py-2 font-semibold">
                          {t(
                            'finance:expensesReports.reports.cashMovement.table.paymentMode'
                          )}
                        </th>
                        <th className="px-3 py-2 font-semibold text-right">
                          {t(
                            'finance:expensesReports.reports.cashMovement.table.inflow'
                          )}
                        </th>
                        <th className="px-3 py-2 font-semibold text-right">
                          {t(
                            'finance:expensesReports.reports.cashMovement.table.outflow'
                          )}
                        </th>
                        <th className="px-3 py-2 font-semibold text-right">
                          {t(
                            'finance:expensesReports.reports.cashMovement.table.net'
                          )}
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

        {/* 7. Unbilled Deliveries & Pickups */}
        {tab === 'unbilled' && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-slate-900">
                {t('finance:expensesReports.reports.unbilled.heading')}
              </h2>
              <div className="flex flex-wrap gap-2">
                <select
                  aria-label={t(
                    'finance:expensesReports.reports.fulfilmentFilterAria'
                  )}
                  value={unbilledFulfilmentMode}
                  onChange={(e) =>
                    setUnbilledFulfilmentMode(
                      e.target.value as ReportFulfilmentModeFilter
                    )
                  }
                  className="min-h-[38px] rounded-xl border border-slate-300 px-3 text-xs font-medium bg-white"
                >
                  <option value="ALL">
                    {t('finance:expensesReports.reports.fulfilmentModes.ALL')}
                  </option>
                  <option value="HOME_DELIVERY">
                    {t(
                      'finance:expensesReports.reports.fulfilmentModes.HOME_DELIVERY'
                    )}
                  </option>
                  <option value="STORE_PICKUP">
                    {t(
                      'finance:expensesReports.reports.fulfilmentModes.STORE_PICKUP'
                    )}
                  </option>
                </select>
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
                      unbilledMonth || undefined,
                      unbilledFulfilmentMode
                    )
                  }
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                >
                  <Download className="h-4 w-4" />
                  <span>{t('finance:expensesReports.reports.exportCsv')}</span>
                </button>
              </div>
            </div>

            {unbilledQuery.isLoading && (
              <LoadingState
                label={t('finance:expensesReports.reports.unbilled.loading')}
              />
            )}

            {unbilledQuery.isError && (
              <ReportErrorAlert
                error={unbilledQuery.error}
                fallbackMessage={t(
                  'finance:expensesReports.reports.unbilled.loadError'
                )}
                onRetry={() => void unbilledQuery.refetch()}
              />
            )}

            {unbilledQuery.data && (
              <>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <p className="text-[11px] text-slate-500">
                      {t(
                        'finance:expensesReports.reports.unbilled.billableUnbilled'
                      )}
                    </p>
                    <p className="mt-1 font-mono text-lg font-bold text-teal-700 tabular-nums">
                      {formatPaiseToInr(unbilledQuery.data.summary.billablePaise)}
                    </p>
                    <p className="text-[11px] text-slate-500 tabular-nums">
                      {t(
                        'finance:expensesReports.reports.unbilled.itemsCount',
                        { count: unbilledQuery.data.summary.billableCount }
                      )}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <p className="text-[11px] text-slate-500">
                      {t(
                        'finance:expensesReports.reports.unbilled.preCutoverExcluded'
                      )}
                    </p>
                    <p className="mt-1 font-mono text-lg font-bold text-slate-700 tabular-nums">
                      {formatPaiseToInr(
                        unbilledQuery.data.summary.preCutoverPaise
                      )}
                    </p>
                    <p className="text-[11px] text-slate-500 tabular-nums">
                      {t(
                        'finance:expensesReports.reports.unbilled.itemsCount',
                        { count: unbilledQuery.data.summary.preCutoverCount }
                      )}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3.5 col-span-2 sm:col-span-1">
                    <p className="text-[11px] text-slate-500">
                      {t(
                        'finance:expensesReports.reports.unbilled.totalUnlocked'
                      )}
                    </p>
                    <p className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                      {formatPaiseToInr(
                        unbilledQuery.data.summary.totalUnbilledPaise
                      )}
                    </p>
                    {(unbilledQuery.data.summary.storePickupCount ?? 0) > 0 && (
                      <p className="text-[11px] text-slate-500 tabular-nums">
                        {t(
                          'finance:expensesReports.reports.unbilled.fulfilmentSplit',
                          {
                            home: formatPaiseToInr(
                              unbilledQuery.data.summary.homeDeliveryPaise ?? 0
                            ),
                            pickup: formatPaiseToInr(
                              unbilledQuery.data.summary.storePickupPaise ?? 0
                            ),
                          }
                        )}
                      </p>
                    )}
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                    <thead className="bg-slate-50 text-slate-600">
                      <tr>
                        <th className="px-3 py-2 font-semibold">
                          {t(
                            'finance:expensesReports.reports.unbilled.table.dateShift'
                          )}
                        </th>
                        <th className="px-3 py-2 font-semibold">
                          {t(
                            'finance:expensesReports.reports.unbilled.table.customer'
                          )}
                        </th>
                        <th className="px-3 py-2 font-semibold">
                          {t(
                            'finance:expensesReports.reports.unbilled.table.product'
                          )}
                        </th>
                        <th className="px-3 py-2 font-semibold">
                          {t(
                            'finance:expensesReports.reports.billing.table.fulfilment'
                          )}
                        </th>
                        <th className="px-3 py-2 font-semibold">
                          {t(
                            'finance:expensesReports.reports.unbilled.table.cutover'
                          )}
                        </th>
                        <th className="px-3 py-2 font-semibold text-right">
                          {t(
                            'finance:expensesReports.reports.unbilled.table.amount'
                          )}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {unbilledQuery.data.items.slice(0, 100).map((it) => {
                        const mode = it.fulfilmentMode ?? 'HOME_DELIVERY';
                        return (
                          <tr key={it._id}>
                            <td className="px-3 py-2 font-mono">
                              {it.deliveryDate} ·{' '}
                              {t(`common:shifts.${it.deliveryShift}`, {
                                defaultValue: it.deliveryShift,
                              })}
                            </td>
                            <td className="px-3 py-2">
                              {it.customer?.fullName ??
                                t(
                                  'finance:expensesReports.reports.customerFallback'
                                )}
                            </td>
                            <td className="px-3 py-2">{it.productNameSnapshot}</td>
                            <td className="px-3 py-2 text-[11px] text-slate-700">
                              {t(
                                `finance:expensesReports.reports.fulfilmentModes.${mode}`,
                                { defaultValue: mode }
                              )}
                            </td>
                            <td className="px-3 py-2">
                              {it.isPreCutover
                                ? t(
                                    'finance:expensesReports.reports.unbilled.preCutoverBadge'
                                  )
                                : t(
                                    'finance:expensesReports.reports.unbilled.billableBadge'
                                  )}
                            </td>
                            <td className="px-3 py-2 text-right font-mono font-semibold tabular-nums">
                              {formatPaiseToInr(it.actualAmountPaise)}
                            </td>
                          </tr>
                        );
                      })}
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
                {t('finance:expensesReports.reports.openingBalances.heading')}
              </h2>
              <p className="text-xs text-slate-600">
                {t('finance:expensesReports.reports.openingBalances.subtitle')}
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
              <LoadingState
                label={t(
                  'finance:expensesReports.reports.openingBalances.loading'
                )}
              />
            )}

            {openingPreviewQuery.isError && (
              <ReportErrorAlert
                error={openingPreviewQuery.error}
                fallbackMessage={t(
                  'finance:expensesReports.reports.openingBalances.loadError'
                )}
                onRetry={() => void openingPreviewQuery.refetch()}
              />
            )}

            {openingPreviewQuery.data && (
              <>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <p className="text-[11px] text-slate-500">
                      {t(
                        'finance:expensesReports.reports.openingBalances.pendingDues'
                      )}
                    </p>
                    <p className="mt-1 font-mono text-lg font-bold text-red-700 tabular-nums">
                      {formatPaiseToInr(
                        openingPreviewQuery.data.summary.totalPendingDuesPaise
                      )}
                    </p>
                    <p className="text-[11px] text-slate-500 tabular-nums">
                      {t(
                        'finance:expensesReports.reports.openingBalances.customersCount',
                        {
                          count:
                            openingPreviewQuery.data.summary.pendingDuesCount,
                        }
                      )}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <p className="text-[11px] text-slate-500">
                      {t(
                        'finance:expensesReports.reports.openingBalances.pendingAdvances'
                      )}
                    </p>
                    <p className="mt-1 font-mono text-lg font-bold text-emerald-700 tabular-nums">
                      {formatPaiseToInr(
                        openingPreviewQuery.data.summary.totalPendingAdvancesPaise
                      )}
                    </p>
                    <p className="text-[11px] text-slate-500 tabular-nums">
                      {t(
                        'finance:expensesReports.reports.openingBalances.customersCount',
                        {
                          count:
                            openingPreviewQuery.data.summary
                              .pendingAdvancesCount,
                        }
                      )}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <p className="text-[11px] text-slate-500">
                      {t(
                        'finance:expensesReports.reports.openingBalances.alreadyImported'
                      )}
                    </p>
                    <p className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                      {openingPreviewQuery.data.summary.alreadyConsumedCount}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <p className="text-[11px] text-slate-500">
                      {t(
                        'finance:expensesReports.reports.openingBalances.preCutoverOverlaps'
                      )}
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
                          {t(
                            'finance:expensesReports.reports.openingBalances.confirmCheckbox',
                            {
                              convention:
                                openingPreviewQuery.data.cutoverConvention,
                            }
                          )}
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
                          ? t(
                              'finance:expensesReports.reports.openingBalances.importing'
                            )
                          : t(
                              'finance:expensesReports.reports.openingBalances.initializeButton'
                            )}
                      </button>
                    </div>
                  )}

                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                    <thead className="bg-slate-50 text-slate-600">
                      <tr>
                        <th className="px-3 py-2 font-semibold">
                          {t(
                            'finance:expensesReports.reports.openingBalances.table.customer'
                          )}
                        </th>
                        <th className="px-3 py-2 font-semibold">
                          {t(
                            'finance:expensesReports.reports.openingBalances.table.type'
                          )}
                        </th>
                        <th className="px-3 py-2 font-semibold text-right">
                          {t(
                            'finance:expensesReports.reports.openingBalances.table.amount'
                          )}
                        </th>
                        <th className="px-3 py-2 font-semibold">
                          {t(
                            'finance:expensesReports.reports.openingBalances.table.asOfDate'
                          )}
                        </th>
                        <th className="px-3 py-2 font-semibold">
                          {t(
                            'finance:expensesReports.reports.openingBalances.table.status'
                          )}
                        </th>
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
                          <td className="px-3 py-2">
                            {t(
                              `finance:expensesReports.reports.openingBalances.types.${item.openingBalanceType}`,
                              { defaultValue: item.openingBalanceType }
                            )}
                          </td>
                          <td className="px-3 py-2 text-right font-mono font-semibold tabular-nums">
                            {formatPaiseToInr(item.openingBalancePaise)}
                          </td>
                          <td className="px-3 py-2 font-mono">
                            {item.openingBalanceAsOfDate ?? '—'}
                          </td>
                          <td className="px-3 py-2">
                            {item.openingBalanceConsumed
                              ? t(
                                  'finance:expensesReports.reports.openingBalances.statusImported',
                                  {
                                    entry:
                                      item.ledgerEntryNumber ??
                                      t(
                                        'finance:expensesReports.reports.openingBalances.statusDoneFallback'
                                      ),
                                  }
                                )
                              : item.preCutoverUnbilledDeliveriesCount > 0
                              ? t(
                                  'finance:expensesReports.reports.openingBalances.statusPendingOverlap',
                                  {
                                    count:
                                      item.preCutoverUnbilledDeliveriesCount,
                                  }
                                )
                              : t(
                                  'finance:expensesReports.reports.openingBalances.statusPendingImport'
                                )}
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
                  {t('finance:expensesReports.reports.reconciliation.heading')}
                </h2>
                <p className="text-xs text-slate-600">
                  {t('finance:expensesReports.reports.reconciliation.subtitle')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void reconciliationQuery.refetch()}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                <RefreshCw className="h-4 w-4" />
                <span>
                  {t(
                    'finance:expensesReports.reports.reconciliation.rerunButton'
                  )}
                </span>
              </button>
            </div>

            {reconciliationQuery.isLoading && (
              <LoadingState
                label={t(
                  'finance:expensesReports.reports.reconciliation.loading'
                )}
              />
            )}

            {reconciliationQuery.isError && (
              <ReportErrorAlert
                error={reconciliationQuery.error}
                fallbackMessage={t(
                  'finance:expensesReports.reports.reconciliation.loadError'
                )}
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
                        ? t(
                            'finance:expensesReports.reports.reconciliation.healthy'
                          )
                        : t(
                            'finance:expensesReports.reports.reconciliation.unhealthy',
                            {
                              errors:
                                reconciliationQuery.data.summary.errorCount,
                              warnings:
                                reconciliationQuery.data.summary.warningCount,
                            }
                          )}
                    </p>
                    <p className="font-mono text-[11px] mt-0.5">
                      {t(
                        'finance:expensesReports.reports.reconciliation.checkedSummary',
                        {
                          customers:
                            reconciliationQuery.data.summary.customersChecked,
                          invoices:
                            reconciliationQuery.data.summary.invoicesChecked,
                          payments:
                            reconciliationQuery.data.summary.paymentsChecked,
                          deliveries:
                            reconciliationQuery.data.summary
                              .lockedDeliveryItemsChecked,
                        }
                      )}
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
