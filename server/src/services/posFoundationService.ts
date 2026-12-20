import type { Types } from 'mongoose';
import { env } from '../config/env.ts';
import {
  DEFAULT_POS_RECEIPT_PREFIX,
  EMPLOYEE_PROFILE_STATUS,
  PLATFORM_MODULES,
  POS_AUDIT_ACTIONS,
  POS_CUSTOMER_MODES,
  POS_PAYMENT_METHODS,
  POS_SALE_STATUS,
  PRODUCT_PRICE_STATUS,
  PRODUCT_STATUS,
} from '../constants/domain.ts';
import type { EmployeeRequestContext } from '../middleware/types.ts';
import { EmployeeProfileModel } from '../models/EmployeeProfile.ts';
import { ProductModel } from '../models/Product.ts';
import { ProductPriceModel } from '../models/ProductPrice.ts';
import { ShopModel, type IShopPosSettings } from '../models/Shop.ts';
import type { IShopSubscription } from '../models/ShopSubscription.ts';
import { getIstBusinessDateString } from '../utils/dateTime.ts';
import { AppError } from '../utils/errors.ts';
import {
  extractPosPermissions,
  normalizeEmployeePermissions,
} from '../utils/permissions.ts';
import { escapeRegex } from '../utils/sanitize.ts';
import { resolveEffectiveProductPrice } from '../utils/scheduleMath.ts';
import {
  assertShopModuleEntitlement,
  loadResolvedShopModuleEntitlements,
} from './moduleEntitlementService.ts';
import type { DerivedSubscriptionState } from './subscriptionService.ts';

export function normalizeShopPosSettings(
  raw?: Partial<IShopPosSettings> | null
): IShopPosSettings {
  const source = raw ?? {};
  const maxPercentRaw =
    typeof source.maxDiscountPercent === 'number' &&
    Number.isFinite(source.maxDiscountPercent)
      ? Math.min(100, Math.max(0, Math.round(source.maxDiscountPercent)))
      : 0;
  const prefixRaw =
    typeof source.defaultReceiptPrefix === 'string' &&
    source.defaultReceiptPrefix.trim().length >= 2
      ? source.defaultReceiptPrefix.trim().toUpperCase().slice(0, 12)
      : DEFAULT_POS_RECEIPT_PREFIX;

  return {
    enabled: Boolean(source.enabled),
    allowDiscounts: Boolean(source.allowDiscounts),
    maxDiscountPercent: maxPercentRaw,
    allowRegisteredCustomerAssociation:
      typeof source.allowRegisteredCustomerAssociation === 'boolean'
        ? source.allowRegisteredCustomerAssociation
        : true,
    allowWalkInCredit: Boolean(source.allowWalkInCredit),
    defaultReceiptPrefix: prefixRaw,
    posNotes:
      typeof source.posNotes === 'string' && source.posNotes.trim()
        ? source.posNotes.trim().slice(0, 300)
        : null,
  };
}

export function assertPosSalesEnabled(shop?: {
  posSettings?: Partial<IShopPosSettings> | null;
} | null): IShopPosSettings {
  if (!env.enablePosSales) {
    throw new AppError(
      409,
      'POS_SALES_DISABLED',
      'Walk-in POS sales are currently disabled by platform configuration.'
    );
  }
  const settings = normalizeShopPosSettings(shop?.posSettings);
  if (!settings.enabled) {
    throw new AppError(
      409,
      'SHOP_POS_DISABLED',
      'Walk-in POS sales are not enabled for this shop. Enable POS in Shop Settings first.'
    );
  }
  return settings;
}

export async function assertPosAccessEnabled(params: {
  shopId: Types.ObjectId | string;
  shop?: {
    storePickupSettings?: { enabled?: boolean | null } | null;
    posSettings?: Partial<IShopPosSettings> | null;
  } | null;
  subscriptionRecord?: Pick<IShopSubscription, 'moduleEntitlements'> | null;
  subscriptionState?: Pick<
    DerivedSubscriptionState,
    'canMutateBusinessData' | 'reason'
  > | null;
}): Promise<IShopPosSettings> {
  await assertShopModuleEntitlement({
    shopId: params.shopId,
    module: PLATFORM_MODULES.POS,
    shop: params.shop
      ? {
          storePickupSettings: params.shop.storePickupSettings,
          posSettings: { enabled: Boolean(params.shop.posSettings?.enabled) },
        }
      : undefined,
    subscriptionRecord: params.subscriptionRecord,
    subscriptionState: params.subscriptionState,
  });
  return assertPosSalesEnabled(params.shop);
}

