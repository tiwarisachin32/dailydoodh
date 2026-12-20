import type { ClientSession, Types } from 'mongoose';
import { env } from '../config/env.ts';
import {
  ALL_PLATFORM_MODULES,
  CUSTOMER_DELIVERY_EXCEPTION_TYPES,
  CUSTOMER_SUBSCRIPTION_STATUS,
  DELIVERY_ITEM_STATUS,
  EMPLOYEE_PROFILE_STATUS,
  FULFILMENT_MODES,
  MODULE_ENTITLEMENT_SOURCES,
  MODULE_ENTITLEMENT_STATUS,
  OPERATIONAL_EXCEPTION_STATUS,
  PLATFORM_MODULES,
  PRODUCT_STATUS,
  SUBSCRIPTION_HISTORY_EVENT_TYPES,
  USER_ROLES,
  type ModuleEntitlementSource,
  type ModuleEntitlementStatus,
  type PlatformModule,
} from '../constants/domain.ts';
import { CustomerDeliveryExceptionModel } from '../models/CustomerDeliveryException.ts';
import { CustomerSubscriptionModel } from '../models/CustomerSubscription.ts';
import { DeliveryItemModel } from '../models/DeliveryItem.ts';
import { EmployeeProfileModel } from '../models/EmployeeProfile.ts';
import { PlanModel, type IPlan } from '../models/Plan.ts';
import { ProductModel } from '../models/Product.ts';
import { ShopModel } from '../models/Shop.ts';
import {
  ShopSubscriptionModel,
  type IShopModuleEntitlement,
  type IShopSubscription,
} from '../models/ShopSubscription.ts';
import { ShopSubscriptionHistoryModel } from '../models/ShopSubscriptionHistory.ts';
import {
  addDaysToBusinessDate,
  fromIstDateParts,
  getIstBusinessDateString,
  isValidBusinessDateString,
} from '../utils/dateTime.ts';
import { AppError } from '../utils/errors.ts';
import { normalizeEmployeePermissions } from '../utils/permissions.ts';
import { recordAuditLog } from './auditService.ts';
import { invalidatePlatformAnalyticsCache } from './platformAnalyticsService.ts';
import { runCapacityTransaction } from './shopCounterService.ts';
import type { DerivedSubscriptionState } from './subscriptionService.ts';

export type StoredModuleSource = Exclude<
  ModuleEntitlementSource,
  'LEGACY_DEFAULT'
>;

export type ModuleRuntimeStatus =
  | 'ACTIVE'
  | 'UPCOMING'
  | 'EXPIRED'
  | 'REVOKED'
  | 'NOT_ENTITLED';

export type ModuleBlockingLayer =
  | 'NONE'
  | 'PLATFORM_NOT_ENTITLED'
  | 'MODULE_EXPIRED'
  | 'MODULE_UPCOMING'
  | 'MODULE_REVOKED'
  | 'GLOBAL_ROLLOUT_DISABLED'
  | 'SUBSCRIPTION_READ_ONLY'
  | 'SHOP_SETTING_DISABLED';

export interface ShopModuleGrantInput {
  module: PlatformModule;
  status?: ModuleEntitlementStatus;
  source?: StoredModuleSource;
  effectiveFrom?: string | Date;
  expiresAt?: string | Date | null;
  isComplimentary?: boolean;
  reason?: string | null;
}

export interface SerializedModuleEntitlementRecord {
  module: PlatformModule;
  status: ModuleEntitlementStatus;
  source: ModuleEntitlementSource;
  effectiveFrom: string;
  expiresAt: string | null;
  isComplimentary: boolean;
  reason: string | null;
  grantedAt: string | null;
  revokedAt: string | null;
  revocationReason: string | null;
}

export interface ResolvedSingleModuleState {
  module: PlatformModule;
  entitled: boolean;
  entitlementStatus: ModuleRuntimeStatus;
  source: ModuleEntitlementSource | null;
  isComplimentary: boolean;
  effectiveFrom: string | null;
  expiresAt: string | null;
  reason: string | null;
  upcomingEntitlement: {
    source: ModuleEntitlementSource;
    effectiveFrom: string;
    expiresAt: string | null;
    isComplimentary: boolean;
    reason: string | null;
  } | null;
  globalFlagEnabled: boolean;
  subscriptionWritable: boolean;
  shopEnabled: boolean;
  operationalEnabled: boolean;
  activeForOperations: boolean;
  blockingLayer: ModuleBlockingLayer;
  blockingReason: string | null;
  hasHistoricalAccess: true;
}

export interface ResolvedShopModuleEntitlements {
  isLegacyDefault: boolean;
  evaluatedAt: string;
  activeModules: PlatformModule[];
  upcomingModules: PlatformModule[];
  expiredModules: PlatformModule[];
  revokedModules: PlatformModule[];
  canUseHomeDelivery: boolean;
  canUseStorePickup: boolean;
  canUseHybrid: boolean;
  canUsePos: boolean;
  canMutateDelivery: boolean;
  canMutatePickup: boolean;
  canMutatePos: boolean;
  modules: Record<PlatformModule, ResolvedSingleModuleState>;
  rawEntitlements: SerializedModuleEntitlementRecord[];
}

export interface ModuleObligationsReport {
  checkedModules: PlatformModule[];
  hasBlockingObligations: boolean;
  requiresConfirmation: boolean;
  delivery: {
    activeOrPausedSubscriptionsCount: number;
    hybridSubscriptionsCount: number;
    pendingDeliveryItemsCount: number;
    scheduledOverridesCount: number;
  };
  pickup: {
    activeOrPausedSubscriptionsCount: number;
    hybridSubscriptionsCount: number;
    pendingPickupItemsCount: number;
    scheduledOverridesCount: number;
  };
  pos: {
    shopPosEnabled: boolean;
    activePosOnlyProductsCount: number;
    activePosEmployeesCount: number;
  };
  sampleCustomers: Array<{
    customerId: string;
    subscriptionId?: string;
    subscriptionCode?: string;
    fulfilmentMode?: string;
    obligationType: string;
  }>;
  warnings: string[];
  financeContinuityNotice: string;
}

