import {
  BarChart3,
  CalendarDays,
  CalendarOff,
  ClipboardList,
  CreditCard,
  KeyRound,
  LayoutDashboard,
  LogOut,
  MapPin,
  MoreHorizontal,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Receipt,
  Repeat,
  Settings,
  ShoppingBag,
  Store,
  Truck,
  UserCheck,
  Users,
  ReceiptText,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { DailyDoodhLogo } from '../components/DailyDoodhLogo';
import { ChangePasswordModal } from '../features/auth/ChangePasswordModal';
import { useAuth } from '../hooks/useAuth';

interface NavItem {
  to: string;
  label: string;
  shortLabel: string;
  Icon: LucideIcon;
  end?: boolean;
  comingSoon?: boolean;
  mobileOrder?: number;
}

function getNavItemsForRole(
  role: 'SUPER_ADMIN' | 'SHOP_OWNER' | 'DELIVERY_EMPLOYEE'
): NavItem[] {
  if (role === 'SUPER_ADMIN') {
    return [
      {
        to: '/admin',
        label: 'Overview',
        shortLabel: 'Overview',
        Icon: LayoutDashboard,
        end: true,
      },
      {
        to: '/admin/shops',
        label: 'Milk Shops',
        shortLabel: 'Shops',
        Icon: Store,
      },
      {
        to: '/admin/plans',
        label: 'Plans',
        shortLabel: 'Plans',
        Icon: Package,
      },
      {
        to: '/admin/subscriptions',
        label: 'Subscriptions',
        shortLabel: 'Billing',
        Icon: CreditCard,
      },
      {
        to: '/admin/settings',
        label: 'Platform Settings',
        shortLabel: 'Settings',
        Icon: Settings,
      },
    ];
  }

  if (role === 'SHOP_OWNER') {
    return [
      {
        to: '/shop',
        label: 'Overview',
        shortLabel: 'Home',
        Icon: LayoutDashboard,
        end: true,
        mobileOrder: 1,
      },
      {
        to: '/shop/customers',
        label: 'Customers',
        shortLabel: 'Customers',
        Icon: Users,
        mobileOrder: 2,
      },
      {
        to: '/shop/employees',
        label: 'Employees',
        shortLabel: 'Employees',
        Icon: UserCheck,
        mobileOrder: 3,
      },
      {
        to: '/shop/routes',
        label: 'Delivery Routes',
        shortLabel: 'Routes',
        Icon: MapPin,
      },
      {
        to: '/shop/products',
        label: 'Products & Rates',
        shortLabel: 'Products',
        Icon: ShoppingBag,
      },
      {
        to: '/shop/subscriptions',
        label: 'Subscriptions',
        shortLabel: 'Plans',
        Icon: Repeat,
      },
      {
        to: '/shop/requirements',
        label: 'Daily Forecast',
        shortLabel: 'Forecast',
        Icon: ClipboardList,
      },
      {
        to: '/shop/deliveries',
        label: 'Deliveries',
        shortLabel: 'Deliveries',
        Icon: Truck,
        mobileOrder: 4,
      },
      {
        to: '/shop/operations/calendar',
        label: 'Operations Calendar',
        shortLabel: 'Calendar',
        Icon: CalendarDays,
      },
      {
        to: '/shop/holidays',
        label: 'Shop Holidays',
        shortLabel: 'Holidays',
        Icon: CalendarOff,
      },
      {
        to: '/shop/billing',
        label: 'Monthly Bills',
        shortLabel: 'Bills',
        Icon: ReceiptText,
      },
      {
        to: '/shop/payments',
        label: 'Payments',
        shortLabel: 'Payments',
        Icon: Wallet,
      },
      {
        to: '/shop/expenses',
        label: 'Expenses',
        shortLabel: 'Expenses',
        Icon: Receipt,
      },
      {
        to: '/shop/reports',
        label: 'Reports',
        shortLabel: 'Reports',
        Icon: BarChart3,
      },
      {
        to: '/shop/subscription',
        label: 'Subscription',
        shortLabel: 'Plan',
        Icon: CreditCard,
      },
      {
        to: '/shop/settings',
        label: 'Shop Settings',
        shortLabel: 'Settings',
        Icon: Settings,
      },
    ];
  }

  return [
    {
      to: '/employee',
      label: 'My Route & Customers',
      shortLabel: 'Home',
      Icon: LayoutDashboard,
      end: true,
    },
    {
      to: '/employee/deliveries',
      label: 'Daily Sheet',
      shortLabel: 'Deliveries',
      Icon: Truck,
    },
    {
      to: '/employee/profile',
      label: 'My Profile',
      shortLabel: 'Profile',
      Icon: Users,
    },
  ];
}

export function AppShell({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const { user, shop, logout } = useAuth();
  const location = useLocation();
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  if (!user) return null;

  const navItems = getNavItemsForRole(user.role);
  // Keep mobile bottom bar strictly <= 5 items for ergonomic thumb targets
  const mobileBottomItems: NavItem[] =
    user.role === 'SHOP_OWNER'
      ? [
          ...navItems
            .filter((item) => item.mobileOrder)
            .sort((a, b) => (a.mobileOrder ?? 99) - (b.mobileOrder ?? 99)),
          {
            to: '/shop/more',
            label: 'More',
            shortLabel: 'More',
            Icon: MoreHorizontal,
          },
        ]
      : navItems.slice(0, 5);
  const roleLabel =
    user.role === 'SUPER_ADMIN'
      ? 'Platform Admin'
      : user.role === 'SHOP_OWNER'
      ? 'Shop Owner'
      : 'Delivery Team';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 lg:flex">
      {/* Desktop Left Sidebar */}
      <aside
        className={`hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:border-r lg:border-slate-200 lg:bg-white transition-[width] duration-200 ${
          sidebarCollapsed ? 'lg:w-20' : 'lg:w-64'
        }`}
      >
        <div
          className={`flex h-16 items-center border-b border-slate-200 ${
            sidebarCollapsed ? 'justify-center px-2' : 'justify-between px-4'
          }`}
        >
          {sidebarCollapsed ? (
            <DailyDoodhLogo variant="icon" size="md" alt="DailyDoodh" />
          ) : (
            <DailyDoodhLogo variant="compact" size="md" showTagline />
          )}
          {!sidebarCollapsed && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(true)}
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-[#193E52] transition-colors cursor-pointer shrink-0"
            >
              <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {sidebarCollapsed && (
          <div className="flex justify-center border-b border-slate-100 py-2">
            <button
              type="button"
              onClick={() => setSidebarCollapsed(false)}
              aria-label="Expand sidebar"
              title="Expand sidebar"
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
          aria-label="Primary Navigation"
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
                          Soon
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
            title={sidebarCollapsed ? 'Change Password' : undefined}
            aria-label="Change Password"
            className={`flex min-h-[40px] items-center rounded-xl text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer ${
              sidebarCollapsed
                ? 'w-11 justify-center px-0'
                : 'w-full gap-2.5 px-3 py-2'
            }`}
          >
            <KeyRound className="h-4 w-4 text-slate-500 shrink-0" aria-hidden="true" />
            {!sidebarCollapsed && <span>Change Password</span>}
          </button>

          <button
            type="button"
            onClick={() => void logout()}
            title={sidebarCollapsed ? 'Sign Out' : undefined}
            aria-label="Sign Out"
            className={`flex min-h-[40px] items-center rounded-xl text-xs font-medium text-red-700 hover:bg-red-50 transition-colors cursor-pointer ${
              sidebarCollapsed
                ? 'w-11 justify-center px-0'
                : 'w-full gap-2.5 px-3 py-2'
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!sidebarCollapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div
        className={`flex-1 flex flex-col min-h-screen transition-[padding] duration-200 ${
          sidebarCollapsed ? 'lg:pl-20' : 'lg:pl-64'
        }`}
      >
        {/* Mobile Compact Top App Bar (56px) */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-slate-200 bg-white/95 backdrop-blur-sm px-4 lg:hidden">
          <DailyDoodhLogo variant="compact" size="sm" />
          <div className="flex items-center gap-1.5">
            {user.role === 'SHOP_OWNER' && (
              <NavLink
                to="/shop/settings"
                aria-label="Shop Settings"
                className={`flex h-11 w-11 items-center justify-center rounded-xl transition-colors ${
                  location.pathname === '/shop/settings'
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
              aria-label="Change Password"
              className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <KeyRound className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => void logout()}
              aria-label="Sign Out"
              className="flex h-11 w-11 items-center justify-center rounded-xl text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
            >
              <LogOut className="h-5 w-5" aria-hidden="true" />
            </button>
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
        <main className="flex-1 px-4 py-5 pb-24 sm:px-6 lg:px-8 lg:py-7 lg:pb-10">
          <div className="mx-auto max-w-7xl">
            <div className="mb-4 lg:hidden">
              <h1 className="text-xl font-bold text-slate-900">{title}</h1>
            </div>
            {children}
          </div>
        </main>

        {/* Mobile Fixed Bottom Navigation Bar */}
        <nav
          aria-label="Mobile Navigation"
          className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md pb-safe lg:hidden"
        >
          <div
            className={`grid h-16 items-center ${
              mobileBottomItems.length === 3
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
                    `flex h-full min-h-[44px] flex-col items-center justify-center gap-1 px-1 text-[11px] font-medium transition-colors ${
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
