import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Banknote,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronUp,
  Edit3,
  MapPin,
  Navigation,
  Phone,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Truck,
  Wallet,
  X,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { EmptyState } from '../../components/EmptyState';
import { LoadingState } from '../../components/LoadingState';
import { StatusText } from '../../components/StatusText';
import { AppShell } from '../../layouts/AppShell';
import { ApiClientError } from '../../services/apiClient';
import { deliveryApi } from '../../services/deliveryApi';
import { employeeApi } from '../../services/employeeApi';
import type {
  DeliveryExceptionReason,
  EmployeeDeliveryItemRecord,
  EmployeeDeliveryStopRecord,
  EmployeeProductOption,
  PaymentMethod,
  ProductBaseUnit,
  ProductDisplayUnit,
  SubscriptionDeliveryShift,
} from '../../types/api';
import {
  buildSafeMapDirectionsHref,
  buildTelHref,
  formatPaiseToInr,
  formatPaymentMethodLabel,
  formatQuantityWithUnit,
  formatSignedPaiseAccountLabel,
  getTodayIstIsoDate,
  parseDecimalQuantityToBase,
  parseNonNegativeRupeesToPaise,
} from '../../utils/formatters';

const EXCEPTION_CODES: DeliveryExceptionReason[] = [
  'CUSTOMER_UNAVAILABLE',
  'CUSTOMER_REQUESTED_SKIP',
  'CUSTOMER_ON_VACATION',
  'SHOP_CLOSED',
  'ADDRESS_UNREACHABLE',
  'PRODUCT_UNAVAILABLE',
  'DELIVERY_FAILED',
  'OTHER',
];

function getInputUnitOptions(
  baseUnit: ProductBaseUnit,
  t: (key: string) => string
): Array<{ value: ProductDisplayUnit; label: string }> {
  if (baseUnit === 'ML') {
    return [
      { value: 'LITRE', label: t('employee:deliveries.inputUnits.LITRE') },
      { value: 'ML', label: t('employee:deliveries.inputUnits.ML') },
    ];
  }
  if (baseUnit === 'GRAM') {
    return [
      { value: 'KG', label: t('employee:deliveries.inputUnits.KG') },
      { value: 'GRAM', label: t('employee:deliveries.inputUnits.GRAM') },
    ];
  }
  if (baseUnit === 'PIECE') {
    return [{ value: 'PIECE', label: t('employee:deliveries.inputUnits.PIECE') }];
  }
  return [{ value: 'PACKET', label: t('employee:deliveries.inputUnits.PACKET') }];
}

function formatBaseForUnitInput(
  quantityBase: number,
  unit: ProductDisplayUnit
): string {
  if (unit === 'LITRE' || unit === 'KG') {
    return String(quantityBase / 1000);
  }
  return String(quantityBase);
}

