import { Clock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { AppShell } from '../../layouts/AppShell';

export function ComingSoonPage({
  title,
  phase,
  description,
  backTo,
}: {
  title: string;
  phase: string;
  description: string;
  backTo: string;
}) {
  const { t } = useTranslation('shop');

  return (
    <AppShell title={title}>
      <div className="max-w-xl rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-sky-700 mb-4">
          <Clock className="h-5 w-5" aria-hidden="true" />
        </div>
        <p className="text-xs font-semibold text-sky-700">
          {t('dashboard.comingSoon.badge', { phase })}
        </p>
        <h2 className="mt-1 text-xl font-bold text-slate-900">{title}</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          {description}
        </p>
        <div className="mt-6">
          <Link
            to={backTo}
            className="inline-flex min-h-[44px] items-center rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 transition-colors"
          >
            {t('dashboard.comingSoon.returnToDashboard')}
          </Link>
        </div>
      </div>
    </AppShell>
  );
}