const MODULE_LABELS: Record<PlatformModule, string> = {
  DELIVERY: 'Home Delivery',
  PICKUP: 'Store Pickup',
  POS: 'Walk-in POS',
};

function isPlatformModule(value: unknown): value is PlatformModule {
  return (
    value === PLATFORM_MODULES.DELIVERY ||
    value === PLATFORM_MODULES.PICKUP ||
    value === PLATFORM_MODULES.POS
  );
}

export function deduplicateModules(
  modules: readonly PlatformModule[]
): PlatformModule[] {
  const seen = new Set<PlatformModule>();
  const ordered: PlatformModule[] = [];
  for (const mod of ALL_PLATFORM_MODULES) {
    if (modules.includes(mod) && !seen.has(mod)) {
      seen.add(mod);
      ordered.push(mod);
    }
  }
  return ordered;
}

export function resolvePlanModules(
  plan?: Pick<IPlan, 'includedModules' | 'availableModules'> | null
): {
  includedModules: PlatformModule[];
  availableModules: PlatformModule[];
} {
  const rawIncluded = Array.isArray(plan?.includedModules)
    ? plan.includedModules.filter(isPlatformModule)
    : [];
  const includedModules =
    rawIncluded.length > 0
      ? deduplicateModules(rawIncluded)
      : [PLATFORM_MODULES.DELIVERY];

  const rawAvailable = Array.isArray(plan?.availableModules)
    ? plan.availableModules.filter(isPlatformModule)
    : [];
  const availableModules =
    rawAvailable.length > 0
      ? deduplicateModules([...rawAvailable, ...includedModules])
      : [...ALL_PLATFORM_MODULES];

  return {
    includedModules,
    availableModules,
  };
}

export function parseModuleBoundaryDate(
  raw: string | Date,
  boundary: 'START' | 'END'
): Date {
  if (raw instanceof Date) {
    if (Number.isNaN(raw.getTime())) {
      throw new AppError(
        400,
        'INVALID_MODULE_DATE',
        'Module effective or expiry date is invalid.'
      );
    }
    return new Date(raw.getTime());
  }

  const trimmed = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    if (!isValidBusinessDateString(trimmed)) {
      throw new AppError(
        400,
        'INVALID_MODULE_DATE',
        'Module effective or expiry date must be a valid calendar date.'
      );
    }
    const targetDate =
      boundary === 'END' ? addDaysToBusinessDate(trimmed, 1) : trimmed;
    const [y, m, d] = targetDate.split('-').map((n) => Number.parseInt(n, 10));
    return fromIstDateParts({
      year: y,
      month: m,
      day: d,
      hour: 0,
      minute: 0,
      second: 0,
      millisecond: 0,
    });
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    throw new AppError(
      400,
      'INVALID_MODULE_DATE',
      'Module effective or expiry date is invalid.'
    );
  }
  return parsed;
}

export function normalizeModuleEntitlementInputs(params: {
  entries: ShopModuleGrantInput[];
  actorUserId?: Types.ObjectId | string | null;
  now?: Date;
  defaultFallbackReason?: string | null;
}): IShopModuleEntitlement[] {
  const now = params.now ?? new Date();
  const actorOid = params.actorUserId
    ? (params.actorUserId as Types.ObjectId)
    : null;

  if (!Array.isArray(params.entries) || params.entries.length === 0) {
    throw new AppError(
      400,
      'AT_LEAST_ONE_MODULE_REQUIRED',
      'Select at least one business module (Delivery, Store Pickup, or Walk-in POS).'
    );
  }

  const normalized: IShopModuleEntitlement[] = [];
  for (const entry of params.entries) {
    const status =
      entry.status === MODULE_ENTITLEMENT_STATUS.REVOKED
        ? MODULE_ENTITLEMENT_STATUS.REVOKED
        : MODULE_ENTITLEMENT_STATUS.ACTIVE;
    const isComplimentary =
      Boolean(entry.isComplimentary) ||
      entry.source === MODULE_ENTITLEMENT_SOURCES.COMPLIMENTARY;
    const source: StoredModuleSource = isComplimentary
      ? MODULE_ENTITLEMENT_SOURCES.COMPLIMENTARY
      : entry.source ?? MODULE_ENTITLEMENT_SOURCES.PLATFORM_GRANTED;

    const effectiveFrom = entry.effectiveFrom
      ? parseModuleBoundaryDate(entry.effectiveFrom, 'START')
      : new Date(now.getTime());

    const expiresAt =
      entry.expiresAt !== undefined && entry.expiresAt !== null && entry.expiresAt !== ''
        ? parseModuleBoundaryDate(entry.expiresAt, 'END')
        : null;

    if (expiresAt && expiresAt.getTime() <= effectiveFrom.getTime()) {
      throw new AppError(
        400,
        'INVALID_MODULE_DATE_RANGE',
        `${MODULE_LABELS[entry.module]} expiry date must be after its effective start date.`
      );
    }

    const reasonText =
      typeof entry.reason === 'string' && entry.reason.trim()
        ? entry.reason.trim()
        : null;

    if (isComplimentary && status === MODULE_ENTITLEMENT_STATUS.ACTIVE && !reasonText) {
      throw new AppError(
        400,
        'COMPLIMENTARY_REASON_REQUIRED',
        `Provide a reason for complimentary ${MODULE_LABELS[entry.module]} access.`
      );
    }

    const revocationReason =
      status === MODULE_ENTITLEMENT_STATUS.REVOKED
        ? reasonText ||
          (params.defaultFallbackReason?.trim() || null)
        : null;

    if (status === MODULE_ENTITLEMENT_STATUS.REVOKED && !revocationReason) {
      throw new AppError(
        400,
        'REVOCATION_REASON_REQUIRED',
        `Provide an audit reason before revoking ${MODULE_LABELS[entry.module]}.`
      );
    }

    normalized.push({
      module: entry.module,
      status,
      source,
      effectiveFrom,
      expiresAt,
      isComplimentary,
      reason: reasonText,
      grantedBy: actorOid,
      grantedAt: now,
      revokedBy:
        status === MODULE_ENTITLEMENT_STATUS.REVOKED ? actorOid : null,
      revokedAt: status === MODULE_ENTITLEMENT_STATUS.REVOKED ? now : null,
      revocationReason,
    });
  }

  return normalized;
}