export function EmployeeDeliveriesPage() {
  const { t } = useTranslation(['employee', 'common']);
  const queryClient = useQueryClient();
  const todayIst = getTodayIstIsoDate();

  const [shiftFilter, setShiftFilter] = useState<'ALL' | SubscriptionDeliveryShift>('ALL');
  const [statusFilter, setStatusFilter] = useState<'PENDING' | 'COMPLETED' | 'ALL'>(
    'PENDING'
  );
  const [routeFilter, setRouteFilter] = useState<string>('ALL');
  const [showLoadSummary, setShowLoadSummary] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);

  const [selectedStopIds, setSelectedStopIds] = useState<string[]>([]);
  const [banner, setBanner] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Modals state
  const [bulkConfirmOpen, setBulkConfirmOpen] = useState(false);
  const [bulkNotes, setBulkNotes] = useState('');

  const [extraModalStop, setExtraModalStop] =
    useState<EmployeeDeliveryStopRecord | null>(null);
  const [extraProductId, setExtraProductId] = useState('');
  const [extraUnit, setExtraUnit] = useState<ProductDisplayUnit>('LITRE');
  const [extraQtyInput, setExtraQtyInput] = useState('1');
  const [extraMarkDelivered, setExtraMarkDelivered] = useState(true);
  const [extraNotes, setExtraNotes] = useState('');

  const [adjustItem, setAdjustItem] = useState<EmployeeDeliveryItemRecord | null>(null);
  const [adjustUnit, setAdjustUnit] = useState<ProductDisplayUnit>('LITRE');
  const [adjustQtyInput, setAdjustQtyInput] = useState('1');
  const [adjustReason, setAdjustReason] = useState('');

  const [exceptionModal, setExceptionModal] = useState<{
    mode: 'NOT_DELIVERED' | 'CANCEL';
    item: EmployeeDeliveryItemRecord;
  } | null>(null);
  const [exceptionCode, setExceptionCode] =
    useState<DeliveryExceptionReason>('CUSTOMER_UNAVAILABLE');
  const [exceptionReason, setExceptionReason] = useState('');

  // Phase 6 strictly permission-gated balance & payment collection state
  const [balanceCustomer, setBalanceCustomer] = useState<{
    customerId: string;
    customerName: string;
  } | null>(null);
  const [collectTarget, setCollectTarget] = useState<{
    customerId: string;
    customerName: string;
  } | null>(null);
  const [collectAmountRupees, setCollectAmountRupees] = useState('');
  const [collectMethod, setCollectMethod] = useState<PaymentMethod>('CASH');
  const [collectRef, setCollectRef] = useState('');
  const [collectNotes, setCollectNotes] = useState('');
  const [collectOpId, setCollectOpId] = useState(() => crypto.randomUUID());
  const [collectFormError, setCollectFormError] = useState<string | null>(null);
  const [myCollectedOpen, setMyCollectedOpen] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 250);
    return () => window.clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    setSelectedStopIds([]);
  }, [shiftFilter, statusFilter, routeFilter, page]);

  const dashboardQuery = useQuery({
    queryKey: ['employee-dashboard'],
    queryFn: () => employeeApi.getDashboard(),
  });

  const permissions = dashboardQuery.data?.employeeProfile?.permissions;
  const operationsAvailable = dashboardQuery.data?.operationsAvailable ?? false;

  const canMarkDelivery = Boolean(permissions?.canMarkDelivery);
  const canUpdateQty = Boolean(permissions?.canUpdateDeliveredQuantity);
  const canCancel = Boolean(permissions?.canRecordCustomerCancellation);
  const canAddExtra = Boolean(permissions?.canAddExtraDeliveryItems);
  const canUndoOwn = Boolean(permissions?.canUndoOwnDelivery);
  const canBulkMark = Boolean(permissions?.canBulkMarkDelivery);
  const canViewBalance = Boolean(permissions?.canViewAssignedCustomerBalance);
  const canCollectPayment = Boolean(dashboardQuery.data?.paymentCollectionAvailable);
  const canViewMyCollections = Boolean(permissions?.canCollectPayment);

  const customerBalanceQuery = useQuery({
    queryKey: ['employee-customer-balance', balanceCustomer?.customerId],
    queryFn: () => employeeApi.getCustomerBalance(balanceCustomer!.customerId),
    enabled: Boolean(balanceCustomer && canViewBalance),
  });

  const myCollectedQuery = useQuery({
    queryKey: ['employee-my-collected-payments'],
    queryFn: () => employeeApi.listCollectedPaymentsByMe(),
    enabled: myCollectedOpen && canViewMyCollections,
  });

  const deliveriesQuery = useQuery({
    queryKey: [
      'employee-deliveries',
      shiftFilter,
      statusFilter,
      routeFilter,
      debouncedSearch,
      page,
    ],
    queryFn: () =>
      deliveryApi.listEmployeeDeliveries({
        shift: shiftFilter,
        status: statusFilter,
        routeId: routeFilter,
        search: debouncedSearch || undefined,
        page,
        limit: 50,
      }),
  });

  const summaryQuery = useQuery({
    queryKey: ['employee-deliveries-summary', shiftFilter],
    queryFn: () =>
      deliveryApi.getEmployeeDeliverySummary({
        shift: shiftFilter,
      }),
  });

  const productsQuery = useQuery({
    queryKey: ['employee-product-options'],
    queryFn: () => employeeApi.getProductOptions(),
    enabled: canAddExtra,
  });

  const invalidateAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['employee-deliveries'] }),
      queryClient.invalidateQueries({ queryKey: ['employee-deliveries-summary'] }),
      queryClient.invalidateQueries({ queryKey: ['employee-dashboard'] }),
      queryClient.invalidateQueries({ queryKey: ['employee-customer-balance'] }),
      queryClient.invalidateQueries({ queryKey: ['employee-my-collected-payments'] }),
    ]);
  };

  const collectPaymentMutation = useMutation({
    mutationFn: (payload: {
      customerId: string;
      amountPaise: number;
      paymentMethod: PaymentMethod;
      referenceNumber?: string | null;
      notes?: string | null;
      operationId: string;
    }) => employeeApi.collectPayment(payload),
    onSuccess: async (res) => {
      setCollectTarget(null);
      setCollectAmountRupees('');
      setCollectRef('');
      setCollectNotes('');
      setCollectFormError(null);
      setBanner({
        type: 'success',
        text: t('employee:deliveries.feedback.paymentRecorded', {
          number: res.payment.paymentNumber,
          amount: formatPaiseToInr(res.payment.amountPaise),
        }),
      });
      await invalidateAll();
    },
    onError: (err) => {
      setCollectFormError(
        err instanceof ApiClientError
          ? err.message
          : t('employee:deliveries.feedback.collectError')
      );
    },
  });

  const handleMutationError = (err: unknown, fallback: string) => {
    setBanner({
      type: 'error',
      text: err instanceof ApiClientError ? err.message : fallback,
    });
  };

  const prepareMutation = useMutation({
    mutationFn: () =>
      deliveryApi.prepareEmployeeTodayDeliveries({
        shift: shiftFilter,
      }),
    onSuccess: async (res) => {
      setBanner({
        type: 'success',
        text: t('employee:deliveries.feedback.sheetPrepared', {
          created: res.createdStopsCount,
          skipped: res.existingItemsSkippedCount,
        }),
      });
      await invalidateAll();
    },
    onError: (err) =>
      handleMutationError(err, t('employee:deliveries.feedback.prepareError')),
  });

  const completeStopMutation = useMutation({
    mutationFn: (stop: EmployeeDeliveryStopRecord) =>
      deliveryApi.completeEmployeeStop(stop._id, {
        expectedVersion: stop.version,
      }),
    onSuccess: async () => {
      setBanner({
        type: 'success',
        text: t('employee:deliveries.feedback.stopDelivered'),
      });
      await invalidateAll();
    },
    onError: (err) =>
      handleMutationError(err, t('employee:deliveries.feedback.stopDeliverError')),
  });

  const completeItemMutation = useMutation({
    mutationFn: (payload: {
      itemId: string;
      deliveredQuantityBase?: number;
      reason?: string;
      expectedVersion?: number;
    }) =>
      deliveryApi.completeEmployeeItem(payload.itemId, {
        deliveredQuantityBase: payload.deliveredQuantityBase,
        reason: payload.reason,
        expectedVersion: payload.expectedVersion,
      }),
    onSuccess: async () => {
      setAdjustItem(null);
      setAdjustReason('');
      setBanner({
        type: 'success',
        text: t('employee:deliveries.feedback.itemUpdated'),
      });
      await invalidateAll();
    },
    onError: (err) =>
      handleMutationError(err, t('employee:deliveries.feedback.itemDeliverError')),
  });

  const notDeliveredMutation = useMutation({
    mutationFn: (payload: {
      itemId: string;
      exceptionCode: DeliveryExceptionReason;
      reason?: string;
      expectedVersion?: number;
    }) =>
      deliveryApi.notDeliveredEmployeeItem(payload.itemId, {
        exceptionCode: payload.exceptionCode,
        reason: payload.reason,
        expectedVersion: payload.expectedVersion,
      }),
    onSuccess: async () => {
      setExceptionModal(null);
      setExceptionReason('');
      setBanner({
        type: 'success',
        text: t('employee:deliveries.feedback.itemNotDelivered'),
      });
      await invalidateAll();
    },
    onError: (err) =>
      handleMutationError(err, t('employee:deliveries.feedback.itemUpdateError')),
  });

  const cancelItemMutation = useMutation({
    mutationFn: (payload: {
      itemId: string;
      reason: string;
      exceptionCode?: DeliveryExceptionReason;
      expectedVersion?: number;
    }) =>
      deliveryApi.cancelEmployeeItem(payload.itemId, {
        reason: payload.reason,
        exceptionCode: payload.exceptionCode,
        expectedVersion: payload.expectedVersion,
      }),
    onSuccess: async () => {
      setExceptionModal(null);
      setExceptionReason('');
      setBanner({
        type: 'success',
        text: t('employee:deliveries.feedback.itemCancelled'),
      });
      await invalidateAll();
    },
    onError: (err) =>
      handleMutationError(err, t('employee:deliveries.feedback.itemCancelError')),
  });

  const addExtraMutation = useMutation({
    mutationFn: (payload: {
      stopId: string;
      productId: string;
      quantityBase: number;
      markDelivered: boolean;
      notes?: string | null;
      expectedStopVersion?: number;
    }) =>
      deliveryApi.addEmployeeExtraItem(payload.stopId, {
        productId: payload.productId,
        quantityBase: payload.quantityBase,
        markDelivered: payload.markDelivered,
        notes: payload.notes,
        expectedStopVersion: payload.expectedStopVersion,
      }),
    onSuccess: async () => {
      setExtraModalStop(null);
      setExtraNotes('');
      setBanner({
        type: 'success',
        text: t('employee:deliveries.feedback.extraAdded'),
      });
      await invalidateAll();
    },
    onError: (err) =>
      handleMutationError(err, t('employee:deliveries.feedback.extraAddError')),
  });

  const undoItemMutation = useMutation({
    mutationFn: (item: EmployeeDeliveryItemRecord) =>
      deliveryApi.undoEmployeeItem(item._id, {
        expectedVersion: item.version,
      }),
    onSuccess: async () => {
      setBanner({
        type: 'success',
        text: t('employee:deliveries.feedback.itemReverted'),
      });
      await invalidateAll();
    },
    onError: (err) =>
      handleMutationError(err, t('employee:deliveries.feedback.undoError')),
  });

  const bulkCompleteMutation = useMutation({
    mutationFn: (payload: { stopIds: string[]; notes?: string | null }) =>
      deliveryApi.bulkCompleteEmployeeDeliveries(payload),
    onSuccess: async (res) => {
      setBulkConfirmOpen(false);
      setBulkNotes('');
      setSelectedStopIds([]);
      setBanner({
        type: 'success',
        text: t('employee:deliveries.feedback.bulkCompleted', {
          stops: res.completedStopsCount,
          items: res.completedItemsCount,
        }),
      });
      await invalidateAll();
    },
    onError: (err) =>
      handleMutationError(err, t('employee:deliveries.feedback.bulkCompleteError')),
  });

  const isAnySubmitting =
    prepareMutation.isPending ||
    completeStopMutation.isPending ||
    completeItemMutation.isPending ||
    notDeliveredMutation.isPending ||
    cancelItemMutation.isPending ||
    addExtraMutation.isPending ||
    undoItemMutation.isPending ||
    bulkCompleteMutation.isPending;

  const stops = deliveriesQuery.data?.items ?? [];
  const pagination = deliveriesQuery.data?.pagination;
  const summary = summaryQuery.data;
  const dash = dashboardQuery.data;
  const products = productsQuery.data ?? [];

  const openAdjustModal = (item: EmployeeDeliveryItemRecord) => {
    setAdjustItem(item);
    setAdjustUnit(item.displayUnitSnapshot);
    setAdjustQtyInput(
      formatBaseForUnitInput(item.scheduledQuantityBase, item.displayUnitSnapshot)
    );
    setAdjustReason('');
  };

  const handleAdjustSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!adjustItem) return;
    const parsed = parseDecimalQuantityToBase(adjustQtyInput, adjustUnit);
    if (!parsed.ok) {
      setBanner({ type: 'error', text: parsed.error });
      return;
    }
    if (adjustReason.trim().length < 2) {
      setBanner({
        type: 'error',
        text: t('employee:deliveries.feedback.adjustReasonRequired'),
      });
      return;
    }
    completeItemMutation.mutate({
      itemId: adjustItem._id,
      deliveredQuantityBase: parsed.quantityBase,
      reason: adjustReason.trim(),
      expectedVersion: adjustItem.version,
    });
  };

  const openExtraModal = (stop: EmployeeDeliveryStopRecord) => {
    setExtraModalStop(stop);
    const first = products[0];
    setExtraProductId(first?._id ?? '');
    setExtraUnit(first?.displayUnit ?? 'LITRE');
    setExtraQtyInput(
      first ? formatBaseForUnitInput(first.minimumQuantityBase, first.displayUnit) : '1'
    );
    setExtraMarkDelivered(canMarkDelivery);
    setExtraNotes('');
  };

  const handleExtraProductChange = (pid: string) => {
    setExtraProductId(pid);
    const prod = products.find((p: EmployeeProductOption) => p._id === pid);
    if (prod) {
      setExtraUnit(prod.displayUnit);
      setExtraQtyInput(
        formatBaseForUnitInput(prod.minimumQuantityBase, prod.displayUnit)
      );
    }
  };

  const handleExtraSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!extraModalStop || !extraProductId) return;
    const parsed = parseDecimalQuantityToBase(extraQtyInput, extraUnit);
    if (!parsed.ok) {
      setBanner({ type: 'error', text: parsed.error });
      return;
    }
    addExtraMutation.mutate({
      stopId: extraModalStop._id,
      productId: extraProductId,
      quantityBase: parsed.quantityBase,
      markDelivered: canMarkDelivery ? extraMarkDelivered : false,
      notes: extraNotes.trim() || null,
      expectedStopVersion: extraModalStop.version,
    });
  };

  const handleExceptionSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!exceptionModal) return;
    if (exceptionModal.mode === 'CANCEL') {
      if (exceptionReason.trim().length < 2) {
        setBanner({
          type: 'error',
          text: t('employee:deliveries.feedback.cancelReasonRequired'),
        });
        return;
      }
      cancelItemMutation.mutate({
        itemId: exceptionModal.item._id,
        reason: exceptionReason.trim(),
        exceptionCode,
        expectedVersion: exceptionModal.item.version,
      });
    } else {
      notDeliveredMutation.mutate({
        itemId: exceptionModal.item._id,
        exceptionCode,
        reason: exceptionReason.trim() || undefined,
        expectedVersion: exceptionModal.item.version,
      });
    }
  };

  const toggleSelectStop = (stopId: string) => {
    setSelectedStopIds((prev) =>
      prev.includes(stopId) ? prev.filter((id) => id !== stopId) : [...prev, stopId]
    );
  };

  const selectablePendingIds = stops
    .filter(
      (s) =>
        (s.status === 'PENDING' || s.status === 'PARTIALLY_COMPLETED') &&
        !s.hasUnresolvedRate
    )
    .map((s) => s._id);

  const toggleSelectAllPending = () => {
    if (
      selectablePendingIds.length > 0 &&
      selectablePendingIds.every((id) => selectedStopIds.includes(id))
    ) {
      setSelectedStopIds([]);
    } else {
      setSelectedStopIds(selectablePendingIds);
    }
  };

  return (
    <AppShell title={t('employee:deliveries.pageTitle')}>
      <div className="space-y-5">
        {banner && (
          <div
            role="status"
            className={`rounded-xl border px-4 py-3 text-sm flex items-center justify-between gap-3 ${
              banner.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-red-200 bg-red-50 text-red-900'
            }`}
          >
            <span>{banner.text}</span>
            <button
              type="button"
              onClick={() => setBanner(null)}
              aria-label={t('employee:deliveries.dismissNotificationAria')}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl hover:bg-black/5 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {dash && !dash.operationsAvailable && (
          <div
            role="alert"
            className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950 flex items-start gap-2.5"
          >
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
            <div>
              <p className="font-semibold">
                {t('employee:deliveries.readOnlyTitle')}
              </p>
              <p className="mt-0.5">{t('employee:deliveries.readOnlyDesc')}</p>
            </div>
          </div>
        )}

        {/* Header & Shift Control */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-mono text-xs font-semibold text-teal-700">
                {t('employee:deliveries.todayHeader', {
                  date: deliveriesQuery.data?.date ?? todayIst,
                })}
              </p>
              <h2 className="mt-0.5 text-lg font-bold text-slate-900">
                {dash?.employee.name ?? t('employee:deliveries.fallbackHeading')}
              </h2>
              {dash?.shop && (
                <p className="text-xs text-slate-600">
                  {dash.shop.shopName} ({dash.shop.shopCode})
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void invalidateAll()}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                <RefreshCw className="h-4 w-4" />
                <span>{t('employee:deliveries.refreshBtn')}</span>
              </button>
              <button
                type="button"
                disabled={!operationsAvailable || isAnySubmitting}
                onClick={() => prepareMutation.mutate()}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
              >
                <Sparkles className="h-4 w-4" />
                <span>
                  {prepareMutation.isPending
                    ? t('employee:deliveries.preparingBtn')
                    : t('employee:deliveries.prepareSheetBtn')}
                </span>
              </button>
            </div>
          </div>

          {/* Shift Segmented Toggle */}
          <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1">
            {(['ALL', 'MORNING', 'EVENING'] as const).map((shift) => (
              <button
                key={shift}
                type="button"
                onClick={() => {
                  setShiftFilter(shift);
                  setPage(1);
                }}
                className={`min-h-[44px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  shiftFilter === shift
                    ? 'bg-white text-teal-800 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {shift === 'ALL'
                  ? t('employee:dashboard.shiftAll')
                  : shift === 'MORNING'
                  ? t('employee:dashboard.shiftMorning')
                  : t('employee:dashboard.shiftEvening')}
              </button>
            ))}
          </div>

          {/* Non-Financial Progress Summary */}
          {summary && (
            <div className="space-y-3">
              {(() => {
                const handled =
                  summary.stops.delivered + summary.stops.exceptions;
                const total = summary.stops.total;
                const pct =
                  total > 0 ? Math.min(100, Math.round((handled / total) * 100)) : 0;
                return (
                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800">
                        {t('employee:deliveries.routeCompletion')}
                      </span>
                      <span className="font-mono font-semibold text-teal-800 tabular-nums">
                        {t('employee:deliveries.stopsProgress', {
                          handled,
                          total,
                          pct,
                        })}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full rounded-full bg-teal-700 transition-[width] duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })()}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-[11px] text-slate-500">
                    {t('employee:deliveries.totalStops')}
                  </p>
                  <p className="mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums">
                    {summary.stops.total}
                  </p>
                </div>
                <div className="rounded-xl bg-sky-50/70 p-3">
                  <p className="text-[11px] text-sky-800">
                    {t('employee:deliveries.pendingStops')}
                  </p>
                  <p className="mt-1 font-mono text-xl font-bold text-sky-800 tabular-nums">
                    {summary.stops.pending}
                  </p>
                </div>
                <div className="rounded-xl bg-emerald-50/70 p-3">
                  <p className="text-[11px] text-emerald-800">
                    {t('employee:deliveries.completedStops')}
                  </p>
                  <p className="mt-1 font-mono text-xl font-bold text-emerald-800 tabular-nums">
                    {summary.stops.delivered}
                  </p>
                </div>
                <div className="rounded-xl bg-amber-50/70 p-3">
                  <p className="text-[11px] text-amber-800">
                    {t('employee:deliveries.exceptionsStops')}
                  </p>
                  <p className="mt-1 font-mono text-xl font-bold text-amber-800 tabular-nums">
                    {summary.stops.exceptions}
                  </p>
                </div>
              </div>

              {summary.productTotals.length > 0 && (
                <div className="rounded-xl border border-slate-200 overflow-hidden">
                  <button
                    type="button"
                    aria-expanded={showLoadSummary}
                    onClick={() => setShowLoadSummary((prev) => !prev)}
                    className="flex w-full min-h-[44px] items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                  >
                    <span>
                      {t('employee:deliveries.loadSummaryToggle', {
                        count: summary.productTotals.length,
                      })}
                    </span>
                    {showLoadSummary ? (
                      <ChevronUp className="h-4 w-4 text-slate-500" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-slate-500" aria-hidden="true" />
                    )}
                  </button>
                  {showLoadSummary && (
                    <div className="border-t border-slate-100 p-3 space-y-2">
                      <p className="text-xs font-semibold text-slate-700">
                        {t('employee:deliveries.loadAndDeliveredTitle')}
                      </p>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {summary.productTotals.map((pt) => (
                          <div
                            key={pt.productId}
                            className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs"
                          >
                            <span className="font-medium text-slate-900">
                              {pt.productName}
                            </span>
                            <span className="font-mono font-semibold text-slate-800 tabular-nums">
                              {formatQuantityWithUnit(
                                pt.deliveredQuantityBase,
                                pt.baseUnit,
                                pt.displayUnit
                              )}{' '}
                              <span className="text-slate-400 font-normal">/</span>{' '}
                              {formatQuantityWithUnit(
                                pt.scheduledQuantityBase,
                                pt.baseUnit,
                                pt.displayUnit
                              )}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </section>

        {/* Filters */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
          {(() => {
            const pendingCount = summary?.stops.pending ?? 0;
            const completedCount = summary
              ? summary.stops.delivered + summary.stops.exceptions
              : 0;
            const totalCount = summary?.stops.total ?? 0;
            return (
              <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1">
                {(
                  [
                    {
                      value: 'PENDING',
                      label: summary
                        ? t('employee:deliveries.filterPendingCount', {
                            count: pendingCount,
                          })
                        : t('employee:deliveries.filterPending'),
                    },
                    {
                      value: 'COMPLETED',
                      label: summary
                        ? t('employee:deliveries.filterCompletedCount', {
                            count: completedCount,
                          })
                        : t('employee:deliveries.filterCompleted'),
                    },
                    {
                      value: 'ALL',
                      label: summary
                        ? t('employee:deliveries.filterAllStopsCount', {
                            count: totalCount,
                          })
                        : t('employee:deliveries.filterAllStops'),
                    },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      setStatusFilter(opt.value);
                      setPage(1);
                    }}
                    className={`min-h-[44px] rounded-lg px-2.5 py-1.5 text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                      statusFilter === opt.value
                        ? 'bg-white text-teal-800 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            );
          })()}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                enterKeyHint="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={t('employee:deliveries.searchPlaceholder')}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 pl-9 pr-11 py-2 text-base sm:text-sm focus:border-teal-700 focus:outline-none"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => setSearchInput('')}
                  aria-label={t('employee:deliveries.clearSearchAria')}
                  className="absolute right-0.5 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <select
              aria-label={t('employee:dashboard.filterRouteAria')}
              value={routeFilter}
              onChange={(e) => {
                setRouteFilter(e.target.value);
                setPage(1);
              }}
              className="min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-sm sm:text-xs font-medium bg-white"
            >
              <option value="ALL">{t('employee:dashboard.allAssignedRoutes')}</option>
              {dash?.assignedRoutes.map((r) => (
                <option key={r._id} value={r._id}>
                  {r.routeCode} · {r.routeName}
                </option>
              ))}
            </select>
          </div>

          {canBulkMark &&
            canMarkDelivery &&
            operationsAvailable &&
            selectablePendingIds.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                <label className="inline-flex min-h-[44px] items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectablePendingIds.every((id) =>
                      selectedStopIds.includes(id)
                    )}
                    onChange={toggleSelectAllPending}
                    className="h-5 w-5 rounded border-slate-300 text-teal-700"
                  />
                  <span>
                    {t('employee:deliveries.selectPendingStops', {
                      count: selectedStopIds.length,
                    })}
                  </span>
                </label>

                {selectedStopIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setBulkConfirmOpen(true)}
                    disabled={isAnySubmitting}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
                  >
                    <CheckCheck className="h-4 w-4" />
                    <span>
                      {t('employee:deliveries.bulkMarkDeliveredBtn', {
                        count: selectedStopIds.length,
                      })}
                    </span>
                  </button>
                )}
              </div>
            )}
        </section>

        {/* Stop List */}
        {deliveriesQuery.isLoading && (
          <LoadingState label={t('employee:deliveries.loadingStopsLabel')} />
        )}

        {deliveriesQuery.isError && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            {deliveriesQuery.error instanceof Error
              ? deliveriesQuery.error.message
              : t('employee:deliveries.loadDeliveriesError')}
          </div>
        )}

        {deliveriesQuery.data && stops.length === 0 && (
          <EmptyState
            title={t('employee:deliveries.emptyTitle')}
            description={
              statusFilter === 'PENDING'
                ? t('employee:deliveries.emptyPendingDesc')
                : t('employee:deliveries.emptyFilteredDesc')
            }
          />
        )}

        {stops.length > 0 && (
          <div className="space-y-4">
            {stops.map((stop) => {
              const telHref = buildTelHref(stop.customerMobileSnapshot);
              const mapHref = buildSafeMapDirectionsHref({
                latitude: stop.latitude,
                longitude: stop.longitude,
                address: stop.deliveryAddressSnapshot,
              });
              const hasPendingItems = stop.items.some(
                (it) => it.status === 'PENDING'
              );
              const isSelectable =
                canBulkMark &&
                canMarkDelivery &&
                operationsAvailable &&
                hasPendingItems &&
                !stop.hasUnresolvedRate;

              return (
                <article
                  key={stop._id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3.5"
                >
                  {/* Stop Header */}
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      {isSelectable && (
                        <input
                          type="checkbox"
                          aria-label={t('employee:deliveries.selectCustomerAria', {
                            name: stop.customerNameSnapshot,
                          })}
                          checked={selectedStopIds.includes(stop._id)}
                          onChange={() => toggleSelectStop(stop._id)}
                          className="mt-1 h-5 w-5 rounded border-slate-300 text-teal-700 cursor-pointer"
                        />
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          {stop.deliverySequence !== null && (
                            <span className="inline-flex h-6 min-w-[28px] items-center justify-center rounded-md bg-teal-50 px-1.5 font-mono text-xs font-bold text-teal-800">
                              #{stop.deliverySequence}
                            </span>
                          )}
                          <h3 className="text-base font-bold text-slate-900">
                            {stop.customerNameSnapshot}
                          </h3>
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
                            {stop.deliveryShift === 'MORNING'
                              ? t('employee:dashboard.shiftMorning')
                              : stop.deliveryShift === 'EVENING'
                              ? t('employee:dashboard.shiftEvening')
                              : t('employee:dashboard.shiftBoth')}
                          </span>
                        </div>
                        <p className="mt-0.5 font-mono text-xs text-slate-500">
                          {stop.customerCode ?? t('employee:deliveries.customerFallback')}
                          {stop.route ? ` · ${stop.route.routeName}` : ''}
                          {stop.isTemporaryCoverage && (
                            <span className="ml-1.5 font-sans font-semibold text-teal-700">
                              {t('employee:deliveries.tempRouteCoverageTag')}
                            </span>
                          )}
                        </p>
                      </div>
                    </div>

                    <StatusText status={stop.status} />
                  </div>

                  {/* Address & Instructions */}
                  <div className="space-y-2 text-xs">
                    <p className="flex items-start gap-1.5 text-slate-700">
                      <MapPin className="h-4 w-4 shrink-0 text-teal-700 mt-0.5" />
                      <span>{stop.deliveryAddressSnapshot}</span>
                    </p>
                    {stop.deliveryInstructionsSnapshot && (
                      <p className="rounded-xl border border-amber-200/80 bg-amber-50 px-3 py-2 text-amber-950">
                        {t('employee:deliveries.notePrefix')}{' '}
                        {stop.deliveryInstructionsSnapshot}
                      </p>
                    )}
                    {stop.hasUnresolvedRate && (
                      <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-red-800 font-medium">
                        {t('employee:deliveries.rateMissingAlert')}
                      </p>
                    )}
                  </div>

                  {/* Quick Call & Maps + Stop Primary Actions */}
                  <div className="flex flex-wrap items-center gap-2">
                    {telHref && (
                      <a
                        href={telHref}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                      >
                        <Phone className="h-4 w-4 text-teal-700" />
                        <span>{t('employee:deliveries.callBtn')}</span>
                      </a>
                    )}
                    {mapHref && (
                      <a
                        href={mapHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-sky-300 bg-sky-50 px-3.5 py-2 text-xs font-semibold text-sky-900"
                      >
                        <Navigation className="h-4 w-4" />
                        <span>{t('employee:deliveries.mapsBtn')}</span>
                      </a>
                    )}

                    {canViewBalance && !stop.isTemporaryCoverage && (
                      <button
                        type="button"
                        onClick={() =>
                          setBalanceCustomer({
                            customerId: stop.customerId,
                            customerName: stop.customerNameSnapshot,
                          })
                        }
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                      >
                        <Wallet className="h-4 w-4 text-sky-700" />
                        <span>{t('employee:deliveries.balanceBtn')}</span>
                      </button>
                    )}

                    {canCollectPayment && !stop.isTemporaryCoverage && (
                      <button
                        type="button"
                        disabled={isAnySubmitting}
                        onClick={() => {
                          setCollectTarget({
                            customerId: stop.customerId,
                            customerName: stop.customerNameSnapshot,
                          });
                          setCollectAmountRupees('');
                          setCollectMethod('CASH');
                          setCollectRef('');
                          setCollectNotes('');
                          setCollectOpId(crypto.randomUUID());
                          setCollectFormError(null);
                        }}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 disabled:opacity-50 cursor-pointer"
                      >
                        <Banknote className="h-4 w-4" />
                        <span>{t('employee:deliveries.collectBtn')}</span>
                      </button>
                    )}

                    {canAddExtra && operationsAvailable && (
                      <button
                        type="button"
                        disabled={isAnySubmitting}
                        onClick={() => openExtraModal(stop)}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                      >
                        <Plus className="h-4 w-4 text-teal-700" />
                        <span>{t('employee:deliveries.extraItemBtn')}</span>
                      </button>
                    )}

                    {hasPendingItems && canMarkDelivery && operationsAvailable && (
                      <button
                        type="button"
                        disabled={isAnySubmitting || Boolean(stop.hasUnresolvedRate)}
                        onClick={() => completeStopMutation.mutate(stop)}
                        className="w-full sm:w-auto sm:ml-auto inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
                      >
                        <Check className="h-4 w-4" />
                        <span>
                          {completeStopMutation.isPending
                            ? t('employee:deliveries.savingBtn')
                            : t('employee:deliveries.markDeliveredBtn')}
                        </span>
                      </button>
                    )}
                  </div>

                  {/* Delivery Items */}
                  <div className="space-y-2 border-t border-slate-100 pt-3">
                    {stop.items.map((item) => (
                      <div
                        key={item._id}
                        className="rounded-xl border border-slate-200/90 bg-slate-50/70 p-3 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-semibold text-slate-900">
                                {item.productNameSnapshot}
                              </span>
                              {item.isPlannedExtra ? (
                                <span className="rounded-md bg-teal-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-teal-900">
                                  {t('employee:deliveries.plannedExtraBadge')}
                                </span>
                              ) : (
                                item.sourceType === 'EXTRA_ORDER' && (
                                  <span className="rounded-md bg-sky-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-sky-900">
                                    {t('employee:deliveries.extraBadge')}
                                  </span>
                                )
                              )}
                            </div>
                            <p className="mt-0.5 font-mono text-xs text-slate-700 tabular-nums">
                              {item.isQuantityOverride &&
                              item.regularScheduledQuantityBase !== null &&
                              item.regularScheduledQuantityBase !== undefined ? (
                                <>
                                  <span className="text-slate-500">
                                    {t('employee:deliveries.regularQtyLabel')}{' '}
                                    {formatQuantityWithUnit(
                                      item.regularScheduledQuantityBase,
                                      item.baseUnitSnapshot,
                                      item.displayUnitSnapshot
                                    )}
                                  </span>{' '}
                                  ·{' '}
                                  <span className="font-bold text-sky-800">
                                    {t('employee:deliveries.todayQtyLabel')}{' '}
                                    {formatQuantityWithUnit(
                                      item.scheduledQuantityBase,
                                      item.baseUnitSnapshot,
                                      item.displayUnitSnapshot
                                    )}
                                  </span>
                                </>
                              ) : (
                                <>
                                  {t('employee:deliveries.scheduledQtyLabel')}{' '}
                                  <span className="font-semibold">
                                    {formatQuantityWithUnit(
                                      item.scheduledQuantityBase,
                                      item.baseUnitSnapshot,
                                      item.displayUnitSnapshot
                                    )}
                                  </span>
                                </>
                              )}
                              {item.status === 'DELIVERED' && (
                                <>
                                  {' · '}
                                  {t('employee:deliveries.deliveredQtyLabel')}{' '}
                                  <span className="font-bold text-emerald-800">
                                    {formatQuantityWithUnit(
                                      item.deliveredQuantityBase,
                                      item.baseUnitSnapshot,
                                      item.displayUnitSnapshot
                                    )}
                                  </span>
                                </>
                              )}
                            </p>
                            {item.completionReason && (
                              <p className="mt-1 text-[11px] text-slate-600">
                                {t('employee:deliveries.reasonPrefix')}{' '}
                                {item.completionReason}
                              </p>
                            )}
                            {item.rateUnavailable && (
                              <p className="mt-1 text-[11px] font-medium text-red-700">
                                {t('employee:deliveries.itemRateMissing')}
                              </p>
                            )}
                          </div>
                          <StatusText status={item.status} />
                        </div>

                        {operationsAvailable && (
                          <div className="flex flex-wrap items-center gap-2">
                            {item.status === 'PENDING' && canMarkDelivery && (
                              <button
                                type="button"
                                disabled={isAnySubmitting || item.rateUnavailable}
                                onClick={() =>
                                  completeItemMutation.mutate({
                                    itemId: item._id,
                                    expectedVersion: item.version,
                                  })
                                }
                                className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
                              >
                                <Check className="h-3.5 w-3.5" />
                                <span>{t('employee:deliveries.deliverBtn')}</span>
                              </button>
                            )}

                            {item.status === 'PENDING' &&
                              canMarkDelivery &&
                              canUpdateQty && (
                                <button
                                  type="button"
                                  disabled={isAnySubmitting || item.rateUnavailable}
                                  onClick={() => openAdjustModal(item)}
                                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                                >
                                  <Edit3 className="h-3.5 w-3.5" />
                                  <span>{t('employee:deliveries.adjustQtyBtn')}</span>
                                </button>
                              )}

                            {item.status === 'PENDING' &&
                              (canMarkDelivery || canCancel) && (
                                <button
                                  type="button"
                                  disabled={isAnySubmitting}
                                  onClick={() => {
                                    setExceptionModal({
                                      mode: 'NOT_DELIVERED',
                                      item,
                                    });
                                    setExceptionCode('CUSTOMER_UNAVAILABLE');
                                    setExceptionReason('');
                                  }}
                                  className="inline-flex min-h-[44px] items-center rounded-xl border border-red-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50 cursor-pointer"
                                >
                                  {t('employee:deliveries.notDeliveredBtn')}
                                </button>
                              )}

                            {item.status === 'PENDING' && canCancel && (
                              <button
                                type="button"
                                disabled={isAnySubmitting}
                                onClick={() => {
                                  setExceptionModal({ mode: 'CANCEL', item });
                                  setExceptionCode('CUSTOMER_REQUESTED_SKIP');
                                  setExceptionReason('');
                                }}
                                className="inline-flex min-h-[44px] items-center rounded-xl border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
                              >
                                {t('employee:deliveries.skipCancelBtn')}
                              </button>
                            )}

                            {item.canUndo && canUndoOwn && (
                              <button
                                type="button"
                                disabled={isAnySubmitting}
                                onClick={() => undoItemMutation.mutate(item)}
                                className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50 cursor-pointer"
                              >
                                <RotateCcw className="h-3.5 w-3.5" />
                                <span>{t('employee:deliveries.undoBtn')}</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </article>
              );
            })}

            {pagination && pagination.totalPages > 1 && (
              <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs">
                <span className="text-slate-600 tabular-nums">
                  {t('employee:deliveries.pageSummary', {
                    page: pagination.page,
                    totalPages: pagination.totalPages,
                    total: pagination.total,
                  })}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="min-h-[44px] rounded-xl border border-slate-300 px-3.5 py-1.5 font-semibold disabled:opacity-40 cursor-pointer"
                  >
                    {t('employee:deliveries.previous')}
                  </button>
                  <button
                    type="button"
                    disabled={page >= pagination.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="min-h-[44px] rounded-xl border border-slate-300 px-3.5 py-1.5 font-semibold disabled:opacity-40 cursor-pointer"
                  >
                    {t('employee:deliveries.next')}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Read-Only Skipped Today Summary (Operational Info Only, Non-Financial) */}
        {deliveriesQuery.data?.skippedSummary &&
          deliveriesQuery.data.skippedSummary.length > 0 && (
            <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3">
              <h3 className="text-sm font-semibold text-slate-900">
                {t('employee:deliveries.skippedTodayTitle', {
                  count: deliveriesQuery.data.skippedSummary.length,
                })}
              </h3>
              <p className="text-xs text-slate-600">
                {t('employee:deliveries.skippedTodayDesc')}
              </p>
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-slate-50/50">
                {deliveriesQuery.data.skippedSummary.map((sk, idx) => (
                  <div
                    key={`${sk.customerId}-${sk.deliveryShift}-${idx}`}
                    className="px-3.5 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">
                        <span className="font-mono text-slate-500 mr-1.5">
                          {sk.customerCode}
                        </span>
                        {sk.customerName}
                      </p>
                      <p className="text-slate-600">
                        {sk.productName} ·{' '}
                        {sk.deliveryShift === 'MORNING'
                          ? t('employee:dashboard.shiftMorning')
                          : sk.deliveryShift === 'EVENING'
                          ? t('employee:dashboard.shiftEvening')
                          : t('employee:dashboard.shiftBoth')}
                      </p>
                    </div>
                    <span className="font-medium text-amber-800">
                      {sk.operationalReason}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

        {canViewMyCollections && (
          <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  {t('employee:deliveries.myCollectedTitle')}
                </h3>
                <p className="text-xs text-slate-600">
                  {t('employee:deliveries.myCollectedSubtitle')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMyCollectedOpen((v) => !v)}
                className="min-h-[44px] rounded-xl border border-slate-300 px-3.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                {myCollectedOpen
                  ? t('employee:deliveries.hideBtn')
                  : t('employee:deliveries.viewCollectedBtn')}
              </button>
            </div>
            {myCollectedOpen && myCollectedQuery.isLoading && (
              <LoadingState label={t('employee:deliveries.loadingCollectionsLabel')} />
            )}
            {myCollectedOpen &&
              myCollectedQuery.data &&
              myCollectedQuery.data.length === 0 && (
                <p className="text-xs text-slate-500">
                  {t('employee:deliveries.noCollectionsYet')}
                </p>
              )}
            {myCollectedOpen &&
              myCollectedQuery.data &&
              myCollectedQuery.data.length > 0 && (
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                  {myCollectedQuery.data.map((p) => (
                    <div
                      key={p._id}
                      className="p-3 text-xs flex flex-wrap items-center justify-between gap-2"
                    >
                      <div>
                        <p className="font-semibold text-slate-900">
                          <span className="font-mono mr-1.5">
                            {p.paymentNumber}
                          </span>
                          {p.customer?.fullName ??
                            t('employee:deliveries.customerFallback')}
                        </p>
                        <p className="text-slate-600">
                          {p.paymentDate} · {formatPaymentMethodLabel(p.paymentMethod)}{' '}
                          ·{' '}
                          {t(`common:status.${p.paymentStatus}`, {
                            defaultValue: p.paymentStatus,
                          })}
                        </p>
                      </div>
                      <span className="font-mono font-bold text-emerald-700 tabular-nums">
                        {formatPaiseToInr(p.amountPaise)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
          </section>
        )}
      </div>

      {/* Adjust Delivered Quantity Modal */}
      {adjustItem && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="emp-adjust-title"
        >
          <form
            onSubmit={handleAdjustSubmit}
            className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200 p-5 pb-safe space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3
                id="emp-adjust-title"
                className="text-base font-semibold text-slate-900"
              >
                {t('employee:deliveries.adjustModal.title')}
              </h3>
              <button
                type="button"
                onClick={() => setAdjustItem(null)}
                aria-label={t('common:actions.close')}
                className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              {adjustItem.productNameSnapshot} ·{' '}
              {t('employee:deliveries.adjustModal.scheduledLine')}{' '}
              <span className="font-mono font-semibold">
                {formatQuantityWithUnit(
                  adjustItem.scheduledQuantityBase,
                  adjustItem.baseUnitSnapshot,
                  adjustItem.displayUnitSnapshot
                )}
              </span>
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t('employee:deliveries.adjustModal.deliveredQtyLabel')}
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  required
                  value={adjustQtyInput}
                  onChange={(e) => setAdjustQtyInput(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t('employee:deliveries.adjustModal.unitLabel')}
                </label>
                <select
                  value={adjustUnit}
                  onChange={(e) =>
                    setAdjustUnit(e.target.value as ProductDisplayUnit)
                  }
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  {getInputUnitOptions(adjustItem.baseUnitSnapshot, t).map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t('employee:deliveries.adjustModal.reasonLabel')}
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={240}
                value={adjustReason}
                onChange={(e) => setAdjustReason(e.target.value)}
                placeholder={t('employee:deliveries.adjustModal.reasonPlaceholder')}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setAdjustItem(null)}
                className="min-h-[44px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                {t('common:actions.cancel')}
              </button>
              <button
                type="submit"
                disabled={completeItemMutation.isPending}
                className="min-h-[44px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
              >
                {completeItemMutation.isPending
                  ? t('common:actions.saving')
                  : t('employee:deliveries.adjustModal.saveBtn')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Not Delivered / Cancel Modal */}
      {exceptionModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="emp-exception-title"
        >
          <form
            onSubmit={handleExceptionSubmit}
            className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200 p-5 pb-safe space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3
                id="emp-exception-title"
                className="text-base font-semibold text-slate-900"
              >
                {exceptionModal.mode === 'CANCEL'
                  ? t('employee:deliveries.exceptionModal.cancelTitle')
                  : t('employee:deliveries.exceptionModal.notDeliveredTitle')}
              </h3>
              <button
                type="button"
                onClick={() => setExceptionModal(null)}
                aria-label={t('common:actions.close')}
                className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              {exceptionModal.item.productNameSnapshot} ·{' '}
              {t('employee:deliveries.exceptionModal.scheduledPrefix')}{' '}
              {formatQuantityWithUnit(
                exceptionModal.item.scheduledQuantityBase,
                exceptionModal.item.baseUnitSnapshot,
                exceptionModal.item.displayUnitSnapshot
              )}
            </p>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t('employee:deliveries.exceptionModal.categoryLabel')}
              </label>
              <select
                value={exceptionCode}
                onChange={(e) =>
                  setExceptionCode(e.target.value as DeliveryExceptionReason)
                }
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                {EXCEPTION_CODES.map((code) => (
                  <option key={code} value={code}>
                    {t(`employee:deliveries.exceptionReasons.${code}`)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t('employee:deliveries.exceptionModal.detailsLabel')}{' '}
                {exceptionModal.mode === 'CANCEL'
                  ? '*'
                  : t('employee:deliveries.exceptionModal.detailsOptional')}
              </label>
              <input
                type="text"
                required={exceptionModal.mode === 'CANCEL'}
                minLength={exceptionModal.mode === 'CANCEL' ? 2 : undefined}
                maxLength={240}
                value={exceptionReason}
                onChange={(e) => setExceptionReason(e.target.value)}
                placeholder={t(
                  'employee:deliveries.exceptionModal.detailsPlaceholder'
                )}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setExceptionModal(null)}
                className="min-h-[44px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                {t('common:actions.back')}
              </button>
              <button
                type="submit"
                disabled={
                  notDeliveredMutation.isPending || cancelItemMutation.isPending
                }
                className="min-h-[44px] rounded-xl bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800 disabled:opacity-50 cursor-pointer"
              >
                {exceptionModal.mode === 'CANCEL'
                  ? t('employee:deliveries.exceptionModal.confirmCancel')
                  : t('employee:deliveries.exceptionModal.confirmNotDelivered')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Extra Order Modal (Strictly Non-Financial) */}
      {extraModalStop && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="emp-extra-title"
        >
          <form
            onSubmit={handleExtraSubmit}
            className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200 p-5 pb-safe space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3
                id="emp-extra-title"
                className="text-base font-semibold text-slate-900"
              >
                {t('employee:deliveries.extraModal.title', {
                  name: extraModalStop.customerNameSnapshot,
                })}
              </h3>
              <button
                type="button"
                onClick={() => setExtraModalStop(null)}
                aria-label={t('common:actions.close')}
                className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              {t('employee:deliveries.extraModal.subtitle')}
            </p>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t('employee:deliveries.extraModal.productLabel')}
              </label>
              <select
                required
                value={extraProductId}
                onChange={(e) => handleExtraProductChange(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="">
                  {t('employee:deliveries.extraModal.selectProductOption')}
                </option>
                {products.map((p: EmployeeProductOption) => (
                  <option key={p._id} value={p._id}>
                    {p.name} ({p.productCode})
                  </option>
                ))}
              </select>
            </div>
            {(() => {
              const selectedProd = products.find(
                (p: EmployeeProductOption) => p._id === extraProductId
              );
              const baseUnit = selectedProd?.baseUnit ?? 'ML';
              return (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {t('employee:deliveries.extraModal.quantityLabel')}
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      required
                      value={extraQtyInput}
                      onChange={(e) => setExtraQtyInput(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {t('employee:deliveries.extraModal.unitLabel')}
                    </label>
                    <select
                      value={extraUnit}
                      onChange={(e) =>
                        setExtraUnit(e.target.value as ProductDisplayUnit)
                      }
                      className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                    >
                      {getInputUnitOptions(baseUnit, t).map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              );
            })()}
            {canMarkDelivery && (
              <label className="flex min-h-[40px] items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={extraMarkDelivered}
                  onChange={(e) => setExtraMarkDelivered(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-teal-700"
                />
                <span>{t('employee:deliveries.extraModal.markDeliveredNow')}</span>
              </label>
            )}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t('employee:deliveries.extraModal.notesLabel')}
              </label>
              <input
                type="text"
                maxLength={300}
                value={extraNotes}
                onChange={(e) => setExtraNotes(e.target.value)}
                placeholder={t('employee:deliveries.extraModal.notesPlaceholder')}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setExtraModalStop(null)}
                className="min-h-[44px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                {t('common:actions.cancel')}
              </button>
              <button
                type="submit"
                disabled={addExtraMutation.isPending || !extraProductId}
                className="min-h-[44px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
              >
                {addExtraMutation.isPending
                  ? t('employee:deliveries.extraModal.addingBtn')
                  : t('employee:deliveries.extraModal.submitBtn')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Bulk Complete Confirmation Modal */}
      {bulkConfirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="emp-bulk-title"
        >
          <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200 p-5 pb-safe space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Truck className="h-5 w-5 text-teal-700" />
                <h3
                  id="emp-bulk-title"
                  className="text-base font-semibold text-slate-900"
                >
                  {t('employee:deliveries.bulkModal.title')}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setBulkConfirmOpen(false)}
                aria-label={t('common:actions.close')}
                className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs text-slate-700">
              {t('employee:deliveries.bulkModal.bodyPrefix')}{' '}
              <span className="font-mono font-bold">
                {selectedStopIds.length}
              </span>{' '}
              {t('employee:deliveries.bulkModal.bodySuffix')}
            </p>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t('employee:deliveries.bulkModal.noteLabel')}
              </label>
              <input
                type="text"
                maxLength={300}
                value={bulkNotes}
                onChange={(e) => setBulkNotes(e.target.value)}
                placeholder={t('employee:deliveries.bulkModal.notePlaceholder')}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setBulkConfirmOpen(false)}
                className="min-h-[44px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                {t('common:actions.cancel')}
              </button>
              <button
                type="button"
                disabled={bulkCompleteMutation.isPending}
                onClick={() =>
                  bulkCompleteMutation.mutate({
                    stopIds: selectedStopIds,
                    notes: bulkNotes.trim() || null,
                  })
                }
                className="min-h-[44px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
              >
                {bulkCompleteMutation.isPending
                  ? t('employee:deliveries.bulkModal.completingBtn')
                  : t('employee:deliveries.bulkModal.confirmBtn')}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Customer Balance Modal (Strictly Balance Summary Only) */}
      {balanceCustomer && canViewBalance && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200 p-5 pb-safe space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">
                {t('employee:deliveries.balanceModal.title', {
                  name: balanceCustomer.customerName,
                })}
              </h3>
              <button
                type="button"
                onClick={() => setBalanceCustomer(null)}
                aria-label={t('common:actions.close')}
                className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {customerBalanceQuery.isLoading && (
              <LoadingState
                label={t('employee:deliveries.balanceModal.checkingLabel')}
              />
            )}
            {customerBalanceQuery.isError && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                {customerBalanceQuery.error instanceof Error
                  ? customerBalanceQuery.error.message
                  : t('employee:deliveries.balanceModal.fetchError')}
              </div>
            )}
            {customerBalanceQuery.data && (() => {
              const bal = customerBalanceQuery.data.balance;
              const signed = formatSignedPaiseAccountLabel(bal.netBalancePaise);
              return (
                <div className="space-y-3 text-xs">
                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-slate-500">
                      {t('employee:deliveries.balanceModal.netAccountBalance')}
                    </p>
                    <p
                      className={`mt-1 font-mono text-xl font-bold tabular-nums ${
                        signed.tone === 'due'
                          ? 'text-red-700'
                          : signed.tone === 'advance'
                          ? 'text-emerald-700'
                          : 'text-slate-900'
                      }`}
                    >
                      {signed.text}
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="rounded-xl border border-slate-200 p-3">
                      <p className="text-slate-500">
                        {t('employee:deliveries.balanceModal.openBillsDue')}
                      </p>
                      <p className="mt-1 font-mono font-semibold tabular-nums">
                        {formatPaiseToInr(bal.outstandingInvoicesPaise)}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 p-3">
                      <p className="text-slate-500">
                        {t('employee:deliveries.balanceModal.openingDues')}
                      </p>
                      <p className="mt-1 font-mono font-semibold tabular-nums">
                        {formatPaiseToInr(bal.openingDuesRemainingPaise)}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* Collect Payment Modal */}
      {collectTarget && canCollectPayment && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              setCollectFormError(null);
              const parsed = parseNonNegativeRupeesToPaise(collectAmountRupees);
              if (!parsed.ok || parsed.paise < 1) {
                setCollectFormError(
                  parsed.ok
                    ? t('employee:deliveries.feedback.paymentGreaterZero')
                    : parsed.error
                );
                return;
              }
              if (collectMethod === 'CHEQUE' && !collectRef.trim()) {
                setCollectFormError(
                  t('employee:deliveries.feedback.chequeRefRequired')
                );
                return;
              }
              collectPaymentMutation.mutate({
                customerId: collectTarget.customerId,
                amountPaise: parsed.paise,
                paymentMethod: collectMethod,
                referenceNumber: collectRef.trim() || null,
                notes: collectNotes.trim() || null,
                operationId: collectOpId,
              });
            }}
            className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200 p-5 pb-safe space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">
                {t('employee:deliveries.collectModal.title', {
                  name: collectTarget.customerName,
                })}
              </h3>
              <button
                type="button"
                onClick={() => setCollectTarget(null)}
                aria-label={t('common:actions.close')}
                className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {collectFormError && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                {collectFormError}
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t('employee:deliveries.collectModal.amountLabel')}
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  required
                  value={collectAmountRupees}
                  onChange={(e) => setCollectAmountRupees(e.target.value)}
                  placeholder={t(
                    'employee:deliveries.collectModal.amountPlaceholder'
                  )}
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t('employee:deliveries.collectModal.modeLabel')}
                </label>
                <select
                  value={collectMethod}
                  onChange={(e) =>
                    setCollectMethod(e.target.value as PaymentMethod)
                  }
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm bg-white"
                >
                  <option value="CASH">{t('common:paymentMethods.CASH')}</option>
                  <option value="UPI">{t('common:paymentMethods.UPI')}</option>
                  <option value="BANK_TRANSFER">
                    {t('common:paymentMethods.BANK_TRANSFER')}
                  </option>
                  <option value="CHEQUE">
                    {t('employee:deliveries.collectModal.chequeOption')}
                  </option>
                  <option value="OTHER">{t('common:paymentMethods.OTHER')}</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {collectMethod === 'CHEQUE'
                  ? t('employee:deliveries.collectModal.chequeRefLabel')
                  : t('employee:deliveries.collectModal.upiRefLabel')}
              </label>
              <input
                type="text"
                required={collectMethod === 'CHEQUE'}
                maxLength={120}
                value={collectRef}
                onChange={(e) => setCollectRef(e.target.value)}
                placeholder={
                  collectMethod === 'CHEQUE'
                    ? t('employee:deliveries.collectModal.chequeRefPlaceholder')
                    : t('employee:deliveries.collectModal.upiRefPlaceholder')
                }
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm"
              />
              {collectMethod === 'CHEQUE' && (
                <p className="mt-1 text-[11px] text-amber-800">
                  {t('employee:deliveries.collectModal.chequeHint')}
                </p>
              )}
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t('employee:deliveries.collectModal.notesLabel')}
              </label>
              <input
                type="text"
                maxLength={240}
                value={collectNotes}
                onChange={(e) => setCollectNotes(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCollectTarget(null)}
                className="min-h-[44px] rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                {t('common:actions.cancel')}
              </button>
              <button
                type="submit"
                disabled={collectPaymentMutation.isPending}
                className="min-h-[44px] rounded-xl bg-teal-700 px-4 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
              >
                {collectPaymentMutation.isPending
                  ? t('common:actions.saving')
                  : t('employee:deliveries.collectModal.recordPaymentBtn')}
              </button>
            </div>
          </form>
        </div>
      )}
    </AppShell>
  );
}
