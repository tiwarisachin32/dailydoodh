import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { LoadingState } from '../../../components/LoadingState';
import { ApiClientError } from '../../../services/apiClient';
import { financeApi } from '../../../services/financeApi';
import type { InvoiceType } from '../../../types/api';
import {
  formatPaiseToInr,
  formatQuantityWithUnit,
  getTodayIstIsoDate,
  parseNonNegativeRupeesToPaise,
} from '../../../utils/formatters';

interface InvoicePreviewModalProps {
  customerId: string;
  customerName: string;
  billingMonth: string;
  invoiceType?: InvoiceType;
  supplementsInvoiceId?: string | null;
  onClose: () => void;
  onGenerated?: (invoiceId: string) => void;
}

export function InvoicePreviewModal({
  customerId,
  customerName,
  billingMonth,
  invoiceType = 'REGULAR_MONTHLY',
  supplementsInvoiceId = null,
  onClose,
  onGenerated,
}: InvoicePreviewModalProps) {
  const queryClient = useQueryClient();
  const [operationId] = useState(() => crypto.randomUUID());
  const [month, setMonth] = useState(billingMonth);
  const [includePreCutover, setIncludePreCutover] = useState(false);
  const [confirmPreCutoverInclusion, setConfirmPreCutoverInclusion] = useState(false);
  const [preCutoverReason, setPreCutoverReason] = useState('');
  const [additionalChargeRupees, setAdditionalChargeRupees] = useState('');
  const [additionalChargeDescription, setAdditionalChargeDescription] = useState('');
  const [discountRupees, setDiscountRupees] = useState('');
  const [discountDescription, setDiscountDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const chargeParsed = parseNonNegativeRupeesToPaise(additionalChargeRupees);
  const discountParsed = parseNonNegativeRupeesToPaise(discountRupees);
  const additionalChargePaise = chargeParsed.ok ? chargeParsed.paise : 0;
  const discountPaise = discountParsed.ok ? discountParsed.paise : 0;

  const previewQuery = useQuery({
    queryKey: [
      'invoice-preview',
      customerId,
      month,
      invoiceType,
      supplementsInvoiceId,
      includePreCutover,
      additionalChargePaise,
      discountPaise,
    ],
    queryFn: () =>
      financeApi.previewInvoice({
        customerId,
        billingMonth: month,
        invoiceType,
        supplementsInvoiceId,
        includePreCutoverDeliveries: includePreCutover,
        additionalChargePaise,
        discountPaise,
      }),
    enabled: /^\d{4}-\d{2}$/.test(month) && chargeParsed.ok && discountParsed.ok,
  });

  const generateMutation = useMutation({
    mutationFn: () =>
      financeApi.generateInvoice({
        customerId,
        billingMonth: month,
        invoiceType,
        supplementsInvoiceId,
        includePreCutoverDeliveries: includePreCutover,
        confirmPreCutoverInclusion:
          includePreCutover && (preview?.preCutoverExcludedCount ?? 0) > 0
            ? confirmPreCutoverInclusion
            : undefined,
        preCutoverReason:
          includePreCutover && (preview?.preCutoverExcludedCount ?? 0) > 0
            ? preCutoverReason.trim()
            : null,
        issueDate: getTodayIstIsoDate(),
        dueDate: dueDate.trim() || undefined,
        additionalChargePaise,
        additionalChargeDescription: additionalChargeDescription.trim() || null,
        discountPaise,
        discountDescription: discountDescription.trim() || null,
        notes: notes.trim() || null,
        operationId,
      }),
    onSuccess: async (res) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['billing-summary'] }),
        queryClient.invalidateQueries({ queryKey: ['billing-completeness'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-invoices'] }),
        queryClient.invalidateQueries({ queryKey: ['invoices'] }),
        queryClient.invalidateQueries({ queryKey: ['invoice-detail'] }),
        queryClient.invalidateQueries({ queryKey: ['customer-account', customerId] }),
        queryClient.invalidateQueries({ queryKey: ['customer-ledger', customerId] }),
        queryClient.invalidateQueries({ queryKey: ['finance-reconciliation'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['finance-dashboard'] }),
      ]);
      onGenerated?.(res.invoice._id);
      onClose();
    },
    onError: (err) => {
      setFormError(
        err instanceof ApiClientError ? err.message : 'Unable to generate invoice.'
      );
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!chargeParsed.ok) {
      setFormError(chargeParsed.error);
      return;
    }
    if (!discountParsed.ok) {
      setFormError(discountParsed.error);
      return;
    }
    if (
      includePreCutover &&
      (preview?.preCutoverExcludedCount ?? 0) > 0 &&
      (!confirmPreCutoverInclusion || preCutoverReason.trim().length < 3)
    ) {
      setFormError(
        'Confirm double-billing safeguard and provide a brief reason before including pre-cutover deliveries.'
      );
      return;
    }
    if (!previewQuery.data?.canPostInvoice) {
      setFormError('Resolve billing blockers before posting this invoice.');
      return;
    }
    generateMutation.mutate();
  };

  const preview = previewQuery.data;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="invoice-preview-title"
    >
      <div className="w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl border border-slate-200 bg-white">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4">
          <div>
            <h2
              id="invoice-preview-title"
              className="text-base font-semibold text-slate-900"
            >
              {invoiceType === 'SUPPLEMENTAL'
                ? `Supplemental Bill — ${customerName}`
                : `Monthly Milk Bill Preview — ${customerName}`}
            </h2>
            <p className="font-mono text-xs text-slate-500">
              Billing Month: {month} · Read-only live estimate until posted
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-5">
          {formError && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Billing Month
              </label>
              <input
                type="month"
                value={month}
                disabled={invoiceType === 'SUPPLEMENTAL'}
                onChange={(e) => setMonth(e.target.value)}
                className="min-h-[42px] w-full rounded-xl border border-slate-300 px-3 font-mono text-xs bg-white disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Due Date (Optional)
              </label>
              <input
                type="date"
                value={dueDate}
                min={getTodayIstIsoDate()}
                onChange={(e) => setDueDate(e.target.value)}
                placeholder={preview?.dueDateEstimate}
                className="min-h-[42px] w-full rounded-xl border border-slate-300 px-3 font-mono text-xs bg-white"
              />
            </div>
            <div className="flex items-end">
              {preview && (
                <div className="w-full rounded-xl bg-slate-50 px-3 py-2 text-xs">
                  <span className="text-slate-500 block">Period Coverage</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {preview.daysInMonth} days · {preview.deliveredCalendarDaysCount} delivered days ({preview.deliveredVisitsCount} visits)
                  </span>
                </div>
              )}
            </div>
          </div>

          {previewQuery.isLoading && <LoadingState label="Calculating bill preview" />}

          {previewQuery.isError && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
              {previewQuery.error instanceof Error
                ? previewQuery.error.message
                : 'Unable to calculate preview.'}
            </div>
          )}

          {preview && (
            <>
              {preview.blockers.length > 0 && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 space-y-1.5">
                  <p className="text-xs font-semibold text-red-900 flex items-center gap-1.5">
                    <AlertTriangle className="h-4 w-4" />
                    <span>Cannot Finalize Invoice Yet</span>
                  </p>
                  {preview.blockers.map((b) => (
                    <div key={b.code} className="text-xs text-red-800">
                      <span>• {b.message}</span>
                      {b.code === 'OPENING_BALANCE_NOT_INITIALIZED' && (
                        <>
                          {' '}
                          <Link
                            to="/shop/reports?tab=opening-balances"
                            onClick={onClose}
                            className="font-semibold underline text-red-950"
                          >
                            Initialize Opening Balances
                          </Link>
                        </>
                      )}
                      {b.code === 'MISSING_EXPECTED_DELIVERIES' && (
                        <>
                          {' '}
                          <Link
                            to="/shop/deliveries"
                            onClick={onClose}
                            className="font-semibold underline text-red-950"
                          >
                            Open Daily Deliveries
                          </Link>
                        </>
                      )}
                    </div>
                  ))}
                  {preview.completenessSummary &&
                    preview.completenessSummary.missingOccurrencesCount > 0 && (
                      <p className="text-[11px] font-mono text-red-800 pt-1">
                        Missing dates sample:{' '}
                        {preview.completenessSummary.missingOccurrences
                          .slice(0, 6)
                          .map((m) => `${m.deliveryDate} (${m.deliveryShift})`)
                          .join(', ')}
                      </p>
                    )}
                </div>
              )}

              {preview.warnings.length > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 space-y-1.5">
                  <p className="text-xs font-semibold text-amber-950 flex items-center gap-1.5">
                    <Info className="h-4 w-4" />
                    <span>Billing Notices</span>
                  </p>
                  {preview.warnings.map((w) => (
                    <p key={w.code} className="text-xs text-amber-900">
                      • {w.message}
                    </p>
                  ))}
                </div>
              )}

              {(preview.preCutoverExcludedCount > 0 || includePreCutover) && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-3 text-xs">
                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includePreCutover}
                      onChange={(e) => {
                        setIncludePreCutover(e.target.checked);
                        if (!e.target.checked) {
                          setConfirmPreCutoverInclusion(false);
                          setPreCutoverReason('');
                        }
                      }}
                      className="mt-0.5 h-4 w-4 rounded accent-teal-700"
                    />
                    <span>
                      <strong className="text-slate-900">
                        Include deliveries before opening balance cutover date
                      </strong>
                      <span className="block text-slate-600 mt-0.5">
                        Leave unchecked if those earlier deliveries are already reflected in the customer&apos;s opening balance.
                        {preview.preCutoverExcludedAmountPaise
                          ? ` (${preview.preCutoverExcludedCount} item(s) totaling ${formatPaiseToInr(preview.preCutoverExcludedAmountPaise)})`
                          : ''}
                      </span>
                      {preview.preCutoverDates && preview.preCutoverDates.length > 0 && (
                        <span className="block font-mono text-[11px] text-slate-500 mt-0.5">
                          Pre-cutover dates: {preview.preCutoverDates.join(', ')}
                        </span>
                      )}
                    </span>
                  </label>

                  {includePreCutover && preview.preCutoverExcludedCount > 0 && (
                    <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 space-y-2.5">
                      <label className="flex items-start gap-2 text-amber-950 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={confirmPreCutoverInclusion}
                          onChange={(e) =>
                            setConfirmPreCutoverInclusion(e.target.checked)
                          }
                          className="mt-0.5 h-4 w-4 rounded accent-amber-700"
                        />
                        <span className="font-semibold">
                          I confirm these pre-cutover deliveries were NOT already included in the opening balance.
                        </span>
                      </label>
                      <div>
                        <label className="block text-[11px] font-medium text-amber-950 mb-1">
                          Audit Reason for Including Pre-Cutover Deliveries *
                        </label>
                        <input
                          type="text"
                          required
                          minLength={3}
                          maxLength={300}
                          value={preCutoverReason}
                          onChange={(e) => setPreCutoverReason(e.target.value)}
                          placeholder="e.g., Opening balance excluded Oct 1–2 deliveries"
                          className="min-h-[38px] w-full rounded-lg border border-amber-300 bg-white px-3 text-xs text-slate-900"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Grouped Product Lines */}
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-3.5 py-2.5 font-semibold">Item / Rate Group</th>
                      <th className="px-3.5 py-2.5 font-semibold">Visits</th>
                      <th className="px-3.5 py-2.5 font-semibold">Total Qty</th>
                      <th className="px-3.5 py-2.5 font-semibold">Rate</th>
                      <th className="px-3.5 py-2.5 font-semibold text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {preview.groupedLines.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-3.5 py-4 text-center text-slate-500"
                        >
                          No completed unlocked deliveries in this period.
                        </td>
                      </tr>
                    ) : (
                      preview.groupedLines.map((ln, idx) => (
                        <tr key={`${ln.productId}-${ln.ratePaise}-${idx}`}>
                          <td className="px-3.5 py-2.5 font-medium text-slate-900">
                            {ln.description}
                          </td>
                          <td className="px-3.5 py-2.5 font-mono tabular-nums text-slate-700">
                            {ln.deliveredOccurrenceCount}
                          </td>
                          <td className="px-3.5 py-2.5 font-mono tabular-nums text-slate-800">
                            {formatQuantityWithUnit(
                              ln.quantityBase,
                              ln.baseUnit,
                              ln.displayUnit
                            )}
                          </td>
                          <td className="px-3.5 py-2.5 font-mono tabular-nums text-slate-700">
                            {formatPaiseToInr(ln.ratePaise)}
                          </td>
                          <td className="px-3.5 py-2.5 font-mono font-semibold tabular-nums text-right text-slate-900">
                            {formatPaiseToInr(ln.lineAmountPaise)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Optional Pre-posting Charge & Discount */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl bg-slate-50 p-3.5 space-y-2">
                  <label className="block text-xs font-semibold text-slate-800">
                    Additional Charge (₹ Optional)
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={additionalChargeRupees}
                    onChange={(e) => setAdditionalChargeRupees(e.target.value)}
                    placeholder="0"
                    className="min-h-[40px] w-full rounded-xl border border-slate-300 bg-white px-3 font-mono text-xs"
                  />
                  <input
                    type="text"
                    value={additionalChargeDescription}
                    onChange={(e) => setAdditionalChargeDescription(e.target.value)}
                    placeholder="e.g., Container deposit or delivery charge"
                    className="min-h-[38px] w-full rounded-xl border border-slate-300 bg-white px-3 text-xs"
                  />
                </div>

                <div className="rounded-xl bg-slate-50 p-3.5 space-y-2">
                  <label className="block text-xs font-semibold text-slate-800">
                    Bill Discount (₹ Optional)
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={discountRupees}
                    onChange={(e) => setDiscountRupees(e.target.value)}
                    placeholder="0"
                    className="min-h-[40px] w-full rounded-xl border border-slate-300 bg-white px-3 font-mono text-xs"
                  />
                  <input
                    type="text"
                    value={discountDescription}
                    onChange={(e) => setDiscountDescription(e.target.value)}
                    placeholder="e.g., Spoilage credit or rounding discount"
                    className="min-h-[38px] w-full rounded-xl border border-slate-300 bg-white px-3 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Bill Notes (Optional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional note printed on this bill"
                  className="min-h-[40px] w-full rounded-xl border border-slate-300 px-3 text-xs"
                />
              </div>

              {/* Totals Summary */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-600">
                    Deliveries Subtotal ({preview.sourceDeliveryItemCount} items)
                  </span>
                  <span className="font-mono font-semibold tabular-nums">
                    {formatPaiseToInr(preview.deliverySubtotalPaise)}
                  </span>
                </div>
                {preview.additionalChargePaise > 0 && (
                  <div className="flex justify-between">
                    <span className="text-slate-600">Additional Charge</span>
                    <span className="font-mono font-semibold tabular-nums">
                      + {formatPaiseToInr(preview.additionalChargePaise)}
                    </span>
                  </div>
                )}
                {preview.discountPaise > 0 && (
                  <div className="flex justify-between">
                    <span className="text-slate-600">Discount</span>
                    <span className="font-mono font-semibold tabular-nums text-emerald-700">
                      - {formatPaiseToInr(preview.discountPaise)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-bold text-slate-900">
                  <span>Current Bill Total</span>
                  <span className="font-mono tabular-nums">
                    {formatPaiseToInr(preview.invoiceTotalPaise)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Previous Unpaid Dues Snapshot</span>
                  <span className="font-mono tabular-nums">
                    {formatPaiseToInr(preview.previousOutstandingSnapshotPaise)}
                  </span>
                </div>
                {preview.projectedAdvanceAppliedPaise > 0 && (
                  <div className="flex justify-between text-emerald-800">
                    <span>Available Advance Auto-Applied</span>
                    <span className="font-mono font-semibold tabular-nums">
                      - {formatPaiseToInr(preview.projectedAdvanceAppliedPaise)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between font-semibold text-teal-900">
                  <span>Projected Current Bill Net Payable</span>
                  <span className="font-mono tabular-nums">
                    {formatPaiseToInr(preview.projectedPayableAfterAdvancePaise)}
                  </span>
                </div>
              </div>
            </>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={!preview?.canPostInvoice || generateMutation.isPending}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-teal-700 px-5 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>
                {generateMutation.isPending
                  ? 'Posting Invoice...'
                  : invoiceType === 'SUPPLEMENTAL'
                  ? 'Post Supplemental Invoice'
                  : 'Finalize & Post Invoice'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