export async function getShopPosFoundation(
  shopId: Types.ObjectId | string,
  options?: {
    subscriptionRecord?: Pick<IShopSubscription, 'moduleEntitlements'> | null;
    subscriptionState?: Pick<
      DerivedSubscriptionState,
      'canMutateBusinessData' | 'reason'
    > | null;
  }
) {
  const todayDate = getIstBusinessDateString();

  const [shop, activeProducts, activeEmployees] = await Promise.all([
    ShopModel.findById(shopId).select('posSettings storePickupSettings').lean(),
    ProductModel.find({
      shopId,
      status: PRODUCT_STATUS.ACTIVE,
    })
      .select('_id')
      .lean(),
    EmployeeProfileModel.find({
      shopId,
      status: EMPLOYEE_PROFILE_STATUS.ACTIVE,
    })
      .select('permissions')
      .lean(),
  ]);

  if (!shop) {
    throw new AppError(404, 'SHOP_NOT_FOUND', 'Shop record not found.');
  }

  const posSettings = normalizeShopPosSettings(shop.posSettings);
  const resolvedEntitlements = await loadResolvedShopModuleEntitlements({
    shopId,
    shop,
    subscriptionRecord: options?.subscriptionRecord,
    subscriptionState: options?.subscriptionState,
  });
  const posEntitlement = resolvedEntitlements.modules.POS;
  const productIds = activeProducts.map((p) => p._id);
  const activePrices =
    productIds.length > 0
      ? await ProductPriceModel.find({
          shopId,
          productId: { $in: productIds },
          status: PRODUCT_PRICE_STATUS.ACTIVE,
        })
          .select(
            'productId pricePaise pricingQuantityBase effectiveFromDate effectiveToDateExclusive status'
          )
          .lean()
      : [];

  const pricesByProduct = new Map<string, typeof activePrices>();
  for (const price of activePrices) {
    const key = String(price.productId);
    const list = pricesByProduct.get(key) ?? [];
    list.push(price);
    pricesByProduct.set(key, list);
  }

  let pricedTodayCount = 0;
  for (const product of activeProducts) {
    const productPrices = pricesByProduct.get(String(product._id)) ?? [];
    if (resolveEffectiveProductPrice(productPrices, todayDate)) {
      pricedTodayCount += 1;
    }
  }

  let posEnabledEmployeesCount = 0;
  for (const emp of activeEmployees) {
    if (normalizeEmployeePermissions(emp.permissions).canHandlePosSales) {
      posEnabledEmployeesCount += 1;
    }
  }

  const featureEnabled = env.enablePosSales;
  const shopPosEnabled = posSettings.enabled;

  return {
    featureEnabled,
    shopPosEnabled,
    posEnabled: posEntitlement.operationalEnabled,
    entitled: posEntitlement.entitled,
    entitlementStatus: posEntitlement.entitlementStatus,
    blockingLayer: posEntitlement.blockingLayer,
    blockingReason: posEntitlement.blockingReason,
    upcomingEntitlement: posEntitlement.upcomingEntitlement,
    expiresAt: posEntitlement.expiresAt,
    moduleEntitlements: posEntitlement,
    foundationOnly: true,
    posSettings,
    catalogReadiness: {
      todayDate,
      activeProductsCount: activeProducts.length,
      pricedTodayCount,
      unpricedTodayCount: Math.max(0, activeProducts.length - pricedTodayCount),
    },
    teamReadiness: {
      totalActiveEmployees: activeEmployees.length,
      posEnabledEmployeesCount,
    },
    lifecycle: {
      saleStatuses: Object.values(POS_SALE_STATUS),
      paymentMethods: Object.values(POS_PAYMENT_METHODS),
      customerModes: Object.values(POS_CUSTOMER_MODES),
      auditActions: Object.values(POS_AUDIT_ACTIONS),
    },
    financialIsolation: {
      isolatedFromSubscriptions: true,
      isolatedFromMonthlyInvoices: true,
      isolatedFromCustomerLedger: true,
      isolatedFromDeliveryItems: true,
    },
  };
}

