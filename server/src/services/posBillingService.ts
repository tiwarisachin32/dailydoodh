import type { Types } from 'mongoose';
import {
  CUSTOMER_STATUS,
  MAX_POS_CART_ITEMS,
  POS_CUSTOMER_MODES,
  POS_DISCOUNT_MODES,
  PRODUCT_PRICE_STATUS,
  PRODUCT_STATUS,
  USER_ROLES,
  type PosCustomerMode,
  type PosDiscountMode,
  type UserRole,
} from '../constants/domain.ts';
import type { EmployeeRequestContext } from '../middleware/types.ts';
import { CustomerModel } from '../models/Customer.ts';
import { ProductModel } from '../models/Product.ts';
import { ProductPriceModel } from '../models/ProductPrice.ts';
import { ShopModel } from '../models/Shop.ts';
import type { IShopSubscription } from '../models/ShopSubscription.ts';
import { getIstBusinessDateString } from '../utils/dateTime.ts';
import { AppError } from '../utils/errors.ts';
import { escapeRegex } from '../utils/sanitize.ts';
import {
  calculateLineAmountPaise,
  resolveEffectiveProductPrice,
  validateQuantityBaseForProduct,
} from '../utils/scheduleMath.ts';
import {
  assertPosAccessEnabled,
  normalizeShopPosSettings,
} from './posFoundationService.ts';
import type { DerivedSubscriptionState } from './subscriptionService.ts';

export interface PosPreviewLineInput {
  productId: string;
  quantityBase: number;
  expectedUnitPricePaise?: number;
  expectedPriceRecordId?: string;
}

export interface PosPreviewRequestInput {
  items: PosPreviewLineInput[];
  customerMode?: PosCustomerMode;
  customerId?: string | null;
  walkInLabel?: string | null;
  discount?: {
    mode?: PosDiscountMode;
    value?: number;
  };
}

