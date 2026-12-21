import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Info,
  QrCode,
  ReceiptText,
  RefreshCw,
  Share2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { LoadingState } from '../../components/LoadingState';
import { CustomerShell } from '../../layouts/CustomerShell';
import { isNativeCapacitorPlatform } from '../../services/apiConfig';
import {
  customerPortalApi,
  triggerCustomerPdfDownload,
} from '../../services/customerPortalApi';
import {
  saveAuthenticatedDocument,
  shareAuthenticatedDocument,
} from '../../services/nativeDocumentService';
import {
  openUpiAppSafely,
  validateUpiPayUri,
} from '../../services/nativeExternalHandoff';
import type {
  CustomerBillInvoiceSummary,
  CustomerBillPaymentStatus,
} from '../../types/api';
import {
  formatPaiseToInr,
  formatQuantityWithUnit,
} from '../../utils/formatters';
import {
  formatBusinessDateShort,
  formatMonthHeading,
} from './customerPortalDisplay';

type BillsTab = 'invoices' | 'payments' | 'refunds' | 'statement';

function defaultStatementRange(): { fromDate: string; toDate: string } {
  const now = new Date();
  const ist = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
  const y = ist.getUTCFullYear();
  const m = String(ist.getUTCMonth() + 1).padStart(2, '0');
  const d = String(ist.getUTCDate()).padStart(2, '0');
  return {
    fromDate: `${y}-${m}-01`,
    toDate: `${y}-${m}-${d}`,
  };
}

type BillBadgeVariant = 'success' | 'warning' | 'danger' | 'neutral';

function getPaymentStatusVariant(
  status: CustomerBillPaymentStatus
): BillBadgeVariant {
  switch (status) {
    case 'PAID':
      return 'success';
    case 'PARTIALLY_PAID':
      return 'warning';
    case 'UNPAID':
      return 'danger';
    case 'VOIDED':
      return 'neutral';
  }
}

const STATUS_BADGE_CLASSES: Record<BillBadgeVariant, { text: string; dot: string }> = {
  success: { text: 'text-emerald-700', dot: 'bg-emerald-600' },
  warning: { text: 'text-amber-700', dot: 'bg-amber-600' },
  danger: { text: 'text-red-700', dot: 'bg-red-600' },
  neutral: { text: 'text-slate-600', dot: 'bg-slate-400' },
};

