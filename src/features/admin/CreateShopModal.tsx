import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Check, Sparkles, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { adminApi, type CreateShopPayload } from '../../services/adminApi';
import { ApiClientError } from '../../services/apiClient';
import type {
  PlatformModule,
  ShopModuleGrantInput,
  SubscriptionQuotation,
} from '../../types/api';
import { formatPaiseToInr } from '../../utils/formatters';
import {
  ALL_PLATFORM_MODULES,
  PLATFORM_MODULES,
} from '../../utils/moduleEntitlements';

interface ModuleDraftState {
  selected: boolean;
  effectiveFrom: string;
  expiresAt: string;
  isComplimentary: boolean;
  reason: string;
}

type ModuleDraftMap = Record<PlatformModule, ModuleDraftState>;

function buildDefaultModuleDrafts(
  includedModules?: PlatformModule[]
): ModuleDraftMap {
  const included = new Set<PlatformModule>(
    includedModules && includedModules.length > 0
      ? includedModules
      : [PLATFORM_MODULES.DELIVERY]
  );
  return {
    DELIVERY: {
      selected: included.has(PLATFORM_MODULES.DELIVERY),
      effectiveFrom: '',
      expiresAt: '',
      isComplimentary: false,
      reason: '',
    },
    PICKUP: {
      selected: included.has(PLATFORM_MODULES.PICKUP),
      effectiveFrom: '',
      expiresAt: '',
      isComplimentary: false,
      reason: '',
    },
    POS: {
      selected: included.has(PLATFORM_MODULES.POS),
      effectiveFrom: '',
      expiresAt: '',
      isComplimentary: false,
      reason: '',
    },
  };
}

