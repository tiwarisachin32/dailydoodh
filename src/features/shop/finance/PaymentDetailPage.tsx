import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Download,
  Eye,
  GitMerge,
  MessageCircle,
  Printer,
  RotateCcw,
  X,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { LoadingState } from '../../../components/LoadingState';
import { useAuth } from '../../../hooks/useAuth';
import { AppShell } from '../../../layouts/AppShell';
import { ApiClientError } from '../../../services/apiClient';
import { financeApi, type ManualAllocationPayload } from '../../../services/financeApi';
import type { PaymentAllocationStrategy } from '../../../types/api';
import {
  formatIstDate,
  formatPaiseToInr,
  formatPaymentMethodLabel,
  parseNonNegativeRupeesToPaise,
} from '../../../utils/formatters';
import { ReceiptPdfPreviewModal } from './ReceiptPdfPreviewModal';
import {
  WhatsAppShareModal,
  type WhatsAppShareTarget,
} from './WhatsAppShareModal';

export function PaymentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { subscriptionState } = useAuth();
  const isReadOnly = Boolean(subscriptionState?.isReadOnly);
  const queryClient = useQueryClient();

  const [allocateOpen, setAllocateOpen] = useState(false);
  const [strategy, setStrategy] =
    useState<PaymentAllocationStrategy>('OLDEST_DUE_FIRST');
  const [manualAmounts, setManualAmounts] = useState<Record<string, string>>({});

  const [unallocateOpen, setUnallocateOpen] = useState(false);
  const [unallocateReason, setUnallocateReason] = useState('');
  const [unallocateConfirm, setUnallocateConfirm] = useState(false);
  const [selectedAllocationIds, setSelectedAllocationIds] = useState<string[]>([]);

  const [reverseOpen, setReverseOpen] = useState(false);
  const [reverseReason, setReverseReason] = useState('');
  const [reverseConfirm, setReverseConfirm] = useState(false);
  const [pdfDownloadingId, setPdfDownloadingId] = useState<string | null>(null);
  const [receiptPreview, setReceiptPreview] = useState<{
    kind: 'payment' | 'refund';
    recordId: string;
    receiptNumber?: string | null;
    dateLabel?: string | null;
    autoPrint: boolean;
  } | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [whatsappTarget, setWhatsappTarget] =
    useState<WhatsAppShareTarget | null>(null);

  const detailQuery = useQuery({
    queryKey: ['payment-detail', id],
    queryFn: () => financeApi.getPaymentDetail(id!),
    enabled: Boolean(id),
  });

  const invalidateAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['payment-detail', id] }),
      queryClient.invalidateQueries({ queryKey: ['shop-payments'] }),
      queryClient.invalidateQueries({ queryKey: ['shop-invoices'] }),
      queryClient.invalidateQueries({ queryKey: ['invoice-detail'] }),
      queryClient.invalidateQueries({ queryKey: ['billing-summary'] }),
      queryClient.invalidateQueries({ queryKey: ['customer-account'] }),
      queryClient.invalidateQueries({ queryKey: ['customer-ledger'] }),
      queryClient.invalidateQueries({ queryKey: ['finance-reconciliation'] }),
      queryClient.invalidateQueries({ queryKey: ['shop-dashboard'] }),
      queryClient.invalidateQueries({ queryKey: ['finance-dashboard'] }),
    ]);
  };

  const allocateMutation = useMutation({
    mutationFn: () => {
      let manualAllocations: ManualAllocationPayload[] | undefined;
      if (strategy === 'MANUAL') {
        manualAllocations = [];
        for (const ob of detailQuery.data?.customerAccount.obligations ?? []) {
          const parsed = parseNonNegativeRupeesToPaise(
            manualAmounts[ob.targetId] ?? ''
          );
          if (!parsed.ok) {
            throw new Error(parsed.error);
          }
          if (parsed.paise > 0) {
            manualAllocations.push({
              targetType: ob.targetType,
              targetId: ob.targetId,
              amountPaise: parsed.paise,
            });
          }
        }
      }
      return financeApi.allocatePayment(id!, {
        allocationStrategy: strategy,
        manualAllocations,
        operationId: crypto.randomUUID(),
      });
    },
    onSuccess: async (res) => {
      setAllocateOpen(false);
      setFeedback({
        type: 'success',
        text: `Allocated ${formatPaiseToInr(res.allocatedAmountPaise)} (${formatPaiseToInr(res.remainingUnappliedPaise)} remaining unapplied).`,
      });
      await invalidateAll();
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        text:
          err instanceof ApiClientError || err instanceof Error
            ? err.message
            : 'Unable to allocate unapplied payment credit.',
      });
      setAllocateOpen(false);
    },
  });

  const reverseMutation = useMutation({
    mutationFn: (expectedVersion: number) =>
      financeApi.reversePayment(id!, {
        expectedVersion,
        reason: reverseReason.trim(),
        confirm: true,
        operationId: crypto.randomUUID(),
      }),
    onSuccess: async () => {
      setReverseOpen(false);
      setReverseReason('');
      setReverseConfirm(false);
      setFeedback({
        type: 'success',
        text: 'Payment reversed and linked allocations reopened.',
      });
      await invalidateAll();
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        text:
          err instanceof ApiClientError
            ? err.message
            : 'Unable to reverse payment.',
      });
      setReverseOpen(false);
    },
  });

  const unallocateMutation = useMutation({
    mutationFn: (expectedVersion: number) =>
      financeApi.unallocatePayment(id!, {
        allocationIds:
          selectedAllocationIds.length > 0 ? selectedAllocationIds : undefined,
        reason: unallocateReason.trim(),
        expectedVersion,
        confirm: true,
        operationId: crypto.randomUUID(),
      }),
    onSuccess: async (res) => {
      setUnallocateOpen(false);
      setUnallocateReason('');
      setUnallocateConfirm(false);
      setSelectedAllocationIds([]);
      setFeedback({
        type: 'success',
        text: `Unallocated ${res.unallocatedCount} allocation(s) (${formatPaiseToInr(res.unallocatedAmountPaise)} returned to unapplied credit).`,
      });
      await invalidateAll();
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        text:
          err instanceof ApiClientError
            ? err.message
            : 'Unable to unallocate payment.',
      });
      setUnallocateOpen(false);
    },
  });

  const detail = detailQuery.data;
  const p = detail?.payment;
  const activeAllocations = (detail?.allocations ?? []).filter(
    (al) => al.allocationStatus === 'ACTIVE'
  );

  const handleDownloadPdf = async (kind: 'payment' | 'refund', recordId: string) => {
    if (pdfDownloadingId) return;
    setPdfDownloadingId(recordId);
    setFeedback(null);
    try {
      if (kind === 'refund') {
        await financeApi.downloadRefundReceiptPdf(recordId);
      } else {
        await financeApi.downloadPaymentReceiptPdf(recordId);
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text:
          err instanceof ApiClientError
            ? err.message
            : 'Unable to download receipt PDF.',
      });
    } finally {
      setPdfDownloadingId(null);
    }
  };

  return (
    <AppShell title={p?.paymentNumber ?? 'Payment Receipt'}>
      <div className="max-w-4xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/shop/payments"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-teal-700"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Customer Payments</span>
          </Link>

          {detail && p && (
            <div className="flex flex-wrap items-center gap-2">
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
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-teal-300 bg-teal-50 px-3.5 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-100 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Eye className="h-4 w-4" aria-hidden="true" />
                <span>Preview Receipt</span>
              </button>

              <button
                type="button"
                disabled={pdfDownloadingId === p._id}
                onClick={() => void handleDownloadPdf('payment', p._id)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>
                  {pdfDownloadingId === p._id ? 'Downloading...' : 'Download PDF'}
                </span>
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
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>Share via WhatsApp</span>
                </button>
              )}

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
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Printer className="h-4 w-4" aria-hidden="true" />
                <span>Print A4</span>
              </button>

              {!isReadOnly && p.paymentStatus === 'POSTED' && (
                <>
                  {p.unappliedAmountPaise > 0 &&
                    detail.customerAccount.obligations.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setStrategy('OLDEST_DUE_FIRST');
                          setManualAmounts({});
                          setAllocateOpen(true);
                        }}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <GitMerge className="h-4 w-4" />
                        <span>Allocate Unapplied Credit</span>
                      </button>
                    )}

                  {p.allocatedAmountPaise > 0 && activeAllocations.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setUnallocateReason('');
                        setUnallocateConfirm(false);
                        setSelectedAllocationIds([]);
                        setUnallocateOpen(true);
                      }}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <RotateCcw className="h-4 w-4" />
                      <span>Unallocate Allocations</span>
                    </button>
                  )}

                  {p.refundedAmountPaise === 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setReverseReason('');
                        setReverseConfirm(false);
                        setReverseOpen(true);
                      }}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-red-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <RotateCcw className="h-4 w-4" />
                      <span>Reverse Payment</span>
                    </button>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        {feedback && (
          <div
            className={`rounded-xl border p-3 text-xs flex items-center gap-2 ${
              feedback.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-red-200 bg-red-50 text-red-800'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertTriangle className="h-4 w-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {detailQuery.isLoading && <LoadingState label="Loading payment receipt" />}

        {detailQuery.isError && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            {detailQuery.error instanceof Error
              ? detailQuery.error.message
              : 'Unable to load payment receipt.'}
          </div>
        )}

        {detail && p && (
          <>
            {p.paymentStatus === 'POSTED' && p.refundedAmountPaise > 0 && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-600">
                Note: This payment has {formatPaiseToInr(p.refundedAmountPaise)} in linked
                refunds and cannot be reversed.
              </div>
            )}

            <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <p className="font-mono text-lg font-bold text-slate-900">
                    {p.paymentNumber}
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    Customer:{' '}
                    <Link
                      to={`/shop/customers/${p.customerId}`}
                      className="font-semibold text-teal-700 hover:underline"
                    >
                      {detail.customer?.fullName ?? 'Customer'} (
                      {detail.customer?.customerCode ?? ''})
                    </Link>
                  </p>
                </div>
                <div className="text-right text-xs">
                  <p
                    className={`font-semibold ${
                      p.paymentStatus === 'POSTED'
                        ? 'text-emerald-700'
                        : 'text-red-700'
                    }`}
                  >
                    {p.paymentStatus}
                  </p>
                  <p className="font-mono text-slate-600 mt-0.5">
                    Date: {p.paymentDate}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">
                    Receipt Amount
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                    {formatPaiseToInr(p.amountPaise)}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">
                    Allocated
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold text-emerald-700 tabular-nums">
                    {formatPaiseToInr(p.allocatedAmountPaise)}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">
                    Refunded
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold text-amber-800 tabular-nums">
                    {formatPaiseToInr(p.refundedAmountPaise)}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">
                    Unapplied Advance
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold text-sky-700 tabular-nums">
                    {formatPaiseToInr(p.unappliedAmountPaise)}
                  </p>
                </div>
              </div>

              <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs pt-1">
                <div>
                  <dt className="text-slate-500">Payment Method</dt>
                  <dd className="mt-0.5 font-semibold text-slate-900">
                    {formatPaymentMethodLabel(p.paymentMethod)}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Reference Number</dt>
                  <dd className="mt-0.5 font-mono text-slate-900">
                    {p.referenceNumber || '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Notes</dt>
                  <dd className="mt-0.5 text-slate-700">{p.notes || '—'}</dd>
                </div>
              </dl>

              {p.paymentStatus === 'REVERSED' && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-900">
                  Reversed: {p.reversalReason || 'Reversed'} (
                  {formatIstDate(p.reversedAt, true)})
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
              <h2 className="text-sm font-semibold text-slate-900">
                Allocations ({detail.allocations.length})
              </h2>
              {detail.allocations.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No allocations applied from this payment yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                    <thead className="bg-slate-50 text-slate-600">
                      <tr>
                        <th className="px-3 py-2 font-semibold">Date</th>
                        <th className="px-3 py-2 font-semibold">Applied To</th>
                        <th className="px-3 py-2 font-semibold text-right">
                          Amount
                        </th>
                        <th className="px-3 py-2 font-semibold">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {detail.allocations.map((al) => (
                        <tr key={al._id}>
                          <td className="px-3 py-2 font-mono tabular-nums">
                            {al.allocationDate}
                          </td>
                          <td className="px-3 py-2">
                            {al.targetType === 'INVOICE' && al.invoice ? (
                              <Link
                                to={`/shop/invoices/${al.targetId}`}
                                className="font-mono font-semibold text-teal-700 hover:underline"
                              >
                                {al.invoice.invoiceNumber ?? al.targetId} (
                                {al.invoice.billingMonth})
                              </Link>
                            ) : (
                              al.targetType.replace(/_/g, ' ')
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
                              {al.allocationStatus}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {detail.refunds.length > 0 && (
              <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
                <h2 className="text-sm font-semibold text-slate-900">
                  Linked Refunds ({detail.refunds.length})
                </h2>
                <div className="space-y-2 text-xs">
                  {detail.refunds.map((rf) => (
                    <div
                      key={rf._id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 px-3.5 py-2.5"
                    >
                      <div>
                        <span className="font-mono font-semibold text-slate-900">
                          {rf.refundNumber}
                        </span>
                        <span className="text-slate-600">
                          {' '}
                          · {formatPaymentMethodLabel(rf.refundMethod)} · {rf.reason}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-semibold tabular-nums text-slate-900">
                          {rf.refundDate} · {formatPaiseToInr(rf.amountPaise)}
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
                          <span>View Refund Receipt</span>
                        </button>
                        <button
                          type="button"
                          disabled={pdfDownloadingId === rf._id}
                          onClick={() => void handleDownloadPdf('refund', rf._id)}
                          className="inline-flex min-h-[32px] items-center gap-1 rounded-lg bg-teal-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-teal-800 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            {pdfDownloadingId === rf._id ? 'Saving...' : 'PDF'}
                          </span>
                        </button>
                        {rf.refundStatus === 'POSTED' && (
                          <button
                            type="button"
                            onClick={() =>
                              setWhatsappTarget({
                                type: 'REFUND_RECEIPT',
                                refundId: rf._id,
                                titleHint: `Share ${rf.refundNumber}`,
                              })
                            }
                            aria-label={`Share ${rf.refundNumber} on WhatsApp`}
                            className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>WhatsApp</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
              <h2 className="text-sm font-semibold text-slate-900">
                Audit Trail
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

      {allocateOpen && detail && p && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              allocateMutation.mutate();
            }}
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200 p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">
                Allocate Unapplied Credit ({formatPaiseToInr(p.unappliedAmountPaise)})
              </h3>
              <button
                type="button"
                onClick={() => setAllocateOpen(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Allocation Strategy
              </label>
              <select
                value={strategy}
                onChange={(e) =>
                  setStrategy(e.target.value as PaymentAllocationStrategy)
                }
                className="w-full min-h-[40px] rounded-xl border border-slate-300 px-3 text-sm bg-white"
              >
                <option value="OLDEST_DUE_FIRST">Oldest Due First (Auto)</option>
                <option value="MANUAL">Manual Per-Bill Allocation</option>
              </select>
            </div>

            {strategy === 'MANUAL' && (
              <div className="space-y-2">
                {detail.customerAccount.obligations.map((ob) => (
                  <div
                    key={`${ob.targetType}-${ob.targetId}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">{ob.label}</p>
                      <p className="font-mono text-slate-500">
                        Open: {formatPaiseToInr(ob.remainingAmountPaise)}
                      </p>
                    </div>
                    <input
                      type="text"
                      inputMode="decimal"
                      placeholder="0.00"
                      value={manualAmounts[ob.targetId] ?? ''}
                      onChange={(e) =>
                        setManualAmounts((prev) => ({
                          ...prev,
                          [ob.targetId]: e.target.value,
                        }))
                      }
                      className="w-28 min-h-[36px] rounded-lg border border-slate-300 px-2.5 text-right font-mono text-xs"
                    />
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAllocateOpen(false)}
                className="min-h-[40px] rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={allocateMutation.isPending}
                className="min-h-[40px] rounded-xl bg-teal-700 px-4 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
              >
                {allocateMutation.isPending
                  ? 'Allocating...'
                  : 'Apply Allocation'}
              </button>
            </div>
          </form>
        </div>
      )}

      {reverseOpen && p && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              if (!reverseConfirm) return;
              reverseMutation.mutate(p.version);
            }}
            className="w-full max-w-md rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200 p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">
                Reverse Payment ({p.paymentNumber})
              </h3>
              <button
                type="button"
                onClick={() => setReverseOpen(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Reversing cancels all active allocations from this receipt and posts
              a reversing ledger debit.
            </p>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Reversal Reason *
              </label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={300}
                value={reverseReason}
                onChange={(e) => setReverseReason(e.target.value)}
                placeholder="e.g., Cheque bounced or duplicate UPI entry"
                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
            <label className="flex items-start gap-2 text-xs text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={reverseConfirm}
                onChange={(e) => setReverseConfirm(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-red-700"
              />
              <span>I confirm reversing this payment receipt.</span>
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReverseOpen(false)}
                className="min-h-[40px] rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={
                  !reverseConfirm ||
                  reverseReason.trim().length < 3 ||
                  reverseMutation.isPending
                }
                className="min-h-[40px] rounded-xl bg-red-700 px-4 text-xs font-semibold text-white hover:bg-red-800 disabled:opacity-50 cursor-pointer"
              >
                {reverseMutation.isPending
                  ? 'Reversing...'
                  : 'Confirm Reversal'}
              </button>
            </div>
          </form>
        </div>
      )}

      {unallocateOpen && p && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              if (!unallocateConfirm) return;
              unallocateMutation.mutate(p.version);
            }}
            className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200 p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">
                Unallocate Payment ({p.paymentNumber})
              </h3>
              <button
                type="button"
                onClick={() => setUnallocateOpen(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Unallocating keeps this payment receipt POSTED while freeing the
              selected invoice or opening-due allocations back to unapplied
              customer credit (so invoices can be voided or reallocated).
            </p>
            {activeAllocations.length > 0 && (
              <div className="space-y-1.5 rounded-xl border border-slate-200 p-3 text-xs">
                <p className="font-semibold text-slate-800">
                  Select allocations (leave all unchecked to unallocate all):
                </p>
                {activeAllocations.map((al) => {
                  const checked = selectedAllocationIds.includes(al._id);
                  return (
                    <label
                      key={al._id}
                      className="flex items-center justify-between gap-2 py-1 cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) =>
                            setSelectedAllocationIds((prev) =>
                              e.target.checked
                                ? [...prev, al._id]
                                : prev.filter((x) => x !== al._id)
                            )
                          }
                          className="h-4 w-4 accent-teal-700"
                        />
                        <span>
                          {al.targetType === 'INVOICE' && al.invoice
                            ? `${al.invoice.invoiceNumber ?? al.targetId} (${al.invoice.billingMonth})`
                            : al.targetType.replace(/_/g, ' ')}
                        </span>
                      </span>
                      <span className="font-mono font-semibold tabular-nums">
                        {formatPaiseToInr(al.allocatedAmountPaise)}
                      </span>
                    </label>
                  );
                })}
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Unallocation Reason *
              </label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={300}
                value={unallocateReason}
                onChange={(e) => setUnallocateReason(e.target.value)}
                placeholder="e.g., Need to void and reissue monthly invoice"
                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
            <label className="flex items-start gap-2 text-xs text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={unallocateConfirm}
                onChange={(e) => setUnallocateConfirm(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-amber-700"
              />
              <span>
                I confirm unallocating the{' '}
                {selectedAllocationIds.length > 0
                  ? `${selectedAllocationIds.length} selected`
                  : 'all active'}{' '}
                allocation(s) from this payment.
              </span>
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setUnallocateOpen(false)}
                className="min-h-[40px] rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={
                  !unallocateConfirm ||
                  unallocateReason.trim().length < 3 ||
                  unallocateMutation.isPending
                }
                className="min-h-[40px] rounded-xl bg-amber-700 px-4 text-xs font-semibold text-white hover:bg-amber-800 disabled:opacity-50 cursor-pointer"
              >
                {unallocateMutation.isPending
                  ? 'Unallocating...'
                  : 'Confirm Unallocate'}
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
          customerName={detail?.customer?.fullName ?? null}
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
    </AppShell>
  );
}
