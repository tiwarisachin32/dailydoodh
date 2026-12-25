import {
  KeyRound,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { NavLink, useLocation } from 'react-router-dom';
import { AppStatusBanners } from '../components/AppStatusBanners';
import { DailyDoodhLogo } from '../components/DailyDoodhLogo';
import { NotificationBellButton } from '../components/notifications/NotificationCenter';
import { PWAInstallPrompt } from '../components/PWAInstallPrompt';
import { ChangePasswordModal } from '../features/auth/ChangePasswordModal';
import { useAuth } from '../hooks/useAuth';
import {
  getMobileBottomNavItemsForRole,
  getNavItemsForRole,
} from './navConfig';

export function AppShell({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const { t } = useTranslation(['auth', 'common', 'nav']);
  const {
    user,
    shop,
    moduleEntitlements,
    employeePermissions,
    subscriptionState,
    logout,
  } = useAuth();
  const location = useLocation();
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  if (!user || user.role === 'CUSTOMER') return null;

  const translateKey = (key: string, opts?: { defaultValue?: string }) =>
    opts?.defaultValue !== undefined
      ? t(key, { defaultValue: opts.defaultValue })
      : t(key);
  const navOptions =
    user.role === 'DELIVERY_EMPLOYEE'
      ? { employeePermissions, moduleEntitlements, subscriptionState }
      : user.role === 'SHOP_OWNER'
      ? { moduleEntitlements, subscriptionState }
      : undefined;
  const navItems = getNavItemsForRole(user.role, translateKey, navOptions);
  const mobileBottomItems = getMobileBottomNavItemsForRole(
    user.role,
    translateKey,
    navOptions
  );
  const roleLabel =
    user.role === 'SUPER_ADMIN'
      ? t('common:roles.SUPER_ADMIN')
      : user.role === 'SHOP_OWNER'
      ? t('common:roles.SHOP_OWNER')
      : t('common:roles.DELIVERY_EMPLOYEE');

  return (
    <div className="min-h-[100dvh] bg-slate-50 text-slate-900 lg:flex">
      {/* Desktop Left Sidebar */}
      <aside
        className={`hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:border-r lg:border-slate-200 lg:bg-white transition-[width] duration-200 ${
          sidebarCollapsed ? 'lg:w-20' : 'lg:w-64'
        }`}
      >
        <div
          className={`flex shrink-0 items-center border-b border-slate-200 ${
            sidebarCollapsed
              ? 'h-16 justify-center px-2'
              : 'justify-between gap-2 px-4 py-3'
          }`}
        >
          {sidebarCollapsed ? (
            <DailyDoodhLogo variant="icon" size="sm" alt="DailyDoodh" />
          ) : (
            <>
              <span className="w-8 shrink-0" aria-hidden="true" />
              <div className="flex flex-1 justify-center min-w-0">
                <DailyDoodhLogo variant="full" size="sm" />
              </div>
              <button
                type="button"
                onClick={() => setSidebarCollapsed(true)}
                aria-label={t('auth:shell.collapseSidebar')}
                title={t('auth:shell.collapseSidebar')}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-[#193E52] transition-colors cursor-pointer shrink-0"
              >
                <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
              </button>
            </>
          )}
        </div>

        {sidebarCollapsed && (
          <div className="flex justify-center border-b border-slate-100 py-2">
            <button
              type="button"
              onClick={() => setSidebarCollapsed(false)}
              aria-label={t('auth:shell.expandSidebar')}
              title={t('auth:shell.expandSidebar')}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-[#193E52] transition-colors cursor-pointer"
            >
              <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {shop && !sidebarCollapsed && (
          <div className="border-b border-slate-100 px-5 py-3.5 bg-[#F8F1E3]/45">
            <p className="text-xs font-medium text-[#193E52] truncate">
              {shop.shopName}
            </p>
            <p className="mt-0.5 font-mono text-xs text-slate-600 tabular-nums">
              {shop.shopCode}
            </p>
          </div>
        )}

        <nav
          className={`flex-1 space-y-1 overflow-y-auto py-4 ${
            sidebarCollapsed ? 'px-2' : 'px-3'
          }`}
          aria-label={t('auth:shell.primaryNavigation')}
        >
          {navItems.map((item) => {
            const Icon = item.Icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                title={sidebarCollapsed ? item.label : undefined}
                aria-label={sidebarCollapsed ? item.label : undefined}
                className={({ isActive }) =>
                  `flex min-h-[42px] items-center rounded-xl py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                    sidebarCollapsed
                      ? 'justify-center px-2'
                      : 'justify-between gap-2 px-3.5'
                  } ${
                    isActive
                      ? 'bg-teal-700 text-white'
                      : item.comingSoon
                      ? 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                {({ isActive }) =>
                  sidebarCollapsed ? (
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <>
                      <span className="flex items-center gap-3 min-w-0">
                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.comingSoon && (
                        <span
                          className={`text-[10px] font-medium uppercase tracking-wide shrink-0 ${
                            isActive ? 'text-teal-100' : 'text-slate-400'
                          }`}
                        >
                          {t('common:actions.soon')}
                        </span>
                      )}
                    </>
                  )
                }
              </NavLink>
            );
          })}
        </nav>

        <div
          className={`border-t border-slate-200 space-y-2 ${
            sidebarCollapsed ? 'p-2.5 flex flex-col items-center' : 'p-4'
          }`}
        >
          {!sidebarCollapsed && (
            <div className="px-1">
              <p className="text-sm font-semibold text-slate-900 truncate">
                {user.name}
              </p>
              <p className="text-xs text-slate-500 truncate">{roleLabel}</p>
            </div>
          )}

          <button
            type="button"
            onClick={() => setPasswordModalOpen(true)}
            title={sidebarCollapsed ? t('auth:shell.changePassword') : undefined}
            aria-label={t('auth:shell.changePassword')}
            className={`flex min-h-[40px] items-center rounded-xl text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer ${
              sidebarCollapsed
                ? 'w-11 justify-center px-0'
                : 'w-full gap-2.5 px-3 py-2'
            }`}
          >
            <KeyRound className="h-4 w-4 text-slate-500 shrink-0" aria-hidden="true" />
            {!sidebarCollapsed && <span>{t('auth:shell.changePassword')}</span>}
          </button>

          <button
            type="button"
            onClick={() => void logout()}
            title={sidebarCollapsed ? t('auth:shell.signOut') : undefined}
            aria-label={t('auth:shell.signOut')}
            className={`flex min-h-[40px] items-center rounded-xl text-xs font-medium text-red-700 hover:bg-red-50 transition-colors cursor-pointer ${
              sidebarCollapsed
                ? 'w-11 justify-center px-0'
                : 'w-full gap-2.5 px-3 py-2'
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!sidebarCollapsed && <span>{t('auth:shell.signOut')}</span>}
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div
        className={`flex-1 flex flex-col min-h-[100dvh] transition-[padding] duration-200 ${
          sidebarCollapsed ? 'lg:pl-20' : 'lg:pl-64'
        }`}
      >
        {/* Mobile Compact Top App Bar (56px inner + safe top) */}
        <header className="sticky top-0 z-30 pt-safe border-b border-slate-200 bg-white/95 backdrop-blur-sm lg:hidden">
          <div className="flex h-14 items-center justify-between gap-2 px-3 sm:px-4">
            <DailyDoodhLogo variant="compact" size="md" />
            <div className="flex items-center gap-1 shrink-0">
              <NotificationBellButton />
              {user.role === 'SHOP_OWNER' && (
                <NavLink
                  to="/shop/settings"
                  aria-label={t('auth:shell.shopSettings')}
                  className={`flex h-11 w-11 items-center justify-center rounded-xl transition-colors ${
                    location.pathname === '/shop/settings'
                      ? 'bg-teal-50 text-teal-700'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Settings className="h-5 w-5" aria-hidden="true" />
                </NavLink>
              )}
              {user.role === 'SUPER_ADMIN' && (
                <NavLink
                  to="/admin/settings"
                  aria-label={t('nav:admin.settings')}
                  className={`flex h-11 w-11 items-center justify-center rounded-xl transition-colors ${
                    location.pathname === '/admin/settings'
                      ? 'bg-teal-50 text-teal-700'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Settings className="h-5 w-5" aria-hidden="true" />
                </NavLink>
              )}
              <button
                type="button"
                onClick={() => setPasswordModalOpen(true)}
                aria-label={t('auth:shell.changePassword')}
                className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <KeyRound className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => void logout()}
                aria-label={t('auth:shell.signOut')}
                className="flex h-11 w-11 items-center justify-center rounded-xl text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
              >
                <LogOut className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </header>

        {/* Desktop Header */}
        <header className="hidden lg:flex h-16 items-center justify-between gap-6 border-b border-slate-200 bg-white px-8">
          <div className="min-w-0">
            <h1 className="text-lg font-semibold text-slate-900 truncate">
              {title}
            </h1>
          </div>
          <div className="flex items-center gap-4 text-sm text-slate-600 shrink-0">
            <NotificationBellButton />
            <span>{user.name}</span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="font-mono text-xs text-slate-500">
              {user.mobile}
            </span>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 px-3.5 py-4 pb-24 mobile-main-pb sm:px-6 lg:px-8 lg:py-7 lg:pb-10">
          <div className="mx-auto max-w-7xl">
            <AppStatusBanners />
            <div className="mb-4 flex items-center justify-between gap-3 lg:hidden">
              <h1 className="text-xl font-bold text-slate-900 min-w-0 truncate">
                {title}
              </h1>
              {shop && (
                <span className="shrink-0 truncate max-w-[130px] text-xs font-medium text-slate-500">
                  {shop.shopName}
                </span>
              )}
            </div>
            {(location.pathname === '/shop' ||
              location.pathname === '/employee' ||
              location.pathname === '/admin') && (
              <div className="mb-4">
                <PWAInstallPrompt variant="banner" />
              </div>
            )}
            {children}
          </div>
        </main>

        {/* Mobile Fixed Bottom Navigation Bar */}
        <nav
          aria-label={t('auth:shell.mobileNavigation')}
          className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md pb-safe lg:hidden"
        >
          <div
            className={`grid h-14 items-center ${
              mobileBottomItems.length <= 1
                ? 'grid-cols-1'
                : mobileBottomItems.length === 2
                ? 'grid-cols-2'
                : mobileBottomItems.length === 3
                ? 'grid-cols-3'
                : mobileBottomItems.length === 4
                ? 'grid-cols-4'
                : 'grid-cols-5'
            }`}
          >
            {mobileBottomItems.map((item) => {
              const Icon = item.Icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex h-full min-h-[44px] min-w-0 flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-medium transition-colors ${
                      isActive
                        ? 'text-teal-700'
                        : 'text-slate-500 hover:text-slate-900'
                    }`
                  }
                >
                  <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span className="truncate max-w-full">{item.shortLabel}</span>
                </NavLink>
              );
            })}
          </div>
        </nav>
      </div>

      {passwordModalOpen && (
        <ChangePasswordModal onClose={() => setPasswordModalOpen(false)} />
      )}
    </div>
  );
}
