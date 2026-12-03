import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  CalendarOff,
  CheckCircle2,
  Edit3,
  History,
  Plus,
  X,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { EmptyState } from '../../components/EmptyState';
import { LoadingState } from '../../components/LoadingState';
import { StatusText } from '../../components/StatusText';
import { useAuth } from '../../hooks/useAuth';
import { AppShell } from '../../layouts/AppShell';
import { ApiClientError } from '../../services/apiClient';
import { operationsApi } from '../../services/operationsApi';
import type {
  ExceptionApplicableShift,
  ShopHolidayPreview,
  ShopHolidayRecord,
} from '../../types/api';
import {
  formatIstDate,
  formatPaiseToInr,
  formatShiftScopeLabel,
  formatUnitTotalsSummary,
  getTodayIstIsoDate,
} from '../../utils/formatters';

export function ShopHolidaysPage() {
  const { subscriptionState } = useAuth();
  const isReadOnly = subscriptionState?.isReadOnly ?? false;
  const queryClient = useQueryClient();
  const todayIst = getTodayIstIsoDate();

  const [statusFilter, setStatusFilter] = useState<'ALL' | 'SCHEDULED' | 'CANCELLED'>('ALL');
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  // Create / Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingHoliday, setEditingHoliday] = useState<ShopHolidayRecord | null>(null);
  const [holidayName, setHolidayName] = useState('');
  const [startDate, setStartDate] = useState(todayIst);
  const [endDateInclusive, setEndDateInclusive] = useState(todayIst);
  const [applicableShift, setApplicableShift] =
    useState<ExceptionApplicableShift>('ALL_SHIFTS');
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');
  const [previewData, setPreviewData] = useState<ShopHolidayPreview | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [cancelTarget, setCancelTarget] = useState<ShopHolidayRecord | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [auditHolidayId, setAuditHolidayId] = useState<string | null>(null);

  const holidaysQuery = useQuery({
    queryKey: ['shop-holidays', statusFilter],
    queryFn: () => operationsApi.listShopHolidays({ status: statusFilter }),
  });

  const auditQuery = useQuery({
    queryKey: ['shop-holiday-detail', auditHolidayId],
    queryFn: () => operationsApi.getShopHolidayDetail(auditHolidayId!),
    enabled: Boolean(auditHolidayId),
  });

  const invalidateAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['shop-holidays'] }),
      queryClient.invalidateQueries({ queryKey: ['customer-monthly-calendar'] }),
      queryClient.invalidateQueries({ queryKey: ['customer-exceptions'] }),
      queryClient.invalidateQueries({ queryKey: ['daily-requirements'] }),
      queryClient.invalidateQueries({ queryKey: ['shop-deliveries'] }),
      queryClient.invalidateQueries({ queryKey: ['shop-deliveries-summary'] }),
      queryClient.invalidateQueries({ queryKey: ['shop-dashboard'] }),
      queryClient.invalidateQueries({ queryKey: ['operations-calendar'] }),
      queryClient.invalidateQueries({ queryKey: ['operations-summary'] }),
    ]);
  };

  const openCreateModal = () => {
    setEditingHoliday(null);
    setHolidayName('');
    setStartDate(todayIst);
    setEndDateInclusive(todayIst);
    setApplicableShift('ALL_SHIFTS');
    setReason('');
    setNotes('');
    setPreviewData(null);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (h: ShopHolidayRecord) => {
    setEditingHoliday(h);
    setHolidayName(h.holidayName);
    setStartDate(h.startDate);
    setEndDateInclusive(h.endDateInclusive);
    setApplicableShift(h.applicableShift);
    setReason(h.reason);
    setNotes(h.notes ?? '');
    setPreviewData(null);
    setFormError(null);
    setModalOpen(true);
  };

  const previewMutation = useMutation({
    mutationFn: () =>
      operationsApi.previewShopHoliday({
        startDate,
        endDateInclusive,
        applicableShift,
        excludeHolidayId: editingHoliday?._id,
      }),
    onSuccess: (data) => {
      setFormError(null);
      setPreviewData(data);
    },
    onError: (err) => {
      setPreviewData(null);
      setFormError(
        err instanceof ApiClientError ? err.message : 'Unable to preview holiday impact.'
      );
    },
  });

  const saveMutation = useMutation({
    mutationFn: () => {
      if (!holidayName.trim()) {
        throw new Error('Holiday name is required.');
      }
      if (editingHoliday) {
        return operationsApi.updateShopHoliday(editingHoliday._id, {
          holidayName: holidayName.trim(),
          startDate,
          endDateInclusive,
          applicableShift,
          reason: reason.trim() || holidayName.trim(),
          notes: notes.trim() || null,
          expectedVersion: editingHoliday.version,
        });
      }
      return operationsApi.createShopHoliday({
        holidayName: holidayName.trim(),
        startDate,
        endDateInclusive,
        applicableShift,
        reason: reason.trim() || holidayName.trim(),
        notes: notes.trim() || null,
        autoReconcileToday: true,
      });
    },
    onSuccess: async () => {
      setModalOpen(false);
      setPreviewData(null);
      setBanner({
        type: 'success',
        text: editingHoliday
          ? 'Shop holiday updated and reconciled.'
          : 'Shop holiday scheduled and deliveries reconciled.',
      });
      await invalidateAll();
    },
    onError: (err) => {
      setFormError(
        err instanceof ApiClientError || err instanceof Error
          ? err.message
          : 'Unable to save shop holiday.'
      );
    },
  });

  const cancelMutation = useMutation({
    mutationFn: () =>
      operationsApi.cancelShopHoliday(cancelTarget!._id, {
        reason: cancelReason.trim() || 'Holiday cancelled by shop owner',
        expectedVersion: cancelTarget!.version,
      }),
    onSuccess: async () => {
      setCancelTarget(null);
      setBanner({
        type: 'success',
        text: 'Shop holiday cancelled and eligible deliveries restored.',
      });
      await invalidateAll();
    },
    onError: (err) => {
      setBanner({
        type: 'error',
        text: err instanceof ApiClientError ? err.message : 'Unable to cancel holiday.',
      });
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!previewData) {
      previewMutation.mutate();
      return;
    }
    saveMutation.mutate();
  };

  const items = holidaysQuery.data?.items ?? [];

  return (
    <AppShell title="Shop Holidays & Closures">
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

        <section className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <CalendarOff className="h-4 w-4 text-teal-700" aria-hidden="true" />
              <h2 className="text-base font-semibold text-slate-900">
                Shop Holidays &amp; Closure Schedule
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-600">
              Announce festival or maintenance closures for all shifts or a single shift. Suppresses
              forecast demand and cancels uncompleted pending delivery items cleanly.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter holidays by status"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'ALL' | 'SCHEDULED' | 'CANCELLED')
              }
              className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs"
            >
              <option value="ALL">All Statuses</option>
              <option value="SCHEDULED">Scheduled</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
            {!isReadOnly && (
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer whitespace-nowrap"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Schedule Shop Holiday</span>
              </button>
            )}
          </div>
        </section>

        {holidaysQuery.isLoading && <LoadingState label="Loading shop holidays" />}

        {holidaysQuery.isError && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            {holidaysQuery.error instanceof Error
              ? holidaysQuery.error.message
              : 'Unable to load shop holidays.'}
          </div>
        )}

        {holidaysQuery.data && items.length === 0 && (
          <EmptyState
            title="No shop holidays scheduled"
            description="Your dairy shop delivers on its regular schedule. Use Schedule Shop Holiday to record a shop closure."
          />
        )}

        {items.length > 0 && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {items.map((h) => {
              const canMutate =
                !isReadOnly &&
                h.status === 'SCHEDULED' &&
                (h.displayState === 'UPCOMING' || h.displayState === 'IN_EFFECT');

              return (
                <article
                  key={h._id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">{h.holidayName}</h3>
                      <p className="mt-0.5 font-mono text-xs text-slate-600 tabular-nums">
                        {h.startDate === h.endDateInclusive
                          ? h.startDate
                          : `${h.startDate} → ${h.endDateInclusive}`}{' '}
                        · {formatShiftScopeLabel(h.applicableShift)}
                      </p>
                    </div>
                    <StatusText status={h.displayState} />
                  </div>

                  <p className="text-xs text-slate-700">
                    Reason: <span className="font-medium">{h.reason}</span>
                    {h.notes ? ` · Note: ${h.notes}` : ''}
                  </p>

                  {h.status === 'CANCELLED' && h.cancellationReason && (
                    <p className="text-[11px] text-slate-500">
                      Cancelled: {h.cancellationReason} ({formatIstDate(h.cancelledAt, true)})
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setAuditHolidayId(h._id)}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <History className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Audit History</span>
                    </button>
                    {canMutate && (
                      <>
                        <button
                          type="button"
                          onClick={() => openEditModal(h)}
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                        >
                          <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setCancelTarget(h);
                            setCancelReason('');
                          }}
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                        >
                          <span>Cancel Holiday</span>
                        </button>
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Create / Edit Holiday Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4">
              <h2 className="text-base font-semibold text-slate-900">
                {editingHoliday ? 'Edit Shop Holiday' : 'Schedule Shop Holiday'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              {formError && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Holiday Name
                </label>
                <input
                  type="text"
                  required
                  value={holidayName}
                  onChange={(e) => setHolidayName(e.target.value)}
                  placeholder="e.g. Diwali Morning Closure"
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Start Date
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
                    End Date (Inclusive)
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
                  Affected Shift
                </label>
                <select
                  value={applicableShift}
                  onChange={(e) => {
                    setApplicableShift(e.target.value as ExceptionApplicableShift);
                    setPreviewData(null);
                  }}
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="ALL_SHIFTS">All Shifts (Full Day Closure)</option>
                  <option value="MORNING">Morning Shift Only</option>
                  <option value="EVENING">Evening Shift Only</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Reason
                </label>
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g. Festival holiday"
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
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              {previewData && (
                <div className="rounded-xl border border-teal-200 bg-teal-50/60 p-4 space-y-2 text-xs">
                  <div className="flex items-center gap-1.5 font-semibold text-teal-900">
                    <CheckCircle2 className="h-4 w-4 text-teal-700" aria-hidden="true" />
                    <span>Holiday Closure Impact Preview</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 font-mono tabular-nums text-slate-800">
                    <p>Affected Days: {previewData.affectedDaysCount}</p>
                    <p>Customer Visits: {previewData.affectedCustomerVisitsCount}</p>
                    <p>Recurring Lines: {previewData.affectedOccurrencesCount}</p>
                    <p>Planned Extras: {previewData.affectedPlannedExtrasCount}</p>
                    <p>Already Suppressed: {previewData.alreadySuppressedOccurrencesCount}</p>
                    <p>
                      Est. Charge Impact:{' '}
                      {formatPaiseToInr(previewData.estimatedChargeReductionPaise)}
                    </p>
                    <p>Pending Items Today: {previewData.existingPendingItemsCount}</p>
                    <p>Protected Delivered: {previewData.existingProtectedCompletedItemsCount}</p>
                  </div>
                  <p className="font-mono text-slate-900">
                    Total Expected Reduction:{' '}
                    <strong>
                      {formatUnitTotalsSummary(
                        previewData.quantityReductionByUnit.map((q) => ({
                          baseUnit: q.baseUnit,
                          totalQuantityBase: q.quantityBase,
                        }))
                      )}
                    </strong>
                  </p>
                  {previewData.overlappingHolidays.length > 0 && (
                    <div className="rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-amber-950">
                      <p className="font-semibold flex items-center gap-1">
                        <AlertTriangle className="h-3.5 w-3.5 text-amber-700" />
                        <span>Overlapping Shop Holiday</span>
                      </p>
                      {previewData.overlappingHolidays.map((oh) => (
                        <p key={oh._id} className="text-[11px]">
                          {oh.holidayName} ({oh.startDate} → {oh.endDateInclusive})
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
                  className="min-h-[40px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={previewMutation.isPending}
                  onClick={() => previewMutation.mutate()}
                  className="min-h-[40px] rounded-xl border border-teal-700 bg-white px-4 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-50 cursor-pointer"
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
                    className="min-h-[40px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer"
                  >
                    {saveMutation.isPending ? 'Saving...' : 'Confirm Holiday'}
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Cancel Holiday Modal */}
      {cancelTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
            <h2 className="text-base font-semibold text-slate-900">
              Cancel Shop Holiday ({cancelTarget.holidayName})
            </h2>
            <p className="text-xs text-slate-600">
              Cancelling restores eligible pending delivery items on today&apos;s sheet if already
              generated, without disturbing completed deliveries.
            </p>
            <input
              type="text"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Reason (optional)"
              className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="min-h-[40px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Keep Holiday
              </button>
              <button
                type="button"
                disabled={cancelMutation.isPending}
                onClick={() => cancelMutation.mutate()}
                className="min-h-[40px] rounded-xl bg-red-700 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                Confirm Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Holiday Audit Modal */}
      {auditHolidayId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">Holiday Audit Trail</h2>
              <button
                type="button"
                onClick={() => setAuditHolidayId(null)}
                className="cursor-pointer text-slate-500"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {auditQuery.isLoading && <LoadingState label="Loading holiday audit events" />}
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
    </AppShell>
  );
}
