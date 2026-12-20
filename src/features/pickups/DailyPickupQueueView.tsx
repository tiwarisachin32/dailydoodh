import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Lock,
  Phone,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Store,
  WifiOff,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiClientError } from '../../services/apiClient';
import { employeeApi } from '../../services/employeeApi';
import { pickupApi, type PickupPortalMode } from '../../services/pickupApi';
import { productApi } from '../../services/productApi';
import type {
  DeliveryExceptionReason,
  PickupItemRecord,
  PickupItemStatus,
  PickupStopRecord,
} from '../../types/api';
import {
  buildTelHref,
  formatIstDate,
  formatMobileDisplay,
  formatPaiseToInr,
  formatQuantityWithUnit,
  getTodayIstIsoDate,
} from '../../utils/formatters';

export interface PickupViewPermissions {
  canConfirm: boolean;
  canAdjustQuantity: boolean;
  canAddExtra: boolean;
  canMarkNotCollected: boolean;
  canCancel: boolean;
  canGenerate: boolean;
  showPricing: boolean;
  operationsAvailable: boolean;
}

interface DailyPickupQueueViewProps {
  mode: PickupPortalMode;
  permissions: PickupViewPermissions;
}

type ShiftFilter = 'ALL' | 'MORNING' | 'EVENING';
type StatusFilter = 'ALL' | 'COMPLETED' | PickupItemStatus;

const SHIFT_OPTIONS: ShiftFilter[] = ['ALL', 'MORNING', 'EVENING'];
const DETAILED_STATUS_OPTIONS: PickupItemStatus[] = [
  'COLLECTED',
  'PARTIALLY_COLLECTED',
  'NOT_COLLECTED',
  'CANCELLED',
];

const NOT_COLLECTED_REASONS: DeliveryExceptionReason[] = [
  'CUSTOMER_UNAVAILABLE',
  'CUSTOMER_REQUESTED_SKIP',
  'CUSTOMER_ON_VACATION',
  'PRODUCT_UNAVAILABLE',
  'SHOP_CLOSED',
  'OTHER',
];

function createOperationId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function getUnitChoices(baseUnit: 'ML' | 'GRAM' | 'PIECE' | 'PACKET') {
  if (baseUnit === 'ML') {
    return [
      { label: 'L', factor: 1000, step: '0.25' },
      { label: 'ml', factor: 1, step: '50' },
    ];
  }
  if (baseUnit === 'GRAM') {
    return [
      { label: 'kg', factor: 1000, step: '0.25' },
      { label: 'g', factor: 1, step: '50' },
    ];
  }
  if (baseUnit === 'PACKET') {
    return [{ label: 'pkt', factor: 1, step: '1' }];
  }
  return [{ label: 'pc', factor: 1, step: '1' }];
}

function statusTextClass(status: PickupItemStatus): string {
  switch (status) {
    case 'COLLECTED':
      return 'text-teal-700';
    case 'PARTIALLY_COLLECTED':
      return 'text-amber-700';
    case 'NOT_COLLECTED':
      return 'text-rose-700';
    case 'CANCELLED':
      return 'text-slate-500';
    default:
      return 'text-slate-700';
  }
}

interface ProductOptionLite {
  _id: string;
  name: string;
  baseUnit: 'ML' | 'GRAM' | 'PIECE' | 'PACKET';
  displayUnit: 'ML' | 'LITRE' | 'GRAM' | 'KG' | 'PIECE' | 'PACKET';
}