export function buildInitialShopModuleEntitlements(params: {
  modules?: PlatformModule[];
  moduleEntitlements?: ShopModuleGrantInput[];
  plan?: Pick<IPlan, 'includedModules' | 'availableModules'> | null;
  actorUserId?: Types.ObjectId | string | null;
  now?: Date;
}): IShopModuleEntitlement[] {
  const now = params.now ?? new Date();
  const planModules = resolvePlanModules(params.plan);

  let entries: ShopModuleGrantInput[];
  if (params.moduleEntitlements && params.moduleEntitlements.length > 0) {
    entries = params.moduleEntitlements;
  } else {
    const selectedModules =
      params.modules && params.modules.length > 0
        ? deduplicateModules(params.modules)
        : planModules.includedModules;

    if (selectedModules.length === 0) {
      throw new AppError(
        400,
        'AT_LEAST_ONE_MODULE_REQUIRED',
        'Select at least one business module when creating a shop.'
      );
    }

    entries = selectedModules.map((mod) => ({
      module: mod,
      status: MODULE_ENTITLEMENT_STATUS.ACTIVE,
      source: planModules.includedModules.includes(mod)
        ? MODULE_ENTITLEMENT_SOURCES.PLAN_INCLUDED
        : MODULE_ENTITLEMENT_SOURCES.PLATFORM_GRANTED,
      effectiveFrom: now,
      expiresAt: null,
      isComplimentary: false,
      reason: null,
    }));
  }

  const normalized = normalizeModuleEntitlementInputs({
    entries,
    actorUserId: params.actorUserId,
    now,
  });

  const resolved = resolveShopModuleEntitlements({
    subscription: { moduleEntitlements: normalized },
    now,
  });

  if (resolved.activeModules.length === 0) {
    throw new AppError(
      400,
      'AT_LEAST_ONE_MODULE_REQUIRED',
      'At least one business module must be currently active when onboarding a shop.'
    );
  }

  return normalized;
}

function serializeEntitlementEntry(
  entry: IShopModuleEntitlement
): SerializedModuleEntitlementRecord {
  return {
    module: entry.module,
    status: entry.status,
    source: entry.source,
    effectiveFrom: new Date(entry.effectiveFrom).toISOString(),
    expiresAt: entry.expiresAt ? new Date(entry.expiresAt).toISOString() : null,
    isComplimentary: Boolean(entry.isComplimentary),
    reason: entry.reason ?? null,
    grantedAt: entry.grantedAt ? new Date(entry.grantedAt).toISOString() : null,
    revokedAt: entry.revokedAt ? new Date(entry.revokedAt).toISOString() : null,
    revocationReason: entry.revocationReason ?? null,
  };
}

function getGlobalRolloutFlagForModule(mod: PlatformModule): boolean {
  if (mod === PLATFORM_MODULES.DELIVERY) return true;
  if (mod === PLATFORM_MODULES.PICKUP) {
    return env.enableStorePickupSubscriptions;
  }
  return env.enablePosSales;
}

function getShopSettingEnabledForModule(
  mod: PlatformModule,
  shop?: {
    storePickupSettings?: { enabled?: boolean | null } | null;
    posSettings?: { enabled?: boolean | null } | null;
  } | null
): boolean {
  if (mod === PLATFORM_MODULES.DELIVERY) return true;
  if (mod === PLATFORM_MODULES.PICKUP) {
    return Boolean(shop?.storePickupSettings?.enabled);
  }
  return Boolean(shop?.posSettings?.enabled);
}

/**
 * Centralized 5-layer module entitlement resolver:
 * 1. Global deployment rollout flag
 * 2. Platform-granted shop module entitlement (current & scheduled windows)
 * 3. Subscription lifecycle writability
 * 4. Shop-level opt-in configuration
 * 5. Preserves strict legacy fallback: undefined `moduleEntitlements` => DELIVERY only.
 */
