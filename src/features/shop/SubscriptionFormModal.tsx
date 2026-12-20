import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Calendar, X } from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { ApiClientError } from '../../services/apiClient';
import { customerSubscriptionApi } from '../../services/customerSubscriptionApi';
import type {
  CustomerSubscriptionRecord,
  DeliveryShift,
  FulfilmentMode,
  FulfilmentPreviewResponse,
  HybridFulfilmentSchedule,
  ProductRecord,
  SubscriptionDeliveryShift,
  SubscriptionFrequency,
  SubscriptionFulfilmentMode,
  SubscriptionPricingMode,
  WeekdayName,
} from '../../types/api';
import {
  formatPaiseToInr,
  formatPricingUnitLabel,
  formatQuantityWithUnit,
  formatRatePerUnit,
  getTodayIstIsoDate,
  parseDecimalQuantityToBase,
  parseRupeesInputToPaise,
} from '../../utils/formatters';
import {
  isHybridEntitled,
  isModuleEntitled,
} from '../../utils/moduleEntitlements';
import {
  computeLiveSubscriptionEstimate,
  formatBaseQuantityForInput,
  formatPaiseForInput,
} from '../../utils/subscriptionEstimate';

interface SubscriptionFormModalProps {
  customerId: string;
  customerName: string;
  customerPreferredShift?: DeliveryShift;
  products: ProductRecord[];
  productsLoading?: boolean;
  productsError?: string | null;
  onRetryProducts?: () => void;
  subscription?: CustomerSubscriptionRecord;
  onClose: () => void;
}

const WEEKDAY_OPTIONS: Array<{
  value: WeekdayName;
  shortKey: 'MON' | 'TUE' | 'WED' | 'THU' | 'FRI' | 'SAT' | 'SUN';
}> = [
  { value: 'MONDAY', shortKey: 'MON' },
  { value: 'TUESDAY', shortKey: 'TUE' },
  { value: 'WEDNESDAY', shortKey: 'WED' },
  { value: 'THURSDAY', shortKey: 'THU' },
  { value: 'FRIDAY', shortKey: 'FRI' },
  { value: 'SATURDAY', shortKey: 'SAT' },
  { value: 'SUNDAY', shortKey: 'SUN' },
];

