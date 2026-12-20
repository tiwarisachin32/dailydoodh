import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ChevronDown, ChevronUp, ShoppingBag, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiClientError } from '../../services/apiClient';
import { productApi } from '../../services/productApi';
import type {
  ProductBaseUnit,
  ProductCategory,
  ProductDisplayUnit,
  ProductRecord,
  ProductSalesChannel,
} from '../../types/api';
import {
  formatPricingUnitLabel,
  getTodayIstIsoDate,
  parseDecimalQuantityToBase,
  parseRupeesInputToPaise,
} from '../../utils/formatters';

interface ProductFormModalProps {
  product?: ProductRecord | null;
  hasHistory?: boolean;
  onClose: () => void;
}

const CATEGORY_VALUES: ProductCategory[] = [
  'MILK',
  'CURD',
  'PANEER',
  'GHEE',
  'BUTTERMILK',
  'OTHER',
];

const DISPLAY_UNITS_BY_BASE: Record<ProductBaseUnit, ProductDisplayUnit[]> = {
  ML: ['LITRE', 'ML'],
  GRAM: ['KG', 'GRAM'],
  PIECE: ['PIECE'],
  PACKET: ['PACKET'],
};

function deriveInitialSalesChannel(
  product?: ProductRecord | null
): ProductSalesChannel {
  if (!product) return 'SHARED';
  if (product.salesChannel) return product.salesChannel;
  const forSub = product.availableForSubscriptions !== false;
  const forPos = product.availableForPos !== false;
  if (forSub && !forPos) return 'SUBSCRIPTION_ONLY';
  if (!forSub && forPos) return 'POS_ONLY';
  return 'SHARED';
}

function salesChannelToFlags(channel: ProductSalesChannel): {
  availableForSubscriptions: boolean;
  availableForPos: boolean;
} {
  if (channel === 'SUBSCRIPTION_ONLY') {
    return { availableForSubscriptions: true, availableForPos: false };
  }
  if (channel === 'POS_ONLY') {
    return { availableForSubscriptions: false, availableForPos: true };
  }
  return { availableForSubscriptions: true, availableForPos: true };
}

function baseToInputDisplay(
  quantityBase: number,
  displayUnit: ProductDisplayUnit
): string {
  if (displayUnit === 'LITRE' || displayUnit === 'KG') {
    const scaled = quantityBase / 1000;
    return Number.isInteger(scaled)
      ? String(scaled)
      : scaled.toFixed(3).replace(/\.?0+$/, '');
  }
  return String(quantityBase);
}

