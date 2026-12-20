import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, CheckCircle2, Clock, RotateCcw, ShieldCheck, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiClientError } from '../../services/apiClient';
import { customerPortalApi } from '../../services/customerPortalApi';
import type {
  CustomerRequestApprovalMode,
  CustomerRequestPolicyRuleKey,
  UpdateShopCustomerRequestPolicyPayload,
} from '../../types/api';

const RULE_KEYS: CustomerRequestPolicyRuleKey[] = [
  'SKIP_DELIVERY',
  'TEMP_QTY_DECREASE',
  'TEMP_QTY_INCREASE',
  'EXTRA_MILK',
  'VACATION',
  'VACATION_RESUME',
  'SUBSCRIPTION_CHANGE',
  'FULFILMENT_CHANGE',
];

interface CustomerRequestPolicyModalProps {
  isReadOnly: boolean;
  onClose: () => void;
}

export function CustomerRequestPolicyModal({
  isReadOnly,
  onClose,
}: CustomerRequestPolicyModalProps) {
  const { t } = useTranslation(['shop', 'common']);
  const queryClient = useQueryClient();

  const policyQuery = useQuery({
    queryKey: ['shop-customer-request-policy'],
    queryFn: () => customerPortalApi.getShopRequestPolicy(),
  });

  const [draft, setDraft] =
    useState<UpdateShopCustomerRequestPolicyPayload | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'error' | 'success';
    text: string;
  } | null>(null);

  useEffect(() => {
    if (policyQuery.data && !draft) {
      const p = policyQuery.data.policy;
      setDraft({
        policyEnabled: p.policyEnabled,
        approvalModes: { ...p.approvalModes },
        morningCutoff: { ...p.morningCutoff },
        eveningCutoff: { ...p.eveningCutoff },
        applyToPickupSchedules: p.applyToPickupSchedules,
        allowOwnerLateApproval: p.allowOwnerLateApproval,
      });
    }
  }, [policyQuery.data, draft]);

  const saveMutation = useMutation({
    mutationFn: (payload: UpdateShopCustomerRequestPolicyPayload) =>
      customerPortalApi.updateShopRequestPolicy(payload),
    onSuccess: () => {
      setFeedback({
        type: 'success',
        text: t('shop:customerRequests.policy.savedSuccess'),
      });
      void queryClient.invalidateQueries({
        queryKey: ['shop-customer-request-policy'],
      });
      void queryClient.invalidateQueries({
        queryKey: ['shop-customer-requests'],
      });
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        text:
          err instanceof ApiClientError
            ? err.message
            : t('shop:customerRequests.policy.saveError'),
      });
    },
  });

  const handleModeChange = (
    ruleKey: CustomerRequestPolicyRuleKey,
    mode: CustomerRequestApprovalMode
  ) => {
    setDraft((prev) =>
      prev
        ? {
            ...prev,
            approvalModes: {
              ...prev.approvalModes,
              [ruleKey]: mode,
            },
          }
        : prev
    );
  };

  const handleResetRecommended = () => {
    const rec = policyQuery.data?.recommendedDefaults;
    if (!rec) return;
    setDraft((prev) =>
      prev
        ? {
            ...prev,
            approvalModes: { ...rec.approvalModes },
            morningCutoff: { ...rec.morningCutoff },
            eveningCutoff: { ...rec.eveningCutoff },
            applyToPickupSchedules: rec.applyToPickupSchedules,
            allowOwnerLateApproval: rec.allowOwnerLateApproval,
          }
        : prev
    );
    setFeedback(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-[1px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="request-policy-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl max-h-[92dvh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white shadow-xl border border-slate-200 flex flex-col">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-5 py-4 rounded-t-3xl sm:rounded-t-2xl">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-teal-700" aria-hidden="true" />
            <div>
              <h2
                id="request-policy-modal-title"
                className="text-base font-bold text-slate-900"
              >
                {t('shop:customerRequests.policy.title')}
              </h2>
              <p className="text-xs text-slate-500">
                {t('shop:customerRequests.policy.subtitle')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common:actions.close', { defaultValue: 'Close' })}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {policyQuery.isLoading && (
            <p className="py-8 text-center text-sm text-slate-500">
              {t('common:actions.loading', { defaultValue: 'Loading…' })}
            </p>
          )}

          {policyQuery.isError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800 flex items-start gap-2"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                {policyQuery.error instanceof Error
                  ? policyQuery.error.message
                  : t('shop:customerRequests.policy.loadError')}
              </span>
            </div>
          )}

          {draft && (
            <>
              {feedback && (
                <div
                  role={feedback.type === 'error' ? 'alert' : 'status'}
                  className={`rounded-xl border p-3 text-xs font-medium flex items-start gap-2 ${
                    feedback.type === 'error'
                      ? 'border-red-200 bg-red-50 text-red-800'
                      : 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  }`}
                >
                  {feedback.type === 'error' ? (
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                  )}
                  <span>{feedback.text}</span>
                </div>
              )}

              {/* Explicit opt-in gate */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {t('shop:customerRequests.policy.enableAutoTitle')}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {t('shop:customerRequests.policy.enableAutoDesc')}
                  </p>
                </div>
                <label className="inline-flex items-center cursor-pointer shrink-0 pt-0.5">
                  <input
                    type="checkbox"
                    disabled={isReadOnly}
                    checked={draft.policyEnabled}
                    onChange={(e) => {
                      setDraft((prev) =>
                        prev ? { ...prev, policyEnabled: e.target.checked } : prev
                      );
                      setFeedback(null);
                    }}
                    className="h-5 w-5 accent-teal-700 cursor-pointer"
                  />
                </label>
              </div>

              {/* Shift cutoffs (Asia/Kolkata) */}
              <section className="rounded-2xl border border-slate-200 p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-teal-700" aria-hidden="true" />
                  <h3 className="text-sm font-bold text-slate-900">
                    {t('shop:customerRequests.policy.cutoffSectionTitle')}
                  </h3>
                </div>
                <p className="text-xs text-slate-600">
                  {t('shop:customerRequests.policy.cutoffTimezoneNote')}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2">
                    <p className="text-xs font-bold text-slate-800">
                      {t('shop:customerRequests.policy.morningCutoffLabel')}
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="text-xs text-slate-600 space-y-1">
                        <span>{t('shop:customerRequests.policy.daysBeforeLabel')}</span>
                        <select
                          disabled={isReadOnly}
                          value={draft.morningCutoff.daysBefore}
                          onChange={(e) =>
                            setDraft((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    morningCutoff: {
                                      ...prev.morningCutoff,
                                      daysBefore: Number(e.target.value),
                                    },
                                  }
                                : prev
                            )
                          }
                          className="w-full min-h-[40px] rounded-xl border border-slate-300 bg-white px-2.5 text-xs font-medium"
                        >
                          {[0, 1, 2, 3, 4, 5, 6, 7].map((d) => (
                            <option key={d} value={d}>
                              {d === 0
                                ? t('shop:customerRequests.policy.sameDay')
                                : t('shop:customerRequests.policy.nDaysBefore', {
                                    count: d,
                                  })}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="text-xs text-slate-600 space-y-1">
                        <span>{t('shop:customerRequests.policy.timeLabel')}</span>
                        <input
                          type="time"
                          disabled={isReadOnly}
                          value={draft.morningCutoff.timeHhMm}
                          onChange={(e) =>
                            setDraft((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    morningCutoff: {
                                      ...prev.morningCutoff,
                                      timeHhMm: e.target.value,
                                    },
                                  }
                                : prev
                            )
                          }
                          className="w-full min-h-[40px] rounded-xl border border-slate-300 bg-white px-2.5 text-xs font-medium tabular-nums"
                        />
                      </label>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2">
                    <p className="text-xs font-bold text-slate-800">
                      {t('shop:customerRequests.policy.eveningCutoffLabel')}
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="text-xs text-slate-600 space-y-1">
                        <span>{t('shop:customerRequests.policy.daysBeforeLabel')}</span>
                        <select
                          disabled={isReadOnly}
                          value={draft.eveningCutoff.daysBefore}
                          onChange={(e) =>
                            setDraft((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    eveningCutoff: {
                                      ...prev.eveningCutoff,
                                      daysBefore: Number(e.target.value),
                                    },
                                  }
                                : prev
                            )
                          }
                          className="w-full min-h-[40px] rounded-xl border border-slate-300 bg-white px-2.5 text-xs font-medium"
                        >
                          {[0, 1, 2, 3, 4, 5, 6, 7].map((d) => (
                            <option key={d} value={d}>
                              {d === 0
                                ? t('shop:customerRequests.policy.sameDay')
                                : t('shop:customerRequests.policy.nDaysBefore', {
                                    count: d,
                                  })}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="text-xs text-slate-600 space-y-1">
                        <span>{t('shop:customerRequests.policy.timeLabel')}</span>
                        <input
                          type="time"
                          disabled={isReadOnly}
                          value={draft.eveningCutoff.timeHhMm}
                          onChange={(e) =>
                            setDraft((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    eveningCutoff: {
                                      ...prev.eveningCutoff,
                                      timeHhMm: e.target.value,
                                    },
                                  }
                                : prev
                            )
                          }
                          className="w-full min-h-[40px] rounded-xl border border-slate-300 bg-white px-2.5 text-xs font-medium tabular-nums"
                        />
                      </label>
                    </div>
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      disabled={isReadOnly}
                      checked={draft.applyToPickupSchedules}
                      onChange={(e) =>
                        setDraft((prev) =>
                          prev
                            ? {
                                ...prev,
                                applyToPickupSchedules: e.target.checked,
                              }
                            : prev
                        )
                      }
                      className="mt-0.5 h-4 w-4 accent-teal-700"
                    />
                    <span>{t('shop:customerRequests.policy.applyToPickupLabel')}</span>
                  </label>
                  <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      disabled={isReadOnly}
                      checked={draft.allowOwnerLateApproval}
                      onChange={(e) =>
                        setDraft((prev) =>
                          prev
                            ? {
                                ...prev,
                                allowOwnerLateApproval: e.target.checked,
                              }
                            : prev
                        )
                      }
                      className="mt-0.5 h-4 w-4 accent-teal-700"
                    />
                    <span>
                      {t('shop:customerRequests.policy.allowLateOverrideLabel')}
                    </span>
                  </label>
                </div>
              </section>

              {/* Per-request-type approval modes */}
              <section className="rounded-2xl border border-slate-200 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-slate-900">
                    {t('shop:customerRequests.policy.rulesTitle')}
                  </h3>
                  {!isReadOnly && (
                    <button
                      type="button"
                      onClick={handleResetRecommended}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {t('shop:customerRequests.policy.resetRecommendedBtn')}
                      </span>
                    </button>
                  )}
                </div>

                <div className="divide-y divide-slate-100">
                  {RULE_KEYS.map((ruleKey) => (
                    <div
                      key={ruleKey}
                      className="py-2.5 flex flex-wrap items-center justify-between gap-2"
                    >
                      <span className="text-xs font-semibold text-slate-800">
                        {t(`shop:customerRequests.policy.rules.${ruleKey}`)}
                      </span>
                      <select
                        aria-label={t(
                          `shop:customerRequests.policy.rules.${ruleKey}`
                        )}
                        disabled={isReadOnly}
                        value={draft.approvalModes[ruleKey]}
                        onChange={(e) =>
                          handleModeChange(
                            ruleKey,
                            e.target.value as CustomerRequestApprovalMode
                          )
                        }
                        className="min-h-[38px] rounded-xl border border-slate-300 bg-white px-3 text-xs font-medium text-slate-800"
                      >
                        <option value="AUTO_BEFORE_CUTOFF">
                          {t('shop:customerRequests.policy.modes.AUTO_BEFORE_CUTOFF')}
                        </option>
                        <option value="MANUAL">
                          {t('shop:customerRequests.policy.modes.MANUAL')}
                        </option>
                      </select>
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}
        </div>

        <div className="sticky bottom-0 flex items-center justify-end gap-2.5 border-t border-slate-100 bg-white px-5 py-4 rounded-b-2xl">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            {t('common:actions.close', { defaultValue: 'Close' })}
          </button>
          {!isReadOnly && draft && (
            <button
              type="button"
              disabled={saveMutation.isPending}
              onClick={() => saveMutation.mutate(draft)}
              className="min-h-[44px] rounded-xl bg-teal-700 px-5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
            >
              {saveMutation.isPending
                ? t('common:actions.saving', { defaultValue: 'Saving…' })
                : t('shop:customerRequests.policy.saveBtn')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
