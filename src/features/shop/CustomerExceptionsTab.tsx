import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  CalendarOff,
  CheckCircle2,
  Edit3,
  History,
  Palmtree,
  Plus,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { EmptyState } from '../../components/EmptyState';
import { LoadingState } from '../../components/LoadingState';
import { StatusText } from '../../components/StatusText';
import { ApiClientError } from '../../services/apiClient';
import { customerSubscriptionApi } from '../../services/customerSubscriptionApi';
import { operationsApi } from '../../services/operationsApi';
import { productApi } from '../../services/productApi';
import type {
  CustomerDeliveryExceptionPreview,
  CustomerDeliveryExceptionRecord,
  CustomerDeliveryExceptionType,
  CustomerRecord,
  ExceptionApplicableShift,
  ExtraRecurrenceMode,
  ProductBaseUnit,
  ProductDisplayUnit,
  WeekdayName,
} from '../../types/api';
import {
  addDaysToIsoDate,
  formatExceptionTypeLabel,
  formatIstDate,
  formatPaiseToInr,
  formatQuantityWithUnit,
  formatShiftScopeLabel,
  getTodayIstIsoDate,
  parseDecimalQuantityToBase,
} from '../../utils/formatters';
import { formatBaseQuantityForInput } from '../../utils/subscriptionEstimate';

