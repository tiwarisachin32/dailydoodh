import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ShoppingBag, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { ApiClientError } from '../../services/apiClient';
import { productApi } from '../../services/productApi';
import type {
  ProductBaseUnit,
  ProductCategory,
  ProductDisplayUnit,
  ProductRecord,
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

const CATEGORY_OPTIONS: Array<{ value: ProductCategory; label: string }> = [
  { value: 'MILK', label: 'Milk' },
  { value: 'CURD', label: 'Curd / Dahi' },
  { value: 'PANEER', label: 'Paneer' },
  { value: 'GHEE', label: 'Ghee' },
  { value: 'BUTTERMILK', label: 'Buttermilk / Chaas' },
  { value: 'OTHER', label: 'Other Dairy' },
];

const DISPLAY_UNITS_BY_BASE: Record<ProductBaseUnit, ProductDisplayUnit[]> = {
  ML: ['LITRE', 'ML'],
  GRAM: ['KG', 'GRAM'],
  PIECE: ['PIECE'],
  PACKET: ['PACKET'],
};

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
  const [initialPriceInput, setInitialPriceInput] = useState('');
  const [initialPriceDate, setInitialPriceDate] = useState(todayIst);
  const [changeReason, setChangeReason] = useState('');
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
        throw new Error(`Minimum quantity: ${minParsed.error}`);
      }
      const stepParsed = parseDecimalQuantityToBase(stepQtyInput, displayUnit);
      if (!stepParsed.ok) {
        throw new Error(`Quantity increment: ${stepParsed.error}`);
      }

      if (isEdit && product) {
        return productApi.update(product._id, {
          name: name.trim(),
          category,
          description: description.trim() || null,
          ...(baseUnitLocked ? {} : { baseUnit }),
          displayUnit,
          minimumQuantityBase: minParsed.quantityBase,
          quantityStepBase: stepParsed.quantityBase,
          expectedVersion: product.version,
          changeReason: changeReason.trim() || undefined,
        });
      }

      let initialPricePaise: number | undefined;
      if (initialPriceInput.trim()) {
        const parsedRate = parseRupeesInputToPaise(initialPriceInput);
        if (!parsedRate.ok) {
          throw new Error(`Initial rate: ${parsedRate.error}`);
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
        setErrorMsg('Unable to save product.');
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
                {isEdit ? `Edit ${product?.productCode}` : 'Add Dairy Product'}
              </h2>
              <p className="text-xs text-slate-500">
                Quantities are stored in exact integer base units
              </p>
            </div>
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
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Product Name *
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Cow Milk, Buffalo Milk, Fresh Paneer"
                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ProductCategory)}
                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                {CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Base Measurement Unit *
              </label>
              <select
                value={baseUnit}
                disabled={baseUnitLocked}
                onChange={(e) =>
                  handleBaseUnitChange(e.target.value as ProductBaseUnit)
                }
                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white disabled:bg-slate-100 disabled:text-slate-500"
              >
                <option value="ML">Liquid (Millilitres / Litre)</option>
                <option value="GRAM">Weight (Grams / Kg)</option>
                <option value="PACKET">Count (Packet)</option>
                <option value="PIECE">Count (Piece)</option>
              </select>
              {baseUnitLocked && (
                <p className="mt-1 text-[11px] text-amber-700">
                  Locked after price or subscription history exists.
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Display Unit *
              </label>
              <select
                value={displayUnit}
                onChange={(e) =>
                  handleDisplayUnitChange(e.target.value as ProductDisplayUnit)
                }
                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                {DISPLAY_UNITS_BY_BASE[baseUnit].map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Pricing Unit
              </label>
              <div className="min-h-[42px] flex items-center rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700">
                Per {formatPricingUnitLabel(baseUnit)}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Minimum Quantity ({displayUnit}) *
              </label>
              <input
                type="text"
                inputMode="decimal"
                required
                value={minQtyInput}
                onChange={(e) => setMinQtyInput(e.target.value)}
                placeholder={displayUnit === 'LITRE' ? 'e.g., 0.5' : 'e.g., 250'}
                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Quantity Increment ({displayUnit}) *
              </label>
              <input
                type="text"
                inputMode="decimal"
                required
                value={stepQtyInput}
                onChange={(e) => setStepQtyInput(e.target.value)}
                placeholder={displayUnit === 'LITRE' ? 'e.g., 0.25' : 'e.g., 250'}
                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Description (Optional)
            </label>
            <textarea
              rows={2}
              maxLength={300}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g., Farm-fresh pure cow milk delivered chilled"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          {!isEdit && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
              <p className="text-xs font-semibold text-slate-900">
                Optional Initial Standard Rate (₹ per {formatPricingUnitLabel(baseUnit)})
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">
                    Rate (₹)
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={initialPriceInput}
                    onChange={(e) => setInitialPriceInput(e.target.value)}
                    placeholder="e.g., 60"
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">
                    Effective From
                  </label>
                  <input
                    type="date"
                    min={todayIst}
                    value={initialPriceDate}
                    onChange={(e) => setInitialPriceDate(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm"
                  />
                </div>
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              {isEdit ? 'Update Reason (Optional)' : 'Rate Note (Optional)'}
            </label>
            <input
              type="text"
              maxLength={240}
              value={changeReason}
              onChange={(e) => setChangeReason(e.target.value)}
              placeholder={
                isEdit
                  ? 'e.g., Adjusted minimum order step'
                  : 'e.g., Opening standard dairy rate'
              }
              className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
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
              Cancel
            </button>
            <button
              type="submit"
              disabled={mutation.isPending}
              className="min-h-[44px] rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer"
            >
              {mutation.isPending
                ? 'Saving...'
                : isEdit
                ? 'Save Changes'
                : 'Create Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
