import {
  BarChart3,
  CalendarDays,
  CalendarOff,
  ClipboardList,
  CreditCard,
  LayoutDashboard,
  MapPin,
  MoreHorizontal,
  Package,
  Receipt,
  ReceiptText,
  Repeat,
  Settings,
  ShoppingBag,
  Store,
  Truck,
  UserCheck,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import i18n from '../i18n';
import type { EmployeePermissions } from '../types/api';

export type AppRole = 'SUPER_ADMIN' | 'SHOP_OWNER' | 'DELIVERY_EMPLOYEE';

export interface NavRoleOptions {
  employeePermissions?: Partial<EmployeePermissions> | null;
}

export interface NavItem {
  to: string;
  label: string;
  shortLabel: string;
  Icon: LucideIcon;
  end?: boolean;
  comingSoon?: boolean;
  mobileOrder?: number;
}

type TranslateFn = (key: string, options?: { defaultValue?: string }) => string;

export function getNavItemsForRole(
  role: AppRole,
  translate?: TranslateFn,
  options?: NavRoleOptions
): NavItem[] {
  const tr: TranslateFn =
    translate ??
    ((key, opts) =>
      opts?.defaultValue !== undefined
        ? i18n.t(key, { defaultValue: opts.defaultValue })
        : i18n.t(key));

  if (role === 'SUPER_ADMIN') {
    return [
      {
        to: '/admin',
        label: tr('nav:admin.overview', { defaultValue: 'Overview' }),
        shortLabel: tr('nav:admin.overviewShort', { defaultValue: 'Overview' }),
        Icon: LayoutDashboard,
        end: true,
      },
      {
        to: '/admin/shops',
        label: tr('nav:admin.shops', { defaultValue: 'Milk Shops' }),
        shortLabel: tr('nav:admin.shopsShort', { defaultValue: 'Shops' }),
        Icon: Store,
      },
      {
        to: '/admin/plans',
        label: tr('nav:admin.plans', { defaultValue: 'Plans' }),
        shortLabel: tr('nav:admin.plansShort', { defaultValue: 'Plans' }),
        Icon: Package,
      },
      {
        to: '/admin/subscriptions',
        label: tr('nav:admin.subscriptions', { defaultValue: 'Subscriptions' }),
        shortLabel: tr('nav:admin.subscriptionsShort', { defaultValue: 'Billing' }),
        Icon: CreditCard,
      },
      {
        to: '/admin/settings',
        label: tr('nav:admin.settings', { defaultValue: 'Platform Settings' }),
        shortLabel: tr('nav:admin.settingsShort', { defaultValue: 'Settings' }),
        Icon: Settings,
      },
    ];
  }

  if (role === 'SHOP_OWNER') {
    return [
      {
        to: '/shop',
        label: tr('nav:shop.overview', { defaultValue: 'Overview' }),
        shortLabel: tr('nav:shop.overviewShort', { defaultValue: 'Home' }),
        Icon: LayoutDashboard,
        end: true,
        mobileOrder: 1,
      },
      {
        to: '/shop/customers',
        label: tr('nav:shop.customers', { defaultValue: 'Customers' }),
        shortLabel: tr('nav:shop.customersShort', { defaultValue: 'Customers' }),
        Icon: Users,
        mobileOrder: 2,
      },
      {
        to: '/shop/employees',
        label: tr('nav:shop.employees', { defaultValue: 'Employees' }),
        shortLabel: tr('nav:shop.employeesShort', { defaultValue: 'Employees' }),
        Icon: UserCheck,
        mobileOrder: 3,
      },
      {
        to: '/shop/routes',
        label: tr('nav:shop.routes', { defaultValue: 'Delivery Routes' }),
        shortLabel: tr('nav:shop.routesShort', { defaultValue: 'Routes' }),
        Icon: MapPin,
      },
      {
        to: '/shop/products',
        label: tr('nav:shop.products', { defaultValue: 'Products & Rates' }),
        shortLabel: tr('nav:shop.productsShort', { defaultValue: 'Products' }),
        Icon: ShoppingBag,
      },
      {
        to: '/shop/subscriptions',
        label: tr('nav:shop.subscriptions', { defaultValue: 'Subscriptions' }),
        shortLabel: tr('nav:shop.subscriptionsShort', { defaultValue: 'Plans' }),
        Icon: Repeat,
      },
      {
        to: '/shop/requirements',
        label: tr('nav:shop.requirements', { defaultValue: 'Daily Forecast' }),
        shortLabel: tr('nav:shop.requirementsShort', { defaultValue: 'Forecast' }),
        Icon: ClipboardList,
      },
      {
        to: '/shop/deliveries',
        label: tr('nav:shop.deliveries', { defaultValue: 'Deliveries' }),
        shortLabel: tr('nav:shop.deliveriesShort', { defaultValue: 'Deliveries' }),
        Icon: Truck,
        mobileOrder: 4,
      },
      {
        to: '/shop/pickups',
        label: tr('nav:shop.pickups', { defaultValue: 'Store Pickups' }),
        shortLabel: tr('nav:shop.pickupsShort', { defaultValue: 'Pickups' }),
        Icon: Store,
      },
      {
        to: '/shop/operations/calendar',
        label: tr('nav:shop.calendar', { defaultValue: 'Operations Calendar' }),
        shortLabel: tr('nav:shop.calendarShort', { defaultValue: 'Calendar' }),
        Icon: CalendarDays,
      },
      {
        to: '/shop/holidays',
        label: tr('nav:shop.holidays', { defaultValue: 'Shop Holidays' }),
        shortLabel: tr('nav:shop.holidaysShort', { defaultValue: 'Holidays' }),
        Icon: CalendarOff,
      },
      {
        to: '/shop/billing',
        label: tr('nav:shop.billing', { defaultValue: 'Monthly Bills' }),
        shortLabel: tr('nav:shop.billingShort', { defaultValue: 'Bills' }),
        Icon: ReceiptText,
      },
      {
        to: '/shop/payments',
        label: tr('nav:shop.payments', { defaultValue: 'Payments' }),
        shortLabel: tr('nav:shop.paymentsShort', { defaultValue: 'Payments' }),
        Icon: Wallet,
      },
      {
        to: '/shop/expenses',
        label: tr('nav:shop.expenses', { defaultValue: 'Expenses' }),
        shortLabel: tr('nav:shop.expensesShort', { defaultValue: 'Expenses' }),
        Icon: Receipt,
      },
      {
        to: '/shop/reports',
        label: tr('nav:shop.reports', { defaultValue: 'Reports' }),
        shortLabel: tr('nav:shop.reportsShort', { defaultValue: 'Reports' }),
        Icon: BarChart3,
      },
      {
        to: '/shop/subscription',
        label: tr('nav:shop.subscription', { defaultValue: 'Subscription' }),
        shortLabel: tr('nav:shop.subscriptionShort', { defaultValue: 'Plan' }),
        Icon: CreditCard,
      },
      {
        to: '/shop/settings',
        label: tr('nav:shop.settings', { defaultValue: 'Shop Settings' }),
        shortLabel: tr('nav:shop.settingsShort', { defaultValue: 'Settings' }),
        Icon: Settings,
      },
    ];
  }

  const perms = options?.employeePermissions;
  const canHomeDelivery =
    perms == null ? true : perms.canHandleHomeDelivery !== false;
  const canStorePickup = perms?.canHandleStorePickup === true;

  const employeeItems: NavItem[] = [];
  if (canHomeDelivery) {
    employeeItems.push(
      {
        to: '/employee',
        label: tr('nav:employee.home', { defaultValue: 'My Route & Customers' }),
        shortLabel: tr('nav:employee.homeShort', { defaultValue: 'Home' }),
        Icon: LayoutDashboard,
        end: true,
      },
      {
        to: '/employee/deliveries',
        label: tr('nav:employee.deliveries', { defaultValue: 'Daily Sheet' }),
        shortLabel: tr('nav:employee.deliveriesShort', {
          defaultValue: 'Deliveries',
        }),
        Icon: Truck,
      }
    );
  }
  if (canStorePickup) {
    employeeItems.push({
      to: '/employee/pickups',
      label: tr('nav:employee.pickups', { defaultValue: 'Store Pickup' }),
      shortLabel: tr('nav:employee.pickupsShort', { defaultValue: 'Pickups' }),
      Icon: Store,
    });
  }
  employeeItems.push({
    to: '/employee/profile',
    label: tr('nav:employee.profile', { defaultValue: 'My Profile' }),
    shortLabel: tr('nav:employee.profileShort', { defaultValue: 'Profile' }),
    Icon: Users,
  });

  return employeeItems;
}

export function getMobileBottomNavItemsForRole(
  role: AppRole,
  translate?: TranslateFn,
  options?: NavRoleOptions
): NavItem[] {
  const tr: TranslateFn =
    translate ??
    ((key, opts) =>
      opts?.defaultValue !== undefined
        ? i18n.t(key, { defaultValue: opts.defaultValue })
        : i18n.t(key));
  const navItems = getNavItemsForRole(role, tr, options);
  if (role === 'SHOP_OWNER') {
    return [
      ...navItems
        .filter((item) => item.mobileOrder)
        .sort((a, b) => (a.mobileOrder ?? 99) - (b.mobileOrder ?? 99)),
      {
        to: '/shop/more',
        label: tr('nav:shop.more', { defaultValue: 'More' }),
        shortLabel: tr('nav:shop.moreShort', { defaultValue: 'More' }),
        Icon: MoreHorizontal,
      },
    ];
  }
  return navItems.slice(0, 5);
}
