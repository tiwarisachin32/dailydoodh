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
  ShoppingCart,
  Sparkles,
  Store,
  Truck,
  Upload,
  UserCheck,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { PWAInstallPrompt } from '../../components/PWAInstallPrompt';
import { useAuth } from '../../hooks/useAuth';
import { AppShell } from '../../layouts/AppShell';
import { resolveShopOperationalModules } from '../../layouts/navConfig';

interface MoreLinkItem {
  to: string;
  title: string;
  description: string;
  Icon: LucideIcon;
}

export function ShopMorePage() {
  const { t } = useTranslation('shop');
  const { moduleEntitlements, subscriptionState } = useAuth();

  const availableModules = resolveShopOperationalModules({
    moduleEntitlements,
    subscriptionState,
  });

  const isDeliveryEntitled = moduleEntitlements
    ? moduleEntitlements.canUseHomeDelivery
    : true;
  const isPickupEntitled = moduleEntitlements
    ? moduleEntitlements.canUseStorePickup
    : false;
  const isPosEntitled = moduleEntitlements
    ? moduleEntitlements.canUsePos
    : false;

  const hasHistoricalDelivery =
    isDeliveryEntitled ||
    Boolean(moduleEntitlements?.expiredModules?.includes('DELIVERY')) ||
    Boolean(moduleEntitlements?.revokedModules?.includes('DELIVERY'));
  const hasHistoricalPickup =
    isPickupEntitled ||
    Boolean(moduleEntitlements?.expiredModules?.includes('PICKUP')) ||
    Boolean(moduleEntitlements?.revokedModules?.includes('PICKUP'));
  const hasHistoricalPos =
    isPosEntitled ||
    Boolean(moduleEntitlements?.expiredModules?.includes('POS')) ||
    Boolean(moduleEntitlements?.revokedModules?.includes('POS'));

  const canSubscriptions = hasHistoricalDelivery || hasHistoricalPickup;
  const posGlobalEnabled =
    moduleEntitlements?.modules?.POS?.globalFlagEnabled !== false;

  const teamAndCatalogLinks: MoreLinkItem[] = [
    {
      to: '/shop/employees',
      title: t('dashboard.more.links.employees.title'),
      description: t('dashboard.more.links.employees.description'),
      Icon: UserCheck,
    },
    {
      to: '/shop/products',
      title: t('dashboard.more.links.products.title'),
      description: t('dashboard.more.links.products.description'),
      Icon: ShoppingBag,
    },
    ...(canSubscriptions
      ? [
          {
            to: '/shop/subscriptions',
            title: t('dashboard.more.links.subscriptions.title'),
            description: t('dashboard.more.links.subscriptions.description'),
            Icon: Repeat,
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
      to: '/shop/customers?import=1',
      title: t('dashboard.more.links.importCsv.title'),
      description: t('dashboard.more.links.importCsv.description'),
      Icon: Upload,
    },
  ];

  const moneyAndReportsLinks: MoreLinkItem[] = [
    {
      to: '/shop/payments',
      title: t('dashboard.more.links.payments.title'),
      description: t('dashboard.more.links.payments.description'),
      Icon: Wallet,
    },
    {
      to: '/shop/billing',
      title: t('dashboard.more.links.billing.title'),
      description: t('dashboard.more.links.billing.description'),
      Icon: ReceiptText,
    },
    {
      to: '/shop/expenses',
      title: t('dashboard.more.links.expenses.title'),
      description: t('dashboard.more.links.expenses.description'),
      Icon: Receipt,
    },
    {
      to: '/shop/reports',
      title: t('dashboard.more.links.reports.title'),
      description: t('dashboard.more.links.reports.description'),
      Icon: BarChart3,
    },
  ];

  const dailyScheduleLinks: MoreLinkItem[] = [
    ...(availableModules.includes('DELIVERY') || hasHistoricalDelivery
      ? [
          {
            to: '/shop/deliveries',
            title: t('dashboard.more.links.deliveries.title'),
            description: t('dashboard.more.links.deliveries.description'),
            Icon: Truck,
          },
        ]
      : []),
    ...(availableModules.includes('PICKUP') || hasHistoricalPickup
      ? [
          {
            to: '/shop/pickups',
            title: t('dashboard.more.links.pickups.title'),
            description: t('dashboard.more.links.pickups.description'),
            Icon: Store,
          },
        ]
      : []),
    ...(availableModules.includes('POS') || (hasHistoricalPos && posGlobalEnabled)
      ? [
          {
            to: '/shop/pos',
            title: t('dashboard.more.links.pos.title'),
            description: t('dashboard.more.links.pos.description'),
            Icon: ShoppingCart,
          },
        ]
      : []),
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

  const accountAndSetupLinks: MoreLinkItem[] = [
    {
      to: '/shop/subscription',
      title: t('dashboard.more.links.subscription.title'),
      description: t('dashboard.more.links.subscription.description'),
      Icon: CreditCard,
    },
    {
      to: '/shop/settings',
      title: t('dashboard.more.links.settings.title'),
      description: t('dashboard.more.links.settings.description'),
      Icon: Settings,
    },
    {
      to: '/shop/setup',
      title: t('dashboard.more.links.setup.title'),
      description: t('dashboard.more.links.setup.description'),
      Icon: Sparkles,
    },
  ];

  const sections = [
    {
      id: 'team-catalog',
      heading: t('dashboard.more.groups.teamCatalog'),
      items: teamAndCatalogLinks,
    },
    {
      id: 'money-reports',
      heading: t('dashboard.more.groups.moneyReports'),
      items: moneyAndReportsLinks,
    },
    {
      id: 'daily-schedules',
      heading: t('dashboard.more.groups.dailySchedules'),
      items: dailyScheduleLinks,
    },
    {
      id: 'account-setup',
      heading: t('dashboard.more.groups.accountSetup'),
      items: accountAndSetupLinks,
    },
  ];

  return (
    <AppShell title={t('dashboard.more.pageTitle')}>
      <div className="max-w-3xl space-y-6">
        {sections.map((section) => (
          <section key={section.id} className="space-y-2.5">
            <h2 className="text-sm font-semibold text-slate-800 px-1">
              {section.heading}
            </h2>
            <div className="rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100 overflow-hidden">
              {section.items.map((item) => {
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
              {section.id === 'account-setup' && (
                <PWAInstallPrompt variant="menu-row" />
              )}
            </div>
          </section>
        ))}
      </div>
    </AppShell>
  );
}