export async function getEmployeePosFoundation(
  ctx: EmployeeRequestContext,
  shopId: Types.ObjectId | string,
  operationsAvailable: boolean,
  options?: {
    subscriptionRecord?: Pick<IShopSubscription, 'moduleEntitlements'> | null;
    subscriptionState?: Pick<
      DerivedSubscriptionState,
      'canMutateBusinessData' | 'reason'
    > | null;
  }
) {
  const shop = await ShopModel.findById(shopId)
    .select('posSettings storePickupSettings')
    .lean();
  if (!shop) {
    throw new AppError(404, 'SHOP_NOT_FOUND', 'Associated shop not found.');
  }

  const posSettings = normalizeShopPosSettings(shop.posSettings);
  const resolvedEntitlements = await loadResolvedShopModuleEntitlements({
    shopId,
    shop,
    subscriptionRecord: options?.subscriptionRecord,
    subscriptionState: options?.subscriptionState,
  });
  const posEntitlement = resolvedEntitlements.modules.POS;
  const featureEnabled = env.enablePosSales;
  const shopPosEnabled = posSettings.enabled;
  const posEnabled = posEntitlement.operationalEnabled;
  const posModuleStatus = !posEntitlement.entitled
    ? posEntitlement.entitlementStatus
    : !posEnabled
      ? 'DISABLED_BY_GATE'
      : 'ACTIVE';

  return {
    shopId: String(ctx.shopId),
    employeeProfileId: String(ctx.profileId),
    employeeCode: ctx.employeeCode,
    employeeName: ctx.fullName,
    operationalResponsibility: ctx.responsibility,
    permissions: extractPosPermissions(ctx.permissions),
    featureEnabled,
    shopPosEnabled,
    posEnabled,
    entitled: posEntitlement.entitled,
    entitlementStatus: posEntitlement.entitlementStatus,
    blockingLayer: posEntitlement.blockingLayer,
    blockingReason: posEntitlement.blockingReason,
    moduleEntitlements: posEntitlement,
    operationsAvailable,
    posModuleStatus,
    counterRules: {
      allowDiscounts: posSettings.allowDiscounts,
      maxDiscountPercent: posSettings.maxDiscountPercent,
      allowRegisteredCustomerAssociation:
        posSettings.allowRegisteredCustomerAssociation,
      allowWalkInCredit: posSettings.allowWalkInCredit,
      defaultReceiptPrefix: posSettings.defaultReceiptPrefix,
    },
    invoiceAndLedgerIsolated: true,
    foundationOnly: true,
    auditActions: Object.values(POS_AUDIT_ACTIONS),
  };
}

