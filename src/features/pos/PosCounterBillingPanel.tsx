import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Minus,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShoppingCart,
  Trash2,
  UserCheck,
  UserX,
  WifiOff,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { EmptyState } from '../../components/EmptyState';
import { LoadingState } from '../../components/LoadingState';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { ApiClientError } from '../../services/apiClient';
import { employeeApi } from '../../services/employeeApi';
import { shopApi } from '../../services/shopApi';
import type {
  PosBillingPreviewResponse,
  PosCatalogItem,
  PosCounterRules,
  PosCustomerOption,
  PosDiscountMode,
  PosPriceChangeNotice,
  ProductCategory,
  ProductDisplayUnit,
} from '../../types/api';
import {
  formatPaiseToInr,
  formatPricingUnitLabel,
  formatQuantityWithUnit,
  formatRatePerUnit,
  parseDecimalQuantityToBase,
  parseNonNegativeRupeesToPaise,
} from '../../utils/formatters';
import {
  clearPosDraftCart,
  createEmptyPosDraftCart,
  loadPosDraftCart,
  savePosDraftCart,
  type PosDraftCartLine,
  type PosDraftCartState,
} from '../../utils/posDraftCart';

const PRODUCT_CATEGORIES: readonly ('ALL' | ProductCategory)[] = [
  'ALL',
  'MILK',
  'CURD',
  'PANEER',
  'GHEE',
  'BUTTERMILK',
  'OTHER',
] as const;

