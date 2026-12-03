import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Check,
  CheckCheck,
  Edit3,
  History,
  MapPin,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Truck,
  UserCheck,
  X,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../../components/EmptyState';
import { LoadingState } from '../../components/LoadingState';
import { StatusText } from '../../components/StatusText';
import { useAuth } from '../../hooks/useAuth';
import { AppShell } from '../../layouts/AppShell';
import { ApiClientError } from '../../services/apiClient';
import { deliveryApi } from '../../services/deliveryApi';
import { productApi } from '../../services/productApi';
import { routeApi } from '../../services/routeApi';
import { shopEmployeeApi } from '../../services/shopEmployeeApi';
import type {
  DeliveryExceptionReason,
  DeliveryItemStatus,
  ProductBaseUnit,
  ProductDisplayUnit,
  ShopDeliveryItemRecord,
  ShopDeliveryStopRecord,
  SubscriptionDeliveryShift,
} from '../../types/api';
import {
  buildTelHref,
  formatCancellationSourceLabel,
  formatIstDate,
  formatPaiseToInr,
  formatQuantityWithUnit,
  getTodayIstIsoDate,
  parseDecimalQuantityToBase,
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

export function DeliveriesPage() {
  const { subscriptionState } = useAuth();
  const isReadOnly = subscriptionState?.isReadOnly ?? false;
  const queryClient = useQueryClient();
  const todayIst = getTodayIstIsoDate();

  const [selectedDate, setSelectedDate] = useState(todayIst);
  const [shiftFilter, setShiftFilter] = useState<'ALL' | SubscriptionDeliveryShift>('ALL');
  const [employeeFilter, setEmployeeFilter] = useState<string>('ALL');
  const [routeFilter, setRouteFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);

  const [selectedStopIds, setSelectedStopIds] = useState<string[]>([]);
  const [banner, setBanner] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Modals state
  const [historicalConfirmOpen, setHistoricalConfirmOpen] = useState(false);
  const [historicalReason, setHistoricalReason] = useState('');

  const [bulkCompleteConfirmOpen, setBulkCompleteConfirmOpen] = useState(false);
  const [bulkNotes, setBulkNotes] = useState('');

  const [reassignModal, setReassignModal] = useState<{
    stopIds: string[];
    title: string;
    currentEmployeeId: string;
  } | null>(null);
  const [reassignEmpId, setReassignEmpId] = useState<string>('');
  const [reassignReason, setReassignReason] = useState<string>('');

  const [extraModalStop, setExtraModalStop] = useState<ShopDeliveryStopRecord | null>(null);
  const [extraProductId, setExtraProductId] = useState('');
  const [extraUnit, setExtraUnit] = useState<ProductDisplayUnit>('LITRE');
  const [extraQtyInput, setExtraQtyInput] = useState('1');
  const [extraMarkDelivered, setExtraMarkDelivered] = useState(true);
  const [extraNotes, setExtraNotes] = useState('');

  const [adjustItem, setAdjustItem] = useState<ShopDeliveryItemRecord | null>(null);
  const [adjustUnit, setAdjustUnit] = useState<ProductDisplayUnit>('LITRE');
  const [adjustQtyInput, setAdjustQtyInput] = useState('1');
  const [adjustReason, setAdjustReason] = useState('');

  const [exceptionModal, setExceptionModal] = useState<{
    mode: 'NOT_DELIVERED' | 'CANCEL';
    item: ShopDeliveryItemRecord;
  } | null>(null);
  const [exceptionCode, setExceptionCode] = useState<DeliveryExceptionReason>('CUSTOMER_UNAVAILABLE');
  const [exceptionReason, setExceptionReason] = useState('');

  const [correctItem, setCorrectItem] = useState<ShopDeliveryItemRecord | null>(null);
  const [correctStatus, setCorrectStatus] = useState<DeliveryItemStatus>('DELIVERED');
  const [correctUnit, setCorrectUnit] = useState<ProductDisplayUnit>('LITRE');
  const [correctQtyInput, setCorrectQtyInput] = useState('1');
  const [correctExceptionCode, setCorrectExceptionCode] =
    useState<DeliveryExceptionReason>('CUSTOMER_UNAVAILABLE');
  const [correctReason, setCorrectReason] = useState('');

  const [historyStopId, setHistoryStopId] = useState<string | null>(null);

  useEffect(() => {
    const t = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 250);
    return () => window.clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    setSelectedStopIds([]);
  }, [selectedDate, shiftFilter, employeeFilter, routeFilter, statusFilter, page]);

  const deliveriesQuery = useQuery({
    queryKey: [
      'shop-deliveries',
      selectedDate,
      shiftFilter,
      employeeFilter,
      routeFilter,
      statusFilter,
      debouncedSearch,
      page,
    ],
    queryFn: () =>
      deliveryApi.listShopDeliveries({
        date: selectedDate,
        shift: shiftFilter,
        employeeId: employeeFilter,
        routeId: routeFilter,
        status: statusFilter,
        search: debouncedSearch || undefined,
        page,
        limit: 40,
      }),
    enabled: /^\d{4}-\d{2}-\d{2}$/.test(selectedDate),
  });

  const summaryQuery = useQuery({
    queryKey: ['shop-deliveries-summary', selectedDate, shiftFilter],
    queryFn: () =>
      deliveryApi.getShopDeliverySummary({
        date: selectedDate,
        shift: shiftFilter,
      }),
    enabled: /^\d{4}-\d{2}-\d{2}$/.test(selectedDate),
  });

  const employeesQuery = useQuery({
    queryKey: ['shop-employees', 'ALL', 'delivery-sheet'],
    queryFn: () => shopEmployeeApi.list({ status: 'ALL', limit: 100 }),
  });

  const routesQuery = useQuery({
    queryKey: ['shop-routes', 'ALL'],
    queryFn: () => routeApi.list('ALL'),
  });

  const productsQuery = useQuery({
    queryKey: ['shop-products', 'ACTIVE'],
    queryFn: () => productApi.list({ status: 'ACTIVE', limit: 100 }),
  });

  const stopHistoryQuery = useQuery({
    queryKey: ['shop-delivery-stop-history', historyStopId],
    queryFn: () => deliveryApi.getShopStopHistory(historyStopId!),
    enabled: Boolean(historyStopId),
  });

  const invalidateDeliveries = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['shop-deliveries'] }),
      queryClient.invalidateQueries({ queryKey: ['shop-deliveries-summary'] }),
      queryClient.invalidateQueries({ queryKey: ['shop-dashboard'] }),
      queryClient.invalidateQueries({ queryKey: ['customer-delivery-history'] }),
    ]);
  };

  const handleMutationError = (err: unknown, fallback: string) => {
    setBanner({
      type: 'error',
      text: err instanceof ApiClientError ? err.message : fallback,
    });
  };

  const generateMutation = useMutation({
    mutationFn: (opts?: { allowHistoricalBackfill?: boolean; reason?: string }) =>
      deliveryApi.generateShopDeliveries({
        date: selectedDate,
        shift: shiftFilter,
        allowHistoricalBackfill: opts?.allowHistoricalBackfill,
        reason: opts?.reason,
      }),
    onSuccess: async (res) => {
      setHistoricalConfirmOpen(false);
      setHistoricalReason('');
      setBanner({
        type: 'success',
        text: `Generated ${res.createdStopsCount} stop(s) and ${res.createdItemsCount} delivery item(s)${
          res.unresolvedRateItemsCount > 0
            ? ` (${res.unresolvedRateItemsCount} item(s) have unresolved rates)`
            : ''
        }.`,
      });
      await invalidateDeliveries();
    },
    onError: (err) => handleMutationError(err, 'Unable to generate deliveries.'),
  });

  const reconcileMutation = useMutation({
    mutationFn: () =>
      deliveryApi.reconcileShopDeliveries({
        date: selectedDate,
        shift: shiftFilter,
        syncPendingAssignments: true,
        reason:
          selectedDate < todayIst
            ? 'Shop owner historical sheet reconciliation'
            : undefined,
      }),
    onSuccess: async (res) => {
      setBanner({
        type: 'success',
        text: `Reconciled sheet: +${res.addedItemsCount} added, ${res.updatedPendingItemsCount} updated, ${res.cancelledPendingItemsCount} cancelled, ${res.updatedStopAssignmentsCount} stop assignments synced, ${res.preservedCompletedItemsCount} completed preserved.`,
      });
      await invalidateDeliveries();
    },
    onError: (err) => handleMutationError(err, 'Unable to reconcile deliveries.'),
  });

  const completeStopMutation = useMutation({
    mutationFn: (stop: ShopDeliveryStopRecord) =>
      deliveryApi.completeShopStop(stop._id, { expectedVersion: stop.version }),
    onSuccess: async () => {
      setBanner({ type: 'success', text: 'Stop marked delivered.' });
      await invalidateDeliveries();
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
      deliveryApi.completeShopItem(payload.itemId, {
        deliveredQuantityBase: payload.deliveredQuantityBase,
        reason: payload.reason,
        expectedVersion: payload.expectedVersion,
      }),
    onSuccess: async () => {
      setAdjustItem(null);
      setAdjustReason('');
      setBanner({ type: 'success', text: 'Delivery item marked delivered.' });
      await invalidateDeliveries();
    },
    onError: (err) => handleMutationError(err, 'Unable to complete delivery item.'),
  });

  const exceptionMutation = useMutation({
    mutationFn: (payload: {
      mode: 'NOT_DELIVERED' | 'CANCEL';
      itemId: string;
      exceptionCode: DeliveryExceptionReason;
      reason: string;
      expectedVersion: number;
    }) =>
      payload.mode === 'NOT_DELIVERED'
        ? deliveryApi.notDeliveredShopItem(payload.itemId, {
            exceptionCode: payload.exceptionCode,
            reason: payload.reason || undefined,
            expectedVersion: payload.expectedVersion,
          })
        : deliveryApi.cancelShopItem(payload.itemId, {
            exceptionCode: payload.exceptionCode,
            reason: payload.reason,
            expectedVersion: payload.expectedVersion,
          }),
    onSuccess: async () => {
      setExceptionModal(null);
      setExceptionReason('');
      setBanner({ type: 'success', text: 'Delivery item status updated.' });
      await invalidateDeliveries();
    },
    onError: (err) => handleMutationError(err, 'Unable to update item status.'),
  });

  const addExtraMutation = useMutation({
    mutationFn: (payload: {
      stopId: string;
      productId: string;
      quantityBase: number;
      markDelivered: boolean;
      notes?: string | null;
      expectedStopVersion: number;
    }) =>
      deliveryApi.addShopExtraItem(payload.stopId, {
        productId: payload.productId,
        quantityBase: payload.quantityBase,
        markDelivered: payload.markDelivered,
        notes: payload.notes,
        expectedStopVersion: payload.expectedStopVersion,
      }),
    onSuccess: async () => {
      setExtraModalStop(null);
      setExtraNotes('');
      setBanner({ type: 'success', text: 'Extra product item added.' });
      await invalidateDeliveries();
    },
    onError: (err) => handleMutationError(err, 'Unable to add extra item.'),
  });

  const correctItemMutation = useMutation({
    mutationFn: (payload: {
      itemId: string;
      status: DeliveryItemStatus;
      deliveredQuantityBase?: number;
      exceptionCode?: DeliveryExceptionReason | null;
      reason: string;
      expectedVersion: number;
    }) =>
      deliveryApi.correctShopItem(payload.itemId, {
        status: payload.status,
        deliveredQuantityBase: payload.deliveredQuantityBase,
        exceptionCode: payload.exceptionCode,
        reason: payload.reason,
        expectedVersion: payload.expectedVersion,
      }),
    onSuccess: async () => {
      setCorrectItem(null);
      setCorrectReason('');
      setBanner({ type: 'success', text: 'Delivery correction recorded.' });
      await invalidateDeliveries();
    },
    onError: (err) => handleMutationError(err, 'Unable to correct delivery item.'),
  });

  const reassignMutation = useMutation({
    mutationFn: (payload: {
      stopIds: string[];
      assignedEmployeeId: string | null;
      reason?: string;
    }) =>
      deliveryApi.reassignShopStop(payload.stopIds[0], {
        stopIds: payload.stopIds,
        assignedEmployeeId: payload.assignedEmployeeId,
        reason: payload.reason,
      }),
    onSuccess: async (res) => {
      setReassignModal(null);
      setReassignReason('');
      setSelectedStopIds([]);
      setBanner({
        type: 'success',
        text: `Updated assignment for ${res.updatedCount} delivery stop(s).`,
      });
      await invalidateDeliveries();
    },
    onError: (err) => handleMutationError(err, 'Unable to reassign stops.'),
  });

  const bulkCompleteMutation = useMutation({
    mutationFn: () =>
      deliveryApi.bulkCompleteShopDeliveries({
        stopIds: selectedStopIds,
        notes: bulkNotes.trim() || null,
      }),
    onSuccess: async (res) => {
      setBulkCompleteConfirmOpen(false);
      setBulkNotes('');
      setSelectedStopIds([]);
      setBanner({
        type: 'success',
        text: `Bulk completed ${res.completedStopsCount} stop(s) (${res.completedItemsCount} items).`,
      });
      await invalidateDeliveries();
    },
    onError: (err) => handleMutationError(err, 'Bulk completion failed.'),
  });

  const stops = deliveriesQuery.data?.items ?? [];
  const pagination = deliveriesQuery.data?.pagination;
  const summary = summaryQuery.data;
  const activeEmployees = (employeesQuery.data?.items ?? []).filter(
    (e) => e.status === 'ACTIVE'
  );
  const allEmployees = employeesQuery.data?.items ?? [];
  const routes = routesQuery.data ?? [];
  const activeProducts = productsQuery.data?.items ?? [];

  const isFutureDate = selectedDate > todayIst;
  const isHistoricalDate = selectedDate < todayIst;

  const isMutating =
    generateMutation.isPending ||
    reconcileMutation.isPending ||
    completeStopMutation.isPending ||
    completeItemMutation.isPending ||
    exceptionMutation.isPending ||
    addExtraMutation.isPending ||
    correctItemMutation.isPending ||
    reassignMutation.isPending ||
    bulkCompleteMutation.isPending;

  const toggleSelectStop = (stopId: string) => {
    setSelectedStopIds((prev) =>
      prev.includes(stopId)
        ? prev.filter((id) => id !== stopId)
        : prev.length >= 50
        ? prev
        : [...prev, stopId]
    );
  };

  const pendingStopsOnPage = stops.filter((s) =>
    s.items.some((i) => i.status === 'PENDING')
  );

  const openExtraModal = (stop: ShopDeliveryStopRecord) => {
    const firstProd = activeProducts[0];
    setExtraModalStop(stop);
    setExtraProductId(firstProd?._id ?? '');
    const defaultUnit = firstProd?.displayUnit ?? 'LITRE';
    setExtraUnit(defaultUnit);
    setExtraQtyInput(
      firstProd
        ? formatBaseForUnitInput(firstProd.minimumQuantityBase, defaultUnit)
        : '1'
    );
    setExtraMarkDelivered(true);
    setExtraNotes('');
  };

  const openAdjustModal = (item: ShopDeliveryItemRecord) => {
    setAdjustItem(item);
    setAdjustUnit(item.displayUnitSnapshot);
    setAdjustQtyInput(
      formatBaseForUnitInput(item.scheduledQuantityBase, item.displayUnitSnapshot)
    );
    setAdjustReason('');
  };

  const openCorrectModal = (item: ShopDeliveryItemRecord) => {
    setCorrectItem(item);
    setCorrectStatus(item.status === 'PENDING' ? 'DELIVERED' : item.status);
    setCorrectUnit(item.displayUnitSnapshot);
    const baseVal =
      item.deliveredQuantityBase > 0
        ? item.deliveredQuantityBase
        : item.scheduledQuantityBase;
    setCorrectQtyInput(formatBaseForUnitInput(baseVal, item.displayUnitSnapshot));
    setCorrectExceptionCode(item.exceptionCode ?? 'CUSTOMER_UNAVAILABLE');
    setCorrectReason('');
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
      markDelivered: extraMarkDelivered,
      notes: extraNotes.trim() || null,
      expectedStopVersion: extraModalStop.version,
    });
  };

  const handleAdjustSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!adjustItem) return;
    const parsed = parseDecimalQuantityToBase(adjustQtyInput, adjustUnit);
    if (!parsed.ok) {
      setBanner({ type: 'error', text: parsed.error });
      return;
    }
    completeItemMutation.mutate({
      itemId: adjustItem._id,
      deliveredQuantityBase: parsed.quantityBase,
      reason: adjustReason.trim(),
      expectedVersion: adjustItem.version,
    });
  };

  const handleCorrectSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!correctItem) return;
    let qtyBase: number | undefined = undefined;
    if (correctStatus === 'DELIVERED') {
      const parsed = parseDecimalQuantityToBase(correctQtyInput, correctUnit);
      if (!parsed.ok) {
        setBanner({ type: 'error', text: parsed.error });
        return;
      }
      qtyBase = parsed.quantityBase;
    }
    correctItemMutation.mutate({
      itemId: correctItem._id,
      status: correctStatus,
      deliveredQuantityBase: qtyBase,
      exceptionCode:
        correctStatus === 'NOT_DELIVERED' || correctStatus === 'CANCELLED'
          ? correctExceptionCode
          : null,
      reason: correctReason.trim(),
      expectedVersion: correctItem.version,
    });
  };

  return (
    <AppShell title="Daily Deliveries">
      <div className="space-y-5">
        {isReadOnly && (
          <div
            className="rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950"
            role="alert"
          >
            Subscription is read-only. You can inspect delivery sheets, but marking
            or modifying deliveries is disabled until renewal.
          </div>
        )}

        {banner && (
          <div
            className={`rounded-2xl border p-3.5 text-xs font-medium flex items-center justify-between gap-3 ${
              banner.type === 'error'
                ? 'border-red-200 bg-red-50 text-red-800'
                : 'border-emerald-200 bg-emerald-50 text-emerald-900'
            }`}
            role="status"
          >
            <span>{banner.text}</span>
            <button
              type="button"
              onClick={() => setBanner(null)}
              className="cursor-pointer"
              aria-label="Dismiss"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Top Control Header */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <input
                type="date"
                aria-label="Delivery business date"
                value={selectedDate}
                onChange={(e) => {
                  setSelectedDate(e.target.value);
                  setPage(1);
                }}
                className="min-h-[42px] rounded-xl border border-slate-300 px-3 py-1.5 font-mono text-sm bg-white"
              />
              {selectedDate !== todayIst && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedDate(todayIst);
                    setPage(1);
                  }}
                  className="min-h-[42px] rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                >
                  Jump to Today ({todayIst})
                </button>
              )}

              <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
                {(['ALL', 'MORNING', 'EVENING'] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => {
                      setShiftFilter(s);
                      setPage(1);
                    }}
                    className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                      shiftFilter === s
                        ? 'bg-teal-700 text-white'
                        : 'text-slate-700 hover:text-slate-900'
                    }`}
                  >
                    {s === 'ALL' ? 'All Shifts' : s === 'MORNING' ? 'Morning' : 'Evening'}
                  </button>
                ))}
              </div>
            </div>

            {!isReadOnly && !isFutureDate && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={isMutating}
                  onClick={() => {
                    if (isHistoricalDate) {
                      setHistoricalConfirmOpen(true);
                    } else {
                      generateMutation.mutate({});
                    }
                  }}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>
                    {generateMutation.isPending
                      ? 'Generating...'
                      : 'Generate Deliveries'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={isMutating}
                  onClick={() => reconcileMutation.mutate()}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
                >
                  <RefreshCw className="h-4 w-4 text-sky-700" />
                  <span>
                    {reconcileMutation.isPending
                      ? 'Reconciling...'
                      : 'Reconcile Pending'}
                  </span>
                </button>
              </div>
            )}
          </div>

          {isFutureDate && (
            <div className="rounded-xl border border-sky-200 bg-sky-50 p-3.5 text-xs text-sky-950 flex flex-wrap items-center justify-between gap-2">
              <span>
                Future dates cannot be generated into delivery execution records
                in advance. View expected milk quantities on the forecast screen.
              </span>
              <Link
                to="/shop/requirements"
                className="font-semibold text-teal-800 underline"
              >
                Open Daily Forecast
              </Link>
            </div>
          )}

          {/* Filters */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search customer, phone, address..."
                className="w-full min-h-[42px] rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-xs focus:border-teal-700 focus:outline-none"
              />
            </div>

            <select
              aria-label="Filter by delivery employee"
              value={employeeFilter}
              onChange={(e) => {
                setEmployeeFilter(e.target.value);
                setPage(1);
              }}
              className="min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium bg-white"
            >
              <option value="ALL">All Employees</option>
              <option value="UNASSIGNED">Unassigned Stops Only</option>
              {allEmployees.map((emp) => (
                <option key={emp._id} value={emp._id}>
                  {emp.employeeCode} · {emp.fullName}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by route"
              value={routeFilter}
              onChange={(e) => {
                setRouteFilter(e.target.value);
                setPage(1);
              }}
              className="min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium bg-white"
            >
              <option value="ALL">All Routes</option>
              <option value="UNASSIGNED">No Route</option>
              {routes.map((r) => (
                <option key={r._id} value={r._id}>
                  {r.routeCode} · {r.routeName}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by stop status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium bg-white"
            >
              <option value="ALL">All Stop Statuses</option>
              <option value="PENDING">Pending</option>
              <option value="PARTIALLY_COMPLETED">Partially Completed</option>
              <option value="DELIVERED">Delivered</option>
              <option value="NOT_DELIVERED">Not Delivered</option>
              <option value="CANCELLED">Cancelled</option>
              <option value="COMPLETED_WITH_EXCEPTIONS">With Exceptions</option>
            </select>
          </div>
        </section>

        {/* Summary KPI Strip */}
        {summary && (
          <section className="space-y-3">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="text-xs text-slate-500">Total Stops</p>
                <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                  {summary.stops.total}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-600 tabular-nums">
                  {summary.stops.pending + summary.stops.partiallyCompleted} pending ·{' '}
                  {summary.stops.delivered} delivered
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="text-xs text-slate-500">Delivery Items</p>
                <p className="mt-1 font-mono text-2xl font-bold text-teal-700 tabular-nums">
                  {summary.items.delivered}
                  <span className="text-sm font-normal text-slate-500">
                    {' '}
                    / {summary.items.total}
                  </span>
                </p>
                <p className="mt-0.5 text-[11px] text-slate-600 tabular-nums">
                  {summary.items.notDelivered} missed · {summary.items.cancelled}{' '}
                  cancelled · {summary.items.extraOrders} extra
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="text-xs text-slate-500">Actual Delivered Value</p>
                <p className="mt-1 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
                  {formatPaiseToInr(summary.actualDeliveredAmountPaiseTotal)}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-600 tabular-nums">
                  Expected:{' '}
                  {formatPaiseToInr(summary.estimatedAmountPaiseTotal)}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="text-xs text-slate-500">Attention Needed</p>
                <p
                  className={`mt-1 font-mono text-2xl font-bold tabular-nums ${
                    summary.stops.unassignedPending +
                      summary.items.unresolvedRates >
                    0
                      ? 'text-amber-700'
                      : 'text-slate-900'
                  }`}
                >
                  {summary.stops.unassignedPending +
                    summary.items.unresolvedRates}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-600 tabular-nums">
                  {summary.stops.unassignedPending} unassigned ·{' '}
                  {summary.items.unresolvedRates} rate missing
                </p>
              </div>
            </div>

            {summary.stops.unassignedPending > 0 &&
              employeeFilter !== 'UNASSIGNED' && (
                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-950">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0" />
                    <span>
                      <strong>{summary.stops.unassignedPending}</strong> pending
                      delivery stop(s) have no assigned delivery employee.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEmployeeFilter('UNASSIGNED');
                      setPage(1);
                    }}
                    className="rounded-xl border border-amber-300 bg-white px-3 py-1.5 font-semibold text-amber-950 hover:bg-amber-100/50 cursor-pointer"
                  >
                    Filter Unassigned Stops
                  </button>
                </div>
              )}

            {summary.productTotals.length > 0 && (
              <div className="rounded-2xl border border-slate-200 bg-white p-4 overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                  <thead className="text-slate-500">
                    <tr>
                      <th className="py-1.5 pr-4 font-semibold">Product</th>
                      <th className="py-1.5 pr-4 font-semibold">Scheduled</th>
                      <th className="py-1.5 pr-4 font-semibold">Delivered</th>
                      <th className="py-1.5 text-right font-semibold">
                        Actual Value
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {summary.productTotals.map((pt) => (
                      <tr key={pt.productId}>
                        <td className="py-1.5 pr-4 font-medium text-slate-900">
                          {pt.productName}
                        </td>
                        <td className="py-1.5 pr-4 font-mono text-slate-700 tabular-nums">
                          {formatQuantityWithUnit(
                            pt.scheduledQuantityBase,
                            pt.baseUnit,
                            pt.displayUnit
                          )}
                        </td>
                        <td className="py-1.5 pr-4 font-mono font-semibold text-emerald-700 tabular-nums">
                          {formatQuantityWithUnit(
                            pt.deliveredQuantityBase,
                            pt.baseUnit,
                            pt.displayUnit
                          )}
                        </td>
                        <td className="py-1.5 font-mono font-semibold text-right text-slate-900 tabular-nums">
                          {formatPaiseToInr(pt.actualAmountPaise)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* Bulk Selection Bar */}
        {!isReadOnly && stops.length > 0 && (
          <section className="rounded-2xl border border-slate-200 bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <button
                type="button"
                onClick={() => {
                  if (selectedStopIds.length > 0) {
                    setSelectedStopIds([]);
                  } else {
                    setSelectedStopIds(
                      pendingStopsOnPage.slice(0, 50).map((s) => s._id)
                    );
                  }
                }}
                className="rounded-xl border border-slate-300 px-3 py-1.5 font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                {selectedStopIds.length > 0
                  ? `Clear Selection (${selectedStopIds.length})`
                  : `Select Pending Stops (${Math.min(50, pendingStopsOnPage.length)})`}
              </button>
              <span className="text-slate-600">
                Showing {stops.length} of {pagination?.total ?? stops.length} stops
              </span>
            </div>

            {selectedStopIds.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={isMutating}
                  onClick={() => setBulkCompleteConfirmOpen(true)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer"
                >
                  <CheckCheck className="h-4 w-4" />
                  <span>Bulk Mark Delivered ({selectedStopIds.length})</span>
                </button>
                <button
                  type="button"
                  disabled={isMutating}
                  onClick={() => {
                    setReassignEmpId('');
                    setReassignModal({
                      stopIds: selectedStopIds,
                      title: `Reassign ${selectedStopIds.length} Selected Stop(s)`,
                      currentEmployeeId: '',
                    });
                  }}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                >
                  <UserCheck className="h-4 w-4 text-sky-700" />
                  <span>Bulk Reassign</span>
                </button>
              </div>
            )}
          </section>
        )}

        {/* Delivery Stops List */}
        {deliveriesQuery.isLoading && (
          <LoadingState label="Loading daily delivery sheet" />
        )}

        {deliveriesQuery.isError && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            {deliveriesQuery.error instanceof Error
              ? deliveriesQuery.error.message
              : 'Unable to load deliveries.'}
          </div>
        )}

        {deliveriesQuery.data && stops.length === 0 && !isFutureDate && (
          <EmptyState
            title="No delivery stops generated for this view"
            description="Click Generate Deliveries to create today's persistent delivery sheet from active customer subscriptions, or adjust your filters."
          />
        )}

        {stops.length > 0 && (
          <div className="space-y-4">
            {stops.map((stop) => {
              const isSelected = selectedStopIds.includes(stop._id);
              const hasPending = stop.items.some((i) => i.status === 'PENDING');
              const canReassign =
                stop.status === 'PENDING' ||
                stop.status === 'PARTIALLY_COMPLETED';
              const telHref = buildTelHref(stop.customerMobileSnapshot);

              return (
                <article
                  key={stop._id}
                  className={`rounded-2xl border bg-white p-4 sm:p-5 space-y-4 transition-colors ${
                    isSelected
                      ? 'border-teal-700 ring-1 ring-teal-700/20'
                      : 'border-slate-200'
                  }`}
                >
                  {/* Stop Header */}
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      {!isReadOnly && (
                        <input
                          type="checkbox"
                          aria-label={`Select stop for ${stop.customerNameSnapshot}`}
                          checked={isSelected}
                          onChange={() => toggleSelectStop(stop._id)}
                          className="mt-1 h-4 w-4 rounded text-teal-700 cursor-pointer"
                        />
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          {stop.deliverySequence && (
                            <span className="inline-flex h-6 min-w-[26px] items-center justify-center rounded-md bg-slate-100 px-1.5 font-mono text-xs font-bold text-slate-800">
                              #{stop.deliverySequence}
                            </span>
                          )}
                          <Link
                            to={`/shop/customers/${stop.customerId}`}
                            className="text-base font-bold text-slate-900 hover:text-teal-700"
                          >
                            {stop.customerNameSnapshot}
                          </Link>
                          <span className="font-mono text-xs text-slate-500">
                            {stop.customerCode ?? ''} · {stop.deliveryShift}
                          </span>
                        </div>

                        <p className="mt-1 text-xs text-slate-600 flex items-start gap-1.5">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400 mt-0.5" />
                          <span>{stop.deliveryAddressSnapshot}</span>
                        </p>

                        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                          <span>
                            Staff:{' '}
                            <strong
                              className={
                                stop.assignedEmployee
                                  ? 'text-slate-900'
                                  : 'text-amber-700'
                              }
                            >
                              {stop.assignedEmployee
                                ? `${stop.assignedEmployee.employeeCode} · ${stop.assignedEmployee.fullName}`
                                : 'Unassigned'}
                            </strong>
                          </span>
                          {stop.isTemporaryCoverage && (
                            <span className="font-semibold text-teal-700">
                              · Temporary coverage
                            </span>
                          )}
                          {stop.route && (
                            <span>
                              Route:{' '}
                              <strong className="text-slate-800">
                                {stop.route.routeName}
                              </strong>
                            </span>
                          )}
                          {telHref && (
                            <a
                              href={telHref}
                              className="inline-flex items-center gap-1 font-mono text-teal-700 hover:underline"
                            >
                              <Phone className="h-3 w-3" />
                              <span>{stop.customerMobileSnapshot}</span>
                            </a>
                          )}
                        </div>

                        {stop.deliveryInstructionsSnapshot && (
                          <p className="mt-2 rounded-xl bg-amber-50 border border-amber-200/80 px-3 py-1.5 text-xs text-amber-950">
                            Instructions: {stop.deliveryInstructionsSnapshot}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <StatusText status={stop.status} />
                      {!isReadOnly && hasPending && (
                        <button
                          type="button"
                          disabled={isMutating || stop.hasUnresolvedRate}
                          onClick={() => completeStopMutation.mutate(stop)}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>Mark Stop Delivered</span>
                        </button>
                      )}
                      {!isReadOnly && (
                        <button
                          type="button"
                          disabled={isMutating}
                          onClick={() => openExtraModal(stop)}
                          className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Extra Item</span>
                        </button>
                      )}
                      {!isReadOnly && canReassign && (
                        <button
                          type="button"
                          disabled={isMutating}
                          onClick={() => {
                            setReassignEmpId(stop.assignedEmployeeId ?? '');
                            setReassignModal({
                              stopIds: [stop._id],
                              title: `Reassign ${stop.customerNameSnapshot}`,
                              currentEmployeeId: stop.assignedEmployeeId ?? '',
                            });
                          }}
                          className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                        >
                          <UserCheck className="h-3.5 w-3.5" />
                          <span>Reassign</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setHistoryStopId(stop._id)}
                        className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        <History className="h-3.5 w-3.5" />
                        <span>History</span>
                      </button>
                    </div>
                  </div>

                  {/* Items List inside Stop */}
                  <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-slate-50/40">
                    {stop.items.map((item) => {
                      const isLocked = item.billingLockStatus === 'LOCKED';
                      const isPending = item.status === 'PENDING';
                      const rateMissing = item.rateStatus === 'RATE_UNAVAILABLE';

                      return (
                        <div
                          key={item._id}
                          className="p-3.5 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div className="space-y-0.5 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-semibold text-slate-900">
                                {item.productNameSnapshot}
                              </span>
                              <span className="text-[11px] font-medium text-slate-500">
                                {item.isPlannedExtra
                                  ? 'Planned Extra'
                                  : item.sourceType === 'EXTRA_ORDER'
                                  ? 'Extra Order'
                                  : 'Recurring'}
                              </span>
                              {isLocked && (
                                <span className="text-[11px] font-semibold text-amber-800">
                                  · Billing Locked
                                </span>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-700">
                              <span>
                                Scheduled:{' '}
                                {item.isQuantityOverride &&
                                item.regularScheduledQuantityBase !== null &&
                                item.regularScheduledQuantityBase !== undefined ? (
                                  <span>
                                    <span className="text-slate-400 mr-1">
                                      Regular{' '}
                                      {formatQuantityWithUnit(
                                        item.regularScheduledQuantityBase,
                                        item.baseUnitSnapshot,
                                        item.displayUnitSnapshot
                                      )}{' '}
                                      →
                                    </span>
                                    <strong className="font-mono tabular-nums text-sky-800">
                                      {formatQuantityWithUnit(
                                        item.scheduledQuantityBase,
                                        item.baseUnitSnapshot,
                                        item.displayUnitSnapshot
                                      )}
                                    </strong>
                                  </span>
                                ) : (
                                  <strong className="font-mono tabular-nums">
                                    {formatQuantityWithUnit(
                                      item.scheduledQuantityBase,
                                      item.baseUnitSnapshot,
                                      item.displayUnitSnapshot
                                    )}
                                  </strong>
                                )}
                              </span>
                              {item.status === 'DELIVERED' && (
                                <span className="text-emerald-800">
                                  Delivered:{' '}
                                  <strong className="font-mono tabular-nums">
                                    {formatQuantityWithUnit(
                                      item.deliveredQuantityBase,
                                      item.baseUnitSnapshot,
                                      item.displayUnitSnapshot
                                    )}
                                  </strong>
                                </span>
                              )}
                              {rateMissing ? (
                                <Link
                                  to="/shop/products"
                                  className="font-semibold text-red-700 underline"
                                >
                                  Rate Unavailable — Configure Rate
                                </Link>
                              ) : (
                                <span className="font-mono text-slate-600 tabular-nums">
                                  {item.status === 'DELIVERED'
                                    ? `Actual: ${formatPaiseToInr(item.actualAmountPaise)}`
                                    : item.estimatedAmountPaise !== null
                                    ? `Est: ${formatPaiseToInr(item.estimatedAmountPaise)}`
                                    : ''}
                                </span>
                              )}
                            </div>

                            {(item.status === 'CANCELLED' && item.cancellationSource) ||
                            item.completionReason ||
                            item.notes ? (
                              <p className="text-[11px] text-slate-500">
                                {[
                                  item.status === 'CANCELLED' && item.cancellationSource
                                    ? `Cancelled: ${formatCancellationSourceLabel(
                                        item.cancellationSource,
                                        item.cancelledByExceptionType
                                      )}`
                                    : null,
                                  item.completionReason,
                                  item.notes,
                                ]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </p>
                            ) : null}
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <StatusText status={item.status} />
                            {!isReadOnly && !isLocked && isPending && (
                              <>
                                <button
                                  type="button"
                                  disabled={isMutating || rateMissing}
                                  onClick={() =>
                                    completeItemMutation.mutate({
                                      itemId: item._id,
                                      expectedVersion: item.version,
                                    })
                                  }
                                  className="min-h-[36px] rounded-lg bg-teal-700 px-3 py-1 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
                                >
                                  Deliver
                                </button>
                                <button
                                  type="button"
                                  disabled={isMutating || rateMissing}
                                  onClick={() => openAdjustModal(item)}
                                  className="min-h-[36px] rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                                >
                                  Adjust Qty
                                </button>
                                <button
                                  type="button"
                                  disabled={isMutating}
                                  onClick={() => {
                                    setExceptionCode('CUSTOMER_UNAVAILABLE');
                                    setExceptionReason('');
                                    setExceptionModal({
                                      mode: 'NOT_DELIVERED',
                                      item,
                                    });
                                  }}
                                  className="min-h-[36px] rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-50 cursor-pointer"
                                >
                                  Not Delivered
                                </button>
                                <button
                                  type="button"
                                  disabled={isMutating}
                                  onClick={() => {
                                    setExceptionCode('CUSTOMER_REQUESTED_SKIP');
                                    setExceptionReason('');
                                    setExceptionModal({ mode: 'CANCEL', item });
                                  }}
                                  className="min-h-[36px] rounded-lg border border-red-200 bg-white px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </>
                            )}
                            {!isReadOnly && !isLocked && !isPending && (
                              <button
                                type="button"
                                disabled={isMutating}
                                onClick={() => openCorrectModal(item)}
                                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                                <span>Correct</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </article>
              );
            })}

            {pagination && pagination.totalPages > 1 && (
              <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs">
                <span className="text-slate-600">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="min-h-[36px] rounded-xl border border-slate-300 px-3 py-1 font-semibold disabled:opacity-50 cursor-pointer"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={page >= pagination.totalPages}
                    onClick={() =>
                      setPage((p) => Math.min(pagination.totalPages, p + 1))
                    }
                    className="min-h-[36px] rounded-xl border border-slate-300 px-3 py-1 font-semibold disabled:opacity-50 cursor-pointer"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Historical Backfill Confirmation Modal */}
      {historicalConfirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
            <h2 className="text-base font-semibold text-slate-900">
              Generate Historical Delivery Sheet ({selectedDate})
            </h2>
            <p className="text-xs text-slate-600">
              You are generating missing delivery stops for a past business date.
              Please provide an audit reason. Existing completed items will never
              be overwritten.
            </p>
            <input
              type="text"
              required
              value={historicalReason}
              onChange={(e) => setHistoricalReason(e.target.value)}
              placeholder="e.g. Missed generating yesterday morning sheet"
              className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setHistoricalConfirmOpen(false)}
                className="min-h-[40px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!historicalReason.trim() || generateMutation.isPending}
                onClick={() =>
                  generateMutation.mutate({
                    allowHistoricalBackfill: true,
                    reason: historicalReason.trim(),
                  })
                }
                className="min-h-[40px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
              >
                Confirm Generate
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Complete Confirmation Modal */}
      {bulkCompleteConfirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
            <h2 className="text-base font-semibold text-slate-900">
              Confirm Bulk Delivery Completion
            </h2>
            <p className="text-xs text-slate-600">
              Mark all pending items across{' '}
              <strong>{selectedStopIds.length}</strong> selected stop(s) as
              delivered at their scheduled quantities? Stops with missing product
              rates will block the batch cleanly without partial updates.
            </p>
            <input
              type="text"
              value={bulkNotes}
              onChange={(e) => setBulkNotes(e.target.value)}
              placeholder="Optional note for batch audit log"
              className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBulkCompleteConfirmOpen(false)}
                className="min-h-[40px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={bulkCompleteMutation.isPending}
                onClick={() => bulkCompleteMutation.mutate()}
                className="min-h-[40px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                {bulkCompleteMutation.isPending
                  ? 'Completing...'
                  : 'Confirm Bulk Complete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reassign Stop(s) Modal */}
      {reassignModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
            <h2 className="text-base font-semibold text-slate-900">
              {reassignModal.title}
            </h2>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Assign To Delivery Employee
                </label>
                <select
                  value={reassignEmpId}
                  onChange={(e) => setReassignEmpId(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="">Unassigned</option>
                  {activeEmployees.map((emp) => (
                    <option key={emp._id} value={emp._id}>
                      {emp.employeeCode} · {emp.fullName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Reason (Optional)
                </label>
                <input
                  type="text"
                  value={reassignReason}
                  onChange={(e) => setReassignReason(e.target.value)}
                  placeholder="e.g. Route cover for today"
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReassignModal(null)}
                className="min-h-[40px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={reassignMutation.isPending}
                onClick={() =>
                  reassignMutation.mutate({
                    stopIds: reassignModal.stopIds,
                    assignedEmployeeId: reassignEmpId || null,
                    reason: reassignReason.trim() || undefined,
                  })
                }
                className="min-h-[40px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                Save Assignment
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Extra Item Modal */}
      {extraModalStop && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleExtraSubmit}
            className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                Add Extra Item — {extraModalStop.customerNameSnapshot}
              </h2>
              <button
                type="button"
                onClick={() => setExtraModalStop(null)}
                className="cursor-pointer text-slate-500"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Product
                </label>
                <select
                  required
                  value={extraProductId}
                  onChange={(e) => {
                    const p = activeProducts.find((x) => x._id === e.target.value);
                    setExtraProductId(e.target.value);
                    if (p) {
                      setExtraUnit(p.displayUnit);
                      setExtraQtyInput(
                        formatBaseForUnitInput(p.minimumQuantityBase, p.displayUnit)
                      );
                    }
                  }}
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  {activeProducts.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name} ({p.productCode})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Quantity
                  </label>
                  <input
                    type="text"
                    required
                    value={extraQtyInput}
                    onChange={(e) => setExtraQtyInput(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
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
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    {getInputUnitOptions(
                      activeProducts.find((p) => p._id === extraProductId)
                        ?.baseUnit ?? 'ML'
                    ).map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={extraMarkDelivered}
                  onChange={(e) => setExtraMarkDelivered(e.target.checked)}
                  className="h-4 w-4 rounded text-teal-700"
                />
                <span>Mark extra item as delivered immediately</span>
              </label>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Note (Optional)
                </label>
                <input
                  type="text"
                  value={extraNotes}
                  onChange={(e) => setExtraNotes(e.target.value)}
                  placeholder="e.g. Guest request"
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setExtraModalStop(null)}
                className="min-h-[40px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={addExtraMutation.isPending}
                className="min-h-[40px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                {addExtraMutation.isPending ? 'Adding...' : 'Add Extra Item'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Adjust Quantity & Deliver Modal */}
      {adjustItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleAdjustSubmit}
            className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-5 space-y-4"
          >
            <h2 className="text-base font-semibold text-slate-900">
              Adjust Quantity — {adjustItem.productNameSnapshot}
            </h2>
            <p className="text-xs text-slate-600">
              Scheduled:{' '}
              <strong className="font-mono">
                {formatQuantityWithUnit(
                  adjustItem.scheduledQuantityBase,
                  adjustItem.baseUnitSnapshot,
                  adjustItem.displayUnitSnapshot
                )}
              </strong>
              . Adjusting this delivery will not modify the recurring subscription.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Delivered Quantity
                </label>
                <input
                  type="text"
                  required
                  value={adjustQtyInput}
                  onChange={(e) => setAdjustQtyInput(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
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
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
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
                Reason for Adjustment (Required)
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={adjustReason}
                onChange={(e) => setAdjustReason(e.target.value)}
                placeholder="e.g. Customer asked for half quantity today"
                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAdjustItem(null)}
                className="min-h-[40px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={completeItemMutation.isPending}
                className="min-h-[40px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                Mark Delivered
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Not Delivered / Cancel Modal */}
      {exceptionModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              exceptionMutation.mutate({
                mode: exceptionModal.mode,
                itemId: exceptionModal.item._id,
                exceptionCode,
                reason: exceptionReason.trim(),
                expectedVersion: exceptionModal.item.version,
              });
            }}
            className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-5 space-y-4"
          >
            <h2 className="text-base font-semibold text-slate-900">
              {exceptionModal.mode === 'NOT_DELIVERED'
                ? 'Mark Item Not Delivered'
                : 'Cancel Delivery Item'}
            </h2>
            <p className="text-xs text-slate-600">
              {exceptionModal.item.productNameSnapshot} — recorded delivered
              quantity and charge will be ₹0 while preserving scheduled history.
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
                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                {(
                  Object.keys(EXCEPTION_LABELS) as DeliveryExceptionReason[]
                ).map((code) => (
                  <option key={code} value={code}>
                    {EXCEPTION_LABELS[code]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Details{' '}
                {exceptionModal.mode === 'CANCEL' ? '(Required)' : '(Optional)'}
              </label>
              <input
                type="text"
                required={exceptionModal.mode === 'CANCEL'}
                minLength={exceptionModal.mode === 'CANCEL' ? 2 : undefined}
                value={exceptionReason}
                onChange={(e) => setExceptionReason(e.target.value)}
                placeholder="e.g. Customer called to skip today"
                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setExceptionModal(null)}
                className="min-h-[40px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
              <button
                type="submit"
                disabled={exceptionMutation.isPending}
                className="min-h-[40px] rounded-xl bg-red-700 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                Confirm
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Shop Owner Correction Modal */}
      {correctItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleCorrectSubmit}
            className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-5 space-y-4"
          >
            <h2 className="text-base font-semibold text-slate-900">
              Correct Delivery — {correctItem.productNameSnapshot}
            </h2>
            <p className="text-xs text-slate-600">
              Corrections are logged in the immutable audit trail and recalculate
              actual amount using the item&apos;s frozen rate snapshot.
            </p>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Corrected Status
              </label>
              <select
                value={correctStatus}
                onChange={(e) =>
                  setCorrectStatus(e.target.value as DeliveryItemStatus)
                }
                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="DELIVERED">Delivered</option>
                <option value="NOT_DELIVERED">Not Delivered</option>
                <option value="CANCELLED">Cancelled</option>
                <option value="PENDING">Restore to Pending</option>
              </select>
            </div>
            {correctStatus === 'DELIVERED' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Delivered Qty
                  </label>
                  <input
                    type="text"
                    required
                    value={correctQtyInput}
                    onChange={(e) => setCorrectQtyInput(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Unit
                  </label>
                  <select
                    value={correctUnit}
                    onChange={(e) =>
                      setCorrectUnit(e.target.value as ProductDisplayUnit)
                    }
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    {getInputUnitOptions(correctItem.baseUnitSnapshot).map(
                      (opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      )
                    )}
                  </select>
                </div>
              </div>
            )}
            {(correctStatus === 'NOT_DELIVERED' ||
              correctStatus === 'CANCELLED') && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Reason Category
                </label>
                <select
                  value={correctExceptionCode}
                  onChange={(e) =>
                    setCorrectExceptionCode(
                      e.target.value as DeliveryExceptionReason
                    )
                  }
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  {(
                    Object.keys(EXCEPTION_LABELS) as DeliveryExceptionReason[]
                  ).map((code) => (
                    <option key={code} value={code}>
                      {EXCEPTION_LABELS[code]}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Correction Audit Reason (Required)
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={correctReason}
                onChange={(e) => setCorrectReason(e.target.value)}
                placeholder="e.g. Employee accidentally marked wrong bottle count"
                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCorrectItem(null)}
                className="min-h-[40px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={correctItemMutation.isPending}
                className="min-h-[40px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                Save Correction
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Stop Audit History Modal */}
      {historyStopId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-2xl bg-white border border-slate-200">
            <div className="sticky top-0 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Stop Delivery Audit History
                </h2>
                {stopHistoryQuery.data && (
                  <p className="text-xs text-slate-500">
                    {stopHistoryQuery.data.customerName} ·{' '}
                    {stopHistoryQuery.data.deliveryDate} (
                    {stopHistoryQuery.data.deliveryShift})
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setHistoryStopId(null)}
                className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-5 space-y-2.5">
              {stopHistoryQuery.isLoading && (
                <LoadingState label="Loading delivery events" />
              )}
              {stopHistoryQuery.data &&
                stopHistoryQuery.data.events.length === 0 && (
                  <p className="text-xs text-slate-500">
                    No audit events recorded yet.
                  </p>
                )}
              {stopHistoryQuery.data?.events.map((ev) => (
                <div
                  key={ev._id}
                  className="rounded-xl border border-slate-200 p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900">
                      {ev.eventType.replace(/_/g, ' ')}
                    </span>
                    <span className="font-mono text-[11px] text-slate-500">
                      {formatIstDate(ev.createdAt, true)}
                    </span>
                  </div>
                  <p className="text-slate-600">
                    Actor: {ev.actorName} ({ev.actorRole.replace(/_/g, ' ')})
                  </p>
                  {ev.reason && (
                    <p className="text-slate-700">Reason: {ev.reason}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
