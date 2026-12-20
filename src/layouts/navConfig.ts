import {
  ClipboardList,
  CreditCard,
  Home,
  LayoutDashboard,
  MoreHorizontal,
  Package,
  ReceiptText,
  Settings,
  ShoppingCart,
  Store,
  Truck,
  Users,
  type LucideIcon,
} from 'lucide-react';
import i18n from '../i18n';
import type {
  DerivedSubscriptionState,
  EmployeePermissions,
  PlatformModule,
  ResolvedShopModuleEntitlements,
} from '../types/api';

export type AppRole = 'SUPER_ADMIN' | 'SHOP_OWNER' | 'DELIVERY_EMPLOYEE';

export interface NavRoleOptions {
  employeePermissions?: Partial<EmployeePermissions> | null;
  moduleEntitlements?: ResolvedShopModuleEntitlements | null;
  subscriptionState?: Pick<
    DerivedSubscriptionState,
    'isReadOnly' | 'effectiveStatus'
  > | null;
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

function isModuleStateOperationallyAvailable(
  entitlements: ResolvedShopModuleEntitlements,
  mod: PlatformModule
): boolean {
  const modState = entitlements.modules?.[mod];
  if (modState) {
    return (
      modState.entitled === true &&
      modState.globalFlagEnabled !== false &&
      modState.subscriptionWritable !== false
    );
  }
  if (mod === 'DELIVERY') return Boolean(entitlements.canUseHomeDelivery);
  if (mod === 'PICKUP') return Boolean(entitlements.canUseStorePickup);
  return Boolean(entitlements.canUsePos);
}

/**
 * Resolves which business modules are currently operationally available for primary navigation:
 * requires platform entitlement, global rollout gate, and writable subscription status.
 */
export function resolveShopOperationalModules(
  options?: NavRoleOptions
): PlatformModule[] {
  if (options?.subscriptionState?.isReadOnly) {
    return [];
  }

  const entitlements = options?.moduleEntitlements;
  if (!entitlements) {
    return ['DELIVERY'];
  }

  const available: PlatformModule[] = [];
  for (const mod of ['DELIVERY', 'PICKUP', 'POS'] as const) {
    if (isModuleStateOperationallyAvailable(entitlements, mod)) {
      available.push(mod);
    }
  }
  return available;
}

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
    const availableModules = resolveShopOperationalModules(options);

    const shopItems: NavItem[] = [
      {
        to: '/shop',
        label: tr('nav:shop.overviewShort', { defaultValue: 'Home' }),
        shortLabel: tr('nav:shop.overviewShort', { defaultValue: 'Home' }),
        Icon: Home,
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
    ];

    if (availableModules.length === 1) {
      const single = availableModules[0];
      if (single === 'DELIVERY') {
        shopItems.push({
          to: '/shop/deliveries',
          label: tr('nav:shop.deliverySingle', { defaultValue: 'Delivery' }),
          shortLabel: tr('nav:shop.deliverySingle', { defaultValue: 'Delivery' }),
          Icon: Truck,
          mobileOrder: 3,
        });
      } else if (single === 'PICKUP') {
        shopItems.push({
          to: '/shop/pickups',
          label: tr('nav:shop.pickupSingle', { defaultValue: 'Pickup' }),
          shortLabel: tr('nav:shop.pickupSingle', { defaultValue: 'Pickup' }),
          Icon: Store,
          mobileOrder: 3,
        });
      } else {
        shopItems.push({
          to: '/shop/pos',
          label: tr('nav:shop.posSingle', { defaultValue: 'POS' }),
          shortLabel: tr('nav:shop.posSingle', { defaultValue: 'POS' }),
          Icon: ShoppingCart,
          mobileOrder: 3,
        });
      }
    } else if (availableModules.length > 1) {
      shopItems.push({
        to: '/shop/operations',
        label: tr('nav:shop.operations', { defaultValue: 'Operations' }),
        shortLabel: tr('nav:shop.operationsShort', {
          defaultValue: 'Operations',
        }),
        Icon: ClipboardList,
        mobileOrder: 3,
      });
    }

    shopItems.push(
      {
        to: '/shop/billing',
        label: tr('nav:shop.billingShort', { defaultValue: 'Billing' }),
        shortLabel: tr('nav:shop.billingShort', { defaultValue: 'Billing' }),
        Icon: ReceiptText,
        mobileOrder: 4,
      },
      {
        to: '/shop/more',
        label: tr('nav:shop.more', { defaultValue: 'More' }),
        shortLabel: tr('nav:shop.moreShort', { defaultValue: 'More' }),
        Icon: MoreHorizontal,
        mobileOrder: 5,
      }
    );

    return shopItems;
  }

  const perms = options?.employeePermissions;
  const entitlements = options?.moduleEntitlements;
  const isReadOnly = Boolean(options?.subscriptionState?.isReadOnly);

  const shopAllowsDelivery = entitlements
    ? isModuleStateOperationallyAvailable(entitlements, 'DELIVERY')
    : true;
  const shopAllowsPickup = entitlements
    ? isModuleStateOperationallyAvailable(entitlements, 'PICKUP')
    : true;
  const shopAllowsPos = entitlements
    ? isModuleStateOperationallyAvailable(entitlements, 'POS')
    : true;

  const canHomeDelivery =
    (perms == null ? true : perms.canHandleHomeDelivery !== false) &&
    shopAllowsDelivery &&
    !isReadOnly;
  const canStorePickup =
    perms?.canHandleStorePickup === true && shopAllowsPickup && !isReadOnly;
  const canPosSales =
    perms?.canHandlePosSales === true && shopAllowsPos && !isReadOnly;

  const employeeItems: NavItem[] = [];
  if (canHomeDelivery) {
    employeeItems.push(
      {
        to: '/employee',
        label: tr('nav:employee.homeShort', { defaultValue: 'Home' }),
        shortLabel: tr('nav:employee.homeShort', { defaultValue: 'Home' }),
        Icon: Home,
        end: true,
      },
      {
        to: '/employee/deliveries',
        label: tr('nav:employee.deliveriesShort', {
          defaultValue: 'Deliveries',
        }),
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
  if (canPosSales) {
    employeeItems.push({
      to: '/employee/pos',
      label: tr('nav:employee.pos', { defaultValue: 'Walk-in POS' }),
      shortLabel: tr('nav:employee.posShort', { defaultValue: 'POS' }),
      Icon: ShoppingCart,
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
  return navItems.slice(0, 5);
}