function BillStatusLabel({
  variant,
  label,
}: {
  variant: BillBadgeVariant;
  label: string;
}) {
  const styles = STATUS_BADGE_CLASSES[variant];
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-semibold ${styles.text}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${styles.dot}`}
        aria-hidden="true"
      />
      <span>{label}</span>
    </span>
  );
}

function isSafeUpiHref(uri: string | null | undefined): string | undefined {
  const res = validateUpiPayUri(uri);
  return res.valid && res.normalizedUri ? res.normalizedUri : undefined;
}

export function CustomerBillsPage() {
  const { t, i18n } = useTranslation(['nav', 'auth', 'common']);
  const [activeTab, setActiveTab] = useState<BillsTab>('invoices');
  const [invoicesPage, setInvoicesPage] = useState(1);
  const [paymentsPage, setPaymentsPage] = useState(1);
  const [refundsPage, setRefundsPage] = useState(1);
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(
    null
  );
  const [upiCopied, setUpiCopied] = useState(false);
  const [upiNotice, setUpiNotice] = useState<string | null>(null);
  const [pdfBusyKey, setPdfBusyKey] = useState<string | null>(null);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [pdfNotice, setPdfNotice] = useState<string | null>(null);
  const [previewPdf, setPreviewPdf] = useState<{
    url: string;
    title: string;
    filename: string;
    blob: Blob;
  } | null>(null);

  const initialRange = useMemo(() => defaultStatementRange(), []);
  const [statementFrom, setStatementFrom] = useState(initialRange.fromDate);
  const [statementTo, setStatementTo] = useState(initialRange.toDate);
  const [appliedRange, setAppliedRange] = useState(initialRange);

  const summaryQuery = useQuery({
    queryKey: ['customer-bills-summary'],
    queryFn: () => customerPortalApi.getBillsSummary(),
  });

  const dashboardQuery = useQuery({
    queryKey: ['customer-portal-dashboard'],
    queryFn: () => customerPortalApi.getDashboard(),
  });

  const invoicesQuery = useQuery({
    queryKey: ['customer-bills-invoices', invoicesPage],
    queryFn: () => customerPortalApi.listBillsInvoices(invoicesPage, 10),
    enabled: activeTab === 'invoices',
  });

  const paymentsQuery = useQuery({
    queryKey: ['customer-bills-payments', paymentsPage],
    queryFn: () => customerPortalApi.listBillsPayments(paymentsPage, 10),
    enabled: activeTab === 'payments',
  });

  const refundsQuery = useQuery({
    queryKey: ['customer-bills-refunds', refundsPage],
    queryFn: () => customerPortalApi.listBillsRefunds(refundsPage, 10),
    enabled: activeTab === 'refunds',
  });

  const statementQuery = useQuery({
    queryKey: [
      'customer-bills-statement',
      appliedRange.fromDate,
      appliedRange.toDate,
    ],
    queryFn: () =>
      customerPortalApi.getBillsStatement({
        fromDate: appliedRange.fromDate,
        toDate: appliedRange.toDate,
      }),
    enabled: activeTab === 'statement',
  });

  const invoiceDetailQuery = useQuery({
    queryKey: ['customer-bills-invoice-detail', selectedInvoiceId],
    queryFn: () => customerPortalApi.getBillsInvoiceDetail(selectedInvoiceId!),
    enabled: Boolean(selectedInvoiceId),
  });

  const summary = summaryQuery.data;
  const safeUpiHref = isSafeUpiHref(summary?.upi.upiPaymentUri);
  const provisionalChargesPaise =
    dashboardQuery.data?.currentMonth?.summary?.actualChargesPaise ?? null;
  const isNative = isNativeCapacitorPlatform();
  const canShareFiles =
    isNative ||
    (typeof navigator !== 'undefined' && typeof navigator.share === 'function');

  const closePreview = () => {
    if (previewPdf) {
      URL.revokeObjectURL(previewPdf.url);
      setPreviewPdf(null);
    }
  };

  useEffect(() => {
    return () => {
      if (previewPdf?.url) {
        URL.revokeObjectURL(previewPdf.url);
      }
    };
  }, [previewPdf]);

  useEffect(() => {
    if (!previewPdf && !selectedInvoiceId) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (previewPdf) {
        URL.revokeObjectURL(previewPdf.url);
        setPreviewPdf(null);
      } else if (selectedInvoiceId) {
        setSelectedInvoiceId(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [previewPdf, selectedInvoiceId]);

  const handleCopyUpiId = async () => {
    if (!summary?.upi.upiId) return;
    try {
      await navigator.clipboard.writeText(summary.upi.upiId);
      setUpiCopied(true);
      window.setTimeout(() => setUpiCopied(false), 2000);
    } catch {
      setUpiCopied(false);
    }
  };

  const handleOpenUpiApp = async () => {
    if (!safeUpiHref) return;
    setUpiNotice(null);
    const outcome = await openUpiAppSafely(safeUpiHref);
    if (outcome.status === 'unavailable') {
      setUpiNotice(
        t('pwa:nativeUpi.unavailable', {
          defaultValue:
            'No compatible UPI app was found on this device. Copy the UPI ID above to pay manually.',
        })
      );
    } else if (outcome.status === 'invalid') {
      setUpiNotice(
        t('pwa:nativeUpi.invalidConfig', {
          defaultValue:
            'This shop UPI link is invalid and cannot be opened safely.',
        })
      );
    } else {
      setUpiNotice(
        t('pwa:nativeUpi.returnedUnverified', {
          defaultValue:
            'Payment is not verified automatically. Your shop confirms receipt before updating your balance.',
        })
      );
    }
  };

  const runPdfAction = async (
    busyKey: string,
    mode: 'view' | 'download' | 'share',
    title: string,
    fetcher: () => Promise<{ blob: Blob; filename: string }>
  ) => {
    setPdfError(null);
    setPdfNotice(null);
    setPdfBusyKey(`${busyKey}-${mode}`);
    try {
      const { blob, filename } = await fetcher();
      if (mode === 'download') {
        const res = await saveAuthenticatedDocument({
          blob,
          filename,
          kind: 'pdf',
          title,
        });
        if (res.status === 'saved' && isNative) {
          setPdfNotice(
            t('pwa:nativeDocs.savedTo', {
              location: res.locationLabel,
              defaultValue: 'Saved to {{location}}',
            })
          );
        } else if (res.status === 'fallback_shared') {
          setPdfNotice(
            t('pwa:nativeDocs.sharedFallback', {
              defaultValue: 'Opened device options to save or view this document.',
            })
          );
        } else if (res.status === 'failed' && res.reason !== 'CANCELLED') {
          setPdfError(res.reason);
        }
        return;
      }
      if (mode === 'share') {
        const res = await shareAuthenticatedDocument({
          blob,
          filename,
          kind: 'pdf',
          title,
        });
        if (res.status === 'unsupported') {
          triggerCustomerPdfDownload(blob, filename);
        } else if (res.status === 'failed') {
          setPdfError(res.reason);
        }
        return;
      }
      if (previewPdf) {
        URL.revokeObjectURL(previewPdf.url);
      }
      const url = URL.createObjectURL(blob);
      setPreviewPdf({ url, title, filename, blob });
    } catch (err) {
      setPdfError(
        err instanceof Error
          ? err.message
          : t('auth:customerBills.errors.pdfFailed', {
              defaultValue: 'Unable to open this PDF document right now.',
            })
      );
    } finally {
      setPdfBusyKey(null);
    }
  };

  const renderInvoiceStatusLabel = (status: CustomerBillPaymentStatus) =>
    t(`auth:customerBills.invoiceStatus.${status}`, {
      defaultValue: status.replace(/_/g, ' '),
    });

  const renderLatestInvoiceCard = (inv: CustomerBillInvoiceSummary) => (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            {t('auth:customerBills.latestInvoiceTitle', {
              defaultValue: 'Latest Issued Invoice',
            })}
          </p>
          <p className="text-base font-bold text-slate-900 mt-0.5">
            {formatMonthHeading(inv.billingMonth, i18n.language)}
            {inv.invoiceNumber ? (
              <span className="ml-2 text-xs font-medium text-slate-500">
                #{inv.invoiceNumber}
              </span>
            ) : null}
          </p>
        </div>
        <BillStatusLabel
          variant={getPaymentStatusVariant(inv.paymentStatus)}
          label={renderInvoiceStatusLabel(inv.paymentStatus)}
        />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm pt-1">
        <div>
          <p className="text-xs text-slate-500">
            {t('auth:customerBills.invoiceTotalLabel', {
              defaultValue: 'Invoice Total',
            })}
          </p>
          <p className="font-semibold text-slate-900 tabular-nums">
            {formatPaiseToInr(inv.invoiceTotalPaise)}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">
            {t('auth:customerBills.paidAdjustedLabel', {
              defaultValue: 'Paid / Adjusted',
            })}
          </p>
          <p className="font-semibold text-emerald-700 tabular-nums">
            {formatPaiseToInr(inv.allocatedAmountPaise)}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">
            {t('auth:customerBills.remainingPayableLabel', {
              defaultValue: 'Remaining Payable',
            })}
          </p>
          <p className="font-bold text-slate-900 tabular-nums">
            {formatPaiseToInr(inv.remainingPayablePaise)}
          </p>
        </div>
      </div>

      {inv.invoiceStatus === 'VOIDED' && (
        <p className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
          {t('auth:customerBills.voidedNotice', {
            defaultValue:
              'This invoice was voided and does not contribute to your outstanding balance.',
          })}
          {inv.voidReason ? ` (${inv.voidReason})` : ''}
        </p>
      )}

      <div className="flex flex-wrap gap-2 pt-1">
        <button
          type="button"
          onClick={() => setSelectedInvoiceId(inv._id)}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 text-xs font-semibold text-white hover:bg-teal-700 cursor-pointer"
        >
          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            {t('auth:customerBills.viewDetails', {
              defaultValue: 'View Details',
            })}
          </span>
        </button>
        <button
          type="button"
          disabled={pdfBusyKey !== null}
          onClick={() =>
            void runPdfAction(
              `inv-${inv._id}`,
              'download',
              inv.invoiceNumber ?? inv.billingMonth,
              () => customerPortalApi.fetchInvoicePdf(inv._id, true)
            )
          }
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            {t('auth:customerBills.downloadPdf', {
              defaultValue: 'Download PDF',
            })}
          </span>
        </button>
      </div>
    </div>
  );

  return (
    <CustomerShell title={t('nav:customer.bills', { defaultValue: 'Bills' })}>
      <div className="space-y-5">
        {summaryQuery.isLoading && (
          <LoadingState
            label={t('auth:customerBills.loading', {
              defaultValue: 'Loading your bills and payments...',
            })}
          />
        )}

        {summaryQuery.isError && (
          <div
            role="alert"
            className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 flex items-start gap-2.5"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-2">
              <p className="font-medium">
                {t('auth:customerBills.errors.loadFailed', {
                  defaultValue: 'Unable to load your billing details right now.',
                })}
              </p>
              <button
                type="button"
                onClick={() => void summaryQuery.refetch()}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-red-300 bg-white px-3 text-xs font-semibold text-red-800 hover:bg-red-100 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('common:actions.retry', { defaultValue: 'Retry' })}</span>
              </button>
            </div>
          </div>
        )}

        {pdfError && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800 flex items-center justify-between gap-3"
          >
            <span>{pdfError}</span>
            <button
              type="button"
              onClick={() => setPdfError(null)}
              aria-label={t('common:actions.close', { defaultValue: 'Close' })}
              className="text-red-700 hover:text-red-900 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {summary && (
          <>
            {summary.subscriptionState.isReadOnly && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 flex items-start gap-2">
                <Info className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <p>
                  {t('auth:customerBills.readOnlyShopNotice', {
                    defaultValue:
                      'Your milk shop subscription is currently expired. You can still view and download your past bills, receipts, and statements.',
                  })}
                </p>
              </div>
            )}

            {/* Account Summary Cards: clearly distinguish dues, advance, invoice total, and provisional charges */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {t('auth:customerBills.outstandingDueTitle', {
                    defaultValue: 'Total Outstanding Due',
                  })}
                </p>
                <p
                  className={`mt-1.5 text-2xl font-bold tabular-nums ${
                    summary.account.outstandingObligationsPaise > 0
                      ? 'text-red-700'
                      : 'text-slate-900'
                  }`}
                >
                  {formatPaiseToInr(summary.account.outstandingObligationsPaise)}
                </p>
                <p className="mt-1.5 text-xs text-slate-500">
                  {summary.account.outstandingObligationsPaise === 0
                    ? t('auth:customerBills.allSettledHint', {
                        defaultValue: 'All issued invoices are settled.',
                      })
                    : t('auth:customerBills.outstandingDueHint', {
                        defaultValue:
                          'Unpaid balance across issued invoices and account dues.',
                      })}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {t('auth:customerBills.advanceBalanceTitle', {
                    defaultValue: 'Available Advance Balance',
                  })}
                </p>
                <p
                  className={`mt-1.5 text-2xl font-bold tabular-nums ${
                    summary.account.unappliedAdvancePaise > 0
                      ? 'text-emerald-700'
                      : 'text-slate-900'
                  }`}
                >
                  {formatPaiseToInr(summary.account.unappliedAdvancePaise)}
                </p>
                <p className="mt-1.5 text-xs text-slate-500">
                  {t('auth:customerBills.advanceBalanceHint', {
                    defaultValue:
                      'Unapplied credit available to adjust against future bills.',
                  })}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:col-span-2 lg:col-span-1">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {t('auth:customerBills.provisionalMonthTitle', {
                    defaultValue: 'Current Month Milk Charges',
                  })}
                </p>
                <p className="mt-1.5 text-2xl font-bold text-slate-800 tabular-nums">
                  {provisionalChargesPaise !== null
                    ? formatPaiseToInr(provisionalChargesPaise)
                    : '—'}
                </p>
                <p className="mt-1.5 text-xs text-slate-600">
                  {t('auth:customerBills.provisionalMonthHint', {
                    defaultValue:
                      'Provisional delivered charges — not a final invoice or due until billed.',
                  })}{' '}
                  <Link
                    to="/customer"
                    className="font-semibold text-teal-700 hover:underline"
                  >
                    {t('auth:customerBills.viewHome', {
                      defaultValue: 'View Home',
                    })}
                  </Link>
                </p>
              </div>
            </div>

            {summary.latestInvoice &&
              renderLatestInvoiceCard(summary.latestInvoice)}

            {/* Shop-configured Fixed UPI Payment Assistance (never auto-marks paid) */}
            {summary.upi.available && (
              <section className="rounded-2xl border border-teal-200 bg-teal-50/50 p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <QrCode
                        className="h-4 w-4 text-teal-700"
                        aria-hidden="true"
                      />
                      <span>
                        {t('auth:customerBills.upiTitle', {
                          defaultValue: 'Pay via UPI',
                        })}
                      </span>
                    </h2>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {t('auth:customerBills.upiSubtitle', {
                        defaultValue:
                          'Scan the QR or open your UPI app. Enter the amount you wish to pay.',
                      })}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-5 items-start">
                  {summary.upi.qrDataUrl && (
                    <div className="rounded-xl border border-slate-200 bg-white p-2.5 shrink-0">
                      <img
                        src={summary.upi.qrDataUrl}
                        alt={t('auth:customerBills.upiQrAlt', {
                          defaultValue: 'Milk shop UPI QR code',
                        })}
                        className="h-40 w-40 object-contain"
                      />
                    </div>
                  )}

                  <div className="space-y-3 min-w-0 flex-1 text-sm">
                    {summary.upi.payeeName && (
                      <div>
                        <p className="text-xs text-slate-500">
                          {t('auth:customerBills.payeeNameLabel', {
                            defaultValue: 'Shop Payment Name',
                          })}
                        </p>
                        <p className="font-semibold text-slate-900 break-words">
                          {summary.upi.payeeName}
                        </p>
                      </div>
                    )}

                    {summary.upi.upiId && (
                      <div>
                        <p className="text-xs text-slate-500">
                          {t('auth:customerBills.upiIdLabel', {
                            defaultValue: 'UPI ID',
                          })}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <code className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-mono font-semibold text-slate-900 break-all">
                            {summary.upi.upiId}
                          </code>
                          <button
                            type="button"
                            onClick={() => void handleCopyUpiId()}
                            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            {upiCopied ? (
                              <>
                                <Check
                                  className="h-3.5 w-3.5 text-emerald-700"
                                  aria-hidden="true"
                                />
                                <span>
                                  {t('auth:customerBills.copied', {
                                    defaultValue: 'Copied',
                                  })}
                                </span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>
                                  {t('auth:customerBills.copyUpiId', {
                                    defaultValue: 'Copy UPI ID',
                                  })}
                                </span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    )}

                    {safeUpiHref && (
                      <div className="space-y-2">
                        {isNative ? (
                          <button
                            type="button"
                            onClick={() => void handleOpenUpiApp()}
                            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-600 px-4 text-xs font-semibold text-white hover:bg-teal-700 cursor-pointer"
                          >
                            <ExternalLink
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            <span>
                              {t('auth:customerBills.openUpiApp', {
                                defaultValue: 'Open UPI App',
                              })}
                            </span>
                          </button>
                        ) : (
                          <a
                            href={safeUpiHref}
                            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-600 px-4 text-xs font-semibold text-white hover:bg-teal-700"
                          >
                            <ExternalLink
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            <span>
                              {t('auth:customerBills.openUpiApp', {
                                defaultValue: 'Open UPI App',
                              })}
                            </span>
                          </a>
                        )}
                        {upiNotice && (
                          <p
                            role="status"
                            className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900"
                          >
                            {upiNotice}
                          </p>
                        )}
                      </div>
                    )}

                    {summary.upi.bankPaymentInstructions && (
                      <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-700 whitespace-pre-line">
                        {summary.upi.bankPaymentInstructions}
                      </div>
                    )}

                    <p className="text-xs text-slate-600 flex items-start gap-1.5">
                      <Info
                        className="h-3.5 w-3.5 shrink-0 mt-0.5 text-teal-700"
                        aria-hidden="true"
                      />
                      <span>
                        {t('auth:customerBills.upiConfirmNotice', {
                          defaultValue:
                            'Payment is confirmed only after your milk shop verifies receipt and records it in your account.',
                        })}
                      </span>
                    </p>
                  </div>
                </div>
              </section>
            )}

            {/* Tabs */}
            <div className="border-b border-slate-200 overflow-x-auto">
              <div
                role="tablist"
                aria-label={t('auth:customerBills.sectionsAria', {
                  defaultValue: 'Billing sections',
                })}
                className="flex gap-1 min-w-max"
              >
                {(
                  [
                    {
                      id: 'invoices',
                      label: t('auth:customerBills.tabs.invoices', {
                        defaultValue: 'Invoices',
                      }),
                      count: summary.counts.issuedInvoicesCount,
                    },
                    {
                      id: 'payments',
                      label: t('auth:customerBills.tabs.payments', {
                        defaultValue: 'Payments',
                      }),
                      count: summary.counts.paymentsCount,
                    },
                    {
                      id: 'refunds',
                      label: t('auth:customerBills.tabs.refunds', {
                        defaultValue: 'Refunds',
                      }),
                      count: summary.counts.refundsCount,
                    },
                    {
                      id: 'statement',
                      label: t('auth:customerBills.tabs.statement', {
                        defaultValue: 'Statement',
                      }),
                      count: null,
                    },
                  ] as const
                ).map((tab) => {
                  const selected = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setActiveTab(tab.id)}
                      className={`min-h-[44px] px-4 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
                        selected
                          ? 'border-teal-600 text-teal-800'
                          : 'border-transparent text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {tab.label}
                      {tab.count !== null ? (
                        <span className="ml-1.5 text-xs font-medium text-slate-500">
                          ({tab.count})
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Invoices Tab */}
            {activeTab === 'invoices' && (
              <section className="space-y-3">
                {invoicesQuery.isLoading && (
                  <LoadingState
                    label={t('auth:customerBills.loadingInvoices', {
                      defaultValue: 'Loading invoices...',
                    })}
                  />
                )}
                {invoicesQuery.isSuccess &&
                  invoicesQuery.data.items.length === 0 && (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
                      <ReceiptText
                        className="h-8 w-8 mx-auto text-slate-400 mb-2"
                        aria-hidden="true"
                      />
                      <p>
                        {t('auth:customerBills.noInvoices', {
                          defaultValue: 'No monthly invoices have been issued yet.',
                        })}
                      </p>
                    </div>
                  )}
                {invoicesQuery.isSuccess &&
                  invoicesQuery.data.items.map((inv) => (
                    <div
                      key={inv._id}
                      className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-slate-900">
                            {formatMonthHeading(inv.billingMonth, i18n.language)}
                            {inv.invoiceNumber ? (
                              <span className="ml-2 text-xs font-medium text-slate-500">
                                #{inv.invoiceNumber}
                              </span>
                            ) : null}
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {t('auth:customerBills.issuedOn', {
                              defaultValue: 'Issued',
                            })}{' '}
                            {formatBusinessDateShort(inv.issueDate, i18n.language)}{' '}
                            ·{' '}
                            {t('auth:customerBills.dueOn', {
                              defaultValue: 'Due',
                            })}{' '}
                            {formatBusinessDateShort(inv.dueDate, i18n.language)}
                          </p>
                        </div>
                        <BillStatusLabel
                          variant={getPaymentStatusVariant(inv.paymentStatus)}
                          label={renderInvoiceStatusLabel(inv.paymentStatus)}
                        />
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-xs">
                        <div>
                          <p className="text-slate-500">
                            {t('auth:customerBills.invoiceTotalLabel', {
                              defaultValue: 'Invoice Total',
                            })}
                          </p>
                          <p className="font-semibold text-slate-900 tabular-nums">
                            {formatPaiseToInr(inv.invoiceTotalPaise)}
                          </p>
                        </div>
                        <div>
                          <p className="text-slate-500">
                            {t('auth:customerBills.paidAdjustedLabel', {
                              defaultValue: 'Paid / Adjusted',
                            })}
                          </p>
                          <p className="font-semibold text-emerald-700 tabular-nums">
                            {formatPaiseToInr(inv.allocatedAmountPaise)}
                          </p>
                        </div>
                        <div>
                          <p className="text-slate-500">
                            {t('auth:customerBills.remainingPayableLabel', {
                              defaultValue: 'Remaining Payable',
                            })}
                          </p>
                          <p className="font-bold text-slate-900 tabular-nums">
                            {formatPaiseToInr(inv.remainingPayablePaise)}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedInvoiceId(inv._id)}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 text-xs font-semibold text-teal-800 hover:bg-teal-100 cursor-pointer"
                        >
                          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            {t('auth:customerBills.viewDetails', {
                              defaultValue: 'View Details',
                            })}
                          </span>
                        </button>
                        <button
                          type="button"
                          disabled={pdfBusyKey !== null}
                          onClick={() =>
                            void runPdfAction(
                              `inv-${inv._id}`,
                              'view',
                              inv.invoiceNumber ?? inv.billingMonth,
                              () => customerPortalApi.fetchInvoicePdf(inv._id, false)
                            )
                          }
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            {t('auth:customerBills.viewPdf', {
                              defaultValue: 'View PDF',
                            })}
                          </span>
                        </button>
                        <button
                          type="button"
                          disabled={pdfBusyKey !== null}
                          onClick={() =>
                            void runPdfAction(
                              `inv-${inv._id}`,
                              'download',
                              inv.invoiceNumber ?? inv.billingMonth,
                              () => customerPortalApi.fetchInvoicePdf(inv._id, true)
                            )
                          }
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            {t('auth:customerBills.downloadPdf', {
                              defaultValue: 'Download PDF',
                            })}
                          </span>
                        </button>
                        {canShareFiles && (
                          <button
                            type="button"
                            disabled={pdfBusyKey !== null}
                            onClick={() =>
                              void runPdfAction(
                                `inv-${inv._id}`,
                                'share',
                                inv.invoiceNumber ?? inv.billingMonth,
                                () =>
                                  customerPortalApi.fetchInvoicePdf(inv._id, true)
                              )
                            }
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                          >
                            <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>
                              {t('auth:customerBills.sharePdf', {
                                defaultValue: 'Share',
                              })}
                            </span>
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                {invoicesQuery.isSuccess &&
                  invoicesQuery.data.pagination.totalPages > 1 && (
                    <PaginationControls
                      page={invoicesQuery.data.pagination.page}
                      totalPages={invoicesQuery.data.pagination.totalPages}
                      onPageChange={setInvoicesPage}
                      prevLabel={t('common:actions.previous', {
                        defaultValue: 'Previous',
                      })}
                      nextLabel={t('common:actions.next', {
                        defaultValue: 'Next',
                      })}
                    />
                  )}
              </section>
            )}

            {/* Payments Tab */}
            {activeTab === 'payments' && (
              <section className="space-y-3">
                <p className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600 flex items-start gap-2">
                  <Info
                    className="h-3.5 w-3.5 shrink-0 mt-0.5 text-slate-500"
                    aria-hidden="true"
                  />
                  <span>
                    {t('auth:customerBills.paymentsPendingNote', {
                      defaultValue:
                        'Only payments verified and posted by your milk shop appear here. Reversed payments are marked clearly. Unverified transfers or uncleared cheques are not included until posted.',
                    })}
                  </span>
                </p>

                {paymentsQuery.isLoading && (
                  <LoadingState
                    label={t('auth:customerBills.loadingPayments', {
                      defaultValue: 'Loading payments...',
                    })}
                  />
                )}
                {paymentsQuery.isSuccess &&
                  paymentsQuery.data.items.length === 0 && (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
                      {t('auth:customerBills.noPayments', {
                        defaultValue: 'No payment records found yet.',
                      })}
                    </div>
                  )}
                {paymentsQuery.isSuccess &&
                  paymentsQuery.data.items.map((payment) => (
                    <div
                      key={payment._id}
                      className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-slate-900">
                            {formatPaiseToInr(payment.amountPaise)}
                            <span className="ml-2 text-xs font-medium text-slate-500">
                              #{payment.paymentNumber}
                            </span>
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {formatBusinessDateShort(
                              payment.paymentDate,
                              i18n.language
                            )}{' '}
                            ·{' '}
                            {t(
                              `auth:customerBills.methods.${payment.paymentMethod}`,
                              {
                                defaultValue: payment.paymentMethod.replace(
                                  /_/g,
                                  ' '
                                ),
                              }
                            )}
                            {payment.referenceNumber
                              ? ` · ${payment.referenceNumber}`
                              : ''}
                          </p>
                        </div>
                        <BillStatusLabel
                          variant={
                            payment.paymentStatus === 'POSTED'
                              ? 'success'
                              : 'danger'
                          }
                          label={t(
                            `auth:customerBills.paymentStatus.${payment.paymentStatus}`,
                            { defaultValue: payment.paymentStatus }
                          )}
                        />
                      </div>

                      {payment.paymentStatus === 'REVERSED' &&
                        payment.reversalReason && (
                          <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5">
                            {t('auth:customerBills.reversalReasonLabel', {
                              defaultValue: 'Reversal reason:',
                            })}{' '}
                            {payment.reversalReason}
                          </p>
                        )}

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={pdfBusyKey !== null}
                          onClick={() =>
                            void runPdfAction(
                              `pay-${payment._id}`,
                              'view',
                              payment.paymentNumber,
                              () =>
                                customerPortalApi.fetchPaymentReceiptPdf(
                                  payment._id,
                                  false
                                )
                            )
                          }
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            {t('auth:customerBills.viewReceipt', {
                              defaultValue: 'View Receipt',
                            })}
                          </span>
                        </button>
                        <button
                          type="button"
                          disabled={pdfBusyKey !== null}
                          onClick={() =>
                            void runPdfAction(
                              `pay-${payment._id}`,
                              'download',
                              payment.paymentNumber,
                              () =>
                                customerPortalApi.fetchPaymentReceiptPdf(
                                  payment._id,
                                  true
                                )
                            )
                          }
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            {t('auth:customerBills.downloadPdf', {
                              defaultValue: 'Download PDF',
                            })}
                          </span>
                        </button>
                      </div>
                    </div>
                  ))}
                {paymentsQuery.isSuccess &&
                  paymentsQuery.data.pagination.totalPages > 1 && (
                    <PaginationControls
                      page={paymentsQuery.data.pagination.page}
                      totalPages={paymentsQuery.data.pagination.totalPages}
                      onPageChange={setPaymentsPage}
                      prevLabel={t('common:actions.previous', {
                        defaultValue: 'Previous',
                      })}
                      nextLabel={t('common:actions.next', {
                        defaultValue: 'Next',
                      })}
                    />
                  )}
              </section>
            )}

            {/* Refunds Tab */}
            {activeTab === 'refunds' && (
              <section className="space-y-3">
                {refundsQuery.isLoading && (
                  <LoadingState
                    label={t('auth:customerBills.loadingRefunds', {
                      defaultValue: 'Loading refunds...',
                    })}
                  />
                )}
                {refundsQuery.isSuccess &&
                  refundsQuery.data.items.length === 0 && (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
                      {t('auth:customerBills.noRefunds', {
                        defaultValue: 'No refund records found.',
                      })}
                    </div>
                  )}
                {refundsQuery.isSuccess &&
                  refundsQuery.data.items.map((refund) => (
                    <div
                      key={refund._id}
                      className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-slate-900">
                            {formatPaiseToInr(refund.amountPaise)}
                            <span className="ml-2 text-xs font-medium text-slate-500">
                              #{refund.refundNumber}
                            </span>
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {formatBusinessDateShort(
                              refund.refundDate,
                              i18n.language
                            )}{' '}
                            ·{' '}
                            {t(
                              `auth:customerBills.methods.${refund.refundMethod}`,
                              {
                                defaultValue: refund.refundMethod.replace(
                                  /_/g,
                                  ' '
                                ),
                              }
                            )}
                            {refund.referenceNumber
                              ? ` · ${refund.referenceNumber}`
                              : ''}
                          </p>
                          {refund.reason && (
                            <p className="text-xs text-slate-600 mt-1">
                              {refund.reason}
                            </p>
                          )}
                        </div>
                        <BillStatusLabel
                          variant="success"
                          label={t('auth:customerBills.paymentStatus.POSTED', {
                            defaultValue: 'Posted',
                          })}
                        />
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={pdfBusyKey !== null}
                          onClick={() =>
                            void runPdfAction(
                              `ref-${refund._id}`,
                              'view',
                              refund.refundNumber,
                              () =>
                                customerPortalApi.fetchRefundReceiptPdf(
                                  refund._id,
                                  false
                                )
                            )
                          }
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            {t('auth:customerBills.viewReceipt', {
                              defaultValue: 'View Receipt',
                            })}
                          </span>
                        </button>
                        <button
                          type="button"
                          disabled={pdfBusyKey !== null}
                          onClick={() =>
                            void runPdfAction(
                              `ref-${refund._id}`,
                              'download',
                              refund.refundNumber,
                              () =>
                                customerPortalApi.fetchRefundReceiptPdf(
                                  refund._id,
                                  true
                                )
                            )
                          }
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            {t('auth:customerBills.downloadPdf', {
                              defaultValue: 'Download PDF',
                            })}
                          </span>
                        </button>
                      </div>
                    </div>
                  ))}
                {refundsQuery.isSuccess &&
                  refundsQuery.data.pagination.totalPages > 1 && (
                    <PaginationControls
                      page={refundsQuery.data.pagination.page}
                      totalPages={refundsQuery.data.pagination.totalPages}
                      onPageChange={setRefundsPage}
                      prevLabel={t('common:actions.previous', {
                        defaultValue: 'Previous',
                      })}
                      nextLabel={t('common:actions.next', {
                        defaultValue: 'Next',
                      })}
                    />
                  )}
              </section>
            )}

            {/* Statement Tab */}
            {activeTab === 'statement' && (
              <section className="space-y-4">
                <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                    <label className="block text-xs font-semibold text-slate-700">
                      <span>
                        {t('auth:customerBills.fromDateLabel', {
                          defaultValue: 'From Date',
                        })}
                      </span>
                      <input
                        type="date"
                        value={statementFrom}
                        max={statementTo}
                        onChange={(e) => setStatementFrom(e.target.value)}
                        className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm text-slate-900"
                      />
                    </label>
                    <label className="block text-xs font-semibold text-slate-700">
                      <span>
                        {t('auth:customerBills.toDateLabel', {
                          defaultValue: 'To Date',
                        })}
                      </span>
                      <input
                        type="date"
                        value={statementTo}
                        min={statementFrom}
                        onChange={(e) => setStatementTo(e.target.value)}
                        className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm text-slate-900"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setAppliedRange({
                          fromDate: statementFrom,
                          toDate: statementTo,
                        })
                      }
                      className="min-h-[42px] rounded-xl bg-teal-600 px-4 text-sm font-semibold text-white hover:bg-teal-700 cursor-pointer"
                    >
                      {t('auth:customerBills.applyRange', {
                        defaultValue: 'Show Statement',
                      })}
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      disabled={pdfBusyKey !== null}
                      onClick={() =>
                        void runPdfAction(
                          'stmt',
                          'view',
                          `Statement ${appliedRange.fromDate} - ${appliedRange.toDate}`,
                          () =>
                            customerPortalApi.fetchStatementPdf({
                              fromDate: appliedRange.fromDate,
                              toDate: appliedRange.toDate,
                              download: false,
                            })
                        )
                      }
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {t('auth:customerBills.viewStatementPdf', {
                          defaultValue: 'View Statement PDF',
                        })}
                      </span>
                    </button>
                    <button
                      type="button"
                      disabled={pdfBusyKey !== null}
                      onClick={() =>
                        void runPdfAction(
                          'stmt',
                          'download',
                          `Statement ${appliedRange.fromDate} - ${appliedRange.toDate}`,
                          () =>
                            customerPortalApi.fetchStatementPdf({
                              fromDate: appliedRange.fromDate,
                              toDate: appliedRange.toDate,
                              download: true,
                            })
                        )
                      }
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {t('auth:customerBills.downloadPdf', {
                          defaultValue: 'Download PDF',
                        })}
                      </span>
                    </button>
                  </div>
                </div>

                {statementQuery.isLoading && (
                  <LoadingState
                    label={t('auth:customerBills.loadingStatement', {
                      defaultValue: 'Loading account statement...',
                    })}
                  />
                )}

                {statementQuery.isSuccess && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-xs">
                      <div>
                        <p className="text-slate-500">
                          {t('auth:customerBills.openingBalanceLabel', {
                            defaultValue: 'Opening Balance',
                          })}
                        </p>
                        <p className="font-bold text-slate-900 tabular-nums mt-0.5">
                          {formatPaiseToInr(
                            Math.abs(
                              statementQuery.data.summary
                                .openingBalanceBeforeRangePaise
                            )
                          )}{' '}
                          <span className="font-medium text-slate-500">
                            {
                              statementQuery.data.summary
                                .openingBalanceBeforeRangeLabel
                            }
                          </span>
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-500">
                          {t('auth:customerBills.periodBilledLabel', {
                            defaultValue: 'Billed',
                          })}
                        </p>
                        <p className="font-bold text-slate-900 tabular-nums mt-0.5">
                          {formatPaiseToInr(
                            statementQuery.data.summary.totalBilledPaise
                          )}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-500">
                          {t('auth:customerBills.periodPaymentsLabel', {
                            defaultValue: 'Payments',
                          })}
                        </p>
                        <p className="font-bold text-emerald-700 tabular-nums mt-0.5">
                          {formatPaiseToInr(
                            statementQuery.data.summary.totalPaymentsPaise
                          )}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-500">
                          {t('auth:customerBills.closingBalanceLabel', {
                            defaultValue: 'Closing Balance',
                          })}
                        </p>
                        <p className="font-bold text-slate-900 tabular-nums mt-0.5">
                          {formatPaiseToInr(
                            Math.abs(
                              statementQuery.data.summary
                                .closingBalanceAtEndDatePaise
                            )
                          )}{' '}
                          <span className="font-medium text-slate-500">
                            {
                              statementQuery.data.summary
                                .closingBalanceAtEndDateLabel
                            }
                          </span>
                        </p>
                      </div>
                    </div>

                    {statementQuery.data.transactions.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
                        {t('auth:customerBills.noStatementTransactions', {
                          defaultValue:
                            'No account entries in the selected date range.',
                        })}
                      </div>
                    ) : (
                      <div className="rounded-2xl border border-slate-200 bg-white overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                            <tr>
                              <th className="py-2.5 px-3 font-semibold">
                                {t('auth:customerBills.colDate', {
                                  defaultValue: 'Date',
                                })}
                              </th>
                              <th className="py-2.5 px-3 font-semibold">
                                {t('auth:customerBills.colDescription', {
                                  defaultValue: 'Description',
                                })}
                              </th>
                              <th className="py-2.5 px-3 font-semibold text-right">
                                {t('auth:customerBills.colDebit', {
                                  defaultValue: 'Debit',
                                })}
                              </th>
                              <th className="py-2.5 px-3 font-semibold text-right">
                                {t('auth:customerBills.colCredit', {
                                  defaultValue: 'Credit',
                                })}
                              </th>
                              <th className="py-2.5 px-3 font-semibold text-right">
                                {t('auth:customerBills.colBalance', {
                                  defaultValue: 'Balance',
                                })}
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {statementQuery.data.transactions.map((row) => (
                              <tr key={row._id}>
                                <td className="py-2.5 px-3 whitespace-nowrap text-slate-700">
                                  {formatBusinessDateShort(
                                    row.businessDate,
                                    i18n.language
                                  )}
                                </td>
                                <td className="py-2.5 px-3 text-slate-800">
                                  <p className="font-medium">
                                    {row.description}
                                  </p>
                                  <p className="text-[11px] text-slate-500">
                                    {row.referenceNumber}
                                  </p>
                                </td>
                                <td className="py-2.5 px-3 text-right tabular-nums text-slate-900">
                                  {row.debitPaise > 0
                                    ? formatPaiseToInr(row.debitPaise)
                                    : '—'}
                                </td>
                                <td className="py-2.5 px-3 text-right tabular-nums text-emerald-700">
                                  {row.creditPaise > 0
                                    ? formatPaiseToInr(row.creditPaise)
                                    : '—'}
                                </td>
                                <td className="py-2.5 px-3 text-right tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                                  {formatPaiseToInr(
                                    Math.abs(row.runningBalancePaise)
                                  )}{' '}
                                  <span className="text-[10px] font-medium text-slate-500">
                                    {row.runningBalanceLabel}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}
              </section>
            )}
          </>
        )}
      </div>

      {/* Invoice Detail Modal */}
      {selectedInvoiceId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={t('auth:customerBills.invoiceDetailTitle', {
            defaultValue: 'Invoice Details',
          })}
        >
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-5 shadow-xl space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {t('auth:customerBills.invoiceDetailTitle', {
                    defaultValue: 'Invoice Details',
                  })}
                </h2>
                {invoiceDetailQuery.data?.invoice.invoiceNumber && (
                  <p className="text-xs text-slate-500">
                    #{invoiceDetailQuery.data.invoice.invoiceNumber}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelectedInvoiceId(null)}
                aria-label={t('common:actions.close', { defaultValue: 'Close' })}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {invoiceDetailQuery.isLoading && (
              <LoadingState
                label={t('auth:customerBills.loadingInvoices', {
                  defaultValue: 'Loading invoice...',
                })}
              />
            )}

            {invoiceDetailQuery.isError && (
              <p className="text-sm text-red-700">
                {t('auth:customerBills.errors.loadFailed', {
                  defaultValue: 'Unable to load this invoice right now.',
                })}
              </p>
            )}

            {invoiceDetailQuery.data && (
              <div className="space-y-4 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-slate-900">
                      {formatMonthHeading(
                        invoiceDetailQuery.data.invoice.billingMonth,
                        i18n.language
                      )}
                    </p>
                    <p className="text-xs text-slate-500">
                      {formatBusinessDateShort(
                        invoiceDetailQuery.data.invoice.issueDate,
                        i18n.language
                      )}{' '}
                      ·{' '}
                      {t('auth:customerBills.dueOn', { defaultValue: 'Due' })}{' '}
                      {formatBusinessDateShort(
                        invoiceDetailQuery.data.invoice.dueDate,
                        i18n.language
                      )}
                    </p>
                  </div>
                  <BillStatusLabel
                    variant={getPaymentStatusVariant(
                      invoiceDetailQuery.data.invoice.paymentStatus
                    )}
                    label={renderInvoiceStatusLabel(
                      invoiceDetailQuery.data.invoice.paymentStatus
                    )}
                  />
                </div>

                {invoiceDetailQuery.data.invoice.invoiceStatus === 'VOIDED' && (
                  <p className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
                    {t('auth:customerBills.voidedNotice', {
                      defaultValue:
                        'This invoice was voided and does not contribute to your outstanding balance.',
                    })}
                    {invoiceDetailQuery.data.invoice.voidReason
                      ? ` (${invoiceDetailQuery.data.invoice.voidReason})`
                      : ''}
                  </p>
                )}

                <div className="space-y-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    {t('auth:customerBills.lineItemsHeading', {
                      defaultValue: 'Items & Charges',
                    })}
                  </h3>
                  <div className="rounded-xl border border-slate-200 divide-y divide-slate-100">
                    {invoiceDetailQuery.data.lines.map((line) => (
                      <div
                        key={line._id}
                        className="p-3 flex items-start justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900">
                            {line.productName || line.description}
                          </p>
                          <p className="text-slate-500 mt-0.5">
                            {line.quantityBase && line.baseUnit
                              ? formatQuantityWithUnit(
                                  line.quantityBase,
                                  line.baseUnit,
                                  line.displayUnit ?? undefined
                                )
                              : line.description}
                            {line.ratePaise
                              ? ` · ${formatPaiseToInr(line.ratePaise)}`
                              : ''}
                          </p>
                        </div>
                        <p className="font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                          {line.lineType === 'DISCOUNT' ? '-' : ''}
                          {formatPaiseToInr(line.lineAmountPaise)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-600">
                      {t('auth:customerBills.invoiceTotalLabel', {
                        defaultValue: 'Invoice Total',
                      })}
                    </span>
                    <span className="font-semibold text-slate-900 tabular-nums">
                      {formatPaiseToInr(
                        invoiceDetailQuery.data.invoice.invoiceTotalPaise
                      )}
                    </span>
                  </div>
                  {invoiceDetailQuery.data.invoice
                    .previousOutstandingSnapshotPaise > 0 && (
                    <div className="flex justify-between">
                      <span className="text-slate-600">
                        {t('auth:customerBills.previousDuesSnapshotLabel', {
                          defaultValue: 'Previous Dues (at issue)',
                        })}
                      </span>
                      <span className="tabular-nums text-slate-700">
                        {formatPaiseToInr(
                          invoiceDetailQuery.data.invoice
                            .previousOutstandingSnapshotPaise
                        )}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-slate-600">
                      {t('auth:customerBills.paidAdjustedLabel', {
                        defaultValue: 'Paid / Adjusted',
                      })}
                    </span>
                    <span className="font-semibold text-emerald-700 tabular-nums">
                      {formatPaiseToInr(
                        invoiceDetailQuery.data.invoice.allocatedAmountPaise
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-slate-200 pt-1.5 text-sm">
                    <span className="font-bold text-slate-900">
                      {t('auth:customerBills.remainingPayableLabel', {
                        defaultValue: 'Remaining Payable',
                      })}
                    </span>
                    <span className="font-bold text-slate-900 tabular-nums">
                      {formatPaiseToInr(
                        invoiceDetailQuery.data.invoice.remainingPayablePaise
                      )}
                    </span>
                  </div>
                </div>

                {invoiceDetailQuery.data.allocations.length > 0 && (
                  <div className="space-y-1.5">
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      {t('auth:customerBills.paymentsAppliedHeading', {
                        defaultValue: 'Payments & Credits Applied',
                      })}
                    </h3>
                    <div className="rounded-xl border border-slate-200 divide-y divide-slate-100 text-xs">
                      {invoiceDetailQuery.data.allocations.map((alloc) => (
                        <div
                          key={alloc._id}
                          className="p-2.5 flex items-center justify-between gap-2"
                        >
                          <div>
                            <p className="font-medium text-slate-800">
                              {alloc.sourceLabel}
                            </p>
                            <p className="text-slate-500">
                              {formatBusinessDateShort(
                                alloc.allocationDate,
                                i18n.language
                              )}
                            </p>
                          </div>
                          <p className="font-semibold text-emerald-700 tabular-nums">
                            {formatPaiseToInr(alloc.allocatedAmountPaise)}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    disabled={pdfBusyKey !== null}
                    onClick={() =>
                      void runPdfAction(
                        `modal-${invoiceDetailQuery.data!.invoice._id}`,
                        'view',
                        invoiceDetailQuery.data!.invoice.invoiceNumber ??
                          invoiceDetailQuery.data!.invoice.billingMonth,
                        () =>
                          customerPortalApi.fetchInvoicePdf(
                            invoiceDetailQuery.data!.invoice._id,
                            false
                          )
                      )
                    }
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-50 cursor-pointer"
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {t('auth:customerBills.viewPdf', {
                        defaultValue: 'View PDF',
                      })}
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={pdfBusyKey !== null}
                    onClick={() =>
                      void runPdfAction(
                        `modal-${invoiceDetailQuery.data!.invoice._id}`,
                        'download',
                        invoiceDetailQuery.data!.invoice.invoiceNumber ??
                          invoiceDetailQuery.data!.invoice.billingMonth,
                        () =>
                          customerPortalApi.fetchInvoicePdf(
                            invoiceDetailQuery.data!.invoice._id,
                            true
                          )
                      )
                    }
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {t('auth:customerBills.downloadPdf', {
                        defaultValue: 'Download PDF',
                      })}
                    </span>
                  </button>
                  {canShareFiles && (
                    <button
                      type="button"
                      disabled={pdfBusyKey !== null}
                      onClick={() =>
                        void runPdfAction(
                          `modal-${invoiceDetailQuery.data!.invoice._id}`,
                          'share',
                          invoiceDetailQuery.data!.invoice.invoiceNumber ??
                            invoiceDetailQuery.data!.invoice.billingMonth,
                          () =>
                            customerPortalApi.fetchInvoicePdf(
                              invoiceDetailQuery.data!.invoice._id,
                              true
                            )
                        )
                      }
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                    >
                      <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {t('auth:customerBills.sharePdf', {
                          defaultValue: 'Share',
                        })}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Authenticated PDF Preview Modal */}
      {previewPdf && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-slate-900/75 p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={previewPdf.title}
        >
          <div className="flex items-center justify-between gap-3 rounded-t-2xl bg-white px-4 py-3 border-b border-slate-200">
            <p className="text-sm font-bold text-slate-900 truncate">
              {previewPdf.title}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  triggerCustomerPdfDownload(
                    previewPdf.blob,
                    previewPdf.filename
                  )
                }
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-teal-600 px-3 text-xs font-semibold text-white hover:bg-teal-700 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {t('auth:customerBills.downloadPdf', {
                    defaultValue: 'Download PDF',
                  })}
                </span>
              </button>
              <button
                type="button"
                onClick={closePreview}
                aria-label={t('common:actions.close', { defaultValue: 'Close' })}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </div>
          {isNative ? (
            <div className="flex-1 rounded-b-2xl bg-slate-100 p-4 flex items-center justify-center">
              <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center space-y-4 shadow-sm">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
                  <FileText className="h-7 w-7" aria-hidden="true" />
                </div>
                <div className="space-y-1">
                  <p className="text-base font-bold text-slate-900">
                    {t('pwa:nativeDocs.pdfReadyTitle', {
                      defaultValue: 'PDF ready on your phone',
                    })}
                  </p>
                  <p className="text-xs font-mono text-slate-500 break-all">
                    {previewPdf.filename}
                  </p>
                  <p className="pt-1 text-xs text-slate-600">
                    {t('pwa:nativeDocs.pdfReadyBody', {
                      defaultValue:
                        'Choose View / Share to open this PDF in a viewer app or send it via WhatsApp, or tap Save to keep a copy on your device.',
                    })}
                  </p>
                </div>
                {pdfNotice && (
                  <p
                    role="status"
                    className="rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-xs text-teal-900"
                  >
                    {pdfNotice}
                  </p>
                )}
                <div className="flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      void shareAuthenticatedDocument({
                        blob: previewPdf.blob,
                        filename: previewPdf.filename,
                        kind: 'pdf',
                        title: previewPdf.title,
                      }).then((res) => {
                        if (res.status === 'unsupported') {
                          setPdfNotice(
                            t('pwa:nativeDocs.noViewerOrShare', {
                              defaultValue:
                                'No compatible PDF viewer or share option was found on this device. Try Save to keep a copy.',
                            })
                          );
                        } else if (res.status === 'failed') {
                          setPdfNotice(res.reason);
                        }
                      })
                    }
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 cursor-pointer"
                  >
                    <Share2 className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {t('pwa:nativeDocs.shareOrOpen', {
                        defaultValue: 'View / Share',
                      })}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void saveAuthenticatedDocument({
                        blob: previewPdf.blob,
                        filename: previewPdf.filename,
                        kind: 'pdf',
                        title: previewPdf.title,
                      }).then((res) => {
                        if (res.status === 'saved') {
                          setPdfNotice(
                            t('pwa:nativeDocs.savedTo', {
                              location: res.locationLabel,
                              defaultValue: 'Saved to {{location}}',
                            })
                          );
                        } else if (res.status === 'fallback_shared') {
                          setPdfNotice(
                            t('pwa:nativeDocs.sharedFallback', {
                              defaultValue:
                                'Opened device options to save or view this document.',
                            })
                          );
                        } else if (
                          res.status === 'failed' &&
                          res.reason !== 'CANCELLED'
                        ) {
                          setPdfNotice(res.reason);
                        }
                      })
                    }
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {t('pwa:nativeDocs.saveToDevice', {
                        defaultValue: 'Save to Device',
                      })}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <iframe
              src={previewPdf.url}
              title={previewPdf.title}
              className="flex-1 w-full rounded-b-2xl bg-slate-100"
            />
          )}
        </div>
      )}
    </CustomerShell>
  );
}

function PaginationControls({
  page,
  totalPages,
  onPageChange,
  prevLabel,
  nextLabel,
}: {
  page: number;
  totalPages: number;
  onPageChange: (next: number) => void;
  prevLabel: string;
  nextLabel: string;
}) {
  return (
    <div className="flex items-center justify-between gap-2 pt-2">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
      >
        <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{prevLabel}</span>
      </button>
      <span className="text-xs font-medium text-slate-600 tabular-nums">
        {page} / {totalPages}
      </span>
      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
        className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
      >
        <span>{nextLabel}</span>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
