import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Banknote,
  Check,
  CheckCheck,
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

const EXCEPTION_LABELS: Record<DeliveryExceptionReason, string> = {
  CUSTOMER_UNAVAILABLE: 'Customer unavailable / door locked',
  CUSTOMER_REQUESTED_SKIP: 'Customer requested skip',
  CUSTOMER_ON_VACATION: 'Customer on vacation',
  SHOP_CLOSED: 'Shop closed / holiday',
  ADDRESS_UNREACHABLE: 'Address unreachable / blocked',
  PRODUCT_UNAVAILABLE: 'Product out of stock',
  DELIVERY_FAILED: 'Delivery failed on route',
  OTHER: 'Other reason',
};

function getInputUnitOptions(
  baseUnit: ProductBaseUnit
): Array<{ value: ProductDisplayUnit; label: string }> {
  if (baseUnit === 'ML') {
    return [
      { value: 'LITRE', label: 'Litres (L)' },
      { value: 'ML', label: 'Millilitres (ml)' },
    ];
  }
  if (baseUnit === 'GRAM') {
    return [
      { value: 'KG', label: 'Kilograms (kg)' },
      { value: 'GRAM', label: 'Grams (g)' },
    ];
  }
  if (baseUnit === 'PIECE') return [{ value: 'PIECE', label: 'Pieces' }];
  return [{ value: 'PACKET', label: 'Packets' }];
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
  const queryClient = useQueryClient();
  const todayIst = getTodayIstIsoDate();

  const [shiftFilter, setShiftFilter] = useState<'ALL' | SubscriptionDeliveryShift>('ALL');
  const [statusFilter, setStatusFilter] = useState<'PENDING' | 'COMPLETED' | 'ALL'>(
    'PENDING'
  );
  const [routeFilter, setRouteFilter] = useState<string>('ALL');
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
        text: `Payment ${res.payment.paymentNumber} (${formatPaiseToInr(res.payment.amountPaise)}) recorded.`,
      });
      await invalidateAll();
    },
    onError: (err) => {
      setCollectFormError(
        err instanceof ApiClientError ? err.message : 'Unable to collect payment.'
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
        text: `Sheet ready: ${res.createdStopsCount} new stop(s) prepared (${res.existingItemsSkippedCount} already present).`,
      });
      await invalidateAll();
    },
    onError: (err) => handleMutationError(err, 'Unable to prepare today sheet.'),
  });

  const completeStopMutation = useMutation({
    mutationFn: (stop: EmployeeDeliveryStopRecord) =>
      deliveryApi.completeEmployeeStop(stop._id, {
        expectedVersion: stop.version,
      }),
    onSuccess: async () => {
      setBanner({ type: 'success', text: 'Stop marked delivered.' });
      await invalidateAll();
    },
    onError: (err) => handleMutationError(err, 'Unable to mark stop delivered.'),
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
      setBanner({ type: 'success', text: 'Item delivery updated.' });
      await invalidateAll();
    },
    onError: (err) => handleMutationError(err, 'Unable to mark item delivered.'),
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
      setBanner({ type: 'success', text: 'Item marked not delivered.' });
      await invalidateAll();
    },
    onError: (err) => handleMutationError(err, 'Unable to update item.'),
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
      setBanner({ type: 'success', text: 'Item skipped/cancelled for today.' });
      await invalidateAll();
    },
    onError: (err) => handleMutationError(err, 'Unable to cancel delivery item.'),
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
      setBanner({ type: 'success', text: 'Extra item added to stop.' });
      await invalidateAll();
    },
    onError: (err) => handleMutationError(err, 'Unable to add extra item.'),
  });

  const undoItemMutation = useMutation({
    mutationFn: (item: EmployeeDeliveryItemRecord) =>
      deliveryApi.undoEmployeeItem(item._id, {
        expectedVersion: item.version,
      }),
    onSuccess: async () => {
      setBanner({ type: 'success', text: 'Item reverted to pending.' });
      await invalidateAll();
    },
    onError: (err) => handleMutationError(err, 'Unable to undo delivery.'),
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
        text: `Bulk completed ${res.completedStopsCount} stop(s) (${res.completedItemsCount} items).`,
      });
      await invalidateAll();
    },
    onError: (err) => handleMutationError(err, 'Unable to bulk complete stops.'),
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
        text: 'Enter a short reason for changing delivered quantity.',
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
        setBanner({ type: 'error', text: 'Please enter a cancellation reason.' });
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
    <AppShell title="Daily Delivery Sheet">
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
              aria-label="Dismiss notification"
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
              <p className="font-semibold">Read-Only Mode</p>
              <p className="mt-0.5">
                Shop subscription is currently restricted. You can view your
                delivery sheet, but updates are disabled until renewed by the shop
                owner.
              </p>
            </div>
          </div>
        )}

        {/* Header & Shift Control */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-mono text-xs font-semibold text-teal-700">
                TODAY · {deliveriesQuery.data?.date ?? todayIst}
              </p>
              <h2 className="mt-0.5 text-lg font-bold text-slate-900">
                {dash?.employee.name ?? 'My Route Sheet'}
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
                <span>Refresh</span>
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
                    ? 'Preparing...'
                    : "Prepare Today's Sheet"}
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
                  ? 'All Shifts'
                  : shift === 'MORNING'
                  ? 'Morning'
                  : 'Evening'}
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
                        Route Completion
                      </span>
                      <span className="font-mono font-semibold text-teal-800 tabular-nums">
                        {handled} / {total} stops ({pct}%)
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
                  <p className="text-[11px] text-slate-500">Total Stops</p>
                  <p className="mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums">
                    {summary.stops.total}
                  </p>
                </div>
                <div className="rounded-xl bg-sky-50/70 p-3">
                  <p className="text-[11px] text-sky-800">Pending Stops</p>
                  <p className="mt-1 font-mono text-xl font-bold text-sky-800 tabular-nums">
                    {summary.stops.pending}
                  </p>
                </div>
                <div className="rounded-xl bg-emerald-50/70 p-3">
                  <p className="text-[11px] text-emerald-800">Completed</p>
                  <p className="mt-1 font-mono text-xl font-bold text-emerald-800 tabular-nums">
                    {summary.stops.delivered}
                  </p>
                </div>
                <div className="rounded-xl bg-amber-50/70 p-3">
                  <p className="text-[11px] text-amber-800">Exceptions</p>
                  <p className="mt-1 font-mono text-xl font-bold text-amber-800 tabular-nums">
                    {summary.stops.exceptions}
                  </p>
                </div>
              </div>

              {summary.productTotals.length > 0 && (
                <div className="rounded-xl border border-slate-200 p-3 space-y-2">
                  <p className="text-xs font-semibold text-slate-700">
                    Load & Delivered Quantities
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
        </section>

        {/* Filters */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
          <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1">
            {(
              [
                { value: 'PENDING', label: 'Pending' },
                { value: 'COMPLETED', label: 'Completed' },
                { value: 'ALL', label: 'All Stops' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  setStatusFilter(opt.value);
                  setPage(1);
                }}
                className={`min-h-[44px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  statusFilter === opt.value
                    ? 'bg-white text-teal-800 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                enterKeyHint="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search customer, code, mobile, address..."
                className="w-full min-h-[44px] rounded-xl border border-slate-300 pl-9 pr-11 py-2 text-base sm:text-sm focus:border-teal-700 focus:outline-none"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => setSearchInput('')}
                  aria-label="Clear customer search"
                  className="absolute right-0.5 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <select
              aria-label="Filter by route"
              value={routeFilter}
              onChange={(e) => {
                setRouteFilter(e.target.value);
                setPage(1);
              }}
              className="min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-sm sm:text-xs font-medium bg-white"
            >
              <option value="ALL">All Assigned Routes</option>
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
                    Select pending stops ({selectedStopIds.length} selected)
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
                    <span>Bulk Mark Delivered ({selectedStopIds.length})</span>
                  </button>
                )}
              </div>
            )}
        </section>

        {/* Stop List */}
        {deliveriesQuery.isLoading && (
          <LoadingState label="Loading your daily stops" />
        )}

        {deliveriesQuery.isError && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            {deliveriesQuery.error instanceof Error
              ? deliveriesQuery.error.message
              : 'Unable to load deliveries.'}
          </div>
        )}

        {deliveriesQuery.data && stops.length === 0 && (
          <EmptyState
            title="No delivery stops shown"
            description={
              statusFilter === 'PENDING'
                ? 'Tap "Prepare Today\'s Sheet" to load today\'s scheduled stops, or switch to "All Stops".'
                : 'No delivery stops match your current filter.'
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
                          aria-label={`Select ${stop.customerNameSnapshot}`}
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
                            {stop.deliveryShift}
                          </span>
                        </div>
                        <p className="mt-0.5 font-mono text-xs text-slate-500">
                          {stop.customerCode ?? 'Customer'}
                          {stop.route ? ` · ${stop.route.routeName}` : ''}
                          {stop.isTemporaryCoverage && (
                            <span className="ml-1.5 font-sans font-semibold text-teal-700">
                              · Temporary route coverage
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
                        Note: {stop.deliveryInstructionsSnapshot}
                      </p>
                    )}
                    {stop.hasUnresolvedRate && (
                      <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-red-800 font-medium">
                        Product rate missing — ask shop owner to configure rate
                        before marking delivered.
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
                        <span>Call</span>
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
                        <span>Maps</span>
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
                        <span>Balance</span>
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
                        <span>Collect</span>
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
                        <span>Extra Item</span>
                      </button>
                    )}

                    {hasPendingItems && canMarkDelivery && operationsAvailable && (
                      <button
                        type="button"
                        disabled={isAnySubmitting || Boolean(stop.hasUnresolvedRate)}
                        onClick={() => completeStopMutation.mutate(stop)}
                        className="ml-auto inline-flex min-h-[46px] items-center gap-1.5 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
                      >
                        <Check className="h-4 w-4" />
                        <span>
                          {completeStopMutation.isPending
                            ? 'Saving...'
                            : 'Mark Delivered'}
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
                                  Planned Extra
                                </span>
                              ) : (
                                item.sourceType === 'EXTRA_ORDER' && (
                                  <span className="rounded-md bg-sky-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-sky-900">
                                    Extra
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
                                    Regular{' '}
                                    {formatQuantityWithUnit(
                                      item.regularScheduledQuantityBase,
                                      item.baseUnitSnapshot,
                                      item.displayUnitSnapshot
                                    )}
                                  </span>{' '}
                                  ·{' '}
                                  <span className="font-bold text-sky-800">
                                    Today{' '}
                                    {formatQuantityWithUnit(
                                      item.scheduledQuantityBase,
                                      item.baseUnitSnapshot,
                                      item.displayUnitSnapshot
                                    )}
                                  </span>
                                </>
                              ) : (
                                <>
                                  Scheduled:{' '}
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
                                  {' · '}Delivered:{' '}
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
                                Reason: {item.completionReason}
                              </p>
                            )}
                            {item.rateUnavailable && (
                              <p className="mt-1 text-[11px] font-medium text-red-700">
                                Rate missing — owner update required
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
                                <span>Deliver</span>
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
                                  <span>Adjust Qty</span>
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
                                  Not Delivered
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
                                Skip / Cancel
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
                                <span>Undo</span>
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
                  Page {pagination.page} of {pagination.totalPages} ({pagination.total}{' '}
                  stops)
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="min-h-[44px] rounded-xl border border-slate-300 px-3.5 py-1.5 font-semibold disabled:opacity-40 cursor-pointer"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={page >= pagination.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="min-h-[44px] rounded-xl border border-slate-300 px-3.5 py-1.5 font-semibold disabled:opacity-40 cursor-pointer"
                  >
                    Next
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
                Skipped Today ({deliveriesQuery.data.skippedSummary.length})
              </h3>
              <p className="text-xs text-slate-600">
                Scheduled skips, vacations, or holidays for today&apos;s route (no action required).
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
                        {sk.productName} · {sk.deliveryShift}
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
                  My Collected Payments
                </h3>
                <p className="text-xs text-slate-600">
                  Receipts collected by you from assigned customers.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMyCollectedOpen((v) => !v)}
                className="min-h-[44px] rounded-xl border border-slate-300 px-3.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                {myCollectedOpen ? 'Hide' : 'View Collected'}
              </button>
            </div>
            {myCollectedOpen && myCollectedQuery.isLoading && (
              <LoadingState label="Loading your collections" />
            )}
            {myCollectedOpen &&
              myCollectedQuery.data &&
              myCollectedQuery.data.length === 0 && (
                <p className="text-xs text-slate-500">
                  No customer payments collected by you yet.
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
                          {p.customer?.fullName ?? 'Customer'}
                        </p>
                        <p className="text-slate-600">
                          {p.paymentDate} · {formatPaymentMethodLabel(p.paymentMethod)} ·{' '}
                          {p.paymentStatus}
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
                Adjust Delivered Quantity
              </h3>
              <button
                type="button"
                onClick={() => setAdjustItem(null)}
                aria-label="Close"
                className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              {adjustItem.productNameSnapshot} · Scheduled{' '}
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
                  Delivered Qty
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
                  Unit
                </label>
                <select
                  value={adjustUnit}
                  onChange={(e) =>
                    setAdjustUnit(e.target.value as ProductDisplayUnit)
                  }
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  {getInputUnitOptions(adjustItem.baseUnitSnapshot).map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Reason *
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={240}
                value={adjustReason}
                onChange={(e) => setAdjustReason(e.target.value)}
                placeholder="e.g., Customer asked for extra half litre today"
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setAdjustItem(null)}
                className="min-h-[44px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={completeItemMutation.isPending}
                className="min-h-[44px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
              >
                {completeItemMutation.isPending ? 'Saving...' : 'Save Delivered Qty'}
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
                  ? 'Skip / Cancel Item for Today'
                  : 'Mark Item Not Delivered'}
              </h3>
              <button
                type="button"
                onClick={() => setExceptionModal(null)}
                aria-label="Close"
                className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              {exceptionModal.item.productNameSnapshot} · Scheduled{' '}
              {formatQuantityWithUnit(
                exceptionModal.item.scheduledQuantityBase,
                exceptionModal.item.baseUnitSnapshot,
                exceptionModal.item.displayUnitSnapshot
              )}
            </p>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Reason Category
              </label>
              <select
                value={exceptionCode}
                onChange={(e) =>
                  setExceptionCode(e.target.value as DeliveryExceptionReason)
                }
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                {(Object.keys(EXCEPTION_LABELS) as DeliveryExceptionReason[]).map(
                  (code) => (
                    <option key={code} value={code}>
                      {EXCEPTION_LABELS[code]}
                    </option>
                  )
                )}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Details {exceptionModal.mode === 'CANCEL' ? '*' : '(optional)'}
              </label>
              <input
                type="text"
                required={exceptionModal.mode === 'CANCEL'}
                minLength={exceptionModal.mode === 'CANCEL' ? 2 : undefined}
                maxLength={240}
                value={exceptionReason}
                onChange={(e) => setExceptionReason(e.target.value)}
                placeholder="e.g., Customer out of town today"
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setExceptionModal(null)}
                className="min-h-[44px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={
                  notDeliveredMutation.isPending || cancelItemMutation.isPending
                }
                className="min-h-[44px] rounded-xl bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800 disabled:opacity-50 cursor-pointer"
              >
                {exceptionModal.mode === 'CANCEL'
                  ? 'Confirm Skip/Cancel'
                  : 'Confirm Not Delivered'}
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
                Add Extra Item — {extraModalStop.customerNameSnapshot}
              </h3>
              <button
                type="button"
                onClick={() => setExtraModalStop(null)}
                aria-label="Close"
                className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Adds a one-time extra item for today only without changing recurring
              subscriptions.
            </p>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Product
              </label>
              <select
                required
                value={extraProductId}
                onChange={(e) => handleExtraProductChange(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="">Select product...</option>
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
                      Quantity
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
                      Unit
                    </label>
                    <select
                      value={extraUnit}
                      onChange={(e) =>
                        setExtraUnit(e.target.value as ProductDisplayUnit)
                      }
                      className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                    >
                      {getInputUnitOptions(baseUnit).map((opt) => (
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
                <span>Mark as delivered immediately</span>
              </label>
            )}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Notes (optional)
              </label>
              <input
                type="text"
                maxLength={300}
                value={extraNotes}
                onChange={(e) => setExtraNotes(e.target.value)}
                placeholder="e.g., Extra paneer requested at door"
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setExtraModalStop(null)}
                className="min-h-[44px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={addExtraMutation.isPending || !extraProductId}
                className="min-h-[44px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
              >
                {addExtraMutation.isPending ? 'Adding...' : 'Add Extra Item'}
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
                  Confirm Bulk Mark Delivered
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setBulkConfirmOpen(false)}
                aria-label="Close"
                className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs text-slate-700">
              You are about to mark all pending items across{' '}
              <span className="font-mono font-bold">
                {selectedStopIds.length}
              </span>{' '}
              selected stop(s) as delivered with their scheduled quantities.
            </p>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Optional Note
              </label>
              <input
                type="text"
                maxLength={300}
                value={bulkNotes}
                onChange={(e) => setBulkNotes(e.target.value)}
                placeholder="e.g., Morning route completed"
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setBulkConfirmOpen(false)}
                className="min-h-[44px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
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
                  ? 'Completing...'
                  : 'Confirm Bulk Complete'}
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
                Customer Balance — {balanceCustomer.customerName}
              </h3>
              <button
                type="button"
                onClick={() => setBalanceCustomer(null)}
                aria-label="Close"
                className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {customerBalanceQuery.isLoading && (
              <LoadingState label="Checking customer balance" />
            )}
            {customerBalanceQuery.isError && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                {customerBalanceQuery.error instanceof Error
                  ? customerBalanceQuery.error.message
                  : 'Unable to fetch customer balance.'}
              </div>
            )}
            {customerBalanceQuery.data && (() => {
              const bal = customerBalanceQuery.data.balance;
              const signed = formatSignedPaiseAccountLabel(bal.netBalancePaise);
              return (
                <div className="space-y-3 text-xs">
                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-slate-500">Net Account Balance</p>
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
                      <p className="text-slate-500">Open Bills Due</p>
                      <p className="mt-1 font-mono font-semibold tabular-nums">
                        {formatPaiseToInr(bal.outstandingInvoicesPaise)}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 p-3">
                      <p className="text-slate-500">Opening Dues</p>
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
                    ? 'Payment amount must be greater than ₹0.'
                    : parsed.error
                );
                return;
              }
              if (collectMethod === 'CHEQUE' && !collectRef.trim()) {
                setCollectFormError(
                  'Cheque number / bank reference is required for CHEQUE payments.'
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
                Collect Payment — {collectTarget.customerName}
              </h3>
              <button
                type="button"
                onClick={() => setCollectTarget(null)}
                aria-label="Close"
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
                  Amount (₹) *
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  required
                  value={collectAmountRupees}
                  onChange={(e) => setCollectAmountRupees(e.target.value)}
                  placeholder="e.g. 500"
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Mode *
                </label>
                <select
                  value={collectMethod}
                  onChange={(e) =>
                    setCollectMethod(e.target.value as PaymentMethod)
                  }
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm bg-white"
                >
                  <option value="CASH">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="BANK_TRANSFER">Bank Transfer</option>
                  <option value="CHEQUE">Cheque (Cleared)</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {collectMethod === 'CHEQUE'
                  ? 'Cleared Cheque Number / Bank Reference *'
                  : 'Reference / UPI Ref (optional)'}
              </label>
              <input
                type="text"
                required={collectMethod === 'CHEQUE'}
                maxLength={120}
                value={collectRef}
                onChange={(e) => setCollectRef(e.target.value)}
                placeholder={
                  collectMethod === 'CHEQUE'
                    ? 'Enter cleared cheque number & bank...'
                    : 'e.g. UPI transaction ref'
                }
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm"
              />
              {collectMethod === 'CHEQUE' && (
                <p className="mt-1 text-[11px] text-amber-800">
                  Cleared-cheque-only: record cheque payments only after bank clearance.
                </p>
              )}
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Notes (optional)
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
                Cancel
              </button>
              <button
                type="submit"
                disabled={collectPaymentMutation.isPending}
                className="min-h-[44px] rounded-xl bg-teal-700 px-4 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
              >
                {collectPaymentMutation.isPending
                  ? 'Saving...'
                  : 'Record Payment'}
              </button>
            </div>
          </form>
        </div>
      )}
    </AppShell>
  );
}