export function resolveShopModuleEntitlements(params: {
  shop?: {
    storePickupSettings?: { enabled?: boolean | null } | null;
    posSettings?: { enabled?: boolean | null } | null;
  } | null;
  subscription?: Pick<IShopSubscription, 'moduleEntitlements'> | null;
  subscriptionState?: Pick<DerivedSubscriptionState, 'canMutateBusinessData' | 'reason'> | null;
  now?: Date;
}): ResolvedShopModuleEntitlements {
  const now = params.now ?? new Date();
  const nowMs = now.getTime();
  const subscriptionWritable =
    params.subscriptionState?.canMutateBusinessData ?? true;

  const isLegacyDefault =
    !params.subscription || params.subscription.moduleEntitlements === undefined;

  const rawEntries: IShopModuleEntitlement[] = isLegacyDefault
    ? []
    : params.subscription!.moduleEntitlements ?? [];

  const modules = {} as Record<PlatformModule, ResolvedSingleModuleState>;
  const activeModules: PlatformModule[] = [];
  const upcomingModules: PlatformModule[] = [];
  const expiredModules: PlatformModule[] = [];
  const revokedModules: PlatformModule[] = [];

  for (const mod of ALL_PLATFORM_MODULES) {
    const globalFlagEnabled = getGlobalRolloutFlagForModule(mod);
    const shopEnabled = getShopSettingEnabledForModule(mod, params.shop);

    if (isLegacyDefault) {
      const entitled = mod === PLATFORM_MODULES.DELIVERY;
      const entitlementStatus: ModuleRuntimeStatus = entitled
        ? 'ACTIVE'
        : 'NOT_ENTITLED';
      if (entitled) activeModules.push(mod);

      let blockingLayer: ModuleBlockingLayer = 'NONE';
      let blockingReason: string | null = null;
      if (!entitled) {
        blockingLayer = 'PLATFORM_NOT_ENTITLED';
        blockingReason = `${MODULE_LABELS[mod]} is not enabled in this shop's platform entitlements.`;
      } else if (!subscriptionWritable) {
        blockingLayer = 'SUBSCRIPTION_READ_ONLY';
        blockingReason =
          params.subscriptionState?.reason ||
          'Subscription is currently in read-only mode.';
      }

      const operationalEnabled = entitled && globalFlagEnabled && shopEnabled;
      modules[mod] = {
        module: mod,
        entitled,
        entitlementStatus,
        source: entitled ? MODULE_ENTITLEMENT_SOURCES.LEGACY_DEFAULT : null,
        isComplimentary: false,
        effectiveFrom: null,
        expiresAt: null,
        reason: null,
        upcomingEntitlement: null,
        globalFlagEnabled,
        subscriptionWritable,
        shopEnabled,
        operationalEnabled,
        activeForOperations: operationalEnabled && subscriptionWritable,
        blockingLayer,
        blockingReason,
        hasHistoricalAccess: true,
      };
      continue;
    }

    const entriesForMod = rawEntries.filter((e) => e.module === mod);

    const activeMatches = entriesForMod
      .filter((e) => {
        if (e.status !== MODULE_ENTITLEMENT_STATUS.ACTIVE) return false;
        const startMs = new Date(e.effectiveFrom).getTime();
        const endMs = e.expiresAt ? new Date(e.expiresAt).getTime() : null;
        return startMs <= nowMs && (endMs === null || nowMs < endMs);
      })
      .sort(
        (a, b) =>
          new Date(b.effectiveFrom).getTime() -
          new Date(a.effectiveFrom).getTime()
      );

    const upcomingMatches = entriesForMod
      .filter((e) => {
        if (e.status !== MODULE_ENTITLEMENT_STATUS.ACTIVE) return false;
        const startMs = new Date(e.effectiveFrom).getTime();
        const endMs = e.expiresAt ? new Date(e.expiresAt).getTime() : null;
        return startMs > nowMs && (endMs === null || startMs < endMs);
      })
      .sort(
        (a, b) =>
          new Date(a.effectiveFrom).getTime() -
          new Date(b.effectiveFrom).getTime()
      );

    const pastExpiredMatches = entriesForMod
      .filter((e) => {
        if (e.status !== MODULE_ENTITLEMENT_STATUS.ACTIVE) return false;
        if (!e.expiresAt) return false;
        return nowMs >= new Date(e.expiresAt).getTime();
      })
      .sort(
        (a, b) =>
          new Date(b.expiresAt!).getTime() - new Date(a.expiresAt!).getTime()
      );

    const revokedMatches = entriesForMod
      .filter((e) => e.status === MODULE_ENTITLEMENT_STATUS.REVOKED)
      .sort((a, b) => {
        const aTime = new Date(a.revokedAt ?? a.effectiveFrom).getTime();
        const bTime = new Date(b.revokedAt ?? b.effectiveFrom).getTime();
        return bTime - aTime;
      });

    const currentActive = activeMatches[0] ?? null;
    const nextUpcoming = upcomingMatches[0] ?? null;
    const latestExpired = pastExpiredMatches[0] ?? null;
    const latestRevoked = revokedMatches[0] ?? null;

    const entitled = Boolean(currentActive);
    let entitlementStatus: ModuleRuntimeStatus = 'NOT_ENTITLED';

    if (currentActive) {
      entitlementStatus = 'ACTIVE';
      activeModules.push(mod);
    } else if (nextUpcoming) {
      entitlementStatus = 'UPCOMING';
    } else if (latestRevoked && (!latestExpired || (latestRevoked.revokedAt && new Date(latestRevoked.revokedAt).getTime() >= new Date(latestExpired.expiresAt!).getTime()))) {
      entitlementStatus = 'REVOKED';
      revokedModules.push(mod);
    } else if (latestExpired) {
      entitlementStatus = 'EXPIRED';
      expiredModules.push(mod);
    }

    if (nextUpcoming) {
      upcomingModules.push(mod);
    }

    const displayEntry =
      currentActive ?? nextUpcoming ?? latestExpired ?? latestRevoked ?? null;

    let blockingLayer: ModuleBlockingLayer = 'NONE';
    let blockingReason: string | null = null;

    if (!entitled) {
      if (entitlementStatus === 'EXPIRED') {
        blockingLayer = 'MODULE_EXPIRED';
        blockingReason = `${MODULE_LABELS[mod]} entitlement expired on ${new Date(latestExpired!.expiresAt!).toLocaleDateString('en-IN')}.`;
      } else if (entitlementStatus === 'REVOKED') {
        blockingLayer = 'MODULE_REVOKED';
        blockingReason =
          latestRevoked?.revocationReason ||
          `${MODULE_LABELS[mod]} access was revoked by platform administration.`;
      } else if (entitlementStatus === 'UPCOMING') {
        blockingLayer = 'MODULE_UPCOMING';
        blockingReason = `${MODULE_LABELS[mod]} entitlement is scheduled to start on ${new Date(nextUpcoming!.effectiveFrom).toLocaleDateString('en-IN')}.`;
      } else {
        blockingLayer = 'PLATFORM_NOT_ENTITLED';
        blockingReason = `${MODULE_LABELS[mod]} is not enabled in this shop's platform entitlements.`;
      }
    } else if (!globalFlagEnabled) {
      blockingLayer = 'GLOBAL_ROLLOUT_DISABLED';
      blockingReason = `${MODULE_LABELS[mod]} is currently held behind a global deployment rollout gate.`;
    } else if (!subscriptionWritable) {
      blockingLayer = 'SUBSCRIPTION_READ_ONLY';
      blockingReason =
        params.subscriptionState?.reason ||
        'Subscription is currently in read-only mode.';
    } else if (!shopEnabled) {
      blockingLayer = 'SHOP_SETTING_DISABLED';
      blockingReason = `${MODULE_LABELS[mod]} is disabled in Shop Settings.`;
    }

    const operationalEnabled = entitled && globalFlagEnabled && shopEnabled;

    modules[mod] = {
      module: mod,
      entitled,
      entitlementStatus,
      source: displayEntry ? displayEntry.source : null,
      isComplimentary: Boolean(displayEntry?.isComplimentary),
      effectiveFrom: displayEntry
        ? new Date(displayEntry.effectiveFrom).toISOString()
        : null,
      expiresAt: displayEntry?.expiresAt
        ? new Date(displayEntry.expiresAt).toISOString()
        : null,
      reason:
        latestRevoked && entitlementStatus === 'REVOKED'
          ? latestRevoked.revocationReason ?? latestRevoked.reason ?? null
          : displayEntry?.reason ?? null,
      upcomingEntitlement: nextUpcoming
        ? {
            source: nextUpcoming.source,
            effectiveFrom: new Date(nextUpcoming.effectiveFrom).toISOString(),
            expiresAt: nextUpcoming.expiresAt
              ? new Date(nextUpcoming.expiresAt).toISOString()
              : null,
            isComplimentary: Boolean(nextUpcoming.isComplimentary),
            reason: nextUpcoming.reason ?? null,
          }
        : null,
      globalFlagEnabled,
      subscriptionWritable,
      shopEnabled,
      operationalEnabled,
      activeForOperations: operationalEnabled && subscriptionWritable,
      blockingLayer,
      blockingReason,
      hasHistoricalAccess: true,
    };
  }

  const canUseHomeDelivery = modules.DELIVERY.entitled;
  const canUseStorePickup = modules.PICKUP.entitled;
  const canUseHybrid = canUseHomeDelivery && canUseStorePickup;
  const canUsePos = modules.POS.entitled;

  return {
    isLegacyDefault,
    evaluatedAt: now.toISOString(),
    activeModules,
    upcomingModules: deduplicateModules(upcomingModules),
    expiredModules,
    revokedModules,
    canUseHomeDelivery,
    canUseStorePickup,
    canUseHybrid,
    canUsePos,
    canMutateDelivery: modules.DELIVERY.activeForOperations,
    canMutatePickup: modules.PICKUP.activeForOperations,
    canMutatePos: modules.POS.activeForOperations,
    modules,
    rawEntitlements: rawEntries.map(serializeEntitlementEntry),
  };
}