function baseQuantityToInputString(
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

function validateLineQuantity(
  quantityBase: number,
  line: Pick<
    PosDraftCartLine,
    'minimumQuantityBase' | 'quantityStepBase' | 'baseUnit' | 'displayUnit'
  >,
  t: ReturnType<typeof useTranslation>['t']
): string | null {
  if (!Number.isInteger(quantityBase) || quantityBase < 1) {
    return t('shop:pos.counter.errors.invalidQty');
  }
  if (quantityBase < line.minimumQuantityBase) {
    return t('shop:pos.counter.errors.belowMin', {
      min: formatQuantityWithUnit(
        line.minimumQuantityBase,
        line.baseUnit,
        line.displayUnit
      ),
    });
  }
  if (
    (quantityBase - line.minimumQuantityBase) % line.quantityStepBase !==
    0
  ) {
    return t('shop:pos.counter.errors.invalidStep', {
      step: formatQuantityWithUnit(
        line.quantityStepBase,
        line.baseUnit,
        line.displayUnit
      ),
      min: formatQuantityWithUnit(
        line.minimumQuantityBase,
        line.baseUnit,
        line.displayUnit
      ),
    });
  }
  return null;
}

export interface PosCounterBillingPanelProps {
  mode: 'shop' | 'employee';
  shopId: string;
  userId: string;
  posEnabled: boolean;
  canViewCatalog: boolean;
  canCreateSale: boolean;
  canApplyDiscount: boolean;
  counterRules: PosCounterRules;
}

export function PosCounterBillingPanel({
  mode,
  shopId,
  userId,
  posEnabled,
  canViewCatalog,
  canCreateSale,
  canApplyDiscount,
  counterRules,
}: PosCounterBillingPanelProps) {
  const { t } = useTranslation(['shop', 'employee', 'common']);
  const queryClient = useQueryClient();
  const { isOnline } = useOnlineStatus();
  const billPreviewSectionRef = useRef<HTMLDivElement | null>(null);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<
    'ALL' | ProductCategory
  >('ALL');

  const [cart, setCart] = useState<PosDraftCartState>(() =>
    loadPosDraftCart(shopId, userId)
  );
  const [qtyInputs, setQtyInputs] = useState<Record<string, string>>(() => {
    const initial = loadPosDraftCart(shopId, userId);
    const map: Record<string, string> = {};
    for (const item of initial.items) {
      map[item.productId] = baseQuantityToInputString(
        item.quantityBase,
        item.displayUnit
      );
    }
    return map;
  });

  const [customerSearchInput, setCustomerSearchInput] = useState('');
  const [debouncedCustomerSearch, setDebouncedCustomerSearch] = useState('');

  const [previewResult, setPreviewResult] =
    useState<PosBillingPreviewResponse | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [priceNotices, setPriceNotices] = useState<PosPriceChangeNotice[]>([]);
  const [refreshTick, setRefreshTick] = useState(0);

  // Reload isolated draft cart if shop or user scope changes
  useEffect(() => {
    const loaded = loadPosDraftCart(shopId, userId);
    setCart(loaded);
    const map: Record<string, string> = {};
    for (const item of loaded.items) {
      map[item.productId] = baseQuantityToInputString(
        item.quantityBase,
        item.displayUnit
      );
    }
    setQtyInputs(map);
    setPreviewResult(null);
    setPreviewError(null);
    setPriceNotices([]);
  }, [shopId, userId]);

  // Persist scoped draft cart to sessionStorage
  useEffect(() => {
    if (!shopId || !userId) return;
    savePosDraftCart(shopId, userId, cart);
  }, [cart, shopId, userId]);

  useEffect(() => {
    const timer = window.setTimeout(
      () => setDebouncedSearch(searchInput.trim()),
      220
    );
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    const timer = window.setTimeout(
      () => setDebouncedCustomerSearch(customerSearchInput.trim()),
      220
    );
    return () => window.clearTimeout(timer);
  }, [customerSearchInput]);

  const catalogQueryKey =
    mode === 'shop' ? 'shop-pos-catalog' : 'employee-pos-catalog';

  const catalogQuery = useQuery({
    queryKey: [catalogQueryKey, debouncedSearch, categoryFilter],
    queryFn: () =>
      mode === 'shop'
        ? shopApi.getPosCatalog({
            search: debouncedSearch || undefined,
            category: categoryFilter,
          })
        : employeeApi.getPosCatalog({
            search: debouncedSearch || undefined,
            category: categoryFilter,
          }),
    enabled: posEnabled && canViewCatalog,
  });

  const activeCounterRules =
    catalogQuery.data?.counterRules ?? counterRules;

  const canLookupCustomers = Boolean(
    posEnabled &&
      canCreateSale &&
      activeCounterRules.allowRegisteredCustomerAssociation &&
      cart.customerMode === 'REGISTERED'
  );

  const customerSearchQuery = useQuery({
    queryKey: ['pos-customers', mode, shopId, debouncedCustomerSearch],
    queryFn: () =>
      mode === 'shop'
        ? shopApi.searchPosCustomers({
            search: debouncedCustomerSearch || undefined,
            limit: 15,
          })
        : employeeApi.searchPosCustomers({
            search: debouncedCustomerSearch || undefined,
            limit: 15,
          }),
    enabled: canLookupCustomers && isOnline,
  });

  const lineValidationErrors = useMemo(() => {
    const errors: Record<string, string> = {};
    for (const item of cart.items) {
      const rawText =
        qtyInputs[item.productId] ??
        baseQuantityToInputString(item.quantityBase, item.displayUnit);
      const parsed = parseDecimalQuantityToBase(rawText, item.displayUnit);
      if (!parsed.ok) {
        errors[item.productId] = parsed.error;
        continue;
      }
      const stepError = validateLineQuantity(parsed.quantityBase, item, t);
      if (stepError) {
        errors[item.productId] = stepError;
      }
    }
    return errors;
  }, [cart.items, qtyInputs, t]);

  const parsedDiscount = useMemo(() => {
    if (cart.discountMode === 'NONE') {
      return { ok: true as const, mode: 'NONE' as PosDiscountMode, value: 0 };
    }
    if (!activeCounterRules.allowDiscounts || !canApplyDiscount) {
      return { ok: true as const, mode: 'NONE' as PosDiscountMode, value: 0 };
    }
    const trimmed = cart.discountInputValue.trim();
    if (!trimmed) {
      return { ok: true as const, mode: cart.discountMode, value: 0 };
    }
    if (cart.discountMode === 'FIXED_PAISE') {
      const parsed = parseNonNegativeRupeesToPaise(trimmed);
      if (!parsed.ok) {
        return { ok: false as const, error: parsed.error };
      }
      return {
        ok: true as const,
        mode: 'FIXED_PAISE' as PosDiscountMode,
        value: parsed.paise,
      };
    }
    if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) {
      return {
        ok: false as const,
        error: t('shop:pos.counter.errors.invalidDiscountPercent'),
      };
    }
    const num = Number(trimmed);
    if (!Number.isFinite(num) || num < 0 || num > 100) {
      return {
        ok: false as const,
        error: t('shop:pos.counter.errors.invalidDiscountPercent'),
      };
    }
    if (num > activeCounterRules.maxDiscountPercent) {
      return {
        ok: false as const,
        error: t('shop:pos.counter.errors.discountExceedsCap', {
          percent: activeCounterRules.maxDiscountPercent,
        }),
      };
    }
    return {
      ok: true as const,
      mode: 'PERCENT' as PosDiscountMode,
      value: num,
    };
  }, [
    activeCounterRules.allowDiscounts,
    activeCounterRules.maxDiscountPercent,
    canApplyDiscount,
    cart.discountInputValue,
    cart.discountMode,
    t,
  ]);

  const hasLineValidationErrors = Object.keys(lineValidationErrors).length > 0;
  const needsCustomerSelection =
    cart.customerMode === 'REGISTERED' && !cart.customer;

  // Authoritative server-side billing preview trigger
  useEffect(() => {
    if (
      !posEnabled ||
      !canCreateSale ||
      cart.items.length === 0 ||
      !isOnline ||
      hasLineValidationErrors ||
      !parsedDiscount.ok ||
      needsCustomerSelection
    ) {
      if (cart.items.length === 0) {
        setPreviewResult(null);
        setPreviewError(null);
      }
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setPreviewLoading(true);
      setPreviewError(null);
      try {
        const requestPayload = {
          items: cart.items.map((item) => ({
            productId: item.productId,
            quantityBase: item.quantityBase,
            expectedUnitPricePaise: item.expectedUnitPricePaise,
            ...(item.expectedPriceRecordId
              ? { expectedPriceRecordId: item.expectedPriceRecordId }
              : {}),
          })),
          customerMode: cart.customerMode,
          ...(cart.customerMode === 'REGISTERED' && cart.customer
            ? { customerId: cart.customer._id }
            : {}),
          ...(cart.customerMode === 'WALK_IN' && cart.walkInLabel.trim()
            ? { walkInLabel: cart.walkInLabel.trim() }
            : {}),
          discount: {
            mode: parsedDiscount.mode,
            value: parsedDiscount.value,
          },
        };

        const result =
          mode === 'shop'
            ? await shopApi.previewPosBilling(requestPayload)
            : await employeeApi.previewPosBilling(requestPayload);

        if (cancelled) return;
        setPreviewResult(result);

        if (result.hasPriceChanges && result.priceChangeNotices.length > 0) {
          setPriceNotices(result.priceChangeNotices);
          const updatedMap = new Map(
            result.items.map((line) => [line.productId, line])
          );
          setCart((prev) => ({
            ...prev,
            items: prev.items.map((line) => {
              const latest = updatedMap.get(line.productId);
              if (!latest) return line;
              return {
                ...line,
                pricingQuantityBase: latest.pricingQuantityBaseSnapshot,
                expectedUnitPricePaise: latest.unitPricePaiseSnapshot,
                expectedPriceRecordId: latest.priceRecordIdSnapshot,
              };
            }),
          }));
          void queryClient.invalidateQueries({ queryKey: [catalogQueryKey] });
        }
      } catch (err) {
        if (cancelled) return;
        setPreviewError(
          err instanceof ApiClientError || err instanceof Error
            ? err.message
            : t('shop:pos.counter.errors.previewFailed')
        );
      } finally {
        if (!cancelled) {
          setPreviewLoading(false);
        }
      }
    }, 180);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    canCreateSale,
    cart.customer,
    cart.customerMode,
    cart.items,
    cart.walkInLabel,
    catalogQueryKey,
    hasLineValidationErrors,
    isOnline,
    mode,
    needsCustomerSelection,
    parsedDiscount,
    posEnabled,
    queryClient,
    refreshTick,
    t,
  ]);

  const handleAddProduct = (item: PosCatalogItem) => {
    if (!canCreateSale || item.sellingPricePaise === null) return;
    if (item.isSelectableForPos === false) return;

    setCart((prev) => {
      const existing = prev.items.find((line) => line.productId === item._id);
      if (existing) {
        const nextQty = existing.quantityBase + item.quantityStepBase;
        setQtyInputs((q) => ({
          ...q,
          [item._id]: baseQuantityToInputString(nextQty, existing.displayUnit),
        }));
        return {
          ...prev,
          items: prev.items.map((line) =>
            line.productId === item._id
              ? {
                  ...line,
                  quantityBase: nextQty,
                  expectedUnitPricePaise: item.sellingPricePaise!,
                  expectedPriceRecordId: item.priceRecordId ?? null,
                }
              : line
          ),
        };
      }

      const initialQty = item.minimumQuantityBase;
      setQtyInputs((q) => ({
        ...q,
        [item._id]: baseQuantityToInputString(initialQty, item.displayUnit),
      }));

      const newLine: PosDraftCartLine = {
        productId: item._id,
        productCode: item.productCode,
        name: item.name,
        category: item.category,
        baseUnit: item.baseUnit,
        displayUnit: item.displayUnit,
        pricingQuantityBase: item.pricingQuantityBase,
        minimumQuantityBase: item.minimumQuantityBase,
        quantityStepBase: item.quantityStepBase,
        quantityBase: initialQty,
        expectedUnitPricePaise: item.sellingPricePaise!,
        expectedPriceRecordId: item.priceRecordId ?? null,
      };
      return {
        ...prev,
        items: [...prev.items, newLine],
      };
    });
  };

  const handleStepQuantity = (productId: string, deltaMultiplier: 1 | -1) => {
    setCart((prev) => {
      const target = prev.items.find((l) => l.productId === productId);
      if (!target) return prev;
      const nextQty =
        target.quantityBase + deltaMultiplier * target.quantityStepBase;
      if (nextQty < target.minimumQuantityBase) {
        return prev;
      }
      setQtyInputs((q) => ({
        ...q,
        [productId]: baseQuantityToInputString(nextQty, target.displayUnit),
      }));
      return {
        ...prev,
        items: prev.items.map((line) =>
          line.productId === productId ? { ...line, quantityBase: nextQty } : line
        ),
      };
    });
  };

  const handleQuantityInputChange = (
    line: PosDraftCartLine,
    rawValue: string
  ) => {
    setQtyInputs((q) => ({ ...q, [line.productId]: rawValue }));
    const parsed = parseDecimalQuantityToBase(rawValue, line.displayUnit);
    if (!parsed.ok) return;
    if (validateLineQuantity(parsed.quantityBase, line, t) !== null) return;
    setCart((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.productId === line.productId
          ? { ...item, quantityBase: parsed.quantityBase }
          : item
      ),
    }));
  };

  const handleRemoveLine = (productId: string) => {
    setCart((prev) => ({
      ...prev,
      items: prev.items.filter((item) => item.productId !== productId),
    }));
    setQtyInputs((prev) => {
      const next = { ...prev };
      delete next[productId];
      return next;
    });
  };

  const handleClearDraft = () => {
    clearPosDraftCart(shopId, userId);
    setCart(createEmptyPosDraftCart(shopId, userId));
    setQtyInputs({});
    setCustomerSearchInput('');
    setPreviewResult(null);
    setPreviewError(null);
    setPriceNotices([]);
  };

  const handleCustomerModeChange = (nextMode: 'WALK_IN' | 'REGISTERED') => {
    setCart((prev) => ({
      ...prev,
      customerMode: nextMode,
      ...(nextMode === 'WALK_IN' ? { customer: null } : {}),
    }));
  };

  const handleSelectCustomer = (customer: PosCustomerOption) => {
    setCart((prev) => ({
      ...prev,
      customerMode: 'REGISTERED',
      customer,
    }));
  };

  const handleDiscountModeChange = (nextMode: PosDiscountMode) => {
    setCart((prev) => ({
      ...prev,
      discountMode: nextMode,
      discountInputValue: nextMode === 'NONE' ? '' : prev.discountInputValue,
    }));
  };

  if (!posEnabled || !canViewCatalog) {
    return null;
  }

  const cartQtyMap = new Map(
    cart.items.map((item) => [item.productId, item] as const)
  );
  const previewLineMap = new Map(
    (previewResult?.items ?? []).map((item) => [item.productId, item] as const)
  );

  return (
    <section
      aria-label={t('shop:pos.counter.sectionAria')}
      className="space-y-4 pb-20 lg:pb-0"
    >
      {/* Offline Banner */}
      {!isOnline && (
        <div
          role="status"
          className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950 flex items-start gap-2.5"
        >
          <WifiOff
            className="h-4 w-4 text-amber-700 shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <span>{t('shop:pos.counter.offlineNotice')}</span>
        </div>
      )}

      {/* Read-only catalog permission notice if employee lacks create sale permission */}
      {!canCreateSale && (
        <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-700">
          {t('shop:pos.counter.viewOnlyCatalogNotice')}
        </div>
      )}

      {/* Price change banner */}
      {priceNotices.length > 0 && (
        <div
          role="alert"
          className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950 space-y-2"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2">
              <AlertTriangle
                className="h-4 w-4 text-amber-700 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div>
                <p className="font-semibold">
                  {t('shop:pos.counter.priceChangedTitle')}
                </p>
                <p className="mt-0.5 text-amber-900">
                  {t('shop:pos.counter.priceChangedBody')}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPriceNotices([])}
              className="text-xs font-semibold text-amber-900 underline cursor-pointer shrink-0"
            >
              {t('shop:pos.counter.dismissBtn')}
            </button>
          </div>
          <ul className="list-disc pl-6 space-y-0.5 font-mono tabular-nums">
            {priceNotices.map((notice) => (
              <li key={notice.productId}>
                {notice.productName}:{' '}
                {notice.previousUnitPricePaise !== null
                  ? formatPaiseToInr(notice.previousUnitPricePaise)
                  : '—'}{' '}
                → {formatPaiseToInr(notice.currentUnitPricePaise)}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
        {/* Left: POS Product Catalog */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {t('shop:pos.counter.catalogTitle')}
              </h3>
              <p className="mt-0.5 text-xs text-slate-600">
                {t('shop:pos.counter.catalogSubtitle')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void catalogQuery.refetch()}
              disabled={catalogQuery.isFetching || !isOnline}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${
                  catalogQuery.isFetching ? 'animate-spin' : ''
                }`}
                aria-hidden="true"
              />
              <span>{t('common:actions.refresh')}</span>
            </button>
          </div>

          {/* Search input */}
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t('shop:pos.counter.searchPlaceholder')}
              aria-label={t('shop:pos.counter.searchPlaceholder')}
              className="w-full min-h-[44px] rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
            />
          </div>

          {/* Category quick tabs */}
          <div
            className="flex flex-wrap gap-1.5"
            role="tablist"
            aria-label={t('shop:pos.counter.categoryFilterAria')}
          >
            {PRODUCT_CATEGORIES.map((cat) => {
              const active = categoryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCategoryFilter(cat)}
                  className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    active
                      ? 'border-teal-700 bg-teal-700 text-white'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {cat === 'ALL'
                    ? t('shop:catalog.products.allCategories')
                    : t(`shop:catalog.products.categories.${cat}`)}
                </button>
              );
            })}
          </div>

          {catalogQuery.isLoading && (
            <LoadingState label={t('shop:pos.counter.loadingCatalog')} />
          )}

          {catalogQuery.isError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800 flex items-center justify-between gap-2"
            >
              <span>
                {catalogQuery.error instanceof Error
                  ? catalogQuery.error.message
                  : t('shop:pos.counter.catalogError')}
              </span>
              <button
                type="button"
                onClick={() => void catalogQuery.refetch()}
                className="rounded-lg border border-red-300 bg-white px-2.5 py-1 text-xs font-semibold text-red-800 cursor-pointer"
              >
                {t('common:actions.retry')}
              </button>
            </div>
          )}

          {catalogQuery.data && catalogQuery.data.items.length === 0 && (
            <EmptyState
              title={t('shop:pos.counter.emptyCatalogTitle')}
              description={t('shop:pos.counter.emptyCatalogDesc')}
            />
          )}

          {catalogQuery.data && catalogQuery.data.items.length > 0 && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {catalogQuery.data.items.map((item) => {
                const inCart = cartQtyMap.get(item._id);
                const hasPrice =
                  item.sellingPricePaise !== null &&
                  item.isSelectableForPos !== false;
                return (
                  <div
                    key={item._id}
                    className={`rounded-xl border p-3.5 flex flex-col justify-between gap-3 transition ${
                      inCart
                        ? 'border-teal-600 bg-teal-50/30'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-slate-900">
                            {item.name}
                          </p>
                          <p className="font-mono text-[11px] text-slate-500">
                            {item.productCode} ·{' '}
                            {t(`shop:catalog.products.categories.${item.category}`)}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                            {item.sellingPricePaise !== null
                              ? formatRatePerUnit(
                                  item.sellingPricePaise,
                                  item.baseUnit
                                )
                              : t('shop:pos.counter.rateMissing')}
                          </p>
                          <p className="text-[11px] text-slate-500 tabular-nums">
                            {t('shop:pos.counter.minLabel')}{' '}
                            {formatQuantityWithUnit(
                              item.minimumQuantityBase,
                              item.baseUnit,
                              item.displayUnit
                            )}
                          </p>
                        </div>
                      </div>
                      {inCart && (
                        <p className="text-xs font-semibold text-teal-800 tabular-nums">
                          {t('shop:pos.counter.inBillQty', {
                            qty: formatQuantityWithUnit(
                              inCart.quantityBase,
                              inCart.baseUnit,
                              inCart.displayUnit
                            ),
                          })}
                        </p>
                      )}
                      {!hasPrice && (
                        <p className="text-[11px] text-amber-800">
                          {t('shop:pos.counter.unpricedItemHint')}
                        </p>
                      )}
                    </div>

                    {canCreateSale && (
                      <button
                        type="button"
                        disabled={!hasPrice}
                        onClick={() => handleAddProduct(item)}
                        className={`min-h-[44px] w-full rounded-xl px-3 py-2 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition cursor-pointer ${
                          hasPrice
                            ? inCart
                              ? 'border border-teal-700 bg-white text-teal-800 hover:bg-teal-50'
                              : 'bg-teal-700 text-white hover:bg-teal-800'
                            : 'border border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        <span>
                          {inCart
                            ? t('shop:pos.counter.addStepBtn', {
                                step: formatQuantityWithUnit(
                                  item.quantityStepBase,
                                  item.baseUnit,
                                  item.displayUnit
                                ),
                              })
                            : t('shop:pos.counter.addToBillBtn')}
                        </span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Draft Bill Cart & Server-Validated Preview */}
        {canCreateSale && (
          <div
            ref={billPreviewSectionRef}
            id="pos-bill-preview-section"
            className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4 lg:sticky lg:top-4"
          >
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <ShoppingCart
                  className="h-4 w-4 text-teal-700"
                  aria-hidden="true"
                />
                <h3 className="text-base font-bold text-slate-900">
                  {t('shop:pos.counter.billPreviewTitle')}
                </h3>
              </div>
              {cart.items.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearDraft}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('shop:pos.counter.clearBillBtn')}</span>
                </button>
              )}
            </div>

            {/* Customer Mode Selector */}
            <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-800">
                  {t('shop:pos.counter.customerHeading')}
                </span>
                {activeCounterRules.allowRegisteredCustomerAssociation ? (
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleCustomerModeChange('WALK_IN')}
                      className={`min-h-[34px] rounded-lg border px-2.5 text-[11px] font-semibold cursor-pointer ${
                        cart.customerMode === 'WALK_IN'
                          ? 'border-teal-700 bg-teal-700 text-white'
                          : 'border-slate-300 bg-white text-slate-700'
                      }`}
                    >
                      {t('shop:pos.counter.walkInMode')}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCustomerModeChange('REGISTERED')}
                      className={`min-h-[34px] rounded-lg border px-2.5 text-[11px] font-semibold cursor-pointer ${
                        cart.customerMode === 'REGISTERED'
                          ? 'border-teal-700 bg-teal-700 text-white'
                          : 'border-slate-300 bg-white text-slate-700'
                      }`}
                    >
                      {t('shop:pos.counter.registeredMode')}
                    </button>
                  </div>
                ) : (
                  <span className="text-[11px] text-slate-500">
                    {t('shop:pos.counter.walkInOnlyRule')}
                  </span>
                )}
              </div>

              {cart.customerMode === 'WALK_IN' ? (
                <div>
                  <input
                    type="text"
                    maxLength={80}
                    value={cart.walkInLabel}
                    onChange={(e) =>
                      setCart((prev) => ({
                        ...prev,
                        walkInLabel: e.target.value,
                      }))
                    }
                    placeholder={t('shop:pos.counter.walkInLabelPlaceholder')}
                    aria-label={t('shop:pos.counter.walkInLabelPlaceholder')}
                    className="w-full min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs focus:border-teal-700 focus:outline-none"
                  />
                </div>
              ) : (
                <div className="space-y-2">
                  {cart.customer ? (
                    <div className="flex items-center justify-between gap-2 rounded-xl border border-teal-200 bg-white px-3 py-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <UserCheck
                          className="h-4 w-4 text-teal-700 shrink-0"
                          aria-hidden="true"
                        />
                        <div className="truncate">
                          <p className="font-semibold text-slate-900 truncate">
                            {cart.customer.fullName}
                          </p>
                          <p className="font-mono text-[11px] text-slate-500">
                            {cart.customer.customerCode} · {cart.customer.mobile}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setCart((prev) => ({ ...prev, customer: null }))
                        }
                        aria-label={t('shop:pos.counter.clearCustomerAria')}
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-300 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer shrink-0"
                      >
                        <UserX className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t('shop:pos.counter.changeCustomerBtn')}</span>
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="relative">
                        <Search
                          className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                          aria-hidden="true"
                        />
                        <input
                          type="search"
                          value={customerSearchInput}
                          onChange={(e) => setCustomerSearchInput(e.target.value)}
                          placeholder={t('shop:pos.counter.searchCustomerPlaceholder')}
                          aria-label={t('shop:pos.counter.searchCustomerPlaceholder')}
                          className="w-full min-h-[40px] rounded-xl border border-slate-300 bg-white pl-8 pr-3 py-1.5 text-xs focus:border-teal-700 focus:outline-none"
                        />
                      </div>
                      {customerSearchQuery.isLoading && (
                        <p className="text-[11px] text-slate-500">
                          {t('shop:pos.counter.searchingCustomers')}
                        </p>
                      )}
                      {customerSearchQuery.data &&
                        customerSearchQuery.data.items.length === 0 && (
                          <p className="text-[11px] text-slate-500">
                            {t('shop:pos.counter.noMatchingCustomers')}
                          </p>
                        )}
                      {customerSearchQuery.data &&
                        customerSearchQuery.data.items.length > 0 && (
                          <div className="max-h-36 overflow-y-auto rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
                            {customerSearchQuery.data.items.map((cust) => (
                              <button
                                key={cust._id}
                                type="button"
                                onClick={() => handleSelectCustomer(cust)}
                                className="w-full px-3 py-2 text-left text-xs hover:bg-teal-50/60 flex items-center justify-between gap-2 cursor-pointer"
                              >
                                <span className="font-semibold text-slate-900">
                                  {cust.fullName}
                                </span>
                                <span className="font-mono text-[11px] text-slate-500 shrink-0">
                                  {cust.customerCode} · {cust.mobile}
                                </span>
                              </button>
                            ))}
                          </div>
                        )}
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Cart Items */}
            {cart.items.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center space-y-1">
                <p className="text-sm font-semibold text-slate-700">
                  {t('shop:pos.counter.emptyCartTitle')}
                </p>
                <p className="text-xs text-slate-500">
                  {t('shop:pos.counter.emptyCartDesc')}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                  {cart.items.map((line) => {
                    const lineErr = lineValidationErrors[line.productId];
                    const previewLine = previewLineMap.get(line.productId);
                    const unitRate =
                      previewLine?.unitPricePaiseSnapshot ??
                      line.expectedUnitPricePaise;
                    const canDecrement =
                      line.quantityBase - line.quantityStepBase >=
                      line.minimumQuantityBase;

                    return (
                      <li key={line.productId} className="p-3 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-900 truncate">
                              {line.name}
                            </p>
                            <p className="font-mono text-[11px] text-slate-500 tabular-nums">
                              {formatRatePerUnit(unitRate, line.baseUnit)} ·{' '}
                              {t('shop:pos.counter.pricedPerUnit', {
                                unit: formatPricingUnitLabel(line.baseUnit),
                              })}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                              {previewLine
                                ? formatPaiseToInr(
                                    previewLine.grossLineAmountPaise
                                  )
                                : '—'}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleRemoveLine(line.productId)}
                              aria-label={t('shop:pos.counter.removeItemAria', {
                                name: line.name,
                              })}
                              className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={!canDecrement}
                            onClick={() =>
                              handleStepQuantity(line.productId, -1)
                            }
                            aria-label={t('shop:pos.counter.decreaseQtyAria', {
                              name: line.name,
                            })}
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                          >
                            <Minus className="h-4 w-4" aria-hidden="true" />
                          </button>

                          <div className="flex-1 flex items-center gap-1.5">
                            <input
                              type="text"
                              inputMode="decimal"
                              value={
                                qtyInputs[line.productId] ??
                                baseQuantityToInputString(
                                  line.quantityBase,
                                  line.displayUnit
                                )
                              }
                              onChange={(e) =>
                                handleQuantityInputChange(line, e.target.value)
                              }
                              aria-label={t('shop:pos.counter.qtyInputAria', {
                                name: line.name,
                                unit: line.displayUnit,
                              })}
                              className="w-full min-h-[40px] rounded-xl border border-slate-300 px-3 py-1.5 text-center font-mono text-sm font-semibold tabular-nums focus:border-teal-700 focus:outline-none"
                            />
                            <span className="text-xs font-semibold text-slate-600 shrink-0">
                              {t(
                                `shop:catalog.products.displayUnits.${line.displayUnit}`
                              )}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              handleStepQuantity(line.productId, 1)
                            }
                            aria-label={t('shop:pos.counter.increaseQtyAria', {
                              name: line.name,
                            })}
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            <Plus className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>

                        {lineErr && (
                          <p className="text-[11px] text-red-700" role="alert">
                            {lineErr}
                          </p>
                        )}
                      </li>
                    );
                  })}
                </ul>

                {/* Discount Controls */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-800">
                      {t('shop:pos.counter.discountHeading')}
                    </span>
                    {activeCounterRules.allowDiscounts && canApplyDiscount && (
                      <span className="text-[11px] text-slate-500 tabular-nums">
                        {t('shop:pos.counter.discountMaxHint', {
                          percent: activeCounterRules.maxDiscountPercent,
                        })}
                      </span>
                    )}
                  </div>

                  {!activeCounterRules.allowDiscounts ? (
                    <p className="text-[11px] text-slate-600">
                      {t('shop:pos.counter.discountsDisabledByShop')}
                    </p>
                  ) : !canApplyDiscount ? (
                    <p className="text-[11px] text-slate-600">
                      {t('shop:pos.counter.discountsPermissionRestricted')}
                    </p>
                  ) : (
                    <>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(
                          [
                            {
                              value: 'NONE',
                              label: t('shop:pos.counter.discountNone'),
                            },
                            {
                              value: 'FIXED_PAISE',
                              label: t('shop:pos.counter.discountFixed'),
                            },
                            {
                              value: 'PERCENT',
                              label: t('shop:pos.counter.discountPercent'),
                            },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => handleDiscountModeChange(opt.value)}
                            className={`min-h-[38px] rounded-xl border px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                              cart.discountMode === opt.value
                                ? 'border-teal-700 bg-teal-700 text-white'
                                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>

                      {cart.discountMode !== 'NONE' && (
                        <div>
                          <input
                            type="text"
                            inputMode="decimal"
                            value={cart.discountInputValue}
                            onChange={(e) =>
                              setCart((prev) => ({
                                ...prev,
                                discountInputValue: e.target.value,
                              }))
                            }
                            placeholder={
                              cart.discountMode === 'FIXED_PAISE'
                                ? t('shop:pos.counter.discountFixedPlaceholder')
                                : t(
                                    'shop:pos.counter.discountPercentPlaceholder'
                                  )
                            }
                            aria-label={t('shop:pos.counter.discountValueAria')}
                            className="w-full min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 font-mono text-sm tabular-nums focus:border-teal-700 focus:outline-none"
                          />
                          {!parsedDiscount.ok && (
                            <p
                              className="mt-1 text-[11px] text-red-700"
                              role="alert"
                            >
                              {parsedDiscount.error}
                            </p>
                          )}
                        </div>
                      )}
                    </>
                  )}
                </div>

                {/* Preview Error */}
                {previewError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 flex items-center justify-between gap-2"
                  >
                    <span>{previewError}</span>
                    <button
                      type="button"
                      onClick={() => setRefreshTick((v) => v + 1)}
                      className="rounded-lg border border-red-300 bg-white px-2.5 py-1 text-xs font-semibold text-red-800 cursor-pointer shrink-0"
                    >
                      {t('common:actions.retry')}
                    </button>
                  </div>
                )}

                {/* Authoritative Server Totals */}
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-600">
                      {t('shop:pos.counter.subtotalLabel')}
                    </span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {previewResult
                        ? formatPaiseToInr(previewResult.subtotalPaise)
                        : '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-600">
                      {t('shop:pos.counter.discountLabel')}
                    </span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {previewResult
                        ? `- ${formatPaiseToInr(
                            previewResult.discount.appliedDiscountPaise
                          )}`
                        : '—'}
                    </span>
                  </div>
                  <div className="border-t border-slate-200 pt-2 flex items-center justify-between gap-2 text-sm">
                    <span className="font-bold text-slate-900">
                      {t('shop:pos.counter.totalPayableLabel')}
                    </span>
                    <span className="font-mono text-lg font-bold text-teal-800 tabular-nums">
                      {previewLoading
                        ? t('shop:pos.counter.calculatingShort')
                        : previewResult
                        ? formatPaiseToInr(previewResult.totalPayablePaise)
                        : '—'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={previewLoading || !isOnline}
                    onClick={() => setRefreshTick((v) => v + 1)}
                    className="min-h-[44px] w-full rounded-xl border border-teal-700 bg-white px-4 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-50 disabled:opacity-50 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${
                        previewLoading ? 'animate-spin' : ''
                      }`}
                      aria-hidden="true"
                    />
                    <span>{t('shop:pos.counter.refreshPreviewBtn')}</span>
                  </button>
                </div>

                <p className="text-[11px] text-slate-500">
                  {t('shop:pos.counter.previewOnlyDisclaimer')}
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Compact Sticky Mobile Summary Bar (capped <= 14vh, hidden on desktop) */}
      {canCreateSale && cart.items.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white px-4 py-2.5 shadow-sm lg:hidden">
          <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] text-slate-600 tabular-nums">
                {t('shop:pos.counter.mobileBarItems', {
                  count: cart.items.length,
                })}
              </p>
              <p className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                {previewResult
                  ? formatPaiseToInr(previewResult.totalPayablePaise)
                  : t('shop:pos.counter.calculatingShort')}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                billPreviewSectionRef.current?.scrollIntoView({
                  behavior: 'smooth',
                })
              }
              className="min-h-[44px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 shrink-0 cursor-pointer"
            >
              {t('shop:pos.counter.viewBillBtn')}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
