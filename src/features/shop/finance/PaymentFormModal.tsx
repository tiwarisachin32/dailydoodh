import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, CheckCircle2, RefreshCw, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { ApiClientError } from '../../../services/apiClient';
import { financeApi, type ManualAllocationPayload } from '../../../services/financeApi';
import type {
  CustomerRecord,
  PaymentAllocationStrategy,
  PaymentMethod,
} from '../../../types/api';
import {
  formatPaiseToInr,
  formatSignedPaiseAccountLabel,
  getTodayIstIsoDate,
  parseNonNegativeRupeesToPaise,
  parseRupeesInputToPaise,
} from '../../../utils/formatters';
import { PaymentCustomerSelector } from './PaymentCustomerSelector';
import {
  evaluatePaymentCustomerEligibility,
  getCustomerStatusBadgeStyle,
} from './paymentCustomerSelectionUtils';

interface PaymentFormModalProps {
  initialCustomerId?: string;
  initialCustomerName?: string;
  initialAmountPaise?: number;
  initialTargetInvoiceId?: string;
  onClose: () => void;
  onSuccess?: (paymentId: string) => void;
}

export function PaymentFormModal({
  initialCustomerId,
  initialCustomerName,
  initialAmountPaise,
  initialTargetInvoiceId,
  onClose,
  onSuccess,
}: PaymentFormModalProps) {
  const { t } = useTranslation(['finance', 'common']);
  const queryClient = useQueryClient();
  const [operationId, setOperationId] = useState(() => crypto.randomUUID());
  const [customerId, setCustomerId] = useState(initialCustomerId ?? '');
  const [selectedCustomerRecord, setSelectedCustomerRecord] =
    useState<CustomerRecord | null>(null);
  const [lockedTargetInvoiceId, setLockedTargetInvoiceId] = useState(
    initialTargetInvoiceId ?? ''
  );
  const [amountRupees, setAmountRupees] = useState(
    initialAmountPaise ? String(initialAmountPaise / 100) : ''
  );
  const [paymentDate, setPaymentDate] = useState(getTodayIstIsoDate());
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('CASH');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [strategy, setStrategy] = useState<PaymentAllocationStrategy>(
    initialTargetInvoiceId ? 'MANUAL' : 'OLDEST_DUE_FIRST'
  );
  const [manualInputs, setManualInputs] = useState<Record<string, string>>(() =>
    initialTargetInvoiceId && initialAmountPaise
      ? { [`INVOICE:${initialTargetInvoiceId}`]: String(initialAmountPaise / 100) }
      : {}
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setOperationId(crypto.randomUUID());
    setCustomerId(initialCustomerId ?? '');
    setSelectedCustomerRecord(null);
    setLockedTargetInvoiceId(initialTargetInvoiceId ?? '');
    setAmountRupees(initialAmountPaise ? String(initialAmountPaise / 100) : '');
    setPaymentDate(getTodayIstIsoDate());
    setPaymentMethod('CASH');
    setReferenceNumber('');
    setNotes('');
    setStrategy(initialTargetInvoiceId ? 'MANUAL' : 'OLDEST_DUE_FIRST');
    setManualInputs(
      initialTargetInvoiceId && initialAmountPaise
        ? { [`INVOICE:${initialTargetInvoiceId}`]: String(initialAmountPaise / 100) }
        : {}
    );
    setErrorMsg(null);
  }, [initialCustomerId, initialAmountPaise, initialTargetInvoiceId]);

  const accountQuery = useQuery({
    queryKey: ['customer-account', customerId],
    queryFn: () => financeApi.getCustomerAccount(customerId),
    enabled: Boolean(customerId),
  });

  const activeCustomer = accountQuery.data?.customer ?? selectedCustomerRecord;
  const eligibility = evaluatePaymentCustomerEligibility({
    customerId,
    accountData: accountQuery.data,
    isAccountLoading: accountQuery.isLoading,
    isAccountError: accountQuery.isError,
  });

  const parsedAmount = parseRupeesInputToPaise(amountRupees);
  const amountPaise = parsedAmount.ok ? parsedAmount.pricePaise : 0;

  const manualAllocations: ManualAllocationPayload[] | undefined =
    strategy === 'MANUAL'
      ? Object.entries(manualInputs)
          .map(([key, raw]) => {
            const parsed = parseNonNegativeRupeesToPaise(raw);
            if (!parsed.ok || parsed.paise <= 0) return null;
            const [targetType, targetId] = key.split(':') as [
              ManualAllocationPayload['targetType'],
              string,
            ];
            return { targetType, targetId, amountPaise: parsed.paise };
          })
          .filter((x): x is ManualAllocationPayload => Boolean(x))
      : undefined;

  const previewQuery = useQuery({
    queryKey: [
      'payment-preview',
      customerId,
      amountPaise,
      strategy,
      JSON.stringify(manualAllocations ?? []),
    ],
    queryFn: () =>
      financeApi.previewPayment({
        customerId,
        amountPaise,
        allocationStrategy: strategy,
        manualAllocations:
          strategy === 'MANUAL' && manualAllocations && manualAllocations.length > 0
            ? manualAllocations
            : undefined,
      }),
    enabled: Boolean(customerId) && eligibility.canSubmit && amountPaise > 0,
  });

  const recordMutation = useMutation({
    mutationFn: () =>
      financeApi.recordPayment({
        customerId,
        amountPaise,
        paymentDate,
        paymentMethod,
        referenceNumber: referenceNumber.trim() || null,
        notes: notes.trim() || null,
        allocationStrategy: strategy,
        manualAllocations:
          strategy === 'MANUAL' && manualAllocations && manualAllocations.length > 0
            ? manualAllocations
            : undefined,
        operationId,
      }),
    onSuccess: async (res) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['customers'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-payments'] }),
        queryClient.invalidateQueries({ queryKey: ['payments'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-invoices'] }),
        queryClient.invalidateQueries({ queryKey: ['invoices'] }),
        queryClient.invalidateQueries({ queryKey: ['invoice-detail'] }),
        queryClient.invalidateQueries({ queryKey: ['billing-summary'] }),
        queryClient.invalidateQueries({ queryKey: ['customer-account'] }),
        queryClient.invalidateQueries({ queryKey: ['customer-ledger'] }),
        queryClient.invalidateQueries({ queryKey: ['report-billing'] }),
        queryClient.invalidateQueries({ queryKey: ['report-dues'] }),
        queryClient.invalidateQueries({ queryKey: ['report-collections'] }),
        queryClient.invalidateQueries({ queryKey: ['report-advances'] }),
        queryClient.invalidateQueries({ queryKey: ['report-cash-movement'] }),
        queryClient.invalidateQueries({ queryKey: ['finance-reconciliation'] }),
        queryClient.invalidateQueries({ queryKey: ['finance-dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-dashboard'] }),
      ]);
      onSuccess?.(res.payment._id);
      onClose();
    },
    onError: (err) => {
      setErrorMsg(
        err instanceof ApiClientError
          ? err.message
          : t('finance:payments.formModal.validation.submitError')
      );
    },
  });

  const handleClearInvoiceLock = () => {
    setLockedTargetInvoiceId('');
    setStrategy('OLDEST_DUE_FIRST');
    setManualInputs({});
    setErrorMsg(null);
  };

  const handleSelectCustomer = (customer: CustomerRecord) => {
    setCustomerId(customer._id);
    setSelectedCustomerRecord(customer);
    setManualInputs({});
    setErrorMsg(null);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!customerId) {
      setErrorMsg(t('finance:payments.formModal.validation.selectCustomer'));
      return;
    }
    if (!eligibility.canSubmit) {
      setErrorMsg(
        eligibility.blockReason ??
          t('finance:payments.formModal.validation.accountNotReady')
      );
      return;
    }
    if (!parsedAmount.ok) {
      setErrorMsg(parsedAmount.error);
      return;
    }
    if (strategy === 'MANUAL' && manualAllocations) {
      const sum = manualAllocations.reduce((s, a) => s + a.amountPaise, 0);
      if (sum > amountPaise) {
        setErrorMsg(
          t('finance:payments.formModal.validation.manualExceedsAmount')
        );
        return;
      }
    }
    if (paymentMethod === 'CHEQUE' && !referenceNumber.trim()) {
      setErrorMsg(
        t('finance:payments.formModal.validation.chequeRefRequired')
      );
      return;
    }
    recordMutation.mutate();
  };

  const preview = previewQuery.data;
  const accountOverview = accountQuery.data;
  const accountSnapshot = accountOverview?.account;
  const netBalanceLabel = accountSnapshot
    ? formatSignedPaiseAccountLabel(accountSnapshot.netBalancePaise)
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-modal-title"
    >
      <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl border border-slate-200 bg-white">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4">
          <div className="min-w-0 pr-2">
            <h2
              id="payment-modal-title"
              className="text-base font-semibold text-slate-900 truncate"
            >
              {activeCustomer?.fullName || initialCustomerName
                ? t('finance:payments.formModal.titleWithCustomer', {
                    name: activeCustomer?.fullName || initialCustomerName,
                  })
                : t('finance:payments.formModal.title')}
            </h2>
            <p className="text-xs text-slate-500">
              {t('finance:payments.formModal.subtitle')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common:actions.close')}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-4">
          {errorMsg && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
              {errorMsg}
            </div>
          )}

          <PaymentCustomerSelector
            selectedCustomerId={customerId}
            selectedCustomer={activeCustomer ?? null}
            fallbackCustomerName={initialCustomerName}
            lockedByInvoice={Boolean(lockedTargetInvoiceId)}
            onSelectCustomer={handleSelectCustomer}
            onClearInvoiceLock={
              lockedTargetInvoiceId ? handleClearInvoiceLock : undefined
            }
          />

          {/* Selected Customer Financial Account Summary */}
          {customerId && accountQuery.isLoading && (
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-xs text-slate-600">
              <RefreshCw className="h-4 w-4 animate-spin text-teal-700" />
              <span>{t('finance:payments.formModal.loadingSummary')}</span>
            </div>
          )}

          {customerId && accountQuery.isError && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 flex flex-wrap items-center justify-between gap-2">
              <span>
                {accountQuery.error instanceof Error
                  ? accountQuery.error.message
                  : t('finance:payments.formModal.summaryLoadError')}
              </span>
              <button
                type="button"
                onClick={() => void accountQuery.refetch()}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-red-300 bg-white px-2.5 font-semibold text-red-800 hover:bg-red-100 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>{t('common:actions.retry')}</span>
              </button>
            </div>
          )}

          {customerId && accountOverview && accountSnapshot && netBalanceLabel && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                  <span className="font-semibold text-slate-900">
                    {accountOverview.customer.fullName}
                  </span>
                  <span className="font-mono text-slate-600">
                    ({accountOverview.customer.customerCode})
                  </span>
                  <span
                    className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${
                      getCustomerStatusBadgeStyle(accountOverview.customer.status)
                        .className
                    }`}
                  >
                    {getCustomerStatusBadgeStyle(accountOverview.customer.status).label}
                  </span>
                </div>
                <span
                  className={`font-mono font-bold tabular-nums ${
                    netBalanceLabel.tone === 'due'
                      ? 'text-red-700'
                      : netBalanceLabel.tone === 'advance'
                      ? 'text-emerald-700'
                      : 'text-slate-800'
                  }`}
                >
                  {t('finance:payments.formModal.netLabel', {
                    balance: netBalanceLabel.text,
                  })}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                <div className="rounded-lg border border-slate-200 bg-white px-3 py-2">
                  <p className="text-[11px] text-slate-500">
                    {t('finance:payments.formModal.outstandingDues')}
                  </p>
                  <p className="mt-0.5 font-mono font-bold text-slate-900 tabular-nums">
                    {formatPaiseToInr(accountSnapshot.outstandingObligationsPaise)}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-white px-3 py-2">
                  <p className="text-[11px] text-slate-500">
                    {t('finance:payments.formModal.unpaidInvoices')}
                  </p>
                  <p className="mt-0.5 font-mono font-bold text-slate-900 tabular-nums">
                    {eligibility.unpaidInvoices.length}
                  </p>
                  {eligibility.unpaidInvoices.length > 0 && (
                    <p className="mt-0.5 text-[10px] text-slate-500 truncate">
                      {eligibility.unpaidInvoices
                        .slice(0, 2)
                        .map((inv) => inv.label)
                        .join(', ')}
                      {eligibility.unpaidInvoices.length > 2 ? '…' : ''}
                    </p>
                  )}
                </div>
                <div className="col-span-2 sm:col-span-1 rounded-lg border border-slate-200 bg-white px-3 py-2">
                  <p className="text-[11px] text-slate-500">
                    {t('finance:payments.formModal.availableAdvance')}
                  </p>
                  <p className="mt-0.5 font-mono font-bold text-emerald-700 tabular-nums">
                    {formatPaiseToInr(accountSnapshot.unappliedAdvancePaise)}
                  </p>
                </div>
              </div>

              {eligibility.openingBalancePending && (
                <div className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5 text-amber-950 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700 mt-0.5" />
                    <span>
                      {t('finance:payments.formModal.openingBalanceWarning', {
                        amount: formatPaiseToInr(
                          accountOverview.customer.openingBalancePaise
                        ),
                        type: accountOverview.customer.openingBalanceType,
                      })}
                    </span>
                  </div>
                  <Link
                    to="/shop/reports?tab=opening-balances"
                    onClick={onClose}
                    className="font-semibold text-amber-950 underline whitespace-nowrap"
                  >
                    {t('finance:payments.formModal.reviewAndImport')}
                  </Link>
                </div>
              )}

              {!eligibility.openingBalancePending && eligibility.infoBanner && (
                <p className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] text-slate-700">
                  {eligibility.infoBanner}
                </p>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t('finance:payments.formModal.fields.amountReceived')}
              </label>
              <input
                type="text"
                inputMode="decimal"
                required
                value={amountRupees}
                onChange={(e) => setAmountRupees(e.target.value)}
                placeholder={t(
                  'finance:payments.formModal.fields.amountPlaceholder'
                )}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 font-mono text-sm font-semibold"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t('finance:payments.formModal.fields.paymentDate')}
              </label>
              <input
                type="date"
                required
                max={getTodayIstIsoDate()}
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 font-mono text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t('finance:payments.formModal.fields.paymentMethod')}
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-xs font-medium"
              >
                <option value="CASH">{t('common:paymentMethods.CASH')}</option>
                <option value="UPI">{t('common:paymentMethods.UPI')}</option>
                <option value="BANK_TRANSFER">
                  {t('common:paymentMethods.BANK_TRANSFER')}
                </option>
                <option value="CHEQUE">
                  {t('finance:payments.formModal.fields.chequeClearedOption')}
                </option>
                <option value="OTHER">{t('common:paymentMethods.OTHER')}</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {paymentMethod === 'CHEQUE'
                  ? t('finance:payments.formModal.fields.chequeReferenceLabel')
                  : t('finance:payments.formModal.fields.referenceLabel')}
              </label>
              <input
                type="text"
                required={paymentMethod === 'CHEQUE'}
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
                placeholder={
                  paymentMethod === 'CHEQUE'
                    ? t(
                        'finance:payments.formModal.fields.chequeReferencePlaceholder'
                      )
                    : t('finance:payments.formModal.fields.referencePlaceholder')
                }
                className="min-h-[42px] w-full rounded-xl border border-slate-300 px-3 text-xs"
              />
              {paymentMethod === 'CHEQUE' && (
                <p className="mt-1 text-[11px] text-amber-800">
                  {t('finance:payments.formModal.fields.chequeHint')}
                </p>
              )}
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t('finance:payments.formModal.fields.allocationStrategy')}
              </label>
              <select
                value={strategy}
                onChange={(e) =>
                  setStrategy(e.target.value as PaymentAllocationStrategy)
                }
                className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-xs font-medium"
              >
                <option value="OLDEST_DUE_FIRST">
                  {t('finance:payments.formModal.fields.strategyFifo')}
                </option>
                <option value="MANUAL">
                  {t('finance:payments.formModal.fields.strategyManual')}
                </option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              {t('finance:payments.formModal.fields.notesLabel')}
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t(
                'finance:payments.formModal.fields.notesPlaceholder'
              )}
              className="min-h-[40px] w-full rounded-xl border border-slate-300 px-3 text-xs"
            />
          </div>

          {previewQuery.isError && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              {previewQuery.error instanceof Error
                ? previewQuery.error.message
                : t('finance:payments.formModal.previewWarning')}
            </div>
          )}

          {preview && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-slate-900">
                  {t('finance:payments.formModal.preview.title')}
                </span>
                <span className="font-mono text-slate-700 tabular-nums">
                  {t('finance:payments.formModal.preview.current', {
                    balance: formatSignedPaiseAccountLabel(
                      preview.currentNetBalancePaise
                    ).text,
                  })}{' '}
                  →{' '}
                  <strong>
                    {t('finance:payments.formModal.preview.projected', {
                      balance: formatSignedPaiseAccountLabel(
                        preview.projectedNetBalancePaise
                      ).text,
                    })}
                  </strong>
                </span>
              </div>

              {strategy === 'MANUAL' && preview.openObligations.length > 0 && (
                <div className="space-y-2 border-t border-slate-200 pt-2.5">
                  <p className="text-[11px] text-slate-600">
                    {t('finance:payments.formModal.preview.manualPrompt')}
                  </p>
                  {preview.openObligations.map((ob) => {
                    const key = `${ob.targetType}:${ob.targetId}`;
                    return (
                      <div
                        key={key}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 border border-slate-200"
                      >
                        <div>
                          <p className="font-semibold text-slate-900">{ob.label}</p>
                          <p className="font-mono text-[11px] text-slate-500">
                            {t(
                              'finance:payments.formModal.preview.unpaidItem',
                              {
                                amount: formatPaiseToInr(
                                  ob.remainingAmountPaise
                                ),
                              }
                            )}
                            {ob.dueDate
                              ? ` · ${t(
                                  'finance:payments.formModal.preview.dueDate',
                                  { date: ob.dueDate }
                                )}`
                              : ''}
                          </p>
                        </div>
                        <input
                          type="text"
                          inputMode="decimal"
                          value={manualInputs[key] ?? ''}
                          onChange={(e) =>
                            setManualInputs((prev) => ({
                              ...prev,
                              [key]: e.target.value,
                            }))
                          }
                          placeholder="0"
                          className="min-h-[36px] w-28 rounded-lg border border-slate-300 px-2.5 text-right font-mono text-xs"
                        />
                      </div>
                    );
                  })}
                </div>
              )}

              {preview.plannedAllocations.length > 0 && (
                <div className="space-y-1 border-t border-slate-200 pt-2">
                  {preview.plannedAllocations.map((pa) => (
                    <div
                      key={`${pa.targetType}:${pa.targetId}`}
                      className="flex justify-between text-slate-700"
                    >
                      <span>{pa.label}</span>
                      <span className="font-mono font-semibold tabular-nums">
                        {formatPaiseToInr(pa.allocatedAmountPaise)}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex justify-between border-t border-slate-200 pt-2 font-semibold">
                <span>
                  {t('finance:payments.formModal.preview.unappliedRetained')}
                </span>
                <span className="font-mono text-teal-800 tabular-nums">
                  {formatPaiseToInr(preview.unappliedAdvanceAddedPaise)}
                </span>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              {t('common:actions.cancel')}
            </button>
            <button
              type="submit"
              disabled={recordMutation.isPending || !eligibility.canSubmit}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-teal-700 px-5 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>
                {recordMutation.isPending
                  ? t('finance:payments.formModal.saving')
                  : t('finance:payments.formModal.save')}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