export function buildModuleEntitlementError(
  modState: ResolvedSingleModuleState
): AppError {
  const label = MODULE_LABELS[modState.module];
  if (modState.entitlementStatus === 'EXPIRED') {
    return new AppError(
      403,
      'MODULE_EXPIRED',
      `${label} entitlement has expired for this shop. Historical records, billing, and settlements remain accessible.`
    );
  }
  if (modState.entitlementStatus === 'REVOKED') {
    return new AppError(
      403,
      'MODULE_REVOKED',
      `${label} access has been revoked for this shop. Historical records, billing, and settlements remain accessible.`
    );
  }
  if (modState.entitlementStatus === 'UPCOMING') {
    return new AppError(
      403,
      'MODULE_UPCOMING',
      `${label} entitlement is scheduled for future activation and is not active yet.`
    );
  }
  return new AppError(
    403,
    'MODULE_NOT_ENTITLED',
    `${label} is not included in this shop's platform entitlements.`
  );
}

export async function loadResolvedShopModuleEntitlements(params: {
  shopId: Types.ObjectId | string;
  subscriptionRecord?: Pick<IShopSubscription, 'moduleEntitlements'> | null;
  subscriptionState?: Pick<
    DerivedSubscriptionState,
    'canMutateBusinessData' | 'reason'
  > | null;
  shop?: {
    storePickupSettings?: { enabled?: boolean | null } | null;
    posSettings?: { enabled?: boolean | null } | null;
  } | null;
  session?: ClientSession | null;
  now?: Date;
}): Promise<ResolvedShopModuleEntitlements> {
  const subscription =
    params.subscriptionRecord !== undefined
      ? params.subscriptionRecord
      : await ShopSubscriptionModel.findOne({ shopId: params.shopId })
          .select('moduleEntitlements')
          .session(params.session ?? null)
          .lean();

  return resolveShopModuleEntitlements({
    shop: params.shop,
    subscription,
    subscriptionState: params.subscriptionState,
    now: params.now,
  });
}

export async function assertShopModuleEntitlement(params: {
  shopId: Types.ObjectId | string;
  module: PlatformModule;
  subscriptionRecord?: Pick<IShopSubscription, 'moduleEntitlements'> | null;
  subscriptionState?: Pick<
    DerivedSubscriptionState,
    'canMutateBusinessData' | 'reason'
  > | null;
  shop?: {
    storePickupSettings?: { enabled?: boolean | null } | null;
    posSettings?: { enabled?: boolean | null } | null;
  } | null;
  session?: ClientSession | null;
  now?: Date;
}): Promise<ResolvedShopModuleEntitlements> {
  const resolved = await loadResolvedShopModuleEntitlements(params);
  const modState = resolved.modules[params.module];
  if (!modState.entitled) {
    throw buildModuleEntitlementError(modState);
  }
  return resolved;
}

export async function assertHybridModuleEntitlements(params: {
  shopId: Types.ObjectId | string;
  subscriptionRecord?: Pick<IShopSubscription, 'moduleEntitlements'> | null;
  subscriptionState?: Pick<
    DerivedSubscriptionState,
    'canMutateBusinessData' | 'reason'
  > | null;
  shop?: {
    storePickupSettings?: { enabled?: boolean | null } | null;
    posSettings?: { enabled?: boolean | null } | null;
  } | null;
  session?: ClientSession | null;
  now?: Date;
}): Promise<ResolvedShopModuleEntitlements> {
  const resolved = await loadResolvedShopModuleEntitlements(params);
  if (!resolved.canUseHybrid) {
    const missing: string[] = [];
    if (!resolved.canUseHomeDelivery) missing.push(MODULE_LABELS.DELIVERY);
    if (!resolved.canUseStorePickup) missing.push(MODULE_LABELS.PICKUP);
    throw new AppError(
      403,
      'HYBRID_MODULE_ENTITLEMENT_REQUIRED',
      `Hybrid subscriptions require both Home Delivery and Store Pickup module entitlements. Missing or inactive: ${missing.join(' & ')}.`
    );
  }
  return resolved;
}

/**
 * Checks whether restricting/revoking the requested modules leaves unresolved
 * operational subscriptions, pending delivery/pickup items, or scheduled future
 * fulfilment overrides. Uses sequential queries when inside a replica-set session.
 */
