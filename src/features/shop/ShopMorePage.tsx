import {
  ArrowRight,
  BarChart3,
  CalendarDays,
  CalendarOff,
  ClipboardList,
  CreditCard,
  MapPin,
  Receipt,
  ReceiptText,
  Repeat,
  Settings,
  ShoppingBag,
  Sparkles,
  Truck,
  Upload,
  Wallet,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { PWAInstallPrompt } from '../../components/PWAInstallPrompt';
import { AppShell } from '../../layouts/AppShell';

const ACTIVE_LINKS = [
  { to: '/shop/deliveries', key: 'deliveries', Icon: Truck },
  { to: '/shop/billing', key: 'billing', Icon: ReceiptText },
  { to: '/shop/payments', key: 'payments', Icon: Wallet },
  { to: '/shop/expenses', key: 'expenses', Icon: Receipt },
  { to: '/shop/reports', key: 'reports', Icon: BarChart3 },
  { to: '/shop/products', key: 'products', Icon: ShoppingBag },
  { to: '/shop/subscriptions', key: 'subscriptions', Icon: Repeat },
  { to: '/shop/requirements', key: 'requirements', Icon: ClipboardList },
  { to: '/shop/operations/calendar', key: 'calendar', Icon: CalendarDays },
  { to: '/shop/holidays', key: 'holidays', Icon: CalendarOff },
  { to: '/shop/routes', key: 'routes', Icon: MapPin },
  { to: '/shop/customers?import=1', key: 'importCsv', Icon: Upload },
  { to: '/shop/subscription', key: 'subscription', Icon: CreditCard },
  { to: '/shop/setup', key: 'setup', Icon: Sparkles },
  { to: '/shop/settings', key: 'settings', Icon: Settings },
] as const;

export function ShopMorePage() {
  const { t } = useTranslation('shop');

  return (
    <AppShell title={t('dashboard.more.pageTitle')}>
      <div className="max-w-2xl space-y-6">
        <section className="rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100">
          {ACTIVE_LINKS.map((item) => {
            const Icon = item.Icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className="flex min-h-[60px] items-center justify-between gap-3 px-4 py-3.5 hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900">
                      {t(`dashboard.more.links.${item.key}.title`)}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {t(`dashboard.more.links.${item.key}.description`)}
                    </p>
                  </div>
                </div>
                <ArrowRight
                  className="h-4 w-4 text-slate-400 shrink-0"
                  aria-hidden="true"
                />
              </Link>
            );
          })}
          <PWAInstallPrompt variant="menu-row" />
        </section>
      </div>
    </AppShell>
  );
}
