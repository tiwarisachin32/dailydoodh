import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, RotateCcw, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiClientError } from '../../services/apiClient';
import { customerApi } from '../../services/customerApi';
import { customerSubscriptionApi } from '../../services/customerSubscriptionApi';
import type {
  CustomerRecord,
  DeliveryRouteRecord,
  EmployeeProfileRecord,
  ShopUsageSummary,
} from '../../types/api';
import {
  formatFrequencyLabel,
  formatPaiseToInr,
  formatQuantityWithUnit,
} from '../../utils/formatters';

interface CustomerReactivateModalProps {
  customer: CustomerRecord;
  usage?: ShopUsageSummary;
  employees: EmployeeProfileRecord[];
  routes: DeliveryRouteRecord[];
  onClose: () => void;
  onSuccess?: (updated: CustomerRecord) => void;
}

export function CustomerReactivateModal({
  customer,
  usage,
  employees,
  routes,
  onClose,
  onSuccess,
}: CustomerReactivateModalProps) {
  const { t } = useTranslation(['shop', 'common']);
  const queryClient = useQueryClient();
  const [mobile, setMobile] = useState(customer.mobile);
  const [whatsappNumber, setWhatsappNumber] = useState(
    customer.whatsappNumber ?? customer.mobile
  );
  const [addressLine1, setAddressLine1] = useState(customer.addressLine1);
  const [locality, setLocality] = useState(customer.locality ?? '');
  const [assignedEmployeeId, setAssignedEmployeeId] = useState(
    customer.assignedEmployeeId ?? ''
  );
  const [routeId, setRouteId] = useState(customer.routeId ?? '');
  const [reason, setReason] = useState(() =>
    t('shop:customers.reactivate.defaultReason')
  );
  const [subscriptionRestartDecision, setSubscriptionRestartDecision] = useState<
    'CONFIRM_RESTART' | 'PAUSE_ON_REACTIVATE' | ''
  >('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const subscriptionsQuery = useQuery({
    queryKey: ['customer-subscriptions', customer._id, 'reactivate-check'],
    queryFn: () => customerSubscriptionApi.listForCustomer(customer._id),
  });

  const existingSubs = subscriptionsQuery.data?.items ?? [];
  const activeSubs = existingSubs.filter((s) => s.status === 'ACTIVE');
  const pausedSubs = existingSubs.filter((s) => s.status === 'PAUSED');
  const stoppedSubs = existingSubs.filter((s) => s.status === 'STOPPED');
  const requiresDecision = activeSubs.length > 0;

  const activeEmployees = employees.filter((e) => e.status === 'ACTIVE');
  const activeRoutes = routes.filter((r) => r.status === 'ACTIVE');

  const mutation = useMutation({
    mutationFn: () => {
      if (requiresDecision && !subscriptionRestartDecision) {
        throw new Error(
          t('shop:customers.reactivate.validationDecisionRequired')
        );
      }
      return customerApi.updateStatus(customer._id, {
        status: 'ACTIVE',
        reason: reason.trim() || 'Customer reactivated',
        mobile: mobile.trim(),
        whatsappNumber: whatsappNumber.trim() || null,
        addressLine1: addressLine1.trim(),
        locality: locality.trim() || null,
        assignedEmployeeId: assignedEmployeeId || null,
        routeId: routeId || null,
        ...(subscriptionRestartDecision
          ? { subscriptionRestartDecision }
          : {}),
      });
    },
    onSuccess: async (updated) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['customers'] }),
        queryClient.invalidateQueries({
          queryKey: ['customer-detail', customer._id],
        }),
        queryClient.invalidateQueries({
          queryKey: ['customer-status-history', customer._id],
        }),
        queryClient.invalidateQueries({
          queryKey: ['customer-assignment-history', customer._id],
        }),
        queryClient.invalidateQueries({
          queryKey: ['customer-subscriptions', customer._id],
        }),
        queryClient.invalidateQueries({
          queryKey: ['customer-monthly-calendar', customer._id],
        }),
        queryClient.invalidateQueries({
          queryKey: ['shop-subscriptions-overview'],
        }),
        queryClient.invalidateQueries({ queryKey: ['daily-requirements'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-subscription'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-employees'] }),
      ]);
      onSuccess?.(updated);
      onClose();
    },
    onError: (err) => {
      setErrorMsg(
        err instanceof ApiClientError || err instanceof Error
          ? err.message
          : t('shop:customers.reactivate.error')
      );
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
      aria-labelledby="reactivate-customer-title"
    >
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <RotateCcw className="h-5 w-5 text-teal-700" aria-hidden="true" />
            <div>
              <h2
                id="reactivate-customer-title"
                className="text-base font-semibold text-slate-900"
              >
                {t('shop:customers.reactivate.title', {
                  code: customer.customerCode,
                })}
              </h2>
              <p className="text-xs text-slate-500">
                {t('shop:customers.reactivate.subtitle')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common:actions.close')}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {usage && (
            <div
              className={`rounded-xl border p-3 text-xs ${
                usage.remainingCustomerSlots === 0
                  ? 'border-red-200 bg-red-50 text-red-900'
                  : 'border-sky-200 bg-sky-50 text-sky-900'
              }`}
            >
              {usage.remainingCustomerSlots === 0 ? (
                <div className="flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <p>
                    {t('shop:customers.reactivate.noSlotsAvailable', {
                      used: usage.activeOrPausedCustomers,
                      limit: usage.customerLimit,
                    })}
                  </p>
                </div>
              ) : (
                <p>
                  {t('shop:customers.reactivate.slotUsageNotice', {
                    remaining: usage.remainingCustomerSlots,
                    limit: usage.customerLimit,
                  })}
                </p>
              )}
            </div>
          )}

          {customer.openingBalanceType !== 'NONE' && (
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-700">
              {t('shop:customers.reactivate.preservedOpeningBalance')}{' '}
              <span className="font-mono font-semibold text-slate-900">
                {formatPaiseToInr(customer.openingBalancePaise)} (
                {t(
                  `shop:customers.balanceType.${customer.openingBalanceType}`
                )}
                )
              </span>
            </div>
          )}

          {/* Existing Subscriptions Review & Explicit Restart Decision */}
          {existingSubs.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2.5 text-xs">
              <p className="font-semibold text-slate-900">
                {t('shop:customers.reactivate.existingSubscriptionsTitle', {
                  active: activeSubs.length,
                  paused: pausedSubs.length,
                  stopped: stoppedSubs.length,
                })}
              </p>
              <ul className="space-y-1 text-slate-700">
                {existingSubs.map((s) => (
                  <li key={s._id} className="flex justify-between gap-2">
                    <span>
                      {s.product?.name ?? s.subscriptionCode} (
                      {t(`shop:customers.shifts.${s.deliveryShift}`)}) ·{' '}
                      {s.currentRevision && s.product
                        ? formatQuantityWithUnit(
                            s.currentRevision.quantityBase,
                            s.product.baseUnit,
                            s.product.displayUnit
                          )
                        : ''}{' '}
                      ·{' '}
                      {s.currentRevision
                        ? formatFrequencyLabel(
                            s.currentRevision.frequency,
                            s.currentRevision.selectedWeekdays,
                            s.currentRevision.intervalDays
                          )
                        : ''}
                    </span>
                    <span className="font-mono font-semibold">
                      {t(`common:status.${s.status}`)}
                    </span>
                  </li>
                ))}
              </ul>

              {stoppedSubs.length > 0 && (
                <p className="text-[11px] text-slate-500">
                  {t('shop:customers.reactivate.stoppedNotice')}
                </p>
              )}

              {requiresDecision && (
                <div className="space-y-2 border-t border-slate-200 pt-2.5">
                  <p className="font-semibold text-amber-900">
                    {t('shop:customers.reactivate.decisionPrompt', {
                      count: activeSubs.length,
                    })}
                  </p>
                  <label className="flex items-start gap-2 rounded-lg border border-slate-300 bg-white p-2.5 cursor-pointer">
                    <input
                      type="radio"
                      name="restartDecision"
                      value="CONFIRM_RESTART"
                      checked={
                        subscriptionRestartDecision === 'CONFIRM_RESTART'
                      }
                      onChange={() =>
                        setSubscriptionRestartDecision('CONFIRM_RESTART')
                      }
                      className="mt-0.5"
                    />
                    <span>
                      <strong className="block text-slate-900">
                        {t('shop:customers.reactivate.confirmRestartTitle')}
                      </strong>
                      <span className="text-[11px] text-slate-600">
                        {t('shop:customers.reactivate.confirmRestartHint')}
                      </span>
                    </span>
                  </label>
                  <label className="flex items-start gap-2 rounded-lg border border-slate-300 bg-white p-2.5 cursor-pointer">
                    <input
                      type="radio"
                      name="restartDecision"
                      value="PAUSE_ON_REACTIVATE"
                      checked={
                        subscriptionRestartDecision === 'PAUSE_ON_REACTIVATE'
                      }
                      onChange={() =>
                        setSubscriptionRestartDecision('PAUSE_ON_REACTIVATE')
                      }
                      className="mt-0.5"
                    />
                    <span>
                      <strong className="block text-slate-900">
                        {t('shop:customers.reactivate.pauseOnReactivateTitle')}
                      </strong>
                      <span className="text-[11px] text-slate-600">
                        {t('shop:customers.reactivate.pauseOnReactivateHint')}
                      </span>
                    </span>
                  </label>
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t('shop:customers.reactivate.mobileLabel')}
              </label>
              <input
                type="tel"
                required
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t('shop:customers.reactivate.whatsappLabel')}
              </label>
              <input
                type="tel"
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              {t('shop:customers.reactivate.addressLabel')}
            </label>
            <textarea
              rows={2}
              required
              value={addressLine1}
              onChange={(e) => setAddressLine1(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t('shop:customers.reactivate.localityLabel')}
              </label>
              <input
                type="text"
                value={locality}
                onChange={(e) => setLocality(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t('shop:customers.reactivate.assignEmployeeLabel')}
              </label>
              <select
                value={assignedEmployeeId}
                onChange={(e) => setAssignedEmployeeId(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="">
                  {t('shop:customers.reactivate.unassigned')}
                </option>
                {activeEmployees.map((emp) => (
                  <option key={emp._id} value={emp._id}>
                    {emp.employeeCode} · {emp.fullName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t('shop:customers.reactivate.deliveryRouteLabel')}
              </label>
              <select
                value={routeId}
                onChange={(e) => setRouteId(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="">
                  {t('shop:customers.reactivate.noRoute')}
                </option>
                {activeRoutes.map((r) => (
                  <option key={r._id} value={r._id}>
                    {r.routeCode} · {r.routeName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t('shop:customers.reactivate.noteLabel')}
              </label>
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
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
              {t('common:actions.cancel')}
            </button>
            <button
              type="submit"
              disabled={
                mutation.isPending ||
                subscriptionsQuery.isLoading ||
                (requiresDecision && !subscriptionRestartDecision) ||
                (usage !== undefined && usage.remainingCustomerSlots === 0)
              }
              className="min-h-[44px] rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer"
            >
              {mutation.isPending
                ? t('shop:customers.reactivate.reactivating')
                : t('shop:customers.reactivate.reactivateButton')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
