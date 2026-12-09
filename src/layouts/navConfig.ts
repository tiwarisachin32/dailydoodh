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

export type AppRole = 'SUPER_ADMIN' | 'SHOP_OWNER' | 'DELIVERY_EMPLOYEE';

export interface NavItem {
  to: string;
  label: string;
  shortLabel: string;
  Icon: LucideIcon;
  end?: boolean;
  comingSoon?: boolean;
  mobileOrder?: number;
}

export function getNavItemsForRole(role: AppRole): NavItem[] {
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

export function getMobileBottomNavItemsForRole(role: AppRole): NavItem[] {
  const navItems = getNavItemsForRole(role);
  if (role === 'SHOP_OWNER') {
    return [
      ...navItems
        .filter((item) => item.mobileOrder)
        .sort((a, b) => (a.mobileOrder ?? 99) - (b.mobileOrder ?? 99)),
      {
        to: '/shop/more',
        label: 'More',
        shortLabel: 'More',
        Icon: MoreHorizontal,
      },
    ];
  }
  return navItems.slice(0, 5);
}
