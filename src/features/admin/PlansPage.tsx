import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { LoadingState } from '../../components/LoadingState';
import { AppShell } from '../../layouts/AppShell';
import { adminApi } from '../../services/adminApi';
import { ApiClientError } from '../../services/apiClient';
import type { PlanRecord } from '../../types/api';
import { formatPaiseToInr } from '../../utils/formatters';

function PlanEditorCard({ plan }: { plan: PlanRecord }) {
  const { t } = useTranslation(['admin', 'common']);
  const queryClient = useQueryClient();
  const [name, setName] = useState(plan.name);
  const [description, setDescription] = useState(plan.description ?? '');
  const [priceRupees, setPriceRupees] = useState(
    String(plan.monthlyPricePaise / 100)
  );
  const [maxCustomers, setMaxCustomers] = useState(String(plan.maxCustomers));
  const [maxEmployees, setMaxEmployees] = useState(String(plan.maxEmployees));
  const [featuresText, setFeaturesText] = useState(plan.features.join('\n'));
  const [isActive, setIsActive] = useState(plan.isActive);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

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

      const features = featuresText
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line.length > 0);

      return adminApi.updatePlan(plan._id, {
        name: name.trim(),
        description: description.trim(),
        monthlyPricePaise: Math.round(parsedRupees * 100),
        maxCustomers: parsedCustomers,
        maxEmployees: parsedEmployees,
        features,
        isActive,
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-plans'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      setError(null);
      setFeedback(t('admin:plans.updatedSuccess'));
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
          <p className="font-mono text-xs text-slate-500">{plan.planCode}</p>
          <h2 className="text-lg font-bold text-slate-900">{plan.name}</h2>
        </div>
        <div className="text-right">
          <p className="font-mono text-lg font-bold text-teal-700 tabular-nums">
            {formatPaiseToInr(plan.monthlyPricePaise)}
          </p>
          <p className="text-xs text-slate-500">{t('admin:plans.perMonth')}</p>
        </div>
      </div>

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
            step="1"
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