export function ProductFormModal({
  product,
  hasHistory = false,
  onClose,
}: ProductFormModalProps) {
  const { t } = useTranslation(['shop', 'common']);
  const queryClient = useQueryClient();
  const isEdit = Boolean(product);
  const baseUnitLocked = isEdit && hasHistory;
  const todayIst = getTodayIstIsoDate();

  const [name, setName] = useState(product?.name ?? '');
  const [category, setCategory] = useState<ProductCategory>(
    product?.category ?? 'MILK'
  );
  const [description, setDescription] = useState(product?.description ?? '');
  const [baseUnit, setBaseUnit] = useState<ProductBaseUnit>(
    product?.baseUnit ?? 'ML'
  );
  const [displayUnit, setDisplayUnit] = useState<ProductDisplayUnit>(
    product?.displayUnit ?? 'LITRE'
  );
  const [minQtyInput, setMinQtyInput] = useState(
    product
      ? baseToInputDisplay(product.minimumQuantityBase, product.displayUnit)
      : '0.5'
  );
  const [stepQtyInput, setStepQtyInput] = useState(
    product
      ? baseToInputDisplay(product.quantityStepBase, product.displayUnit)
      : '0.25'
  );
  const [salesChannel, setSalesChannel] = useState<ProductSalesChannel>(() =>
    deriveInitialSalesChannel(product)
  );
  const [initialPriceInput, setInitialPriceInput] = useState('');
  const [initialPriceDate, setInitialPriceDate] = useState(todayIst);
  const [changeReason, setChangeReason] = useState('');
  const [showAdvancedFields, setShowAdvancedFields] = useState(
    Boolean(isEdit)
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleBaseUnitChange = (nextBase: ProductBaseUnit) => {
    setBaseUnit(nextBase);
    const compatible = DISPLAY_UNITS_BY_BASE[nextBase];
    const nextDisplay = compatible[0];
    setDisplayUnit(nextDisplay);
    if (nextBase === 'ML') {
      setMinQtyInput(nextDisplay === 'LITRE' ? '0.5' : '250');
      setStepQtyInput(nextDisplay === 'LITRE' ? '0.25' : '250');
    } else if (nextBase === 'GRAM') {
      setMinQtyInput(nextDisplay === 'KG' ? '0.25' : '250');
      setStepQtyInput(nextDisplay === 'KG' ? '0.25' : '250');
    } else {
      setMinQtyInput('1');
      setStepQtyInput('1');
    }
  };

  const handleDisplayUnitChange = (nextDisplay: ProductDisplayUnit) => {
    const minParsed = parseDecimalQuantityToBase(minQtyInput, displayUnit);
    const stepParsed = parseDecimalQuantityToBase(stepQtyInput, displayUnit);
    setDisplayUnit(nextDisplay);
    if (minParsed.ok) {
      setMinQtyInput(baseToInputDisplay(minParsed.quantityBase, nextDisplay));
    }
    if (stepParsed.ok) {
      setStepQtyInput(baseToInputDisplay(stepParsed.quantityBase, nextDisplay));
    }
  };

  const mutation = useMutation({
    mutationFn: async () => {
      const minParsed = parseDecimalQuantityToBase(minQtyInput, displayUnit);
      if (!minParsed.ok) {
        throw new Error(
          t('shop:catalog.products.form.minQtyErrorPrefix', {
            error: minParsed.error,
          })
        );
      }
      const stepParsed = parseDecimalQuantityToBase(stepQtyInput, displayUnit);
      if (!stepParsed.ok) {
        throw new Error(
          t('shop:catalog.products.form.stepQtyErrorPrefix', {
            error: stepParsed.error,
          })
        );
      }

      const availabilityFlags = salesChannelToFlags(salesChannel);

      if (isEdit && product) {
        return productApi.update(product._id, {
          name: name.trim(),
          category,
          description: description.trim() || null,
          ...(baseUnitLocked ? {} : { baseUnit }),
          displayUnit,
          minimumQuantityBase: minParsed.quantityBase,
          quantityStepBase: stepParsed.quantityBase,
          ...availabilityFlags,
          expectedVersion: product.version,
          changeReason: changeReason.trim() || undefined,
        });
      }

      let initialPricePaise: number | undefined;
      if (initialPriceInput.trim()) {
        const parsedRate = parseRupeesInputToPaise(initialPriceInput);
        if (!parsedRate.ok) {
          throw new Error(
            t('shop:catalog.products.form.initialRateErrorPrefix', {
              error: parsedRate.error,
            })
          );
        }
        initialPricePaise = parsedRate.pricePaise;
      }

      return productApi.create({
        name: name.trim(),
        category,
        description: description.trim() || null,
        baseUnit,
        displayUnit,
        minimumQuantityBase: minParsed.quantityBase,
        quantityStepBase: stepParsed.quantityBase,
        ...availabilityFlags,
        initialPricePaise,
        initialPriceEffectiveFromDate: initialPricePaise
          ? initialPriceDate
          : undefined,
        initialPriceReason: changeReason.trim() || undefined,
      });
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['products'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-pos-catalog'] }),
        queryClient.invalidateQueries({ queryKey: ['employee-pos-catalog'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-pos-foundation'] }),
        ...(product
          ? [queryClient.invalidateQueries({ queryKey: ['product-detail', product._id] })]
          : []),
      ]);
      onClose();
    },
    onError: (err) => {
      if (err instanceof ApiClientError) {
        setErrorMsg(err.message);
      } else if (err instanceof Error) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg(t('shop:catalog.products.form.saveError'));
      }
    },
  });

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
      aria-labelledby="product-form-title"
    >
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-teal-700" aria-hidden="true" />
            <div>
              <h2
                id="product-form-title"
                className="text-base font-semibold text-slate-900"
              >
                {isEdit
                  ? t('shop:catalog.products.form.editTitle', {
                      code: product?.productCode ?? '',
                    })
                  : t('shop:catalog.products.form.addTitle')}
              </h2>
              <p className="text-xs text-slate-500">
                {t('shop:catalog.products.form.subtitle')}
              </p>
            </div>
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
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t('shop:catalog.products.form.nameLabel')}
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t('shop:catalog.products.form.namePlaceholder')}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t('shop:catalog.products.form.categoryLabel')}
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ProductCategory)}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                {CATEGORY_VALUES.map((val) => (
                  <option key={val} value={val}>
                    {t(`shop:catalog.products.formCategories.${val}`)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t('shop:catalog.products.form.baseUnitLabel')}
              </label>
              <select
                value={baseUnit}
                disabled={baseUnitLocked}
                onChange={(e) =>
                  handleBaseUnitChange(e.target.value as ProductBaseUnit)
                }
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white disabled:bg-slate-100 disabled:text-slate-500"
              >
                <option value="ML">
                  {t('shop:catalog.products.baseUnits.ML')}
                </option>
                <option value="GRAM">
                  {t('shop:catalog.products.baseUnits.GRAM')}
                </option>
                <option value="PACKET">
                  {t('shop:catalog.products.baseUnits.PACKET')}
                </option>
                <option value="PIECE">
                  {t('shop:catalog.products.baseUnits.PIECE')}
                </option>
              </select>
              {baseUnitLocked && (
                <p className="mt-1 text-[11px] text-amber-700">
                  {t('shop:catalog.products.form.baseUnitLocked')}
                </p>
              )}
            </div>
          </div>

          {!isEdit && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
              <p className="text-xs font-semibold text-slate-900">
                {t('shop:catalog.products.form.initialRateTitle', {
                  unit: formatPricingUnitLabel(baseUnit),
                })}
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">
                    {t('shop:catalog.products.form.rateInrLabel')}
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={initialPriceInput}
                    onChange={(e) => setInitialPriceInput(e.target.value)}
                    placeholder={t(
                      'shop:catalog.products.form.rateInrPlaceholder'
                    )}
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">
                    {t('shop:catalog.products.form.effectiveFromLabel')}
                  </label>
                  <input
                    type="date"
                    min={todayIst}
                    value={initialPriceDate}
                    onChange={(e) => setInitialPriceDate(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Collapsible Advanced Unit Rules, Channels & Notes */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 overflow-hidden">
            <button
              type="button"
              aria-expanded={showAdvancedFields}
              onClick={() => setShowAdvancedFields((prev) => !prev)}
              className="flex w-full min-h-[44px] items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs font-semibold text-slate-700 hover:bg-slate-100/70 cursor-pointer"
            >
              <span>
                {t('shop:catalog.products.form.advancedOptionsToggle', {
                  unit: t(`shop:catalog.products.displayUnits.${displayUnit}`),
                  min: minQtyInput,
                  step: stepQtyInput,
                })}
              </span>
              {showAdvancedFields ? (
                <ChevronUp className="h-4 w-4 shrink-0 text-slate-500" />
              ) : (
                <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" />
              )}
            </button>

            {showAdvancedFields && (
              <div className="border-t border-slate-200 bg-white p-3.5 space-y-4">
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {t('shop:catalog.products.form.displayUnitLabel')}
                    </label>
                    <select
                      value={displayUnit}
                      onChange={(e) =>
                        handleDisplayUnitChange(
                          e.target.value as ProductDisplayUnit
                        )
                      }
                      className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                    >
                      {DISPLAY_UNITS_BY_BASE[baseUnit].map((u) => (
                        <option key={u} value={u}>
                          {t(`shop:catalog.products.displayUnits.${u}`)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {t('shop:catalog.products.form.pricingUnitLabel')}
                    </label>
                    <div className="min-h-[42px] flex items-center rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700">
                      {t('shop:catalog.products.form.perUnit', {
                        unit: formatPricingUnitLabel(baseUnit),
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {t('shop:catalog.products.form.minQuantityLabel', {
                        unit: t(
                          `shop:catalog.products.displayUnits.${displayUnit}`
                        ),
                      })}
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      required
                      value={minQtyInput}
                      onChange={(e) => setMinQtyInput(e.target.value)}
                      placeholder={
                        displayUnit === 'LITRE'
                          ? t('shop:catalog.products.form.placeholderLitre')
                          : t('shop:catalog.products.form.placeholderOther')
                      }
                      className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {t('shop:catalog.products.form.stepQuantityLabel', {
                        unit: t(
                          `shop:catalog.products.displayUnits.${displayUnit}`
                        ),
                      })}
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      required
                      value={stepQtyInput}
                      onChange={(e) => setStepQtyInput(e.target.value)}
                      placeholder={
                        displayUnit === 'LITRE'
                          ? t('shop:catalog.products.form.placeholderStepLitre')
                          : t('shop:catalog.products.form.placeholderOther')
                      }
                      className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
                    />
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5">
                  <label className="block text-xs font-semibold text-slate-800">
                    {t('shop:catalog.products.form.salesChannelLabel')}
                  </label>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {(['SHARED', 'SUBSCRIPTION_ONLY', 'POS_ONLY'] as const).map(
                      (channelOption) => {
                        const active = salesChannel === channelOption;
                        return (
                          <button
                            key={channelOption}
                            type="button"
                            onClick={() => setSalesChannel(channelOption)}
                            className={`min-h-[42px] rounded-xl border px-3 py-2 text-left text-xs font-semibold transition cursor-pointer ${
                              active
                                ? 'border-teal-700 bg-teal-700 text-white'
                                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            {t(
                              `shop:catalog.products.salesChannels.${channelOption}`
                            )}
                          </button>
                        );
                      }
                    )}
                  </div>
                  <p className="text-[11px] text-slate-600">
                    {t(
                      `shop:catalog.products.salesChannelHints.${salesChannel}`
                    )}
                  </p>
                  {isEdit &&
                    product?.availableForSubscriptions !== false &&
                    salesChannel === 'POS_ONLY' && (
                      <p className="text-[11px] text-amber-800">
                        {t(
                          'shop:catalog.products.form.existingSubscriptionsSafeNote'
                        )}
                      </p>
                    )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t('shop:catalog.products.form.descriptionLabel')}
                  </label>
                  <textarea
                    rows={2}
                    maxLength={300}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder={t(
                      'shop:catalog.products.form.descriptionPlaceholder'
                    )}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {isEdit
                      ? t('shop:catalog.products.form.updateReasonLabel')
                      : t('shop:catalog.products.form.rateNoteLabel')}
                  </label>
                  <input
                    type="text"
                    maxLength={240}
                    value={changeReason}
                    onChange={(e) => setChangeReason(e.target.value)}
                    placeholder={
                      isEdit
                        ? t('shop:catalog.products.form.updateReasonPlaceholder')
                        : t('shop:catalog.products.form.rateNotePlaceholder')
                    }
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
            )}
          </div>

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
              disabled={mutation.isPending}
              className="min-h-[44px] rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer"
            >
              {mutation.isPending
                ? t('common:actions.saving')
                : isEdit
                ? t('shop:catalog.products.form.saveChanges')
                : t('shop:catalog.products.form.createProduct')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
