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
import { useTranslation } from 'react-i18next';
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
  const { t } = useTranslation(['shop', 'common']);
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
        err instanceof ApiClientError
          ? err.message
          : t('shop:operations.holidays.banners.previewError')
      );
    },
  });

  const saveMutation = useMutation({
    mutationFn: () => {
      if (!holidayName.trim()) {
        throw new Error(t('shop:operations.holidays.banners.nameRequired'));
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
          ? t('shop:operations.holidays.banners.updated')
          : t('shop:operations.holidays.banners.created'),
      });
      await invalidateAll();
    },
    onError: (err) => {
      setFormError(
        err instanceof ApiClientError || err instanceof Error
          ? err.message
          : t('shop:operations.holidays.banners.saveError')
      );
    },
  });

  const cancelMutation = useMutation({
    mutationFn: () =>
      operationsApi.cancelShopHoliday(cancelTarget!._id, {
        reason: cancelReason.trim() || t('shop:operations.holidays.cancelModal.defaultReason'),
        expectedVersion: cancelTarget!.version,
      }),
    onSuccess: async () => {
      setCancelTarget(null);
      setBanner({
        type: 'success',
        text: t('shop:operations.holidays.banners.cancelled'),
      });
      await invalidateAll();
    },
    onError: (err) => {
      setBanner({
        type: 'error',
        text:
          err instanceof ApiClientError
            ? err.message
            : t('shop:operations.holidays.banners.cancelError'),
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
    <AppShell title={t('shop:operations.holidays.pageTitle')}>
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
            <button
              type="button"
              onClick={() => setBanner(null)}
              aria-label={t('common:actions.close')}
              className="cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <section className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <CalendarOff className="h-4 w-4 text-teal-700" aria-hidden="true" />
              <h2 className="text-base font-semibold text-slate-900">
                {t('shop:operations.holidays.headerTitle')}
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-600">
              {t('shop:operations.holidays.headerSubtitle')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label={t('shop:operations.holidays.filterStatusAria')}
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'ALL' | 'SCHEDULED' | 'CANCELLED')
              }
              className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs"
            >
              <option value="ALL">{t('shop:operations.holidays.allStatuses')}</option>
              <option value="SCHEDULED">{t('shop:operations.holidays.scheduled')}</option>
              <option value="CANCELLED">{t('shop:operations.holidays.cancelled')}</option>
            </select>
            {!isReadOnly && (
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer whitespace-nowrap"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>{t('shop:operations.holidays.scheduleHolidayBtn')}</span>
              </button>
            )}
          </div>
        </section>

        {holidaysQuery.isLoading && (
          <LoadingState label={t('shop:operations.holidays.loading')} />
        )}

        {holidaysQuery.isError && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            {holidaysQuery.error instanceof Error
              ? holidaysQuery.error.message
              : t('shop:operations.holidays.loadError')}
          </div>
        )}

        {holidaysQuery.data && items.length === 0 && (
          <EmptyState
            title={t('shop:operations.holidays.emptyTitle')}
            description={t('shop:operations.holidays.emptyDescription')}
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
                    {t('shop:operations.holidays.card.reasonPrefix')}{' '}
                    <span className="font-medium">{h.reason}</span>
                    {h.notes
                      ? t('shop:operations.holidays.card.noteSuffix', { note: h.notes })
                      : ''}
                  </p>

                  {h.status === 'CANCELLED' && h.cancellationReason && (
                    <p className="text-[11px] text-slate-500">
                      {t('shop:operations.holidays.card.cancelledMeta', {
                        reason: h.cancellationReason,
                        date: formatIstDate(h.cancelledAt, true),
                      })}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setAuditHolidayId(h._id)}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <History className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t('shop:operations.holidays.card.auditHistory')}</span>
                    </button>
                    {canMutate && (
                      <>
                        <button
                          type="button"
                          onClick={() => openEditModal(h)}
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                        >
                          <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{t('shop:operations.holidays.card.edit')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setCancelTarget(h);
                            setCancelReason('');
                          }}
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                        >
                          <span>{t('shop:operations.holidays.card.cancelHoliday')}</span>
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
                {editingHoliday
                  ? t('shop:operations.holidays.modal.editTitle')
                  : t('shop:operations.holidays.modal.createTitle')}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label={t('common:actions.close')}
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
                  {t('shop:operations.holidays.modal.holidayNameLabel')}
                </label>
                <input
                  type="text"
                  required
                  value={holidayName}
                  onChange={(e) => setHolidayName(e.target.value)}
                  placeholder={t('shop:operations.holidays.modal.holidayNamePlaceholder')}
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t('shop:operations.holidays.modal.startDateLabel')}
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
                    {t('shop:operations.holidays.modal.endDateLabel')}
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
                  {t('shop:operations.holidays.modal.affectedShiftLabel')}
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
                    {t('shop:operations.holidays.modal.shiftOptions.ALL_SHIFTS')}
                  </option>
                  <option value="MORNING">
                    {t('shop:operations.holidays.modal.shiftOptions.MORNING')}
                  </option>
                  <option value="EVENING">
                    {t('shop:operations.holidays.modal.shiftOptions.EVENING')}
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t('shop:operations.holidays.modal.reasonLabel')}
                </label>
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder={t('shop:operations.holidays.modal.reasonPlaceholder')}
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t('shop:operations.holidays.modal.notesLabel')}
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
                    <span>{t('shop:operations.holidays.preview.title')}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 font-mono tabular-nums text-slate-800">
                    <p>
                      {t('shop:operations.holidays.preview.affectedDays', {
                        count: previewData.affectedDaysCount,
                      })}
                    </p>
                    <p>
                      {t('shop:operations.holidays.preview.customerVisits', {
                        count: previewData.affectedCustomerVisitsCount,
                      })}
                    </p>
                    <p>
                      {t('shop:operations.holidays.preview.recurringLines', {
                        count: previewData.affectedOccurrencesCount,
                      })}
                    </p>
                    <p>
                      {t('shop:operations.holidays.preview.plannedExtras', {
                        count: previewData.affectedPlannedExtrasCount,
                      })}
                    </p>
                    <p>
                      {t('shop:operations.holidays.preview.alreadySuppressed', {
                        count: previewData.alreadySuppressedOccurrencesCount,
                      })}
                    </p>
                    <p>
                      {t('shop:operations.holidays.preview.estChargeImpact', {
                        amount: formatPaiseToInr(previewData.estimatedChargeReductionPaise),
                      })}
                    </p>
                    <p>
                      {t('shop:operations.holidays.preview.pendingToday', {
                        count: previewData.existingPendingItemsCount,
                      })}
                    </p>
                    <p>
                      {t('shop:operations.holidays.preview.protectedDelivered', {
                        count: previewData.existingProtectedCompletedItemsCount,
                      })}
                    </p>
                  </div>
                  <p className="font-mono text-slate-900">
                    {t('shop:operations.holidays.preview.totalExpectedReduction')}{' '}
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
                        <span>{t('shop:operations.holidays.preview.overlappingTitle')}</span>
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
                  {t('common:actions.cancel')}
                </button>
                <button
                  type="button"
                  disabled={previewMutation.isPending}
                  onClick={() => previewMutation.mutate()}
                  className="min-h-[40px] rounded-xl border border-teal-700 bg-white px-4 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-50 cursor-pointer"
                >
                  {previewMutation.isPending
                    ? t('shop:operations.holidays.modal.calculating')
                    : previewData
                    ? t('shop:operations.holidays.modal.refreshPreview')
                    : t('shop:operations.holidays.modal.previewImpact')}
                </button>
                {previewData && (
                  <button
                    type="submit"
                    disabled={saveMutation.isPending}
                    className="min-h-[40px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer"
                  >
                    {saveMutation.isPending
                      ? t('shop:operations.holidays.modal.saving')
                      : t('shop:operations.holidays.modal.confirmHoliday')}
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
              {t('shop:operations.holidays.cancelModal.title', {
                name: cancelTarget.holidayName,
              })}
            </h2>
            <p className="text-xs text-slate-600">
              {t('shop:operations.holidays.cancelModal.description')}
            </p>
            <input
              type="text"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder={t('shop:operations.holidays.cancelModal.placeholder')}
              className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="min-h-[40px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                {t('shop:operations.holidays.cancelModal.keepHoliday')}
              </button>
              <button
                type="button"
                disabled={cancelMutation.isPending}
                onClick={() => cancelMutation.mutate()}
                className="min-h-[40px] rounded-xl bg-red-700 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                {t('shop:operations.holidays.cancelModal.confirmCancel')}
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
              <h2 className="text-base font-semibold text-slate-900">
                {t('shop:operations.holidays.auditModal.title')}
              </h2>
              <button
                type="button"
                onClick={() => setAuditHolidayId(null)}
                aria-label={t('common:actions.close')}
                className="cursor-pointer text-slate-500"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {auditQuery.isLoading && (
              <LoadingState label={t('shop:operations.holidays.auditModal.loading')} />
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
    </AppShell>
  );
}