export function SubscriptionFormModal({
  customerId,
  customerName,
  customerPreferredShift,
  products,
  productsLoading = false,
  productsError = null,
  onRetryProducts,
  subscription,
  onClose,
}: SubscriptionFormModalProps) {
  const { t } = useTranslation(['shop', 'common']);
  const { moduleEntitlements } = useAuth();
  const isEdit = Boolean(subscription);
  const queryClient = useQueryClient();
  const todayIst = getTodayIstIsoDate();

  const canHomeDelivery = isModuleEntitled(moduleEntitlements, 'DELIVERY');
  const canStorePickup = isModuleEntitled(moduleEntitlements, 'PICKUP');
  const canHybrid = isHybridEntitled(moduleEntitlements);

  const selectableProducts = useMemo(() => {
    if (isEdit && subscription?.product) {
      const exists = products.some((p) => p._id === subscription.productId);
      return exists ? products : [subscription.product, ...products];
    }
    return products.filter(
      (p) => p.status === 'ACTIVE' && p.availableForSubscriptions !== false
    );
  }, [isEdit, products, subscription]);

  const initialProduct = useMemo(
    () =>
      selectableProducts.find((p) => p._id === subscription?.productId) ??
      selectableProducts[0] ??
      null,
    [selectableProducts, subscription?.productId]
  );

  const currentRev = subscription?.currentRevision;

  const [productId, setProductId] = useState(initialProduct?._id ?? '');
  const selectedProduct =
    selectableProducts.find((p) => p._id === productId) ?? initialProduct;

  const [quantityInput, setQuantityInput] = useState(() => {
    if (currentRev && initialProduct) {
      return formatBaseQuantityForInput(
        currentRev.quantityBase,
        initialProduct.displayUnit
      );
    }
    if (initialProduct) {
      return formatBaseQuantityForInput(
        initialProduct.minimumQuantityBase,
        initialProduct.displayUnit
      );
    }
    return '';
  });

  const [frequency, setFrequency] = useState<SubscriptionFrequency>(
    currentRev?.frequency ?? 'DAILY'
  );
  const [selectedWeekdays, setSelectedWeekdays] = useState<WeekdayName[]>(
    currentRev?.selectedWeekdays ?? ['MONDAY', 'WEDNESDAY', 'FRIDAY']
  );
  const [intervalDaysInput, setIntervalDaysInput] = useState(
    currentRev?.intervalDays ? String(currentRev.intervalDays) : '3'
  );
  const [deliveryShift, setDeliveryShift] =
    useState<SubscriptionDeliveryShift>(
      currentRev?.deliveryShift ??
        subscription?.deliveryShift ??
        (customerPreferredShift === 'EVENING' ? 'EVENING' : 'MORNING')
    );

  const defaultCreateMode: SubscriptionFulfilmentMode = canHomeDelivery
    ? 'HOME_DELIVERY'
    : canStorePickup
    ? 'STORE_PICKUP'
    : 'HOME_DELIVERY';
  const initialFulfilmentMode: SubscriptionFulfilmentMode =
    currentRev?.fulfilmentMode ??
    subscription?.fulfilmentMode ??
    defaultCreateMode;
  const [fulfilmentMode, setFulfilmentMode] =
    useState<SubscriptionFulfilmentMode>(initialFulfilmentMode);

  const initialHybrid =
    currentRev?.hybridFulfilmentSchedule ?? subscription?.hybridFulfilmentSchedule;
  const [hybridDefaultMode, setHybridDefaultMode] = useState<FulfilmentMode>(
    initialHybrid?.defaultMode ?? 'HOME_DELIVERY'
  );
  const [hybridMorningDefault, setHybridMorningDefault] = useState<
    '' | FulfilmentMode
  >(initialHybrid?.shiftDefaults?.MORNING ?? '');
  const [hybridEveningDefault, setHybridEveningDefault] = useState<
    '' | FulfilmentMode
  >(initialHybrid?.shiftDefaults?.EVENING ?? '');
  const [hybridWeekdayModes, setHybridWeekdayModes] = useState<
    Partial<Record<WeekdayName, FulfilmentMode>>
  >(
    initialHybrid?.weekdayModes ?? {
      SATURDAY: 'STORE_PICKUP',
      SUNDAY: 'STORE_PICKUP',
    }
  );
  const [showSchedulePreview, setShowSchedulePreview] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [schedulePreview, setSchedulePreview] =
    useState<FulfilmentPreviewResponse | null>(null);

  const builtHybridSchedule = useMemo<HybridFulfilmentSchedule | null>(() => {
    if (fulfilmentMode !== 'HYBRID') return null;
    const shiftDefaults: HybridFulfilmentSchedule['shiftDefaults'] = {};
    if (hybridMorningDefault) shiftDefaults.MORNING = hybridMorningDefault;
    if (hybridEveningDefault) shiftDefaults.EVENING = hybridEveningDefault;
    const weekdayModes: Partial<Record<WeekdayName, FulfilmentMode>> = {};
    for (const [day, mode] of Object.entries(hybridWeekdayModes)) {
      if (mode === 'HOME_DELIVERY' || mode === 'STORE_PICKUP') {
        weekdayModes[day as WeekdayName] = mode;
      }
    }
    return {
      defaultMode: hybridDefaultMode,
      ...(Object.keys(shiftDefaults).length > 0 ? { shiftDefaults } : {}),
      ...(Object.keys(weekdayModes).length > 0 ? { weekdayModes } : {}),
    };
  }, [
    fulfilmentMode,
    hybridDefaultMode,
    hybridEveningDefault,
    hybridMorningDefault,
    hybridWeekdayModes,
  ]);

  const toggleHybridWeekdayMode = (day: WeekdayName) => {
    setHybridWeekdayModes((prev) => {
      const current = prev[day] ?? hybridDefaultMode;
      const next: FulfilmentMode =
        current === 'HOME_DELIVERY' ? 'STORE_PICKUP' : 'HOME_DELIVERY';
      return { ...prev, [day]: next };
    });
  };

  const [pricingMode, setPricingMode] = useState<SubscriptionPricingMode>(
    currentRev?.pricingMode ?? 'STANDARD_RATE'
  );
  const [fixedPriceRupees, setFixedPriceRupees] = useState(() =>
    currentRev?.fixedPricePaise
      ? formatPaiseForInput(currentRev.fixedPricePaise)
      : initialProduct?.currentRate?.pricePaise
      ? formatPaiseForInput(initialProduct.currentRate.pricePaise)
      : ''
  );

  const [effectiveDate, setEffectiveDate] = useState(todayIst);
  const [endDateExclusive, setEndDateExclusive] = useState(
    currentRev?.effectiveToDateExclusive ?? ''
  );
  const [recurrenceAnchorDate, setRecurrenceAnchorDate] = useState(
    currentRev?.recurrenceAnchorDate ?? todayIst
  );
  const [notes, setNotes] = useState(currentRev?.notes ?? '');

  useEffect(() => {
    if (!showSchedulePreview) return;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(effectiveDate.trim())) return;
    if (frequency === 'SELECTED_WEEKDAYS' && selectedWeekdays.length === 0) return;

    let cancelled = false;
    const timer = window.setTimeout(() => {
      setPreviewLoading(true);
      setPreviewError(null);
      const parsedInterval =
        frequency === 'EVERY_N_DAYS'
          ? Math.max(2, Math.min(90, Number.parseInt(intervalDaysInput, 10) || 3))
          : null;
      customerSubscriptionApi
        .previewFulfilmentSchedule(customerId, {
          subscriptionId: subscription?._id ?? null,
          productId: selectedProduct?._id ?? null,
          frequency,
          selectedWeekdays:
            frequency === 'SELECTED_WEEKDAYS' ? selectedWeekdays : [],
          intervalDays: parsedInterval,
          recurrenceAnchorDate: isEdit ? recurrenceAnchorDate : effectiveDate.trim(),
          deliveryShift,
          fulfilmentMode,
          hybridFulfilmentSchedule: builtHybridSchedule,
          startDate: effectiveDate.trim(),
          endDateExclusive: endDateExclusive.trim() || null,
          days: 14,
        })
        .then((data) => {
          if (!cancelled) {
            setSchedulePreview(data);
            setPreviewError(null);
          }
        })
        .catch((err) => {
          if (!cancelled) {
            setSchedulePreview(null);
            setPreviewError(
              err instanceof ApiClientError
                ? err.message
                : t('shop:subscriptions.fulfilment.previewError')
            );
          }
        })
        .finally(() => {
          if (!cancelled) setPreviewLoading(false);
        });
    }, 220);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    builtHybridSchedule,
    customerId,
    deliveryShift,
    effectiveDate,
    endDateExclusive,
    frequency,
    fulfilmentMode,
    intervalDaysInput,
    isEdit,
    recurrenceAnchorDate,
    selectedProduct?._id,
    selectedWeekdays,
    showSchedulePreview,
    subscription?._id,
    t,
  ]);
  const [changeReason, setChangeReason] = useState(() =>
    isEdit
      ? t('shop:subscriptions.formModal.defaultReasons.edit')
      : t('shop:subscriptions.formModal.defaultReasons.create')
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Sync initial selection if products finish loading after modal opens
  useEffect(() => {
    if (isEdit) return;
    if (selectableProducts.length === 0) return;

    const currentStillValid = selectableProducts.some((p) => p._id === productId);
    if (!productId || !currentStillValid) {
      const nextProd = selectableProducts[0];
      setProductId(nextProd._id);
      setQuantityInput(
        formatBaseQuantityForInput(
          nextProd.minimumQuantityBase,
          nextProd.displayUnit
        )
      );
      if (nextProd.currentRate?.pricePaise && !fixedPriceRupees.trim()) {
        setFixedPriceRupees(formatPaiseForInput(nextProd.currentRate.pricePaise));
      }
    }
  }, [fixedPriceRupees, isEdit, productId, selectableProducts]);

  // Prefill fixed rate with product standard rate when switching pricing mode
  useEffect(() => {
    if (
      pricingMode === 'CUSTOMER_FIXED_RATE' &&
      fixedPriceRupees.trim() === '' &&
      selectedProduct?.currentRate?.pricePaise
    ) {
      setFixedPriceRupees(
        formatPaiseForInput(selectedProduct.currentRate.pricePaise)
      );
    }
  }, [fixedPriceRupees, pricingMode, selectedProduct]);

  const parsedQty = useMemo(() => {
    if (!selectedProduct) {
      return {
        ok: false as const,
        error: t('shop:subscriptions.formModal.validation.selectActiveProduct'),
      };
    }
    const parsed = parseDecimalQuantityToBase(
      quantityInput,
      selectedProduct.displayUnit
    );
    if (!parsed.ok) return parsed;
    if (parsed.quantityBase < selectedProduct.minimumQuantityBase) {
      return {
        ok: false as const,
        error: t('shop:subscriptions.formModal.validation.minQuantity', {
          min: formatQuantityWithUnit(
            selectedProduct.minimumQuantityBase,
            selectedProduct.baseUnit,
            selectedProduct.displayUnit
          ),
        }),
      };
    }
    if (
      (parsed.quantityBase - selectedProduct.minimumQuantityBase) %
        selectedProduct.quantityStepBase !==
      0
    ) {
      return {
        ok: false as const,
        error: t('shop:subscriptions.formModal.validation.stepQuantity', {
          step: formatQuantityWithUnit(
            selectedProduct.quantityStepBase,
            selectedProduct.baseUnit,
            selectedProduct.displayUnit
          ),
          min: formatQuantityWithUnit(
            selectedProduct.minimumQuantityBase,
            selectedProduct.baseUnit,
            selectedProduct.displayUnit
          ),
        }),
      };
    }
    return parsed;
  }, [quantityInput, selectedProduct, t]);

  const parsedFixedPrice = useMemo(() => {
    if (pricingMode !== 'CUSTOMER_FIXED_RATE') {
      return { ok: true as const, pricePaise: null };
    }
    return parseRupeesInputToPaise(fixedPriceRupees);
  }, [fixedPriceRupees, pricingMode]);

  const intervalDays = useMemo(() => {
    const num = Number(intervalDaysInput);
    return Number.isInteger(num) ? num : null;
  }, [intervalDaysInput]);

  const targetPreviewMonth = /^\d{4}-\d{2}-\d{2}$/.test(effectiveDate)
    ? effectiveDate.slice(0, 7)
    : todayIst.slice(0, 7);

  const liveEstimate = useMemo(
    () =>
      computeLiveSubscriptionEstimate({
        month: targetPreviewMonth,
        product: selectedProduct,
        quantityBase: parsedQty.ok ? parsedQty.quantityBase : null,
        frequency,
        selectedWeekdays,
        intervalDays,
        startDate: effectiveDate,
        endDateExclusive: endDateExclusive || null,
        recurrenceAnchorDate: isEdit ? recurrenceAnchorDate : effectiveDate,
        pricingMode,
        fixedPricePaise: parsedFixedPrice.ok ? parsedFixedPrice.pricePaise : null,
      }),
    [
      effectiveDate,
      endDateExclusive,
      frequency,
      intervalDays,
      isEdit,
      parsedFixedPrice,
      parsedQty,
      pricingMode,
      recurrenceAnchorDate,
      selectedProduct,
      selectedWeekdays,
      targetPreviewMonth,
    ]
  );

  const mutation = useMutation({
    mutationFn: async () => {
      if (!selectedProduct) {
        throw new Error(
          t('shop:subscriptions.formModal.validation.selectActiveProduct')
        );
      }
      if (!parsedQty.ok) {
        throw new Error(parsedQty.error);
      }
      if (!parsedFixedPrice.ok) {
        throw new Error(parsedFixedPrice.error);
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(effectiveDate.trim())) {
        throw new Error(
          t('shop:subscriptions.formModal.validation.validStartDate')
        );
      }
      const trimmedEnd = endDateExclusive.trim();
      if (trimmedEnd) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmedEnd)) {
          throw new Error(
            t('shop:subscriptions.formModal.validation.validEndDate')
          );
        }
        if (trimmedEnd <= effectiveDate.trim()) {
          throw new Error(
            t('shop:subscriptions.formModal.validation.endDateAfterStart')
          );
        }
      }
      if (frequency === 'SELECTED_WEEKDAYS' && selectedWeekdays.length === 0) {
        throw new Error(
          t('shop:subscriptions.formModal.validation.selectWeekday')
        );
      }
      if (
        frequency === 'EVERY_N_DAYS' &&
        (!intervalDays || intervalDays < 2 || intervalDays > 90)
      ) {
        throw new Error(
          t('shop:subscriptions.formModal.validation.intervalDaysRange')
        );
      }

      if (isEdit && subscription) {
        return customerSubscriptionApi.update(subscription._id, {
          effectiveFromDate: effectiveDate.trim(),
          endDateExclusive: trimmedEnd || null,
          quantityBase: parsedQty.quantityBase,
          frequency,
          selectedWeekdays:
            frequency === 'SELECTED_WEEKDAYS' ? selectedWeekdays : [],
          intervalDays: frequency === 'EVERY_N_DAYS' ? intervalDays : null,
          recurrenceAnchorDate: recurrenceAnchorDate || effectiveDate.trim(),
          deliveryShift,
          ...(fulfilmentMode !== initialFulfilmentMode ||
          fulfilmentMode === 'HYBRID'
            ? {
                fulfilmentMode,
                hybridFulfilmentSchedule: builtHybridSchedule,
              }
            : {}),
          pricingMode,
          fixedPricePaise:
            pricingMode === 'CUSTOMER_FIXED_RATE'
              ? parsedFixedPrice.pricePaise
              : null,
          notes: notes.trim() || null,
          changeReason:
            changeReason.trim() ||
            t('shop:subscriptions.formModal.defaultReasons.submitEditFallback'),
          expectedVersion: subscription.version,
        });
      }

      return customerSubscriptionApi.createForCustomer(customerId, {
        productId: selectedProduct._id,
        quantityBase: parsedQty.quantityBase,
        frequency,
        selectedWeekdays:
          frequency === 'SELECTED_WEEKDAYS' ? selectedWeekdays : [],
        intervalDays: frequency === 'EVERY_N_DAYS' ? intervalDays : null,
        recurrenceAnchorDate: effectiveDate.trim(),
        deliveryShift,
        ...(fulfilmentMode !== 'HOME_DELIVERY'
          ? {
              fulfilmentMode,
              hybridFulfilmentSchedule: builtHybridSchedule,
            }
          : {}),
        pricingMode,
        fixedPricePaise:
          pricingMode === 'CUSTOMER_FIXED_RATE'
            ? parsedFixedPrice.pricePaise
            : null,
        startDate: effectiveDate.trim(),
        endDateExclusive: trimmedEnd || null,
        notes: notes.trim() || null,
        changeReason:
          changeReason.trim() ||
          t('shop:subscriptions.formModal.defaultReasons.submitCreateFallback'),
      });
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['customer-detail', customerId],
        }),
        queryClient.invalidateQueries({
          queryKey: ['customer-subscriptions', customerId],
        }),
        queryClient.invalidateQueries({
          queryKey: ['customer-monthly-calendar', customerId],
        }),
        queryClient.invalidateQueries({
          queryKey: ['shop-subscriptions-overview'],
        }),
        queryClient.invalidateQueries({ queryKey: ['products'] }),
        queryClient.invalidateQueries({ queryKey: ['daily-requirements'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-deliveries'] }),
      ]);
      onClose();
    },
    onError: (err) => {
      setErrorMsg(
        err instanceof ApiClientError || err instanceof Error
          ? err.message
          : t('shop:subscriptions.formModal.saveError')
      );
    },
  });

  const handleProductChange = (newId: string) => {
    setProductId(newId);
    const nextProd = selectableProducts.find((p) => p._id === newId);
    if (nextProd) {
      setQuantityInput(
        formatBaseQuantityForInput(
          nextProd.minimumQuantityBase,
          nextProd.displayUnit
        )
      );
      if (pricingMode === 'CUSTOMER_FIXED_RATE') {
        setFixedPriceRupees(
          nextProd.currentRate
            ? formatPaiseForInput(nextProd.currentRate.pricePaise)
            : ''
        );
      }
    }
  };

  const toggleWeekday = (day: WeekdayName) => {
    setSelectedWeekdays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    mutation.mutate();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="subscription-form-title"
    >
      <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4">
          <div>
            <h2
              id="subscription-form-title"
              className="text-base font-semibold text-slate-900"
            >
              {isEdit
                ? t('shop:subscriptions.formModal.titleEdit', {
                    code: subscription?.subscriptionCode ?? '',
                  })
                : t('shop:subscriptions.formModal.titleCreate')}
            </h2>
            <p className="text-xs text-slate-500">
              {isEdit
                ? t('shop:subscriptions.formModal.subtitleEdit', {
                    name: customerName,
                  })
                : t('shop:subscriptions.formModal.subtitleCreate', {
                    name: customerName,
                  })}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common:actions.close')}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {productsLoading && selectableProducts.length === 0 && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
              {t('shop:subscriptions.formModal.loadingProductsBanner')}
            </div>
          )}

          {productsError && (
            <div
              className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 flex flex-wrap items-center justify-between gap-2"
              role="alert"
            >
              <span>
                {t('shop:subscriptions.formModal.productsLoadErrorPrefix', {
                  error: productsError,
                })}
              </span>
              {onRetryProducts && (
                <button
                  type="button"
                  onClick={onRetryProducts}
                  className="rounded-lg border border-red-300 bg-white px-2.5 py-1 text-xs font-semibold text-red-800 hover:bg-red-100 cursor-pointer"
                >
                  {t('common:actions.retry')}
                </button>
              )}
            </div>
          )}

          {!productsLoading && !productsError && selectableProducts.length === 0 && (
            <div
              className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-3"
              role="alert"
            >
              <div className="flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700 mt-0.5" />
                <div>
                  <p className="font-semibold">
                    {t('shop:subscriptions.formModal.noProductsTitle')}
                  </p>
                  <p className="mt-0.5 text-amber-900">
                    {t('shop:subscriptions.formModal.noProductsBody')}
                  </p>
                </div>
              </div>
              <Link
                to="/shop/products"
                className="inline-flex min-h-[36px] items-center rounded-lg bg-amber-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-950 whitespace-nowrap shrink-0"
              >
                {t('shop:subscriptions.formModal.goToProducts')}
              </Link>
            </div>
          )}

          {/* 1. Product & 5. Shift */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t('shop:subscriptions.formModal.fields.productLabel')}
              </label>
              <select
                value={selectedProduct?._id ?? productId}
                disabled={isEdit || productsLoading || selectableProducts.length === 0}
                onChange={(e) => handleProductChange(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white disabled:bg-slate-100"
              >
                {selectableProducts.length === 0 ? (
                  <option value="">
                    {productsLoading
                      ? t('shop:subscriptions.formModal.fields.loadingProductsOption')
                      : t('shop:subscriptions.formModal.fields.noActiveProductsOption')}
                  </option>
                ) : (
                  selectableProducts.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name} ({p.productCode}) —{' '}
                      {p.currentRate
                        ? formatRatePerUnit(p.currentRate.pricePaise, p.baseUnit)
                        : t('shop:subscriptions.formModal.fields.noStandardRate')}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t('shop:subscriptions.formModal.fields.deliveryShiftLabel')}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['MORNING', 'EVENING'] as const).map((shiftOpt) => (
                  <button
                    key={shiftOpt}
                    type="button"
                    onClick={() => setDeliveryShift(shiftOpt)}
                    className={`min-h-[42px] rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer ${
                      deliveryShift === shiftOpt
                        ? 'border-teal-700 bg-teal-700 text-white'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {t(`shop:staff.shifts.${shiftOpt}`)}
                  </button>
                ))}
              </div>
              <p className="mt-1 text-[11px] text-slate-500">
                {t('shop:subscriptions.formModal.fields.shiftHelper')}
              </p>
            </div>
          </div>

          {/* 2. Delivery Quantity & 3. Frequency */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t('shop:subscriptions.formModal.fields.deliveryQtyLabel', {
                  unit: selectedProduct?.displayUnit ?? 'LITRE',
                })}
              </label>
              <input
                type="text"
                inputMode="decimal"
                required
                value={quantityInput}
                onChange={(e) => setQuantityInput(e.target.value)}
                placeholder={t('shop:subscriptions.formModal.fields.qtyPlaceholder')}
                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
              />
              {selectedProduct && (
                <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
                  {t('shop:subscriptions.formModal.fields.minLabel')}{' '}
                  {formatQuantityWithUnit(
                    selectedProduct.minimumQuantityBase,
                    selectedProduct.baseUnit,
                    selectedProduct.displayUnit
                  )}{' '}
                  · {t('shop:subscriptions.formModal.fields.stepLabel')}{' '}
                  {formatQuantityWithUnit(
                    selectedProduct.quantityStepBase,
                    selectedProduct.baseUnit,
                    selectedProduct.displayUnit
                  )}
                  {parsedQty.ok
                    ? ` · ${t('shop:subscriptions.formModal.fields.exactLabel')} ${parsedQty.quantityBase} ${selectedProduct.baseUnit}`
                    : ''}
                </p>
              )}
              {!parsedQty.ok && (
                <p className="mt-1 text-[11px] text-red-700">{parsedQty.error}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t('shop:subscriptions.formModal.fields.frequencyLabel')}
              </label>
              <select
                value={frequency}
                onChange={(e) =>
                  setFrequency(e.target.value as SubscriptionFrequency)
                }
                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="DAILY">{t('common:frequencies.DAILY')}</option>
                <option value="ALTERNATE_DAYS">
                  {t('common:frequencies.ALTERNATE_DAYS')}
                </option>
                <option value="SELECTED_WEEKDAYS">
                  {t('common:frequencies.SELECTED_WEEKDAYS')}
                </option>
                <option value="WEEKDAYS">{t('common:frequencies.WEEKDAYS')}</option>
                <option value="WEEKENDS">{t('common:frequencies.WEEKENDS')}</option>
                <option value="EVERY_N_DAYS">
                  {t('common:frequencies.EVERY_N_DAYS_GENERIC')}
                </option>
              </select>
            </div>
          </div>

          {/* 4. Conditional Frequency Parameters */}
          {frequency === 'SELECTED_WEEKDAYS' && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                {t('shop:subscriptions.formModal.fields.selectDeliveryDaysLabel')}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {WEEKDAY_OPTIONS.map((w) => {
                  const active = selectedWeekdays.includes(w.value);
                  return (
                    <button
                      key={w.value}
                      type="button"
                      onClick={() => toggleWeekday(w.value)}
                      className={`min-h-[40px] min-w-[48px] rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                        active
                          ? 'border-teal-700 bg-teal-700 text-white'
                          : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {t(`common:weekdaysShort.${w.shortKey}`)}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {frequency === 'EVERY_N_DAYS' && (
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t('shop:subscriptions.formModal.fields.intervalDaysLabel')}
                </label>
                <input
                  type="number"
                  min={2}
                  max={90}
                  required
                  value={intervalDaysInput}
                  onChange={(e) => setIntervalDaysInput(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
                />
              </div>
              {isEdit && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t('shop:subscriptions.formModal.fields.anchorDateLabel')}
                  </label>
                  <input
                    type="date"
                    value={recurrenceAnchorDate}
                    onChange={(e) => setRecurrenceAnchorDate(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
                  />
                </div>
              )}
            </div>
          )}

          {frequency === 'ALTERNATE_DAYS' && isEdit && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t('shop:subscriptions.formModal.fields.altDayAnchorDateLabel')}
              </label>
              <input
                type="date"
                value={recurrenceAnchorDate}
                onChange={(e) => setRecurrenceAnchorDate(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
              />
            </div>
          )}

          {/* 5b. Fulfilment Mode (Home Delivery / Store Pickup / Hybrid) */}
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-semibold text-slate-800">
                {t('shop:subscriptions.fulfilment.sectionTitle')}
              </label>
              <button
                type="button"
                onClick={() => setShowSchedulePreview((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800 cursor-pointer"
              >
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {showSchedulePreview
                    ? t('shop:subscriptions.fulfilment.hidePreview')
                    : t('shop:subscriptions.fulfilment.showPreview')}
                </span>
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  {
                    value: 'HOME_DELIVERY' as const,
                    label: t('shop:subscriptions.fulfilment.modeHomeDelivery'),
                    entitled: canHomeDelivery,
                  },
                  {
                    value: 'STORE_PICKUP' as const,
                    label: t('shop:subscriptions.fulfilment.modeStorePickup'),
                    entitled: canStorePickup,
                  },
                  {
                    value: 'HYBRID' as const,
                    label: t('shop:subscriptions.fulfilment.modeHybrid'),
                    entitled: canHybrid,
                  },
                ] as const
              ).map((opt) => {
                const isSelected = fulfilmentMode === opt.value;
                const isDisabled = !opt.entitled && !isSelected;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    disabled={isDisabled}
                    onClick={() => opt.entitled && setFulfilmentMode(opt.value)}
                    className={`min-h-[40px] rounded-xl border px-2 py-1.5 text-xs font-semibold transition ${
                      isDisabled
                        ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400'
                        : 'cursor-pointer'
                    } ${
                      isSelected
                        ? 'border-teal-700 bg-teal-700 text-white'
                        : opt.entitled
                        ? 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                        : ''
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {(!canHomeDelivery || !canStorePickup || !canHybrid) && (
              <p className="text-[11px] text-slate-600">
                {t('shop:subscriptions.fulfilment.moduleEntitlementNotice')}
              </p>
            )}

            {fulfilmentMode !== 'HOME_DELIVERY' && (
              <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-[11px] text-amber-950">
                <AlertTriangle
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700"
                  aria-hidden="true"
                />
                <span>{t('shop:subscriptions.fulfilment.activationGateNotice')}</span>
              </div>
            )}

            {fulfilmentMode === 'HYBRID' && (
              <div className="space-y-3 border-t border-slate-200 pt-3">
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-slate-700">
                      {t('shop:subscriptions.fulfilment.defaultModeLabel')}
                    </label>
                    <select
                      value={hybridDefaultMode}
                      onChange={(e) =>
                        setHybridDefaultMode(e.target.value as FulfilmentMode)
                      }
                      className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900"
                    >
                      <option value="HOME_DELIVERY">
                        {t('shop:subscriptions.fulfilment.modeHomeDelivery')}
                      </option>
                      <option value="STORE_PICKUP">
                        {t('shop:subscriptions.fulfilment.modeStorePickup')}
                      </option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-slate-700">
                      {t('shop:subscriptions.fulfilment.morningDefaultLabel')}
                    </label>
                    <select
                      value={hybridMorningDefault}
                      onChange={(e) =>
                        setHybridMorningDefault(
                          e.target.value as '' | FulfilmentMode
                        )
                      }
                      className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900"
                    >
                      <option value="">
                        {t('shop:subscriptions.fulfilment.useDefaultOption')}
                      </option>
                      <option value="HOME_DELIVERY">
                        {t('shop:subscriptions.fulfilment.modeHomeDelivery')}
                      </option>
                      <option value="STORE_PICKUP">
                        {t('shop:subscriptions.fulfilment.modeStorePickup')}
                      </option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-slate-700">
                      {t('shop:subscriptions.fulfilment.eveningDefaultLabel')}
                    </label>
                    <select
                      value={hybridEveningDefault}
                      onChange={(e) =>
                        setHybridEveningDefault(
                          e.target.value as '' | FulfilmentMode
                        )
                      }
                      className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900"
                    >
                      <option value="">
                        {t('shop:subscriptions.fulfilment.useDefaultOption')}
                      </option>
                      <option value="HOME_DELIVERY">
                        {t('shop:subscriptions.fulfilment.modeHomeDelivery')}
                      </option>
                      <option value="STORE_PICKUP">
                        {t('shop:subscriptions.fulfilment.modeStorePickup')}
                      </option>
                    </select>
                  </div>
                </div>

                <div>
                  <p className="mb-1.5 text-[11px] font-medium text-slate-700">
                    {t('shop:subscriptions.fulfilment.weekdayGridHint')}
                  </p>
                  <div className="grid grid-cols-7 gap-1">
                    {WEEKDAY_OPTIONS.map((w) => {
                      const effective =
                        hybridWeekdayModes[w.value] ?? hybridDefaultMode;
                      const isPickup = effective === 'STORE_PICKUP';
                      return (
                        <button
                          key={w.value}
                          type="button"
                          onClick={() => toggleHybridWeekdayMode(w.value)}
                          title={`${w.value}: ${effective}`}
                          className={`flex min-h-[48px] flex-col items-center justify-center rounded-lg border px-1 py-1 text-[11px] font-semibold transition cursor-pointer ${
                            isPickup
                              ? 'border-indigo-300 bg-indigo-50 text-indigo-900'
                              : 'border-teal-300 bg-teal-50 text-teal-900'
                          }`}
                        >
                          <span>{t(`common:weekdaysShort.${w.shortKey}`)}</span>
                          <span className="mt-0.5 text-[9px] font-medium opacity-80">
                            {isPickup
                              ? t('shop:subscriptions.fulfilment.shortPickup')
                              : t('shop:subscriptions.fulfilment.shortDelivery')}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {showSchedulePreview && (
              <div className="space-y-2 border-t border-slate-200 pt-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
                  <span className="font-semibold text-slate-800">
                    {t('shop:subscriptions.fulfilment.previewTitle')}
                  </span>
                  {schedulePreview && (
                    <span className="tabular-nums">
                      {t('shop:subscriptions.fulfilment.previewCounts', {
                        delivery: schedulePreview.summary.homeDeliveryCount,
                        pickup: schedulePreview.summary.storePickupCount,
                        suppressed: schedulePreview.summary.suppressedCount,
                      })}
                    </span>
                  )}
                </div>
                {previewLoading && (
                  <p className="text-[11px] text-slate-500">
                    {t('shop:subscriptions.fulfilment.previewLoading')}
                  </p>
                )}
                {previewError && (
                  <p className="text-[11px] text-red-700" role="alert">
                    {previewError}
                  </p>
                )}
                {!previewLoading &&
                  !previewError &&
                  schedulePreview &&
                  schedulePreview.entries.length === 0 && (
                    <p className="text-[11px] text-slate-500">
                      {t('shop:subscriptions.fulfilment.previewEmpty')}
                    </p>
                  )}
                {!previewLoading &&
                  !previewError &&
                  schedulePreview &&
                  schedulePreview.entries.length > 0 && (
                    <div className="max-h-44 overflow-y-auto rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
                      {schedulePreview.entries.map((entry) => (
                        <div
                          key={`${entry.date}-${entry.shift}`}
                          className="flex items-center justify-between gap-2 px-3 py-1.5 text-[11px]"
                        >
                          <span className="font-mono text-slate-700 tabular-nums">
                            {entry.date} · {entry.weekday.slice(0, 3)}
                          </span>
                          {entry.suppressed ? (
                            <span className="text-slate-500">
                              {t('shop:subscriptions.fulfilment.previewSuppressed')}
                            </span>
                          ) : (
                            <span
                              className={`font-semibold ${
                                entry.fulfilmentMode === 'STORE_PICKUP'
                                  ? 'text-indigo-800'
                                  : 'text-teal-800'
                              }`}
                            >
                              {entry.fulfilmentMode === 'STORE_PICKUP'
                                ? t('shop:subscriptions.fulfilment.modeStorePickup')
                                : t('shop:subscriptions.fulfilment.modeHomeDelivery')}
                              {entry.source === 'TEMPORARY_OVERRIDE'
                                ? ` (${t('shop:subscriptions.fulfilment.overrideTag')})`
                                : ''}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
              </div>
            )}
          </div>

          {/* 6. Pricing Mode & 7. Customer Fixed Price */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t('shop:subscriptions.formModal.fields.pricingModeLabel')}
              </label>
              <select
                value={pricingMode}
                onChange={(e) =>
                  setPricingMode(e.target.value as SubscriptionPricingMode)
                }
                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="STANDARD_RATE">
                  {t('shop:subscriptions.formModal.fields.standardRateOption')}{' '}
                  {selectedProduct?.currentRate
                    ? `(${formatRatePerUnit(
                        selectedProduct.currentRate.pricePaise,
                        selectedProduct.baseUnit
                      )})`
                    : t('shop:subscriptions.formModal.fields.notSetParens')}
                </option>
                <option value="CUSTOMER_FIXED_RATE">
                  {t('shop:subscriptions.formModal.fields.customerFixedOption')}
                </option>
              </select>
            </div>

            {pricingMode === 'CUSTOMER_FIXED_RATE' && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t('shop:subscriptions.formModal.fields.customRateLabel', {
                    unit: selectedProduct
                      ? formatPricingUnitLabel(selectedProduct.baseUnit)
                      : t('shop:subscriptions.formModal.fields.customRateUnitFallback'),
                  })}
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  required
                  value={fixedPriceRupees}
                  onChange={(e) => setFixedPriceRupees(e.target.value)}
                  placeholder={t('shop:subscriptions.formModal.fields.customRatePlaceholder')}
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
                />
                {!parsedFixedPrice.ok && (
                  <p className="mt-1 text-[11px] text-red-700">
                    {parsedFixedPrice.error}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* 8. Effective / Start Date & 9. Optional End Date */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {isEdit
                  ? t('shop:subscriptions.formModal.fields.effectiveFromLabel')
                  : t('shop:subscriptions.formModal.fields.startDateLabel')}
              </label>
              <input
                type="date"
                required
                min={isEdit ? todayIst : undefined}
                value={effectiveDate}
                onChange={(e) => setEffectiveDate(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t('shop:subscriptions.formModal.fields.endDateLabel')}
              </label>
              <input
                type="date"
                min={effectiveDate || undefined}
                value={endDateExclusive}
                onChange={(e) => setEndDateExclusive(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
              />
            </div>
          </div>

          {/* 10. Notes & Reason */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t('shop:subscriptions.formModal.fields.notesLabel')}
              </label>
              <input
                type="text"
                maxLength={500}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t('shop:subscriptions.formModal.fields.notesPlaceholder')}
                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t('shop:subscriptions.formModal.fields.auditReasonLabel')}
              </label>
              <input
                type="text"
                maxLength={240}
                value={changeReason}
                onChange={(e) => setChangeReason(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          {/* Live Monthly Estimate Preview */}
          {liveEstimate && selectedProduct && (
            <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-950">
                  <Calendar className="h-4 w-4 text-sky-700" aria-hidden="true" />
                  <span>
                    {t('shop:subscriptions.formModal.estimate.title', {
                      month: liveEstimate.month,
                      days: liveEstimate.daysInMonth,
                    })}
                  </span>
                </span>
                <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                  {liveEstimate.estimatedMonthlyChargesPaise !== null
                    ? formatPaiseToInr(liveEstimate.estimatedMonthlyChargesPaise)
                    : t('shop:subscriptions.formModal.estimate.rateMissing')}
                </span>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-700 tabular-nums">
                <span>
                  {t('shop:subscriptions.formModal.estimate.scheduledDays', {
                    count: liveEstimate.scheduledDays,
                  })}
                </span>
                <span>
                  {t('shop:subscriptions.formModal.estimate.expectedQty')}{' '}
                  {formatQuantityWithUnit(
                    liveEstimate.totalExpectedQuantityBase,
                    selectedProduct.baseUnit,
                    selectedProduct.displayUnit
                  )}
                </span>
                <span>
                  {t('shop:subscriptions.formModal.estimate.rate')}{' '}
                  {liveEstimate.effectivePricePaise !== null
                    ? formatRatePerUnit(
                        liveEstimate.effectivePricePaise,
                        selectedProduct.baseUnit
                      )
                    : t('shop:subscriptions.formModal.estimate.notConfigured')}
                </span>
              </div>
              {liveEstimate.hasMissingRate && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-950">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700 mt-0.5" />
                    <span>
                      {t('shop:subscriptions.formModal.estimate.missingRateWarning')}
                    </span>
                  </div>
                  <Link
                    to="/shop/products"
                    className="font-semibold text-amber-900 underline hover:text-amber-950 whitespace-nowrap"
                  >
                    {t('shop:subscriptions.formModal.estimate.manageProductRates')}
                  </Link>
                </div>
              )}
            </div>
          )}

          {errorMsg && (
            <div
              className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800"
              role="alert"
            >
              {errorMsg}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              {t('common:actions.cancel')}
            </button>
            <button
              type="submit"
              disabled={
                mutation.isPending ||
                productsLoading ||
                selectableProducts.length === 0
              }
              className="min-h-[44px] rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer"
            >
              {mutation.isPending
                ? t('shop:subscriptions.formModal.saving')
                : isEdit
                ? t('shop:subscriptions.formModal.saveRevision')
                : t('shop:subscriptions.formModal.createSubscription')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
