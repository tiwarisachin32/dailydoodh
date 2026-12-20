import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  FilePlus2,
  FileText,
  Layers,
  Lock,
  LockOpen,
  MessageCircle,
  Printer,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import type { TFunction } from 'i18next';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { EmptyState } from '../../../components/EmptyState';
import { LoadingState } from '../../../components/LoadingState';
import { useAuth } from '../../../hooks/useAuth';
import { AppShell } from '../../../layouts/AppShell';
import { ApiClientError } from '../../../services/apiClient';
import { financeApi } from '../../../services/financeApi';
import type {
  BillingCustomerSummaryRow,
  BulkInvoiceDownloadFormat,
  InvoiceType,
} from '../../../types/api';
import {
  formatIstDate,
  formatPaiseToInr,
  getPreviousIstMonth,
} from '../../../utils/formatters';
import { BulkInvoiceGenerationModal } from './BulkInvoiceGenerationModal';
import { InvoicePdfPreviewModal } from './InvoicePdfPreviewModal';
import { InvoicePreviewModal } from './InvoicePreviewModal';
import {
  WhatsAppShareModal,
  type WhatsAppShareTarget,
} from './WhatsAppShareModal';

function formatEligibilityLabel(
  status: BillingCustomerSummaryRow['eligibilityStatus'],
  t: TFunction<readonly ['finance', 'common']>
): { label: string; className: string } {
  switch (status) {
    case 'READY':
      return {
        label: t('finance:invoices.eligibility.READY'),
        className: 'text-emerald-700 font-semibold',
      };
    case 'ALREADY_INVOICED':
      return {
        label: t('finance:invoices.eligibility.ALREADY_INVOICED'),
        className: 'text-sky-700 font-semibold',
      };
    case 'SUPPLEMENTAL_CANDIDATE':
      return {
        label: t('finance:invoices.eligibility.SUPPLEMENTAL_CANDIDATE'),
        className: 'text-amber-700 font-semibold',
      };
    case 'BLOCKED_PENDING':
      return {
        label: t('finance:invoices.eligibility.BLOCKED_PENDING'),
        className: 'text-red-700 font-semibold',
      };
    case 'BLOCKED_UNRESOLVED_RATE':
      return {
        label: t('finance:invoices.eligibility.BLOCKED_UNRESOLVED_RATE'),
        className: 'text-red-700 font-semibold',
      };
    default:
      return {
        label: t('finance:invoices.eligibility.DEFAULT'),
        className: 'text-slate-500',
      };
  }
}

