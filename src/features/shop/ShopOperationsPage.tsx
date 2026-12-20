import {
  ArrowRight,
  CalendarDays,
  CalendarOff,
  ClipboardList,
  MapPin,
  ShoppingCart,
  Store,
  Truck,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { AppShell } from '../../layouts/AppShell';
import { resolveShopOperationalModules } from '../../layouts/navConfig';

export function ShopOperationsPage() {
  const { t } = useTranslation('shop');
  const { moduleEntitlements, subscriptionState } = useAuth();

  const availableModules = resolveShopOperationalModules({
    moduleEntitlements,
    subscriptionState,
  });

  const canDelivery = moduleEntitlements
    ? moduleEntitlements.canUseHomeDelivery
    : true;
  const canPickup = moduleEntitlements
    ? moduleEntitlements.canUseStorePickup
    : false;
  const canPos = moduleEntitlements ? moduleEntitlements.canUsePos : false;

  const hasHistoricalDelivery =
    canDelivery || Boolean(moduleEntitlements?.expiredModules?.includes('DELIVERY'));
  const hasHistoricalPickup =
    canPickup || Boolean(moduleEntitlements?.expiredModules?.includes('PICKUP'));
  const canSubscriptions = hasHistoricalDelivery || hasHistoricalPickup;

  const primaryActions = [
    availableModules.includes('DELIVERY') || hasHistoricalDelivery
      ? {
          to: '/shop/deliveries',
          title: t('dashboard.more.links.deliveries.title'),
          description: t('dashboard.more.links.deliveries.description'),
          Icon: Truck,
          active: availableModules.includes('DELIVERY'),
        }
      : null,
    availableModules.includes('PICKUP') || hasHistoricalPickup
      ? {
          to: '/shop/pickups',
          title: t('dashboard.more.links.pickups.title'),
          description: t('dashboard.more.links.pickups.description'),
          Icon: Store,
          active: availableModules.includes('PICKUP'),
        }
      : null,
    availableModules.includes('POS') ||
    (canPos && moduleEntitlements?.modules?.POS?.globalFlagEnabled !== false)
      ? {
          to: '/shop/pos',
          title: t('dashboard.more.links.pos.title'),
          description: t('dashboard.more.links.pos.description'),
          Icon: ShoppingCart,
          active: availableModules.includes('POS'),
        }
      : null,
  ].filter((item): item is NonNullable<typeof item> => item !== null);

  const supportingLinks = [
    ...(canSubscriptions
      ? [
          {
            to: '/shop/requirements',
            title: t('dashboard.more.links.requirements.title'),
            description: t('dashboard.more.links.requirements.description'),
            Icon: ClipboardList,
          },
        ]
      : []),
    ...(hasHistoricalDelivery
      ? [
          {
            to: '/shop/routes',
            title: t('dashboard.more.links.routes.title'),
            description: t('dashboard.more.links.routes.description'),
            Icon: MapPin,
          },
        ]
      : []),
    {
      to: '/shop/operations/calendar',
      title: t('dashboard.more.links.calendar.title'),
      description: t('dashboard.more.links.calendar.description'),
      Icon: CalendarDays,
    },
    {
      to: '/shop/holidays',
      title: t('dashboard.more.links.holidays.title'),
      description: t('dashboard.more.links.holidays.description'),
      Icon: CalendarOff,
    },
  ];

  return (
    <AppShell title={t('dashboard.operationsHub.pageTitle')}>
      <div className="max-w-4xl space-y-6">
        <section className="space-y-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              {t('dashboard.operationsHub.todayHeading')}
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              {t('dashboard.operationsHub.todaySubtitle')}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {primaryActions.map((item) => {
              const Icon = item.Icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className="flex min-h-[84px] flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 hover:border-teal-700/50 transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <ArrowRight
                      className="h-4 w-4 text-slate-400 shrink-0 mt-1"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="mt-3">
                    <p className="text-sm font-semibold text-slate-900">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600">
                      {item.description}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-slate-900">
            {t('dashboard.operationsHub.planningHeading')}
          </h2>
          <div className="rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100">
            {supportingLinks.map((item) => {
              const Icon = item.Icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className="flex min-h-[60px] items-center justify-between gap-3 px-4 py-3.5 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900">
                        {item.title}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {item.description}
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
          </div>
        </section>
      </div>
    </AppShell>
  );
}
