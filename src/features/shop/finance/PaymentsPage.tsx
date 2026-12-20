import { useQuery } from '@tanstack/react-query';
import {
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  MessageCircle,
  Plus,
  Printer,
  Search,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router-dom';
import { EmptyState } from '../../../components/EmptyState';
import { LoadingState } from '../../../components/LoadingState';
import { useAuth } from '../../../hooks/useAuth';
import { AppShell } from '../../../layouts/AppShell';
import { ApiClientError } from '../../../services/apiClient';
import { financeApi } from '../../../services/financeApi';
import type { CustomerPaymentRecord, PaymentMethod } from '../../../types/api';
import {
  formatPaiseToInr,
  formatPaymentMethodLabel,
} from '../../../utils/formatters';
import { PaymentFormModal } from './PaymentFormModal';
import { ReceiptPdfPreviewModal } from './ReceiptPdfPreviewModal';
import {
  WhatsAppShareModal,
  type WhatsAppShareTarget,
} from './WhatsAppShareModal';

export function PaymentsPage() {
  const { t } = useTranslation(['finance', 'common']);
  const { subscriptionState } = useAuth();
  const isReadOnly = Boolean(subscriptionState?.isReadOnly);
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'ALL' | PaymentMethod>('ALL');
  const [paymentStatus, setPaymentStatus] = useState<string>('ALL');
  const [showFiltersPanel, setShowFiltersPanel] = useState(false);
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    if (searchParams.get('add') === '1' && !isReadOnly) {
      setModalOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete('add');
      setSearchParams(next, { replace: true });
    }
  }, [isReadOnly, searchParams, setSearchParams]);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [previewTarget, setPreviewTarget] = useState<{
    payment: CustomerPaymentRecord;
    autoPrint: boolean;
  } | null>(null);
  const [whatsappTarget, setWhatsappTarget] =
    useState<WhatsAppShareTarget | null>(null);

  const handleDownloadPdf = async (p: CustomerPaymentRecord) => {
    if (downloadingId) return;
    setDownloadingId(p._id);
    setPdfError(null);
    try {
      await financeApi.downloadPaymentReceiptPdf(p._id);
    } catch (err) {
      setPdfError(
        err instanceof ApiClientError
          ? err.message
          : t('finance:payments.page.pdfError')
      );
    } finally {
      setDownloadingId(null);
    }
  };

  useEffect(() => {
    const t = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 250);
    return () => window.clearTimeout(t);
  }, [search]);

  const paymentsQuery = useQuery({
    queryKey: [
      'shop-payments',
      debouncedSearch,
      fromDate,
      toDate,
      paymentMethod,
      paymentStatus,
      page,
    ],
    queryFn: () =>
      financeApi.listPayments({
        search: debouncedSearch || undefined,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
        paymentMethod: paymentMethod === 'ALL' ? undefined : paymentMethod,
        paymentStatus: paymentStatus === 'ALL' ? undefined : paymentStatus,
        page,
        limit: 25,
      }),
  });

  return (
    <AppShell title={t('finance:payments.page.pageTitle')}>
      <div className="space-y-6">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-base font-semibold text-slate-900">
                {t('finance:payments.page.heading')}
              </h1>
              <p className="text-xs text-slate-600">
                {t('finance:payments.page.subtitle')}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {!isReadOnly && (
                <button
                  type="button"
                  onClick={() => setModalOpen(true)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>{t('finance:payments.page.recordPayment')}</span>
                </button>
              )}
              <button
                type="button"
                aria-expanded={showFiltersPanel}
                onClick={() => setShowFiltersPanel((prev) => !prev)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {showFiltersPanel ? (
                  <ChevronUp className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{t('finance:payments.page.simplified.filtersAndExport')}</span>
              </button>
            </div>
          </div>

          {/* Primary Search */}
          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              enterKeyHint="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('finance:payments.page.filters.searchPlaceholder')}
              className="min-h-[44px] w-full rounded-xl border border-slate-300 pl-9 pr-3 text-sm sm:text-xs focus:border-teal-700 focus:outline-none"
            />
          </div>

          {/* Collapsible Date, Method, Status Filters & CSV Export */}
          {showFiltersPanel && (
            <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 sm:grid-cols-5">
              <input
                type="date"
                value={fromDate}
                onChange={(e) => {
                  setFromDate(e.target.value);
                  setPage(1);
                }}
                aria-label={t('finance:payments.page.filters.fromDateAria')}
                className="min-h-[42px] rounded-xl border border-slate-300 px-3 font-mono text-xs bg-white"
              />
              <input
                type="date"
                value={toDate}
                onChange={(e) => {
                  setToDate(e.target.value);
                  setPage(1);
                }}
                aria-label={t('finance:payments.page.filters.toDateAria')}
                className="min-h-[42px] rounded-xl border border-slate-300 px-3 font-mono text-xs bg-white"
              />
              <select
                value={paymentMethod}
                onChange={(e) => {
                  setPaymentMethod(e.target.value as 'ALL' | PaymentMethod);
                  setPage(1);
                }}
                className="min-h-[42px] rounded-xl border border-slate-300 px-2.5 text-xs bg-white"
              >
                <option value="ALL">
                  {t('finance:payments.page.filters.allModes')}
                </option>
                <option value="CASH">{t('common:paymentMethods.CASH')}</option>
                <option value="UPI">{t('common:paymentMethods.UPI')}</option>
                <option value="BANK_TRANSFER">
                  {t('finance:payments.page.filters.bankShort')}
                </option>
                <option value="CHEQUE">
                  {t('common:paymentMethods.CHEQUE')}
                </option>
                <option value="OTHER">{t('common:paymentMethods.OTHER')}</option>
              </select>
              <select
                value={paymentStatus}
                onChange={(e) => {
                  setPaymentStatus(e.target.value);
                  setPage(1);
                }}
                className="min-h-[42px] rounded-xl border border-slate-300 px-2.5 text-xs bg-white"
              >
                <option value="ALL">
                  {t('finance:payments.page.filters.allStatus')}
                </option>
                <option value="POSTED">
                  {t('finance:payments.paymentStatus.POSTED')}
                </option>
                <option value="REVERSED">
                  {t('finance:payments.paymentStatus.REVERSED')}
                </option>
              </select>
              <button
                type="button"
                onClick={() =>
                  void financeApi.exportPaymentsCsv({
                    search: debouncedSearch || undefined,
                    fromDate: fromDate || undefined,
                    toDate: toDate || undefined,
                    paymentMethod:
                      paymentMethod === 'ALL' ? undefined : paymentMethod,
                    paymentStatus:
                      paymentStatus === 'ALL' ? undefined : paymentStatus,
                  })
                }
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>{t('finance:payments.page.exportCsv')}</span>
              </button>
            </div>
          )}

          {paymentsQuery.isLoading && (
            <LoadingState label={t('finance:payments.page.loading')} />
          )}

          {pdfError && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
              {pdfError}
            </div>
          )}

          {paymentsQuery.isError && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
              {paymentsQuery.error instanceof Error
                ? paymentsQuery.error.message
                : t('finance:payments.page.loadError')}
            </div>
          )}

          {paymentsQuery.data && paymentsQuery.data.items.length === 0 && (
            <EmptyState
              title={t('finance:payments.page.empty.title')}
              description={t('finance:payments.page.empty.description')}
            />
          )}

          {paymentsQuery.data && paymentsQuery.data.items.length > 0 && (
            <>
              {/* Mobile Receipt Cards */}
              <div className="space-y-3 md:hidden">
                {paymentsQuery.data.items.map((p) => (
                  <div
                    key={p._id}
                    className="rounded-xl border border-slate-200 bg-white p-4 space-y-3 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Link
                          to={`/shop/payments/${p._id}`}
                          className="font-mono font-bold text-teal-700 hover:underline"
                        >
                          {p.paymentNumber}
                        </Link>
                        <p className="font-semibold text-slate-900 mt-0.5">
                          {p.customer?.fullName ??
                            t('finance:payments.page.table.customerFallback')}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {p.paymentDate} · {formatPaymentMethodLabel(p.paymentMethod)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono text-base font-bold text-slate-900 tabular-nums">
                          {formatPaiseToInr(p.amountPaise)}
                        </p>
                        <p
                          className={
                            p.paymentStatus === 'POSTED'
                              ? 'font-semibold text-emerald-700'
                              : 'font-semibold text-slate-500'
                          }
                        >
                          {p.paymentStatus === 'POSTED'
                            ? t('finance:payments.paymentStatus.POSTED')
                            : t('finance:payments.paymentStatus.REVERSED')}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewTarget({ payment: p, autoPrint: false })
                        }
                        className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-teal-200 bg-teal-50 px-2.5 text-xs font-semibold text-teal-800 cursor-pointer"
                      >
                        <Eye className="h-4 w-4" aria-hidden="true" />
                        <span>{t('finance:payments.page.actions.preview')}</span>
                      </button>
                      <button
                        type="button"
                        disabled={downloadingId === p._id}
                        onClick={() => void handleDownloadPdf(p)}
                        className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl bg-teal-700 px-2.5 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
                      >
                        <Download className="h-4 w-4" aria-hidden="true" />
                        <span>
                          {downloadingId === p._id
                            ? t('finance:payments.page.actions.saving')
                            : t('finance:payments.page.actions.pdf')}
                        </span>
                      </button>
                      {p.paymentStatus === 'POSTED' && (
                        <button
                          type="button"
                          onClick={() =>
                            setWhatsappTarget({
                              type: 'PAYMENT_RECEIPT',
                              paymentId: p._id,
                              titleHint: t(
                                'finance:payments.page.actions.shareHint',
                                { number: p.paymentNumber }
                              ),
                            })
                          }
                          className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-emerald-300 bg-emerald-50 px-2.5 text-xs font-semibold text-emerald-800 cursor-pointer"
                        >
                          <MessageCircle className="h-4 w-4" aria-hidden="true" />
                          <span>{t('finance:payments.page.actions.whatsapp')}</span>
                        </button>
                      )}
                      <Link
                        to={`/shop/payments/${p._id}`}
                        className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-700"
                      >
                        {t('finance:payments.page.simplified.openReceipt')}
                      </Link>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Receipts Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-3.5 py-2.5 font-semibold">
                        {t('finance:payments.page.table.receiptNumber')}
                      </th>
                      <th className="px-3.5 py-2.5 font-semibold">
                        {t('finance:payments.page.table.date')}
                      </th>
                      <th className="px-3.5 py-2.5 font-semibold">
                        {t('finance:payments.page.table.customer')}
                      </th>
                      <th className="px-3.5 py-2.5 font-semibold">
                        {t('finance:payments.page.table.modeRef')}
                      </th>
                      <th className="px-3.5 py-2.5 font-semibold text-right">
                        {t('finance:payments.page.table.amount')}
                      </th>
                      <th className="px-3.5 py-2.5 font-semibold text-right">
                        {t('finance:payments.page.table.allocated')}
                      </th>
                      <th className="px-3.5 py-2.5 font-semibold text-right">
                        {t('finance:payments.page.table.unapplied')}
                      </th>
                      <th className="px-3.5 py-2.5 font-semibold">
                        {t('finance:payments.page.table.status')}
                      </th>
                      <th className="px-3.5 py-2.5 font-semibold text-right">
                        {t('finance:payments.page.table.receiptPdf')}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {paymentsQuery.data.items.map((p) => (
                      <tr key={p._id} className="hover:bg-slate-50/70">
                        <td className="px-3.5 py-2.5 font-mono">
                          <Link
                            to={`/shop/payments/${p._id}`}
                            className="font-semibold text-teal-700 hover:underline"
                          >
                            {p.paymentNumber}
                          </Link>
                        </td>
                        <td className="px-3.5 py-2.5 font-mono tabular-nums text-slate-700">
                          {p.paymentDate}
                        </td>
                        <td className="px-3.5 py-2.5">
                          <Link
                            to={`/shop/customers/${p.customerId}`}
                            className="font-semibold text-slate-900 hover:text-teal-700"
                          >
                            {p.customer?.fullName ??
                              t('finance:payments.page.table.customerFallback')}
                          </Link>
                          <p className="font-mono text-[11px] text-slate-500">
                            {p.customer?.customerCode ?? ''}
                          </p>
                        </td>
                        <td className="px-3.5 py-2.5">
                          <span className="font-medium text-slate-800">
                            {formatPaymentMethodLabel(p.paymentMethod)}
                          </span>
                          {p.referenceNumber && (
                            <p className="font-mono text-[11px] text-slate-500">
                              {p.referenceNumber}
                            </p>
                          )}
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-mono font-semibold tabular-nums text-slate-900">
                          {formatPaiseToInr(p.amountPaise)}
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-mono tabular-nums text-slate-700">
                          {formatPaiseToInr(p.allocatedAmountPaise)}
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-mono tabular-nums text-sky-800">
                          {formatPaiseToInr(p.unappliedAmountPaise)}
                        </td>
                        <td className="px-3.5 py-2.5">
                          <span
                            className={
                              p.paymentStatus === 'POSTED'
                                ? 'font-semibold text-emerald-700'
                                : 'font-semibold text-slate-500'
                            }
                          >
                            {p.paymentStatus === 'POSTED'
                              ? t('finance:payments.paymentStatus.POSTED')
                              : t('finance:payments.paymentStatus.REVERSED')}
                          </span>
                        </td>
                        <td className="px-3.5 py-2.5 text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewTarget({ payment: p, autoPrint: false })
                              }
                              className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-800 hover:bg-teal-100 whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>
                                {t('finance:payments.page.actions.preview')}
                              </span>
                            </button>
                            <button
                              type="button"
                              disabled={downloadingId === p._id}
                              onClick={() => void handleDownloadPdf(p)}
                              aria-label={t(
                                'finance:payments.page.actions.downloadAria',
                                { number: p.paymentNumber }
                              )}
                              className="inline-flex min-h-[32px] items-center gap-1 rounded-lg bg-teal-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-teal-800 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <Download className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>
                                {downloadingId === p._id
                                  ? t('finance:payments.page.actions.saving')
                                  : t('finance:payments.page.actions.pdf')}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewTarget({ payment: p, autoPrint: true })
                              }
                              aria-label={t(
                                'finance:payments.page.actions.printAria',
                                { number: p.paymentNumber }
                              )}
                              className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>
                                {t('finance:payments.page.actions.print')}
                              </span>
                            </button>
                            {p.paymentStatus === 'POSTED' && (
                              <button
                                type="button"
                                onClick={() =>
                                  setWhatsappTarget({
                                    type: 'PAYMENT_RECEIPT',
                                    paymentId: p._id,
                                    titleHint: t(
                                      'finance:payments.page.actions.shareHint',
                                      { number: p.paymentNumber }
                                    ),
                                  })
                                }
                                aria-label={t(
                                  'finance:payments.page.actions.whatsappAria',
                                  { number: p.paymentNumber }
                                )}
                                className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>
                                  {t('finance:payments.page.actions.whatsapp')}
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

              {paymentsQuery.data.pagination.totalPages > 1 && (
                <div className="flex items-center justify-between pt-2 text-xs text-slate-600">
                  <span className="tabular-nums">
                    {t('finance:payments.page.pagination.summary', {
                      page: paymentsQuery.data.pagination.page,
                      totalPages: paymentsQuery.data.pagination.totalPages,
                      count: paymentsQuery.data.pagination.total,
                    })}
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="min-h-[36px] rounded-lg border border-slate-300 px-3 font-semibold disabled:opacity-40 cursor-pointer"
                    >
                      {t('finance:payments.page.pagination.previous')}
                    </button>
                    <button
                      type="button"
                      disabled={page >= paymentsQuery.data.pagination.totalPages}
                      onClick={() => setPage((p) => p + 1)}
                      className="min-h-[36px] rounded-lg border border-slate-300 px-3 font-semibold disabled:opacity-40 cursor-pointer"
                    >
                      {t('finance:payments.page.pagination.next')}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      </div>

      {modalOpen && <PaymentFormModal onClose={() => setModalOpen(false)} />}

      {previewTarget && (
        <ReceiptPdfPreviewModal
          kind="payment"
          recordId={previewTarget.payment._id}
          receiptNumber={previewTarget.payment.paymentNumber}
          customerName={previewTarget.payment.customer?.fullName ?? null}
          dateLabel={previewTarget.payment.paymentDate}
          autoPrint={previewTarget.autoPrint}
          onClose={() => setPreviewTarget(null)}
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