export async function detectUnresolvedModuleObligations(params: {
  shopId: Types.ObjectId | string;
  modulesBeingRestricted: PlatformModule[];
  session?: ClientSession | null;
}): Promise<ModuleObligationsReport> {
  const todayIst = getIstBusinessDateString();
  const checkedModules = deduplicateModules(params.modulesBeingRestricted);
  const checkDelivery = checkedModules.includes(PLATFORM_MODULES.DELIVERY);
  const checkPickup = checkedModules.includes(PLATFORM_MODULES.PICKUP);
  const checkPos = checkedModules.includes(PLATFORM_MODULES.POS);

  const sampleCustomers: ModuleObligationsReport['sampleCustomers'] = [];
  const warnings: string[] = [];

  const deliveryStats = {
    activeOrPausedSubscriptionsCount: 0,
    hybridSubscriptionsCount: 0,
    pendingDeliveryItemsCount: 0,
    scheduledOverridesCount: 0,
  };
  const pickupStats = {
    activeOrPausedSubscriptionsCount: 0,
    hybridSubscriptionsCount: 0,
    pendingPickupItemsCount: 0,
    scheduledOverridesCount: 0,
  };
  const posStats = {
    shopPosEnabled: false,
    activePosOnlyProductsCount: 0,
    activePosEmployeesCount: 0,
  };

  if (checkDelivery || checkPickup) {
    const activeSubs = await CustomerSubscriptionModel.find({
      shopId: params.shopId,
      status: {
        $in: [
          CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE,
          CUSTOMER_SUBSCRIPTION_STATUS.PAUSED,
        ],
      },
    })
      .select('_id customerId subscriptionCode fulfilmentMode')
      .session(params.session ?? null)
      .lean();

    for (const sub of activeSubs) {
      const mode = sub.fulfilmentMode ?? FULFILMENT_MODES.HOME_DELIVERY;
      if (checkDelivery && (mode === 'HOME_DELIVERY' || mode === 'HYBRID')) {
        deliveryStats.activeOrPausedSubscriptionsCount += 1;
        if (mode === 'HYBRID') deliveryStats.hybridSubscriptionsCount += 1;
        if (sampleCustomers.length < 10) {
          sampleCustomers.push({
            customerId: String(sub.customerId),
            subscriptionId: String(sub._id),
            subscriptionCode: sub.subscriptionCode,
            fulfilmentMode: mode,
            obligationType: 'ACTIVE_SUBSCRIPTION',
          });
        }
      }
      if (checkPickup && (mode === 'STORE_PICKUP' || mode === 'HYBRID')) {
        pickupStats.activeOrPausedSubscriptionsCount += 1;
        if (mode === 'HYBRID') pickupStats.hybridSubscriptionsCount += 1;
        if (
          sampleCustomers.length < 10 &&
          !sampleCustomers.some((s) => s.subscriptionId === String(sub._id))
        ) {
          sampleCustomers.push({
            customerId: String(sub.customerId),
            subscriptionId: String(sub._id),
            subscriptionCode: sub.subscriptionCode,
            fulfilmentMode: mode,
            obligationType: 'ACTIVE_SUBSCRIPTION',
          });
        }
      }
    }

    if (checkDelivery) {
      deliveryStats.pendingDeliveryItemsCount =
        await DeliveryItemModel.countDocuments({
          shopId: params.shopId,
          status: DELIVERY_ITEM_STATUS.PENDING,
          fulfilmentMode: { $ne: FULFILMENT_MODES.STORE_PICKUP },
        }).session(params.session ?? null);

      deliveryStats.scheduledOverridesCount =
        await CustomerDeliveryExceptionModel.countDocuments({
          shopId: params.shopId,
          exceptionType: CUSTOMER_DELIVERY_EXCEPTION_TYPES.FULFILMENT_OVERRIDE,
          overrideFulfilmentMode: FULFILMENT_MODES.HOME_DELIVERY,
          status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
          endDateInclusive: { $gte: todayIst },
        }).session(params.session ?? null);
    }

    if (checkPickup) {
      pickupStats.pendingPickupItemsCount =
        await DeliveryItemModel.countDocuments({
          shopId: params.shopId,
          status: DELIVERY_ITEM_STATUS.PENDING,
          fulfilmentMode: FULFILMENT_MODES.STORE_PICKUP,
        }).session(params.session ?? null);

      pickupStats.scheduledOverridesCount =
        await CustomerDeliveryExceptionModel.countDocuments({
          shopId: params.shopId,
          exceptionType: CUSTOMER_DELIVERY_EXCEPTION_TYPES.FULFILMENT_OVERRIDE,
          overrideFulfilmentMode: FULFILMENT_MODES.STORE_PICKUP,
          status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
          endDateInclusive: { $gte: todayIst },
        }).session(params.session ?? null);
    }
  }

  if (checkPos) {
    const shop = await ShopModel.findById(params.shopId)
      .select('posSettings')
      .session(params.session ?? null)
      .lean();
    posStats.shopPosEnabled = Boolean(shop?.posSettings?.enabled);

    posStats.activePosOnlyProductsCount = await ProductModel.countDocuments({
      shopId: params.shopId,
      status: PRODUCT_STATUS.ACTIVE,
      availableForSubscriptions: false,
      availableForPos: { $ne: false },
    }).session(params.session ?? null);

    const activeEmployees = await EmployeeProfileModel.find({
      shopId: params.shopId,
      status: EMPLOYEE_PROFILE_STATUS.ACTIVE,
    })
      .select('permissions')
      .session(params.session ?? null)
      .lean();

    posStats.activePosEmployeesCount = activeEmployees.filter(
      (emp) => normalizeEmployeePermissions(emp.permissions).canHandlePosSales
    ).length;

    if (posStats.shopPosEnabled) {
      warnings.push(
        'Shop POS settings are currently enabled and will become blocked operationally once POS entitlement is removed.'
      );
    }
    if (posStats.activePosEmployeesCount > 0) {
      warnings.push(
        `${posStats.activePosEmployeesCount} active employee(s) have POS permissions preserved in database; live POS access will be restricted while entitlement is inactive.`
      );
    }
    if (posStats.activePosOnlyProductsCount > 0) {
      warnings.push(
        `${posStats.activePosOnlyProductsCount} active POS-only product(s) exist in the catalog.`
      );
    }
  }

  const deliveryTotal =
    deliveryStats.activeOrPausedSubscriptionsCount +
    deliveryStats.pendingDeliveryItemsCount +
    deliveryStats.scheduledOverridesCount;
  const pickupTotal =
    pickupStats.activeOrPausedSubscriptionsCount +
    pickupStats.pendingPickupItemsCount +
    pickupStats.scheduledOverridesCount;

  if (deliveryStats.activeOrPausedSubscriptionsCount > 0) {
    warnings.push(
      `${deliveryStats.activeOrPausedSubscriptionsCount} active or paused subscription(s) currently depend on Home Delivery (${deliveryStats.hybridSubscriptionsCount} Hybrid).`
    );
  }
  if (deliveryStats.pendingDeliveryItemsCount > 0) {
    warnings.push(
      `${deliveryStats.pendingDeliveryItemsCount} pending home delivery item(s) remain incomplete.`
    );
  }
  if (deliveryStats.scheduledOverridesCount > 0) {
    warnings.push(
      `${deliveryStats.scheduledOverridesCount} scheduled future fulfilment override(s) target Home Delivery.`
    );
  }

  if (pickupStats.activeOrPausedSubscriptionsCount > 0) {
    warnings.push(
      `${pickupStats.activeOrPausedSubscriptionsCount} active or paused subscription(s) currently depend on Store Pickup (${pickupStats.hybridSubscriptionsCount} Hybrid).`
    );
  }
  if (pickupStats.pendingPickupItemsCount > 0) {
    warnings.push(
      `${pickupStats.pendingPickupItemsCount} pending store pickup item(s) remain uncollected.`
    );
  }
  if (pickupStats.scheduledOverridesCount > 0) {
    warnings.push(
      `${pickupStats.scheduledOverridesCount} scheduled future fulfilment override(s) target Store Pickup.`
    );
  }

  const hasBlockingObligations = deliveryTotal > 0 || pickupTotal > 0;

  return {
    checkedModules,
    hasBlockingObligations,
    requiresConfirmation: hasBlockingObligations,
    delivery: deliveryStats,
    pickup: pickupStats,
    pos: posStats,
    sampleCustomers,
    warnings,
    financeContinuityNotice:
      'Existing invoices, customer dues, payments, refunds, ledger history, and financial reports remain accessible for settlement.',
  };
}