export function DailyPickupQueueView({
  mode,
  permissions,
}: DailyPickupQueueViewProps) {
  const { t } = useTranslation(['employee', 'common']);
  const queryClient = useQueryClient();

  const [date, setDate] = useState<string>(() => getTodayIstIsoDate());
  const [shift, setShift] = useState<ShiftFilter>('ALL');
  const [status, setStatus] = useState<StatusFilter>('PENDING');
  const [showDetailedStatuses, setShowDetailedStatuses] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [banner, setBanner] = useState<{
    tone: 'success' | 'error';
    message: string;
  } | null>(null);

  // Active modals
  const [adjustItem, setAdjustItem] = useState<PickupItemRecord | null>(null);
  const [adjustUnitFactor, setAdjustUnitFactor] = useState(1);
  const [adjustActualInput, setAdjustActualInput] = useState('');
  const [adjustExtraInput, setAdjustExtraInput] = useState('0');
  const [adjustReason, setAdjustReason] = useState('');

  const [notCollectedItem, setNotCollectedItem] =
    useState<PickupItemRecord | null>(null);
  const [notCollectedCode, setNotCollectedCode] =
    useState<DeliveryExceptionReason>('CUSTOMER_UNAVAILABLE');
  const [notCollectedReason, setNotCollectedReason] = useState('');

  const [cancelItem, setCancelItem] = useState<PickupItemRecord | null>(null);
  const [cancelReason, setCancelReason] = useState('');

  const [switchToDeliveryItem, setSwitchToDeliveryItem] =
    useState<PickupItemRecord | null>(null);
  const [switchReason, setSwitchReason] = useState('');

  const [undoItem, setUndoItem] = useState<PickupItemRecord | null>(null);
  const [undoReason, setUndoReason] = useState('');

  const [extraStop, setExtraStop] = useState<PickupStopRecord | null>(null);
  const [extraProductId, setExtraProductId] = useState('');
  const [extraQtyInput, setExtraQtyInput] = useState('1');
  const [extraUnitFactor, setExtraUnitFactor] = useState(1);
  const [extraMarkCollected, setExtraMarkCollected] = useState(true);
  const [extraNotes, setExtraNotes] = useState('');

  const [historyItemId, setHistoryItemId] = useState<string | null>(null);
  const [busyItemId, setBusyItemId] = useState<string | null>(null);

  useEffect(() => {
    const handle = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 220);
    return () => window.clearTimeout(handle);
  }, [searchInput]);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const queryKey = useMemo(
    () => [mode, 'pickups', { date, shift, status, search: debouncedSearch, page }],
    [mode, date, shift, status, debouncedSearch, page]
  );

  const pickupsQuery = useQuery({
    queryKey,
    queryFn: () =>
      pickupApi.list(mode, {
        date,
        shift,
        status,
        search: debouncedSearch || undefined,
        page,
        limit: 30,
      }),
    retry: 1,
  });

  const productsQuery = useQuery({
    queryKey: [mode, 'pickup-product-options'],
    queryFn: async (): Promise<ProductOptionLite[]> => {
      if (mode === 'employee') {
        const items = await employeeApi.getProductOptions();
        return items.map((p) => ({
          _id: p._id,
          name: p.name,
          baseUnit: p.baseUnit,
          displayUnit: p.displayUnit,
        }));
      }
      const res = await productApi.list({ status: 'ACTIVE', limit: 100 });
      return res.items.map((p) => ({
        _id: p._id,
        name: p.name,
        baseUnit: p.baseUnit,
        displayUnit: p.displayUnit,
      }));
    },
    enabled: Boolean(extraStop),
    staleTime: 60_000,
  });

  const historyQuery = useQuery({
    queryKey: [mode, 'pickup-history', historyItemId],
    queryFn: () => pickupApi.getItemHistory(mode, historyItemId!),
    enabled: Boolean(historyItemId),
  });

  const canMutate = isOnline && permissions.operationsAvailable;

  const invalidatePickups = async () => {
    await queryClient.invalidateQueries({ queryKey: [mode, 'pickups'] });
  };

  const formatErrorMessage = (err: unknown): string => {
    if (err instanceof ApiClientError) return err.message;
    if (err instanceof Error && err.message) return err.message;
    return t('employee:pickups.actionError');
  };

  const generateMutation = useMutation({
    mutationFn: () =>
      pickupApi.generate(mode, {
        date,
        shift,
        operationId: createOperationId('pickup-gen'),
      }),
    onSuccess: async (res) => {
      setBanner({
        tone: 'success',
        message:
          res.createdItems > 0
            ? t('employee:pickups.generatedSuccess', {
                count: res.createdItems,
              })
            : t('employee:pickups.generatedUpToDate'),
      });
      await invalidatePickups();
    },
    onError: (err) => {
      setBanner({ tone: 'error', message: formatErrorMessage(err) });
    },
  });

  const confirmMutation = useMutation({
    mutationFn: (vars: {
      item: PickupItemRecord;
      actualQuantityBase?: number;
      extraQuantityBase?: number;
      reason?: string;
    }) => {
      setBusyItemId(vars.item._id);
      return pickupApi.confirmItem(mode, vars.item._id, {
        actualQuantityBase: vars.actualQuantityBase,
        extraQuantityBase: vars.extraQuantityBase,
        reason: vars.reason?.trim() || undefined,
        expectedVersion: vars.item.version,
        operationId: createOperationId('pickup-ok'),
      });
    },
    onSuccess: async () => {
      setAdjustItem(null);
      setBanner({
        tone: 'success',
        message: t('employee:pickups.confirmedSuccess'),
      });
      await invalidatePickups();
    },
    onError: (err) => {
      setBanner({ tone: 'error', message: formatErrorMessage(err) });
    },
    onSettled: () => setBusyItemId(null),
  });

  const notCollectedMutation = useMutation({
    mutationFn: (vars: {
      item: PickupItemRecord;
      exceptionCode: DeliveryExceptionReason;
      reason: string;
    }) => {
      setBusyItemId(vars.item._id);
      return pickupApi.markNotCollected(mode, vars.item._id, {
        exceptionCode: vars.exceptionCode,
        reason: vars.reason.trim() || undefined,
        expectedVersion: vars.item.version,
        operationId: createOperationId('pickup-nc'),
      });
    },
    onSuccess: async () => {
      setNotCollectedItem(null);
      setBanner({
        tone: 'success',
        message: t('employee:pickups.notCollectedSuccess'),
      });
      await invalidatePickups();
    },
    onError: (err) => {
      setBanner({ tone: 'error', message: formatErrorMessage(err) });
    },
    onSettled: () => setBusyItemId(null),
  });

  const cancelMutation = useMutation({
    mutationFn: (vars: { item: PickupItemRecord; reason: string }) => {
      setBusyItemId(vars.item._id);
      return pickupApi.cancelItem(vars.item._id, {
        reason: vars.reason.trim() || undefined,
        expectedVersion: vars.item.version,
        operationId: createOperationId('pickup-cancel'),
      });
    },
    onSuccess: async () => {
      setCancelItem(null);
      setBanner({
        tone: 'success',
        message: t('employee:pickups.cancelledSuccess'),
      });
      await invalidatePickups();
    },
    onError: (err) => {
      setBanner({ tone: 'error', message: formatErrorMessage(err) });
    },
    onSettled: () => setBusyItemId(null),
  });

  const switchToDeliveryMutation = useMutation({
    mutationFn: (vars: { item: PickupItemRecord; reason: string }) => {
      setBusyItemId(vars.item._id);
      return pickupApi.switchItemFulfilment(vars.item._id, {
        targetFulfilmentMode: 'HOME_DELIVERY',
        reason: vars.reason.trim() || undefined,
        expectedVersion: vars.item.version,
        operationId: createOperationId('pickup-to-delivery'),
      });
    },
    onSuccess: async () => {
      setSwitchToDeliveryItem(null);
      setBanner({
        tone: 'success',
        message: t('employee:pickups.movedToDeliverySuccess'),
      });
      await invalidatePickups();
    },
    onError: (err) => {
      setBanner({ tone: 'error', message: formatErrorMessage(err) });
    },
    onSettled: () => setBusyItemId(null),
  });

  const undoMutation = useMutation({
    mutationFn: (vars: { item: PickupItemRecord; reason: string }) => {
      setBusyItemId(vars.item._id);
      return pickupApi.undoItem(mode, vars.item._id, {
        reason: vars.reason.trim() || undefined,
        expectedVersion: vars.item.version,
        operationId: createOperationId('pickup-undo'),
      });
    },
    onSuccess: async () => {
      setUndoItem(null);
      setBanner({
        tone: 'success',
        message: t('employee:pickups.undoneSuccess'),
      });
      await invalidatePickups();
    },
    onError: (err) => {
      setBanner({ tone: 'error', message: formatErrorMessage(err) });
    },
    onSettled: () => setBusyItemId(null),
  });

  const addExtraMutation = useMutation({
    mutationFn: (vars: {
      stopId: string;
      productId: string;
      quantityBase: number;
      markCollectedNow: boolean;
      notes: string;
    }) =>
      pickupApi.addExtraItem(mode, vars.stopId, {
        productId: vars.productId,
        quantityBase: vars.quantityBase,
        markCollectedNow: vars.markCollectedNow,
        notes: vars.notes.trim() || undefined,
        operationId: createOperationId('pickup-extra'),
      }),
    onSuccess: async () => {
      setExtraStop(null);
      setBanner({
        tone: 'success',
        message: t('employee:pickups.extraAddedSuccess'),
      });
      await invalidatePickups();
    },
    onError: (err) => {
      setBanner({ tone: 'error', message: formatErrorMessage(err) });
    },
  });

  const openAdjustModal = (item: PickupItemRecord) => {
    const choices = getUnitChoices(item.baseUnitSnapshot);
    const defaultChoice =
      choices.find(
        (c) =>
          (item.displayUnitSnapshot === 'LITRE' && c.label === 'L') ||
          (item.displayUnitSnapshot === 'KG' && c.label === 'kg')
      ) ?? choices[0];
    setAdjustUnitFactor(defaultChoice.factor);
    setAdjustActualInput(String(item.scheduledQuantityBase / defaultChoice.factor));
    setAdjustExtraInput('0');
    setAdjustReason('');
    setAdjustItem(item);
  };

  const openExtraModal = (stop: PickupStopRecord) => {
    setExtraProductId('');
    setExtraQtyInput('1');
    setExtraUnitFactor(1);
    setExtraMarkCollected(permissions.canConfirm);
    setExtraNotes('');
    setExtraStop(stop);
  };

  const handleSelectExtraProduct = (productId: string) => {
    setExtraProductId(productId);
    const prod = productsQuery.data?.find((p) => p._id === productId);
    if (!prod) return;
    const choices = getUnitChoices(prod.baseUnit);
    const defaultChoice =
      choices.find(
        (c) =>
          (prod.displayUnit === 'LITRE' && c.label === 'L') ||
          (prod.displayUnit === 'KG' && c.label === 'kg')
      ) ?? choices[0];
    setExtraUnitFactor(defaultChoice.factor);
    setExtraQtyInput(defaultChoice.factor === 1000 ? '0.5' : '1');
  };

  const submitAdjust = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustItem) return;
    const parsedActual = permissions.canAdjustQuantity
      ? Math.round(Number(adjustActualInput) * adjustUnitFactor)
      : adjustItem.scheduledQuantityBase;
    const parsedExtra = permissions.canAddExtra
      ? Math.round(Number(adjustExtraInput || '0') * adjustUnitFactor)
      : 0;
    if (!Number.isInteger(parsedActual) || parsedActual < 1) {
      setBanner({ tone: 'error', message: t('employee:pickups.invalidActualQty') });
      return;
    }
    if (!Number.isInteger(parsedExtra) || parsedExtra < 0) {
      setBanner({ tone: 'error', message: t('employee:pickups.invalidExtraQty') });
      return;
    }
    confirmMutation.mutate({
      item: adjustItem,
      actualQuantityBase: parsedActual,
      extraQuantityBase: parsedExtra,
      reason: adjustReason,
    });
  };

  const submitExtra = (e: React.FormEvent) => {
    e.preventDefault();
    if (!extraStop || !extraProductId) return;
    const quantityBase = Math.round(Number(extraQtyInput) * extraUnitFactor);
    if (!Number.isInteger(quantityBase) || quantityBase < 1) {
      setBanner({ tone: 'error', message: t('employee:pickups.invalidExtraQty') });
      return;
    }
    addExtraMutation.mutate({
      stopId: extraStop._id,
      productId: extraProductId,
      quantityBase,
      markCollectedNow: permissions.canConfirm ? extraMarkCollected : false,
      notes: extraNotes,
    });
  };

  const summary = pickupsQuery.data?.summary ?? {
    scheduledStopsCount: 0,
    scheduledCount: 0,
    collectedCount: 0,
    partiallyCollectedCount: 0,
    pendingCount: 0,
    notCollectedCount: 0,
    cancelledCount: 0,
  };
  const stops = pickupsQuery.data?.stops ?? [];
  const pagination = pickupsQuery.data?.pagination;
  const selectedExtraProduct = productsQuery.data?.find(
    (p) => p._id === extraProductId
  );

  return (
    <div className="max-w-5xl space-y-5">
      {/* Offline banner */}
      {!isOnline && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{t('employee:pickups.offlineNotice')}</span>
        </div>
      )}

      {/* Read-only subscription banner */}
      {!permissions.operationsAvailable && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{t('employee:pickupsPlaceholder.readOnlySubscription')}</span>
        </div>
      )}

      {/* Action feedback banner */}
      {banner && (
        <div
          role="status"
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
            banner.tone === 'success'
              ? 'border-teal-200 bg-teal-50 text-teal-900'
              : 'border-rose-200 bg-rose-50 text-rose-900'
          }`}
        >
          <span>{banner.message}</span>
          <button
            type="button"
            onClick={() => setBanner(null)}
            aria-label={t('common:actions.close', { defaultValue: 'Close' })}
            className="p-1 rounded-lg hover:bg-black/5 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Header controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            {mode === 'shop'
              ? t('employee:pickups.shopHeading')
              : t('employee:pickups.employeeHeading')}
          </h2>
          <p className="text-sm text-slate-600">
            {t('employee:pickups.subtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={date}
            onChange={(e) => {
              if (e.target.value) {
                setDate(e.target.value);
                setPage(1);
              }
            }}
            aria-label={t('employee:pickups.dateLabel')}
            className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800 focus:border-teal-600 focus:outline-none"
          />
          {permissions.canGenerate && (
            <button
              type="button"
              disabled={!canMutate || generateMutation.isPending}
              onClick={() => generateMutation.mutate()}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <Store className="h-4 w-4" aria-hidden="true" />
              <span>
                {generateMutation.isPending
                  ? t('employee:pickups.generating')
                  : mode === 'shop'
                    ? t('employee:pickups.generateQueue')
                    : t('employee:pickups.prepareQueue')}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={() => pickupsQuery.refetch()}
            disabled={pickupsQuery.isFetching}
            aria-label={t('employee:pickups.refresh')}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw
              className={`h-4 w-4 ${pickupsQuery.isFetching ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {/* Summary strip — single hairline-divided band, tabular numbers */}
      <dl className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 rounded-2xl border border-slate-200 bg-white">
        <div className="px-4 py-3.5">
          <dt className="text-xs font-medium text-slate-500">
            {t('employee:pickups.stats.scheduled')}
          </dt>
          <dd className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">
            {summary.scheduledCount}
          </dd>
        </div>
        <div className="px-4 py-3.5">
          <dt className="text-xs font-medium text-slate-500">
            {t('employee:pickups.stats.collected')}
          </dt>
          <dd className="mt-1 text-2xl font-semibold tabular-nums text-teal-700">
            {summary.collectedCount + summary.partiallyCollectedCount}
            {summary.partiallyCollectedCount > 0 && (
              <span className="ml-1.5 text-xs font-medium text-amber-700">
                ({summary.partiallyCollectedCount}{' '}
                {t('employee:pickups.stats.partialShort')})
              </span>
            )}
          </dd>
        </div>
        <div className="px-4 py-3.5">
          <dt className="text-xs font-medium text-slate-500">
            {t('employee:pickups.stats.pending')}
          </dt>
          <dd className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">
            {summary.pendingCount}
          </dd>
        </div>
        <div className="px-4 py-3.5">
          <dt className="text-xs font-medium text-slate-500">
            {t('employee:pickups.stats.notCollected')}
          </dt>
          <dd className="mt-1 text-2xl font-semibold tabular-nums text-rose-700">
            {summary.notCollectedCount}
          </dd>
        </div>
      </dl>

      {/* Daily progress bar */}
      {(() => {
        const handledCount =
          summary.collectedCount +
          summary.partiallyCollectedCount +
          summary.notCollectedCount +
          summary.cancelledCount;
        const totalItems = handledCount + summary.pendingCount;
        const pct =
          totalItems > 0 ? Math.min(100, Math.round((handledCount / totalItems) * 100)) : 0;
        return (
          <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-slate-800">
                {t('employee:pickups.progressTitle')}
              </span>
              <span className="font-mono font-semibold text-teal-800 tabular-nums">
                {t('employee:pickups.progressSummary', {
                  handled: handledCount,
                  total: totalItems,
                  pct,
                })}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-teal-700 transition-[width] duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      })()}

      {/* Filters toolbar */}
      <div className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              enterKeyHint="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t('employee:pickups.searchPlaceholder')}
              className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white pl-10 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                aria-label={t('common:actions.clearSearch', { defaultValue: 'Clear search' })}
                className="absolute right-1 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Shift segmented control */}
          <div
            role="group"
            aria-label={t('employee:pickups.shiftFilterLabel')}
            className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 self-start sm:self-auto"
          >
            {SHIFT_OPTIONS.map((opt) => {
              const active = shift === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    setShift(opt);
                    setPage(1);
                  }}
                  className={`min-h-[38px] rounded-lg px-3 text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t(`employee:pickups.shifts.${opt}`)}
                </button>
              );
            })}
          </div>
        </div>

        {/* Quick Pending / Completed / All segmented tabs + progressive granular status filter */}
        {(() => {
          const completedCount =
            summary.collectedCount +
            summary.partiallyCollectedCount +
            summary.notCollectedCount +
            summary.cancelledCount;
          const totalCount = completedCount + summary.pendingCount;
          const isQuick =
            status === 'PENDING' || status === 'COMPLETED' || status === 'ALL';
          return (
            <div className="space-y-2">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="grid flex-1 grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1">
                  {(
                    [
                      {
                        value: 'PENDING' as const,
                        label: t('employee:pickups.quickFilters.pendingCount', {
                          count: summary.pendingCount,
                        }),
                      },
                      {
                        value: 'COMPLETED' as const,
                        label: t('employee:pickups.quickFilters.completedCount', {
                          count: completedCount,
                        }),
                      },
                      {
                        value: 'ALL' as const,
                        label: t('employee:pickups.quickFilters.allCount', {
                          count: totalCount,
                        }),
                      },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setStatus(opt.value);
                        setPage(1);
                      }}
                      className={`min-h-[44px] rounded-lg px-2.5 py-1.5 text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                        (isQuick && status === opt.value) ||
                        (!isQuick && opt.value === 'COMPLETED')
                          ? 'bg-white text-teal-800 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  aria-expanded={showDetailedStatuses}
                  onClick={() => setShowDetailedStatuses((prev) => !prev)}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  {showDetailedStatuses ? (
                    <ChevronUp className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>{t('employee:pickups.quickFilters.specificStatuses')}</span>
                </button>
              </div>

              {showDetailedStatuses && (
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5">
                  {DETAILED_STATUS_OPTIONS.map((opt) => {
                    const active = status === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          setStatus(opt);
                          setPage(1);
                        }}
                        className={`min-h-[38px] rounded-lg border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                          active
                            ? 'border-teal-700 bg-teal-50 text-teal-900'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {t(`employee:pickups.statuses.${opt}`)}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })()}
      </div>

      {/* Loading */}
      {pickupsQuery.isLoading && (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          {t('common:actions.loading')}
        </div>
      )}

      {/* Error */}
      {pickupsQuery.isError && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 space-y-3">
          <p className="text-sm font-medium text-rose-900">
            {formatErrorMessage(pickupsQuery.error)}
          </p>
          <button
            type="button"
            onClick={() => pickupsQuery.refetch()}
            className="min-h-[40px] rounded-xl border border-rose-300 bg-white px-4 text-sm font-semibold text-rose-800 hover:bg-rose-100 cursor-pointer"
          >
            {t('employee:pickups.retry')}
          </button>
        </div>
      )}

      {/* Empty state */}
      {!pickupsQuery.isLoading &&
        !pickupsQuery.isError &&
        stops.length === 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white px-6 py-10 text-center space-y-2">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
              <Store className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="text-base font-semibold text-slate-900">
              {t('employee:pickups.emptyTitle')}
            </h3>
            <p className="mx-auto max-w-md text-sm text-slate-600">
              {t('employee:pickups.emptyDescription')}
            </p>
            <p className="mx-auto max-w-md pt-1 text-xs text-slate-500">
              {t('employee:pickups.billingGateNote')}
            </p>
          </div>
        )}

      {/* Stop queue cards */}
      {!pickupsQuery.isLoading && !pickupsQuery.isError && stops.length > 0 && (
        <div className="space-y-3">
          {stops.map((stop) => {
            const telHref = buildTelHref(stop.customerMobileSnapshot);
            return (
              <section
                key={stop._id}
                className="rounded-2xl border border-slate-200 bg-white overflow-hidden"
              >
                {/* Customer header */}
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 px-4 py-3.5 sm:px-5">
                  <div className="min-w-0">
                    <h3 className="text-base font-semibold text-slate-900 truncate">
                      {stop.customerNameSnapshot}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-600 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 tabular-nums">
                      {stop.customerCode && (
                        <>
                          <span>{stop.customerCode}</span>
                          <span aria-hidden="true">·</span>
                        </>
                      )}
                      {telHref ? (
                        <a
                          href={telHref}
                          className="inline-flex items-center gap-1 text-teal-700 hover:underline"
                        >
                          <Phone className="h-3 w-3" aria-hidden="true" />
                          <span>
                            {formatMobileDisplay(stop.customerMobileSnapshot)}
                          </span>
                        </a>
                      ) : (
                        <span>
                          {formatMobileDisplay(stop.customerMobileSnapshot)}
                        </span>
                      )}
                      <span aria-hidden="true">·</span>
                      <span>
                        {t(`employee:pickups.shifts.${stop.deliveryShift}`)}
                      </span>
                    </p>
                  </div>

                  {permissions.canAddExtra && (
                    <button
                      type="button"
                      disabled={!canMutate}
                      onClick={() => openExtraModal(stop)}
                      className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      <span>{t('employee:pickups.addExtraProduct')}</span>
                    </button>
                  )}
                </div>

                {/* Hairline-divided item rows */}
                <ul className="divide-y divide-slate-100">
                  {stop.items.map((item) => {
                    const isLocked = item.billingLockStatus === 'LOCKED';
                    const isPending = item.pickupStatus === 'PENDING';
                    const isBusy = busyItemId === item._id;
                    const actualBaseOnly = Math.max(
                      0,
                      item.deliveredQuantityBase - (item.extraQuantityBase || 0)
                    );

                    return (
                      <li
                        key={item._id}
                        className="px-4 py-3.5 sm:px-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                            <span className="text-sm font-semibold text-slate-900">
                              {item.productNameSnapshot}
                            </span>
                            {item.sourceType === 'EXTRA_ORDER' && (
                              <span className="text-xs font-medium text-slate-500">
                                ({t('employee:pickups.extraLabel')})
                              </span>
                            )}
                            <span
                              className={`text-xs font-semibold ${statusTextClass(item.pickupStatus)}`}
                            >
                              {t(`employee:pickups.statuses.${item.pickupStatus}`)}
                            </span>
                          </div>

                          <p className="text-xs text-slate-600 tabular-nums flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                            <span>
                              {t('employee:pickups.scheduledQty')}:{' '}
                              <strong className="font-semibold text-slate-800">
                                {formatQuantityWithUnit(
                                  item.scheduledQuantityBase,
                                  item.baseUnitSnapshot,
                                  item.displayUnitSnapshot
                                )}
                              </strong>
                            </span>
                            {(item.pickupStatus === 'COLLECTED' ||
                              item.pickupStatus === 'PARTIALLY_COLLECTED') && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>
                                  {t('employee:pickups.collectedQty')}:{' '}
                                  <strong className="font-semibold text-teal-800">
                                    {formatQuantityWithUnit(
                                      actualBaseOnly,
                                      item.baseUnitSnapshot,
                                      item.displayUnitSnapshot
                                    )}
                                  </strong>
                                </span>
                                {item.extraQuantityBase > 0 && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span>
                                      {t('employee:pickups.extraQty')}:{' '}
                                      <strong className="font-semibold text-teal-800">
                                        +
                                        {formatQuantityWithUnit(
                                          item.extraQuantityBase,
                                          item.baseUnitSnapshot,
                                          item.displayUnitSnapshot
                                        )}
                                      </strong>
                                    </span>
                                  </>
                                )}
                              </>
                            )}
                            {permissions.showPricing &&
                              typeof (isPending
                                ? item.estimatedAmountPaise
                                : item.actualAmountPaise) === 'number' && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-medium text-slate-800">
                                    {formatPaiseToInr(
                                      (isPending
                                        ? item.estimatedAmountPaise
                                        : item.actualAmountPaise) as number
                                    )}
                                  </span>
                                </>
                              )}
                          </p>

                          {(item.collectedAt || item.completionReason || isLocked) && (
                            <p className="text-xs text-slate-500 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                              {item.collectedAt && (
                                <span>
                                  {item.collectedByName ??
                                    t('employee:pickups.staffFallback')}{' '}
                                  · {formatIstDate(item.collectedAt, true)}
                                </span>
                              )}
                              {item.completionReason && (
                                <>
                                  {item.collectedAt && (
                                    <span aria-hidden="true">·</span>
                                  )}
                                  <span>{item.completionReason}</span>
                                </>
                              )}
                              {isLocked && (
                                <span className="inline-flex items-center gap-1 text-slate-600 font-medium">
                                  <Lock className="h-3 w-3" aria-hidden="true" />
                                  {t('employee:pickups.lockedForBilling')}
                                </span>
                              )}
                            </p>
                          )}
                        </div>

                        {/* Item action row */}
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {isPending && !isLocked && permissions.canConfirm && (
                            <button
                              type="button"
                              disabled={!canMutate || isBusy}
                              onClick={() => confirmMutation.mutate({ item })}
                              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
                            >
                              <Check className="h-4 w-4" aria-hidden="true" />
                              <span>{t('employee:pickups.markCollected')}</span>
                            </button>
                          )}

                          {isPending &&
                            !isLocked &&
                            permissions.canConfirm &&
                            (permissions.canAdjustQuantity ||
                              permissions.canAddExtra) && (
                              <button
                                type="button"
                                disabled={!canMutate || isBusy}
                                onClick={() => openAdjustModal(item)}
                                className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                              >
                                <SlidersHorizontal
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                <span>{t('employee:pickups.adjustOrExtra')}</span>
                              </button>
                            )}

                          {isPending &&
                            !isLocked &&
                            permissions.canMarkNotCollected && (
                              <button
                                type="button"
                                disabled={!canMutate || isBusy}
                                onClick={() => {
                                  setNotCollectedCode('CUSTOMER_UNAVAILABLE');
                                  setNotCollectedReason('');
                                  setNotCollectedItem(item);
                                }}
                                className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50 cursor-pointer"
                              >
                                {t('employee:pickups.markNotCollected')}
                              </button>
                            )}

                          {mode === 'shop' && isPending && !isLocked && (
                            <button
                              type="button"
                              disabled={!canMutate || isBusy}
                              onClick={() => {
                                setSwitchReason('');
                                setSwitchToDeliveryItem(item);
                              }}
                              className="min-h-[44px] rounded-xl border border-teal-300 bg-white px-3 text-xs font-semibold text-teal-800 hover:bg-teal-50 disabled:opacity-50 cursor-pointer"
                            >
                              {t('employee:pickups.moveToDelivery')}
                            </button>
                          )}

                          {isPending && !isLocked && permissions.canCancel && (
                            <button
                              type="button"
                              disabled={!canMutate || isBusy}
                              onClick={() => {
                                setCancelReason('');
                                setCancelItem(item);
                              }}
                              className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                            >
                              {t('employee:pickups.cancelPickup')}
                            </button>
                          )}

                          {!isPending && !isLocked && item.canUndo && (
                            <button
                              type="button"
                              disabled={!canMutate || isBusy}
                              onClick={() => {
                                setUndoReason('');
                                setUndoItem(item);
                              }}
                              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                            >
                              <RotateCcw
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              <span>{t('employee:pickups.undo')}</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => setHistoryItemId(item._id)}
                            aria-label={t('employee:pickups.viewHistory')}
                            title={t('employee:pickups.viewHistory')}
                            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 cursor-pointer"
                          >
                            <Clock className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between pt-2 text-sm text-slate-600">
          <span className="tabular-nums">
            {t('employee:pickups.pageOf', {
              page: pagination.page,
              totalPages: pagination.totalPages,
            })}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            >
              {t('common:actions.previous', { defaultValue: 'Previous' })}
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            >
              {t('common:actions.next', { defaultValue: 'Next' })}
            </button>
          </div>
        </div>
      )}

      {/* Adjust actual quantity & extra modal */}
      {adjustItem && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/40 p-0 sm:p-4">
          <form
            onSubmit={submitAdjust}
            className="w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl bg-white p-5 sm:p-6 space-y-4 border border-slate-200"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  {adjustItem.productNameSnapshot}
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  {t('employee:pickups.scheduledQty')}:{' '}
                  {formatQuantityWithUnit(
                    adjustItem.scheduledQuantityBase,
                    adjustItem.baseUnitSnapshot,
                    adjustItem.displayUnitSnapshot
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAdjustItem(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {getUnitChoices(adjustItem.baseUnitSnapshot).length > 1 && (
              <div className="flex items-center gap-2">
                {getUnitChoices(adjustItem.baseUnitSnapshot).map((choice) => (
                  <button
                    key={choice.label}
                    type="button"
                    onClick={() => {
                      const ratio = adjustUnitFactor / choice.factor;
                      setAdjustActualInput(
                        String(Number(adjustActualInput || '0') * ratio)
                      );
                      setAdjustExtraInput(
                        String(Number(adjustExtraInput || '0') * ratio)
                      );
                      setAdjustUnitFactor(choice.factor);
                    }}
                    className={`min-h-[36px] rounded-lg px-3 text-xs font-semibold border cursor-pointer ${
                      adjustUnitFactor === choice.factor
                        ? 'border-teal-700 bg-teal-50 text-teal-800'
                        : 'border-slate-300 bg-white text-slate-600'
                    }`}
                  >
                    {choice.label}
                  </button>
                ))}
              </div>
            )}

            {permissions.canAdjustQuantity && (
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-700">
                  {t('employee:pickups.actualQtyLabel')}
                </span>
                <input
                  type="number"
                  min={adjustUnitFactor === 1000 ? '0.001' : '1'}
                  step="any"
                  required
                  value={adjustActualInput}
                  onChange={(e) => setAdjustActualInput(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm tabular-nums focus:border-teal-600 focus:outline-none"
                />
              </label>
            )}

            {permissions.canAddExtra && (
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-700">
                  {t('employee:pickups.extraQtyLabel')}
                </span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={adjustExtraInput}
                  onChange={(e) => setAdjustExtraInput(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm tabular-nums focus:border-teal-600 focus:outline-none"
                />
              </label>
            )}

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700">
                {t('employee:pickups.reasonOptional')}
              </span>
              <input
                type="text"
                maxLength={240}
                value={adjustReason}
                onChange={(e) => setAdjustReason(e.target.value)}
                placeholder={t('employee:pickups.reasonPlaceholder')}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm focus:border-teal-600 focus:outline-none"
              />
            </label>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAdjustItem(null)}
                className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {t('common:actions.cancel', { defaultValue: 'Cancel' })}
              </button>
              <button
                type="submit"
                disabled={confirmMutation.isPending}
                className="min-h-[44px] rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
              >
                {t('employee:pickups.saveCollection')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add extra product modal */}
      {extraStop && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/40 p-0 sm:p-4">
          <form
            onSubmit={submitExtra}
            className="w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl bg-white p-5 sm:p-6 space-y-4 border border-slate-200"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  {t('employee:pickups.addExtraTitle')}
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  {extraStop.customerNameSnapshot}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setExtraStop(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700">
                {t('employee:pickups.productLabel')}
              </span>
              <select
                required
                value={extraProductId}
                onChange={(e) => handleSelectExtraProduct(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm focus:border-teal-600 focus:outline-none"
              >
                <option value="">
                  {t('employee:pickups.selectProductPlaceholder')}
                </option>
                {(productsQuery.data ?? []).map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>

            {selectedExtraProduct &&
              getUnitChoices(selectedExtraProduct.baseUnit).length > 1 && (
                <div className="flex items-center gap-2">
                  {getUnitChoices(selectedExtraProduct.baseUnit).map(
                    (choice) => (
                      <button
                        key={choice.label}
                        type="button"
                        onClick={() => setExtraUnitFactor(choice.factor)}
                        className={`min-h-[36px] rounded-lg px-3 text-xs font-semibold border cursor-pointer ${
                          extraUnitFactor === choice.factor
                            ? 'border-teal-700 bg-teal-50 text-teal-800'
                            : 'border-slate-300 bg-white text-slate-600'
                        }`}
                      >
                        {choice.label}
                      </button>
                    )
                  )}
                </div>
              )}

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700">
                {t('employee:pickups.quantityLabel')}
              </span>
              <input
                type="number"
                min={extraUnitFactor === 1000 ? '0.001' : '1'}
                step="any"
                required
                value={extraQtyInput}
                onChange={(e) => setExtraQtyInput(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm tabular-nums focus:border-teal-600 focus:outline-none"
              />
            </label>

            {permissions.canConfirm && (
              <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={extraMarkCollected}
                  onChange={(e) => setExtraMarkCollected(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                />
                <span>{t('employee:pickups.markCollectedImmediately')}</span>
              </label>
            )}

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700">
                {t('employee:pickups.notesOptional')}
              </span>
              <input
                type="text"
                maxLength={500}
                value={extraNotes}
                onChange={(e) => setExtraNotes(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm focus:border-teal-600 focus:outline-none"
              />
            </label>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setExtraStop(null)}
                className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {t('common:actions.cancel', { defaultValue: 'Cancel' })}
              </button>
              <button
                type="submit"
                disabled={addExtraMutation.isPending || !extraProductId}
                className="min-h-[44px] rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
              >
                {t('employee:pickups.addExtraSubmit')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Not collected modal */}
      {notCollectedItem && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/40 p-0 sm:p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              notCollectedMutation.mutate({
                item: notCollectedItem,
                exceptionCode: notCollectedCode,
                reason: notCollectedReason,
              });
            }}
            className="w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl bg-white p-5 sm:p-6 space-y-4 border border-slate-200"
          >
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-base font-semibold text-slate-900">
                {t('employee:pickups.notCollectedTitle')}
              </h3>
              <button
                type="button"
                onClick={() => setNotCollectedItem(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700">
                {t('employee:pickups.reasonLabel')}
              </span>
              <select
                value={notCollectedCode}
                onChange={(e) =>
                  setNotCollectedCode(e.target.value as DeliveryExceptionReason)
                }
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm focus:border-teal-600 focus:outline-none"
              >
                {NOT_COLLECTED_REASONS.map((code) => (
                  <option key={code} value={code}>
                    {t(`employee:pickups.reasons.${code}`)}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700">
                {t('employee:pickups.notesOptional')}
              </span>
              <input
                type="text"
                maxLength={240}
                value={notCollectedReason}
                onChange={(e) => setNotCollectedReason(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm focus:border-teal-600 focus:outline-none"
              />
            </label>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setNotCollectedItem(null)}
                className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {t('common:actions.cancel', { defaultValue: 'Cancel' })}
              </button>
              <button
                type="submit"
                disabled={notCollectedMutation.isPending}
                className="min-h-[44px] rounded-xl bg-rose-700 px-4 text-sm font-semibold text-white hover:bg-rose-800 disabled:opacity-50 cursor-pointer"
              >
                {t('employee:pickups.markNotCollected')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Owner cancel modal */}
      {cancelItem && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/40 p-0 sm:p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              cancelMutation.mutate({ item: cancelItem, reason: cancelReason });
            }}
            className="w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl bg-white p-5 sm:p-6 space-y-4 border border-slate-200"
          >
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-base font-semibold text-slate-900">
                {t('employee:pickups.cancelTitle')}
              </h3>
              <button
                type="button"
                onClick={() => setCancelItem(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700">
                {t('employee:pickups.reasonOptional')}
              </span>
              <input
                type="text"
                maxLength={240}
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm focus:border-teal-600 focus:outline-none"
              />
            </label>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCancelItem(null)}
                className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {t('common:actions.close', { defaultValue: 'Close' })}
              </button>
              <button
                type="submit"
                disabled={cancelMutation.isPending}
                className="min-h-[44px] rounded-xl bg-slate-800 px-4 text-sm font-semibold text-white hover:bg-slate-900 disabled:opacity-50 cursor-pointer"
              >
                {t('employee:pickups.cancelPickup')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Move pending pickup to Home Delivery modal (Shop Owner only) */}
      {switchToDeliveryItem && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/40 p-0 sm:p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              switchToDeliveryMutation.mutate({
                item: switchToDeliveryItem,
                reason: switchReason,
              });
            }}
            className="w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl bg-white p-5 sm:p-6 space-y-4 border border-slate-200"
          >
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                {t('employee:pickups.moveToDeliveryTitle')}
              </h3>
              <p className="mt-1 text-xs text-slate-600">
                {switchToDeliveryItem.productNameSnapshot} —{' '}
                {t('employee:pickups.moveToDeliverySubtitle')}
              </p>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                {t('employee:pickups.moveToDeliveryReasonLabel')}
              </label>
              <input
                type="text"
                maxLength={240}
                value={switchReason}
                onChange={(e) => setSwitchReason(e.target.value)}
                placeholder={t('employee:pickups.moveToDeliveryReasonPlaceholder')}
                className="min-h-[42px] w-full rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setSwitchToDeliveryItem(null)}
                className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {t('common:actions.close', { defaultValue: 'Close' })}
              </button>
              <button
                type="submit"
                disabled={switchToDeliveryMutation.isPending}
                className="min-h-[44px] rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
              >
                {t('employee:pickups.moveToDeliveryConfirm')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Undo modal */}
      {undoItem && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/40 p-0 sm:p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              undoMutation.mutate({ item: undoItem, reason: undoReason });
            }}
            className="w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl bg-white p-5 sm:p-6 space-y-4 border border-slate-200"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  {t('employee:pickups.undoTitle')}
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  {undoItem.productNameSnapshot}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setUndoItem(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700">
                {t('employee:pickups.reasonOptional')}
              </span>
              <input
                type="text"
                maxLength={240}
                value={undoReason}
                onChange={(e) => setUndoReason(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm focus:border-teal-600 focus:outline-none"
              />
            </label>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setUndoItem(null)}
                className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {t('common:actions.cancel', { defaultValue: 'Cancel' })}
              </button>
              <button
                type="submit"
                disabled={undoMutation.isPending}
                className="min-h-[44px] rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
              >
                {t('employee:pickups.undoConfirm')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* History modal */}
      {historyItemId && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/40 p-0 sm:p-4">
          <div className="w-full sm:max-w-lg max-h-[80vh] flex flex-col rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200 overflow-hidden">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  {t('employee:pickups.historyTitle')}
                </h3>
                {historyQuery.data && (
                  <p className="text-xs text-slate-600 mt-0.5">
                    {historyQuery.data.productNameSnapshot}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setHistoryItemId(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4">
              {historyQuery.isLoading && (
                <p className="text-sm text-slate-500">
                  {t('common:actions.loading')}
                </p>
              )}
              {historyQuery.isError && (
                <p className="text-sm text-rose-700">
                  {formatErrorMessage(historyQuery.error)}
                </p>
              )}
              {historyQuery.data && historyQuery.data.events.length === 0 && (
                <p className="text-sm text-slate-500">
                  {t('employee:pickups.historyEmpty')}
                </p>
              )}
              {historyQuery.data && historyQuery.data.events.length > 0 && (
                <ol className="divide-y divide-slate-100">
                  {historyQuery.data.events.map((ev) => (
                    <li key={ev._id} className="py-3 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-900">
                          {t(`employee:pickups.events.${ev.eventType}`, {
                            defaultValue: ev.eventType.replace(/_/g, ' '),
                          })}
                        </span>
                        <span className="text-xs text-slate-500 tabular-nums shrink-0">
                          {formatIstDate(ev.createdAt, true)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">{ev.actorName}</p>
                      {ev.reason && (
                        <p className="text-xs text-slate-500">{ev.reason}</p>
                      )}
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
