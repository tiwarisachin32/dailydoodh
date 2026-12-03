import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Calendar, X } from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ApiClientError } from '../../services/apiClient';
import { customerSubscriptionApi } from '../../services/customerSubscriptionApi';
import type {
  CustomerSubscriptionRecord,
  DeliveryShift,
  ProductRecord,
  SubscriptionDeliveryShift,
  SubscriptionFrequency,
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

const WEEKDAY_OPTIONS: Array<{ value: WeekdayName; short: string }> = [
  { value: 'MONDAY', short: 'Mon' },
  { value: 'TUESDAY', short: 'Tue' },
  { value: 'WEDNESDAY', short: 'Wed' },
  { value: 'THURSDAY', short: 'Thu' },
  { value: 'FRIDAY', short: 'Fri' },
  { value: 'SATURDAY', short: 'Sat' },
  { value: 'SUNDAY', short: 'Sun' },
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
  const isEdit = Boolean(subscription);
  const queryClient = useQueryClient();
  const todayIst = getTodayIstIsoDate();

  const selectableProducts = useMemo(() => {
    if (isEdit && subscription?.product) {
      const exists = products.some((p) => p._id === subscription.productId);
      return exists ? products : [subscription.product, ...products];
    }
    return products.filter((p) => p.status === 'ACTIVE');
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
  const [changeReason, setChangeReason] = useState(
    isEdit ? 'Updated recurring subscription schedule' : 'Initial milk subscription'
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
      return { ok: false as const, error: 'Select an active product.' };
    }
    const parsed = parseDecimalQuantityToBase(
      quantityInput,
      selectedProduct.displayUnit
    );
    if (!parsed.ok) return parsed;
    if (parsed.quantityBase < selectedProduct.minimumQuantityBase) {
      return {
        ok: false as const,
        error: `Quantity must be at least ${formatQuantityWithUnit(
          selectedProduct.minimumQuantityBase,
          selectedProduct.baseUnit,
          selectedProduct.displayUnit
        )}.`,
      };
    }
    if (
      (parsed.quantityBase - selectedProduct.minimumQuantityBase) %
        selectedProduct.quantityStepBase !==
      0
    ) {
      return {
        ok: false as const,
        error: `Quantity must increase in steps of ${formatQuantityWithUnit(
          selectedProduct.quantityStepBase,
          selectedProduct.baseUnit,
          selectedProduct.displayUnit
        )} from ${formatQuantityWithUnit(
          selectedProduct.minimumQuantityBase,
          selectedProduct.baseUnit,
          selectedProduct.displayUnit
        )}.`,
      };
    }
    return parsed;
  }, [quantityInput, selectedProduct]);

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
        throw new Error('Select an active product.');
      }
      if (!parsedQty.ok) {
        throw new Error(parsedQty.error);
      }
      if (!parsedFixedPrice.ok) {
        throw new Error(parsedFixedPrice.error);
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(effectiveDate.trim())) {
        throw new Error('Select a valid start/effective date.');
      }
      const trimmedEnd = endDateExclusive.trim();
      if (trimmedEnd) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmedEnd)) {
          throw new Error('End date must be a valid date.');
        }
        if (trimmedEnd <= effectiveDate.trim()) {
          throw new Error(
            'End date must be strictly after the start/effective date.'
          );
        }
      }
      if (frequency === 'SELECTED_WEEKDAYS' && selectedWeekdays.length === 0) {
        throw new Error('Select at least one weekday.');
      }
      if (
        frequency === 'EVERY_N_DAYS' &&
        (!intervalDays || intervalDays < 2 || intervalDays > 90)
      ) {
        throw new Error('Interval days must be between 2 and 90.');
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
          pricingMode,
          fixedPricePaise:
            pricingMode === 'CUSTOMER_FIXED_RATE'
              ? parsedFixedPrice.pricePaise
              : null,
          notes: notes.trim() || null,
          changeReason: changeReason.trim() || 'Subscription updated',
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
        pricingMode,
        fixedPricePaise:
          pricingMode === 'CUSTOMER_FIXED_RATE'
            ? parsedFixedPrice.pricePaise
            : null,
        startDate: effectiveDate.trim(),
        endDateExclusive: trimmedEnd || null,
        notes: notes.trim() || null,
        changeReason: changeReason.trim() || 'Subscription created',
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
          : 'Unable to save subscription.'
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
                ? `Edit ${subscription?.subscriptionCode} Schedule`
                : 'Add Recurring Subscription'}
            </h2>
            <p className="text-xs text-slate-500">
              {customerName} · {isEdit ? 'Creates a new effective-dated revision' : 'One shift per schedule line'}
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

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {productsLoading && selectableProducts.length === 0 && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
              Loading shop dairy products...
            </div>
          )}

          {productsError && (
            <div
              className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 flex flex-wrap items-center justify-between gap-2"
              role="alert"
            >
              <span>Unable to load shop products: {productsError}</span>
              {onRetryProducts && (
                <button
                  type="button"
                  onClick={onRetryProducts}
                  className="rounded-lg border border-red-300 bg-white px-2.5 py-1 text-xs font-semibold text-red-800 hover:bg-red-100 cursor-pointer"
                >
                  Retry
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
                  <p className="font-semibold">No active products available</p>
                  <p className="mt-0.5 text-amber-900">
                    Create an active dairy product first before adding a recurring
                    customer subscription.
                  </p>
                </div>
              </div>
              <Link
                to="/shop/products"
                className="inline-flex min-h-[36px] items-center rounded-lg bg-amber-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-950 whitespace-nowrap shrink-0"
              >
                Go to Products
              </Link>
            </div>
          )}

          {/* 1. Product & 5. Shift */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Product *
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
                      ? 'Loading products...'
                      : 'No active products'}
                  </option>
                ) : (
                  selectableProducts.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name} ({p.productCode}) —{' '}
                      {p.currentRate
                        ? formatRatePerUnit(p.currentRate.pricePaise, p.baseUnit)
                        : 'No standard rate'}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Delivery Shift *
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
                    {shiftOpt === 'MORNING' ? 'Morning' : 'Evening'}
                  </button>
                ))}
              </div>
              <p className="mt-1 text-[11px] text-slate-500">
                Need both morning & evening? Create two separate subscriptions.
              </p>
            </div>
          </div>

          {/* 2. Delivery Quantity & 3. Frequency */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Delivery Quantity (
                {selectedProduct?.displayUnit ?? 'LITRE'}) *
              </label>
              <input
                type="text"
                inputMode="decimal"
                required
                value={quantityInput}
                onChange={(e) => setQuantityInput(e.target.value)}
                placeholder="e.g., 1.5"
                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
              />
              {selectedProduct && (
                <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
                  Min:{' '}
                  {formatQuantityWithUnit(
                    selectedProduct.minimumQuantityBase,
                    selectedProduct.baseUnit,
                    selectedProduct.displayUnit
                  )}{' '}
                  · Step:{' '}
                  {formatQuantityWithUnit(
                    selectedProduct.quantityStepBase,
                    selectedProduct.baseUnit,
                    selectedProduct.displayUnit
                  )}
                  {parsedQty.ok ? ` · Exact: ${parsedQty.quantityBase} ${selectedProduct.baseUnit}` : ''}
                </p>
              )}
              {!parsedQty.ok && (
                <p className="mt-1 text-[11px] text-red-700">{parsedQty.error}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Delivery Frequency *
              </label>
              <select
                value={frequency}
                onChange={(e) =>
                  setFrequency(e.target.value as SubscriptionFrequency)
                }
                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="DAILY">Daily</option>
                <option value="ALTERNATE_DAYS">Alternate Days</option>
                <option value="SELECTED_WEEKDAYS">Selected Weekdays</option>
                <option value="WEEKDAYS">Weekdays (Mon–Fri)</option>
                <option value="WEEKENDS">Weekends (Sat–Sun)</option>
                <option value="EVERY_N_DAYS">Every N Days</option>
              </select>
            </div>
          </div>

          {/* 4. Conditional Frequency Parameters */}
          {frequency === 'SELECTED_WEEKDAYS' && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Select Delivery Days *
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
                      {w.short}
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
                  Deliver Every N Days (2–90) *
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
                    Recurrence Anchor Date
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
                Alternate-Day Cycle Anchor Date
              </label>
              <input
                type="date"
                value={recurrenceAnchorDate}
                onChange={(e) => setRecurrenceAnchorDate(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
              />
            </div>
          )}

          {/* 6. Pricing Mode & 7. Customer Fixed Price */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Pricing Mode *
              </label>
              <select
                value={pricingMode}
                onChange={(e) =>
                  setPricingMode(e.target.value as SubscriptionPricingMode)
                }
                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="STANDARD_RATE">
                  Standard Product Rate{' '}
                  {selectedProduct?.currentRate
                    ? `(${formatRatePerUnit(
                        selectedProduct.currentRate.pricePaise,
                        selectedProduct.baseUnit
                      )})`
                    : '(Not Set)'}
                </option>
                <option value="CUSTOMER_FIXED_RATE">
                  Customer Fixed Rate (₹ Override)
                </option>
              </select>
            </div>

            {pricingMode === 'CUSTOMER_FIXED_RATE' && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Custom Rate in ₹ per{' '}
                  {selectedProduct
                    ? formatPricingUnitLabel(selectedProduct.baseUnit)
                    : 'unit'}{' '}
                  *
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  required
                  value={fixedPriceRupees}
                  onChange={(e) => setFixedPriceRupees(e.target.value)}
                  placeholder="e.g., 58"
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
                {isEdit ? 'Effective From Date *' : 'Start Date *'}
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
                End Date Exclusive (Optional)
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
                Subscription Notes
              </label>
              <input
                type="text"
                maxLength={500}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional delivery note"
                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Audit Reason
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
                    Estimated Monthly Charges Preview ({liveEstimate.month} ·{' '}
                    {liveEstimate.daysInMonth} days)
                  </span>
                </span>
                <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                  {liveEstimate.estimatedMonthlyChargesPaise !== null
                    ? formatPaiseToInr(liveEstimate.estimatedMonthlyChargesPaise)
                    : 'Rate Missing'}
                </span>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-700 tabular-nums">
                <span>Scheduled days: {liveEstimate.scheduledDays}</span>
                <span>
                  Expected qty:{' '}
                  {formatQuantityWithUnit(
                    liveEstimate.totalExpectedQuantityBase,
                    selectedProduct.baseUnit,
                    selectedProduct.displayUnit
                  )}
                </span>
                <span>
                  Rate:{' '}
                  {liveEstimate.effectivePricePaise !== null
                    ? formatRatePerUnit(
                        liveEstimate.effectivePricePaise,
                        selectedProduct.baseUnit
                      )
                    : 'Not configured'}
                </span>
              </div>
              {liveEstimate.hasMissingRate && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-950">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700 mt-0.5" />
                    <span>
                      This product does not currently have an active standard rate.
                      You can still save the subscription, configure a standard
                      rate, or choose Customer Fixed Rate above.
                    </span>
                  </div>
                  <Link
                    to="/shop/products"
                    className="font-semibold text-amber-900 underline hover:text-amber-950 whitespace-nowrap"
                  >
                    Manage Product Rates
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
              Cancel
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
                ? 'Saving...'
                : isEdit
                ? 'Save Schedule Revision'
                : 'Create Subscription'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
