import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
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
import { useEffect, useRef, useState, type FormEvent } from 'react';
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
  status: BillingCustomerSummaryRow['eligibilityStatus']
): { label: string; className: string } {
  switch (status) {
    case 'READY':
      return { label: 'Ready to Bill', className: 'text-emerald-700 font-semibold' };
    case 'ALREADY_INVOICED':
      return { label: 'Invoiced', className: 'text-sky-700 font-semibold' };
    case 'SUPPLEMENTAL_CANDIDATE':
      return {
        label: 'Supplemental Ready',
        className: 'text-amber-700 font-semibold',
      };
    case 'BLOCKED_PENDING':
      return {
        label: 'Blocked (Pending Items)',
        className: 'text-red-700 font-semibold',
      };
    case 'BLOCKED_UNRESOLVED_RATE':
      return {
        label: 'Blocked (Missing Rate)',
        className: 'text-red-700 font-semibold',
      };
    default:
      return { label: 'No Billable Deliveries', className: 'text-slate-500' };
  }
}

export function MonthlyInvoicesPage() {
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
            : 'Unable to download monthly invoice PDF.',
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
        text: `Billing period ${billingMonth} closed cleanly.`,
      });
      await refreshBillingData();
    },
    onError: (err) => {
      setPeriodFeedback({
        type: 'error',
        text:
          err instanceof ApiClientError
            ? err.message
            : 'Unable to close billing period.',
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
        text: `Billing period ${billingMonth} reopened.`,
      });
      await refreshBillingData();
    },
    onError: (err) => {
      setPeriodFeedback({
        type: 'error',
        text:
          err instanceof ApiClientError
            ? err.message
            : 'Unable to reopen billing period.',
      });
      setReopenModalOpen(false);
    },
  });

  const retryJobMutation = useMutation({
    mutationFn: (jobId: string) => financeApi.retryBulkBillingJob(jobId),
    onSuccess: async (job) => {
      setPeriodFeedback({
        type: 'success',
        text: `Retried batch ${job.jobNumber}: ${job.generatedCount} generated, ${job.failedCount} failed.`,
      });
      await refreshBillingData();
    },
    onError: (err) => {
      setPeriodFeedback({
        type: 'error',
        text:
          err instanceof ApiClientError
            ? err.message
            : 'Unable to retry bulk billing job.',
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
        setBulkSelectionNotice('No matching invoices found for current filters.');
      } else if (res.pagination.total > bulkDownloadLimit) {
        setBulkSelectionNotice(
          `Selected the first ${ids.length} of ${res.pagination.total} matching invoices (max ${bulkDownloadLimit} per download). Narrow filters or move to the next page for the rest.`
        );
      } else {
        setBulkSelectionNotice(
          `Selected all ${ids.length} matching invoice${ids.length === 1 ? '' : 's'}.`
        );
      }
    } catch (err) {
      setBulkDownloadFeedback({
        type: 'error',
        text:
          err instanceof ApiClientError
            ? err.message
            : 'Unable to select filtered invoices.',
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
      `Selection trimmed to the maximum batch of ${bulkDownloadLimit} invoices.`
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
        text: `Downloaded ${filename} (${selectedInvoiceIds.length} invoice${selectedInvoiceIds.length === 1 ? '' : 's'}).`,
      });
    } catch (err) {
      const isAbort =
        controller.signal.aborted ||
        (err instanceof DOMException && err.name === 'AbortError') ||
        (err instanceof Error && err.name === 'AbortError');
      if (isAbort) {
        setBulkDownloadFeedback({
          type: 'info',
          text: 'Bulk invoice download cancelled.',
        });
      } else {
        setBulkDownloadFeedback({
          type: 'error',
          text:
            err instanceof ApiClientError
              ? err.message
              : 'Unable to download selected invoices.',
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
    <AppShell title="Monthly Bills & Invoices">
      <div className="space-y-6">
        {/* Top Controls & Period Status */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <div>
                <label
                  htmlFor="billing-month-input"
                  className="block text-xs font-medium text-slate-600 mb-1"
                >
                  Billing Month (IST Calendar Month)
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
                  className="min-h-[42px] rounded-xl border border-slate-300 px-3 py-1.5 font-mono text-sm bg-white"
                />
              </div>

              {summary && (
                <div className="pt-4 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                  <span className="font-mono tabular-nums">
                    {summary.periodStartDate} to {summary.periodEndDate} ({summary.daysInMonth}d)
                  </span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={
                      isPeriodClosed
                        ? 'font-semibold text-amber-800'
                        : 'font-semibold text-emerald-700'
                    }
                  >
                    Period {periodStatus}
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
                      ? 'Completed Month (Posting Allowed)'
                      : 'In-Progress Month (Preview Only)'}
                  </span>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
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
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Export CSV</span>
              </button>

              {!isReadOnly && summary && !isPeriodClosed && (
                <>
                  <button
                    type="button"
                    disabled={!summary.isMonthCompleted}
                    title={
                      !summary.isMonthCompleted
                        ? 'Bulk bill generation is enabled after the calendar month completes.'
                        : 'Generate monthly bills in batch'
                    }
                    onClick={() => setBulkOpen(true)}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Layers className="h-4 w-4" aria-hidden="true" />
                    <span>Bulk Generate Bills</span>
                  </button>

                  {summary.isMonthCompleted && (
                    <button
                      type="button"
                      onClick={() => {
                        setCloseConfirm(false);
                        setCloseNotes('');
                        setCloseModalOpen(true);
                      }}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Lock className="h-4 w-4" aria-hidden="true" />
                      <span>Close Period</span>
                    </button>
                  )}
                </>
              )}

              {!isReadOnly && summary && isPeriodClosed && summary.billingPeriod && (
                <button
                  type="button"
                  onClick={() => {
                    setReopenReason('');
                    setReopenModalOpen(true);
                  }}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LockOpen className="h-4 w-4" aria-hidden="true" />
                  <span>Reopen Period</span>
                </button>
              )}
            </div>
          </div>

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

          {summaryQuery.isLoading && (
            <div className="text-xs text-slate-500">
              Loading {billingMonth} billing summary...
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
                    : 'Unable to load monthly billing summary.'}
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
                <span>Retry</span>
              </button>
            </div>
          )}

          {summary && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              <div className="rounded-xl bg-slate-50 p-3.5">
                <p className="text-[11px] font-medium text-slate-500">
                  Ready to Bill
                </p>
                <p className="mt-1 font-mono text-xl font-bold text-emerald-700 tabular-nums">
                  {summary.totals.eligibleUninvoicedCustomersCount}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                  {summary.totals.supplementalCandidatesCount} supplemental
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3.5">
                <p className="text-[11px] font-medium text-slate-500">
                  Posted Bills
                </p>
                <p className="mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums">
                  {summary.totals.postedInvoicesCount}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                  {summary.totals.alreadyInvoicedCustomersCount} customers billed
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3.5">
                <p className="text-[11px] font-medium text-slate-500">
                  Blocked Items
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
                  {summary.totals.totalPendingItems} pending ·{' '}
                  {summary.totals.totalRateUnavailableItems} missing rates
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3.5">
                <p className="text-[11px] font-medium text-slate-500">
                  Unbilled Delivered
                </p>
                <p className="mt-1 font-mono text-lg font-bold text-teal-700 tabular-nums">
                  {formatPaiseToInr(summary.totals.totalUnbilledDeliveredAmountPaise)}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                  {summary.totals.totalPreCutoverExcludedCount} pre-cutover excl.
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3.5 col-span-2 sm:col-span-1">
                <p className="text-[11px] font-medium text-slate-500">
                  Total Billed
                </p>
                <p className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                  {formatPaiseToInr(summary.totals.totalPostedInvoiceAmountPaise)}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  {billingMonth} posted bills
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
                    : 'Unable to verify monthly delivery completeness.'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => void completenessQuery.refetch()}
                className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Retry</span>
              </button>
            </div>
          )}

          {completenessQuery.data &&
            completenessQuery.data.missingOccurrencesCount > 0 && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold flex items-center gap-1.5">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" />
                    <span>
                      {completenessQuery.data.missingOccurrencesCount} expected
                      delivery occurrence(s) missing in {billingMonth} (checked
                      through {completenessQuery.data.checkedThroughDate})
                    </span>
                  </p>
                  <Link
                    to="/shop/deliveries"
                    className="font-semibold text-amber-950 underline"
                  >
                    Reconcile Daily Deliveries
                  </Link>
                </div>
                <p className="text-amber-900">
                  Monthly bills and period closing are blocked for affected
                  customers until missing dates are generated or suppressed:{' '}
                  {completenessQuery.data.customersWithMissingDeliveries
                    .slice(0, 5)
                    .map((c) => `${c.fullName} (${c.missingCount})`)
                    .join(', ')}
                  {completenessQuery.data.customersWithMissingDeliveries.length >
                  5
                    ? ` +${completenessQuery.data.customersWithMissingDeliveries.length - 5} more`
                    : ''}
                  .
                </p>
              </div>
            )}
        </section>

        {/* Customer Billing Readiness Table */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Customer Billing Readiness ({billingMonth})
              </h2>
              <p className="text-xs text-slate-600">
                Preview itemized calendar-month totals before posting bills or creating supplemental bills.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={readinessSearch}
                  onChange={(e) => setReadinessSearch(e.target.value)}
                  placeholder="Search customer..."
                  className="min-h-[38px] rounded-xl border border-slate-300 pl-9 pr-3 text-xs w-48"
                />
              </div>
              <select
                value={readinessFilter}
                onChange={(e) => setReadinessFilter(e.target.value)}
                className="min-h-[38px] rounded-xl border border-slate-300 px-3 text-xs bg-white"
              >
                <option value="ALL">All Statuses</option>
                <option value="READY">Ready to Bill</option>
                <option value="SUPPLEMENTAL_CANDIDATE">Supplemental Ready</option>
                <option value="ALREADY_INVOICED">Already Invoiced</option>
                <option value="BLOCKED_PENDING">Blocked Pending</option>
                <option value="BLOCKED_UNRESOLVED_RATE">Blocked Missing Rate</option>
              </select>
            </div>
          </div>

          {summaryQuery.isLoading && (
            <LoadingState label="Checking month billing readiness" />
          )}

          {summaryQuery.isError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 flex flex-wrap items-center justify-between gap-2"
            >
              <span>
                {summaryQuery.error instanceof Error
                  ? summaryQuery.error.message
                  : 'Unable to load billing readiness.'}
              </span>
              <button
                type="button"
                onClick={() => void summaryQuery.refetch()}
                className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-red-300 bg-white px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Retry</span>
              </button>
            </div>
          )}

          {summary && filteredCustomers.length === 0 && (
            <EmptyState
              title="No matching customer activity for this month"
              description="Try clearing your search or selecting another billing month."
            />
          )}

          {summary && filteredCustomers.length > 0 && (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-3.5 py-2.5 font-semibold">Customer</th>
                    <th className="px-3.5 py-2.5 font-semibold">Status</th>
                    <th className="px-3.5 py-2.5 font-semibold text-right">
                      Delivered / Blocked
                    </th>
                    <th className="px-3.5 py-2.5 font-semibold text-right">
                      Unbilled Value
                    </th>
                    <th className="px-3.5 py-2.5 font-semibold">Regular Bill</th>
                    <th className="px-3.5 py-2.5 font-semibold text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredCustomers.map((row) => {
                    const meta = formatEligibilityLabel(row.eligibilityStatus);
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
                              {row.preCutoverExcludedCount} pre-cutover excl.
                            </p>
                          )}
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-mono tabular-nums text-slate-700">
                          <div>{row.unlockedDeliveredCount} unbilled</div>
                          {(row.pendingCount > 0 || row.rateUnavailableCount > 0) && (
                            <div className="text-[11px] text-red-700">
                              {row.pendingCount} pend · {row.rateUnavailableCount} no-rate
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
                              {row.regularInvoiceNumber ?? 'View Bill'}
                            </Link>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                          {row.supplementalInvoicesCount > 0 && (
                            <p className="text-[11px] text-slate-500">
                              +{row.supplementalInvoicesCount} supp.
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
                                    ? 'Preview / Bill'
                                    : 'Preview'}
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
                                  <span>PDF</span>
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
                                  aria-label={`Download PDF for ${row.regularInvoiceNumber ?? row.fullName}`}
                                  className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-teal-300 bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800 hover:bg-teal-100 disabled:opacity-50 whitespace-nowrap cursor-pointer"
                                >
                                  <Download className="h-3.5 w-3.5" />
                                  <span>
                                    {downloadingPdfId === row.regularInvoiceId
                                      ? '...'
                                      : 'Save'}
                                  </span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setWhatsappTarget({
                                      type: 'MONTHLY_INVOICE',
                                      invoiceId: row.regularInvoiceId!,
                                      titleHint: `Share ${row.regularInvoiceNumber ?? row.fullName}`,
                                    })
                                  }
                                  aria-label={`Share ${row.regularInvoiceNumber ?? row.fullName} on WhatsApp`}
                                  className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap cursor-pointer"
                                >
                                  <MessageCircle className="h-3.5 w-3.5" />
                                  <span>WhatsApp</span>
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
                                  <span>Supplemental</span>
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
                : 'Unable to load bulk billing runs.'}
            </span>
            <button
              type="button"
              onClick={() => void bulkJobsQuery.refetch()}
              className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-red-300 bg-white px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Retry</span>
            </button>
          </section>
        )}

        {bulkJobsQuery.data && bulkJobsQuery.data.length > 0 && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">
              Bulk Billing Runs ({billingMonth})
            </h2>
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {bulkJobsQuery.data.map((job) => (
                <div
                  key={job._id}
                  className="p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <p className="font-mono font-semibold text-slate-900">
                      {job.jobNumber} · {job.status}
                    </p>
                    <p className="text-slate-600 tabular-nums mt-0.5">
                      Selected {job.totalSelected} · Generated {job.generatedCount} ·
                      Already Billed {job.alreadyGeneratedCount} · Skipped{' '}
                      {job.skippedCount} · Failed {job.failedCount}
                      {job.remainingCount > 0
                        ? ` · Remaining ${job.remainingCount}`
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
                            {job.remainingCount > 0 ? 'Resume Batch' : 'Retry'}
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
              Invoices Ledger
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
                <span>{billingMonth} only</span>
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
                <span>Overdue only</span>
              </label>

              <select
                value={invoiceStatusFilter}
                onChange={(e) => {
                  setInvoiceStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="min-h-[38px] rounded-xl border border-slate-300 px-2.5 text-xs bg-white"
              >
                <option value="ALL">All Doc Status</option>
                <option value="POSTED">Posted</option>
                <option value="VOIDED">Voided</option>
              </select>

              <select
                value={paymentStatusFilter}
                onChange={(e) => {
                  setPaymentStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="min-h-[38px] rounded-xl border border-slate-300 px-2.5 text-xs bg-white"
              >
                <option value="ALL">All Payment Status</option>
                <option value="UNPAID">Unpaid</option>
                <option value="PARTIALLY_PAID">Partially Paid</option>
                <option value="PAID">Paid</option>
              </select>

              <input
                type="search"
                value={invoiceSearch}
                onChange={(e) => setInvoiceSearch(e.target.value)}
                placeholder="Search invoice # or customer..."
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
                <span>Retry</span>
              </button>
            </div>
          )}

          {invoicesQuery.isLoading && <LoadingState label="Loading invoices" />}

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
                    : 'Unable to load invoices ledger.'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => void invoicesQuery.refetch()}
                className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-red-300 bg-white px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Retry</span>
              </button>
            </div>
          )}

          {invoicesQuery.data && invoicesQuery.data.items.length === 0 && (
            <EmptyState
              title="No invoices found"
              description="Adjust filters or generate monthly bills from Customer Billing Readiness above."
            />
          )}

          {invoicesQuery.data && invoicesQuery.data.items.length > 0 && (
            <>
              {/* Bulk Invoice Selection & Download Bar */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold text-slate-900 tabular-nums">
                      {selectedInvoiceIds.length} selected
                    </span>
                    <span className="text-slate-500 tabular-nums">
                      (max {bulkDownloadLimit} per download ·{' '}
                      {invoicesQuery.data.pagination.total} matching)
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
                      {allPageSelected ? 'Deselect Page' : 'Select Page'}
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
                        ? 'Selecting...'
                        : invoicesQuery.data.pagination.total >
                            bulkDownloadLimit
                          ? `Select First ${bulkDownloadLimit} Filtered`
                          : `Select All Filtered (${invoicesQuery.data.pagination.total})`}
                    </button>
                    {selectedInvoiceIds.length > 0 && (
                      <button
                        type="button"
                        disabled={Boolean(bulkDownloadFormatInFlight)}
                        onClick={handleClearSelection}
                        className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Clear</span>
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
                          ? 'Generating Combined PDF...'
                          : 'Download Combined PDF'}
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
                          ? 'Preparing ZIP...'
                          : 'Download ZIP (Individual PDFs)'}
                      </span>
                    </button>
                    {bulkDownloadFormatInFlight && (
                      <button
                        type="button"
                        onClick={handleCancelBulkDownload}
                        className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-red-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 whitespace-nowrap cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Cancel</span>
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
                        You selected {selectedInvoiceIds.length} invoices,
                        which exceeds the single-batch limit of{' '}
                        {bulkDownloadLimit}. Trim to {bulkDownloadLimit} or
                        narrow your filters to download in batches.
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleTrimSelectionToLimit}
                      className="inline-flex min-h-[30px] items-center rounded-lg border border-amber-400 bg-white px-2.5 py-1 text-xs font-semibold text-amber-950 hover:bg-amber-100 cursor-pointer"
                    >
                      Trim to {bulkDownloadLimit}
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
                      aria-label="Dismiss download message"
                      className="p-1 text-slate-500 hover:text-slate-800 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>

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
                          aria-label="Select all invoices on this page"
                          className="h-4 w-4 accent-teal-700 cursor-pointer"
                        />
                      </th>
                      <th className="px-3.5 py-2.5 font-semibold">Bill #</th>
                      <th className="px-3.5 py-2.5 font-semibold">Customer</th>
                      <th className="px-3.5 py-2.5 font-semibold">Month</th>
                      <th className="px-3.5 py-2.5 font-semibold">Due Date</th>
                      <th className="px-3.5 py-2.5 font-semibold text-right">
                        Total
                      </th>
                      <th className="px-3.5 py-2.5 font-semibold text-right">
                        Remaining
                      </th>
                      <th className="px-3.5 py-2.5 font-semibold">Status</th>
                      <th className="px-3.5 py-2.5 font-semibold text-right">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {invoicesQuery.data.items.map((inv) => {
                      const isSelected = selectedIdSet.has(inv._id);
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
                            aria-label={`Select invoice ${inv.invoiceNumber ?? inv._id.slice(-6)} for ${inv.customerSnapshot?.fullName ?? 'Customer'}`}
                            className="h-4 w-4 accent-teal-700 cursor-pointer"
                          />
                        </td>
                        <td className="px-3.5 py-2.5 font-mono">
                          <Link
                            to={`/shop/invoices/${inv._id}`}
                            className="font-semibold text-teal-700 hover:underline"
                          >
                            {inv.invoiceNumber ?? inv._id.slice(-6)}
                          </Link>
                          <p className="text-[11px] text-slate-500">
                            {inv.invoiceType === 'SUPPLEMENTAL'
                              ? 'Supplemental'
                              : 'Monthly Bill'}
                          </p>
                        </td>
                        <td className="px-3.5 py-2.5">
                          <Link
                            to={`/shop/customers/${inv.customerId}`}
                            className="font-semibold text-slate-900 hover:text-teal-700"
                          >
                            {inv.customerSnapshot?.fullName ?? 'Customer'}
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
                              {inv.daysOverdue}d overdue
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
                              Voided
                            </span>
                          ) : inv.paymentStatus === 'PAID' ? (
                            <span className="font-semibold text-emerald-700">
                              Paid
                            </span>
                          ) : inv.paymentStatus === 'PARTIALLY_PAID' ? (
                            <span className="font-semibold text-amber-700">
                              Partial
                            </span>
                          ) : (
                            <span className="font-semibold text-red-700">
                              Unpaid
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
                                  customerName: inv.customerSnapshot?.fullName ?? 'Customer',
                                  billingMonth: inv.billingMonth,
                                })
                              }
                              className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              <span>Preview PDF</span>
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
                                  ? 'Downloading...'
                                  : 'PDF'}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setPdfModalTarget({
                                  invoiceId: inv._id,
                                  invoiceNumber: inv.invoiceNumber,
                                  customerName: inv.customerSnapshot?.fullName ?? 'Customer',
                                  billingMonth: inv.billingMonth,
                                  autoPrint: true,
                                })
                              }
                              aria-label={`Print A4 ${inv.invoiceNumber ?? ''}`}
                              className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                            >
                              <Printer className="h-3.5 w-3.5" />
                              <span>Print</span>
                            </button>
                            {inv.invoiceStatus === 'POSTED' && (
                              <button
                                type="button"
                                onClick={() =>
                                  setWhatsappTarget({
                                    type: 'MONTHLY_INVOICE',
                                    invoiceId: inv._id,
                                    titleHint: `Share ${inv.invoiceNumber ?? inv.customerSnapshot?.fullName ?? 'Monthly Bill'}`,
                                  })
                                }
                                aria-label={`Share ${inv.invoiceNumber ?? ''} on WhatsApp`}
                                className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap cursor-pointer"
                              >
                                <MessageCircle className="h-3.5 w-3.5" />
                                <span>WhatsApp</span>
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
                          aria-label={`Select invoice ${inv.invoiceNumber ?? inv._id.slice(-6)} for ${inv.customerSnapshot?.fullName ?? 'Customer'}`}
                          className="mt-1 h-4 w-4 accent-teal-700 cursor-pointer shrink-0"
                        />
                        <div>
                          <Link
                            to={`/shop/invoices/${inv._id}`}
                            className="font-mono font-bold text-teal-700 hover:underline"
                          >
                            {inv.invoiceNumber ?? inv._id.slice(-6)}
                          </Link>
                          <p className="font-semibold text-slate-900 mt-0.5">
                            {inv.customerSnapshot?.fullName ?? 'Customer'}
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
                          Due {inv.dueDate}
                        </p>
                        <p className="mt-0.5 font-sans">
                          {inv.invoiceStatus === 'VOIDED' ? (
                            <span className="font-semibold text-slate-500">
                              Voided
                            </span>
                          ) : inv.paymentStatus === 'PAID' ? (
                            <span className="font-semibold text-emerald-700">
                              Paid
                            </span>
                          ) : inv.paymentStatus === 'PARTIALLY_PAID' ? (
                            <span className="font-semibold text-amber-700">
                              Partial ({formatPaiseToInr(inv.remainingAmountPaise)})
                            </span>
                          ) : (
                            <span className="font-semibold text-red-700">
                              Unpaid ({formatPaiseToInr(inv.remainingAmountPaise)})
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
                            customerName: inv.customerSnapshot?.fullName ?? 'Customer',
                            billingMonth: inv.billingMonth,
                          })
                        }
                        className="inline-flex min-h-[38px] items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>Preview</span>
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
                          {downloadingPdfId === inv._id ? 'Saving...' : 'PDF'}
                        </span>
                      </button>
                      {inv.invoiceStatus === 'POSTED' && (
                        <button
                          type="button"
                          onClick={() =>
                            setWhatsappTarget({
                              type: 'MONTHLY_INVOICE',
                              invoiceId: inv._id,
                              titleHint: `Share ${inv.invoiceNumber ?? inv.customerSnapshot?.fullName ?? 'Monthly Bill'}`,
                            })
                          }
                          className="inline-flex min-h-[38px] items-center justify-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          <span>WhatsApp</span>
                        </button>
                      )}
                      <Link
                        to={`/shop/invoices/${inv._id}`}
                        className="inline-flex min-h-[38px] items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <span>Open Bill</span>
                      </Link>
                    </div>
                  </div>
                  );
                })}
              </div>

              {invoicesQuery.data.pagination.totalPages > 1 && (
                <div className="flex items-center justify-between pt-2 text-xs text-slate-600">
                  <span className="tabular-nums">
                    Page {invoicesQuery.data.pagination.page} of{' '}
                    {invoicesQuery.data.pagination.totalPages} (
                    {invoicesQuery.data.pagination.total} bills)
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="min-h-[36px] rounded-lg border border-slate-300 px-3 font-semibold disabled:opacity-40 cursor-pointer"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={page >= invoicesQuery.data.pagination.totalPages}
                      onClick={() => setPage((p) => p + 1)}
                      className="min-h-[36px] rounded-lg border border-slate-300 px-3 font-semibold disabled:opacity-40 cursor-pointer"
                    >
                      Next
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
                Close Billing Period ({billingMonth})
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
              Closing freezes deliveries, rates, bills, and financial edits for{' '}
              <span className="font-mono font-semibold">{billingMonth}</span>.
              This fails safely if any pending deliveries, missing expected
              deliveries, incomplete bulk billing jobs, missing rates, unbilled
              delivered items, or financial reconciliation errors remain.
            </p>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Closing Notes (optional)
              </label>
              <input
                type="text"
                maxLength={300}
                value={closeNotes}
                onChange={(e) => setCloseNotes(e.target.value)}
                placeholder="e.g., Monthly books verified and closed"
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
                I confirm {billingMonth} billing is complete and ready to close.
              </span>
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCloseModalOpen(false)}
                className="min-h-[40px] rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!closeConfirm || closePeriodMutation.isPending}
                className="min-h-[40px] rounded-xl bg-amber-700 px-4 text-xs font-semibold text-white hover:bg-amber-800 disabled:opacity-50 cursor-pointer"
              >
                {closePeriodMutation.isPending ? 'Closing...' : 'Close Period'}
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
                Reopen Billing Period ({billingMonth})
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
                Reason for Reopening *
              </label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={300}
                value={reopenReason}
                onChange={(e) => setReopenReason(e.target.value)}
                placeholder="e.g., Late customer delivery correction required"
                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReopenModalOpen(false)}
                className="min-h-[40px] rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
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
                  ? 'Reopening...'
                  : 'Reopen Period'}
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