export async function checkShopModuleObligations(params: {
  shopId: Types.ObjectId | string;
  targetModules: PlatformModule[];
  moduleEntitlements?: ShopModuleGrantInput[];
}): Promise<{
  currentActiveModules: PlatformModule[];
  resultingActiveModules: PlatformModule[];
  modulesBeingRestricted: PlatformModule[];
  obligations: ModuleObligationsReport;
}> {
  const [shop, subscription] = await Promise.all([
    ShopModel.findById(params.shopId)
      .select('posSettings storePickupSettings')
      .lean(),
    ShopSubscriptionModel.findOne({ shopId: params.shopId })
      .select('moduleEntitlements')
      .lean(),
  ]);

  if (!shop || !subscription) {
    throw new AppError(
      404,
      'SUBSCRIPTION_NOT_FOUND',
      'Shop or subscription record not found.'
    );
  }

  const currentResolved = resolveShopModuleEntitlements({ shop, subscription });

  let resultingActiveModules: PlatformModule[];
  if (params.moduleEntitlements && params.moduleEntitlements.length > 0) {
    const normalized = normalizeModuleEntitlementInputs({
      entries: params.moduleEntitlements,
      defaultFallbackReason: 'Pre-check simulation',
    });
    resultingActiveModules = resolveShopModuleEntitlements({
      shop,
      subscription: { moduleEntitlements: normalized },
    }).activeModules;
  } else {
    resultingActiveModules = deduplicateModules(params.targetModules);
  }

  const modulesBeingRestricted = currentResolved.activeModules.filter(
    (mod) => !resultingActiveModules.includes(mod)
  );

  const obligations = await detectUnresolvedModuleObligations({
    shopId: params.shopId,
    modulesBeingRestricted,
  });

  return {
    currentActiveModules: currentResolved.activeModules,
    resultingActiveModules,
    modulesBeingRestricted,
    obligations,
  };
}