interface CustomerExceptionsTabProps {
  customer: CustomerRecord;
  isReadOnly: boolean;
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

function getUnitInputOptions(baseUnit: ProductBaseUnit): Array<{
  value: ProductDisplayUnit;
  label: string;
}> {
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

function getQuickQuantityPresets(baseUnit: ProductBaseUnit): Array<{
  label: string;
  quantityBase: number;
}> {
  if (baseUnit === 'ML' || baseUnit === 'GRAM') {
    return [
      { label: baseUnit === 'ML' ? '250 ml' : '250 g', quantityBase: 250 },
      { label: baseUnit === 'ML' ? '500 ml' : '500 g', quantityBase: 500 },
      { label: baseUnit === 'ML' ? '1 L' : '1 kg', quantityBase: 1000 },
      { label: baseUnit === 'ML' ? '1.5 L' : '1.5 kg', quantityBase: 1500 },
      { label: baseUnit === 'ML' ? '2 L' : '2 kg', quantityBase: 2000 },
    ];
  }
  return [
    { label: '1', quantityBase: 1 },
    { label: '2', quantityBase: 2 },
    { label: '3', quantityBase: 3 },
    { label: '5', quantityBase: 5 },
  ];
}

export function CustomerExceptionsTab({
  customer,
  isReadOnly,
}: CustomerExceptionsTabProps) {
  const queryClient = useQueryClient();
  const todayIst = getTodayIstIsoDate();

  const [typeFilter, setTypeFilter] = useState<'ALL' | CustomerDeliveryExceptionType>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'SCHEDULED' | 'CANCELLED'>('ALL');
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  // Form Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingException, setEditingException] =
    useState<CustomerDeliveryExceptionRecord | null>(null);
  const [exceptionType, setExceptionType] =
    useState<CustomerDeliveryExceptionType>('VACATION');
  const [customerSubscriptionId, setCustomerSubscriptionId] = useState('');
  const [productId, setProductId] = useState('');
  const [startDate, setStartDate] = useState(todayIst);
  const [endDateInclusive, setEndDateInclusive] = useState(todayIst);
  const [applicableShift, setApplicableShift] =
    useState<ExceptionApplicableShift>('ALL_SHIFTS');
  const [recurrenceMode, setRecurrenceMode] =
    useState<ExtraRecurrenceMode>('SINGLE_DATE');
  const [selectedWeekdays, setSelectedWeekdays] = useState<WeekdayName[]>([
    'SATURDAY',
    'SUNDAY',
  ]);
  const [qtyInput, setQtyInput] = useState('1');
  const [qtyUnit, setQtyUnit] = useState<ProductDisplayUnit>('LITRE');
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [previewData, setPreviewData] =
    useState<CustomerDeliveryExceptionPreview | null>(null);

  // Action Modals
  const [endEarlyTarget, setEndEarlyTarget] =
    useState<CustomerDeliveryExceptionRecord | null>(null);
  const [endEarlyDate, setEndEarlyDate] = useState(todayIst);
  const [endEarlyReason, setEndEarlyReason] = useState('Customer returned early');

  const [cancelTarget, setCancelTarget] =
    useState<CustomerDeliveryExceptionRecord | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [restorePendingToday, setRestorePendingToday] = useState(true);

  const [auditTargetId, setAuditTargetId] = useState<string | null>(null);

  const exceptionsQuery = useQuery({
    queryKey: ['customer-exceptions', customer._id, typeFilter, statusFilter],
    queryFn: () =>
      operationsApi.listCustomerExceptions(customer._id, {
        exceptionType: typeFilter,
        status: statusFilter,
      }),
  });

  const subsQuery = useQuery({
    queryKey: ['customer-subscriptions', customer._id],
    queryFn: () => customerSubscriptionApi.listForCustomer(customer._id),
  });

  const productsQuery = useQuery({
    queryKey: ['products', 'ACTIVE', 'for-exception'],
    queryFn: () => productApi.list({ status: 'ACTIVE', limit: 100 }),
  });

  const auditDetailQuery = useQuery({
    queryKey: ['delivery-exception-detail', auditTargetId],
    queryFn: () => operationsApi.getDeliveryExceptionDetail(auditTargetId!),
    enabled: Boolean(auditTargetId),
  });

  const activeSubs = useMemo(
    () => (subsQuery.data?.items ?? []).filter((s) => s.status === 'ACTIVE'),
    [subsQuery.data]
  );
  const activeProducts = useMemo(
    () => productsQuery.data?.items ?? [],
    [productsQuery.data]
  );

  const selectedSub = activeSubs.find((s) => s._id === customerSubscriptionId) ?? null;
  const selectedProduct = useMemo(() => {
    if (exceptionType === 'QUANTITY_OVERRIDE') {
      return selectedSub?.product ?? null;
    }
    if (exceptionType === 'EXTRA_REQUIREMENT') {
      return activeProducts.find((p) => p._id === productId) ?? null;
    }
    return null;
  }, [activeProducts, exceptionType, productId, selectedSub]);

  const invalidateRelated = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['customer-exceptions', customer._id] }),
      queryClient.invalidateQueries({ queryKey: ['customer-detail', customer._id] }),
      queryClient.invalidateQueries({
        queryKey: ['customer-monthly-calendar', customer._id],
      }),
      queryClient.invalidateQueries({ queryKey: ['daily-requirements'] }),
      queryClient.invalidateQueries({ queryKey: ['shop-deliveries'] }),
      queryClient.invalidateQueries({ queryKey: ['shop-deliveries-summary'] }),
      queryClient.invalidateQueries({ queryKey: ['shop-dashboard'] }),
      queryClient.invalidateQueries({ queryKey: ['operations-calendar'] }),
      queryClient.invalidateQueries({ queryKey: ['operations-summary'] }),
    ]);
  };

  const openCreateModal = (type: CustomerDeliveryExceptionType) => {
    setEditingException(null);
    setExceptionType(type);
    setFormError(null);
    setPreviewData(null);

    const defaultSub = activeSubs[0] ?? null;
    const defaultProd = activeProducts[0] ?? null;

    setCustomerSubscriptionId(defaultSub?._id ?? '');
    setProductId(defaultProd?._id ?? '');
    setStartDate(todayIst);
    setEndDateInclusive(
      type === 'VACATION' ? addDaysToIsoDate(todayIst, 2) : todayIst
    );
    setApplicableShift(
      type === 'EXTRA_REQUIREMENT'
        ? customer.preferredShift === 'EVENING'
          ? 'EVENING'
          : 'MORNING'
        : 'ALL_SHIFTS'
    );
    setRecurrenceMode('SINGLE_DATE');
    setSelectedWeekdays(['SATURDAY', 'SUNDAY']);
    setReason(
      type === 'VACATION'
        ? 'Out of town'
        : type === 'SKIP_DELIVERY'
        ? 'Customer requested skip'
        : type === 'QUANTITY_OVERRIDE'
        ? 'Temporary quantity change'
        : 'Extra milk needed'
    );
    setNotes('');

    if (type === 'QUANTITY_OVERRIDE' && defaultSub?.product && defaultSub.currentRevision) {
      setQtyUnit(defaultSub.product.displayUnit);
      setQtyInput(
        formatBaseQuantityForInput(
          defaultSub.currentRevision.quantityBase,
          defaultSub.product.displayUnit
        )
      );
    } else if (type === 'EXTRA_REQUIREMENT' && defaultProd) {
      setQtyUnit(defaultProd.displayUnit);
      setQtyInput(
        formatBaseQuantityForInput(
          defaultProd.minimumQuantityBase,
          defaultProd.displayUnit
        )
      );
    }

    setModalOpen(true);
  };

  const openEditModal = (exc: CustomerDeliveryExceptionRecord) => {
    setEditingException(exc);
    setExceptionType(exc.exceptionType);
    setCustomerSubscriptionId(exc.customerSubscriptionId ?? '');
    setProductId(exc.productId ?? '');
    setStartDate(exc.startDate);
    setEndDateInclusive(exc.endDateInclusive);
    setApplicableShift(exc.applicableShift);
    setRecurrenceMode(exc.recurrenceMode ?? 'SINGLE_DATE');
    setSelectedWeekdays(
      exc.selectedWeekdays && exc.selectedWeekdays.length > 0
        ? exc.selectedWeekdays
        : ['SATURDAY', 'SUNDAY']
    );
    setReason(exc.reason);
    setNotes(exc.notes ?? '');
    setFormError(null);
    setPreviewData(null);

    const prod = exc.product;
    if (exc.exceptionType === 'QUANTITY_OVERRIDE' && exc.overrideQuantityBase && prod) {
      setQtyUnit(prod.displayUnit);
      setQtyInput(formatBaseQuantityForInput(exc.overrideQuantityBase, prod.displayUnit));
    } else if (exc.exceptionType === 'EXTRA_REQUIREMENT' && exc.extraQuantityBase && prod) {
      setQtyUnit(prod.displayUnit);
      setQtyInput(formatBaseQuantityForInput(exc.extraQuantityBase, prod.displayUnit));
    }

    setModalOpen(true);
  };

  const buildValidatedQuantityBase = (): number | null => {
    if (exceptionType !== 'QUANTITY_OVERRIDE' && exceptionType !== 'EXTRA_REQUIREMENT') {
      return null;
    }
    const parsed = parseDecimalQuantityToBase(qtyInput, qtyUnit);
    if (!parsed.ok) {
      setFormError(parsed.error);
      return null;
    }
    return parsed.quantityBase;
  };

  const previewMutation = useMutation({
    mutationFn: async () => {
      const effectiveEnd =
        exceptionType === 'EXTRA_REQUIREMENT' && recurrenceMode === 'SINGLE_DATE'
          ? startDate
          : endDateInclusive;

      const qtyBase = buildValidatedQuantityBase();
      if (
        (exceptionType === 'QUANTITY_OVERRIDE' || exceptionType === 'EXTRA_REQUIREMENT') &&
        qtyBase === null
      ) {
        throw new Error('Please enter a valid quantity.');
      }

      if (exceptionType === 'QUANTITY_OVERRIDE' && !customerSubscriptionId) {
        throw new Error('Select a recurring customer subscription to override.');
      }
      if (exceptionType === 'EXTRA_REQUIREMENT' && !productId) {
        throw new Error('Select a product for the planned extra.');
      }
      if (
        exceptionType === 'EXTRA_REQUIREMENT' &&
        recurrenceMode === 'SELECTED_WEEKDAYS' &&
        selectedWeekdays.length === 0
      ) {
        throw new Error('Select at least one weekday for recurring extra milk.');
      }

      return operationsApi.previewCustomerDeliveryException({
        customerId: customer._id,
        exceptionType,
        scopeType:
          exceptionType === 'QUANTITY_OVERRIDE'
            ? 'SPECIFIC_SUBSCRIPTION'
            : exceptionType === 'EXTRA_REQUIREMENT'
            ? 'SPECIFIC_PRODUCT'
            : 'ALL_CUSTOMER_SUBSCRIPTIONS',
        customerSubscriptionId:
          exceptionType === 'QUANTITY_OVERRIDE' ? customerSubscriptionId : null,
        productId: exceptionType === 'EXTRA_REQUIREMENT' ? productId : null,
        startDate,
        endDateInclusive: effectiveEnd,
        applicableShift,
        overrideQuantityBase: exceptionType === 'QUANTITY_OVERRIDE' ? qtyBase : null,
        extraQuantityBase: exceptionType === 'EXTRA_REQUIREMENT' ? qtyBase : null,
        recurrenceMode: exceptionType === 'EXTRA_REQUIREMENT' ? recurrenceMode : null,
        selectedWeekdays:
          exceptionType === 'EXTRA_REQUIREMENT' && recurrenceMode === 'SELECTED_WEEKDAYS'
            ? selectedWeekdays
            : undefined,
        reason: reason.trim() || undefined,
        excludeExceptionId: editingException?._id,
      });
    },
    onSuccess: (data) => {
      setFormError(null);
      setPreviewData(data);
    },
    onError: (err) => {
      setPreviewData(null);
      setFormError(
        err instanceof ApiClientError || err instanceof Error
          ? err.message
          : 'Unable to preview exception impact.'
      );
    },
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      const effectiveEnd =
        exceptionType === 'EXTRA_REQUIREMENT' && recurrenceMode === 'SINGLE_DATE'
          ? startDate
          : endDateInclusive;

      const qtyBase = buildValidatedQuantityBase();
      if (
        (exceptionType === 'QUANTITY_OVERRIDE' || exceptionType === 'EXTRA_REQUIREMENT') &&
        qtyBase === null
      ) {
        throw new Error('Please enter a valid quantity.');
      }

      if (!reason.trim()) {
        throw new Error('Please provide a clear operational reason.');
      }

      if (editingException) {
        return operationsApi.updateCustomerDeliveryException(editingException._id, {
          startDate,
          endDateInclusive: effectiveEnd,
          applicableShift,
          overrideQuantityBase:
            exceptionType === 'QUANTITY_OVERRIDE' ? qtyBase ?? undefined : undefined,
          extraQuantityBase:
            exceptionType === 'EXTRA_REQUIREMENT' ? qtyBase ?? undefined : undefined,
          reason: reason.trim(),
          notes: notes.trim() || null,
          expectedVersion: editingException.version,
          autoReconcileToday: true,
        });
      }

      return operationsApi.createCustomerDeliveryException(customer._id, {
        exceptionType,
        scopeType:
          exceptionType === 'QUANTITY_OVERRIDE'
            ? 'SPECIFIC_SUBSCRIPTION'
            : exceptionType === 'EXTRA_REQUIREMENT'
            ? 'SPECIFIC_PRODUCT'
            : 'ALL_CUSTOMER_SUBSCRIPTIONS',
        customerSubscriptionId:
          exceptionType === 'QUANTITY_OVERRIDE' ? customerSubscriptionId : null,
        productId: exceptionType === 'EXTRA_REQUIREMENT' ? productId : null,
        startDate,
        endDateInclusive: effectiveEnd,
        applicableShift,
        overrideQuantityBase: exceptionType === 'QUANTITY_OVERRIDE' ? qtyBase : null,
        extraQuantityBase: exceptionType === 'EXTRA_REQUIREMENT' ? qtyBase : null,
        recurrenceMode: exceptionType === 'EXTRA_REQUIREMENT' ? recurrenceMode : null,
        selectedWeekdays:
          exceptionType === 'EXTRA_REQUIREMENT' && recurrenceMode === 'SELECTED_WEEKDAYS'
            ? selectedWeekdays
            : undefined,
        reason: reason.trim(),
        notes: notes.trim() || null,
        autoReconcileToday: true,
      });
    },
    onSuccess: async () => {
      setModalOpen(false);
      setPreviewData(null);
      setBanner({
        type: 'success',
        text: editingException
          ? 'Delivery exception updated and today’s sheet reconciled.'
          : `${formatExceptionTypeLabel(exceptionType)} saved and reconciled.`,
      });
      await invalidateRelated();
    },
    onError: (err) => {
      setFormError(
        err instanceof ApiClientError || err instanceof Error
          ? err.message
          : 'Unable to save exception.'
      );
    },
  });

  const endEarlyMutation = useMutation({
    mutationFn: () =>
      operationsApi.endCustomerExceptionEarly(endEarlyTarget!._id, {
        endDateInclusive: endEarlyDate,
        reason: endEarlyReason.trim() || 'Ended early',
        expectedVersion: endEarlyTarget!.version,
      }),
    onSuccess: async () => {
      setEndEarlyTarget(null);
      setBanner({
        type: 'success',
        text: 'Exception ended early and delivery schedule updated.',
      });
      await invalidateRelated();
    },
    onError: (err) => {
      setBanner({
        type: 'error',
        text:
          err instanceof ApiClientError ? err.message : 'Unable to end exception early.',
      });
    },
  });

  const cancelMutation = useMutation({
    mutationFn: () =>
      operationsApi.cancelCustomerDeliveryException(cancelTarget!._id, {
        reason: cancelReason.trim() || 'Cancelled by shop owner',
        expectedVersion: cancelTarget!.version,
        restorePendingToday,
      }),
    onSuccess: async () => {
      setCancelTarget(null);
      setBanner({
        type: 'success',
        text: 'Exception cancelled and eligible pending items reconciled.',
      });
      await invalidateRelated();
    },
    onError: (err) => {
      setBanner({
        type: 'error',
        text: err instanceof ApiClientError ? err.message : 'Unable to cancel exception.',
      });
    },
  });

  const handleModalSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!previewData) {
      previewMutation.mutate();
      return;
    }
    saveMutation.mutate();
  };

  const resetPreview = () => {
    if (previewData) setPreviewData(null);
  };

  const vacationStatus = exceptionsQuery.data?.vacationStatus;
  const items = exceptionsQuery.data?.items ?? [];

  return (
    <div className="space-y-5">
      {banner && (
        <div
          role="status"
          className={`rounded-2xl border p-3.5 text-xs font-medium flex items-center justify-between gap-2 ${
            banner.type === 'error'
              ? 'border-red-200 bg-red-50 text-red-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-900'
          }`}
        >
          <span>{banner.text}</span>
          <button type="button" onClick={() => setBanner(null)} className="cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Vacation Status & Quick Actions */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Customer Vacations, Skips &amp; Temporary Delivery Changes
            </h3>
            <p className="mt-0.5 text-xs text-slate-600">
              Schedule temporary vacations, single-date skips, quantity overrides, or planned extra
              milk without altering permanent subscription plans.
            </p>
          </div>
          {!isReadOnly && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => openCreateModal('VACATION')}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer whitespace-nowrap"
              >
                <Palmtree className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Schedule Vacation</span>
              </button>
              <button
                type="button"
                onClick={() => openCreateModal('SKIP_DELIVERY')}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
              >
                <CalendarOff className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
                <span>Skip Delivery</span>
              </button>
              <button
                type="button"
                onClick={() => openCreateModal('QUANTITY_OVERRIDE')}
                disabled={activeSubs.length === 0}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-sky-700" aria-hidden="true" />
                <span>Temp Qty Change</span>
              </button>
              <button
                type="button"
                onClick={() => openCreateModal('EXTRA_REQUIREMENT')}
                disabled={activeProducts.length === 0}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
                <span>Extra Milk</span>
              </button>
            </div>
          )}
        </div>

        {vacationStatus && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 rounded-xl bg-slate-50 border border-slate-200/70 p-4 text-xs">
            <div>
              <p className="text-[11px] font-medium text-slate-500">Today&apos;s Vacation Status</p>
              <p className="mt-1 font-semibold text-slate-900">
                {vacationStatus.isOnVacationToday && vacationStatus.activeVacation
                  ? `On Vacation (${vacationStatus.activeVacation.startDate} to ${vacationStatus.activeVacation.endDateInclusive})`
                  : 'Delivering Normally'}
              </p>
              {vacationStatus.activeVacation && (
                <p className="mt-0.5 text-[11px] text-amber-800">
                  {formatShiftScopeLabel(vacationStatus.activeVacation.applicableShift)} ·{' '}
                  {vacationStatus.activeVacation.reason}
                </p>
              )}
            </div>
            <div>
              <p className="text-[11px] font-medium text-slate-500">
                Next Eligible Delivery
              </p>
              <p className="mt-1 font-mono font-semibold text-teal-800 tabular-nums">
                {vacationStatus.nextEligibleDeliveryDate ?? 'No upcoming scheduled date'}
              </p>
              {vacationStatus.nextEligibleDeliveryShifts.length > 0 && (
                <p className="mt-0.5 text-[11px] text-slate-600">
                  Shifts: {vacationStatus.nextEligibleDeliveryShifts.join(', ')}
                </p>
              )}
            </div>
            <div>
              <p className="text-[11px] font-medium text-slate-500">
                Active &amp; Upcoming Exceptions
              </p>
              <p className="mt-1 font-mono font-semibold text-slate-900 tabular-nums">
                {vacationStatus.activeExceptionsCount} total ·{' '}
                {vacationStatus.upcomingVacations.length} upcoming vacation(s)
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Filters & List */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h4 className="text-sm font-semibold text-slate-900">
            Exception &amp; Temporary Change Records
          </h4>
          <div className="flex flex-wrap gap-2">
            <select
              aria-label="Filter by exception type"
              value={typeFilter}
              onChange={(e) =>
                setTypeFilter(e.target.value as 'ALL' | CustomerDeliveryExceptionType)
              }
              className="min-h-[38px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs"
            >
              <option value="ALL">All Types</option>
              <option value="VACATION">Vacations</option>
              <option value="SKIP_DELIVERY">Skip Delivery</option>
              <option value="QUANTITY_OVERRIDE">Quantity Overrides</option>
              <option value="EXTRA_REQUIREMENT">Planned Extras</option>
            </select>
            <select
              aria-label="Filter by exception status"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'ALL' | 'SCHEDULED' | 'CANCELLED')
              }
              className="min-h-[38px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs"
            >
              <option value="ALL">All Statuses</option>
              <option value="SCHEDULED">Scheduled / Active</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>
        </div>

        {exceptionsQuery.isLoading && <LoadingState label="Loading customer exceptions" />}

        {exceptionsQuery.isError && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
            {exceptionsQuery.error instanceof Error
              ? exceptionsQuery.error.message
              : 'Unable to load customer exceptions.'}
          </div>
        )}

        {exceptionsQuery.data && items.length === 0 && (
          <EmptyState
            title="No customer delivery exceptions found"
            description="Schedule a vacation, single-day skip, temporary quantity change, or planned extra milk above."
          />
        )}

        {items.length > 0 && (
          <div className="space-y-3">
            {items.map((item) => {
              const canMutate =
                !isReadOnly &&
                item.status === 'SCHEDULED' &&
                (item.displayState === 'UPCOMING' || item.displayState === 'IN_EFFECT');

              return (
                <article
                  key={item._id}
                  className="rounded-xl border border-slate-200 p-4 space-y-2.5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900">
                          {formatExceptionTypeLabel(item.exceptionType)}
                        </span>
                        <span className="font-mono text-xs text-slate-600 tabular-nums">
                          {item.startDate === item.endDateInclusive
                            ? item.startDate
                            : `${item.startDate} → ${item.endDateInclusive}`}
                        </span>
                        <span className="text-xs font-medium text-slate-600">
                          · {formatShiftScopeLabel(item.applicableShift)}
                        </span>
                      </div>

                      {item.subscription && (
                        <p className="text-xs text-slate-700">
                          Subscription: {item.subscription.subscriptionCode} (
                          {item.subscription.deliveryShift})
                          {item.product ? ` · ${item.product.name}` : ''}
                        </p>
                      )}
                      {!item.subscription && item.product && (
                        <p className="text-xs text-slate-700">
                          Product: {item.product.name} ({item.product.productCode})
                        </p>
                      )}

                      {item.exceptionType === 'QUANTITY_OVERRIDE' &&
                        item.overrideQuantityBase &&
                        item.product && (
                          <p className="font-mono text-xs font-semibold text-sky-800 tabular-nums">
                            Temporary Quantity:{' '}
                            {formatQuantityWithUnit(
                              item.overrideQuantityBase,
                              item.product.baseUnit,
                              item.product.displayUnit
                            )}
                          </p>
                        )}

                      {item.exceptionType === 'EXTRA_REQUIREMENT' &&
                        item.extraQuantityBase &&
                        item.product && (
                          <p className="font-mono text-xs font-semibold text-teal-800 tabular-nums">
                            Extra Quantity:{' '}
                            {formatQuantityWithUnit(
                              item.extraQuantityBase,
                              item.product.baseUnit,
                              item.product.displayUnit
                            )}
                            {item.recurrenceMode === 'SELECTED_WEEKDAYS' &&
                            item.selectedWeekdays?.length
                              ? ` · Weekdays: ${item.selectedWeekdays
                                  .map((w) => w.slice(0, 3))
                                  .join(', ')}`
                              : ''}
                          </p>
                        )}

                      <p className="text-xs text-slate-700">
                        Reason: <span className="font-medium">{item.reason}</span>
                        {item.notes ? ` · Note: ${item.notes}` : ''}
                      </p>
                      {item.nextResumptionDate && item.status === 'SCHEDULED' && (
                        <p className="font-mono text-[11px] text-teal-700">
                          Expected next regular resumption: {item.nextResumptionDate}
                        </p>
                      )}
                      {item.status === 'CANCELLED' && item.cancellationReason && (
                        <p className="text-[11px] text-slate-500">
                          Cancelled: {item.cancellationReason} (
                          {formatIstDate(item.cancelledAt, true)})
                        </p>
                      )}
                    </div>

                    <StatusText status={item.displayState} />
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setAuditTargetId(item._id)}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <History className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Audit History</span>
                    </button>

                    {canMutate && (
                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Edit</span>
                      </button>
                    )}

                    {canMutate && item.displayState === 'IN_EFFECT' && (
                      <button
                        type="button"
                        onClick={() => {
                          setEndEarlyTarget(item);
                          setEndEarlyDate(todayIst);
                          setEndEarlyReason('Customer resumed early');
                        }}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
                      >
                        <span>End Early</span>
                      </button>
                    )}

                    {canMutate && (
                      <button
                        type="button"
                        onClick={() => {
                          setCancelTarget(item);
                          setCancelReason('');
                          setRestorePendingToday(true);
                        }}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                      >
                        <span>Cancel</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Create / Edit Exception Modal with Mandatory Impact Preview */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  {editingException
                    ? `Edit ${formatExceptionTypeLabel(exceptionType)}`
                    : `Schedule ${formatExceptionTypeLabel(exceptionType)}`}
                </h2>
                <p className="text-xs text-slate-500">
                  {customer.customerCode} · {customer.fullName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close"
                className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleModalSubmit} className="p-5 space-y-4">
              {formError && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                  {formError}
                </div>
              )}

              {!editingException && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Exception Type
                  </label>
                  <select
                    value={exceptionType}
                    onChange={(e) => {
                      const next = e.target.value as CustomerDeliveryExceptionType;
                      setExceptionType(next);
                      resetPreview();
                    }}
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="VACATION">Customer Vacation (Pause Deliveries)</option>
                    <option value="SKIP_DELIVERY">Skip Delivery</option>
                    {activeSubs.length > 0 && (
                      <option value="QUANTITY_OVERRIDE">Temporary Quantity Change</option>
                    )}
                    {activeProducts.length > 0 && (
                      <option value="EXTRA_REQUIREMENT">Extra Milk / Planned Extra</option>
                    )}
                  </select>
                </div>
              )}

              {exceptionType === 'QUANTITY_OVERRIDE' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Target Recurring Subscription
                  </label>
                  <select
                    required
                    disabled={Boolean(editingException)}
                    value={customerSubscriptionId}
                    onChange={(e) => {
                      setCustomerSubscriptionId(e.target.value);
                      const sub = activeSubs.find((s) => s._id === e.target.value);
                      if (sub?.product && sub.currentRevision) {
                        setQtyUnit(sub.product.displayUnit);
                        setQtyInput(
                          formatBaseQuantityForInput(
                            sub.currentRevision.quantityBase,
                            sub.product.displayUnit
                          )
                        );
                      }
                      resetPreview();
                    }}
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
                  >
                    {activeSubs.map((sub) => (
                      <option key={sub._id} value={sub._id}>
                        {sub.product?.name ?? 'Product'} · {sub.deliveryShift} (
                        {sub.currentRevision && sub.product
                          ? formatQuantityWithUnit(
                              sub.currentRevision.quantityBase,
                              sub.product.baseUnit,
                              sub.product.displayUnit
                            )
                          : ''}
                        )
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {exceptionType === 'EXTRA_REQUIREMENT' && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Product
                    </label>
                    <select
                      required
                      disabled={Boolean(editingException)}
                      value={productId}
                      onChange={(e) => {
                        setProductId(e.target.value);
                        const prod = activeProducts.find((p) => p._id === e.target.value);
                        if (prod) {
                          setQtyUnit(prod.displayUnit);
                          setQtyInput(
                            formatBaseQuantityForInput(
                              prod.minimumQuantityBase,
                              prod.displayUnit
                            )
                          );
                        }
                        resetPreview();
                      }}
                      className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
                    >
                      {activeProducts.map((p) => (
                        <option key={p._id} value={p._id}>
                          {p.name} ({p.productCode})
                        </option>
                      ))}
                    </select>
                  </div>

                  {!editingException && (
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Extra Schedule Pattern
                      </label>
                      <select
                        value={recurrenceMode}
                        onChange={(e) => {
                          setRecurrenceMode(e.target.value as ExtraRecurrenceMode);
                          resetPreview();
                        }}
                        className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                      >
                        <option value="SINGLE_DATE">Single Date</option>
                        <option value="DATE_RANGE">Date Range (Every Day in Range)</option>
                        <option value="SELECTED_WEEKDAYS">Selected Weekdays in Range</option>
                      </select>
                    </div>
                  )}

                  {recurrenceMode === 'SELECTED_WEEKDAYS' && (
                    <div>
                      <p className="block text-xs font-medium text-slate-700 mb-1.5">
                        Select Weekdays
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {WEEKDAY_OPTIONS.map((w) => {
                          const active = selectedWeekdays.includes(w.value);
                          return (
                            <button
                              key={w.value}
                              type="button"
                              onClick={() => {
                                setSelectedWeekdays((prev) =>
                                  prev.includes(w.value)
                                    ? prev.filter((x) => x !== w.value)
                                    : [...prev, w.value]
                                );
                                resetPreview();
                              }}
                              className={`min-h-[36px] rounded-lg border px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                                active
                                  ? 'border-teal-700 bg-teal-50 text-teal-900'
                                  : 'border-slate-300 text-slate-700'
                              }`}
                            >
                              {w.short}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </>
              )}

              {/* Dates & Shift */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {exceptionType === 'EXTRA_REQUIREMENT' && recurrenceMode === 'SINGLE_DATE'
                      ? 'Delivery Date'
                      : 'Start Date'}
                  </label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => {
                      setStartDate(e.target.value);
                      if (endDateInclusive < e.target.value) {
                        setEndDateInclusive(e.target.value);
                      }
                      resetPreview();
                    }}
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
                  />
                </div>

                {!(exceptionType === 'EXTRA_REQUIREMENT' && recurrenceMode === 'SINGLE_DATE') && (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      End Date (Inclusive)
                    </label>
                    <input
                      type="date"
                      required
                      min={startDate}
                      value={endDateInclusive}
                      onChange={(e) => {
                        setEndDateInclusive(e.target.value);
                        resetPreview();
                      }}
                      className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Applicable Shift
                </label>
                <select
                  value={applicableShift}
                  onChange={(e) => {
                    setApplicableShift(e.target.value as ExceptionApplicableShift);
                    resetPreview();
                  }}
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {exceptionType !== 'EXTRA_REQUIREMENT' && (
                    <option value="ALL_SHIFTS">All Shifts (Morning &amp; Evening)</option>
                  )}
                  <option value="MORNING">Morning Shift Only</option>
                  <option value="EVENING">Evening Shift Only</option>
                </select>
              </div>

              {/* Quantity Input for Override / Extra */}
              {(exceptionType === 'QUANTITY_OVERRIDE' || exceptionType === 'EXTRA_REQUIREMENT') &&
                selectedProduct && (
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          {exceptionType === 'QUANTITY_OVERRIDE'
                            ? 'Temporary Quantity'
                            : 'Extra Quantity'}
                        </label>
                        <input
                          type="text"
                          required
                          value={qtyInput}
                          onChange={(e) => {
                            setQtyInput(e.target.value);
                            resetPreview();
                          }}
                          className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Unit
                        </label>
                        <select
                          value={qtyUnit}
                          onChange={(e) => {
                            setQtyUnit(e.target.value as ProductDisplayUnit);
                            resetPreview();
                          }}
                          className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                        >
                          {getUnitInputOptions(selectedProduct.baseUnit).map((u) => (
                            <option key={u.value} value={u.value}>
                              {u.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {getQuickQuantityPresets(selectedProduct.baseUnit).map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => {
                            const targetUnit =
                              selectedProduct.baseUnit === 'ML'
                                ? 'LITRE'
                                : selectedProduct.baseUnit === 'GRAM'
                                ? 'KG'
                                : selectedProduct.displayUnit;
                            setQtyUnit(targetUnit);
                            setQtyInput(
                              formatBaseQuantityForInput(preset.quantityBase, targetUnit)
                            );
                            resetPreview();
                          }}
                          className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Reason (Required for Audit Trail)
                </label>
                <input
                  type="text"
                  required
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g. Family out of station for wedding"
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Notes (Optional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Additional delivery notes..."
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              {/* Mandatory Preview Impact Panel */}
              {previewData && (
                <div className="rounded-xl border border-teal-200 bg-teal-50/60 p-4 space-y-2.5 text-xs">
                  <div className="flex items-center gap-1.5 font-semibold text-teal-900">
                    <CheckCircle2 className="h-4 w-4 text-teal-700" aria-hidden="true" />
                    <span>Impact Preview Confirmed</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 font-mono tabular-nums text-slate-800">
                    <p>Affected Days: {previewData.affectedDaysCount}</p>
                    <p>Scheduled Occurrences: {previewData.affectedOccurrencesCount}</p>
                    <p>Already Suppressed: {previewData.alreadySuppressedOccurrencesCount}</p>
                    <p>
                      Est. Charge Delta: {formatPaiseToInr(previewData.estimatedChargeDeltaPaise)}
                    </p>
                    <p>Pending Sheet Items Today: {previewData.existingPendingItemsCount}</p>
                    <p>Protected Completed Items: {previewData.existingProtectedCompletedItemsCount}</p>
                  </div>
                  {previewData.nextEligibleDeliveryDate && (
                    <p className="font-mono text-[11px] text-teal-800">
                      Next eligible delivery: {previewData.nextEligibleDeliveryDate} (
                      {previewData.nextEligibleDeliveryShifts.join(', ')})
                    </p>
                  )}
                  {previewData.overlappingExceptions.length > 0 && (
                    <div className="rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-amber-950 space-y-1">
                      <p className="font-semibold flex items-center gap-1">
                        <AlertTriangle className="h-3.5 w-3.5 text-amber-700" />
                        <span>Overlapping Exceptions Detected</span>
                      </p>
                      {previewData.overlappingExceptions.map((ov) => (
                        <p key={ov._id} className="text-[11px]">
                          {formatExceptionTypeLabel(ov.exceptionType)} ({ov.startDate} →{' '}
                          {ov.endDateInclusive}) · {ov.reason}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="flex flex-wrap justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[40px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={previewMutation.isPending}
                  onClick={() => previewMutation.mutate()}
                  className="min-h-[40px] rounded-xl border border-teal-700 bg-white px-4 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-50 disabled:opacity-50 cursor-pointer"
                >
                  {previewMutation.isPending
                    ? 'Calculating...'
                    : previewData
                    ? 'Refresh Preview'
                    : 'Preview Impact'}
                </button>
                {previewData && (
                  <button
                    type="submit"
                    disabled={saveMutation.isPending}
                    className="min-h-[40px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
                  >
                    {saveMutation.isPending
                      ? 'Saving...'
                      : editingException
                      ? 'Confirm & Update'
                      : 'Confirm & Save'}
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      {/* End Early Modal */}
      {endEarlyTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
            <h2 className="text-base font-semibold text-slate-900">
              End {formatExceptionTypeLabel(endEarlyTarget.exceptionType)} Early
            </h2>
            <p className="text-xs text-slate-600">
              Adjust the final inclusive date so normal deliveries resume immediately after.
            </p>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                New Final Date (Inclusive)
              </label>
              <input
                type="date"
                min={endEarlyTarget.startDate}
                max={endEarlyTarget.endDateInclusive}
                value={endEarlyDate}
                onChange={(e) => setEndEarlyDate(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Reason
              </label>
              <input
                type="text"
                value={endEarlyReason}
                onChange={(e) => setEndEarlyReason(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEndEarlyTarget(null)}
                className="min-h-[40px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                disabled={endEarlyMutation.isPending}
                onClick={() => endEarlyMutation.mutate()}
                className="min-h-[40px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                {endEarlyMutation.isPending ? 'Saving...' : 'Confirm End Early'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Modal */}
      {cancelTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
            <h2 className="text-base font-semibold text-slate-900">
              Cancel {formatExceptionTypeLabel(cancelTarget.exceptionType)}
            </h2>
            <p className="text-xs text-slate-600">
              Cancelling removes this scheduled exception and reconciles today&apos;s uncompleted
              sheet items safely. Already delivered items remain untouched.
            </p>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Cancellation Reason (Optional)
              </label>
              <input
                type="text"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="e.g. Trip postponed"
                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <label className="flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={restorePendingToday}
                onChange={(e) => setRestorePendingToday(e.target.checked)}
                className="h-4 w-4 rounded text-teal-700"
              />
              <span>Restore today&apos;s auto-cancelled pending deliveries if sheet exists</span>
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="min-h-[40px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Keep Exception
              </button>
              <button
                type="button"
                disabled={cancelMutation.isPending}
                onClick={() => cancelMutation.mutate()}
                className="min-h-[40px] rounded-xl bg-red-700 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                {cancelMutation.isPending ? 'Cancelling...' : 'Confirm Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Audit History Modal */}
      {auditTargetId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                Exception Audit Trail
              </h2>
              <button
                type="button"
                onClick={() => setAuditTargetId(null)}
                className="cursor-pointer text-slate-500"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {auditDetailQuery.isLoading && <LoadingState label="Loading audit events" />}
            {auditDetailQuery.data && (
              <div className="space-y-2.5 text-xs">
                {auditDetailQuery.data.events.length === 0 ? (
                  <p className="text-slate-500">No audit events recorded.</p>
                ) : (
                  auditDetailQuery.data.events.map((ev) => (
                    <div
                      key={ev._id}
                      className="rounded-xl border border-slate-200 p-3 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-900">{ev.eventType}</span>
                        <span className="font-mono text-[11px] text-slate-500">
                          {formatIstDate(ev.createdAt, true)}
                        </span>
                      </div>
                      {ev.reason && <p className="text-slate-700">{ev.reason}</p>}
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
