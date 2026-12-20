import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CalendarOff,
  CheckCircle2,
  Clock,
  Info,
  Minus,
  Plus,
  RefreshCw,
  SlidersHorizontal,
  Sun,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { customerPortalApi } from '../../services/customerPortalApi';
import type {
  CustomerMilkRequestPreviewResponse,
  CustomerMilkRequestSubmitPayload,
  CustomerMilkRequestType,
  CustomerSubscriptionStatus,
  SubscriptionDeliveryShift,
  SubscriptionFrequency,
  WeekdayName,
} from '../../types/api';
import {
  formatFrequencyLabel,
  formatPaiseToInr,
  formatQuantityWithUnit,
  getTodayIstIsoDate,
} from '../../utils/formatters';
import { formatBusinessDateShort } from './customerPortalDisplay';

export interface CustomerMilkRequestModalPrefill {
  requestType?: CustomerMilkRequestType;
  startDate?: string;
  endDateInclusive?: string;
  subscriptionId?: string;
  targetExceptionId?: string;
}

interface CustomerMilkRequestModalProps {
  open: boolean;
  onClose: () => void;
  prefill?: CustomerMilkRequestModalPrefill | null;
  onSubmitted?: () => void;
}

const ALL_WEEKDAYS: readonly WeekdayName[] = [
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
  'SUNDAY',
] as const;

const REQUEST_TYPE_OPTIONS: Array<{
  type: CustomerMilkRequestType;
  Icon: typeof CalendarOff;
}> = [
  { type: 'SKIP_DELIVERY', Icon: CalendarOff },
  { type: 'QUANTITY_OVERRIDE', Icon: SlidersHorizontal },
  { type: 'EXTRA_MILK', Icon: Plus },
  { type: 'VACATION', Icon: Sun },
  { type: 'VACATION_RESUME', Icon: RefreshCw },
  { type: 'SUBSCRIPTION_CHANGE', Icon: RefreshCw },
];