export async function updateShopModuleEntitlements(params: {
  shopId: Types.ObjectId | string;
  actorUserId: Types.ObjectId | string;
  moduleEntitlements: ShopModuleGrantInput[];
  reason?: string;
  confirmUnresolvedObligations?: boolean;
}) {
  const now = new Date();
  const result = await runCapacityTransaction(async (session) => {
    const shop = await ShopModel.findById(params.shopId)
      .session(session ?? null)
      .lean();
    const subscription = await ShopSubscriptionModel.findOne({
      shopId: params.shopId,
    }).session(session ?? null);

    if (!shop || !subscription) {
      throw new AppError(
        404,
        'SUBSCRIPTION_NOT_FOUND',
        'Shop or subscription record not found.'
      );
    }

    const plan = await PlanModel.findById(subscription.planId)
      .session(session ?? null)
      .lean();

    const beforeResolved = resolveShopModuleEntitlements({
      shop,
      subscription,
      now,
    });

    const normalizedEntries = normalizeModuleEntitlementInputs({
      entries: params.moduleEntitlements,
      actorUserId: params.actorUserId,
      now,
      defaultFallbackReason: params.reason ?? null,
    });

    const afterResolved = resolveShopModuleEntitlements({
      shop,
      subscription: { moduleEntitlements: normalizedEntries },
      now,
    });

    if (afterResolved.activeModules.length === 0) {
      throw new AppError(
        400,
        'AT_LEAST_ONE_MODULE_REQUIRED',
        'A shop must retain at least one currently active platform module (Delivery, Store Pickup, or Walk-in POS).'
      );
    }

    const modulesBeingRestricted = beforeResolved.activeModules.filter(
      (mod) => !afterResolved.activeModules.includes(mod)
    );

    const obligations =
      modulesBeingRestricted.length > 0
        ? await detectUnresolvedModuleObligations({
            shopId: shop._id,
            modulesBeingRestricted,
            session,
          })
        : null;

    if (
      obligations?.requiresConfirmation &&
      !params.confirmUnresolvedObligations
    ) {
      throw new AppError(
        409,
        'UNRESOLVED_MODULE_OBLIGATIONS',
        `Unresolved obligations exist for ${modulesBeingRestricted.map((m) => MODULE_LABELS[m]).join(', ')}. Complete or transition active schedules/items first, or confirm restriction explicitly.`,
        { obligations, modulesBeingRestricted }
      );
    }

    if (modulesBeingRestricted.length > 0 && !params.reason?.trim()) {
      const hasPerModuleRevokeReason = normalizedEntries.some(
        (e) =>
          modulesBeingRestricted.includes(e.module) &&
          e.status === MODULE_ENTITLEMENT_STATUS.REVOKED &&
          Boolean(e.revocationReason)
      );
      if (!hasPerModuleRevokeReason) {
        throw new AppError(
          400,
          'REVOCATION_REASON_REQUIRED',
          `Provide an audit reason when restricting or revoking ${modulesBeingRestricted.map((m) => MODULE_LABELS[m]).join(', ')}.`
        );
      }
    }

    const grantedModules = afterResolved.activeModules.filter(
      (mod) => !beforeResolved.activeModules.includes(mod)
    );
    const hasComplimentaryGrant = normalizedEntries.some(
      (e) =>
        e.isComplimentary &&
        e.status === MODULE_ENTITLEMENT_STATUS.ACTIVE &&
        (grantedModules.includes(e.module) ||
          afterResolved.upcomingModules.includes(e.module))
    );

    let historyEventType: (typeof SUBSCRIPTION_HISTORY_EVENT_TYPES)[keyof typeof SUBSCRIPTION_HISTORY_EVENT_TYPES] =
      SUBSCRIPTION_HISTORY_EVENT_TYPES.MODULE_ENTITLEMENTS_UPDATED;

    if (modulesBeingRestricted.length > 0 && grantedModules.length === 0) {
      historyEventType = SUBSCRIPTION_HISTORY_EVENT_TYPES.MODULE_REVOKED;
    } else if (hasComplimentaryGrant && modulesBeingRestricted.length === 0) {
      historyEventType =
        SUBSCRIPTION_HISTORY_EVENT_TYPES.COMPLIMENTARY_MODULE_GRANTED;
    } else if (grantedModules.length > 0 && modulesBeingRestricted.length === 0) {
      historyEventType = SUBSCRIPTION_HISTORY_EVENT_TYPES.MODULE_GRANTED;
    }

    subscription.moduleEntitlements = normalizedEntries;
    await subscription.save(session ? { session } : undefined);

    const affectedModules = deduplicateModules([
      ...beforeResolved.activeModules,
      ...afterResolved.activeModules,
      ...afterResolved.upcomingModules,
      ...modulesBeingRestricted,
    ]);

    const reasonParts: string[] = [];
    if (params.reason?.trim()) {
      reasonParts.push(params.reason.trim());
    } else {
      if (grantedModules.length > 0) {
        reasonParts.push(`Enabled ${grantedModules.join(', ')}`);
      }
      if (modulesBeingRestricted.length > 0) {
        reasonParts.push(`Restricted ${modulesBeingRestricted.join(', ')}`);
      }
      if (afterResolved.upcomingModules.length > 0) {
        reasonParts.push(
          `Scheduled ${afterResolved.upcomingModules.join(', ')}`
        );
      }
      if (reasonParts.length === 0) {
        reasonParts.push(
          `Updated module entitlements: ${afterResolved.activeModules.join(', ')}`
        );
      }
    }

    await ShopSubscriptionHistoryModel.create(
      [
        {
          shopId: shop._id,
          subscriptionId: subscription._id,
          eventType: historyEventType,
          actorUserId: params.actorUserId,
          actorRole: USER_ROLES.SUPER_ADMIN,
          previousStatus: subscription.status,
          newStatus: subscription.status,
          previousPlanId: subscription.planId,
          newPlanId: subscription.planId,
          planCodeSnapshot: plan?.planCode ?? 'CUSTOM',
          planNameSnapshot: plan?.name ?? 'Custom Plan',
          monthlyPriceSnapshotPaise: subscription.monthlyPriceSnapshotPaise,
          customerLimitSnapshot: subscription.customerLimitSnapshot,
          employeeLimitSnapshot: subscription.employeeLimitSnapshot,
          periodStart:
            subscription.currentPeriodStart ?? subscription.trialStartedAt,
          periodEnd:
            subscription.currentPeriodEnd ?? subscription.trialEndsAt,
          gracePeriodEndsAt: subscription.gracePeriodEndsAt,
          reason: reasonParts.join(' · ').slice(0, 300),
          affectedModules,
          moduleChangesSummary: {
            previousActiveModules: beforeResolved.activeModules,
            newActiveModules: afterResolved.activeModules,
            upcomingModules: afterResolved.upcomingModules,
            restrictedModules: modulesBeingRestricted,
            confirmedUnresolvedObligations: Boolean(
              params.confirmUnresolvedObligations
            ),
            obligationsDetected: obligations?.hasBlockingObligations ?? false,
          },
        },
      ],
      session ? { session } : undefined
    );

    await recordAuditLog({
      shopId: shop._id,
      actorUserId: params.actorUserId,
      action: 'SHOP_MODULE_ENTITLEMENTS_UPDATED',
      entityType: 'ShopSubscription',
      entityId: String(subscription._id),
      metadata: {
        previousActiveModules: beforeResolved.activeModules,
        newActiveModules: afterResolved.activeModules,
        upcomingModules: afterResolved.upcomingModules,
        restrictedModules: modulesBeingRestricted,
        reason: params.reason?.trim() || null,
        confirmedUnresolvedObligations: Boolean(
          params.confirmUnresolvedObligations
        ),
      },
      session,
    });

    return {
      subscription: subscription.toJSON(),
      moduleEntitlements: afterResolved,
      obligations,
    };
  });

  invalidatePlatformAnalyticsCache();
  return result;
}
