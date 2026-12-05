import { useQuery } from '@tanstack/react-query';
import {
  Download,
  Eye,
  MessageCircle,
  Plus,
  Printer,
  Search,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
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
  const { subscriptionState } = useAuth();
  const isReadOnly = Boolean(subscriptionState?.isReadOnly);

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'ALL' | PaymentMethod>('ALL');
  const [paymentStatus, setPaymentStatus] = useState<string>('ALL');
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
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
          : 'Unable to download payment receipt PDF.'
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
    <AppShell title="Customer Payments">
      <div className="space-y-6">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-base font-semibold text-slate-900">
                Payment Receipts &amp; Collections
              </h1>
              <p className="text-xs text-slate-600">
                Track Cash, UPI, Bank Transfer &amp; Cheque payments, allocations, and advance credits.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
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
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Export CSV</span>
              </button>
              {!isReadOnly && (
                <button
                  type="button"
                  onClick={() => setModalOpen(true)}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Record Payment</span>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
            <div className="relative sm:col-span-2">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search receipt #, ref #, customer..."
                className="min-h-[40px] w-full rounded-xl border border-slate-300 pl-9 pr-3 text-xs"
              />
            </div>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value);
                setPage(1);
              }}
              aria-label="From date"
              className="min-h-[40px] rounded-xl border border-slate-300 px-3 font-mono text-xs bg-white"
            />
            <input
              type="date"
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value);
                setPage(1);
              }}
              aria-label="To date"
              className="min-h-[40px] rounded-xl border border-slate-300 px-3 font-mono text-xs bg-white"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={paymentMethod}
                onChange={(e) => {
                  setPaymentMethod(e.target.value as 'ALL' | PaymentMethod);
                  setPage(1);
                }}
                className="min-h-[40px] rounded-xl border border-slate-300 px-2.5 text-xs bg-white"
              >
                <option value="ALL">All Modes</option>
                <option value="CASH">Cash</option>
                <option value="UPI">UPI</option>
                <option value="BANK_TRANSFER">Bank</option>
                <option value="CHEQUE">Cheque</option>
                <option value="OTHER">Other</option>
              </select>
              <select
                value={paymentStatus}
                onChange={(e) => {
                  setPaymentStatus(e.target.value);
                  setPage(1);
                }}
                className="min-h-[40px] rounded-xl border border-slate-300 px-2.5 text-xs bg-white"
              >
                <option value="ALL">All Status</option>
                <option value="POSTED">Posted</option>
                <option value="REVERSED">Reversed</option>
              </select>
            </div>
          </div>

          {paymentsQuery.isLoading && <LoadingState label="Loading payments" />}

          {pdfError && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
              {pdfError}
            </div>
          )}

          {paymentsQuery.isError && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
              {paymentsQuery.error instanceof Error
                ? paymentsQuery.error.message
                : 'Unable to load payments.'}
            </div>
          )}

          {paymentsQuery.data && paymentsQuery.data.items.length === 0 && (
            <EmptyState
              title="No customer payments recorded"
              description="Record Cash, UPI, or Bank payments from customers to clear monthly bills or add advance credits."
            />
          )}

          {paymentsQuery.data && paymentsQuery.data.items.length > 0 && (
            <>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-3.5 py-2.5 font-semibold">Receipt #</th>
                      <th className="px-3.5 py-2.5 font-semibold">Date</th>
                      <th className="px-3.5 py-2.5 font-semibold">Customer</th>
                      <th className="px-3.5 py-2.5 font-semibold">Mode / Ref</th>
                      <th className="px-3.5 py-2.5 font-semibold text-right">
                        Amount
                      </th>
                      <th className="px-3.5 py-2.5 font-semibold text-right">
                        Allocated
                      </th>
                      <th className="px-3.5 py-2.5 font-semibold text-right">
                        Unapplied
                      </th>
                      <th className="px-3.5 py-2.5 font-semibold">Status</th>
                      <th className="px-3.5 py-2.5 font-semibold text-right">
                        Receipt PDF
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
                            {p.customer?.fullName ?? 'Customer'}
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
                            {p.paymentStatus === 'POSTED' ? 'Posted' : 'Reversed'}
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
                              <span>Preview</span>
                            </button>
                            <button
                              type="button"
                              disabled={downloadingId === p._id}
                              onClick={() => void handleDownloadPdf(p)}
                              aria-label={`Download receipt PDF for ${p.paymentNumber}`}
                              className="inline-flex min-h-[32px] items-center gap-1 rounded-lg bg-teal-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-teal-800 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <Download className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>
                                {downloadingId === p._id ? 'Saving...' : 'PDF'}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewTarget({ payment: p, autoPrint: true })
                              }
                              aria-label={`Print A4 receipt for ${p.paymentNumber}`}
                              className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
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
                                aria-label={`Share ${p.paymentNumber} on WhatsApp`}
                                className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap shrink-0 cursor-pointer"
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

              {paymentsQuery.data.pagination.totalPages > 1 && (
                <div className="flex items-center justify-between pt-2 text-xs text-slate-600">
                  <span className="tabular-nums">
                    Page {paymentsQuery.data.pagination.page} of{' '}
                    {paymentsQuery.data.pagination.totalPages} (
                    {paymentsQuery.data.pagination.total} receipts)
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
                      disabled={page >= paymentsQuery.data.pagination.totalPages}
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