function createIdempotencyKey(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `creq_${crypto.randomUUID()}`;
    }
  } catch {
    // Fallback below
  }
  return `creq_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
}

export function CustomerMilkRequestModal({
  open,
  onClose,
  prefill,
  onSubmitted,
}: CustomerMilkRequestModalProps) {
  const { t, i18n } = useTranslation(['auth', 'common']);
  const queryClient = useQueryClient();
  const intlLocale = i18n.language as 'en-IN' | 'hi-IN' | 'te-IN';

  const optionsQuery = useQuery({
    queryKey: ['customer-portal-request-options'],
    queryFn: () => customerPortalApi.getRequestOptions(),
    enabled: open,
  });

  const options = optionsQuery.data;
  const todayIst = options?.todayIst ?? getTodayIstIsoDate();
  const maxDateIst = options?.maxDateIst;

  const activeSubscriptions = useMemo(
    () => (options?.subscriptions ?? []).filter((s) => s.status === 'ACTIVE'),
    [options?.subscriptions]
  );
  const allSubscriptions = options?.subscriptions ?? [];
  const extraProducts = options?.extraProducts ?? [];
  const activeVacations = options?.activeVacations ?? [];

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [requestType, setRequestType] =
    useState<CustomerMilkRequestType>('SKIP_DELIVERY');
  const [startDate, setStartDate] = useState<string>(todayIst);
  const [endDateInclusive, setEndDateInclusive] = useState<string>(todayIst);
  const [applicableShift, setApplicableShift] = useState<
    'ALL_SHIFTS' | 'MORNING' | 'EVENING'
  >('ALL_SHIFTS');
  const [subscriptionId, setSubscriptionId] = useState<string>('');
  const [extraSourceMode, setExtraSourceMode] = useState<'SUBSCRIPTION' | 'PRODUCT'>(
    'SUBSCRIPTION'
  );
  const [productId, setProductId] = useState<string>('');
  const [targetExceptionId, setTargetExceptionId] = useState<string>('');
  const [quantityBase, setQuantityBase] = useState<number>(1000);
  const [subNewQuantityBase, setSubNewQuantityBase] = useState<number>(1000);
  const [subNewShift, setSubNewShift] =
    useState<SubscriptionDeliveryShift>('MORNING');
  const [subNewFrequency, setSubNewFrequency] =
    useState<SubscriptionFrequency>('DAILY');
  const [subNewWeekdays, setSubNewWeekdays] = useState<WeekdayName[]>([]);
  const [subNewIntervalDays, setSubNewIntervalDays] = useState<number>(2);
  const [subNewStatus, setSubNewStatus] =
    useState<CustomerSubscriptionStatus>('ACTIVE');
  const [reason, setReason] = useState<string>('');
  const [previewData, setPreviewData] =
    useState<CustomerMilkRequestPreviewResponse['preview'] | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState<string>('');
  const [submittedCode, setSubmittedCode] = useState<string | null>(null);
  const [submittedAutoApplied, setSubmittedAutoApplied] = useState(false);

  // Initialize form state whenever modal opens
  useEffect(() => {
    if (!open) return;
    const defaultType = prefill?.requestType ?? 'SKIP_DELIVERY';
    const initialDate =
      prefill?.startDate && prefill.startDate >= todayIst
        ? prefill.startDate
        : todayIst;
    setStep(1);
    setRequestType(defaultType);
    setStartDate(initialDate);
    setEndDateInclusive(
      prefill?.endDateInclusive && prefill.endDateInclusive >= initialDate
        ? prefill.endDateInclusive
        : initialDate
    );
    setApplicableShift('ALL_SHIFTS');
    setSubscriptionId(prefill?.subscriptionId ?? '');
    setTargetExceptionId(prefill?.targetExceptionId ?? '');
    setProductId('');
    setReason('');
    setPreviewData(null);
    setErrorMessage(null);
    setSubmittedCode(null);
    setSubmittedAutoApplied(false);
    setIdempotencyKey(createIdempotencyKey());
  }, [open, prefill, todayIst]);

  // Seed default subscription/product/vacation when options finish loading
  useEffect(() => {
    if (!open || !options) return;
    const targetList =
      requestType === 'SUBSCRIPTION_CHANGE'
        ? allSubscriptions
        : activeSubscriptions;
    if (!subscriptionId && targetList.length > 0) {
      const first = targetList[0];
      setSubscriptionId(first._id);
      setQuantityBase(first.quantityBase);
      setSubNewQuantityBase(first.quantityBase);
      setSubNewShift(first.deliveryShift);
      setSubNewFrequency(first.frequency);
      setSubNewWeekdays(first.selectedWeekdays);
      setSubNewIntervalDays(first.intervalDays ?? 2);
      setSubNewStatus(first.status);
    } else if (subscriptionId) {
      const match = allSubscriptions.find((s) => s._id === subscriptionId);
      if (match) {
        setQuantityBase((prev) => (prev > 0 ? prev : match.quantityBase));
        setSubNewQuantityBase(match.quantityBase);
        setSubNewShift(match.deliveryShift);
        setSubNewFrequency(match.frequency);
        setSubNewWeekdays(match.selectedWeekdays);
        setSubNewIntervalDays(match.intervalDays ?? 2);
        setSubNewStatus(match.status);
      }
    }
    if (!productId && extraProducts.length > 0) {
      setProductId(extraProducts[0]._id);
    }
    if (!targetExceptionId && activeVacations.length > 0) {
      setTargetExceptionId(activeVacations[0]._id);
    }
  }, [
    open,
    options,
    requestType,
    activeSubscriptions,
    allSubscriptions,
    extraProducts,
    activeVacations,
    subscriptionId,
    productId,
    targetExceptionId,
  ]);

  // Escape key closes modal
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const selectedSub = useMemo(
    () => allSubscriptions.find((s) => s._id === subscriptionId) ?? null,
    [allSubscriptions, subscriptionId]
  );

  const selectedExtraProduct = useMemo(
    () => extraProducts.find((p) => p._id === productId) ?? null,
    [extraProducts, productId]
  );

  const selectedVacation = useMemo(
    () => activeVacations.find((v) => v._id === targetExceptionId) ?? null,
    [activeVacations, targetExceptionId]
  );

  const activeQuantityProduct =
    requestType === 'EXTRA_MILK' && extraSourceMode === 'PRODUCT'
      ? selectedExtraProduct
      : selectedSub;

  const minQty = activeQuantityProduct?.minimumQuantityBase ?? 250;
  const stepQty = activeQuantityProduct?.quantityStepBase ?? 250;

  const handleSelectSubscription = (subId: string) => {
    setSubscriptionId(subId);
    const sub = allSubscriptions.find((s) => s._id === subId);
    if (!sub) return;
    setQuantityBase(
      requestType === 'EXTRA_MILK' ? sub.minimumQuantityBase : sub.quantityBase
    );
    setSubNewQuantityBase(sub.quantityBase);
    setSubNewShift(sub.deliveryShift);
    setSubNewFrequency(sub.frequency);
    setSubNewWeekdays(sub.selectedWeekdays);
    setSubNewIntervalDays(sub.intervalDays ?? 2);
    setSubNewStatus(sub.status);
  };

  const handleSelectType = (nextType: CustomerMilkRequestType) => {
    setRequestType(nextType);
    setErrorMessage(null);
    setPreviewData(null);
    if (nextType === 'EXTRA_MILK') {
      if (activeSubscriptions.length > 0) {
        setExtraSourceMode('SUBSCRIPTION');
        const sub = selectedSub ?? activeSubscriptions[0];
        setSubscriptionId(sub._id);
        setQuantityBase(sub.minimumQuantityBase);
        setApplicableShift(sub.deliveryShift);
      } else {
        setExtraSourceMode('PRODUCT');
        setApplicableShift('MORNING');
        if (extraProducts[0]) {
          setProductId(extraProducts[0]._id);
          setQuantityBase(extraProducts[0].minimumQuantityBase);
        }
      }
    } else if (nextType === 'QUANTITY_OVERRIDE' && selectedSub) {
      setQuantityBase(selectedSub.quantityBase + selectedSub.quantityStepBase);
    } else if (nextType === 'VACATION') {
      setApplicableShift('ALL_SHIFTS');
      if (endDateInclusive < startDate) {
        setEndDateInclusive(startDate);
      }
    } else if (nextType === 'VACATION_RESUME' && activeVacations[0]) {
      const vac = activeVacations.find((v) => v._id === targetExceptionId) ?? activeVacations[0];
      setTargetExceptionId(vac._id);
      const safeStart = vac.startDate > todayIst ? vac.startDate : todayIst;
      setStartDate(safeStart);
    }
  };

  const buildPayload = (includeKey: boolean): CustomerMilkRequestSubmitPayload => {
    const trimmedReason = reason.trim() || null;
    const base: CustomerMilkRequestSubmitPayload = {
      requestType,
      startDate,
      ...(trimmedReason ? { reason: trimmedReason } : {}),
      ...(includeKey && idempotencyKey ? { idempotencyKey } : {}),
    };

    if (requestType === 'SKIP_DELIVERY') {
      return {
        ...base,
        customerSubscriptionId: subscriptionId || null,
        applicableShift: selectedSub?.deliveryShift ?? applicableShift,
      };
    }

    if (requestType === 'QUANTITY_OVERRIDE') {
      return {
        ...base,
        customerSubscriptionId: subscriptionId || null,
        applicableShift: selectedSub?.deliveryShift ?? applicableShift,
        requestedQuantityBase: quantityBase,
      };
    }

    if (requestType === 'EXTRA_MILK') {
      if (extraSourceMode === 'SUBSCRIPTION' && selectedSub) {
        return {
          ...base,
          customerSubscriptionId: selectedSub._id,
          applicableShift: selectedSub.deliveryShift,
          extraQuantityBase: quantityBase,
        };
      }
      return {
        ...base,
        productId: productId || null,
        applicableShift:
          applicableShift === 'EVENING' ? 'EVENING' : 'MORNING',
        extraQuantityBase: quantityBase,
      };
    }

    if (requestType === 'VACATION') {
      return {
        ...base,
        endDateInclusive: endDateInclusive || startDate,
        applicableShift,
      };
    }

    if (requestType === 'VACATION_RESUME') {
      return {
        ...base,
        targetExceptionId: targetExceptionId || null,
      };
    }

    // SUBSCRIPTION_CHANGE
    return {
      ...base,
      customerSubscriptionId: subscriptionId || null,
      requestedSubscriptionChanges: {
        quantityBase: subNewQuantityBase,
        deliveryShift: subNewShift,
        frequency: subNewFrequency,
        selectedWeekdays:
          subNewFrequency === 'SELECTED_WEEKDAYS' ? subNewWeekdays : [],
        intervalDays:
          subNewFrequency === 'EVERY_N_DAYS' ? subNewIntervalDays : null,
        status: subNewStatus,
      },
    };
  };

  const previewMutation = useMutation({
    mutationFn: () => customerPortalApi.previewRequest(buildPayload(false)),
    onSuccess: (res) => {
      setPreviewData(res.preview);
      setErrorMessage(null);
      setIdempotencyKey(createIdempotencyKey());
      setStep(3);
    },
    onError: (err) => {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : t('auth:customerPortal.requests.errors.previewFailed')
      );
    },
  });

  const submitMutation = useMutation({
    mutationFn: () => customerPortalApi.submitRequest(buildPayload(true)),
    onSuccess: (res) => {
      setSubmittedCode(res.request.requestCode);
      setSubmittedAutoApplied(Boolean(res.autoApplied));
      setErrorMessage(null);
      void queryClient.invalidateQueries({
        queryKey: ['customer-portal-requests'],
      });
      if (res.autoApplied) {
        void queryClient.invalidateQueries({
          queryKey: ['customer-portal-dashboard'],
        });
        void queryClient.invalidateQueries({
          queryKey: ['customer-portal-calendar'],
        });
        void queryClient.invalidateQueries({
          queryKey: ['customer-portal-subscriptions'],
        });
      }
      onSubmitted?.();
    },
    onError: (err) => {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : t('auth:customerPortal.requests.errors.submitFailed')
      );
    },
  });

  if (!open) return null;

  const formatDeltaAmount = (delta: number | null) => {
    if (delta === null) return t('auth:customerPortal.ratePending');
    if (delta === 0) return formatPaiseToInr(0, intlLocale);
    const sign = delta > 0 ? '+' : '-';
    return `${sign}${formatPaiseToInr(Math.abs(delta), intlLocale)}`;
  };

  const canProceedFromStep1 = Boolean(
    startDate &&
      startDate >= todayIst &&
      (requestType !== 'VACATION' || endDateInclusive >= startDate) &&
      (requestType !== 'VACATION_RESUME' || activeVacations.length > 0)
  );

  const toggleWeekday = (wd: WeekdayName) => {
    setSubNewWeekdays((prev) =>
      prev.includes(wd) ? prev.filter((item) => item !== wd) : [...prev, wd]
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-[1px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="customer-request-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg max-h-[92dvh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white shadow-xl border border-slate-200 flex flex-col">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-5 py-4 rounded-t-3xl sm:rounded-t-2xl">
          <div>
            <h2
              id="customer-request-modal-title"
              className="text-base font-bold text-slate-900"
            >
              {submittedCode
                ? t('auth:customerPortal.requests.submittedTitle')
                : t('auth:customerPortal.requests.modalTitle')}
            </h2>
            {!submittedCode && (
              <p className="text-xs text-slate-500">
                {t('auth:customerPortal.requests.stepIndicator', {
                  step,
                  total: 3,
                })}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common:actions.close', { defaultValue: 'Close' })}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {optionsQuery.isLoading && (
            <p className="py-8 text-center text-sm text-slate-600">
              {t('auth:customerPortal.loading')}
            </p>
          )}

          {optionsQuery.isError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800 flex items-start gap-2"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                {optionsQuery.error instanceof Error
                  ? optionsQuery.error.message
                  : t('auth:customerPortal.loadError')}
              </span>
            </div>
          )}

          {options && !options.canSubmitRequests && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 flex items-start gap-2.5">
              <Info className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{t('auth:customerPortal.requests.requestsDisabledNotice')}</span>
            </div>
          )}

          {submittedCode ? (
            <div className="py-4 text-center space-y-4">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-teal-50 text-teal-700">
                <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-mono font-semibold text-teal-700">
                  {submittedCode}
                </p>
                <p className="text-sm text-slate-700">
                  {submittedAutoApplied
                    ? t('auth:customerPortal.requests.autoAppliedBody')
                    : t('auth:customerPortal.requests.submittedBody')}
                </p>
              </div>
              <div
                className={`rounded-xl border p-3 text-xs ${
                  submittedAutoApplied
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                    : 'border-dashed border-amber-300 bg-amber-50/70 text-amber-900'
                }`}
              >
                {submittedAutoApplied
                  ? t('auth:customerPortal.requests.autoAppliedNotice')
                  : t('auth:customerPortal.requests.pendingApprovalNotice')}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-full min-h-[44px] rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 cursor-pointer"
              >
                {t('common:actions.done', { defaultValue: 'Done' })}
              </button>
            </div>
          ) : (
            options &&
            options.canSubmitRequests && (
              <>
                {errorMessage && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 flex items-start gap-2"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                {/* STEP 1: Select Request Type & Dates */}
                {step === 1 && (
                  <div className="space-y-4">
                    <div>
                      <p className="text-xs font-semibold text-slate-700 mb-2">
                        {t('auth:customerPortal.requests.chooseActionLabel')}
                      </p>
                      <div className="grid grid-cols-2 gap-2.5">
                        {REQUEST_TYPE_OPTIONS.map(({ type, Icon }) => {
                          const active = requestType === type;
                          const disabled =
                            type === 'VACATION_RESUME' &&
                            activeVacations.length === 0;
                          return (
                            <button
                              key={type}
                              type="button"
                              disabled={disabled}
                              onClick={() => handleSelectType(type)}
                              className={`min-h-[56px] rounded-xl border p-3 text-left transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed flex flex-col justify-between ${
                                active
                                  ? 'border-teal-600 bg-teal-50 text-teal-900'
                                  : 'border-slate-200 bg-white text-slate-800 hover:border-teal-300'
                              }`}
                            >
                              <Icon
                                className={`h-4 w-4 ${
                                  active ? 'text-teal-700' : 'text-slate-500'
                                }`}
                                aria-hidden="true"
                              />
                              <span className="mt-1.5 text-xs font-semibold leading-tight">
                                {t(`auth:customerPortal.requests.types.${type}`)}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-slate-700">
                          {requestType === 'VACATION'
                            ? t('auth:customerPortal.requests.startDateLabel')
                            : requestType === 'VACATION_RESUME'
                              ? t('auth:customerPortal.requests.resumeDateLabel')
                              : t('auth:customerPortal.requests.dateLabel')}
                        </span>
                        <input
                          type="date"
                          value={startDate}
                          min={todayIst}
                          max={maxDateIst}
                          onChange={(e) => {
                            const val = e.target.value;
                            setStartDate(val);
                            if (endDateInclusive < val) {
                              setEndDateInclusive(val);
                            }
                          }}
                          className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                        />
                      </label>

                      {requestType === 'VACATION' && (
                        <label className="block space-y-1">
                          <span className="text-xs font-semibold text-slate-700">
                            {t('auth:customerPortal.requests.endDateLabel')}
                          </span>
                          <input
                            type="date"
                            value={endDateInclusive}
                            min={startDate || todayIst}
                            max={maxDateIst}
                            onChange={(e) => setEndDateInclusive(e.target.value)}
                            className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                          />
                        </label>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={!canProceedFromStep1}
                      onClick={() => {
                        setErrorMessage(null);
                        setStep(2);
                      }}
                      className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <span>{t('auth:customerPortal.requests.nextStep')}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                )}

                {/* STEP 2: Request Details */}
                {step === 2 && (
                  <div className="space-y-4">
                    {/* Subscription selection for skip / qty override / subscription change */}
                    {(requestType === 'SKIP_DELIVERY' ||
                      requestType === 'QUANTITY_OVERRIDE' ||
                      requestType === 'SUBSCRIPTION_CHANGE') && (
                      <div className="space-y-2">
                        <p className="text-xs font-semibold text-slate-700">
                          {t('auth:customerPortal.requests.selectSubscriptionLabel')}
                        </p>
                        <div className="space-y-2">
                          {(requestType === 'SUBSCRIPTION_CHANGE'
                            ? allSubscriptions
                            : activeSubscriptions
                          ).map((sub) => {
                            const selected = sub._id === subscriptionId;
                            return (
                              <button
                                key={sub._id}
                                type="button"
                                onClick={() => handleSelectSubscription(sub._id)}
                                className={`w-full min-h-[52px] rounded-xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                                  selected
                                    ? 'border-teal-600 bg-teal-50 text-teal-950'
                                    : 'border-slate-200 bg-white text-slate-800 hover:border-teal-300'
                                }`}
                              >
                                <div>
                                  <p className="text-sm font-semibold">
                                    {sub.productName}
                                  </p>
                                  <p className="text-xs text-slate-600">
                                    {t(
                                      `auth:customerPortal.shifts.${sub.deliveryShift}`
                                    )}{' '}
                                    ·{' '}
                                    {formatFrequencyLabel(
                                      sub.frequency,
                                      sub.selectedWeekdays,
                                      sub.intervalDays
                                    )}
                                  </p>
                                </div>
                                <span className="text-sm font-bold tabular-nums text-teal-800">
                                  {formatQuantityWithUnit(
                                    sub.quantityBase,
                                    sub.baseUnit,
                                    sub.displayUnit
                                  )}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Extra milk source & product */}
                    {requestType === 'EXTRA_MILK' && (
                      <div className="space-y-3">
                        {activeSubscriptions.length > 0 && (
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setExtraSourceMode('SUBSCRIPTION');
                                if (selectedSub) {
                                  setQuantityBase(selectedSub.minimumQuantityBase);
                                  setApplicableShift(selectedSub.deliveryShift);
                                }
                              }}
                              className={`min-h-[44px] rounded-xl border text-xs font-semibold cursor-pointer ${
                                extraSourceMode === 'SUBSCRIPTION'
                                  ? 'border-teal-600 bg-teal-50 text-teal-900'
                                  : 'border-slate-200 text-slate-700'
                              }`}
                            >
                              {t('auth:customerPortal.requests.extraFromSub')}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setExtraSourceMode('PRODUCT');
                                if (selectedExtraProduct) {
                                  setQuantityBase(
                                    selectedExtraProduct.minimumQuantityBase
                                  );
                                }
                                if (applicableShift === 'ALL_SHIFTS') {
                                  setApplicableShift('MORNING');
                                }
                              }}
                              className={`min-h-[44px] rounded-xl border text-xs font-semibold cursor-pointer ${
                                extraSourceMode === 'PRODUCT'
                                  ? 'border-teal-600 bg-teal-50 text-teal-900'
                                  : 'border-slate-200 text-slate-700'
                              }`}
                            >
                              {t('auth:customerPortal.requests.extraAnyProduct')}
                            </button>
                          </div>
                        )}

                        {extraSourceMode === 'SUBSCRIPTION' &&
                        activeSubscriptions.length > 0 ? (
                          <select
                            value={subscriptionId}
                            onChange={(e) => handleSelectSubscription(e.target.value)}
                            className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900"
                          >
                            {activeSubscriptions.map((sub) => (
                              <option key={sub._id} value={sub._id}>
                                {sub.productName} (
                                {t(
                                  `auth:customerPortal.shifts.${sub.deliveryShift}`
                                )}
                                )
                              </option>
                            ))}
                          </select>
                        ) : (
                          <>
                            <label className="block space-y-1">
                              <span className="text-xs font-semibold text-slate-700">
                                {t('auth:customerPortal.requests.selectProductLabel')}
                              </span>
                              <select
                                value={productId}
                                onChange={(e) => {
                                  const nextId = e.target.value;
                                  setProductId(nextId);
                                  const prod = extraProducts.find(
                                    (p) => p._id === nextId
                                  );
                                  if (prod) {
                                    setQuantityBase(prod.minimumQuantityBase);
                                  }
                                }}
                                className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900"
                              >
                                {extraProducts.map((p) => (
                                  <option key={p._id} value={p._id}>
                                    {p.name}
                                  </option>
                                ))}
                              </select>
                            </label>
                            <div>
                              <p className="text-xs font-semibold text-slate-700 mb-1.5">
                                {t('auth:customerPortal.requests.shiftLabel')}
                              </p>
                              <div className="grid grid-cols-2 gap-2">
                                {(['MORNING', 'EVENING'] as const).map((sh) => (
                                  <button
                                    key={sh}
                                    type="button"
                                    onClick={() => setApplicableShift(sh)}
                                    className={`min-h-[44px] rounded-xl border text-xs font-semibold cursor-pointer ${
                                      applicableShift === sh
                                        ? 'border-teal-600 bg-teal-50 text-teal-900'
                                        : 'border-slate-200 text-slate-700'
                                    }`}
                                  >
                                    {t(`auth:customerPortal.shifts.${sh}`)}
                                  </button>
                                ))}
                              </div>
                            </div>
                          </>
                        )}
                      </div>
                    )}

                    {/* Quantity input for override or extra milk */}
                    {(requestType === 'QUANTITY_OVERRIDE' ||
                      requestType === 'EXTRA_MILK') &&
                      activeQuantityProduct && (
                        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5">
                          <div className="flex items-center justify-between text-xs text-slate-600">
                            <span>
                              {requestType === 'EXTRA_MILK'
                                ? t('auth:customerPortal.requests.extraQtyLabel')
                                : t(
                                    'auth:customerPortal.requests.newQtyLabel'
                                  )}
                            </span>
                            <span className="tabular-nums">
                              {t('auth:customerPortal.requests.stepHint', {
                                min: formatQuantityWithUnit(
                                  minQty,
                                  activeQuantityProduct.baseUnit,
                                  activeQuantityProduct.displayUnit
                                ),
                                step: formatQuantityWithUnit(
                                  stepQty,
                                  activeQuantityProduct.baseUnit,
                                  activeQuantityProduct.displayUnit
                                ),
                              })}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-3">
                            <button
                              type="button"
                              onClick={() =>
                                setQuantityBase((q) => Math.max(minQty, q - stepQty))
                              }
                              aria-label={t('auth:customerPortal.requests.decreaseQty')}
                              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 cursor-pointer"
                            >
                              <Minus className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <div className="text-center">
                              <p className="text-lg font-bold text-slate-900 tabular-nums">
                                {formatQuantityWithUnit(
                                  quantityBase,
                                  activeQuantityProduct.baseUnit,
                                  activeQuantityProduct.displayUnit
                                )}
                              </p>
                              {requestType === 'QUANTITY_OVERRIDE' &&
                                selectedSub && (
                                  <p className="text-xs text-slate-500 tabular-nums">
                                    {t(
                                      'auth:customerPortal.requests.currentQtyHint',
                                      {
                                        qty: formatQuantityWithUnit(
                                          selectedSub.quantityBase,
                                          selectedSub.baseUnit,
                                          selectedSub.displayUnit
                                        ),
                                      }
                                    )}
                                  </p>
                                )}
                            </div>
                            <button
                              type="button"
                              onClick={() => setQuantityBase((q) => q + stepQty)}
                              aria-label={t('auth:customerPortal.requests.increaseQty')}
                              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 cursor-pointer"
                            >
                              <Plus className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      )}

                    {/* Vacation shift selector */}
                    {requestType === 'VACATION' && (
                      <div>
                        <p className="text-xs font-semibold text-slate-700 mb-1.5">
                          {t('auth:customerPortal.requests.shiftLabel')}
                        </p>
                        <div className="grid grid-cols-3 gap-2">
                          {(['ALL_SHIFTS', 'MORNING', 'EVENING'] as const).map(
                            (sh) => (
                              <button
                                key={sh}
                                type="button"
                                onClick={() => setApplicableShift(sh)}
                                className={`min-h-[44px] rounded-xl border px-2 text-xs font-semibold cursor-pointer ${
                                  applicableShift === sh
                                    ? 'border-teal-600 bg-teal-50 text-teal-900'
                                    : 'border-slate-200 text-slate-700'
                                }`}
                              >
                                {sh === 'ALL_SHIFTS'
                                  ? t('auth:customerPortal.shifts.BOTH')
                                  : t(`auth:customerPortal.shifts.${sh}`)}
                              </button>
                            )
                          )}
                        </div>
                      </div>
                    )}

                    {/* Vacation resume selector */}
                    {requestType === 'VACATION_RESUME' && (
                      <div className="space-y-2">
                        <p className="text-xs font-semibold text-slate-700">
                          {t('auth:customerPortal.requests.selectVacationLabel')}
                        </p>
                        {activeVacations.map((vac) => (
                          <button
                            key={vac._id}
                            type="button"
                            onClick={() => {
                              setTargetExceptionId(vac._id);
                              const safeStart =
                                vac.startDate > todayIst
                                  ? vac.startDate
                                  : todayIst;
                              setStartDate(safeStart);
                            }}
                            className={`w-full min-h-[48px] rounded-xl border px-3.5 py-2.5 text-left text-xs cursor-pointer ${
                              vac._id === targetExceptionId
                                ? 'border-teal-600 bg-teal-50 text-teal-950 font-semibold'
                                : 'border-slate-200 text-slate-700'
                            }`}
                          >
                            {formatBusinessDateShort(vac.startDate, i18n.language)}{' '}
                            –{' '}
                            {formatBusinessDateShort(
                              vac.endDateInclusive,
                              i18n.language
                            )}
                          </button>
                        ))}
                        {selectedVacation && (
                          <p className="text-xs text-slate-500">
                            {t('auth:customerPortal.requests.resumeRangeHint', {
                              start: formatBusinessDateShort(
                                selectedVacation.startDate,
                                i18n.language
                              ),
                              end: formatBusinessDateShort(
                                selectedVacation.endDateInclusive,
                                i18n.language
                              ),
                            })}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Permanent subscription change fields */}
                    {requestType === 'SUBSCRIPTION_CHANGE' && selectedSub && (
                      <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-xs font-semibold text-slate-700">
                            {t('auth:customerPortal.requests.newQtyLabel')}
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                setSubNewQuantityBase((q) =>
                                  Math.max(
                                    selectedSub.minimumQuantityBase,
                                    q - selectedSub.quantityStepBase
                                  )
                                )
                              }
                              aria-label={t(
                                'auth:customerPortal.requests.decreaseQty'
                              )}
                              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-300 bg-white cursor-pointer"
                            >
                              <Minus className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <span className="min-w-[68px] text-center text-sm font-bold tabular-nums text-slate-900">
                              {formatQuantityWithUnit(
                                subNewQuantityBase,
                                selectedSub.baseUnit,
                                selectedSub.displayUnit
                              )}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setSubNewQuantityBase(
                                  (q) => q + selectedSub.quantityStepBase
                                )
                              }
                              aria-label={t(
                                'auth:customerPortal.requests.increaseQty'
                              )}
                              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-300 bg-white cursor-pointer"
                            >
                              <Plus className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <label className="block space-y-1">
                            <span className="text-xs font-semibold text-slate-700">
                              {t('auth:customerPortal.myMilk.shiftLabel')}
                            </span>
                            <select
                              value={subNewShift}
                              onChange={(e) =>
                                setSubNewShift(
                                  e.target.value as SubscriptionDeliveryShift
                                )
                              }
                              className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-2.5 text-xs text-slate-900"
                            >
                              <option value="MORNING">
                                {t('auth:customerPortal.shifts.MORNING')}
                              </option>
                              <option value="EVENING">
                                {t('auth:customerPortal.shifts.EVENING')}
                              </option>
                            </select>
                          </label>
                          <label className="block space-y-1">
                            <span className="text-xs font-semibold text-slate-700">
                              {t('auth:customerPortal.requests.statusLabel')}
                            </span>
                            <select
                              value={subNewStatus}
                              onChange={(e) =>
                                setSubNewStatus(
                                  e.target.value as CustomerSubscriptionStatus
                                )
                              }
                              className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-2.5 text-xs text-slate-900"
                            >
                              <option value="ACTIVE">ACTIVE</option>
                              <option value="PAUSED">PAUSED</option>
                              <option value="STOPPED">STOPPED</option>
                            </select>
                          </label>
                        </div>

                        <label className="block space-y-1">
                          <span className="text-xs font-semibold text-slate-700">
                            {t('auth:customerPortal.myMilk.frequencyLabel')}
                          </span>
                          <select
                            value={subNewFrequency}
                            onChange={(e) =>
                              setSubNewFrequency(
                                e.target.value as SubscriptionFrequency
                              )
                            }
                            className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-2.5 text-xs text-slate-900"
                          >
                            <option value="DAILY">Daily</option>
                            <option value="ALTERNATE_DAYS">Alternate Days</option>
                            <option value="WEEKDAYS">Weekdays (Mon–Fri)</option>
                            <option value="WEEKENDS">Weekends (Sat–Sun)</option>
                            <option value="SELECTED_WEEKDAYS">
                              Selected Weekdays
                            </option>
                            <option value="EVERY_N_DAYS">Every N Days</option>
                          </select>
                        </label>

                        {subNewFrequency === 'SELECTED_WEEKDAYS' && (
                          <div className="flex flex-wrap gap-1.5">
                            {ALL_WEEKDAYS.map((wd) => {
                              const picked = subNewWeekdays.includes(wd);
                              return (
                                <button
                                  key={wd}
                                  type="button"
                                  onClick={() => toggleWeekday(wd)}
                                  className={`min-h-[38px] rounded-lg border px-2.5 text-xs font-semibold cursor-pointer ${
                                    picked
                                      ? 'border-teal-600 bg-teal-600 text-white'
                                      : 'border-slate-300 bg-white text-slate-700'
                                  }`}
                                >
                                  {t(`common:weekdaysShort.${wd.slice(0, 3)}`, {
                                    defaultValue: wd.slice(0, 3),
                                  })}
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {subNewFrequency === 'EVERY_N_DAYS' && (
                          <label className="block space-y-1">
                            <span className="text-xs font-semibold text-slate-700">
                              {t('auth:customerPortal.requests.intervalDaysLabel')}
                            </span>
                            <input
                              type="number"
                              min={1}
                              max={365}
                              value={subNewIntervalDays}
                              onChange={(e) =>
                                setSubNewIntervalDays(
                                  Math.max(1, Number(e.target.value) || 2)
                                )
                              }
                              className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
                            />
                          </label>
                        )}
                      </div>
                    )}

                    {/* Optional Note */}
                    <label className="block space-y-1">
                      <span className="text-xs font-semibold text-slate-700">
                        {t('auth:customerPortal.requests.reasonLabel')}
                      </span>
                      <textarea
                        rows={2}
                        maxLength={240}
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder={t(
                          'auth:customerPortal.requests.reasonPlaceholder'
                        )}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                      />
                    </label>

                    <div className="flex gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setErrorMessage(null);
                          setStep(1);
                        }}
                        className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                        <span>{t('auth:customerPortal.requests.backStep')}</span>
                      </button>
                      <button
                        type="button"
                        disabled={previewMutation.isPending}
                        onClick={() => previewMutation.mutate()}
                        className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
                      >
                        <span>
                          {previewMutation.isPending
                            ? t('auth:customerPortal.requests.calculatingPreview')
                            : t('auth:customerPortal.requests.reviewRequest')}
                        </span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                )}

                {/* STEP 3: Server-Authoritative Review & Confirm */}
                {step === 3 && previewData && (
                  <div className="space-y-4">
                    <div className="rounded-xl border border-dashed border-amber-300 bg-amber-50/70 p-3 text-xs text-amber-900 flex items-start gap-2">
                      <Clock className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>
                        {t('auth:customerPortal.requests.pendingApprovalNotice')}
                      </span>
                    </div>

                    <dl className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white text-sm">
                      <div className="flex justify-between gap-3 px-4 py-3">
                        <dt className="text-slate-500">
                          {t('auth:customerPortal.requests.reviewTypeLabel')}
                        </dt>
                        <dd className="font-semibold text-slate-900 text-right">
                          {t(
                            `auth:customerPortal.requests.types.${previewData.requestType}`
                          )}
                        </dd>
                      </div>
                      {previewData.productName && (
                        <div className="flex justify-between gap-3 px-4 py-3">
                          <dt className="text-slate-500">
                            {t('auth:customerPortal.requests.reviewProductLabel')}
                          </dt>
                          <dd className="font-semibold text-slate-900 text-right">
                            {previewData.productName}
                          </dd>
                        </div>
                      )}
                      <div className="flex justify-between gap-3 px-4 py-3">
                        <dt className="text-slate-500">
                          {t('auth:customerPortal.requests.reviewDatesLabel')}
                        </dt>
                        <dd className="font-semibold text-slate-900 text-right">
                          {formatBusinessDateShort(
                            previewData.startDate,
                            i18n.language
                          )}
                          {previewData.endDateInclusive !== previewData.startDate
                            ? ` – ${formatBusinessDateShort(
                                previewData.endDateInclusive,
                                i18n.language
                              )}`
                            : ''}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-3 px-4 py-3">
                        <dt className="text-slate-500">
                          {t('auth:customerPortal.requests.shiftLabel')}
                        </dt>
                        <dd className="font-semibold text-slate-900 text-right">
                          {previewData.applicableShift === 'ALL_SHIFTS'
                            ? t('auth:customerPortal.shifts.BOTH')
                            : t(
                                `auth:customerPortal.shifts.${previewData.applicableShift}`
                              )}
                        </dd>
                      </div>
                      {previewData.currentQuantityBase !== null &&
                        previewData.baseUnit &&
                        previewData.displayUnit && (
                          <div className="flex justify-between gap-3 px-4 py-3">
                            <dt className="text-slate-500">
                              {t(
                                'auth:customerPortal.requests.reviewCurrentQtyLabel'
                              )}
                            </dt>
                            <dd className="font-semibold text-slate-900 tabular-nums">
                              {formatQuantityWithUnit(
                                previewData.currentQuantityBase,
                                previewData.baseUnit,
                                previewData.displayUnit
                              )}
                            </dd>
                          </div>
                        )}
                      {previewData.requestedQuantityBase !== null &&
                        previewData.baseUnit &&
                        previewData.displayUnit && (
                          <div className="flex justify-between gap-3 px-4 py-3">
                            <dt className="text-slate-500">
                              {t(
                                'auth:customerPortal.requests.reviewRequestedQtyLabel'
                              )}
                            </dt>
                            <dd className="font-bold text-teal-800 tabular-nums">
                              {formatQuantityWithUnit(
                                previewData.requestedQuantityBase,
                                previewData.baseUnit,
                                previewData.displayUnit
                              )}
                            </dd>
                          </div>
                        )}
                      {previewData.extraQuantityBase !== null &&
                        previewData.baseUnit &&
                        previewData.displayUnit && (
                          <div className="flex justify-between gap-3 px-4 py-3">
                            <dt className="text-slate-500">
                              {t(
                                'auth:customerPortal.requests.reviewExtraQtyLabel'
                              )}
                            </dt>
                            <dd className="font-bold text-teal-800 tabular-nums">
                              +
                              {formatQuantityWithUnit(
                                previewData.extraQuantityBase,
                                previewData.baseUnit,
                                previewData.displayUnit
                              )}
                            </dd>
                          </div>
                        )}
                      {previewData.estimatedDeltaAmountPaise !== null && (
                        <div className="flex justify-between gap-3 px-4 py-3 bg-slate-50/70">
                          <dt className="text-slate-600 font-medium">
                            {t(
                              'auth:customerPortal.requests.estimatedPriceImpactLabel'
                            )}
                          </dt>
                          <dd className="font-bold text-slate-900 tabular-nums">
                            {formatDeltaAmount(
                              previewData.estimatedDeltaAmountPaise
                            )}
                          </dd>
                        </div>
                      )}
                    </dl>

                    {previewData.willAutoApprove ? (
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900 font-medium">
                        {t('auth:customerPortal.requests.previewAutoApproveNote')}
                      </div>
                    ) : previewData.isLateRequest ? (
                      <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 font-medium">
                        {t('auth:customerPortal.requests.previewAfterCutoffNote')}
                      </div>
                    ) : null}

                    <p className="text-xs text-slate-500">
                      {t('auth:customerPortal.requests.estimateDisclaimer')}
                    </p>

                    <div className="flex gap-2.5">
                      <button
                        type="button"
                        disabled={submitMutation.isPending}
                        onClick={() => {
                          setErrorMessage(null);
                          setStep(2);
                        }}
                        className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                        <span>{t('auth:customerPortal.requests.backStep')}</span>
                      </button>
                      <button
                        type="button"
                        disabled={submitMutation.isPending}
                        onClick={() => submitMutation.mutate()}
                        className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
                      >
                        <span>
                          {submitMutation.isPending
                            ? t('auth:customerPortal.requests.submitting')
                            : t('auth:customerPortal.requests.confirmSubmit')}
                        </span>
                      </button>
                    </div>
                  </div>
                )}
              </>
            )
          )}
        </div>
      </div>
    </div>
  );
}
