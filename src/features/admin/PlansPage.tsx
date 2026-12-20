import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Info,
  Plus,
  Trash2,
} from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { LoadingState } from '../../components/LoadingState';
import { AppShell } from '../../layouts/AppShell';
import { adminApi } from '../../services/adminApi';
import { ApiClientError } from '../../services/apiClient';
import type {
  PlanBundleDiscount,
  PlanRecord,
  PlatformModule,
  SubscriptionDiscountType,
} from '../../types/api';
import { formatIstDate, formatPaiseToInr } from '../../utils/formatters';
import {
  ALL_PLATFORM_MODULES,
  PLATFORM_MODULES,
  deduplicateClientModules,
} from '../../utils/moduleEntitlements';

const SEVEN_MODULE_COMBOS: Array<{ key: string; modules: PlatformModule[] }> = [
  { key: 'DELIVERY', modules: ['DELIVERY'] },
  { key: 'PICKUP', modules: ['PICKUP'] },
  { key: 'POS', modules: ['POS'] },
  { key: 'DELIVERY+PICKUP', modules: ['DELIVERY', 'PICKUP'] },
  { key: 'DELIVERY+POS', modules: ['DELIVERY', 'POS'] },
  { key: 'PICKUP+POS', modules: ['PICKUP', 'POS'] },
  { key: 'DELIVERY+PICKUP+POS', modules: ['DELIVERY', 'PICKUP', 'POS'] },
];

interface BundleDiscountDraft {
  id: string;
  combinationKey: string;
  discountType: Exclude<SubscriptionDiscountType, 'NONE'>;
  discountInput: string;
  label: string;
  isActive: boolean;
}

function paiseToInputString(paise?: number | null): string {
  if (typeof paise !== 'number' || !Number.isFinite(paise)) return '';
  return String(paise / 100);
}

function parseOptionalRupeesToPaise(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0) return Number.NaN;
  return Math.round(parsed * 100);
}

function buildDiscountDrafts(
  discounts?: PlanBundleDiscount[]
): BundleDiscountDraft[] {
  if (!Array.isArray(discounts)) return [];
  return discounts.map((d, idx) => ({
    id: `${d.combinationKey}-${idx}-${d.discountType}`,
    combinationKey:
      d.combinationKey || deduplicateClientModules(d.modules).join('+'),
    discountType: d.discountType,
    discountInput:
      d.discountType === 'PERCENT'
        ? String(d.discountValue)
        : String(d.discountValue / 100),
    label: d.label ?? '',
    isActive: d.isActive !== false,
  }));
}

