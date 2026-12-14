import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowLeft,
  Banknote,
  Download,
  Eye,
  FilePlus2,
  MessageCircle,
  Printer,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { LoadingState } from '../../../components/LoadingState';
import { useAuth } from '../../../hooks/useAuth';
import { AppShell } from '../../../layouts/AppShell';
import { ApiClientError } from '../../../services/apiClient';
import { financeApi } from '../../../services/financeApi';
import type { FulfilmentQuantityBucket } from '../../../types/api';
import {
  formatIstDate,
  formatMobileDisplay,
  formatPaiseToInr,
  formatQuantityWithUnit,
} from '../../../utils/formatters';

import { InvoicePdfPreviewModal } from './InvoicePdfPreviewModal';
import { InvoicePreviewModal } from './InvoicePreviewModal';
import { PaymentFormModal } from './PaymentFormModal';
import {
  WhatsAppShareModal,
  type WhatsAppShareTarget,
} from './WhatsAppShareModal';

function formatFulfilmentBuckets(buckets: FulfilmentQuantityBucket[]): string {
  return buckets
    .map((b) => formatQuantityWithUnit(b.quantityBase, b.baseUnit, b.displayUnit))
    .join(' + ');
}

export function InvoiceDetailPage() {
  const { t } = useTranslation(['finance', 'common']);
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { subscriptionState } = useAuth();
  const isReadOnly = Boolean(subscriptionState?.isReadOnly);
  const queryClient = useQueryClient();

  const [showSourceDeliveries, setShowSourceDeliveries] = useState(false);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [supplementalOpen, setSupplementalOpen] = useState(false);
  const [voidModalOpen, setVoidModalOpen] = useState(false);
  const [voidReason, setVoidReason] = useState('');
  const [voidConfirm, setVoidConfirm] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [pdfModalOpen, setPdfModalOpen] = useState(false);
  const [pdfDownloading, setPdfDownloading] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [whatsappTarget, setWhatsappTarget] =
    useState<WhatsAppShareTarget | null>(null);

  const detailQuery = useQuery({
    queryKey: ['invoice-detail', id],
    queryFn: () => financeApi.getInvoiceDetail(id!),
    enabled: Boolean(id),
  });

  const invalidateAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['invoice-detail', id] }),
      queryClient.invalidateQueries({ queryKey: ['shop-invoices'] }),
      queryClient.invalidateQueries({ queryKey: ['billing-summary'] }),
      queryClient.invalidateQueries({ queryKey: ['billing-completeness'] }),
      queryClient.invalidateQueries({ queryKey: ['customer-account'] }),
      queryClient.invalidateQueries({ queryKey: ['customer-ledger'] }),
      queryClient.invalidateQueries({ queryKey: ['finance-reconciliation'] }),
      queryClient.invalidateQueries({ queryKey: ['shop-dashboard'] }),
      queryClient.invalidateQueries({ queryKey: ['finance-dashboard'] }),
    ]);
  };

  const voidMutation = useMutation({
    mutationFn: (expectedVersion: number) =>
      financeApi.voidInvoice(id!, {
        expectedVersion,
        reason: voidReason.trim(),
        confirm: true,
        operationId: crypto.randomUUID(),
      }),
    onSuccess: async () => {
      setVoidModalOpen(false);
      setVoidReason('');
      setVoidConfirm(false);
      setFeedback(null);
      await invalidateAll();
    },
    onError: (err) => {
      setFeedback(
        err instanceof ApiClientError
          ? err.message
          : t('finance:invoices.detail.voidError')
      );
      setVoidModalOpen(false);
    },
  });

  const reissueMutation = useMutation({
    mutationFn: () =>
      financeApi.reissueInvoice(id!, {
        operationId: crypto.randomUUID(),
      }),
    onSuccess: async (res) => {
      await invalidateAll();
      navigate(`/shop/invoices/${res.invoice._id}`);
    },
    onError: (err) => {
      setFeedback(
        err instanceof ApiClientError
          ? err.message
          : t('finance:invoices.detail.reissueError')
      );
    },
  });

  const detail = detailQuery.data;
  const inv = detail?.invoice;
  const isPeriodClosed = detail?.billingPeriod?.status === 'CLOSED';

  const handleDownloadPdf = async () => {
    if (!inv || pdfDownloading) return;
    setPdfDownloading(true);
    setPdfError(null);
    try {
      await financeApi.downloadInvoicePdf(inv._id);
    } catch (err) {
      setPdfError(
        err instanceof ApiClientError
          ? err.message
          : t('finance:invoices.detail.pdfDownloadError')
      );
    } finally {
      setPdfDownloading(false);
    }
  };

  return (
    <AppShell title={inv?.invoiceNumber ?? t('finance:invoices.detail.pageTitleFallback')}>
      <div className="max-w-4xl space-y-6">
        <div className="no-print flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/shop/billing"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-teal-700"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{t('finance:invoices.detail.backToBills')}</span>
          </Link>

          {inv && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setPdfModalOpen(true)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-teal-300 bg-teal-50 px-3.5 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-100 whitespace-nowrap cursor-pointer"
              >
                <Eye className="h-4 w-4" />
                <span>{t('finance:invoices.detail.previewPdf')}</span>
              </button>

              <button
                type="button"
                disabled={pdfDownloading}
                onClick={() => void handleDownloadPdf()}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 whitespace-nowrap cursor-pointer"
              >
                <Download className="h-4 w-4" />
                <span>
                  {pdfDownloading
                    ? t('common:actions.downloading')
                    : t('finance:invoices.detail.downloadPdf')}
                </span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
              >
                <Printer className="h-4 w-4" />
                <span>{t('finance:invoices.detail.printA4')}</span>
              </button>

              {inv.invoiceStatus === 'POSTED' && (
                <button
                  type="button"
                  onClick={() =>
                    setWhatsappTarget({
                      type: 'MONTHLY_INVOICE',
                      invoiceId: inv._id,
                      titleHint: t('finance:invoices.detail.shareTitleHint', {
                        bill:
                          inv.invoiceNumber ??
                          t('finance:invoices.detail.pageTitleFallback'),
                      }),
                    })
                  }
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap cursor-pointer"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>{t('finance:invoices.detail.shareWhatsapp')}</span>
                </button>
              )}

              {inv.invoiceStatus === 'POSTED' && inv.remainingAmountPaise > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setWhatsappTarget({
                      type: 'OUTSTANDING_REMINDER',
                      customerId: inv.customerId,
                      titleHint: t('finance:invoices.detail.reminderTitleHint', {
                        name: inv.customerSnapshot.fullName,
                      }),
                    })
                  }
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 whitespace-nowrap cursor-pointer"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>{t('finance:invoices.detail.remindDue')}</span>
                </button>
              )}

              {!isReadOnly &&
                inv.invoiceStatus === 'POSTED' &&
                inv.remainingAmountPaise > 0 && (
                  <button
                    type="button"
                    onClick={() => setPaymentModalOpen(true)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap cursor-pointer"
                  >
                    <Banknote className="h-4 w-4" />
                    <span>{t('finance:invoices.detail.recordPayment')}</span>
                  </button>
                )}

              {!isReadOnly &&
                !isPeriodClosed &&
                inv.invoiceStatus === 'POSTED' &&
                (detail?.unbilledDeliveriesInMonthCount ?? 0) > 0 && (
                  <button
                    type="button"
                    onClick={() => setSupplementalOpen(true)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-amber-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-800 whitespace-nowrap cursor-pointer"
                  >
                    <FilePlus2 className="h-4 w-4" />
                    <span>
                      {t('finance:invoices.detail.supplementalBillBtn', {
                        count: detail?.unbilledDeliveriesInMonthCount ?? 0,
                      })}
                    </span>
                  </button>
                )}

              {!isReadOnly &&
                !isPeriodClosed &&
                inv.invoiceStatus === 'POSTED' &&
                inv.allocatedAmountPaise === 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setVoidReason('');
                      setVoidConfirm(false);
                      setVoidModalOpen(true);
                    }}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-red-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 whitespace-nowrap cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span>{t('finance:invoices.detail.voidBillBtn')}</span>
                  </button>
                )}

              {!isReadOnly && !isPeriodClosed && inv.invoiceStatus === 'VOIDED' && (
                <button
                  type="button"
                  disabled={reissueMutation.isPending}
                  onClick={() => reissueMutation.mutate()}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 whitespace-nowrap cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>
                    {reissueMutation.isPending
                      ? t('finance:invoices.detail.reissuing')
                      : t('finance:invoices.detail.reissueReplacement')}
                  </span>
                </button>
              )}
            </div>
          )}
        </div>

        {feedback && (
          <div className="no-print rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{feedback}</span>
          </div>
        )}

        {pdfError && (
          <div className="no-print rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{pdfError}</span>
            </div>
            <button
              type="button"
              disabled={pdfDownloading}
              onClick={() => void handleDownloadPdf()}
              className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-red-300 bg-white px-2.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{t('common:actions.retry')}</span>
            </button>
          </div>
        )}

        {detailQuery.isLoading && (
          <LoadingState label={t('finance:invoices.detail.loading')} />
        )}

        {detailQuery.isError && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            {detailQuery.error instanceof Error
              ? detailQuery.error.message
              : t('finance:invoices.detail.loadError')}
          </div>
        )}

        {detail && inv && (
          <>
            {inv.invoiceStatus === 'POSTED' &&
              inv.allocatedAmountPaise > 0 &&
              !isPeriodClosed && (
                <div className="no-print rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-600">
                  {t('finance:invoices.detail.activeAllocationsNotePrefix', {
                    amount: formatPaiseToInr(inv.allocatedAmountPaise),
                  })}
                  {detail.allocations.some(
                    (al) =>
                      al.allocationStatus === 'ACTIVE' &&
                      al.creditSourceType === 'PAYMENT'
                  ) && (
                    <>
                      {' '}
                      (
                      {detail.allocations
                        .filter(
                          (al) =>
                            al.allocationStatus === 'ACTIVE' &&
                            al.creditSourceType === 'PAYMENT'
                        )
                        .map((al, idx) => (
                          <span key={al._id}>
                            {idx > 0 ? ', ' : ''}
                            <Link
                              to={`/shop/payments/${al.creditSourceId}`}
                              className="font-semibold text-teal-700 underline"
                            >
                              {t('finance:invoices.detail.openPaymentReceipt')}
                            </Link>
                          </span>
                        ))}
                      )
                    </>
                  )}
                  .
                </div>
              )}

            {/* Printable Monthly Milk Bill Sheet */}
            <section className="print-sheet rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
              {inv.invoiceStatus === 'VOIDED' && (
                <div className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs text-red-900">
                  <span className="font-bold">
                    {t('finance:invoices.detail.voidedBannerBadge')}
                  </span>{' '}
                  —{' '}
                  {inv.voidReason ||
                    t('finance:invoices.detail.voidedByOwnerFallback')}{' '}
                  {inv.voidedAt ? `(${formatIstDate(inv.voidedAt, true)})` : ''}
                </div>
              )}

              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
                <div>
                  <p className="text-xs font-semibold tracking-wide text-teal-800">
                    {inv.invoiceType === 'SUPPLEMENTAL'
                      ? t('finance:invoices.detail.supplementalMilkBill')
                      : t('finance:invoices.detail.monthlyMilkBill')}
                  </p>
                  <h1 className="mt-1 text-xl font-bold text-slate-900">
                    {inv.shopSnapshot.shopName}
                  </h1>
                  <p className="mt-1 text-xs text-slate-600">
                    {inv.shopSnapshot.address}, {inv.shopSnapshot.city},{' '}
                    {inv.shopSnapshot.state} - {inv.shopSnapshot.postalCode}
                  </p>
                  <p className="text-xs text-slate-600 font-mono">
                    {formatMobileDisplay(inv.shopSnapshot.mobile)} ·{' '}
                    {inv.shopSnapshot.email}
                  </p>
                </div>

                <div className="text-left sm:text-right text-xs space-y-1">
                  <p className="font-mono text-base font-bold text-slate-900">
                    {inv.invoiceNumber ??
                      t('finance:invoices.detail.draftVoided')}
                  </p>
                  <p className="text-slate-600 font-mono tabular-nums">
                    {t('finance:invoices.detail.monthMeta', {
                      month: inv.billingMonth,
                    })}
                  </p>
                  <p className="text-slate-600 font-mono tabular-nums">
                    {t('finance:invoices.detail.issueDueMeta', {
                      issue: inv.issueDate,
                      due: inv.dueDate,
                    })}
                  </p>
                  <p className="font-semibold text-slate-900">
                    {t('finance:invoices.detail.statusMeta', {
                      status:
                        inv.invoiceStatus === 'VOIDED'
                          ? t('finance:invoices.invoiceStatus.VOIDED')
                          : t(
                              `finance:invoices.paymentStatus.${inv.paymentStatus}`,
                              { defaultValue: inv.paymentStatus.replace(/_/g, ' ') }
                            ),
                    })}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
                <div>
                  <p className="font-semibold text-slate-500">
                    {t('finance:invoices.detail.billedTo')}
                  </p>
                  <p className="mt-1 text-sm font-bold text-slate-900">
                    <Link
                      to={`/shop/customers/${inv.customerId}`}
                      className="hover:text-teal-700"
                    >
                      {inv.customerSnapshot.fullName}
                    </Link>
                  </p>
                  <p className="font-mono text-slate-600">
                    {inv.customerSnapshot.customerCode} ·{' '}
                    {formatMobileDisplay(inv.customerSnapshot.mobile)}
                  </p>
                  <p className="text-slate-600 mt-0.5">
                    {inv.customerSnapshot.addressLine1}
                    {inv.customerSnapshot.locality
                      ? `, ${inv.customerSnapshot.locality}`
                      : ''}
                    , {inv.customerSnapshot.city}
                  </p>
                </div>

                <div className="sm:text-right">
                  <p className="font-semibold text-slate-500">
                    {detail.fulfilmentSummary?.hasStorePickup
                      ? t('finance:invoices.fulfilment.summaryTitle')
                      : t('finance:invoices.detail.deliverySummary')}
                  </p>
                  <p className="mt-1 font-mono text-slate-800 tabular-nums">
                    {t('finance:invoices.detail.daysVisits', {
                      days: inv.deliveredCalendarDaysCount,
                      visits: inv.deliveredVisitsCount,
                    })}
                  </p>
                  <p className="font-mono text-slate-600 tabular-nums">
                    {t('finance:invoices.detail.billedItemsCount', {
                      count: inv.sourceDeliveryItemCount,
                    })}
                  </p>
                  {detail.fulfilmentSummary?.hasStorePickup && (
                    <div className="mt-1 space-y-0.5 text-[11px] font-mono text-slate-600 tabular-nums">
                      {detail.fulfilmentSummary.hasHomeDelivery && (
                        <p>
                          {t('finance:invoices.fulfilment.homeDelivery')}:{' '}
                          {formatFulfilmentBuckets(
                            detail.fulfilmentSummary.homeDeliveryQuantityByUnit
                          )}
                        </p>
                      )}
                      <p>
                        {t('finance:invoices.fulfilment.storePickup')}:{' '}
                        {formatFulfilmentBuckets(
                          detail.fulfilmentSummary.storePickupQuantityByUnit
                        )}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-3.5 py-2.5 font-semibold">
                        {t('finance:invoices.detail.linesTable.itemDescription')}
                      </th>
                      <th className="px-3.5 py-2.5 font-semibold text-right">
                        {t('finance:invoices.detail.linesTable.qty')}
                      </th>
                      <th className="px-3.5 py-2.5 font-semibold text-right">
                        {t('finance:invoices.detail.linesTable.rate')}
                      </th>
                      <th className="px-3.5 py-2.5 font-semibold text-right">
                        {t('finance:invoices.detail.linesTable.amount')}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {detail.lines.map((line) => (
                      <tr key={line._id}>
                        <td className="px-3.5 py-2.5">
                          <p className="font-semibold text-slate-900">
                            {line.description}
                          </p>
                          {(line.lineType === 'DELIVERY' ||
                            line.lineType === 'DELIVERY_GROUP') &&
                            line.deliveredOccurrenceCount !== undefined && (
                              <p className="text-[11px] text-slate-500">
                                {detail.fulfilmentSummary?.hasStorePickup
                                  ? line.fulfilmentMode === 'STORE_PICKUP'
                                    ? `${t('finance:invoices.fulfilment.storePickup')} · ${t(
                                        'finance:invoices.fulfilment.pickupItemsSub',
                                        { count: line.deliveredOccurrenceCount }
                                      )}`
                                    : `${t('finance:invoices.fulfilment.homeDelivery')} · ${t(
                                        'finance:invoices.detail.linesTable.deliveryItemsSub',
                                        { count: line.deliveredOccurrenceCount }
                                      )}`
                                  : t(
                                      'finance:invoices.detail.linesTable.deliveryItemsSub',
                                      { count: line.deliveredOccurrenceCount }
                                    )}
                              </p>
                            )}
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-mono tabular-nums text-slate-700">
                          {line.quantityBase != null && line.baseUnit
                            ? formatQuantityWithUnit(
                                line.quantityBase,
                                line.baseUnit,
                                line.displayUnit ?? undefined
                              )
                            : '—'}
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-mono tabular-nums text-slate-700">
                          {line.ratePaise != null
                            ? formatPaiseToInr(line.ratePaise)
                            : '—'}
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-mono font-semibold tabular-nums text-slate-900">
                          {line.lineAmountPaise < 0
                            ? `-${formatPaiseToInr(Math.abs(line.lineAmountPaise))}`
                            : formatPaiseToInr(line.lineAmountPaise)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 border-t border-slate-200 pt-4">
                <div className="space-y-2 text-xs text-slate-600">
                  {inv.shopSnapshot.showPaymentInstructionsOnInvoice && (
                    <div className="space-y-1">
                      <p className="font-semibold text-slate-800">
                        {t('finance:invoices.detail.paymentInstructions')}
                      </p>
                      {inv.shopSnapshot.upiId && (
                        <p className="font-mono text-slate-800">
                          {t('finance:invoices.detail.upiPrefix', {
                            upiId: inv.shopSnapshot.upiId,
                          })}
                          {inv.shopSnapshot.upiDisplayName
                            ? ` (${inv.shopSnapshot.upiDisplayName})`
                            : ''}
                        </p>
                      )}
                      {inv.shopSnapshot.bankPaymentInstructions && (
                        <p className="whitespace-pre-line">
                          {inv.shopSnapshot.bankPaymentInstructions}
                        </p>
                      )}
                    </div>
                  )}
                  {inv.shopSnapshot.invoiceFooterNote && (
                    <p className="text-slate-500 pt-1">
                      {inv.shopSnapshot.invoiceFooterNote}
                    </p>
                  )}
                </div>

                <div className="rounded-xl bg-slate-50 p-4 space-y-1.5 text-xs">
                  {detail.fulfilmentSummary?.isMixedFulfilment && (
                    <>
                      <div className="flex justify-between text-slate-600">
                        <span>{t('finance:invoices.fulfilment.homeDeliverySubtotal')}</span>
                        <span className="font-mono tabular-nums">
                          {formatPaiseToInr(detail.fulfilmentSummary.homeDeliverySubtotalPaise)}
                        </span>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span>{t('finance:invoices.fulfilment.storePickupSubtotal')}</span>
                        <span className="font-mono tabular-nums">
                          {formatPaiseToInr(detail.fulfilmentSummary.storePickupSubtotalPaise)}
                        </span>
                      </div>
                    </>
                  )}
                  <div className="flex justify-between">
                    <span className="text-slate-600">
                      {detail.fulfilmentSummary?.isMixedFulfilment
                        ? t('finance:invoices.fulfilment.combinedSubtotal')
                        : detail.fulfilmentSummary?.hasStorePickup
                        ? t('finance:invoices.fulfilment.storePickupSubtotal')
                        : t('finance:invoices.detail.totals.deliverySubtotal')}
                    </span>
                    <span className="font-mono font-semibold tabular-nums">
                      {formatPaiseToInr(inv.deliverySubtotalPaise)}
                    </span>
                  </div>
                  {inv.additionalChargePaise > 0 && (
                    <div className="flex justify-between">
                      <span className="text-slate-600">
                        {t('finance:invoices.detail.totals.additionalCharge')}
                      </span>
                      <span className="font-mono tabular-nums">
                        +{formatPaiseToInr(inv.additionalChargePaise)}
                      </span>
                    </div>
                  )}
                  {inv.discountPaise > 0 && (
                    <div className="flex justify-between">
                      <span className="text-slate-600">
                        {t('finance:invoices.detail.totals.discount')}
                      </span>
                      <span className="font-mono text-emerald-700 tabular-nums">
                        -{formatPaiseToInr(inv.discountPaise)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-slate-200 pt-1.5 text-sm font-bold text-slate-900">
                    <span>
                      {t('finance:invoices.detail.totals.currentBillTotal')}
                    </span>
                    <span className="font-mono tabular-nums">
                      {formatPaiseToInr(inv.invoiceTotalPaise)}
                    </span>
                  </div>
                  {inv.shopSnapshot.showPreviousBalanceOnInvoice && (
                    <div className="flex justify-between text-slate-600">
                      <span>
                        {t('finance:invoices.detail.totals.previousUnpaidDues')}
                      </span>
                      <span className="font-mono tabular-nums">
                        {formatPaiseToInr(inv.previousBalanceSnapshotPaise)}
                      </span>
                    </div>
                  )}
                  {inv.advanceAppliedPaiseAtIssue > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <span>
                        {t(
                          'finance:invoices.detail.totals.advanceCreditApplied'
                        )}
                      </span>
                      <span className="font-mono tabular-nums">
                        -{formatPaiseToInr(inv.advanceAppliedPaiseAtIssue)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-slate-200 pt-1.5 font-semibold text-teal-800">
                    <span>
                      {t('finance:invoices.detail.totals.remainingBalance')}
                    </span>
                    <span className="font-mono tabular-nums">
                      {inv.invoiceStatus === 'VOIDED'
                        ? formatPaiseToInr(0)
                        : formatPaiseToInr(inv.remainingAmountPaise)}
                    </span>
                  </div>
                </div>
              </div>
            </section>

            {/* Supplemental Bills */}
            {detail.supplementalInvoices.length > 0 && (
              <section className="no-print rounded-2xl border border-slate-200 bg-white p-5 space-y-2.5">
                <h2 className="text-sm font-semibold text-slate-900">
                  {t('finance:invoices.detail.linkedSupplemental')}
                </h2>
                <div className="space-y-1.5 text-xs">
                  {detail.supplementalInvoices.map((sup) => (
                    <div
                      key={sup._id}
                      className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2"
                    >
                      <Link
                        to={`/shop/invoices/${sup._id}`}
                        className="font-mono font-semibold text-teal-700 hover:underline"
                      >
                        {sup.invoiceNumber ?? sup._id.slice(-6)}
                      </Link>
                      <span className="font-mono tabular-nums">
                        {sup.issueDate} · {formatPaiseToInr(sup.invoiceTotalPaise)} ·{' '}
                        {t(`finance:invoices.invoiceStatus.${sup.invoiceStatus}`, {
                          defaultValue: sup.invoiceStatus,
                        })}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Payment Allocations */}
            <section className="no-print rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
              <h2 className="text-sm font-semibold text-slate-900">
                {t('finance:invoices.detail.allocations.title', {
                  count: detail.allocations.length,
                })}
              </h2>
              {detail.allocations.length === 0 ? (
                <p className="text-xs text-slate-500">
                  {t('finance:invoices.detail.allocations.empty')}
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                    <thead className="bg-slate-50 text-slate-600">
                      <tr>
                        <th className="px-3 py-2 font-semibold">
                          {t('finance:invoices.detail.allocations.date')}
                        </th>
                        <th className="px-3 py-2 font-semibold">
                          {t('finance:invoices.detail.allocations.source')}
                        </th>
                        <th className="px-3 py-2 font-semibold text-right">
                          {t('finance:invoices.detail.allocations.amount')}
                        </th>
                        <th className="px-3 py-2 font-semibold">
                          {t('finance:invoices.detail.allocations.status')}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {detail.allocations.map((al) => (
                        <tr key={al._id}>
                          <td className="px-3 py-2 font-mono tabular-nums">
                            {al.allocationDate}
                          </td>
                          <td className="px-3 py-2">
                            {al.creditSourceType === 'PAYMENT' ? (
                              <Link
                                to={`/shop/payments/${al.creditSourceId}`}
                                className="font-semibold text-teal-700 hover:underline"
                              >
                                {t(
                                  'finance:invoices.detail.allocations.paymentReceipt'
                                )}
                              </Link>
                            ) : (
                              t(
                                `finance:invoices.creditSourceType.${al.creditSourceType}`,
                                {
                                  defaultValue: al.creditSourceType.replace(
                                    /_/g,
                                    ' '
                                  ),
                                }
                              )
                            )}
                          </td>
                          <td className="px-3 py-2 text-right font-mono font-semibold tabular-nums">
                            {formatPaiseToInr(al.allocatedAmountPaise)}
                          </td>
                          <td className="px-3 py-2">
                            <span
                              className={
                                al.allocationStatus === 'ACTIVE'
                                  ? 'text-emerald-700 font-semibold'
                                  : 'text-slate-500'
                              }
                            >
                              {t(
                                `finance:invoices.allocationStatus.${al.allocationStatus}`,
                                { defaultValue: al.allocationStatus }
                              )}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Expandable Source Deliveries */}
            <section className="no-print rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">
                  {t('finance:invoices.detail.sourceDeliveries.title', {
                    count: detail.sourceDeliveries.length,
                  })}
                </h2>
                <button
                  type="button"
                  onClick={() => setShowSourceDeliveries((v) => !v)}
                  className="text-xs font-semibold text-teal-700 hover:underline cursor-pointer"
                >
                  {showSourceDeliveries
                    ? t('finance:invoices.detail.sourceDeliveries.hideItems')
                    : t(
                        'finance:invoices.detail.sourceDeliveries.showAllItems'
                      )}
                </button>
              </div>
              {showSourceDeliveries && (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                    <thead className="bg-slate-50 text-slate-600">
                      <tr>
                        <th className="px-3 py-2 font-semibold">
                          {t(
                            'finance:invoices.detail.sourceDeliveries.dateShift'
                          )}
                        </th>
                        <th className="px-3 py-2 font-semibold">
                          {t('finance:invoices.detail.sourceDeliveries.product')}
                        </th>
                        <th className="px-3 py-2 font-semibold">
                          {t('finance:invoices.detail.sourceDeliveries.type')}
                        </th>
                        {detail.fulfilmentSummary?.hasStorePickup && (
                          <th className="px-3 py-2 font-semibold">
                            {t('finance:invoices.fulfilment.modeCol')}
                          </th>
                        )}
                        <th className="px-3 py-2 font-semibold text-right">
                          {t(
                            'finance:invoices.detail.sourceDeliveries.deliveredQty'
                          )}
                        </th>
                        <th className="px-3 py-2 font-semibold text-right">
                          {t('finance:invoices.detail.sourceDeliveries.amount')}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {detail.sourceDeliveries.map((src) => (
                        <tr key={src._id}>
                          <td className="px-3 py-2 font-mono tabular-nums">
                            {src.deliveryDate} ·{' '}
                            {t(`common:shifts.${src.deliveryShift}`, {
                              defaultValue: src.deliveryShift,
                            })}
                          </td>
                          <td className="px-3 py-2 font-medium text-slate-900">
                            {src.productNameSnapshot}
                          </td>
                          <td className="px-3 py-2 text-slate-600">
                            {src.sourceType === 'EXTRA_ORDER'
                              ? t(
                                  'finance:invoices.detail.sourceDeliveries.extraOrder'
                                )
                              : t(
                                  'finance:invoices.detail.sourceDeliveries.recurring'
                                )}
                          </td>
                          {detail.fulfilmentSummary?.hasStorePickup && (
                            <td className="px-3 py-2 text-slate-600">
                              {src.fulfilmentMode === 'STORE_PICKUP'
                                ? t('finance:invoices.fulfilment.storePickup')
                                : t('finance:invoices.fulfilment.homeDelivery')}
                            </td>
                          )}
                          <td className="px-3 py-2 text-right font-mono tabular-nums">
                            <span>
                              {formatQuantityWithUnit(
                                src.deliveredQuantityBase,
                                src.baseUnitSnapshot,
                                src.displayUnitSnapshot
                              )}
                            </span>
                            {(src.extraQuantityBase ?? 0) > 0 && (
                              <span className="block text-[11px] text-teal-800">
                                {t('finance:invoices.fulfilment.includesExtra', {
                                  qty: formatQuantityWithUnit(
                                    src.extraQuantityBase!,
                                    src.baseUnitSnapshot,
                                    src.displayUnitSnapshot
                                  ),
                                })}
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-2 text-right font-mono font-semibold tabular-nums">
                            {formatPaiseToInr(src.actualAmountPaise)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Audit History */}
            <section className="no-print rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
              <h2 className="text-sm font-semibold text-slate-900">
                {t('finance:invoices.detail.auditTrail')}
              </h2>
              <div className="space-y-2 text-xs">
                {detail.auditHistory.map((ev) => (
                  <div
                    key={ev._id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 px-3.5 py-2"
                  >
                    <div>
                      <span className="font-mono font-semibold text-slate-900">
                        {ev.eventType}
                      </span>
                      {ev.reason && (
                        <span className="text-slate-600"> · {ev.reason}</span>
                      )}
                    </div>
                    <span className="font-mono text-[11px] text-slate-500">
                      {formatIstDate(ev.createdAt, true)}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}
      </div>

      {paymentModalOpen && inv && (
        <PaymentFormModal
          initialCustomerId={inv.customerId}
          initialCustomerName={inv.customerSnapshot.fullName}
          initialAmountPaise={inv.remainingAmountPaise}
          initialTargetInvoiceId={inv._id}
          onClose={() => setPaymentModalOpen(false)}
          onSuccess={() => void invalidateAll()}
        />
      )}

      {supplementalOpen && inv && (
        <InvoicePreviewModal
          customerId={inv.customerId}
          customerName={inv.customerSnapshot.fullName}
          billingMonth={inv.billingMonth}
          invoiceType="SUPPLEMENTAL"
          supplementsInvoiceId={inv._id}
          onClose={() => setSupplementalOpen(false)}
          onGenerated={(newId) => {
            setSupplementalOpen(false);
            navigate(`/shop/invoices/${newId}`);
          }}
        />
      )}

      {voidModalOpen && inv && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              if (!voidConfirm) return;
              voidMutation.mutate(inv.version);
            }}
            className="w-full max-w-md rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200 p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">
                {t('finance:invoices.detail.voidModal.title', {
                  bill: inv.invoiceNumber ?? '',
                })}
              </h3>
              <button
                type="button"
                onClick={() => setVoidModalOpen(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              {t('finance:invoices.detail.voidModal.description')}
            </p>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t('finance:invoices.detail.voidModal.reasonLabel')}
              </label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={300}
                value={voidReason}
                onChange={(e) => setVoidReason(e.target.value)}
                placeholder={t(
                  'finance:invoices.detail.voidModal.reasonPlaceholder'
                )}
                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
            <label className="flex items-start gap-2 text-xs text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={voidConfirm}
                onChange={(e) => setVoidConfirm(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-red-700"
              />
              <span>{t('finance:invoices.detail.voidModal.confirmLabel')}</span>
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setVoidModalOpen(false)}
                className="min-h-[40px] rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                {t('common:actions.cancel')}
              </button>
              <button
                type="submit"
                disabled={
                  !voidConfirm ||
                  voidReason.trim().length < 3 ||
                  voidMutation.isPending
                }
                className="min-h-[40px] rounded-xl bg-red-700 px-4 text-xs font-semibold text-white hover:bg-red-800 disabled:opacity-50 cursor-pointer"
              >
                {voidMutation.isPending
                  ? t('finance:invoices.detail.voidModal.voiding')
                  : t('finance:invoices.detail.voidModal.confirmVoid')}
              </button>
            </div>
          </form>
        </div>
      )}
      {pdfModalOpen && inv && (
        <InvoicePdfPreviewModal
          invoiceId={inv._id}
          invoiceNumber={inv.invoiceNumber}
          customerName={inv.customerSnapshot.fullName}
          billingMonth={inv.billingMonth}
          onClose={() => setPdfModalOpen(false)}
          onPrintFallback={() => {
            setPdfModalOpen(false);
            window.setTimeout(() => window.print(), 150);
          }}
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