export function MonthlyInvoicesPage() {
  const { t } = useTranslation(['finance', 'common']);
  const { subscriptionState } = useAuth();
  const isReadOnly = Boolean(subscriptionState?.isReadOnly);
  const queryClient = useQueryClient();

  const [billingMonth, setBillingMonth] = useState(getPreviousIstMonth());
  const [readinessSearch, setReadinessSearch] = useState('');
  const [readinessFilter, setReadinessFilter] = useState<string>('ALL');

  const [invoiceSearch, setInvoiceSearch] = useState('');
  const [debouncedInvSearch, setDebouncedInvSearch] = useState('');
  const [filterMonthOnly, setFilterMonthOnly] = useState(true);
  const [invoiceStatusFilter, setInvoiceStatusFilter] = useState<string>('ALL');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<string>('ALL');
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [page, setPage] = useState(1);

  const [previewTarget, setPreviewTarget] = useState<{
    customerId: string;
    customerName: string;
    invoiceType: InvoiceType;
    supplementsInvoiceId?: string | null;
  } | null>(null);
  const [bulkOpen, setBulkOpen] = useState(false);

  const [closeModalOpen, setCloseModalOpen] = useState(false);
  const [closeConfirm, setCloseConfirm] = useState(false);
  const [closeNotes, setCloseNotes] = useState('');

  const [reopenModalOpen, setReopenModalOpen] = useState(false);
  const [reopenReason, setReopenReason] = useState('');

  const [periodFeedback, setPeriodFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const [pdfModalTarget, setPdfModalTarget] = useState<{
    invoiceId: string;
    invoiceNumber?: string | null;
    customerName?: string | null;
    billingMonth?: string | null;
    autoPrint?: boolean;
  } | null>(null);
  const [downloadingPdfId, setDownloadingPdfId] = useState<string | null>(null);
  const [pdfError, setPdfError] = useState<{
    invoiceId: string;
    invoiceNumber?: string | null;
    message: string;
  } | null>(null);
  const [whatsappTarget, setWhatsappTarget] =
    useState<WhatsAppShareTarget | null>(null);

  const [selectedInvoiceIds, setSelectedInvoiceIds] = useState<string[]>([]);
  const [isSelectingFiltered, setIsSelectingFiltered] = useState(false);
  const [bulkSelectionNotice, setBulkSelectionNotice] = useState<string | null>(
    null
  );
  const [bulkDownloadFormatInFlight, setBulkDownloadFormatInFlight] =
    useState<BulkInvoiceDownloadFormat | null>(null);
  const [bulkDownloadFeedback, setBulkDownloadFeedback] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);
  const bulkDownloadAbortRef = useRef<AbortController | null>(null);
  const [showAdvancedBillingTools, setShowAdvancedBillingTools] =
    useState(false);
  const [showReadinessTable, setShowReadinessTable] = useState(false);
  const [showBulkDownloadTools, setShowBulkDownloadTools] = useState(false);

  const handleDownloadInvoicePdf = async (
    invoiceId: string,
    invoiceNumber?: string | null
  ) => {
    if (downloadingPdfId) return;
    setDownloadingPdfId(invoiceId);
    setPdfError(null);
    try {
      await financeApi.downloadInvoicePdf(invoiceId);
    } catch (err) {
      setPdfError({
        invoiceId,
        invoiceNumber,
        message:
          err instanceof ApiClientError
            ? err.message
            : t('finance:invoices.monthly.feedback.pdfDownloadError'),
      });
    } finally {
      setDownloadingPdfId(null);
    }
  };

  useEffect(() => {
    return () => {
      bulkDownloadAbortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => {
      setDebouncedInvSearch(invoiceSearch.trim());
      setPage(1);
    }, 250);
    return () => window.clearTimeout(t);
  }, [invoiceSearch]);

  const summaryQuery = useQuery({
    queryKey: ['billing-summary', billingMonth],
    queryFn: () => financeApi.getBillingSummary(billingMonth),
  });

  const completenessQuery = useQuery({
    queryKey: ['billing-completeness', billingMonth],
    queryFn: () => financeApi.getBillingCompleteness(billingMonth),
  });

  const bulkJobsQuery = useQuery({
    queryKey: ['bulk-billing-jobs', billingMonth],
    queryFn: () => financeApi.listBulkBillingJobs(billingMonth),
  });

  const invoicesQuery = useQuery({
    queryKey: [
      'shop-invoices',
      filterMonthOnly ? billingMonth : 'ALL',
      invoiceStatusFilter,
      paymentStatusFilter,
      overdueOnly,
      debouncedInvSearch,
      page,
    ],
    queryFn: () =>
      financeApi.listInvoices({
        billingMonth: filterMonthOnly ? billingMonth : undefined,
        invoiceStatus:
          invoiceStatusFilter === 'ALL' ? undefined : invoiceStatusFilter,
        paymentStatus:
          paymentStatusFilter === 'ALL' ? undefined : paymentStatusFilter,
        overdueOnly: overdueOnly || undefined,
        search: debouncedInvSearch || undefined,
        page,
        limit: 25,
      }),
  });

  const refreshBillingData = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['billing-summary'] }),
      queryClient.invalidateQueries({ queryKey: ['billing-completeness'] }),
      queryClient.invalidateQueries({ queryKey: ['bulk-billing-jobs'] }),
      queryClient.invalidateQueries({ queryKey: ['shop-invoices'] }),
      queryClient.invalidateQueries({ queryKey: ['finance-dashboard'] }),
      queryClient.invalidateQueries({ queryKey: ['finance-reconciliation'] }),
      queryClient.invalidateQueries({ queryKey: ['shop-dashboard'] }),
    ]);
  };

  const closePeriodMutation = useMutation({
    mutationFn: () =>
      financeApi.closeBillingPeriod(billingMonth, {
        notes: closeNotes.trim() || null,
        confirm: true,
      }),
    onSuccess: async () => {
      setCloseModalOpen(false);
      setCloseConfirm(false);
      setCloseNotes('');
      setPeriodFeedback({
        type: 'success',
        text: t('finance:invoices.monthly.feedback.periodClosed', {
          month: billingMonth,
        }),
      });
      await refreshBillingData();
    },
    onError: (err) => {
      setPeriodFeedback({
        type: 'error',
        text:
          err instanceof ApiClientError
            ? err.message
            : t('finance:invoices.monthly.feedback.periodCloseError'),
      });
      setCloseModalOpen(false);
    },
  });

  const reopenPeriodMutation = useMutation({
    mutationFn: (expectedVersion: number) =>
      financeApi.reopenBillingPeriod(billingMonth, {
        reason: reopenReason.trim(),
        expectedVersion,
      }),
    onSuccess: async () => {
      setReopenModalOpen(false);
      setReopenReason('');
      setPeriodFeedback({
        type: 'success',
        text: t('finance:invoices.monthly.feedback.periodReopened', {
          month: billingMonth,
        }),
      });
      await refreshBillingData();
    },
    onError: (err) => {
      setPeriodFeedback({
        type: 'error',
        text:
          err instanceof ApiClientError
            ? err.message
            : t('finance:invoices.monthly.feedback.periodReopenError'),
      });
      setReopenModalOpen(false);
    },
  });

  const retryJobMutation = useMutation({
    mutationFn: (jobId: string) => financeApi.retryBulkBillingJob(jobId),
    onSuccess: async (job) => {
      setPeriodFeedback({
        type: 'success',
        text: t('finance:invoices.monthly.feedback.batchRetried', {
          jobNumber: job.jobNumber,
          generated: job.generatedCount,
          failed: job.failedCount,
        }),
      });
      await refreshBillingData();
    },
    onError: (err) => {
      setPeriodFeedback({
        type: 'error',
        text:
          err instanceof ApiClientError
            ? err.message
            : t('finance:invoices.monthly.feedback.batchRetryError'),
      });
    },
  });

  const summary = summaryQuery.data;
  const periodStatus = summary?.billingPeriod?.status ?? 'OPEN';
  const isPeriodClosed = periodStatus === 'CLOSED';

  const filteredCustomers = (summary?.customers ?? []).filter((c) => {
    if (readinessFilter !== 'ALL' && c.eligibilityStatus !== readinessFilter) {
      return false;
    }
    if (readinessSearch.trim()) {
      const q = readinessSearch.trim().toLowerCase();
      return (
        String(c.fullName ?? '').toLowerCase().includes(q) ||
        String(c.customerCode ?? '').toLowerCase().includes(q) ||
        String(c.mobile ?? '').includes(q)
      );
    }
    return true;
  });

  const bulkDownloadLimit = invoicesQuery.data?.bulkDownloadLimit ?? 25;
  const pageInvoices = invoicesQuery.data?.items ?? [];
  const pageInvoiceIds = pageInvoices.map((inv) => inv._id);
  const selectedIdSet = new Set(selectedInvoiceIds);
  const allPageSelected =
    pageInvoiceIds.length > 0 &&
    pageInvoiceIds.every((id) => selectedIdSet.has(id));
  const somePageSelected = pageInvoiceIds.some((id) => selectedIdSet.has(id));
  const exceedsBulkLimit = selectedInvoiceIds.length > bulkDownloadLimit;

  const handleToggleInvoiceSelection = (invoiceId: string) => {
    setBulkSelectionNotice(null);
    setBulkDownloadFeedback(null);
    setSelectedInvoiceIds((prev) =>
      prev.includes(invoiceId)
        ? prev.filter((id) => id !== invoiceId)
        : [...prev, invoiceId]
    );
  };

  const handleToggleSelectPage = () => {
    if (pageInvoiceIds.length === 0) return;
    setBulkSelectionNotice(null);
    setBulkDownloadFeedback(null);
    setSelectedInvoiceIds((prev) => {
      if (allPageSelected) {
        const pageSet = new Set(pageInvoiceIds);
        return prev.filter((id) => !pageSet.has(id));
      }
      const next = [...prev];
      const existing = new Set(prev);
      for (const id of pageInvoiceIds) {
        if (!existing.has(id)) {
          existing.add(id);
          next.push(id);
        }
      }
      return next;
    });
  };

  const handleSelectAllFiltered = async () => {
    if (isSelectingFiltered || bulkDownloadFormatInFlight) return;
    setIsSelectingFiltered(true);
    setBulkDownloadFeedback(null);
    try {
      const res = await financeApi.listInvoices({
        billingMonth: filterMonthOnly ? billingMonth : undefined,
        invoiceStatus:
          invoiceStatusFilter === 'ALL' ? undefined : invoiceStatusFilter,
        paymentStatus:
          paymentStatusFilter === 'ALL' ? undefined : paymentStatusFilter,
        overdueOnly: overdueOnly || undefined,
        search: debouncedInvSearch || undefined,
        page: 1,
        limit: bulkDownloadLimit,
      });
      const ids = res.items.map((inv) => inv._id);
      setSelectedInvoiceIds(ids);
      if (ids.length === 0) {
        setBulkSelectionNotice(
          t('finance:invoices.monthly.ledger.bulkDownload.noMatchingNotice')
        );
      } else if (res.pagination.total > bulkDownloadLimit) {
        setBulkSelectionNotice(
          t('finance:invoices.monthly.ledger.bulkDownload.partialSelectedNotice', {
            selected: ids.length,
            total: res.pagination.total,
            limit: bulkDownloadLimit,
          })
        );
      } else {
        setBulkSelectionNotice(
          t('finance:invoices.monthly.ledger.bulkDownload.allSelectedNotice', {
            count: ids.length,
          })
        );
      }
    } catch (err) {
      setBulkDownloadFeedback({
        type: 'error',
        text:
          err instanceof ApiClientError
            ? err.message
            : t('finance:invoices.monthly.ledger.bulkDownload.selectFilteredError'),
      });
    } finally {
      setIsSelectingFiltered(false);
    }
  };

  const handleClearSelection = () => {
    setSelectedInvoiceIds([]);
    setBulkSelectionNotice(null);
    setBulkDownloadFeedback(null);
  };

  const handleTrimSelectionToLimit = () => {
    setSelectedInvoiceIds((prev) => prev.slice(0, bulkDownloadLimit));
    setBulkSelectionNotice(
      t('finance:invoices.monthly.ledger.bulkDownload.trimmedNotice', {
        limit: bulkDownloadLimit,
      })
    );
  };

  const handleStartBulkDownload = async (format: BulkInvoiceDownloadFormat) => {
    if (
      bulkDownloadFormatInFlight ||
      selectedInvoiceIds.length === 0 ||
      exceedsBulkLimit
    ) {
      return;
    }

    bulkDownloadAbortRef.current?.abort();
    const controller = new AbortController();
    bulkDownloadAbortRef.current = controller;
    setBulkDownloadFormatInFlight(format);
    setBulkDownloadFeedback(null);

    try {
      const { filename } = await financeApi.downloadBulkInvoices(
        {
          invoiceIds: selectedInvoiceIds,
          format,
        },
        { signal: controller.signal }
      );
      setBulkDownloadFeedback({
        type: 'success',
        text: t('finance:invoices.monthly.ledger.bulkDownload.downloadedSuccess', {
          filename,
          count: selectedInvoiceIds.length,
        }),
      });
    } catch (err) {
      const isAbort =
        controller.signal.aborted ||
        (err instanceof DOMException && err.name === 'AbortError') ||
        (err instanceof Error && err.name === 'AbortError');
      if (isAbort) {
        setBulkDownloadFeedback({
          type: 'info',
          text: t('finance:invoices.monthly.ledger.bulkDownload.cancelledNotice'),
        });
      } else {
        setBulkDownloadFeedback({
          type: 'error',
          text:
            err instanceof ApiClientError
              ? err.message
              : t('finance:invoices.monthly.ledger.bulkDownload.downloadError'),
        });
      }
    } finally {
      if (bulkDownloadAbortRef.current === controller) {
        bulkDownloadAbortRef.current = null;
      }
      setBulkDownloadFormatInFlight(null);
    }
  };

  const handleCancelBulkDownload = () => {
    bulkDownloadAbortRef.current?.abort();
  };

  return (
    <AppShell title={t('finance:invoices.monthly.pageTitle')}>
      <div className="space-y-6">
        {/* Guided 3-Step Monthly Billing Workflow */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-5">
          {/* Guided Step Indicator Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h1 className="text-base font-semibold text-slate-900">
                {t('finance:invoices.monthly.simplified.guidedTitle')}
              </h1>
              <p className="text-xs text-slate-600 mt-0.5">
                {t('finance:invoices.monthly.simplified.guidedSubtitle')}
              </p>
            </div>
            <button
              type="button"
              aria-expanded={showAdvancedBillingTools}
              onClick={() => setShowAdvancedBillingTools((prev) => !prev)}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {showAdvancedBillingTools ? (
                <ChevronUp className="h-4 w-4" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
              )}
              <span>
                {showAdvancedBillingTools
                  ? t('finance:invoices.monthly.simplified.advancedPeriodHide')
                  : t('finance:invoices.monthly.simplified.advancedPeriodShow')}
              </span>
            </button>
          </div>

          {/* 3-Step Interactive Guide */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {/* Step 1: Select Billing Month */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-700 font-mono text-xs font-bold text-white">
                  1
                </span>
                <p className="text-xs font-semibold text-slate-900">
                  {t('finance:invoices.monthly.simplified.step1Title')}
                </p>
              </div>
              <div>
                <label
                  htmlFor="billing-month-input"
                  className="block text-xs font-medium text-slate-600 mb-1"
                >
                  {t('finance:invoices.monthly.controls.billingMonthLabel')}
                </label>
                <input
                  id="billing-month-input"
                  type="month"
                  value={billingMonth}
                  onChange={(e) => {
                    if (e.target.value) {
                      setBillingMonth(e.target.value);
                      setPeriodFeedback(null);
                    }
                  }}
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 py-1.5 font-mono text-sm bg-white"
                />
              </div>
              {summary && (
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-600">
                  <span className="font-mono tabular-nums">
                    {t('finance:invoices.monthly.controls.dateRangeSummary', {
                      start: summary.periodStartDate,
                      end: summary.periodEndDate,
                      days: summary.daysInMonth,
                    })}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={
                      isPeriodClosed
                        ? 'font-semibold text-amber-800'
                        : 'font-semibold text-emerald-700'
                    }
                  >
                    {t('finance:invoices.monthly.controls.periodStatusPrefix', {
                      status: t(`finance:invoices.periodStatus.${periodStatus}`, {
                        defaultValue: periodStatus,
                      }),
                    })}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={
                      summary.isMonthCompleted
                        ? 'font-medium text-teal-800'
                        : 'font-medium text-slate-600'
                    }
                  >
                    {summary.isMonthCompleted
                      ? t('finance:invoices.monthly.controls.monthCompleted')
                      : t('finance:invoices.monthly.controls.monthInProgress')}
                  </span>
                </div>
              )}
            </div>

            {/* Step 2: Preview Eligible Customers & Blockers */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-700 font-mono text-xs font-bold text-white">
                  2
                </span>
                <p className="text-xs font-semibold text-slate-900">
                  {t('finance:invoices.monthly.simplified.step2Title')}
                </p>
              </div>
              {summary ? (
                <div className="space-y-2 text-xs">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-slate-600">
                      {t('finance:invoices.monthly.summary.kpi.readyToBill')}
                    </span>
                    <span className="font-mono text-base font-bold text-emerald-700 tabular-nums">
                      {summary.totals.eligibleUninvoicedCustomersCount}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-slate-600">
                      {t('finance:invoices.monthly.summary.kpi.unbilledDelivered')}
                    </span>
                    <span className="font-mono text-sm font-bold text-teal-700 tabular-nums">
                      {formatPaiseToInr(summary.totals.totalUnbilledDeliveredAmountPaise)}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-slate-600">
                      {t('finance:invoices.monthly.summary.kpi.postedBills')}
                    </span>
                    <span className="font-mono font-semibold text-slate-800 tabular-nums">
                      {summary.totals.postedInvoicesCount} (
                      {t('finance:invoices.monthly.summary.kpi.customersBilled', {
                        count: summary.totals.alreadyInvoicedCustomersCount,
                      })}
                      )
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setShowReadinessTable(true);
                      setReadinessFilter(
                        summary.totals.eligibleUninvoicedCustomersCount > 0
                          ? 'READY'
                          : 'ALL'
                      );
                    }}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('finance:invoices.monthly.simplified.previewEligibleBtn')}</span>
                  </button>
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  {t('finance:invoices.monthly.summary.loading', { month: billingMonth })}
                </p>
              )}
            </div>

            {/* Step 3: Confirm Bill Generation */}
            <div className="rounded-xl border border-teal-200 bg-teal-50/40 p-4 flex flex-col justify-between space-y-3">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-700 font-mono text-xs font-bold text-white">
                    3
                  </span>
                  <p className="text-xs font-semibold text-slate-900">
                    {t('finance:invoices.monthly.simplified.step3Title')}
                  </p>
                </div>
                <p className="text-xs text-slate-600">
                  {summary && !summary.isMonthCompleted
                    ? t('finance:invoices.monthly.controls.bulkGenerateDisabledTitle')
                    : isPeriodClosed
                    ? t('finance:invoices.monthly.simplified.periodClosedNote')
                    : t('finance:invoices.monthly.simplified.step3Helper')}
                </p>
              </div>
              {!isReadOnly && summary && !isPeriodClosed ? (
                <button
                  type="button"
                  disabled={!summary.isMonthCompleted}
                  title={
                    !summary.isMonthCompleted
                      ? t('finance:invoices.monthly.controls.bulkGenerateDisabledTitle')
                      : t('finance:invoices.monthly.controls.bulkGenerateEnabledTitle')
                  }
                  onClick={() => setBulkOpen(true)}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
                >
                  <Layers className="h-4 w-4" aria-hidden="true" />
                  <span>{t('finance:invoices.monthly.controls.bulkGenerate')}</span>
                </button>
              ) : (
                <p className="text-xs font-medium text-amber-800">
                  {isReadOnly
                    ? t('finance:invoices.monthly.simplified.readOnlyNote')
                    : t('finance:invoices.monthly.simplified.periodClosedNote')}
                </p>
              )}
            </div>
          </div>

          {showAdvancedBillingTools && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <button
                type="button"
                onClick={() =>
                  void financeApi.exportInvoicesCsv({
                    billingMonth: filterMonthOnly ? billingMonth : undefined,
                    invoiceStatus:
                      invoiceStatusFilter === 'ALL'
                        ? undefined
                        : invoiceStatusFilter,
                    paymentStatus:
                      paymentStatusFilter === 'ALL'
                        ? undefined
                        : paymentStatusFilter,
                    overdueOnly: overdueOnly || undefined,
                    search: debouncedInvSearch || undefined,
                  })
                }
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>{t('finance:invoices.monthly.controls.exportCsv')}</span>
              </button>

              {!isReadOnly &&
                summary &&
                !isPeriodClosed &&
                summary.isMonthCompleted && (
                  <button
                    type="button"
                    onClick={() => {
                      setCloseConfirm(false);
                      setCloseNotes('');
                      setCloseModalOpen(true);
                    }}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Lock className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {t('finance:invoices.monthly.controls.closePeriod')}
                    </span>
                  </button>
                )}

              {!isReadOnly && summary && isPeriodClosed && summary.billingPeriod && (
                <button
                  type="button"
                  onClick={() => {
                    setReopenReason('');
                    setReopenModalOpen(true);
                  }}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LockOpen className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {t('finance:invoices.monthly.controls.reopenPeriod')}
                  </span>
                </button>
              )}
            </div>
          )}

          {periodFeedback && (
            <div
              className={`rounded-xl border p-3 text-xs flex items-center gap-2 ${
                periodFeedback.type === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-red-200 bg-red-50 text-red-800'
              }`}
            >
              {periodFeedback.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <AlertTriangle className="h-4 w-4 shrink-0" />
              )}
              <span>{periodFeedback.text}</span>
            </div>
          )}

          {summaryQuery.isError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800 flex flex-wrap items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
                <span>
                  {summaryQuery.error instanceof Error
                    ? summaryQuery.error.message
                    : t('finance:invoices.monthly.summary.loadError')}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  void summaryQuery.refetch();
                  void completenessQuery.refetch();
                }}
                className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-red-300 bg-white px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('common:actions.retry')}</span>
              </button>
            </div>
          )}

          {/* Consolidated Billing Blockers & Unresolved Deliveries Callout */}
          {summary &&
            (summary.totals.totalPendingItems > 0 ||
              summary.totals.totalRateUnavailableItems > 0 ||
              (completenessQuery.data?.missingOccurrencesCount ?? 0) > 0) && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold flex items-center gap-1.5">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" />
                    <span>{t('finance:invoices.monthly.simplified.blockersTitle')}</span>
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    {summary.totals.totalPendingItems > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowReadinessTable(true);
                          setReadinessFilter('BLOCKED_PENDING');
                        }}
                        className="rounded-lg border border-amber-300 bg-white px-2.5 py-1 font-semibold text-amber-950 hover:bg-amber-100 cursor-pointer"
                      >
                        {t('finance:invoices.monthly.simplified.showBlockedPendingBtn', {
                          count: summary.totals.totalPendingItems,
                        })}
                      </button>
                    )}
                    {summary.totals.totalRateUnavailableItems > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowReadinessTable(true);
                          setReadinessFilter('BLOCKED_UNRESOLVED_RATE');
                        }}
                        className="rounded-lg border border-amber-300 bg-white px-2.5 py-1 font-semibold text-amber-950 hover:bg-amber-100 cursor-pointer"
                      >
                        {t('finance:invoices.monthly.simplified.showBlockedRateBtn', {
                          count: summary.totals.totalRateUnavailableItems,
                        })}
                      </button>
                    )}
                    <Link
                      to="/shop/deliveries"
                      className="font-semibold text-amber-950 underline"
                    >
                      {t('finance:invoices.monthly.summary.reconcileDeliveriesLink')}
                    </Link>
                  </div>
                </div>

                {(summary.totals.totalPendingItems > 0 ||
                  summary.totals.totalRateUnavailableItems > 0) && (
                  <p className="text-amber-900 tabular-nums">
                    {t('finance:invoices.monthly.simplified.blockersBreakdown', {
                      pending: summary.totals.totalPendingItems,
                      missingRate: summary.totals.totalRateUnavailableItems,
                    })}
                  </p>
                )}

                {completenessQuery.data &&
                  completenessQuery.data.missingOccurrencesCount > 0 && (
                    <div className="space-y-1 border-t border-amber-200/80 pt-2">
                      <p className="font-medium">
                        {t('finance:invoices.monthly.summary.missingTitle', {
                          count: completenessQuery.data.missingOccurrencesCount,
                          month: billingMonth,
                          date: completenessQuery.data.checkedThroughDate,
                        })}
                      </p>
                      <p className="text-amber-900">
                        {t('finance:invoices.monthly.summary.missingBodyPrefix')}{' '}
                        {completenessQuery.data.customersWithMissingDeliveries
                          .slice(0, 5)
                          .map((c) => `${c.fullName} (${c.missingCount})`)
                          .join(', ')}
                        {completenessQuery.data.customersWithMissingDeliveries.length >
                        5
                          ? t('finance:invoices.monthly.summary.missingMoreSuffix', {
                              count:
                                completenessQuery.data.customersWithMissingDeliveries
                                  .length - 5,
                            })
                          : ''}
                        .
                      </p>
                    </div>
                  )}
              </div>
            )}

          {summary && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              <div className="rounded-xl bg-slate-50 p-3.5">
                <p className="text-[11px] font-medium text-slate-500">
                  {t('finance:invoices.monthly.summary.kpi.readyToBill')}
                </p>
                <p className="mt-1 font-mono text-xl font-bold text-emerald-700 tabular-nums">
                  {summary.totals.eligibleUninvoicedCustomersCount}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                  {t('finance:invoices.monthly.summary.kpi.supplementalCount', {
                    count: summary.totals.supplementalCandidatesCount,
                  })}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3.5">
                <p className="text-[11px] font-medium text-slate-500">
                  {t('finance:invoices.monthly.summary.kpi.postedBills')}
                </p>
                <p className="mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums">
                  {summary.totals.postedInvoicesCount}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                  {t('finance:invoices.monthly.summary.kpi.customersBilled', {
                    count: summary.totals.alreadyInvoicedCustomersCount,
                  })}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3.5">
                <p className="text-[11px] font-medium text-slate-500">
                  {t('finance:invoices.monthly.summary.kpi.blockedItems')}
                </p>
                <p
                  className={`mt-1 font-mono text-xl font-bold tabular-nums ${
                    summary.totals.totalPendingItems +
                      summary.totals.totalRateUnavailableItems >
                    0
                      ? 'text-red-700'
                      : 'text-slate-900'
                  }`}
                >
                  {summary.totals.totalPendingItems +
                    summary.totals.totalRateUnavailableItems}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                  {t('finance:invoices.monthly.summary.kpi.blockedBreakdown', {
                    pending: summary.totals.totalPendingItems,
                    missing: summary.totals.totalRateUnavailableItems,
                  })}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3.5">
                <p className="text-[11px] font-medium text-slate-500">
                  {t('finance:invoices.monthly.summary.kpi.unbilledDelivered')}
                </p>
                <p className="mt-1 font-mono text-lg font-bold text-teal-700 tabular-nums">
                  {formatPaiseToInr(summary.totals.totalUnbilledDeliveredAmountPaise)}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                  {t('finance:invoices.monthly.summary.kpi.preCutoverExcl', {
                    count: summary.totals.totalPreCutoverExcludedCount,
                  })}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3.5 col-span-2 sm:col-span-1">
                <p className="text-[11px] font-medium text-slate-500">
                  {t('finance:invoices.monthly.summary.kpi.totalBilled')}
                </p>
                <p className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                  {formatPaiseToInr(summary.totals.totalPostedInvoiceAmountPaise)}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  {t('finance:invoices.monthly.summary.kpi.postedBillsSub', {
                    month: billingMonth,
                  })}
                </p>
              </div>
            </div>
          )}

          {completenessQuery.isError && (
            <div
              role="alert"
              className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
                <span>
                  {completenessQuery.error instanceof Error
                    ? completenessQuery.error.message
                    : t('finance:invoices.monthly.summary.completenessError')}
                </span>
              </div>
              <button
                type="button"
                onClick={() => void completenessQuery.refetch()}
                className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('common:actions.retry')}</span>
              </button>
            </div>
          )}
        </section>

        {/* Customer Billing Readiness (Progressive Disclosure) */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                {t('finance:invoices.monthly.readiness.title', {
                  month: billingMonth,
                })}
              </h2>
              <p className="text-xs text-slate-600 tabular-nums">
                {summary
                  ? t('finance:invoices.monthly.simplified.readinessCompactMeta', {
                      ready: summary.totals.eligibleUninvoicedCustomersCount,
                      billed: summary.totals.alreadyInvoicedCustomersCount,
                      blocked:
                        summary.totals.totalPendingItems +
                        summary.totals.totalRateUnavailableItems,
                    })
                  : t('finance:invoices.monthly.readiness.subtitle')}
              </p>
            </div>
            <button
              type="button"
              aria-expanded={showReadinessTable}
              onClick={() => setShowReadinessTable((prev) => !prev)}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
            >
              {showReadinessTable ? (
                <ChevronUp className="h-4 w-4" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
              )}
              <span>
                {showReadinessTable
                  ? t('finance:invoices.monthly.simplified.readinessHide')
                  : t('finance:invoices.monthly.simplified.readinessShow', {
                      count: filteredCustomers.length,
                    })}
              </span>
            </button>
          </div>

          {showReadinessTable && (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={readinessSearch}
                    onChange={(e) => setReadinessSearch(e.target.value)}
                    placeholder={t(
                      'finance:invoices.monthly.readiness.searchPlaceholder'
                    )}
                    className="min-h-[40px] rounded-xl border border-slate-300 pl-9 pr-3 text-xs w-52"
                  />
                </div>
                <select
                  value={readinessFilter}
                  onChange={(e) => setReadinessFilter(e.target.value)}
                  className="min-h-[40px] rounded-xl border border-slate-300 px-3 text-xs bg-white"
                >
                  <option value="ALL">
                    {t('finance:invoices.monthly.readiness.filters.ALL')}
                  </option>
                  <option value="READY">
                    {t('finance:invoices.monthly.readiness.filters.READY')}
                  </option>
                  <option value="SUPPLEMENTAL_CANDIDATE">
                    {t(
                      'finance:invoices.monthly.readiness.filters.SUPPLEMENTAL_CANDIDATE'
                    )}
                  </option>
                  <option value="ALREADY_INVOICED">
                    {t(
                      'finance:invoices.monthly.readiness.filters.ALREADY_INVOICED'
                    )}
                  </option>
                  <option value="BLOCKED_PENDING">
                    {t(
                      'finance:invoices.monthly.readiness.filters.BLOCKED_PENDING'
                    )}
                  </option>
                  <option value="BLOCKED_UNRESOLVED_RATE">
                    {t(
                      'finance:invoices.monthly.readiness.filters.BLOCKED_UNRESOLVED_RATE'
                    )}
                  </option>
                </select>
              </div>

              {summaryQuery.isLoading && (
                <LoadingState
                  label={t('finance:invoices.monthly.readiness.loading')}
                />
              )}

          {summaryQuery.isError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 flex flex-wrap items-center justify-between gap-2"
            >
              <span>
                {summaryQuery.error instanceof Error
                  ? summaryQuery.error.message
                  : t('finance:invoices.monthly.readiness.loadError')}
              </span>
              <button
                type="button"
                onClick={() => void summaryQuery.refetch()}
                className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-red-300 bg-white px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('common:actions.retry')}</span>
              </button>
            </div>
          )}

          {summary && filteredCustomers.length === 0 && (
            <EmptyState
              title={t('finance:invoices.monthly.readiness.emptyTitle')}
              description={t(
                'finance:invoices.monthly.readiness.emptyDescription'
              )}
            />
          )}

          {summary && filteredCustomers.length > 0 && (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-3.5 py-2.5 font-semibold">
                      {t('finance:invoices.monthly.readiness.table.customer')}
                    </th>
                    <th className="px-3.5 py-2.5 font-semibold">
                      {t('finance:invoices.monthly.readiness.table.status')}
                    </th>
                    <th className="px-3.5 py-2.5 font-semibold text-right">
                      {t(
                        'finance:invoices.monthly.readiness.table.deliveredBlocked'
                      )}
                    </th>
                    <th className="px-3.5 py-2.5 font-semibold text-right">
                      {t(
                        'finance:invoices.monthly.readiness.table.unbilledValue'
                      )}
                    </th>
                    <th className="px-3.5 py-2.5 font-semibold">
                      {t('finance:invoices.monthly.readiness.table.regularBill')}
                    </th>
                    <th className="px-3.5 py-2.5 font-semibold text-right">
                      {t('finance:invoices.monthly.readiness.table.actions')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredCustomers.map((row) => {
                    const meta = formatEligibilityLabel(
                      row.eligibilityStatus,
                      t
                    );
                    return (
                      <tr key={row.customerId} className="hover:bg-slate-50/70">
                        <td className="px-3.5 py-2.5">
                          <Link
                            to={`/shop/customers/${row.customerId}`}
                            className="font-semibold text-slate-900 hover:text-teal-700"
                          >
                            {row.fullName}
                          </Link>
                          <p className="font-mono text-[11px] text-slate-500">
                            {row.customerCode} · {row.mobile}
                          </p>
                        </td>
                        <td className="px-3.5 py-2.5">
                          <span className={meta.className}>{meta.label}</span>
                          {row.preCutoverExcludedCount > 0 && (
                            <p className="text-[11px] text-slate-500 tabular-nums">
                              {t('finance:invoices.monthly.readiness.preCutoverRow', {
                                count: row.preCutoverExcludedCount,
                              })}
                            </p>
                          )}
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-mono tabular-nums text-slate-700">
                          <div>
                            {t('finance:invoices.monthly.readiness.unbilledRow', {
                              count: row.unlockedDeliveredCount,
                            })}
                          </div>
                          {(row.pendingCount > 0 || row.rateUnavailableCount > 0) && (
                            <div className="text-[11px] text-red-700">
                              {t('finance:invoices.monthly.readiness.blockedRow', {
                                pending: row.pendingCount,
                                noRate: row.rateUnavailableCount,
                              })}
                            </div>
                          )}
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-mono font-semibold tabular-nums text-slate-900">
                          {formatPaiseToInr(row.unlockedDeliveredPaise)}
                        </td>
                        <td className="px-3.5 py-2.5 font-mono">
                          {row.regularInvoiceId ? (
                            <Link
                              to={`/shop/invoices/${row.regularInvoiceId}`}
                              className="text-teal-700 font-semibold hover:underline"
                            >
                              {row.regularInvoiceNumber ??
                                t('finance:invoices.monthly.readiness.viewBill')}
                            </Link>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                          {row.supplementalInvoicesCount > 0 && (
                            <p className="text-[11px] text-slate-500">
                              {t('finance:invoices.monthly.readiness.suppSuffix', {
                                count: row.supplementalInvoicesCount,
                              })}
                            </p>
                          )}
                        </td>
                        <td className="px-3.5 py-2.5 text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {!row.regularInvoiceId && (
                              <button
                                type="button"
                                onClick={() =>
                                  setPreviewTarget({
                                    customerId: row.customerId,
                                    customerName: row.fullName,
                                    invoiceType: 'REGULAR_MONTHLY',
                                  })
                                }
                                className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                <span>
                                  {summary.isMonthCompleted &&
                                  !isReadOnly &&
                                  !isPeriodClosed
                                    ? t(
                                        'finance:invoices.monthly.readiness.previewBill'
                                      )
                                    : t(
                                        'finance:invoices.monthly.readiness.preview'
                                      )}
                                </span>
                              </button>
                            )}
                            {row.regularInvoiceId && (
                              <>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPdfModalTarget({
                                      invoiceId: row.regularInvoiceId!,
                                      invoiceNumber: row.regularInvoiceNumber,
                                      customerName: row.fullName,
                                      billingMonth,
                                    })
                                  }
                                  className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                  <span>
                                    {t('finance:invoices.monthly.readiness.pdfBtn')}
                                  </span>
                                </button>
                                <button
                                  type="button"
                                  disabled={downloadingPdfId === row.regularInvoiceId}
                                  onClick={() =>
                                    void handleDownloadInvoicePdf(
                                      row.regularInvoiceId!,
                                      row.regularInvoiceNumber
                                    )
                                  }
                                  aria-label={t(
                                    'finance:invoices.monthly.readiness.downloadPdfAria',
                                    {
                                      target:
                                        row.regularInvoiceNumber ?? row.fullName,
                                    }
                                  )}
                                  className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-teal-300 bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800 hover:bg-teal-100 disabled:opacity-50 whitespace-nowrap cursor-pointer"
                                >
                                  <Download className="h-3.5 w-3.5" />
                                  <span>
                                    {downloadingPdfId === row.regularInvoiceId
                                      ? t(
                                          'finance:invoices.monthly.readiness.savingBtn'
                                        )
                                      : t(
                                          'finance:invoices.monthly.readiness.saveBtn'
                                        )}
                                  </span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setWhatsappTarget({
                                      type: 'MONTHLY_INVOICE',
                                      invoiceId: row.regularInvoiceId!,
                                      titleHint: t(
                                        'finance:invoices.monthly.readiness.shareTitleHint',
                                        {
                                          target:
                                            row.regularInvoiceNumber ??
                                            row.fullName,
                                        }
                                      ),
                                    })
                                  }
                                  aria-label={t(
                                    'finance:invoices.monthly.readiness.shareWhatsappAria',
                                    {
                                      target:
                                        row.regularInvoiceNumber ?? row.fullName,
                                    }
                                  )}
                                  className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap cursor-pointer"
                                >
                                  <MessageCircle className="h-3.5 w-3.5" />
                                  <span>
                                    {t(
                                      'finance:invoices.monthly.readiness.whatsappBtn'
                                    )}
                                  </span>
                                </button>
                              </>
                            )}
                            {row.regularInvoiceId &&
                              row.eligibilityStatus === 'SUPPLEMENTAL_CANDIDATE' &&
                              !isReadOnly &&
                              !isPeriodClosed && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPreviewTarget({
                                      customerId: row.customerId,
                                      customerName: row.fullName,
                                      invoiceType: 'SUPPLEMENTAL',
                                      supplementsInvoiceId: row.regularInvoiceId,
                                    })
                                  }
                                  className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-amber-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-amber-800 whitespace-nowrap cursor-pointer"
                                >
                                  <FilePlus2 className="h-3.5 w-3.5" />
                                  <span>
                                    {t(
                                      'finance:invoices.monthly.readiness.supplementalBtn'
                                    )}
                                  </span>
                                </button>
                              )}
                          </div>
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

        {/* Recent Bulk Jobs */}
        {bulkJobsQuery.isError && (
          <section
            role="alert"
            className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-800 flex flex-wrap items-center justify-between gap-2"
          >
            <span>
              {bulkJobsQuery.error instanceof Error
                ? bulkJobsQuery.error.message
                : t('finance:invoices.monthly.bulkJobs.loadError')}
            </span>
            <button
              type="button"
              onClick={() => void bulkJobsQuery.refetch()}
              className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-red-300 bg-white px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('common:actions.retry')}</span>
            </button>
          </section>
        )}

        {bulkJobsQuery.data && bulkJobsQuery.data.length > 0 && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">
              {t('finance:invoices.monthly.bulkJobs.title', {
                month: billingMonth,
              })}
            </h2>
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {bulkJobsQuery.data.map((job) => (
                <div
                  key={job._id}
                  className="p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <p className="font-mono font-semibold text-slate-900">
                      {job.jobNumber} ·{' '}
                      {t(`finance:invoices.jobStatus.${job.status}`, {
                        defaultValue: job.status,
                      })}
                    </p>
                    <p className="text-slate-600 tabular-nums mt-0.5">
                      {t('finance:invoices.monthly.bulkJobs.stats', {
                        selected: job.totalSelected,
                        generated: job.generatedCount,
                        already: job.alreadyGeneratedCount,
                        skipped: job.skippedCount,
                        failed: job.failedCount,
                      })}
                      {job.remainingCount > 0
                        ? t(
                            'finance:invoices.monthly.bulkJobs.remainingSuffix',
                            { count: job.remainingCount }
                          )
                        : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] text-slate-500">
                      {formatIstDate(job.createdAt, true)}
                    </span>
                    {!isReadOnly &&
                      !isPeriodClosed &&
                      (job.status === 'PARTIAL' || job.status === 'FAILED') && (
                        <button
                          type="button"
                          disabled={retryJobMutation.isPending}
                          onClick={() => retryJobMutation.mutate(job._id)}
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          <span>
                            {job.remainingCount > 0
                              ? t('finance:invoices.monthly.bulkJobs.resumeBatch')
                              : t('common:actions.retry')}
                          </span>
                        </button>
                      )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Posted & Voided Invoices Ledger */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-slate-900">
              {t('finance:invoices.monthly.ledger.title')}
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={filterMonthOnly}
                  onChange={(e) => {
                    setFilterMonthOnly(e.target.checked);
                    setPage(1);
                  }}
                  className="h-4 w-4 accent-teal-700"
                />
                <span>
                  {t('finance:invoices.monthly.ledger.monthOnly', {
                    month: billingMonth,
                  })}
                </span>
              </label>

              <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={overdueOnly}
                  onChange={(e) => {
                    setOverdueOnly(e.target.checked);
                    setPage(1);
                  }}
                  className="h-4 w-4 accent-teal-700"
                />
                <span>{t('finance:invoices.monthly.ledger.overdueOnly')}</span>
              </label>

              <select
                value={invoiceStatusFilter}
                onChange={(e) => {
                  setInvoiceStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="min-h-[38px] rounded-xl border border-slate-300 px-2.5 text-xs bg-white"
              >
                <option value="ALL">
                  {t('finance:invoices.monthly.ledger.docStatus.ALL')}
                </option>
                <option value="POSTED">
                  {t('finance:invoices.monthly.ledger.docStatus.POSTED')}
                </option>
                <option value="VOIDED">
                  {t('finance:invoices.monthly.ledger.docStatus.VOIDED')}
                </option>
              </select>

              <select
                value={paymentStatusFilter}
                onChange={(e) => {
                  setPaymentStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="min-h-[38px] rounded-xl border border-slate-300 px-2.5 text-xs bg-white"
              >
                <option value="ALL">
                  {t('finance:invoices.monthly.ledger.paymentStatus.ALL')}
                </option>
                <option value="UNPAID">
                  {t('finance:invoices.monthly.ledger.paymentStatus.UNPAID')}
                </option>
                <option value="PARTIALLY_PAID">
                  {t(
                    'finance:invoices.monthly.ledger.paymentStatus.PARTIALLY_PAID'
                  )}
                </option>
                <option value="PAID">
                  {t('finance:invoices.monthly.ledger.paymentStatus.PAID')}
                </option>
              </select>

              <input
                type="search"
                value={invoiceSearch}
                onChange={(e) => setInvoiceSearch(e.target.value)}
                placeholder={t(
                  'finance:invoices.monthly.ledger.searchPlaceholder'
                )}
                className="min-h-[38px] rounded-xl border border-slate-300 px-3 text-xs w-48"
              />
            </div>
          </div>

          {pdfError && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>
                  {pdfError.invoiceNumber ? `${pdfError.invoiceNumber}: ` : ''}
                  {pdfError.message}
                </span>
              </div>
              <button
                type="button"
                disabled={Boolean(downloadingPdfId)}
                onClick={() =>
                  void handleDownloadInvoicePdf(
                    pdfError.invoiceId,
                    pdfError.invoiceNumber
                  )
                }
                className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-red-300 bg-white px-2.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>{t('common:actions.retry')}</span>
              </button>
            </div>
          )}

          {invoicesQuery.isLoading && (
            <LoadingState label={t('finance:invoices.monthly.ledger.loading')} />
          )}

          {invoicesQuery.isError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800 flex flex-wrap items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
                <span>
                  {invoicesQuery.error instanceof Error
                    ? invoicesQuery.error.message
                    : t('finance:invoices.monthly.ledger.loadError')}
                </span>
              </div>
              <button
                type="button"
                onClick={() => void invoicesQuery.refetch()}
                className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-red-300 bg-white px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('common:actions.retry')}</span>
              </button>
            </div>
          )}

          {invoicesQuery.data && invoicesQuery.data.items.length === 0 && (
            <EmptyState
              title={t('finance:invoices.monthly.ledger.emptyTitle')}
              description={t(
                'finance:invoices.monthly.ledger.emptyDescription'
              )}
            />
          )}

          {invoicesQuery.data && invoicesQuery.data.items.length > 0 && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  aria-expanded={showBulkDownloadTools || selectedInvoiceIds.length > 0}
                  onClick={() => setShowBulkDownloadTools((prev) => !prev)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                >
                  <Archive className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
                  <span>
                    {showBulkDownloadTools || selectedInvoiceIds.length > 0
                      ? t('finance:invoices.monthly.simplified.bulkDownloadHide')
                      : t('finance:invoices.monthly.simplified.bulkDownloadShow')}
                  </span>
                </button>
              </div>

              {(showBulkDownloadTools ||
                selectedInvoiceIds.length > 0 ||
                Boolean(bulkDownloadFeedback)) && (
                /* Bulk Invoice Selection & Download Bar */
                <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold text-slate-900 tabular-nums">
                      {t(
                        'finance:invoices.monthly.ledger.bulkDownload.selectedCount',
                        { count: selectedInvoiceIds.length }
                      )}
                    </span>
                    <span className="text-slate-500 tabular-nums">
                      {t(
                        'finance:invoices.monthly.ledger.bulkDownload.limitMeta',
                        {
                          limit: bulkDownloadLimit,
                          total: invoicesQuery.data.pagination.total,
                        }
                      )}
                    </span>
                    <button
                      type="button"
                      disabled={
                        isSelectingFiltered ||
                        Boolean(bulkDownloadFormatInFlight)
                      }
                      onClick={handleToggleSelectPage}
                      className="inline-flex min-h-[32px] items-center rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
                    >
                      {allPageSelected
                        ? t(
                            'finance:invoices.monthly.ledger.bulkDownload.deselectPage'
                          )
                        : t(
                            'finance:invoices.monthly.ledger.bulkDownload.selectPage'
                          )}
                    </button>
                    <button
                      type="button"
                      disabled={
                        isSelectingFiltered ||
                        Boolean(bulkDownloadFormatInFlight)
                      }
                      onClick={() => void handleSelectAllFiltered()}
                      className="inline-flex min-h-[32px] items-center rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
                    >
                      {isSelectingFiltered
                        ? t(
                            'finance:invoices.monthly.ledger.bulkDownload.selecting'
                          )
                        : invoicesQuery.data.pagination.total >
                            bulkDownloadLimit
                          ? t(
                              'finance:invoices.monthly.ledger.bulkDownload.selectFirstFiltered',
                              { limit: bulkDownloadLimit }
                            )
                          : t(
                              'finance:invoices.monthly.ledger.bulkDownload.selectAllFiltered',
                              { total: invoicesQuery.data.pagination.total }
                            )}
                    </button>
                    {selectedInvoiceIds.length > 0 && (
                      <button
                        type="button"
                        disabled={Boolean(bulkDownloadFormatInFlight)}
                        onClick={handleClearSelection}
                        className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t('common:actions.clear')}</span>
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={
                        selectedInvoiceIds.length === 0 ||
                        exceedsBulkLimit ||
                        Boolean(bulkDownloadFormatInFlight)
                      }
                      onClick={() =>
                        void handleStartBulkDownload('COMBINED_PDF')
                      }
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 whitespace-nowrap cursor-pointer"
                    >
                      <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {bulkDownloadFormatInFlight === 'COMBINED_PDF'
                          ? t(
                              'finance:invoices.monthly.ledger.bulkDownload.generatingCombinedPdf'
                            )
                          : t(
                              'finance:invoices.monthly.ledger.bulkDownload.downloadCombinedPdf'
                            )}
                      </span>
                    </button>
                    <button
                      type="button"
                      disabled={
                        selectedInvoiceIds.length === 0 ||
                        exceedsBulkLimit ||
                        Boolean(bulkDownloadFormatInFlight)
                      }
                      onClick={() => void handleStartBulkDownload('ZIP')}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-teal-700 bg-white px-3.5 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-50 disabled:opacity-50 whitespace-nowrap cursor-pointer"
                    >
                      <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {bulkDownloadFormatInFlight === 'ZIP'
                          ? t(
                              'finance:invoices.monthly.ledger.bulkDownload.preparingZip'
                            )
                          : t(
                              'finance:invoices.monthly.ledger.bulkDownload.downloadZip'
                            )}
                      </span>
                    </button>
                    {bulkDownloadFormatInFlight && (
                      <button
                        type="button"
                        onClick={handleCancelBulkDownload}
                        className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-red-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 whitespace-nowrap cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t('common:actions.cancel')}</span>
                      </button>
                    )}
                  </div>
                </div>

                {exceedsBulkLimit && (
                  <div
                    role="alert"
                    className="rounded-lg border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2">
                      <AlertTriangle
                        className="h-4 w-4 shrink-0 text-amber-700"
                        aria-hidden="true"
                      />
                      <span>
                        {t(
                          'finance:invoices.monthly.ledger.bulkDownload.limitWarning',
                          {
                            count: selectedInvoiceIds.length,
                            limit: bulkDownloadLimit,
                          }
                        )}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleTrimSelectionToLimit}
                      className="inline-flex min-h-[30px] items-center rounded-lg border border-amber-400 bg-white px-2.5 py-1 text-xs font-semibold text-amber-950 hover:bg-amber-100 cursor-pointer"
                    >
                      {t(
                        'finance:invoices.monthly.ledger.bulkDownload.trimToLimit',
                        { limit: bulkDownloadLimit }
                      )}
                    </button>
                  </div>
                )}

                {bulkSelectionNotice && !exceedsBulkLimit && (
                  <p className="text-xs text-slate-600">
                    {bulkSelectionNotice}
                  </p>
                )}

                {bulkDownloadFeedback && (
                  <div
                    role={
                      bulkDownloadFeedback.type === 'error'
                        ? 'alert'
                        : 'status'
                    }
                    className={`rounded-lg border p-2.5 text-xs flex items-center justify-between gap-2 ${
                      bulkDownloadFeedback.type === 'success'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                        : bulkDownloadFeedback.type === 'error'
                          ? 'border-red-200 bg-red-50 text-red-800'
                          : 'border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {bulkDownloadFeedback.type === 'success' ? (
                        <CheckCircle2
                          className="h-4 w-4 shrink-0"
                          aria-hidden="true"
                        />
                      ) : bulkDownloadFeedback.type === 'error' ? (
                        <AlertTriangle
                          className="h-4 w-4 shrink-0"
                          aria-hidden="true"
                        />
                      ) : null}
                      <span>{bulkDownloadFeedback.text}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setBulkDownloadFeedback(null)}
                      aria-label={t(
                        'finance:invoices.monthly.ledger.bulkDownload.dismissMsgAria'
                      )}
                      className="p-1 text-slate-500 hover:text-slate-800 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
              )}

              {/* Desktop Invoices Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="w-10 px-3 py-2.5">
                        <input
                          type="checkbox"
                          checked={allPageSelected}
                          ref={(el) => {
                            if (el) {
                              el.indeterminate =
                                !allPageSelected && somePageSelected;
                            }
                          }}
                          onChange={handleToggleSelectPage}
                          aria-label={t(
                            'finance:invoices.monthly.ledger.table.selectPageAria'
                          )}
                          className="h-4 w-4 accent-teal-700 cursor-pointer"
                        />
                      </th>
                      <th className="px-3.5 py-2.5 font-semibold">
                        {t('finance:invoices.monthly.ledger.table.billHash')}
                      </th>
                      <th className="px-3.5 py-2.5 font-semibold">
                        {t('finance:invoices.monthly.ledger.table.customer')}
                      </th>
                      <th className="px-3.5 py-2.5 font-semibold">
                        {t('finance:invoices.monthly.ledger.table.month')}
                      </th>
                      <th className="px-3.5 py-2.5 font-semibold">
                        {t('finance:invoices.monthly.ledger.table.dueDate')}
                      </th>
                      <th className="px-3.5 py-2.5 font-semibold text-right">
                        {t('finance:invoices.monthly.ledger.table.total')}
                      </th>
                      <th className="px-3.5 py-2.5 font-semibold text-right">
                        {t('finance:invoices.monthly.ledger.table.remaining')}
                      </th>
                      <th className="px-3.5 py-2.5 font-semibold">
                        {t('finance:invoices.monthly.ledger.table.status')}
                      </th>
                      <th className="px-3.5 py-2.5 font-semibold text-right">
                        {t('finance:invoices.monthly.ledger.table.actions')}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {invoicesQuery.data.items.map((inv) => {
                      const isSelected = selectedIdSet.has(inv._id);
                      const customerName =
                        inv.customerSnapshot?.fullName ??
                        t(
                          'finance:invoices.monthly.ledger.table.customerFallback'
                        );
                      const billRef = inv.invoiceNumber ?? inv._id.slice(-6);
                      return (
                      <tr
                        key={inv._id}
                        className={
                          isSelected
                            ? 'bg-teal-50/40 hover:bg-teal-50/70'
                            : 'hover:bg-slate-50/70'
                        }
                      >
                        <td className="px-3 py-2.5">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() =>
                              handleToggleInvoiceSelection(inv._id)
                            }
                            aria-label={t(
                              'finance:invoices.monthly.ledger.table.selectInvoiceAria',
                              {
                                bill: billRef,
                                customer: customerName,
                              }
                            )}
                            className="h-4 w-4 accent-teal-700 cursor-pointer"
                          />
                        </td>
                        <td className="px-3.5 py-2.5 font-mono">
                          <Link
                            to={`/shop/invoices/${inv._id}`}
                            className="font-semibold text-teal-700 hover:underline"
                          >
                            {billRef}
                          </Link>
                          <p className="text-[11px] text-slate-500">
                            {inv.invoiceType === 'SUPPLEMENTAL'
                              ? t(
                                  'finance:invoices.monthly.ledger.table.supplementalType'
                                )
                              : t(
                                  'finance:invoices.monthly.ledger.table.monthlyBillType'
                                )}
                          </p>
                        </td>
                        <td className="px-3.5 py-2.5">
                          <Link
                            to={`/shop/customers/${inv.customerId}`}
                            className="font-semibold text-slate-900 hover:text-teal-700"
                          >
                            {customerName}
                          </Link>
                          <p className="font-mono text-[11px] text-slate-500">
                            {inv.customerSnapshot?.customerCode ?? '—'}
                          </p>
                        </td>
                        <td className="px-3.5 py-2.5 font-mono tabular-nums text-slate-700">
                          {inv.billingMonth}
                        </td>
                        <td className="px-3.5 py-2.5 font-mono tabular-nums">
                          <span
                            className={
                              inv.isOverdue
                                ? 'font-semibold text-red-700'
                                : 'text-slate-700'
                            }
                          >
                            {inv.dueDate}
                          </span>
                          {inv.isOverdue && (
                            <p className="text-[11px] text-red-700">
                              {t(
                                'finance:invoices.monthly.ledger.table.daysOverdue',
                                { days: inv.daysOverdue }
                              )}
                            </p>
                          )}
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-mono font-semibold tabular-nums text-slate-900">
                          {formatPaiseToInr(inv.invoiceTotalPaise)}
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-mono font-semibold tabular-nums text-slate-900">
                          {inv.invoiceStatus === 'VOIDED'
                            ? '—'
                            : formatPaiseToInr(inv.remainingAmountPaise)}
                        </td>
                        <td className="px-3.5 py-2.5">
                          {inv.invoiceStatus === 'VOIDED' ? (
                            <span className="font-semibold text-slate-500">
                              {t('finance:invoices.invoiceStatus.VOIDED')}
                            </span>
                          ) : inv.paymentStatus === 'PAID' ? (
                            <span className="font-semibold text-emerald-700">
                              {t('finance:invoices.paymentStatus.PAID')}
                            </span>
                          ) : inv.paymentStatus === 'PARTIALLY_PAID' ? (
                            <span className="font-semibold text-amber-700">
                              {t(
                                'finance:invoices.monthly.ledger.table.partialShort'
                              )}
                            </span>
                          ) : (
                            <span className="font-semibold text-red-700">
                              {t('finance:invoices.paymentStatus.UNPAID')}
                            </span>
                          )}
                        </td>
                        <td className="px-3.5 py-2.5 text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                setPdfModalTarget({
                                  invoiceId: inv._id,
                                  invoiceNumber: inv.invoiceNumber,
                                  customerName,
                                  billingMonth: inv.billingMonth,
                                })
                              }
                              className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              <span>
                                {t(
                                  'finance:invoices.monthly.ledger.table.previewPdfBtn'
                                )}
                              </span>
                            </button>
                            <button
                              type="button"
                              disabled={Boolean(downloadingPdfId)}
                              onClick={() =>
                                void handleDownloadInvoicePdf(
                                  inv._id,
                                  inv.invoiceNumber
                                )
                              }
                              className="inline-flex min-h-[32px] items-center gap-1 rounded-lg bg-teal-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 whitespace-nowrap cursor-pointer"
                            >
                              <Download className="h-3.5 w-3.5" />
                              <span>
                                {downloadingPdfId === inv._id
                                  ? t('common:actions.downloading')
                                  : t(
                                      'finance:invoices.monthly.readiness.pdfBtn'
                                    )}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setPdfModalTarget({
                                  invoiceId: inv._id,
                                  invoiceNumber: inv.invoiceNumber,
                                  customerName,
                                  billingMonth: inv.billingMonth,
                                  autoPrint: true,
                                })
                              }
                              aria-label={t(
                                'finance:invoices.monthly.ledger.table.printAria',
                                { bill: inv.invoiceNumber ?? '' }
                              )}
                              className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                            >
                              <Printer className="h-3.5 w-3.5" />
                              <span>
                                {t(
                                  'finance:invoices.monthly.ledger.table.printBtn'
                                )}
                              </span>
                            </button>
                            {inv.invoiceStatus === 'POSTED' && (
                              <button
                                type="button"
                                onClick={() =>
                                  setWhatsappTarget({
                                    type: 'MONTHLY_INVOICE',
                                    invoiceId: inv._id,
                                    titleHint: t(
                                      'finance:invoices.monthly.readiness.shareTitleHint',
                                      {
                                        target:
                                          inv.invoiceNumber ?? customerName,
                                      }
                                    ),
                                  })
                                }
                                aria-label={t(
                                  'finance:invoices.monthly.readiness.shareWhatsappAria',
                                  { target: inv.invoiceNumber ?? '' }
                                )}
                                className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap cursor-pointer"
                              >
                                <MessageCircle className="h-3.5 w-3.5" />
                                <span>
                                  {t(
                                    'finance:invoices.monthly.readiness.whatsappBtn'
                                  )}
                                </span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Invoices List */}
              <div className="md:hidden space-y-3">
                {invoicesQuery.data.items.map((inv) => {
                  const isSelected = selectedIdSet.has(inv._id);
                  const customerName =
                    inv.customerSnapshot?.fullName ??
                    t('finance:invoices.monthly.ledger.table.customerFallback');
                  const billRef = inv.invoiceNumber ?? inv._id.slice(-6);
                  return (
                  <div
                    key={inv._id}
                    className={`rounded-xl border p-3.5 space-y-2.5 text-xs ${
                      isSelected
                        ? 'border-teal-500 bg-teal-50/30'
                        : 'border-slate-200'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() =>
                            handleToggleInvoiceSelection(inv._id)
                          }
                          aria-label={t(
                            'finance:invoices.monthly.ledger.table.selectInvoiceAria',
                            {
                              bill: billRef,
                              customer: customerName,
                            }
                          )}
                          className="mt-1 h-4 w-4 accent-teal-700 cursor-pointer shrink-0"
                        />
                        <div>
                          <Link
                            to={`/shop/invoices/${inv._id}`}
                            className="font-mono font-bold text-teal-700 hover:underline"
                          >
                            {billRef}
                          </Link>
                          <p className="font-semibold text-slate-900 mt-0.5">
                            {customerName}
                          </p>
                          <p className="font-mono text-[11px] text-slate-500">
                            {inv.customerSnapshot?.customerCode ?? '—'} · {inv.billingMonth}
                          </p>
                        </div>
                      </div>
                      <div className="text-right font-mono tabular-nums">
                        <p className="font-bold text-slate-900">
                          {formatPaiseToInr(inv.invoiceTotalPaise)}
                        </p>
                        <p className="text-[11px] text-slate-600">
                          {t(
                            'finance:invoices.monthly.ledger.table.dueMobile',
                            { date: inv.dueDate }
                          )}
                        </p>
                        <p className="mt-0.5 font-sans">
                          {inv.invoiceStatus === 'VOIDED' ? (
                            <span className="font-semibold text-slate-500">
                              {t('finance:invoices.invoiceStatus.VOIDED')}
                            </span>
                          ) : inv.paymentStatus === 'PAID' ? (
                            <span className="font-semibold text-emerald-700">
                              {t('finance:invoices.paymentStatus.PAID')}
                            </span>
                          ) : inv.paymentStatus === 'PARTIALLY_PAID' ? (
                            <span className="font-semibold text-amber-700">
                              {t(
                                'finance:invoices.monthly.ledger.table.partialWithAmt',
                                {
                                  amount: formatPaiseToInr(
                                    inv.remainingAmountPaise
                                  ),
                                }
                              )}
                            </span>
                          ) : (
                            <span className="font-semibold text-red-700">
                              {t(
                                'finance:invoices.monthly.ledger.table.unpaidWithAmt',
                                {
                                  amount: formatPaiseToInr(
                                    inv.remainingAmountPaise
                                  ),
                                }
                              )}
                            </span>
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          setPdfModalTarget({
                            invoiceId: inv._id,
                            invoiceNumber: inv.invoiceNumber,
                            customerName,
                            billingMonth: inv.billingMonth,
                          })
                        }
                        className="inline-flex min-h-[38px] items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>
                          {t('finance:invoices.monthly.readiness.preview')}
                        </span>
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(downloadingPdfId)}
                        onClick={() =>
                          void handleDownloadInvoicePdf(
                            inv._id,
                            inv.invoiceNumber
                          )
                        }
                        className="inline-flex min-h-[38px] items-center justify-center gap-1 rounded-lg bg-teal-700 px-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>
                          {downloadingPdfId === inv._id
                            ? t('common:actions.saving')
                            : t('finance:invoices.monthly.readiness.pdfBtn')}
                        </span>
                      </button>
                      {inv.invoiceStatus === 'POSTED' && (
                        <button
                          type="button"
                          onClick={() =>
                            setWhatsappTarget({
                              type: 'MONTHLY_INVOICE',
                              invoiceId: inv._id,
                              titleHint: t(
                                'finance:invoices.monthly.readiness.shareTitleHint',
                                { target: inv.invoiceNumber ?? customerName }
                              ),
                            })
                          }
                          className="inline-flex min-h-[38px] items-center justify-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          <span>
                            {t(
                              'finance:invoices.monthly.readiness.whatsappBtn'
                            )}
                          </span>
                        </button>
                      )}
                      <Link
                        to={`/shop/invoices/${inv._id}`}
                        className="inline-flex min-h-[38px] items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <span>
                          {t('finance:invoices.monthly.ledger.table.openBill')}
                        </span>
                      </Link>
                    </div>
                  </div>
                  );
                })}
              </div>

              {invoicesQuery.data.pagination.totalPages > 1 && (
                <div className="flex items-center justify-between pt-2 text-xs text-slate-600">
                  <span className="tabular-nums">
                    {t('finance:invoices.monthly.ledger.table.pagination', {
                      page: invoicesQuery.data.pagination.page,
                      totalPages: invoicesQuery.data.pagination.totalPages,
                      total: invoicesQuery.data.pagination.total,
                    })}
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="min-h-[36px] rounded-lg border border-slate-300 px-3 font-semibold disabled:opacity-40 cursor-pointer"
                    >
                      {t('finance:invoices.monthly.ledger.table.previous')}
                    </button>
                    <button
                      type="button"
                      disabled={page >= invoicesQuery.data.pagination.totalPages}
                      onClick={() => setPage((p) => p + 1)}
                      className="min-h-[36px] rounded-lg border border-slate-300 px-3 font-semibold disabled:opacity-40 cursor-pointer"
                    >
                      {t('finance:invoices.monthly.ledger.table.next')}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      </div>

      {previewTarget && (
        <InvoicePreviewModal
          customerId={previewTarget.customerId}
          customerName={previewTarget.customerName}
          billingMonth={billingMonth}
          invoiceType={previewTarget.invoiceType}
          supplementsInvoiceId={previewTarget.supplementsInvoiceId}
          onClose={() => setPreviewTarget(null)}
        />
      )}

      {bulkOpen && (
        <BulkInvoiceGenerationModal
          billingMonth={billingMonth}
          eligibleCount={summary?.totals.eligibleUninvoicedCustomersCount}
          unbilledAmountPaise={summary?.totals.totalUnbilledDeliveredAmountPaise}
          blockedCount={
            summary
              ? summary.totals.totalPendingItems +
                summary.totals.totalRateUnavailableItems
              : undefined
          }
          onClose={() => setBulkOpen(false)}
        />
      )}

      {closeModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              if (!closeConfirm) return;
              closePeriodMutation.mutate();
            }}
            className="w-full max-w-md rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200 p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">
                {t('finance:invoices.monthly.closeModal.title', {
                  month: billingMonth,
                })}
              </h3>
              <button
                type="button"
                onClick={() => setCloseModalOpen(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              {t('finance:invoices.monthly.closeModal.descriptionPrefix')}{' '}
              <span className="font-mono font-semibold">{billingMonth}</span>.{' '}
              {t('finance:invoices.monthly.closeModal.descriptionSuffix')}
            </p>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t('finance:invoices.monthly.closeModal.notesLabel')}
              </label>
              <input
                type="text"
                maxLength={300}
                value={closeNotes}
                onChange={(e) => setCloseNotes(e.target.value)}
                placeholder={t(
                  'finance:invoices.monthly.closeModal.notesPlaceholder'
                )}
                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
            <label className="flex items-start gap-2 text-xs text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={closeConfirm}
                onChange={(e) => setCloseConfirm(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-teal-700"
              />
              <span>
                {t('finance:invoices.monthly.closeModal.confirmLabel', {
                  month: billingMonth,
                })}
              </span>
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCloseModalOpen(false)}
                className="min-h-[40px] rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                {t('common:actions.cancel')}
              </button>
              <button
                type="submit"
                disabled={!closeConfirm || closePeriodMutation.isPending}
                className="min-h-[40px] rounded-xl bg-amber-700 px-4 text-xs font-semibold text-white hover:bg-amber-800 disabled:opacity-50 cursor-pointer"
              >
                {closePeriodMutation.isPending
                  ? t('finance:invoices.monthly.closeModal.closing')
                  : t('finance:invoices.monthly.closeModal.submit')}
              </button>
            </div>
          </form>
        </div>
      )}

      {reopenModalOpen && summary?.billingPeriod && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              reopenPeriodMutation.mutate(summary.billingPeriod!.version);
            }}
            className="w-full max-w-md rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200 p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">
                {t('finance:invoices.monthly.reopenModal.title', {
                  month: billingMonth,
                })}
              </h3>
              <button
                type="button"
                onClick={() => setReopenModalOpen(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t('finance:invoices.monthly.reopenModal.reasonLabel')}
              </label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={300}
                value={reopenReason}
                onChange={(e) => setReopenReason(e.target.value)}
                placeholder={t(
                  'finance:invoices.monthly.reopenModal.reasonPlaceholder'
                )}
                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReopenModalOpen(false)}
                className="min-h-[40px] rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                {t('common:actions.cancel')}
              </button>
              <button
                type="submit"
                disabled={
                  reopenReason.trim().length < 3 ||
                  reopenPeriodMutation.isPending
                }
                className="min-h-[40px] rounded-xl bg-teal-700 px-4 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
              >
                {reopenPeriodMutation.isPending
                  ? t('finance:invoices.monthly.reopenModal.reopening')
                  : t('finance:invoices.monthly.reopenModal.submit')}
              </button>
            </div>
          </form>
        </div>
      )}
      {pdfModalTarget && (
        <InvoicePdfPreviewModal
          invoiceId={pdfModalTarget.invoiceId}
          invoiceNumber={pdfModalTarget.invoiceNumber}
          customerName={pdfModalTarget.customerName}
          billingMonth={pdfModalTarget.billingMonth}
          autoPrint={pdfModalTarget.autoPrint}
          onClose={() => setPdfModalTarget(null)}
        />
      )}
      {whatsappTarget && (
        <WhatsAppShareModal
          target={whatsappTarget}
          onClose={() => setWhatsappTarget(null)}
        />
      )}
    </AppShell>
  );
}
