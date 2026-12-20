import type {
  ModuleBlockingLayer,
  ModuleRuntimeStatus,
  PlatformModule,
  ResolvedShopModuleEntitlements,
  ResolvedSingleModuleState,
} from '../types/api';

export const PLATFORM_MODULES = {
  DELIVERY: 'DELIVERY',
  PICKUP: 'PICKUP',
  POS: 'POS',
} as const satisfies Record<string, PlatformModule>;

export const ALL_PLATFORM_MODULES: readonly PlatformModule[] = [
  PLATFORM_MODULES.DELIVERY,
  PLATFORM_MODULES.PICKUP,
  PLATFORM_MODULES.POS,
] as const;

export const MODULE_LABELS: Record<PlatformModule, string> = {
  DELIVERY: 'Home Delivery',
  PICKUP: 'Store Pickup',
  POS: 'Walk-in POS',
};

export const BLOCKING_LAYER_LABELS: Record<ModuleBlockingLayer, string> = {
  NONE: 'Active',
  PLATFORM_NOT_ENTITLED: 'Platform Plan',
  MODULE_EXPIRED: 'Entitlement Expired',
  MODULE_UPCOMING: 'Scheduled Upcoming',
  MODULE_REVOKED: 'Access Revoked',
  GLOBAL_ROLLOUT_DISABLED: 'Rollout Hold',
  SUBSCRIPTION_READ_ONLY: 'Subscription Read-Only',
  SHOP_SETTING_DISABLED: 'Shop Setting Off',
};

export function deduplicateClientModules(
  modules: readonly PlatformModule[]
): PlatformModule[] {
  const seen = new Set<PlatformModule>();
  const result: PlatformModule[] = [];
  for (const mod of ALL_PLATFORM_MODULES) {
    if (modules.includes(mod) && !seen.has(mod)) {
      seen.add(mod);
      result.push(mod);
    }
  }
  return result;
}

export function getShopModuleState(
  entitlements: ResolvedShopModuleEntitlements | null | undefined,
  mod: PlatformModule
): ResolvedSingleModuleState | null {
  return entitlements?.modules?.[mod] ?? null;
}

export function isModuleEntitled(
  entitlements: ResolvedShopModuleEntitlements | null | undefined,
  mod: PlatformModule
): boolean {
  if (!entitlements) {
    return mod === PLATFORM_MODULES.DELIVERY;
  }
  return Boolean(entitlements.modules?.[mod]?.entitled);
}

export function isHybridEntitled(
  entitlements: ResolvedShopModuleEntitlements | null | undefined
): boolean {
  if (!entitlements) return false;
  return Boolean(
    entitlements.canUseHybrid ||
      (entitlements.canUseHomeDelivery && entitlements.canUseStorePickup)
  );
}

export function getModuleStatusBadgeTone(
  status: ModuleRuntimeStatus
): 'emerald' | 'sky' | 'amber' | 'red' | 'slate' {
  switch (status) {
    case 'ACTIVE':
      return 'emerald';
    case 'UPCOMING':
      return 'sky';
    case 'EXPIRED':
      return 'amber';
    case 'REVOKED':
      return 'red';
    case 'NOT_ENTITLED':
    default:
      return 'slate';
  }
}

export function toIstDateInputValue(iso: string | null | undefined): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}