export async function queryPosCatalog(
  shopId: Types.ObjectId | string,
  query: {
    search?: string;
    category?: string;
    selectableOnly?: string | boolean;
  } = {},
  options?: {
    subscriptionRecord?: Pick<IShopSubscription, 'moduleEntitlements'> | null;
    subscriptionState?: Pick<
      DerivedSubscriptionState,
      'canMutateBusinessData' | 'reason'
    > | null;
  }
) {
  const shop = await ShopModel.findById(shopId)
    .select('posSettings storePickupSettings')
    .lean();
  if (!shop) {
    throw new AppError(404, 'SHOP_NOT_FOUND', 'Associated shop not found.');
  }

  const posSettings = await assertPosAccessEnabled({
    shopId,
    shop,
    subscriptionRecord: options?.subscriptionRecord,
    subscriptionState: options?.subscriptionState,
  });

  const todayDate = getIstBusinessDateString();
  const productFilter: Record<string, unknown> = {
    shopId,
    status: PRODUCT_STATUS.ACTIVE,
    availableForPos: { $ne: false },
  };
  if (query.category && query.category !== 'ALL') {
    productFilter.category = query.category;
  }
  if (query.search && query.search.trim()) {
    const safeRegex = new RegExp(escapeRegex(query.search.trim()), 'i');
    productFilter.$or = [{ name: safeRegex }, { productCode: safeRegex }];
  }

  const products = await ProductModel.find(productFilter)
    .select(
      '_id productCode name category baseUnit displayUnit pricingQuantityBase minimumQuantityBase quantityStepBase availableForSubscriptions availableForPos'
    )
    .sort({ name: 1 })
    .lean();

  const productIds = products.map((p) => p._id);
  const prices =
    productIds.length > 0
      ? await ProductPriceModel.find({
          shopId,
          productId: { $in: productIds },
          status: PRODUCT_PRICE_STATUS.ACTIVE,
        })
          .select(
            '_id productId pricePaise pricingQuantityBase effectiveFromDate effectiveToDateExclusive status'
          )
          .lean()
      : [];

  const pricesByProduct = new Map<string, typeof prices>();
  for (const price of prices) {
    const key = String(price.productId);
    const list = pricesByProduct.get(key) ?? [];
    list.push(price);
    pricesByProduct.set(key, list);
  }

  // Strictly expose ONLY standard POS selling prices (never customer fixed rates, dues, or balances)
  const mappedItems = products.map((product) => {
    const effectivePrice = resolveEffectiveProductPrice(
      pricesByProduct.get(String(product._id)) ?? [],
      todayDate
    );
    const availableForSubscriptions =
      product.availableForSubscriptions !== false;
    const availableForPos = product.availableForPos !== false;
    const hasValidEffectivePrice = Boolean(effectivePrice);
    const isSelectableForPos = availableForPos && hasValidEffectivePrice;

    return {
      _id: product._id,
      productCode: product.productCode,
      name: product.name,
      category: product.category,
      baseUnit: product.baseUnit,
      displayUnit: product.displayUnit,
      pricingQuantityBase: effectivePrice
        ? effectivePrice.pricingQuantityBase
        : product.pricingQuantityBase,
      minimumQuantityBase: product.minimumQuantityBase,
      quantityStepBase: product.quantityStepBase,
      availableForSubscriptions,
      availableForPos,
      hasValidEffectivePrice,
      isSelectableForPos,
      priceRecordId: effectivePrice?._id ? String(effectivePrice._id) : null,
      sellingPricePaise: effectivePrice ? effectivePrice.pricePaise : null,
      priceEffectiveFromDate: effectivePrice
        ? effectivePrice.effectiveFromDate
        : null,
    };
  });

  const selectableOnly =
    query.selectableOnly === true || query.selectableOnly === 'true';
  const items = selectableOnly
    ? mappedItems.filter((item) => item.isSelectableForPos)
    : mappedItems;

  return {
    todayDate,
    foundationOnly: true,
    counterRules: {
      allowDiscounts: posSettings.allowDiscounts,
      maxDiscountPercent: posSettings.maxDiscountPercent,
      allowRegisteredCustomerAssociation:
        posSettings.allowRegisteredCustomerAssociation,
      allowWalkInCredit: posSettings.allowWalkInCredit,
      defaultReceiptPrefix: posSettings.defaultReceiptPrefix,
    },
    items,
  };
}

export async function getEmployeePosCatalog(
  shopId: Types.ObjectId | string,
  query: {
    search?: string;
    category?: string;
    selectableOnly?: string | boolean;
  } = {},
  options?: {
    subscriptionRecord?: Pick<IShopSubscription, 'moduleEntitlements'> | null;
    subscriptionState?: Pick<
      DerivedSubscriptionState,
      'canMutateBusinessData' | 'reason'
    > | null;
  }
) {
  return queryPosCatalog(shopId, query, options);
}

export async function getShopPosCatalog(
  shopId: Types.ObjectId | string,
  query: {
    search?: string;
    category?: string;
    selectableOnly?: string | boolean;
  } = {},
  options?: {
    subscriptionRecord?: Pick<IShopSubscription, 'moduleEntitlements'> | null;
    subscriptionState?: Pick<
      DerivedSubscriptionState,
      'canMutateBusinessData' | 'reason'
    > | null;
  }
) {
  return queryPosCatalog(shopId, query, options);
}
