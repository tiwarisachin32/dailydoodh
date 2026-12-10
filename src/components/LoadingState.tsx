import { useTranslation } from 'react-i18next';
import { DailyDoodhLogo } from './DailyDoodhLogo';

export function LoadingState({ label }: { label?: string }) {
  const { t } = useTranslation('common');
  const displayLabel = label ?? t('actions.loading');

  return (
    <div
      className="rounded-2xl border border-slate-200 bg-white p-6"
      role="status"
      aria-live="polite"
    >
      <div className="mb-4 flex items-center gap-2.5">
        <DailyDoodhLogo variant="icon" size="sm" alt="DailyDoodh" />
        <span className="text-xs font-medium text-[#193E52]">{displayLabel}</span>
      </div>
      <div className="space-y-3 animate-pulse">
        <div className="h-5 w-44 rounded bg-slate-200" />
        <div className="h-4 w-72 max-w-full rounded bg-slate-100" />
        <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-3">
          <div className="h-20 rounded-xl bg-slate-100" />
          <div className="h-20 rounded-xl bg-slate-100" />
          <div className="h-20 rounded-xl bg-slate-100" />
        </div>
      </div>
    </div>
  );
}