export async function searchPosCustomers(
  shopId: Types.ObjectId | string,
  query: {
    search?: string;
    limit?: number;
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
  if (!posSettings.allowRegisteredCustomerAssociation) {
    return {
      allowed: false,
      items: [],
    };
  }

  const limit = Math.min(50, Math.max(1, query.limit ?? 20));
  const filter: Record<string, unknown> = {
    shopId,
    status: {
      $in: [CUSTOMER_STATUS.ACTIVE, CUSTOMER_STATUS.PAUSED],
    },
  };

  if (query.search && query.search.trim()) {
    const safeRegex = new RegExp(escapeRegex(query.search.trim()), 'i');
    filter.$or = [
      { fullName: safeRegex },
      { customerCode: safeRegex },
      { mobile: safeRegex },
    ];
  }

  // Strictly expose ONLY non-financial customer identity fields (no balances, dues, or advances)
  const customers = await CustomerModel.find(filter)
    .select('_id customerCode fullName mobile status')
    .sort({ fullName: 1 })
    .limit(limit)
    .lean();

  return {
    allowed: true,
    items: customers.map((customer) => ({
      _id: String(customer._id),
      customerCode: customer.customerCode,
      fullName: customer.fullName,
      mobile: customer.mobile,
      status: customer.status,
    })),
  };
}

export async function previewPosBilling(params: {
  shopId: Types.ObjectId | string;
  actorUserId: Types.ObjectId | string;
  actorRole: UserRole;
  employeeContext?: EmployeeRequestContext;
  payload: PosPreviewRequestInput;
  subscriptionRecord?: Pick<IShopSubscription, 'moduleEntitlements'> | null;
  subscriptionState?: Pick<
    DerivedSubscriptionState,
    'canMutateBusinessData' | 'reason'
  > | null;
}) {
  const shop = await ShopModel.findById(params.shopId)
    .select('posSettings storePickupSettings')
    .lean();
  if (!shop) {
    throw new AppError(404, 'SHOP_NOT_FOUND', 'Shop record not found.');
  }

  const posSettings = await assertPosAccessEnabled({
    shopId: params.shopId,
    shop,
    subscriptionRecord: params.subscriptionRecord,
    subscriptionState: params.subscriptionState,
  });

  if (params.actorRole === USER_ROLES.DELIVERY_EMPLOYEE) {
    const perms = params.employeeContext?.permissions;
    if (!perms || !perms.canHandlePosSales) {
      throw new AppError(
        403,
        'POS_SALES_PERMISSION_REQUIRED',
        'Your account does not have permission to access walk-in POS operations.'
      );
    }
    if (!perms.canViewPosCatalog || !perms.canCreatePosSale) {
      throw new AppError(
        403,
        'PERMISSION_DENIED',
        'You do not have permission to preview walk-in POS billing.'
      );
    }
  } else if (params.actorRole !== USER_ROLES.SHOP_OWNER) {
    throw new AppError(
      403,
      'FORBIDDEN_ROLE',
      'Only shop owners or authorized POS staff can generate POS billing previews.'
    );
  }

  const requestedItems = params.payload.items ?? [];
  if (requestedItems.length === 0) {
    throw new AppError(
      400,
      'EMPTY_POS_CART',
      'Add at least one product before previewing POS billing.'
    );
  }
  if (requestedItems.length > MAX_POS_CART_ITEMS) {
    throw new AppError(
      400,
      'TOO_MANY_POS_ITEMS',
      `Maximum ${MAX_POS_CART_ITEMS} items allowed per POS bill.`
    );
  }

  const seenProductIds = new Set<string>();
  for (const item of requestedItems) {
    const idKey = String(item.productId);
    if (seenProductIds.has(idKey)) {
      throw new AppError(
        400,
        'DUPLICATE_POS_PRODUCT',
        'Combine duplicate products into a single line item with updated quantity.'
      );
    }
    seenProductIds.add(idKey);
  }

  const productIds = requestedItems.map((item) => item.productId);
  const todayDate = getIstBusinessDateString();

  const [products, prices] = await Promise.all([
    ProductModel.find({
      _id: { $in: productIds },
      shopId: params.shopId,
    })
      .select(
        '_id productCode name category baseUnit displayUnit pricingQuantityBase minimumQuantityBase quantityStepBase availableForSubscriptions availableForPos status'
      )
      .lean(),
    ProductPriceModel.find({
      shopId: params.shopId,
      productId: { $in: productIds },
      status: PRODUCT_PRICE_STATUS.ACTIVE,
    })
      .select(
        '_id productId pricePaise pricingQuantityBase effectiveFromDate effectiveToDateExclusive status'
      )
      .lean(),
  ]);

  const productMap = new Map(products.map((p) => [String(p._id), p]));
  const pricesByProduct = new Map<string, typeof prices>();
  for (const price of prices) {
    const key = String(price.productId);
    const list = pricesByProduct.get(key) ?? [];
    list.push(price);
    pricesByProduct.set(key, list);
  }

  let subtotalPaise = 0;
  const priceChangeNotices: Array<{
    productId: string;
    productName: string;
    previousUnitPricePaise: number | null;
    currentUnitPricePaise: number;
    pricingQuantityBase: number;
  }> = [];

  const previewLines = requestedItems.map((item) => {
    const product = productMap.get(String(item.productId));
    if (!product) {
      throw new AppError(
        404,
        'PRODUCT_NOT_FOUND',
        'One or more selected products were not found in your shop catalog.'
      );
    }
    if (product.status !== PRODUCT_STATUS.ACTIVE) {
      throw new AppError(
        409,
        'PRODUCT_INACTIVE',
        `${product.name} is inactive and cannot be billed at the POS counter.`
      );
    }
    if (product.availableForPos === false) {
      throw new AppError(
        409,
        'PRODUCT_NOT_POS_ELIGIBLE',
        `${product.name} is configured as subscription-only and is not eligible for POS billing.`
      );
    }

    validateQuantityBaseForProduct(item.quantityBase, product);

    const effectivePrice = resolveEffectiveProductPrice(
      pricesByProduct.get(String(product._id)) ?? [],
      todayDate
    );
    if (!effectivePrice) {
      throw new AppError(
        409,
        'PRODUCT_RATE_MISSING',
        `${product.name} does not have an active standard rate effective today (${todayDate}).`
      );
    }

    const grossLineAmountPaise = calculateLineAmountPaise(
      item.quantityBase,
      effectivePrice.pricePaise,
      effectivePrice.pricingQuantityBase
    );
    subtotalPaise += grossLineAmountPaise;
    if (!Number.isSafeInteger(subtotalPaise)) {
      throw new AppError(
        400,
        'AMOUNT_OVERFLOW',
        'POS subtotal exceeds safe monetary limits.'
      );
    }

    const expectedPriceMismatch =
      item.expectedUnitPricePaise !== undefined &&
      item.expectedUnitPricePaise !== effectivePrice.pricePaise;
    const expectedRecordMismatch =
      item.expectedPriceRecordId !== undefined &&
      Boolean(effectivePrice._id) &&
      item.expectedPriceRecordId !== String(effectivePrice._id);
    const priceChanged = expectedPriceMismatch || expectedRecordMismatch;

    if (priceChanged) {
      priceChangeNotices.push({
        productId: String(product._id),
        productName: product.name,
        previousUnitPricePaise:
          item.expectedUnitPricePaise !== undefined
            ? item.expectedUnitPricePaise
            : null,
        currentUnitPricePaise: effectivePrice.pricePaise,
        pricingQuantityBase: effectivePrice.pricingQuantityBase,
      });
    }

    return {
      productId: String(product._id),
      productCodeSnapshot: product.productCode,
      productNameSnapshot: product.name,
      categorySnapshot: product.category,
      baseUnitSnapshot: product.baseUnit,
      displayUnitSnapshot: product.displayUnit,
      pricingQuantityBaseSnapshot: effectivePrice.pricingQuantityBase,
      priceRecordIdSnapshot: effectivePrice._id
        ? String(effectivePrice._id)
        : null,
      unitPricePaiseSnapshot: effectivePrice.pricePaise,
      priceEffectiveFromDate: effectivePrice.effectiveFromDate,
      quantityBase: item.quantityBase,
      grossLineAmountPaise,
      priceChanged,
      previousUnitPricePaise:
        priceChanged && item.expectedUnitPricePaise !== undefined
          ? item.expectedUnitPricePaise
          : null,
    };
  });

  // Customer resolution (WALK_IN by default; optional shop-scoped registered customer)
  const customerMode = params.payload.customerMode ?? POS_CUSTOMER_MODES.WALK_IN;
  let customer: {
    _id: string;
    customerCode: string;
    fullName: string;
    mobile: string;
    status: string;
  } | null = null;
  let walkInLabel: string | null = null;

  if (customerMode === POS_CUSTOMER_MODES.REGISTERED) {
    if (!posSettings.allowRegisteredCustomerAssociation) {
      throw new AppError(
        409,
        'REGISTERED_CUSTOMER_POS_DISABLED',
        'Linking registered customers to POS bills is disabled in Shop Settings.'
      );
    }
    if (!params.payload.customerId) {
      throw new AppError(
        400,
        'CUSTOMER_ID_REQUIRED',
        'Select an existing customer or switch to anonymous walk-in mode.'
      );
    }
    const foundCustomer = await CustomerModel.findOne({
      _id: params.payload.customerId,
      shopId: params.shopId,
    })
      .select('_id customerCode fullName mobile status')
      .lean();

    if (!foundCustomer) {
      throw new AppError(
        404,
        'CUSTOMER_NOT_FOUND',
        'Selected customer was not found in this shop.'
      );
    }
    if (foundCustomer.status === CUSTOMER_STATUS.INACTIVE) {
      throw new AppError(
        409,
        'CUSTOMER_INACTIVE',
        'Inactive customers cannot be linked to POS counter bills.'
      );
    }

    customer = {
      _id: String(foundCustomer._id),
      customerCode: foundCustomer.customerCode,
      fullName: foundCustomer.fullName,
      mobile: foundCustomer.mobile,
      status: foundCustomer.status,
    };
  } else {
    const trimmedLabel = params.payload.walkInLabel?.trim() ?? '';
    walkInLabel = trimmedLabel ? trimmedLabel.slice(0, 80) : null;
  }

  // Discount validation & deterministic integer-paise calculation
  const discountMode =
    params.payload.discount?.mode ?? POS_DISCOUNT_MODES.NONE;
  const rawDiscountValue = params.payload.discount?.value ?? 0;

  if (!Number.isFinite(rawDiscountValue) || rawDiscountValue < 0) {
    throw new AppError(
      400,
      'INVALID_POS_DISCOUNT',
      'Discount cannot be negative.'
    );
  }

  if (discountMode === POS_DISCOUNT_MODES.NONE && rawDiscountValue > 0) {
    throw new AppError(
      400,
      'INVALID_POS_DISCOUNT',
      'Select fixed-amount or percentage mode to apply a discount.'
    );
  }

  const hasRequestedDiscount =
    discountMode !== POS_DISCOUNT_MODES.NONE && rawDiscountValue > 0;

  const normalizedSettings = normalizeShopPosSettings(posSettings);
  const maxAllowedDiscountPaise = normalizedSettings.allowDiscounts
    ? calculateLineAmountPaise(
        subtotalPaise,
        normalizedSettings.maxDiscountPercent,
        100
      )
    : 0;

  let appliedDiscountPaise = 0;

  if (hasRequestedDiscount) {
    if (
      params.actorRole === USER_ROLES.DELIVERY_EMPLOYEE &&
      !params.employeeContext?.permissions.canApplyPosDiscount
    ) {
      throw new AppError(
        403,
        'POS_DISCOUNT_PERMISSION_REQUIRED',
        'You do not have permission to apply POS counter discounts.'
      );
    }

    if (!normalizedSettings.allowDiscounts) {
      throw new AppError(
        409,
        'POS_DISCOUNTS_DISABLED',
        'Counter discounts are disabled in Shop POS Settings.'
      );
    }

    if (discountMode === POS_DISCOUNT_MODES.FIXED_PAISE) {
      if (!Number.isSafeInteger(rawDiscountValue)) {
        throw new AppError(
          400,
          'INVALID_POS_DISCOUNT',
          'Fixed discount amount must be an integer in paise.'
        );
      }
      if (rawDiscountValue > subtotalPaise) {
        throw new AppError(
          400,
          'DISCOUNT_EXCEEDS_SUBTOTAL',
          'Discount cannot exceed the bill subtotal.'
        );
      }
      if (rawDiscountValue > maxAllowedDiscountPaise) {
        throw new AppError(
          400,
          'DISCOUNT_EXCEEDS_LIMIT',
          `Discount exceeds the shop limit of ${normalizedSettings.maxDiscountPercent}% (${(maxAllowedDiscountPaise / 100).toFixed(2)} INR).`
        );
      }
      appliedDiscountPaise = rawDiscountValue;
    } else if (discountMode === POS_DISCOUNT_MODES.PERCENT) {
      const scaledBps = Math.round(rawDiscountValue * 100);
      if (Math.abs(rawDiscountValue * 100 - scaledBps) > 1e-6) {
        throw new AppError(
          400,
          'INVALID_POS_DISCOUNT',
          'Percentage discount supports at most 2 decimal places.'
        );
      }
      if (rawDiscountValue > 100) {
        throw new AppError(
          400,
          'DISCOUNT_EXCEEDS_SUBTOTAL',
          'Percentage discount cannot exceed 100% of subtotal.'
        );
      }
      if (rawDiscountValue > normalizedSettings.maxDiscountPercent) {
        throw new AppError(
          400,
          'DISCOUNT_EXCEEDS_LIMIT',
          `Discount exceeds the shop limit of ${normalizedSettings.maxDiscountPercent}%.`
        );
      }
      appliedDiscountPaise = calculateLineAmountPaise(
        subtotalPaise,
        scaledBps,
        10_000
      );
      if (appliedDiscountPaise > subtotalPaise) {
        throw new AppError(
          400,
          'DISCOUNT_EXCEEDS_SUBTOTAL',
          'Discount cannot exceed the bill subtotal.'
        );
      }
    }
  }

  const totalPayablePaise = Math.max(0, subtotalPaise - appliedDiscountPaise);
  const effectiveDiscountPercent =
    subtotalPaise > 0
      ? Math.round((appliedDiscountPaise / subtotalPaise) * 10_000) / 100
      : 0;

  return {
    previewOnly: true,
    persisted: false,
    previewDate: todayDate,
    previewGeneratedAt: new Date().toISOString(),
    customerMode,
    customer,
    walkInLabel,
    items: previewLines,
    itemCount: previewLines.length,
    subtotalPaise,
    discount: {
      mode: hasRequestedDiscount ? discountMode : POS_DISCOUNT_MODES.NONE,
      requestedValue: hasRequestedDiscount ? rawDiscountValue : 0,
      appliedDiscountPaise,
      effectiveDiscountPercent,
      maxAllowedPercent: normalizedSettings.maxDiscountPercent,
      maxAllowedDiscountPaise,
      discountsAllowed: normalizedSettings.allowDiscounts,
    },
    totalPayablePaise,
    hasPriceChanges: priceChangeNotices.length > 0,
    priceChangeNotices,
  };
}
