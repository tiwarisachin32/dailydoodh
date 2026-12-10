import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  SkipForward,
  Sparkles,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { ApiClientError } from '../../services/apiClient';
import { shopApi } from '../../services/shopApi';
import type { ShopOnboardingState } from '../../types/api';

export function OnboardingChecklistCard({
  onboarding,
}: {
  onboarding: ShopOnboardingState;
}) {
  const { t } = useTranslation('shop');
  const queryClient = useQueryClient();
  const [actionError, setActionError] = useState<string | null>(null);

  const dismissMutation = useMutation({
    mutationFn: () => shopApi.updateOnboarding({ dismissChecklist: true }),
    onSuccess: async () => {
      setActionError(null);
      await queryClient.invalidateQueries({ queryKey: ['shop-onboarding'] });
    },
    onError: (err) => {
      setActionError(
        err instanceof ApiClientError
          ? err.message
          : t('onboarding.checklist.dismissError')
      );
    },
  });

  const resumeMutation = useMutation({
    mutationFn: () => shopApi.updateOnboarding({ resumeChecklist: true }),
    onSuccess: async () => {
      setActionError(null);
      await queryClient.invalidateQueries({ queryKey: ['shop-onboarding'] });
    },
    onError: (err) => {
      setActionError(
        err instanceof ApiClientError
          ? err.message
          : t('onboarding.checklist.resumeError')
      );
    },
  });

  if (onboarding.isCompleted) {
    return null;
  }

  if (onboarding.isLegacyShopWithoutOnboarding && onboarding.isOperationalShop) {
    return null;
  }

  if (onboarding.isDismissed) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs text-slate-700">
          <Sparkles className="h-4 w-4 text-teal-700 shrink-0" aria-hidden="true" />
          <span>
            {t('onboarding.checklist.pausedBanner', {
              percent: onboarding.progressPercent,
            })}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={resumeMutation.isPending}
            onClick={() => resumeMutation.mutate()}
            className="min-h-[38px] rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            {resumeMutation.isPending
              ? t('onboarding.checklist.restoring')
              : t('onboarding.checklist.showChecklist')}
          </button>
          <Link
            to={`/shop/setup?step=${onboarding.nextIncompleteStep ?? onboarding.currentStep}`}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 text-xs font-semibold text-white hover:bg-teal-800"
          >
            <span>{t('onboarding.checklist.openWizard')}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </section>
    );
  }

  if (!onboarding.checklistVisible) {
    return null;
  }

  const nextStep = onboarding.nextIncompleteStep ?? onboarding.currentStep ?? 1;

  return (
    <section
      aria-label={t('onboarding.checklist.sectionAria')}
      className="rounded-2xl border border-teal-700/25 bg-white p-5 sm:p-6 space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-xs font-semibold text-teal-700 tabular-nums">
            {t('onboarding.checklist.progressLine', {
              completed: onboarding.completedStepsCount,
              total: onboarding.totalStepsCount,
              percent: onboarding.progressPercent,
            })}
          </p>
          <h3 className="mt-1 text-base sm:text-lg font-bold text-slate-900">
            {t('onboarding.checklist.finishHeading', {
              shopName: onboarding.shopName,
            })}
          </h3>
          <p className="mt-0.5 text-xs text-slate-600">
            {t('onboarding.checklist.finishSubtitle')}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to={`/shop/setup?step=${nextStep}`}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {t('onboarding.checklist.continueStepBtn', { step: nextStep })}
            </span>
          </Link>
          <button
            type="button"
            disabled={dismissMutation.isPending}
            onClick={() => dismissMutation.mutate()}
            aria-label={t('onboarding.checklist.dismissAria')}
            title={t('onboarding.checklist.dismissTitle')}
            className="inline-flex h-[42px] w-[42px] items-center justify-center rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full rounded-full bg-teal-700 transition-all"
          style={{ width: `${onboarding.progressPercent}%` }}
        />
      </div>

      {actionError && (
        <p className="text-xs font-medium text-red-700" role="alert">
          {actionError}
        </p>
      )}

      <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
        {onboarding.steps.map((step) => {
          const isDone = step.status === 'COMPLETED';
          const isSkipped = step.status === 'SKIPPED';
          return (
            <Link
              key={step.key}
              to={step.actionPath}
              className="flex min-h-[56px] items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50 transition-colors"
            >
              <div className="flex items-start gap-3 min-w-0">
                {isDone ? (
                  <CheckCircle2
                    className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                ) : isSkipped ? (
                  <SkipForward
                    className="h-4 w-4 text-slate-400 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                ) : (
                  <Circle
                    className="h-4 w-4 text-amber-600 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                )}
                <div className="min-w-0">
                  <p
                    className={`text-sm font-semibold ${
                      isDone ? 'text-slate-600' : 'text-slate-900'
                    }`}
                  >
                    {step.stepNumber}.{' '}
                    {t(`onboarding.wizard.stepTitles.${step.key}`, {
                      defaultValue: step.title,
                    })}
                  </p>
                  <p className="text-xs text-slate-500 truncate">
                    {step.detailText}
                  </p>
                </div>
              </div>

              <span className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 shrink-0">
                <span>
                  {isDone
                    ? t('onboarding.checklist.actionReview')
                    : isSkipped
                    ? t('onboarding.checklist.actionRevisit')
                    : t('onboarding.checklist.actionSetup')}
                </span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