export function CreateShopModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (shopId: string) => void;
}) {
  const { t } = useTranslation(['admin', 'common']);
  const queryClient = useQueryClient();
  const [form, setForm] = useState<CreateShopPayload>({
    shopName: '',
    ownerName: '',
    mobile: '',
    email: '',
    address: '',
    city: '',
    state: '',
    postalCode: '',
    upiId: '',
    planId: '',
    initialPassword: '',
  });
  const [moduleDrafts, setModuleDrafts] = useState<ModuleDraftMap>(() =>
    buildDefaultModuleDrafts([PLATFORM_MODULES.DELIVERY])
  );
  const [hasCustomizedModules, setHasCustomizedModules] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const plansQuery = useQuery({
    queryKey: ['admin-plans'],
    queryFn: () => adminApi.listPlans(),
  });

  const activePlans = (plansQuery.data ?? []).filter((p) => p.isActive);

  useEffect(() => {
    if (activePlans.length > 0 && !form.planId) {
      const basicPlan =
        activePlans.find((p) => p.planCode === 'BASIC') ?? activePlans[0];
      setForm((prev) => ({ ...prev, planId: basicPlan._id }));
      if (!hasCustomizedModules) {
        setModuleDrafts(buildDefaultModuleDrafts(basicPlan.includedModules));
      }
    }
  }, [activePlans, form.planId, hasCustomizedModules]);

  const mutation = useMutation({
    mutationFn: (payload: CreateShopPayload) =>
      adminApi.createShop({
        ...payload,
        planId: payload.planId || undefined,
      }),
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: ['admin-shops'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-subscriptions'] });
      onCreated(result.shop._id);
    },
    onError: (err) => {
      setError(
        err instanceof ApiClientError
          ? err.message
          : t('admin:createShopModal.submitError')
      );
    },
  });

  const selectedPlan =
    activePlans.find((p) => p._id === form.planId) ?? activePlans[0] ?? null;

  const selectedModules = ALL_PLATFORM_MODULES.filter(
    (mod) => moduleDrafts[mod].selected
  );

  const complimentarySignature = selectedModules
    .map((mod) =>
      moduleDrafts[mod].isComplimentary
        ? `${mod}:${moduleDrafts[mod].reason.trim()}`
        : mod
    )
    .join('|');

  const quoteQuery = useQuery<SubscriptionQuotation>({
    queryKey: [
      'admin-create-shop-quote',
      selectedPlan?._id ?? '',
      selectedModules.join(','),
      complimentarySignature,
    ],
    enabled: Boolean(selectedPlan?._id) && selectedModules.length > 0,
    queryFn: () =>
      adminApi.quoteSubscription({
        planId: selectedPlan!._id,
        selectedModules,
        billingMonths: 1,
        complimentaryModules: selectedModules
          .filter((mod) => moduleDrafts[mod].isComplimentary)
          .map((mod) => ({
            module: mod,
            isComplimentary: true,
            reason: moduleDrafts[mod].reason.trim() || null,
            status: 'ACTIVE' as const,
          })),
      }),
  });

  function handleSelectPlan(planId: string) {
    updateField('planId', planId);
    const chosen = activePlans.find((p) => p._id === planId);
    if (chosen && !hasCustomizedModules) {
      setModuleDrafts(buildDefaultModuleDrafts(chosen.includedModules));
    }
  }

  function toggleModule(mod: PlatformModule) {
    setHasCustomizedModules(true);
    setModuleDrafts((prev) => {
      const currentlySelectedCount = ALL_PLATFORM_MODULES.filter(
        (m) => prev[m].selected
      ).length;
      if (prev[mod].selected && currentlySelectedCount <= 1) {
        setError(t('admin:modules.atLeastOneRequired'));
        return prev;
      }
      setError(null);
      return {
        ...prev,
        [mod]: {
          ...prev[mod],
          selected: !prev[mod].selected,
        },
      };
    });
  }

  function updateModuleDraft(
    mod: PlatformModule,
    patch: Partial<ModuleDraftState>
  ) {
    setHasCustomizedModules(true);
    setModuleDrafts((prev) => ({
      ...prev,
      [mod]: {
        ...prev[mod],
        ...patch,
      },
    }));
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (mutation.isPending) return;
    setError(null);

    if (
      !form.shopName.trim() ||
      !form.ownerName.trim() ||
      !form.mobile.trim() ||
      !form.email.trim() ||
      !form.address.trim() ||
      !form.city.trim() ||
      !form.state.trim() ||
      !form.postalCode.trim() ||
      !form.initialPassword
    ) {
      setError(t('admin:createShopModal.requiredFieldsError'));
      return;
    }

    if (selectedModules.length === 0) {
      setError(t('admin:modules.atLeastOneRequired'));
      return;
    }

    const planIncluded = new Set<PlatformModule>(
      selectedPlan?.includedModules && selectedPlan.includedModules.length > 0
        ? selectedPlan.includedModules
        : [PLATFORM_MODULES.DELIVERY]
    );

    const moduleEntitlements: ShopModuleGrantInput[] = [];
    for (const mod of selectedModules) {
      const draft = moduleDrafts[mod];
      if (draft.isComplimentary && !draft.reason.trim()) {
        setError(
          t('admin:modules.complimentaryReasonRequired', {
            module: t(`admin:modules.names.${mod}`),
          })
        );
        return;
      }
      if (
        draft.effectiveFrom &&
        draft.expiresAt &&
        draft.expiresAt <= draft.effectiveFrom
      ) {
        setError(
          t('admin:modules.invalidDateRange', {
            module: t(`admin:modules.names.${mod}`),
          })
        );
        return;
      }
      moduleEntitlements.push({
        module: mod,
        status: 'ACTIVE',
        source: draft.isComplimentary
          ? 'COMPLIMENTARY'
          : planIncluded.has(mod)
            ? 'PLAN_INCLUDED'
            : 'PLATFORM_GRANTED',
        ...(draft.effectiveFrom ? { effectiveFrom: draft.effectiveFrom } : {}),
        ...(draft.expiresAt ? { expiresAt: draft.expiresAt } : { expiresAt: null }),
        isComplimentary: draft.isComplimentary,
        reason: draft.reason.trim() || null,
      });
    }

    mutation.mutate({
      ...form,
      modules: selectedModules,
      moduleEntitlements,
    });
  }

  function updateField<K extends keyof CreateShopPayload>(
    key: K,
    value: CreateShopPayload[K]
  ) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-shop-title"
    >
      <div className="max-h-[92vh] w-full sm:max-w-2xl overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white border border-slate-200 p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-5">
          <div>
            <h2
              id="create-shop-title"
              className="text-lg font-bold text-slate-900"
            >
              {t('admin:createShopModal.title')}
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              {t('admin:createShopModal.subtitle')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common:actions.close')}
            className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800 flex items-start gap-2"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {t('admin:createShopModal.shopNameLabel')}
              </label>
              <input
                type="text"
                value={form.shopName}
                onChange={(e) => updateField('shopName', e.target.value)}
                placeholder={t('admin:createShopModal.shopNamePlaceholder')}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {t('admin:createShopModal.ownerNameLabel')}
              </label>
              <input
                type="text"
                value={form.ownerName}
                onChange={(e) => updateField('ownerName', e.target.value)}
                placeholder={t('admin:createShopModal.ownerNamePlaceholder')}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {t('admin:createShopModal.ownerMobileLabel')}
              </label>
              <input
                type="tel"
                value={form.mobile}
                onChange={(e) => updateField('mobile', e.target.value)}
                placeholder={t('admin:createShopModal.ownerMobilePlaceholder')}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {t('admin:createShopModal.ownerEmailLabel')}
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => updateField('email', e.target.value)}
                placeholder={t('admin:createShopModal.ownerEmailPlaceholder')}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              {t('admin:createShopModal.addressLabel')}
            </label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => updateField('address', e.target.value)}
              placeholder={t('admin:createShopModal.addressPlaceholder')}
              className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {t('admin:createShopModal.cityLabel')}
              </label>
              <input
                type="text"
                value={form.city}
                onChange={(e) => updateField('city', e.target.value)}
                placeholder={t('admin:createShopModal.cityPlaceholder')}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {t('admin:createShopModal.stateLabel')}
              </label>
              <input
                type="text"
                value={form.state}
                onChange={(e) => updateField('state', e.target.value)}
                placeholder={t('admin:createShopModal.statePlaceholder')}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {t('admin:createShopModal.postalCodeLabel')}
              </label>
              <input
                type="text"
                value={form.postalCode}
                onChange={(e) => updateField('postalCode', e.target.value)}
                placeholder={t('admin:createShopModal.postalCodePlaceholder')}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              />
            </div>
          </div>

          {/* Plan Selection (2-month free trial) */}
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between gap-2">
              <label className="block text-sm font-medium text-slate-700">
                {t('admin:createShopModal.planLabel')}
              </label>
              {selectedPlan && (
                <span className="font-mono text-xs text-slate-600 tabular-nums">
                  {t('admin:createShopModal.planLimitsLine', {
                    customers: selectedPlan.maxCustomers,
                    employees: selectedPlan.maxEmployees,
                  })}
                </span>
              )}
            </div>

            {plansQuery.isLoading ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-xs text-slate-600">
                {t('admin:createShopModal.loadingPlans')}
              </div>
            ) : activePlans.length === 0 ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs text-amber-800">
                {t('admin:createShopModal.defaultBasicNotice')}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {activePlans.map((plan) => {
                  const isSelected = plan._id === form.planId;
                  return (
                    <button
                      key={plan._id}
                      type="button"
                      onClick={() => handleSelectPlan(plan._id)}
                      className={`min-h-[76px] text-left rounded-xl border p-3 transition-colors cursor-pointer ${
                        isSelected
                          ? 'border-teal-700 bg-teal-50/70 ring-1 ring-teal-700'
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-900">
                          {plan.name}
                        </span>
                        {isSelected && (
                          <Check
                            className="h-4 w-4 text-teal-700 shrink-0"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                      <p className="mt-0.5 font-mono text-xs font-semibold text-teal-800 tabular-nums">
                        {formatPaiseToInr(plan.monthlyPricePaise)}
                        {t('admin:createShopModal.perMo')}
                      </p>
                      <p className="mt-1 text-[11px] text-slate-600 tabular-nums">
                        {t('admin:createShopModal.planCardLimits', {
                          customers: plan.maxCustomers,
                          employees: plan.maxEmployees,
                        })}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Enabled Business Modules */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  {t('admin:modules.createShopTitle')}
                </p>
                <p className="text-xs text-slate-600">
                  {t('admin:modules.createShopSubtitle')}
                </p>
              </div>
              {hasCustomizedModules && selectedPlan && (
                <button
                  type="button"
                  onClick={() => {
                    setHasCustomizedModules(false);
                    setModuleDrafts(
                      buildDefaultModuleDrafts(selectedPlan.includedModules)
                    );
                  }}
                  className="text-xs font-medium text-teal-700 hover:text-teal-800 cursor-pointer"
                >
                  {t('admin:modules.resetToPlanDefaults')}
                </button>
              )}
            </div>

            <div className="space-y-2.5">
              {ALL_PLATFORM_MODULES.map((mod) => {
                const draft = moduleDrafts[mod];
                const isLastSelected =
                  draft.selected && selectedModules.length <= 1;
                return (
                  <div
                    key={mod}
                    className={`rounded-xl border bg-white p-3 transition-colors ${
                      draft.selected ? 'border-teal-300' : 'border-slate-200'
                    }`}
                  >
                    <label className="flex items-start justify-between gap-3 cursor-pointer">
                      <div className="flex items-start gap-2.5">
                        <input
                          type="checkbox"
                          checked={draft.selected}
                          disabled={isLastSelected}
                          onChange={() => toggleModule(mod)}
                          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-700 disabled:opacity-60"
                        />
                        <div>
                          <span className="text-sm font-semibold text-slate-900">
                            {t(`admin:modules.names.${mod}`)}
                          </span>
                          <p className="text-xs text-slate-500">
                            {t(`admin:modules.descriptions.${mod}`)}
                          </p>
                        </div>
                      </div>
                      {draft.isComplimentary && draft.selected && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 border border-amber-200 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                          <Sparkles className="h-3 w-3" aria-hidden="true" />
                          {t('admin:modules.complimentaryTag')}
                        </span>
                      )}
                    </label>

                    {draft.selected && (
                      <div className="mt-3 grid grid-cols-1 gap-2.5 border-t border-slate-100 pt-2.5 sm:grid-cols-3">
                        <div>
                          <label className="block text-[11px] font-medium text-slate-600 mb-1">
                            {t('admin:modules.effectiveFromLabel')}
                          </label>
                          <input
                            type="date"
                            value={draft.effectiveFrom}
                            onChange={(e) =>
                              updateModuleDraft(mod, {
                                effectiveFrom: e.target.value,
                              })
                            }
                            className="min-h-[36px] w-full rounded-lg border border-slate-300 px-2.5 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium text-slate-600 mb-1">
                            {t('admin:modules.expiresAtLabel')}
                          </label>
                          <input
                            type="date"
                            value={draft.expiresAt}
                            onChange={(e) =>
                              updateModuleDraft(mod, {
                                expiresAt: e.target.value,
                              })
                            }
                            className="min-h-[36px] w-full rounded-lg border border-slate-300 px-2.5 text-xs"
                          />
                        </div>
                        <div className="flex items-end pb-1">
                          <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={draft.isComplimentary}
                              onChange={(e) =>
                                updateModuleDraft(mod, {
                                  isComplimentary: e.target.checked,
                                })
                              }
                              className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-700"
                            />
                            <span>{t('admin:modules.complimentaryAccessLabel')}</span>
                          </label>
                        </div>

                        {(draft.isComplimentary || draft.expiresAt) && (
                          <div className="sm:col-span-3">
                            <input
                              type="text"
                              value={draft.reason}
                              maxLength={240}
                              onChange={(e) =>
                                updateModuleDraft(mod, { reason: e.target.value })
                              }
                              placeholder={
                                draft.isComplimentary
                                  ? t('admin:modules.complimentaryReasonPlaceholder')
                                  : t('admin:modules.optionalGrantNotePlaceholder')
                              }
                              className="min-h-[36px] w-full rounded-lg border border-slate-300 px-2.5 text-xs"
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {selectedPlan && selectedModules.length > 0 && (
              <div className="rounded-xl border border-teal-200 bg-white p-3.5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-800">
                    {t('admin:createShopModal.postTrialQuoteHeading')}
                  </span>
                  {quoteQuery.isLoading ? (
                    <span className="text-xs text-slate-500">
                      {t('common:actions.loading', { defaultValue: 'Calculating...' })}
                    </span>
                  ) : quoteQuery.data ? (
                    <span className="font-mono text-sm font-bold text-teal-800 tabular-nums">
                      {formatPaiseToInr(quoteQuery.data.netMonthlyPaise)}
                      {t('admin:createShopModal.perMo')}
                    </span>
                  ) : null}
                </div>

                {quoteQuery.data && (
                  <div className="space-y-1 text-[11px] text-slate-600">
                    {quoteQuery.data.moduleCharges.map((line) => (
                      <div
                        key={`q-${line.module}`}
                        className="flex items-center justify-between gap-2"
                      >
                        <span>
                          {t(`admin:modules.shortNames.${line.module}`)}
                          {line.isComplimentary && (
                            <span className="ml-1.5 rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-medium text-indigo-800">
                              {t('admin:modules.complimentaryTag')}
                            </span>
                          )}
                        </span>
                        <span className="font-mono tabular-nums text-slate-800">
                          {line.isComplimentary
                            ? formatPaiseToInr(0)
                            : line.configured === false
                            ? t('admin:plans.rateNotConfigured')
                            : formatPaiseToInr(line.chargedPaise)}
                        </span>
                      </div>
                    ))}
                    {quoteQuery.data.discountPaise > 0 && (
                      <div className="flex items-center justify-between gap-2 text-emerald-700 font-medium">
                        <span>
                          {quoteQuery.data.discountLabel ||
                            t('admin:plans.bundleDiscountApplied')}
                        </span>
                        <span className="font-mono tabular-nums">
                          -{formatPaiseToInr(quoteQuery.data.discountPaise)}
                        </span>
                      </div>
                    )}
                    <p className="border-t border-slate-100 pt-1 text-[10px] text-slate-500">
                      {t('admin:createShopModal.freeTrialQuoteNote')}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {t('admin:createShopModal.upiIdLabel')}
              </label>
              <input
                type="text"
                value={form.upiId ?? ''}
                onChange={(e) => updateField('upiId', e.target.value)}
                placeholder={t('admin:createShopModal.upiIdPlaceholder')}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {t('admin:createShopModal.tempPasswordLabel')}
              </label>
              <input
                type="password"
                value={form.initialPassword}
                onChange={(e) => updateField('initialPassword', e.target.value)}
                placeholder={t('admin:createShopModal.tempPasswordPlaceholder')}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              />
              <p className="mt-1 text-xs text-slate-500">
                {t('admin:createShopModal.tempPasswordHint')}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              {t('common:actions.cancel')}
            </button>
            <button
              type="submit"
              disabled={mutation.isPending}
              className="min-h-[44px] rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer"
            >
              {mutation.isPending
                ? t('admin:createShopModal.creatingShop')
                : t('admin:createShopModal.createButton', {
                    planName:
                      selectedPlan?.name ??
                      t('admin:createShopModal.freePlanWord'),
                  })}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
