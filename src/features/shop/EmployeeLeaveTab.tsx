import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  CalendarPlus,
  CheckCircle2,
  Edit3,
  History,
  UserCheck,
  X,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { EmptyState } from '../../components/EmptyState';
import { LoadingState } from '../../components/LoadingState';
import { StatusText } from '../../components/StatusText';
import { ApiClientError } from '../../services/apiClient';
import { operationsApi } from '../../services/operationsApi';
import type {
  DeliveryRouteRecord,
  EmployeeLeavePreview,
  EmployeeLeaveRecord,
  EmployeeLeaveType,
  EmployeeProfileRecord,
  ExceptionApplicableShift,
  LeaveReplacementStrategy,
  TemporaryAssignmentScope,
  TemporaryDeliveryAssignmentRecord,
} from '../../types/api';
import {
  addDaysToIsoDate,
  formatIstDate,
  formatLeaveTypeLabel,
  formatShiftScopeLabel,
  getTodayIstIsoDate,
} from '../../utils/formatters';

interface EmployeeLeaveTabProps {
  employee: EmployeeProfileRecord;
  otherActiveEmployees: EmployeeProfileRecord[];
  routes: DeliveryRouteRecord[];
  isReadOnly: boolean;
}

export function EmployeeLeaveTab({
  employee,
  otherActiveEmployees,
  isReadOnly,
}: EmployeeLeaveTabProps) {
  const { t } = useTranslation(['shop', 'common']);
  const queryClient = useQueryClient();
  const todayIst = getTodayIstIsoDate();

  const [statusFilter, setStatusFilter] = useState<'ALL' | 'SCHEDULED' | 'CANCELLED'>('ALL');
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  // Schedule / Edit Leave Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingLeave, setEditingLeave] = useState<EmployeeLeaveRecord | null>(null);
  const [leaveType, setLeaveType] = useState<EmployeeLeaveType>('PLANNED');
  const [startDate, setStartDate] = useState(todayIst);
  const [endDateInclusive, setEndDateInclusive] = useState(todayIst);
  const [applicableShift, setApplicableShift] =
    useState<ExceptionApplicableShift>('ALL_SHIFTS');
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');
  const [previewData, setPreviewData] = useState<EmployeeLeavePreview | null>(null);

  // Replacement Coverage Selection
  const [replacementStrategy, setReplacementStrategy] =
    useState<LeaveReplacementStrategy>('SINGLE_EMPLOYEE');
  const [singleReplacementId, setSingleReplacementId] = useState('');
  const [routeAssignmentsMap, setRouteAssignmentsMap] = useState<Record<string, string>>({});
  const [customerAssignmentsMap, setCustomerAssignmentsMap] = useState<
    Record<string, string>
  >({});
  const [splitRows, setSplitRows] = useState<
    Array<{
      assignmentScope: TemporaryAssignmentScope;
      customerId: string;
      routeId: string;
      replacementEmployeeId: string;
    }>
  >([]);
  const [formError, setFormError] = useState<string | null>(null);

  // Assign Coverage Modal for existing leave
  const [coverageLeave, setCoverageLeave] = useState<EmployeeLeaveRecord | null>(null);
  const [coveragePreview, setCoveragePreview] = useState<EmployeeLeavePreview | null>(null);

  // Inline Update Assignment Modal
  const [editAssignment, setEditAssignment] =
    useState<TemporaryDeliveryAssignmentRecord | null>(null);
  const [editAssignmentEmpId, setEditAssignmentEmpId] = useState('');
  const [editAssignmentReason, setEditAssignmentReason] = useState('');

  // End Early / Cancel / Audit
  const [endEarlyTarget, setEndEarlyTarget] = useState<EmployeeLeaveRecord | null>(null);
  const [endEarlyDate, setEndEarlyDate] = useState(todayIst);
  const [endEarlyReason, setEndEarlyReason] = useState(() =>
    t('shop:staff.leaves.endEarlyModal.defaultReason')
  );

  const [cancelTarget, setCancelTarget] = useState<EmployeeLeaveRecord | null>(null);
  const [cancelReason, setCancelReason] = useState('');

  const [auditLeaveId, setAuditLeaveId] = useState<string | null>(null);

  const leavesQuery = useQuery({
    queryKey: ['employee-leaves', employee._id, statusFilter],
    queryFn: () => operationsApi.listEmployeeLeaves(employee._id, { status: statusFilter }),
  });

  const auditQuery = useQuery({
    queryKey: ['employee-leave-detail', auditLeaveId],
    queryFn: () => operationsApi.getEmployeeLeaveDetail(auditLeaveId!),
    enabled: Boolean(auditLeaveId),
  });

  const invalidateAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['employee-leaves', employee._id] }),
      queryClient.invalidateQueries({ queryKey: ['shop-employee-detail', employee._id] }),
      queryClient.invalidateQueries({ queryKey: ['daily-requirements'] }),
      queryClient.invalidateQueries({ queryKey: ['shop-deliveries'] }),
      queryClient.invalidateQueries({ queryKey: ['shop-deliveries-summary'] }),
      queryClient.invalidateQueries({ queryKey: ['shop-dashboard'] }),
      queryClient.invalidateQueries({ queryKey: ['operations-calendar'] }),
      queryClient.invalidateQueries({ queryKey: ['operations-summary'] }),
    ]);
  };

  const resetCoverageInputs = () => {
    setReplacementStrategy('SINGLE_EMPLOYEE');
    setSingleReplacementId('');
    setRouteAssignmentsMap({});
    setCustomerAssignmentsMap({});
    setSplitRows([]);
  };

  const openCreateModal = () => {
    setEditingLeave(null);
    setLeaveType('PLANNED');
    setStartDate(todayIst);
    setEndDateInclusive(addDaysToIsoDate(todayIst, 1));
    setApplicableShift('ALL_SHIFTS');
    setReason('');
    setNotes('');
    setPreviewData(null);
    setFormError(null);
    resetCoverageInputs();
    setModalOpen(true);
  };

  const openEditModal = (leave: EmployeeLeaveRecord) => {
    setEditingLeave(leave);
    setLeaveType(leave.leaveType);
    setStartDate(leave.startDate);
    setEndDateInclusive(leave.endDateInclusive);
    setApplicableShift(leave.applicableShift);
    setReason(leave.reason);
    setNotes(leave.notes ?? '');
    setPreviewData(null);
    setFormError(null);
    setModalOpen(true);
  };

  const openCoverageModal = async (leave: EmployeeLeaveRecord) => {
    setCoverageLeave(leave);
    setCoveragePreview(null);
    setFormError(null);
    resetCoverageInputs();
    try {
      const prev = await operationsApi.previewEmployeeLeave({
        employeeId: employee._id,
        startDate: leave.startDate,
        endDateInclusive: leave.endDateInclusive,
        applicableShift: leave.applicableShift,
        excludeLeaveId: leave._id,
      });
      setCoveragePreview(prev);
      const avail = prev.candidateReplacements.find((c) => c.isAvailable);
      if (avail) setSingleReplacementId(avail._id);
    } catch (err) {
      setFormError(
        err instanceof ApiClientError
          ? err.message
          : t('shop:staff.leaves.messages.previewLoadError')
      );
    }
  };

  const buildCoveragePayload = (prev: EmployeeLeavePreview) => {
    if (replacementStrategy === 'UNASSIGNED') {
      return { replacementStrategy: 'UNASSIGNED' as const };
    }
    if (replacementStrategy === 'SINGLE_EMPLOYEE') {
      if (!singleReplacementId) {
        throw new Error(t('shop:staff.leaves.messages.selectReplacementError'));
      }
      return {
        replacementStrategy: 'SINGLE_EMPLOYEE' as const,
        replacementEmployeeId: singleReplacementId,
      };
    }
    if (replacementStrategy === 'PER_ROUTE') {
      return {
        replacementStrategy: 'PER_ROUTE' as const,
        routeAssignments: prev.affectedRoutes.map((r) => ({
          routeId: r.routeId,
          replacementEmployeeId: routeAssignmentsMap[r.routeId] || null,
        })),
      };
    }
    if (replacementStrategy === 'PER_CUSTOMER') {
      return {
        replacementStrategy: 'PER_CUSTOMER' as const,
        customerAssignments: prev.affectedCustomers.map((c) => ({
          customerId: c._id,
          replacementEmployeeId: customerAssignmentsMap[c._id] || null,
        })),
      };
    }
    return {
      replacementStrategy: 'SPLIT_EMPLOYEES' as const,
      splitAssignments: splitRows.map((row) => ({
        assignmentScope: row.assignmentScope,
        customerId: row.assignmentScope === 'SPECIFIC_CUSTOMER' ? row.customerId || null : null,
        routeId: row.assignmentScope === 'SPECIFIC_ROUTE' ? row.routeId || null : null,
        replacementEmployeeId: row.replacementEmployeeId || null,
      })),
    };
  };

  const previewMutation = useMutation({
    mutationFn: () =>
      operationsApi.previewEmployeeLeave({
        employeeId: employee._id,
        startDate,
        endDateInclusive,
        applicableShift,
        excludeLeaveId: editingLeave?._id,
      }),
    onSuccess: (data) => {
      setFormError(null);
      setPreviewData(data);
      const firstAvail = data.candidateReplacements.find((c) => c.isAvailable);
      if (!singleReplacementId && firstAvail) {
        setSingleReplacementId(firstAvail._id);
      }
      if (splitRows.length === 0) {
        setSplitRows([
          {
            assignmentScope: 'ALL_ASSIGNED_CUSTOMERS',
            customerId: '',
            routeId: '',
            replacementEmployeeId: firstAvail?._id ?? '',
          },
        ]);
      }
    },
    onError: (err) => {
      setPreviewData(null);
      setFormError(
        err instanceof ApiClientError
          ? err.message
          : t('shop:staff.leaves.messages.previewError')
      );
    },
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!reason.trim()) {
        throw new Error(t('shop:staff.leaves.messages.reasonRequired'));
      }
      if (editingLeave) {
        return operationsApi.updateEmployeeLeave(editingLeave._id, {
          startDate,
          endDateInclusive,
          applicableShift,
          leaveType,
          reason: reason.trim(),
          notes: notes.trim() || null,
          expectedVersion: editingLeave.version,
        });
      }
      if (!previewData) {
        throw new Error(t('shop:staff.leaves.messages.previewRequired'));
      }
      const coverage = buildCoveragePayload(previewData);
      return operationsApi.createEmployeeLeave(employee._id, {
        startDate,
        endDateInclusive,
        applicableShift,
        leaveType,
        reason: reason.trim(),
        notes: notes.trim() || null,
        ...coverage,
        autoReconcileToday: true,
      });
    },
    onSuccess: async () => {
      setModalOpen(false);
      setPreviewData(null);
      setBanner({
        type: 'success',
        text: editingLeave
          ? t('shop:staff.leaves.messages.updated')
          : t('shop:staff.leaves.messages.scheduled'),
      });
      await invalidateAll();
    },
    onError: (err) => {
      setFormError(
        err instanceof ApiClientError || err instanceof Error
          ? err.message
          : t('shop:staff.leaves.messages.saveError')
      );
    },
  });

  const assignCoverageMutation = useMutation({
    mutationFn: async () => {
      if (!coverageLeave || !coveragePreview) {
        throw new Error(t('shop:staff.leaves.messages.coveragePreviewNotReady'));
      }
      const coverage = buildCoveragePayload(coveragePreview);
      return operationsApi.assignLeaveCoverage(coverageLeave._id, {
        ...coverage,
        replaceExisting: true,
      });
    },
    onSuccess: async () => {
      setCoverageLeave(null);
      setCoveragePreview(null);
      setBanner({
        type: 'success',
        text: t('shop:staff.leaves.messages.coverageUpdated'),
      });
      await invalidateAll();
    },
    onError: (err) => {
      setFormError(
        err instanceof ApiClientError || err instanceof Error
          ? err.message
          : t('shop:staff.leaves.messages.coverageError')
      );
    },
  });

  const updateAssignmentMutation = useMutation({
    mutationFn: () =>
      operationsApi.updateTemporaryAssignment(editAssignment!._id, {
        replacementEmployeeId: editAssignmentEmpId || null,
        reason: editAssignmentReason.trim() || 'Updated replacement employee',
        expectedVersion: editAssignment!.version,
      }),
    onSuccess: async () => {
      setEditAssignment(null);
      setBanner({
        type: 'success',
        text: t('shop:staff.leaves.messages.assignmentUpdated'),
      });
      await invalidateAll();
    },
    onError: (err) => {
      setBanner({
        type: 'error',
        text:
          err instanceof ApiClientError
            ? err.message
            : t('shop:staff.leaves.messages.assignmentUpdateError'),
      });
    },
  });

  const cancelAssignmentMutation = useMutation({
    mutationFn: (assignmentId: string) =>
      operationsApi.cancelTemporaryAssignment(assignmentId, {
        reason: 'Coverage cancelled by shop owner',
      }),
    onSuccess: async () => {
      setBanner({
        type: 'success',
        text: t('shop:staff.leaves.messages.assignmentCancelled'),
      });
      await invalidateAll();
    },
    onError: (err) => {
      setBanner({
        type: 'error',
        text:
          err instanceof ApiClientError
            ? err.message
            : t('shop:staff.leaves.messages.assignmentCancelError'),
      });
    },
  });

  const endEarlyMutation = useMutation({
    mutationFn: () =>
      operationsApi.endEmployeeLeaveEarly(endEarlyTarget!._id, {
        endDateInclusive: endEarlyDate,
        reason: endEarlyReason.trim() || 'Ended early',
        expectedVersion: endEarlyTarget!.version,
      }),
    onSuccess: async () => {
      setEndEarlyTarget(null);
      setBanner({
        type: 'success',
        text: t('shop:staff.leaves.messages.endedEarly'),
      });
      await invalidateAll();
    },
    onError: (err) => {
      setBanner({
        type: 'error',
        text:
          err instanceof ApiClientError
            ? err.message
            : t('shop:staff.leaves.messages.endEarlyError'),
      });
    },
  });

  const cancelLeaveMutation = useMutation({
    mutationFn: () =>
      operationsApi.cancelEmployeeLeave(cancelTarget!._id, {
        reason: cancelReason.trim() || 'Leave cancelled by shop owner',
        expectedVersion: cancelTarget!.version,
      }),
    onSuccess: async () => {
      setCancelTarget(null);
      setBanner({
        type: 'success',
        text: t('shop:staff.leaves.messages.leaveCancelled'),
      });
      await invalidateAll();
    },
    onError: (err) => {
      setBanner({
        type: 'error',
        text:
          err instanceof ApiClientError
            ? err.message
            : t('shop:staff.leaves.messages.cancelError'),
      });
    },
  });

  const handleLeaveSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!previewData) {
      previewMutation.mutate();
      return;
    }
    saveMutation.mutate();
  };

  const renderCoverageControls = (prev: EmployeeLeavePreview) => (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
      <p className="font-semibold text-slate-900">
        {t('shop:staff.leaves.strategies.heading')}
      </p>
      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
        {(
          [
            'SINGLE_EMPLOYEE',
            'PER_ROUTE',
            'PER_CUSTOMER',
            'SPLIT_EMPLOYEES',
            'UNASSIGNED',
          ] as Array<LeaveReplacementStrategy>
        ).map((val) => (
          <label
            key={val}
            className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 cursor-pointer"
          >
            <input
              type="radio"
              name="replacementStrategy"
              checked={replacementStrategy === val}
              onChange={() => setReplacementStrategy(val)}
              className="text-teal-700"
            />
            <span className="font-medium text-slate-800">
              {t(`shop:staff.leaves.strategies.${val}`)}
            </span>
          </label>
        ))}
      </div>

      {replacementStrategy === 'SINGLE_EMPLOYEE' && (
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            {t('shop:staff.leaves.strategies.selectReplacementLabel')}
          </label>
          <select
            value={singleReplacementId}
            onChange={(e) => setSingleReplacementId(e.target.value)}
            className="w-full min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs"
          >
            <option value="">
              {t('shop:staff.leaves.strategies.selectActivePlaceholder')}
            </option>
            {prev.candidateReplacements.map((cand) => (
              <option key={cand._id} value={cand._id} disabled={!cand.isAvailable}>
                {cand.employeeCode} · {cand.fullName}{' '}
                {t('shop:staff.leaves.strategies.custCountShort', {
                  count: cand.currentAssignedCustomersCount,
                })}
                {!cand.isAvailable && cand.conflictReason
                  ? ` — ${cand.conflictReason}`
                  : ''}
              </option>
            ))}
          </select>
        </div>
      )}

      {replacementStrategy === 'PER_ROUTE' && (
        <div className="space-y-2">
          {prev.affectedRoutes.length === 0 ? (
            <p className="text-slate-500">
              {t('shop:staff.leaves.strategies.noRoutesMessage')}
            </p>
          ) : (
            prev.affectedRoutes.map((rt) => (
              <div
                key={rt.routeId}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white p-2.5"
              >
                <span className="font-medium text-slate-800">
                  {rt.routeCode} · {rt.routeName}{' '}
                  {t('shop:staff.leaves.strategies.custCountShort', {
                    count: rt.assignedCustomersCount,
                  })}
                </span>
                <select
                  value={routeAssignmentsMap[rt.routeId] ?? ''}
                  onChange={(e) =>
                    setRouteAssignmentsMap((m) => ({ ...m, [rt.routeId]: e.target.value }))
                  }
                  className="min-h-[36px] rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
                >
                  <option value="">
                    {t('shop:staff.leaves.strategies.leaveUnassigned')}
                  </option>
                  {prev.candidateReplacements.map((cand) => (
                    <option key={cand._id} value={cand._id} disabled={!cand.isAvailable}>
                      {cand.employeeCode} · {cand.fullName}
                      {!cand.isAvailable
                        ? t('shop:staff.leaves.strategies.unavailableSuffix')
                        : ''}
                    </option>
                  ))}
                </select>
              </div>
            ))
          )}
        </div>
      )}

      {replacementStrategy === 'PER_CUSTOMER' && (
        <div className="max-h-56 overflow-y-auto space-y-2">
          {prev.affectedCustomers.map((cust) => (
            <div
              key={cust._id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white p-2.5"
            >
              <div>
                <p className="font-medium text-slate-900">
                  {cust.customerCode} · {cust.fullName}
                </p>
                <p className="text-[11px] text-slate-500">
                  {cust.routeName ?? t('shop:staff.leaves.strategies.noRoute')}{' '}
                  · {t(`shop:staff.shifts.${cust.preferredShift}`)}
                </p>
              </div>
              <select
                value={customerAssignmentsMap[cust._id] ?? ''}
                onChange={(e) =>
                  setCustomerAssignmentsMap((m) => ({ ...m, [cust._id]: e.target.value }))
                }
                className="min-h-[36px] rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
              >
                <option value="">
                  {t('shop:staff.leaves.strategies.leaveUnassigned')}
                </option>
                {prev.candidateReplacements.map((cand) => (
                  <option key={cand._id} value={cand._id} disabled={!cand.isAvailable}>
                    {cand.employeeCode} · {cand.fullName}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      )}

      {replacementStrategy === 'SPLIT_EMPLOYEES' && (
        <div className="space-y-2">
          {splitRows.map((row, idx) => (
            <div
              key={idx}
              className="grid grid-cols-1 gap-2 sm:grid-cols-3 rounded-lg border border-slate-200 bg-white p-2.5"
            >
              <select
                value={row.assignmentScope}
                onChange={(e) => {
                  const scope = e.target.value as TemporaryAssignmentScope;
                  setSplitRows((rows) =>
                    rows.map((r, i) => (i === idx ? { ...r, assignmentScope: scope } : r))
                  );
                }}
                className="min-h-[36px] rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
              >
                <option value="ALL_ASSIGNED_CUSTOMERS">
                  {t('shop:staff.leaves.strategies.scopeAllOption')}
                </option>
                <option value="SPECIFIC_ROUTE">
                  {t('shop:staff.leaves.strategies.scopeRouteOption')}
                </option>
                <option value="SPECIFIC_CUSTOMER">
                  {t('shop:staff.leaves.strategies.scopeCustomerOption')}
                </option>
              </select>

              {row.assignmentScope === 'SPECIFIC_ROUTE' && (
                <select
                  value={row.routeId}
                  onChange={(e) =>
                    setSplitRows((rows) =>
                      rows.map((r, i) => (i === idx ? { ...r, routeId: e.target.value } : r))
                    )
                  }
                  className="min-h-[36px] rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
                >
                  <option value="">
                    {t('shop:staff.leaves.strategies.selectRoutePlaceholder')}
                  </option>
                  {prev.affectedRoutes.map((rt) => (
                    <option key={rt.routeId} value={rt.routeId}>
                      {rt.routeName}
                    </option>
                  ))}
                </select>
              )}

              {row.assignmentScope === 'SPECIFIC_CUSTOMER' && (
                <select
                  value={row.customerId}
                  onChange={(e) =>
                    setSplitRows((rows) =>
                      rows.map((r, i) =>
                        i === idx ? { ...r, customerId: e.target.value } : r
                      )
                    )
                  }
                  className="min-h-[36px] rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
                >
                  <option value="">
                    {t('shop:staff.leaves.strategies.selectCustomerPlaceholder')}
                  </option>
                  {prev.affectedCustomers.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.customerCode} · {c.fullName}
                    </option>
                  ))}
                </select>
              )}

              <div className="flex items-center gap-1.5">
                <select
                  value={row.replacementEmployeeId}
                  onChange={(e) =>
                    setSplitRows((rows) =>
                      rows.map((r, i) =>
                        i === idx ? { ...r, replacementEmployeeId: e.target.value } : r
                      )
                    )
                  }
                  className="flex-1 min-h-[36px] rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
                >
                  <option value="">{t('shop:staff.leaves.unassigned')}</option>
                  {prev.candidateReplacements.map((cand) => (
                    <option key={cand._id} value={cand._id} disabled={!cand.isAvailable}>
                      {cand.employeeCode} · {cand.fullName}
                    </option>
                  ))}
                </select>
                {splitRows.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setSplitRows((rows) => rows.filter((_, i) => i !== idx))
                    }
                    className="text-red-700 px-1.5 py-1 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              setSplitRows((rows) => [
                ...rows,
                {
                  assignmentScope: 'SPECIFIC_ROUTE',
                  customerId: '',
                  routeId: prev.affectedRoutes[0]?.routeId ?? '',
                  replacementEmployeeId: '',
                },
              ])
            }
            className="text-xs font-semibold text-teal-700 hover:underline cursor-pointer"
          >
            {t('shop:staff.leaves.strategies.addSplitRule')}
          </button>
        </div>
      )}
    </div>
  );

  const leaves = leavesQuery.data?.items ?? [];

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

      <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              {t('shop:staff.leaves.heading')}
            </h3>
            <p className="mt-0.5 text-xs text-slate-600">
              {t('shop:staff.leaves.subtitle')}
            </p>
          </div>
          {!isReadOnly && (
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer whitespace-nowrap"
            >
              <CalendarPlus className="h-4 w-4" aria-hidden="true" />
              <span>{t('shop:staff.leaves.scheduleLeave')}</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-slate-500">
            {t('shop:staff.leaves.showingCount', { count: leaves.length })}
          </span>
          <select
            aria-label={t('shop:staff.leaves.filterAria')}
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'ALL' | 'SCHEDULED' | 'CANCELLED')
            }
            className="min-h-[38px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs"
          >
            <option value="ALL">{t('shop:staff.leaves.filterAll')}</option>
            <option value="SCHEDULED">
              {t('shop:staff.leaves.filterScheduled')}
            </option>
            <option value="CANCELLED">
              {t('shop:staff.leaves.filterCancelled')}
            </option>
          </select>
        </div>

        {leavesQuery.isLoading && (
          <LoadingState label={t('shop:staff.leaves.loading')} />
        )}

        {leavesQuery.isError && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
            {leavesQuery.error instanceof Error
              ? leavesQuery.error.message
              : t('shop:staff.leaves.loadError')}
          </div>
        )}

        {leavesQuery.data && leaves.length === 0 && (
          <EmptyState
            title={t('shop:staff.leaves.emptyTitle')}
            description={t('shop:staff.leaves.emptyDescription')}
          />
        )}

        {leaves.length > 0 && (
          <div className="space-y-3">
            {leaves.map((lv) => {
              const canMutate =
                !isReadOnly &&
                lv.status === 'SCHEDULED' &&
                (lv.displayState === 'UPCOMING' || lv.displayState === 'IN_EFFECT');
              const assignments = lv.temporaryAssignments ?? [];

              return (
                <article
                  key={lv._id}
                  className="rounded-xl border border-slate-200 p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900">
                          {formatLeaveTypeLabel(lv.leaveType)}
                        </span>
                        <span className="font-mono text-xs text-slate-600 tabular-nums">
                          {lv.startDate === lv.endDateInclusive
                            ? lv.startDate
                            : `${lv.startDate} → ${lv.endDateInclusive}`}
                        </span>
                        <span className="text-xs text-slate-600">
                          · {formatShiftScopeLabel(lv.applicableShift)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-700">
                        {t('shop:staff.leaves.reasonPrefix')}{' '}
                        <span className="font-medium">{lv.reason}</span>
                        {lv.notes
                          ? t('shop:staff.leaves.notePrefix', {
                              notes: lv.notes,
                            })
                          : ''}
                      </p>
                    </div>
                    <StatusText status={lv.displayState} />
                  </div>

                  {lv.hasUncoveredVisits && lv.status === 'SCHEDULED' && (
                    <div className="rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-950 flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 font-medium">
                        <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0" />
                        <span>{t('shop:staff.leaves.uncoveredWarning')}</span>
                      </span>
                      {canMutate && (
                        <button
                          type="button"
                          onClick={() => void openCoverageModal(lv)}
                          className="font-semibold text-teal-800 hover:underline cursor-pointer whitespace-nowrap"
                        >
                          {t('shop:staff.leaves.assignCoverage')}
                        </button>
                      )}
                    </div>
                  )}

                  {assignments.length > 0 && (
                    <div className="space-y-1.5 rounded-lg bg-slate-50 border border-slate-200/80 p-3">
                      <p className="text-[11px] font-semibold text-slate-600">
                        {t('shop:staff.leaves.assignmentsTitle')}
                      </p>
                      {assignments.map((asg) => (
                        <div
                          key={asg._id}
                          className="flex flex-wrap items-center justify-between gap-2 text-xs border-t border-slate-200/60 first:border-t-0 pt-1.5 first:pt-0"
                        >
                          <div>
                            <span className="font-medium text-slate-900">
                              {asg.assignmentScope === 'ALL_ASSIGNED_CUSTOMERS'
                                ? t('shop:staff.leaves.scopeAllAssigned')
                                : asg.assignmentScope === 'SPECIFIC_ROUTE'
                                ? t('shop:staff.leaves.scopeRoute', {
                                    name:
                                      asg.route?.routeName ??
                                      t('shop:staff.leaves.scopeRouteFallback'),
                                  })
                                : t('shop:staff.leaves.scopeCustomer', {
                                    name:
                                      asg.customer?.fullName ??
                                      t(
                                        'shop:staff.leaves.scopeCustomerFallback'
                                      ),
                                  })}
                            </span>{' '}
                            →{' '}
                            <span className="font-semibold text-teal-800">
                              {asg.replacementEmployee
                                ? `${asg.replacementEmployee.employeeCode} · ${asg.replacementEmployee.fullName}`
                                : t('shop:staff.leaves.unassigned')}
                            </span>{' '}
                            {asg.status === 'CANCELLED' && (
                              <span className="text-slate-500">
                                {t('shop:staff.leaves.cancelledTag')}
                              </span>
                            )}
                          </div>
                          {canMutate && asg.status === 'ACTIVE' && (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditAssignment(asg);
                                  setEditAssignmentEmpId(asg.replacementEmployeeId ?? '');
                                  setEditAssignmentReason('');
                                }}
                                className="text-teal-700 font-semibold hover:underline cursor-pointer"
                              >
                                {t('shop:staff.leaves.updateReplacement')}
                              </button>
                              <button
                                type="button"
                                onClick={() => cancelAssignmentMutation.mutate(asg._id)}
                                className="text-red-700 font-semibold hover:underline cursor-pointer"
                              >
                                {t('shop:staff.leaves.cancelCoverage')}
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setAuditLeaveId(lv._id)}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <History className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t('shop:staff.leaves.auditHistory')}</span>
                    </button>

                    {canMutate && (
                      <>
                        <button
                          type="button"
                          onClick={() => void openCoverageModal(lv)}
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-teal-300 bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-900 hover:bg-teal-100 cursor-pointer"
                        >
                          <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            {t('shop:staff.leaves.assignOrUpdateCoverage')}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(lv)}
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                        >
                          <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{t('shop:staff.leaves.editLeave')}</span>
                        </button>
                        {lv.displayState === 'IN_EFFECT' && (
                          <button
                            type="button"
                            onClick={() => {
                              setEndEarlyTarget(lv);
                              setEndEarlyDate(todayIst);
                              setEndEarlyReason(
                                t('shop:staff.leaves.endEarlyModal.defaultReason')
                              );
                            }}
                            className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
                          >
                            <span>{t('shop:staff.leaves.endEarly')}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setCancelTarget(lv);
                            setCancelReason('');
                          }}
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                        >
                          <span>{t('shop:staff.leaves.cancelLeave')}</span>
                        </button>
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Schedule / Edit Leave Modal */}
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
                  {editingLeave
                    ? t('shop:staff.leaves.formModal.editTitle')
                    : t('shop:staff.leaves.formModal.scheduleTitle')}
                </h2>
                <p className="text-xs text-slate-500">
                  {employee.employeeCode} · {employee.fullName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label={t('common:actions.close')}
                className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleLeaveSubmit} className="p-5 space-y-4">
              {formError && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t('shop:staff.leaves.formModal.leaveTypeLabel')}
                  </label>
                  <select
                    value={leaveType}
                    onChange={(e) => setLeaveType(e.target.value as EmployeeLeaveType)}
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    {(
                      ['PLANNED', 'SICK', 'EMERGENCY', 'WEEKLY_OFF', 'OTHER'] as const
                    ).map((lt) => (
                      <option key={lt} value={lt}>
                        {formatLeaveTypeLabel(lt)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t('shop:staff.leaves.formModal.applicableShiftLabel')}
                  </label>
                  <select
                    value={applicableShift}
                    onChange={(e) => {
                      setApplicableShift(e.target.value as ExceptionApplicableShift);
                      setPreviewData(null);
                    }}
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="ALL_SHIFTS">
                      {t('shop:staff.leaves.formModal.shiftAll')}
                    </option>
                    <option value="MORNING">
                      {t('shop:staff.leaves.formModal.shiftMorningOnly')}
                    </option>
                    <option value="EVENING">
                      {t('shop:staff.leaves.formModal.shiftEveningOnly')}
                    </option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t('shop:staff.leaves.formModal.startDateLabel')}
                  </label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => {
                      setStartDate(e.target.value);
                      if (endDateInclusive < e.target.value) setEndDateInclusive(e.target.value);
                      setPreviewData(null);
                    }}
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t('shop:staff.leaves.formModal.endDateLabel')}
                  </label>
                  <input
                    type="date"
                    required
                    min={startDate}
                    value={endDateInclusive}
                    onChange={(e) => {
                      setEndDateInclusive(e.target.value);
                      setPreviewData(null);
                    }}
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t('shop:staff.leaves.formModal.reasonLabel')}
                </label>
                <input
                  type="text"
                  required
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder={t('shop:staff.leaves.formModal.reasonPlaceholder')}
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t('shop:staff.leaves.formModal.notesLabel')}
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              {previewData && (
                <div className="space-y-3">
                  <div className="rounded-xl border border-teal-200 bg-teal-50/60 p-4 space-y-2 text-xs">
                    <div className="flex items-center gap-1.5 font-semibold text-teal-900">
                      <CheckCircle2 className="h-4 w-4 text-teal-700" aria-hidden="true" />
                      <span>{t('shop:staff.leaves.formModal.previewTitle')}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 font-mono tabular-nums text-slate-800">
                      <p>
                        {t('shop:staff.leaves.formModal.leaveDays', {
                          count: previewData.affectedDaysCount,
                        })}
                      </p>
                      <p>
                        {t('shop:staff.leaves.formModal.assignedCustomers', {
                          count: previewData.assignedCustomersCount,
                        })}
                      </p>
                      <p>
                        {t('shop:staff.leaves.formModal.scheduledVisitsAffected', {
                          count: previewData.affectedExpectedVisitsCount,
                        })}
                      </p>
                      <p>
                        {t('shop:staff.leaves.formModal.pendingStopsToday', {
                          count: previewData.existingPendingStopsCount,
                        })}
                      </p>
                      <p>
                        {t('shop:staff.leaves.formModal.completedStopsToday', {
                          count: previewData.existingCompletedStopsCount,
                        })}
                      </p>
                      <p>
                        {t('shop:staff.leaves.formModal.affectedRoutes', {
                          count: previewData.affectedRoutes.length,
                        })}
                      </p>
                    </div>
                    {previewData.overlappingOwnLeaves.length > 0 && (
                      <div className="rounded-lg border border-red-200 bg-red-50 p-2.5 text-red-900">
                        {t('shop:staff.leaves.formModal.overlapWarning', {
                          start: previewData.overlappingOwnLeaves[0].startDate,
                          end: previewData.overlappingOwnLeaves[0].endDateInclusive,
                        })}
                      </div>
                    )}
                  </div>

                  {!editingLeave && renderCoverageControls(previewData)}
                </div>
              )}

              <div className="flex flex-wrap justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[40px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  {t('common:actions.cancel')}
                </button>
                <button
                  type="button"
                  disabled={previewMutation.isPending}
                  onClick={() => previewMutation.mutate()}
                  className="min-h-[40px] rounded-xl border border-teal-700 bg-white px-4 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-50 cursor-pointer"
                >
                  {previewMutation.isPending
                    ? t('shop:staff.leaves.formModal.calculating')
                    : previewData
                    ? t('shop:staff.leaves.formModal.refreshPreview')
                    : t('shop:staff.leaves.formModal.previewImpact')}
                </button>
                {previewData && (
                  <button
                    type="submit"
                    disabled={saveMutation.isPending}
                    className="min-h-[40px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer"
                  >
                    {saveMutation.isPending
                      ? t('common:actions.saving')
                      : editingLeave
                      ? t('shop:staff.leaves.formModal.confirmAndUpdate')
                      : t('shop:staff.leaves.formModal.confirmLeaveCoverage')}
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Assign Coverage Modal */}
      {coverageLeave && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-xl max-h-[88vh] overflow-y-auto rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                {t('shop:staff.leaves.coverageModal.title', {
                  start: coverageLeave.startDate,
                  end: coverageLeave.endDateInclusive,
                })}
              </h2>
              <button
                type="button"
                onClick={() => setCoverageLeave(null)}
                aria-label={t('common:actions.close')}
                className="cursor-pointer text-slate-500"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {formError && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                {formError}
              </div>
            )}
            {!coveragePreview ? (
              <LoadingState
                label={t('shop:staff.leaves.coverageModal.loading')}
              />
            ) : (
              renderCoverageControls(coveragePreview)
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCoverageLeave(null)}
                className="min-h-[40px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                {t('common:actions.close')}
              </button>
              {coveragePreview && (
                <button
                  type="button"
                  disabled={assignCoverageMutation.isPending}
                  onClick={() => assignCoverageMutation.mutate()}
                  className="min-h-[40px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                >
                  {assignCoverageMutation.isPending
                    ? t('common:actions.saving')
                    : t('shop:staff.leaves.coverageModal.saveCoverage')}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Update Individual Assignment Modal */}
      {editAssignment && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
            <h2 className="text-base font-semibold text-slate-900">
              {t('shop:staff.leaves.editAssignmentModal.title')}
            </h2>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t('shop:staff.leaves.editAssignmentModal.replacementLabel')}
              </label>
              <select
                value={editAssignmentEmpId}
                onChange={(e) => setEditAssignmentEmpId(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="">{t('shop:staff.leaves.unassigned')}</option>
                {otherActiveEmployees.map((emp) => (
                  <option key={emp._id} value={emp._id}>
                    {emp.employeeCode} · {emp.fullName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t('shop:staff.leaves.editAssignmentModal.reasonLabel')}
              </label>
              <input
                type="text"
                value={editAssignmentReason}
                onChange={(e) => setEditAssignmentReason(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditAssignment(null)}
                className="min-h-[40px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                {t('common:actions.close')}
              </button>
              <button
                type="button"
                disabled={updateAssignmentMutation.isPending}
                onClick={() => updateAssignmentMutation.mutate()}
                className="min-h-[40px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                {t('shop:staff.leaves.editAssignmentModal.saveReplacement')}
              </button>
            </div>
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
              {t('shop:staff.leaves.endEarlyModal.title')}
            </h2>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t('shop:staff.leaves.endEarlyModal.newFinalDateLabel')}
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
                {t('shop:staff.leaves.endEarlyModal.reasonLabel')}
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
                {t('common:actions.close')}
              </button>
              <button
                type="button"
                disabled={endEarlyMutation.isPending}
                onClick={() => endEarlyMutation.mutate()}
                className="min-h-[40px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                {t('shop:staff.leaves.endEarlyModal.confirmButton')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Leave Modal */}
      {cancelTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
            <h2 className="text-base font-semibold text-slate-900">
              {t('shop:staff.leaves.cancelModal.title')}
            </h2>
            <p className="text-xs text-slate-600">
              {t('shop:staff.leaves.cancelModal.body', {
                name: employee.fullName,
              })}
            </p>
            <input
              type="text"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder={t(
                'shop:staff.leaves.cancelModal.reasonPlaceholder'
              )}
              className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="min-h-[40px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                {t('shop:staff.leaves.cancelModal.keepLeave')}
              </button>
              <button
                type="button"
                disabled={cancelLeaveMutation.isPending}
                onClick={() => cancelLeaveMutation.mutate()}
                className="min-h-[40px] rounded-xl bg-red-700 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                {t('shop:staff.leaves.cancelModal.confirmCancel')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Leave Audit History Modal */}
      {auditLeaveId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                {t('shop:staff.leaves.auditModal.title')}
              </h2>
              <button
                type="button"
                onClick={() => setAuditLeaveId(null)}
                aria-label={t('common:actions.close')}
                className="cursor-pointer text-slate-500"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {auditQuery.isLoading && (
              <LoadingState label={t('shop:staff.leaves.auditModal.loading')} />
            )}
            {auditQuery.data && (
              <div className="space-y-2.5 text-xs">
                {auditQuery.data.events.map((ev) => (
                  <div key={ev._id} className="rounded-xl border border-slate-200 p-3 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900">{ev.eventType}</span>
                      <span className="font-mono text-[11px] text-slate-500">
                        {formatIstDate(ev.createdAt, true)}
                      </span>
                    </div>
                    {ev.reason && <p className="text-slate-700">{ev.reason}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
