import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronDown, ChevronUp, RefreshCw, Sparkles, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { ApiClientError } from '../../../services/apiClient';
import { financeApi } from '../../../services/financeApi';
import { routeApi } from '../../../services/routeApi';
import { shopEmployeeApi } from '../../../services/shopEmployeeApi';
import type { BulkBillingJobRecord } from '../../../types/api';
import { formatPaiseToInr, getTodayIstIsoDate } from '../../../utils/formatters';

interface BulkInvoiceGenerationModalProps {
  billingMonth: string;
  eligibleCount?: number;
  unbilledAmountPaise?: number;
  blockedCount?: number;
  onClose: () => void;
}

export function BulkInvoiceGenerationModal({
  billingMonth,
  eligibleCount,
  unbilledAmountPaise,
  blockedCount,
  onClose,
}: BulkInvoiceGenerationModalProps) {
  const { t } = useTranslation(['finance', 'common']);
  const queryClient = useQueryClient();
  const [operationId, setOperationId] = useState(() => crypto.randomUUID());
  const [month, setMonth] = useState(billingMonth);
  const [routeId, setRouteId] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [includePreCutover, setIncludePreCutover] = useState(false);
  const [dueDate, setDueDate] = useState('');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [jobResult, setJobResult] = useState<BulkBillingJobRecord | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const routesQuery = useQuery({
    queryKey: ['shop-routes', 'ACTIVE'],
    queryFn: () => routeApi.list('ACTIVE'),
  });

  const employeesQuery = useQuery({
    queryKey: ['shop-employees', 'ACTIVE'],
    queryFn: () => shopEmployeeApi.list({ status: 'ACTIVE', limit: 100 }),
  });

  const startMutation = useMutation({
    mutationFn: () =>
      financeApi.startBulkBillingJob({
        billingMonth: month,
        routeId: routeId || null,
        assignedEmployeeId: employeeId || null,
        includePreCutoverDeliveries: includePreCutover,
        issueDate: getTodayIstIsoDate(),
        dueDate: dueDate.trim() || undefined,
        operationId,
      }),
    onSuccess: async (job) => {
      setErrorMsg(null);
      setJobResult(job);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['billing-summary'] }),
        queryClient.invalidateQueries({ queryKey: ['billing-completeness'] }),
        queryClient.invalidateQueries({ queryKey: ['bulk-billing-jobs'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-invoices'] }),
        queryClient.invalidateQueries({ queryKey: ['invoices'] }),
        queryClient.invalidateQueries({ queryKey: ['finance-reconciliation'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['finance-dashboard'] }),
      ]);
    },
    onError: (err) => {
      setErrorMsg(
        err instanceof ApiClientError
          ? err.message
          : t('finance:invoices.bulkModal.runError')
      );
    },
  });

  const retryMutation = useMutation({
    mutationFn: (jobId: string) => financeApi.retryBulkBillingJob(jobId),
    onSuccess: async (job) => {
      setErrorMsg(null);
      setJobResult(job);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['billing-summary'] }),
        queryClient.invalidateQueries({ queryKey: ['billing-completeness'] }),
        queryClient.invalidateQueries({ queryKey: ['bulk-billing-jobs'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-invoices'] }),
        queryClient.invalidateQueries({ queryKey: ['invoices'] }),
        queryClient.invalidateQueries({ queryKey: ['finance-reconciliation'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['finance-dashboard'] }),
      ]);
    },
    onError: (err) => {
      setErrorMsg(
        err instanceof ApiClientError
          ? err.message
          : t('finance:invoices.bulkModal.retryError')
      );
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    startMutation.mutate();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bulk-billing-title"
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl border border-slate-200 bg-white">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4">
          <div>
            <h2
              id="bulk-billing-title"
              className="text-base font-semibold text-slate-900"
            >
              {t('finance:invoices.bulkModal.title')}
            </h2>
            <p className="text-xs text-slate-500">
              {t('finance:invoices.bulkModal.subtitle')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common:actions.close')}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {errorMsg && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
              {errorMsg}
            </div>
          )}

          {!jobResult ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Step Confirmation Preview */}
              {(typeof eligibleCount === 'number' || typeof blockedCount === 'number') &&
                month === billingMonth && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 text-xs space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900">
                        {t('finance:invoices.bulkModal.previewSummaryTitle', {
                          month,
                        })}
                      </span>
                      {typeof unbilledAmountPaise === 'number' && (
                        <span className="font-mono font-bold text-teal-800 tabular-nums">
                          {formatPaiseToInr(unbilledAmountPaise)}
                        </span>
                      )}
                    </div>
                    <p className="text-slate-600 tabular-nums">
                      {t('finance:invoices.bulkModal.previewSummaryCounts', {
                        eligible: eligibleCount ?? 0,
                        blocked: blockedCount ?? 0,
                      })}
                    </p>
                  </div>
                )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t('finance:invoices.bulkModal.completedMonthLabel')}
                </label>
                <input
                  type="month"
                  required
                  value={month}
                  onChange={(e) => setMonth(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 font-mono text-sm"
                />
              </div>

              {/* Collapsible Advanced Filters */}
              <div className="rounded-xl border border-slate-200 overflow-hidden">
                <button
                  type="button"
                  aria-expanded={showAdvancedFilters}
                  onClick={() => setShowAdvancedFilters((prev) => !prev)}
                  className="flex w-full min-h-[44px] items-center justify-between gap-2 px-3.5 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <span>{t('finance:invoices.bulkModal.advancedFiltersToggle')}</span>
                  {showAdvancedFilters ? (
                    <ChevronUp className="h-4 w-4 text-slate-500" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-slate-500" aria-hidden="true" />
                  )}
                </button>

                {showAdvancedFilters && (
                  <div className="border-t border-slate-100 p-3.5 space-y-3 bg-slate-50/50">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        {t('finance:invoices.bulkModal.dueDateLabel')}
                      </label>
                      <input
                        type="date"
                        min={getTodayIstIsoDate()}
                        value={dueDate}
                        onChange={(e) => setDueDate(e.target.value)}
                        className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 font-mono text-xs"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          {t('finance:invoices.bulkModal.filterRouteLabel')}
                        </label>
                        <select
                          value={routeId}
                          onChange={(e) => setRouteId(e.target.value)}
                          className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-xs"
                        >
                          <option value="">{t('finance:invoices.bulkModal.allRoutes')}</option>
                          {(routesQuery.data ?? []).map((r) => (
                            <option key={r._id} value={r._id}>
                              {r.routeCode} · {r.routeName}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          {t('finance:invoices.bulkModal.filterEmployeeLabel')}
                        </label>
                        <select
                          value={employeeId}
                          onChange={(e) => setEmployeeId(e.target.value)}
                          className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-xs"
                        >
                          <option value="">{t('finance:invoices.bulkModal.allEmployees')}</option>
                          {(employeesQuery.data?.items ?? []).map((emp) => (
                            <option key={emp._id} value={emp._id}>
                              {emp.employeeCode} · {emp.fullName}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={includePreCutover}
                        onChange={(e) => setIncludePreCutover(e.target.checked)}
                        className="h-4 w-4 rounded accent-teal-700"
                      />
                      <span>{t('finance:invoices.bulkModal.includePreCutover')}</span>
                    </label>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[44px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  {t('common:actions.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={startMutation.isPending}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-700 px-5 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>
                    {startMutation.isPending
                      ? t('finance:invoices.bulkModal.generating')
                      : t('finance:invoices.bulkModal.runBulkBilling')}
                  </span>
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              <div className="rounded-xl bg-slate-50 p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-slate-900">
                    {jobResult.jobNumber} · {jobResult.billingMonth}
                  </span>
                  <span className="font-semibold text-teal-800">
                    {t(`finance:invoices.jobStatus.${jobResult.status}`, {
                      defaultValue: jobResult.status,
                    })}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1 font-mono tabular-nums">
                  <div>
                    <span className="text-slate-500 block">
                      {t('finance:invoices.bulkModal.stats.generated')}
                    </span>
                    <strong className="text-emerald-700">
                      {jobResult.generatedCount}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">
                      {t('finance:invoices.bulkModal.stats.alreadyBilled')}
                    </span>
                    <strong>{jobResult.alreadyGeneratedCount}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">
                      {t('finance:invoices.bulkModal.stats.skipped')}
                    </span>
                    <strong>{jobResult.skippedCount}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">
                      {t('finance:invoices.bulkModal.stats.failedBlocked')}
                    </span>
                    <strong className="text-red-700">{jobResult.failedCount}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">
                      {t('finance:invoices.bulkModal.stats.remaining')}
                    </span>
                    <strong className="text-amber-700">
                      {jobResult.remainingCount}
                    </strong>
                  </div>
                </div>
              </div>

              {jobResult.items && jobResult.items.length > 0 && (
                <div className="max-h-64 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100 text-xs">
                  {jobResult.items.map((it) => (
                    <div
                      key={it.customerId}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900 truncate">
                          {it.customerCode} · {it.customerName}
                        </p>
                        {it.reason && (
                          <p className="text-[11px] text-slate-600">{it.reason}</p>
                        )}
                      </div>
                      <div className="text-right shrink-0 font-mono tabular-nums">
                        <span className="font-semibold text-slate-800 block">
                          {t(`finance:invoices.jobItemStatus.${it.status}`, {
                            defaultValue: it.status,
                          })}
                        </span>
                        {it.invoiceNumber && (
                          it.invoiceId ? (
                            <Link
                              to={`/shop/invoices/${it.invoiceId}`}
                              onClick={onClose}
                              className="text-[11px] font-semibold text-teal-700 hover:underline"
                            >
                              {it.invoiceNumber}
                              {typeof it.invoiceTotalPaise === 'number'
                                ? ` (${formatPaiseToInr(it.invoiceTotalPaise)})`
                                : ''}
                            </Link>
                          ) : (
                            <span className="text-[11px] text-teal-700">
                              {it.invoiceNumber}
                              {typeof it.invoiceTotalPaise === 'number'
                                ? ` (${formatPaiseToInr(it.invoiceTotalPaise)})`
                                : ''}
                            </span>
                          )
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                {(jobResult.remainingCount > 0 || jobResult.failedCount > 0) && (
                  <button
                    type="button"
                    disabled={retryMutation.isPending}
                    onClick={() => retryMutation.mutate(jobResult._id)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900 cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>
                      {retryMutation.isPending
                        ? t('finance:invoices.bulkModal.processing')
                        : jobResult.remainingCount > 0
                        ? t('finance:invoices.bulkModal.resumeRemaining', {
                            count: jobResult.remainingCount,
                          })
                        : t('finance:invoices.bulkModal.retryFailed')}
                    </span>
                  </button>
                )}
                <div className="ml-auto flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setJobResult(null);
                      setOperationId(crypto.randomUUID());
                    }}
                    className="min-h-[40px] rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
                  >
                    {t('finance:invoices.bulkModal.newBatch')}
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="min-h-[40px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                  >
                    {t('common:actions.done')}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