function PlanEditorCard({ plan }: { plan: PlanRecord }) {
  const { t } = useTranslation(['admin', 'common']);
  const queryClient = useQueryClient();

  const activeSchedule = plan.pricingSchedule;
  const effectiveModulePricing =
    activeSchedule?.modulePricing ?? plan.modulePricing;
  const effectiveBundleDiscounts =
    activeSchedule?.bundleDiscounts ?? plan.bundleDiscounts;

  const [name, setName] = useState(plan.name);
  const [description, setDescription] = useState(plan.description ?? '');
  const [priceRupees, setPriceRupees] = useState(
    String((activeSchedule?.monthlyPricePaise ?? plan.monthlyPricePaise) / 100)
  );
  const [modulePriceInputs, setModulePriceInputs] = useState<
    Record<PlatformModule, string>
  >({
    DELIVERY: paiseToInputString(effectiveModulePricing?.DELIVERY),
    PICKUP: paiseToInputString(effectiveModulePricing?.PICKUP),
    POS: paiseToInputString(effectiveModulePricing?.POS),
  });
  const [bundleDrafts, setBundleDrafts] = useState<BundleDiscountDraft[]>(() =>
    buildDiscountDrafts(effectiveBundleDiscounts)
  );
  const [pricingEffectiveFrom, setPricingEffectiveFrom] = useState('');
  const [pricingChangeNote, setPricingChangeNote] = useState('');

  const [maxCustomers, setMaxCustomers] = useState(String(plan.maxCustomers));
  const [maxEmployees, setMaxEmployees] = useState(String(plan.maxEmployees));
  const [featuresText, setFeaturesText] = useState(plan.features.join('\n'));
  const [includedModules, setIncludedModules] = useState<PlatformModule[]>(
    plan.includedModules && plan.includedModules.length > 0
      ? deduplicateClientModules(plan.includedModules)
      : [PLATFORM_MODULES.DELIVERY]
  );
  const [availableModules, setAvailableModules] = useState<PlatformModule[]>(
    plan.availableModules && plan.availableModules.length > 0
      ? deduplicateClientModules(plan.availableModules)
      : [...ALL_PLATFORM_MODULES]
  );
  const [isActive, setIsActive] = useState(plan.isActive);
  const [showAllCombos, setShowAllCombos] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function toggleIncludedModule(mod: PlatformModule) {
    setError(null);
    setIncludedModules((prev) => {
      const exists = prev.includes(mod);
      if (exists && prev.length <= 1) {
        setError(t('admin:modules.atLeastOneRequired'));
        return prev;
      }
      const next = exists
        ? prev.filter((item) => item !== mod)
        : deduplicateClientModules([...prev, mod]);
      if (!exists) {
        setAvailableModules((avail) => deduplicateClientModules([...avail, mod]));
      }
      return next;
    });
  }

  function toggleAvailableModule(mod: PlatformModule) {
    if (includedModules.includes(mod)) {
      return;
    }
    setAvailableModules((prev) =>
      prev.includes(mod)
        ? prev.filter((item) => item !== mod)
        : deduplicateClientModules([...prev, mod])
    );
  }

  function addBundleDiscountRule() {
    setBundleDrafts((prev) => [
      ...prev,
      {
        id: `rule-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        combinationKey: 'DELIVERY+PICKUP',
        discountType: 'FIXED_PAISE',
        discountInput: '',
        label: '',
        isActive: true,
      },
    ]);
  }

  function updateBundleRule(id: string, patch: Partial<BundleDiscountDraft>) {
    setBundleDrafts((prev) =>
      prev.map((row) => (row.id === id ? { ...row, ...patch } : row))
    );
  }

  function removeBundleRule(id: string) {
    setBundleDrafts((prev) => prev.filter((row) => row.id !== id));
  }

  // Live local preview across all 7 combinations for Admin convenience
  const comboPreviewRows = useMemo(() => {
    const baseNum = Number(priceRupees);
    const basePaise =
      Number.isFinite(baseNum) && baseNum >= 0 ? Math.round(baseNum * 100) : 0;

    const rates: Record<PlatformModule, number | null> = {
      DELIVERY: parseOptionalRupeesToPaise(modulePriceInputs.DELIVERY),
      PICKUP: parseOptionalRupeesToPaise(modulePriceInputs.PICKUP),
      POS: parseOptionalRupeesToPaise(modulePriceInputs.POS),
    };

    return SEVEN_MODULE_COMBOS.map((combo) => {
      let gross = 0;
      let missingRate = false;
      for (const mod of combo.modules) {
        const r = rates[mod];
        if (r !== null && !Number.isNaN(r)) {
          gross += r;
        } else if (mod === 'DELIVERY') {
          gross += basePaise;
        } else if (!includedModules.includes(mod)) {
          missingRate = true;
        }
      }

      let bestDiscount = 0;
      for (const rule of bundleDrafts) {
        if (!rule.isActive || rule.combinationKey !== combo.key) continue;
        const val = Number(rule.discountInput || 0);
        if (!Number.isFinite(val) || val < 0) continue;
        const disc =
          rule.discountType === 'PERCENT'
            ? Math.min(gross, Math.round((gross * Math.min(100, val)) / 100))
            : Math.min(gross, Math.round(val * 100));
        if (disc > bestDiscount) bestDiscount = disc;
      }

      return {
        ...combo,
        grossPaise: gross,
        discountPaise: bestDiscount,
        netPaise: Math.max(0, gross - bestDiscount),
        missingRate,
      };
    });
  }, [priceRupees, modulePriceInputs, bundleDrafts, includedModules]);

  const mutation = useMutation({
    mutationFn: () => {
      const parsedRupees = Number(priceRupees);
      const parsedCustomers = Number.parseInt(maxCustomers, 10);
      const parsedEmployees = Number.parseInt(maxEmployees, 10);

      if (!Number.isFinite(parsedRupees) || parsedRupees < 0) {
        throw new Error(t('admin:plans.validPriceError'));
      }
      if (!Number.isInteger(parsedCustomers) || parsedCustomers < 1) {
        throw new Error(t('admin:plans.validCustomerLimitError'));
      }
      if (!Number.isInteger(parsedEmployees) || parsedEmployees < 1) {
        throw new Error(t('admin:plans.validEmployeeLimitError'));
      }
      if (includedModules.length === 0) {
        throw new Error(t('admin:modules.atLeastOneRequired'));
      }

      const parsedModulePricing: Record<PlatformModule, number | null> = {
        DELIVERY: null,
        PICKUP: null,
        POS: null,
      };
      for (const mod of ALL_PLATFORM_MODULES) {
        const paise = parseOptionalRupeesToPaise(modulePriceInputs[mod]);
        if (paise !== null && Number.isNaN(paise)) {
          throw new Error(
            t('admin:plans.validModulePriceError', {
              module: t(`admin:modules.shortNames.${mod}`),
            })
          );
        }
        parsedModulePricing[mod] = paise;
      }

      const parsedBundles: Array<Partial<PlanBundleDiscount>> = [];
      for (const rule of bundleDrafts) {
        const rawVal = Number(rule.discountInput || 0);
        if (!Number.isFinite(rawVal) || rawVal < 0) {
          throw new Error(t('admin:plans.validBundleDiscountError'));
        }
        if (rule.discountType === 'PERCENT' && rawVal > 100) {
          throw new Error(t('admin:plans.percentDiscountMaxError'));
        }
        const combo = SEVEN_MODULE_COMBOS.find(
          (c) => c.key === rule.combinationKey
        );
        if (!combo) continue;
        parsedBundles.push({
          combinationKey: combo.key,
          modules: combo.modules,
          discountType: rule.discountType,
          discountValue:
            rule.discountType === 'PERCENT'
              ? Math.round(rawVal)
              : Math.round(rawVal * 100),
          label: rule.label.trim() || null,
          isActive: rule.isActive,
        });
      }

      const features = featuresText
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line.length > 0);

      return adminApi.updatePlan(plan._id, {
        name: name.trim(),
        description: description.trim(),
        monthlyPricePaise: Math.round(parsedRupees * 100),
        modulePricing: parsedModulePricing,
        bundleDiscounts: parsedBundles,
        pricingEffectiveFrom: pricingEffectiveFrom.trim()
          ? new Date(`${pricingEffectiveFrom.trim()}T00:00:00+05:30`).toISOString()
          : null,
        pricingChangeNote: pricingChangeNote.trim() || null,
        maxCustomers: parsedCustomers,
        maxEmployees: parsedEmployees,
        features,
        includedModules,
        availableModules: deduplicateClientModules([
          ...availableModules,
          ...includedModules,
        ]),
        isActive,
      });
    },
    onSuccess: (updatedPlan) => {
      void queryClient.invalidateQueries({ queryKey: ['admin-plans'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      setPricingEffectiveFrom('');
      setPricingChangeNote('');
      setError(null);
      const hasUpcoming = Boolean(updatedPlan.pricingSchedule?.upcomingRevision);
      setFeedback(
        hasUpcoming
          ? t('admin:plans.scheduledSuccess', {
              date: formatIstDate(
                updatedPlan.pricingSchedule!.upcomingRevision!.effectiveFrom
              ),
            })
          : t('admin:plans.updatedSuccess')
      );
    },
    onError: (err) => {
      setFeedback(null);
      setError(
        err instanceof ApiClientError || err instanceof Error
          ? err.message
          : t('admin:plans.updateError')
      );
    },
  });

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFeedback(null);
    setError(null);
    mutation.mutate();
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4"
    >
      <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <p className="font-mono text-xs text-slate-500">{plan.planCode}</p>
            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700">
              v{activeSchedule?.pricingVersion ?? plan.pricingVersion ?? 1}
            </span>
          </div>
          <h2 className="text-lg font-bold text-slate-900">{plan.name}</h2>
        </div>
        <div className="text-right">
          <p className="font-mono text-lg font-bold text-teal-700 tabular-nums">
            {formatPaiseToInr(
              activeSchedule?.monthlyPricePaise ?? plan.monthlyPricePaise
            )}
          </p>
          <p className="text-xs text-slate-500">{t('admin:plans.perMonth')}</p>
        </div>
      </div>

      {activeSchedule?.upcomingRevision && (
        <div className="rounded-xl border border-sky-200 bg-sky-50 p-3 text-xs text-sky-900 flex items-start gap-2">
          <CalendarClock className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-0.5">
            <p className="font-semibold">
              {t('admin:plans.upcomingRevisionBanner', {
                version: activeSchedule.upcomingRevision.version,
                date: formatIstDate(
                  activeSchedule.upcomingRevision.effectiveFrom
                ),
                price: formatPaiseToInr(
                  activeSchedule.upcomingRevision.monthlyPricePaise
                ),
              })}
            </p>
            {activeSchedule.upcomingRevision.notes && (
              <p className="opacity-85">{activeSchedule.upcomingRevision.notes}</p>
            )}
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 flex items-start gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {feedback && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800 flex items-start gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      )}

      <div>
        <label className="block text-xs font-medium text-slate-700 mb-1">
          {t('admin:plans.displayNameLabel')}
        </label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-700 mb-1">
          {t('admin:plans.descriptionLabel')}
        </label>
        <input
          type="text"
          maxLength={300}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={t('admin:plans.descriptionPlaceholder')}
          className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
        />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            {t('admin:plans.monthlyPriceLabel')}
          </label>
          <input
            type="number"
            min={0}
            step="0.01"
            value={priceRupees}
            onChange={(e) => setPriceRupees(e.target.value)}
            className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm font-mono tabular-nums focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            {t('admin:plans.maxCustomersLabel')}
          </label>
          <input
            type="number"
            min={1}
            value={maxCustomers}
            onChange={(e) => setMaxCustomers(e.target.value)}
            className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm font-mono tabular-nums focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            {t('admin:plans.maxEmployeesLabel')}
          </label>
          <input
            type="number"
            min={1}
            value={maxEmployees}
            onChange={(e) => setMaxEmployees(e.target.value)}
            className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm font-mono tabular-nums focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
          />
        </div>
      </div>

      {/* Per-Module Monthly Pricing */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
        <div>
          <p className="text-xs font-semibold text-slate-800">
            {t('admin:plans.modulePricingTitle')}
          </p>
          <p className="text-[11px] text-slate-500">
            {t('admin:plans.modulePricingSubtitle')}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {ALL_PLATFORM_MODULES.map((mod) => (
            <div key={`mp-${mod}`}>
              <label className="block text-[11px] font-medium text-slate-700 mb-1">
                {t(`admin:modules.shortNames.${mod}`)} (INR)
              </label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={modulePriceInputs[mod]}
                onChange={(e) =>
                  setModulePriceInputs((prev) => ({
                    ...prev,
                    [mod]: e.target.value,
                  }))
                }
                placeholder={
                  mod === 'DELIVERY'
                    ? `${priceRupees || 0}`
                    : t('admin:plans.unconfiguredPlaceholder')
                }
                className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-mono tabular-nums"
              />
            </div>
          ))}
        </div>

        {/* Bundle Discounts */}
        <div className="border-t border-slate-200/80 pt-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-slate-800">
                {t('admin:plans.bundleDiscountsTitle')}
              </p>
              <p className="text-[11px] text-slate-500">
                {t('admin:plans.bundleDiscountsSubtitle')}
              </p>
            </div>
            <button
              type="button"
              onClick={addBundleDiscountRule}
              className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('admin:plans.addBundleRule')}</span>
            </button>
          </div>

          {bundleDrafts.length > 0 && (
            <div className="space-y-2">
              {bundleDrafts.map((rule) => (
                <div
                  key={rule.id}
                  className="rounded-lg border border-slate-200 bg-white p-2.5 space-y-2"
                >
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                    <div className="sm:col-span-5">
                      <select
                        value={rule.combinationKey}
                        onChange={(e) =>
                          updateBundleRule(rule.id, {
                            combinationKey: e.target.value,
                          })
                        }
                        className="min-h-[34px] w-full rounded-lg border border-slate-300 bg-white px-2 text-[11px] font-medium"
                      >
                        {SEVEN_MODULE_COMBOS.map((combo) => (
                          <option key={combo.key} value={combo.key}>
                            {combo.modules
                              .map((m) => t(`admin:modules.shortNames.${m}`))
                              .join(' + ')}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-4">
                      <select
                        value={rule.discountType}
                        onChange={(e) =>
                          updateBundleRule(rule.id, {
                            discountType: e.target
                              .value as Exclude<SubscriptionDiscountType, 'NONE'>,
                          })
                        }
                        className="min-h-[34px] w-full rounded-lg border border-slate-300 bg-white px-2 text-[11px]"
                      >
                        <option value="FIXED_PAISE">
                          {t('admin:plans.discountFixedInr')}
                        </option>
                        <option value="PERCENT">
                          {t('admin:plans.discountPercent')}
                        </option>
                      </select>
                    </div>
                    <div className="sm:col-span-3 flex items-center gap-1.5">
                      <input
                        type="number"
                        min={0}
                        max={rule.discountType === 'PERCENT' ? 100 : undefined}
                        step={rule.discountType === 'PERCENT' ? '1' : '0.01'}
                        value={rule.discountInput}
                        onChange={(e) =>
                          updateBundleRule(rule.id, {
                            discountInput: e.target.value,
                          })
                        }
                        placeholder={rule.discountType === 'PERCENT' ? '%' : 'INR'}
                        className="min-h-[34px] w-full rounded-lg border border-slate-300 px-2 text-xs font-mono tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={() => removeBundleRule(rule.id)}
                        aria-label={t('common:actions.delete')}
                        className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      maxLength={120}
                      value={rule.label}
                      onChange={(e) =>
                        updateBundleRule(rule.id, { label: e.target.value })
                      }
                      placeholder={t('admin:plans.bundleLabelPlaceholder')}
                      className="min-h-[32px] flex-1 rounded-lg border border-slate-300 px-2 text-[11px]"
                    />
                    <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={rule.isActive}
                        onChange={(e) =>
                          updateBundleRule(rule.id, {
                            isActive: e.target.checked,
                          })
                        }
                        className="h-3.5 w-3.5 rounded border-slate-300 text-teal-700"
                      />
                      <span>{t('admin:plans.ruleActive')}</span>
                    </label>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Effective Date & Audit Note */}
        <div className="border-t border-slate-200/80 pt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              {t('admin:plans.effectiveFromDateLabel')}
            </label>
            <input
              type="date"
              value={pricingEffectiveFrom}
              onChange={(e) => setPricingEffectiveFrom(e.target.value)}
              className="min-h-[36px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              {t('admin:plans.pricingChangeNoteLabel')}
            </label>
            <input
              type="text"
              maxLength={240}
              value={pricingChangeNote}
              onChange={(e) => setPricingChangeNote(e.target.value)}
              placeholder={t('admin:plans.pricingChangeNotePlaceholder')}
              className="min-h-[36px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
            />
          </div>
        </div>

        {/* 7-Combination Matrix Preview Toggle */}
        <div className="border-t border-slate-200/80 pt-2">
          <button
            type="button"
            onClick={() => setShowAllCombos((v) => !v)}
            className="text-[11px] font-semibold text-teal-700 hover:text-teal-800 cursor-pointer"
          >
            {showAllCombos
              ? t('admin:plans.hideComboMatrix')
              : t('admin:plans.showComboMatrix')}
          </button>

          {showAllCombos && (
            <div className="mt-2 space-y-1 rounded-lg border border-slate-200 bg-white p-2.5 text-[11px]">
              {comboPreviewRows.map((row) => (
                <div
                  key={row.key}
                  className="flex items-center justify-between gap-2 py-0.5 border-b border-slate-100 last:border-b-0"
                >
                  <span className="font-medium text-slate-700">
                    {row.modules
                      .map((m) => t(`admin:modules.shortNames.${m}`))
                      .join(' + ')}
                  </span>
                  {row.missingRate ? (
                    <span className="text-amber-700 font-medium">
                      {t('admin:plans.rateNotConfigured')}
                    </span>
                  ) : (
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {formatPaiseToInr(row.netPaise)}
                      {row.discountPaise > 0 && (
                        <span className="ml-1 text-[10px] text-emerald-700">
                          (-{formatPaiseToInr(row.discountPaise)})
                        </span>
                      )}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Plan Module Availability & Defaults */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
        <div>
          <p className="text-xs font-semibold text-slate-800">
            {t('admin:modules.planModulesTitle')}
          </p>
          <p className="text-[11px] text-slate-500">
            {t('admin:modules.planModulesSubtitle')}
          </p>
        </div>

        <div className="space-y-2">
          <p className="text-[11px] font-medium text-slate-600">
            {t('admin:modules.includedByDefaultLabel')}
          </p>
          <div className="flex flex-wrap gap-3">
            {ALL_PLATFORM_MODULES.map((mod) => {
              const checked = includedModules.includes(mod);
              return (
                <label
                  key={`inc-${mod}`}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={checked && includedModules.length <= 1}
                    onChange={() => toggleIncludedModule(mod)}
                    className="h-3.5 w-3.5 rounded border-slate-300 text-teal-700 focus:ring-teal-700"
                  />
                  <span>{t(`admin:modules.shortNames.${mod}`)}</span>
                </label>
              );
            })}
          </div>
        </div>

        <div className="space-y-2 border-t border-slate-200/80 pt-2">
          <p className="text-[11px] font-medium text-slate-600">
            {t('admin:modules.availableOnPlanLabel')}
          </p>
          <div className="flex flex-wrap gap-3">
            {ALL_PLATFORM_MODULES.map((mod) => {
              const isIncluded = includedModules.includes(mod);
              const checked = isIncluded || availableModules.includes(mod);
              return (
                <label
                  key={`avail-${mod}`}
                  className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={isIncluded}
                    onChange={() => toggleAvailableModule(mod)}
                    className="h-3.5 w-3.5 rounded border-slate-300 text-teal-700 focus:ring-teal-700 disabled:opacity-60"
                  />
                  <span>{t(`admin:modules.shortNames.${mod}`)}</span>
                </label>
              );
            })}
          </div>
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-700 mb-1">
          {t('admin:plans.featuresLabel')}
        </label>
        <textarea
          rows={3}
          value={featuresText}
          onChange={(e) => setFeaturesText(e.target.value)}
          className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs leading-relaxed focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
        />
      </div>

      <label className="flex min-h-[40px] items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
        <input
          type="checkbox"
          checked={isActive}
          onChange={(e) => setIsActive(e.target.checked)}
          className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-700"
        />
        <span>{t('admin:plans.activeForNewLabel')}</span>
      </label>

      <div className="pt-2">
        <button
          type="submit"
          disabled={mutation.isPending}
          className="min-h-[44px] w-full rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer"
        >
          {mutation.isPending
            ? t('common:actions.saving')
            : t('admin:plans.savePlan')}
        </button>
      </div>
    </form>
  );
}

export function PlansPage() {
  const { t } = useTranslation(['admin', 'common']);
  const { data: plans, isLoading, isError, error } = useQuery({
    queryKey: ['admin-plans'],
    queryFn: () => adminApi.listPlans(),
  });

  return (
    <AppShell title={t('admin:plans.pageTitle')}>
      <div className="space-y-6">
        <div className="rounded-2xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-900 flex items-start gap-2.5">
          <Info className="h-4 w-4 shrink-0 mt-0.5 text-sky-700" aria-hidden="true" />
          <span>{t('admin:plans.futureOnlyNotice')}</span>
        </div>

        {isLoading && <LoadingState label={t('admin:plans.loadingLabel')} />}

        {isError && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            {error instanceof Error
              ? error.message
              : t('admin:plans.loadError')}
          </div>
        )}

        {plans && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {plans.map((plan) => (
              <PlanEditorCard key={plan._id} plan={plan} />
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
