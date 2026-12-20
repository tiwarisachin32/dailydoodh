import mongoose, { type Types } from 'mongoose';
import {
  COMPATIBLE_DISPLAY_UNITS_BY_BASE,
  CUSTOMER_SUBSCRIPTION_STATUS,
  MAX_PRODUCT_PRICE_PAISE,
  MAX_QUANTITY_BASE_BY_UNIT,
  PRODUCT_PRICE_STATUS,
  PRODUCT_SALES_CHANNELS,
  PRODUCT_STATUS,
  getPricingQuantityBaseForUnit,
  type ProductBaseUnit,
  type ProductCategory,
  type ProductDisplayUnit,
  type ProductSalesChannel,
  type ProductStatus,
} from '../constants/domain.ts';
import { AuditLogModel } from '../models/AuditLog.ts';
import { CustomerSubscriptionModel } from '../models/CustomerSubscription.ts';
import { CustomerSubscriptionRevisionModel } from '../models/CustomerSubscriptionRevision.ts';
import { ProductModel } from '../models/Product.ts';
import { ProductPriceModel, type IProductPrice } from '../models/ProductPrice.ts';
import { getIstBusinessDateString, isValidBusinessDateString } from '../utils/dateTime.ts';
import { AppError } from '../utils/errors.ts';
import { escapeRegex } from '../utils/sanitize.ts';
import { resolveEffectiveProductPrice } from '../utils/scheduleMath.ts';
import { recordAuditLog } from './auditService.ts';
import { allocateProductCode, runCapacityTransaction } from './shopCounterService.ts';

export function normalizeProductName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function resolveProductSalesAvailability(product: {
  availableForSubscriptions?: boolean | null;
  availableForPos?: boolean | null;
}): {
  availableForSubscriptions: boolean;
  availableForPos: boolean;
  salesChannel: ProductSalesChannel;
} {
  const availableForSubscriptions = product.availableForSubscriptions !== false;
  const availableForPos = product.availableForPos !== false;
  const salesChannel: ProductSalesChannel =
    availableForSubscriptions && availableForPos
      ? PRODUCT_SALES_CHANNELS.SHARED
      : availableForSubscriptions
      ? PRODUCT_SALES_CHANNELS.SUBSCRIPTION_ONLY
      : PRODUCT_SALES_CHANNELS.POS_ONLY;
  return {
    availableForSubscriptions,
    availableForPos,
    salesChannel,
  };
}

function validateSalesAvailability(
  availableForSubscriptions: boolean,
  availableForPos: boolean
): void {
  if (!availableForSubscriptions && !availableForPos) {
    throw new AppError(
      400,
      'INVALID_PRODUCT_AVAILABILITY',
      'Product must be available for at least one channel (Subscriptions or Walk-in POS).'
    );
  }
}

function validateProductUnitConfig(input: {
  baseUnit: ProductBaseUnit;
  displayUnit: ProductDisplayUnit;
  minimumQuantityBase: number;
  quantityStepBase: number;
}): number {
  const allowedDisplay = COMPATIBLE_DISPLAY_UNITS_BY_BASE[input.baseUnit];
  if (!allowedDisplay || !allowedDisplay.includes(input.displayUnit)) {
    throw new AppError(
      400,
      'INCOMPATIBLE_DISPLAY_UNIT',
      `Display unit ${input.displayUnit} is incompatible with base unit ${input.baseUnit}.`
    );
  }

  const maxAllowed = MAX_QUANTITY_BASE_BY_UNIT[input.baseUnit];
  if (
    !Number.isSafeInteger(input.minimumQuantityBase) ||
    input.minimumQuantityBase < 1 ||
    input.minimumQuantityBase > maxAllowed
  ) {
    throw new AppError(
      400,
      'INVALID_MINIMUM_QUANTITY',
      `Minimum quantity must be a whole integer between 1 and ${maxAllowed} ${input.baseUnit}.`
    );
  }

  if (
    !Number.isSafeInteger(input.quantityStepBase) ||
    input.quantityStepBase < 1 ||
    input.quantityStepBase > maxAllowed
  ) {
    throw new AppError(
      400,
      'INVALID_QUANTITY_STEP',
      `Quantity increment must be a whole integer between 1 and ${maxAllowed} ${input.baseUnit}.`
    );
  }

  return getPricingQuantityBaseForUnit(input.baseUnit);
}

export async function listProducts(
  shopId: Types.ObjectId | string,
  query: {
    search?: string;
    category?: 'ALL' | ProductCategory;
    status?: 'ALL' | ProductStatus;
    salesChannel?: 'ALL' | ProductSalesChannel;
    page?: number;
    limit?: number;
  }
) {
  const filter: Record<string, unknown> = { shopId };
  if (query.category && query.category !== 'ALL') {
    filter.category = query.category;
  }
  if (query.status && query.status !== 'ALL') {
    filter.status = query.status;
  }
  if (query.salesChannel && query.salesChannel !== 'ALL') {
    if (query.salesChannel === PRODUCT_SALES_CHANNELS.SHARED) {
      filter.availableForSubscriptions = { $ne: false };
      filter.availableForPos = { $ne: false };
    } else if (query.salesChannel === PRODUCT_SALES_CHANNELS.SUBSCRIPTION_ONLY) {
      filter.availableForSubscriptions = { $ne: false };
      filter.availableForPos = false;
    } else if (query.salesChannel === PRODUCT_SALES_CHANNELS.POS_ONLY) {
      filter.availableForSubscriptions = false;
      filter.availableForPos = { $ne: false };
    }
  }
  if (query.search && query.search.trim()) {
    const safeRegex = new RegExp(escapeRegex(query.search.trim()), 'i');
    filter.$or = [
      { name: safeRegex },
      { productCode: safeRegex },
      { description: safeRegex },
    ];
  }

  const page = Math.max(1, query.page ?? 1);
  const limit = Math.min(100, Math.max(1, query.limit ?? 50));
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    ProductModel.find(filter)
      .sort({ status: 1, productCode: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    ProductModel.countDocuments(filter),
  ]);

  const productIds = items.map((p) => p._id);
  const todayIst = getIstBusinessDateString();

  const [prices, subscriptions] =
    productIds.length > 0
      ? await Promise.all([
          ProductPriceModel.find({
            shopId,
            productId: { $in: productIds },
            status: PRODUCT_PRICE_STATUS.ACTIVE,
          })
            .sort({ effectiveFromDate: 1 })
            .lean(),
          CustomerSubscriptionModel.find({
            shopId,
            productId: { $in: productIds },
          })
            .select('productId status')
            .lean(),
        ])
      : [[], []];

  const pricesByProduct = new Map<string, typeof prices>();
  for (const p of prices) {
    const k = String(p.productId);
    const list = pricesByProduct.get(k) ?? [];
    list.push(p);
    pricesByProduct.set(k, list);
  }

  const subCountsByProduct = new Map<
    string,
    { active: number; paused: number; stopped: number; affected: number }
  >();
  for (const s of subscriptions) {
    const k = String(s.productId);
    const entry = subCountsByProduct.get(k) ?? {
      active: 0,
      paused: 0,
      stopped: 0,
      affected: 0,
    };
    if (s.status === CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE) {
      entry.active += 1;
      entry.affected += 1;
    } else if (s.status === CUSTOMER_SUBSCRIPTION_STATUS.PAUSED) {
      entry.paused += 1;
      entry.affected += 1;
    } else if (s.status === CUSTOMER_SUBSCRIPTION_STATUS.STOPPED) {
      entry.stopped += 1;
    }
    subCountsByProduct.set(k, entry);
  }

  const enriched = items.map((product) => {
    const id = String(product._id);
    const productPrices = pricesByProduct.get(id) ?? [];
    const currentRate = resolveEffectiveProductPrice(productPrices, todayIst);
    const scheduledRates = productPrices.filter(
      (pr) => pr.effectiveFromDate > todayIst
    );
    const nextScheduledRate = scheduledRates[0] ?? null;
    const subscriptionCounts = subCountsByProduct.get(id) ?? {
      active: 0,
      paused: 0,
      stopped: 0,
      affected: 0,
    };

    const availability = resolveProductSalesAvailability(product);

    return {
      ...product,
      ...availability,
      currentRate,
      nextScheduledRate,
      scheduledRatesCount: scheduledRates.length,
      subscriptionCounts,
    };
  });

  return {
    items: enriched,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function getProductDetail(
  shopId: Types.ObjectId | string,
  productId: string
) {
  const product = await ProductModel.findOne({ _id: productId, shopId }).lean();
  if (!product) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found.');
  }

  const todayIst = getIstBusinessDateString();
  const [prices, subscriptions, auditLogs] = await Promise.all([
    ProductPriceModel.find({ shopId, productId: product._id })
      .sort({ effectiveFromDate: -1, createdAt: -1 })
      .lean(),
    CustomerSubscriptionModel.find({ shopId, productId: product._id })
      .select('status')
      .lean(),
    AuditLogModel.find({
      shopId,
      entityType: 'Product',
      entityId: String(product._id),
    })
      .sort({ createdAt: -1 })
      .limit(100)
      .lean(),
  ]);

  const activePrices = prices.filter(
    (p) => p.status === PRODUCT_PRICE_STATUS.ACTIVE
  );
  const currentRate = resolveEffectiveProductPrice(activePrices, todayIst);

  const subscriptionCounts = {
    active: subscriptions.filter(
      (s) => s.status === CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE
    ).length,
    paused: subscriptions.filter(
      (s) => s.status === CUSTOMER_SUBSCRIPTION_STATUS.PAUSED
    ).length,
    stopped: subscriptions.filter(
      (s) => s.status === CUSTOMER_SUBSCRIPTION_STATUS.STOPPED
    ).length,
    affected: subscriptions.filter(
      (s) =>
        s.status === CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE ||
        s.status === CUSTOMER_SUBSCRIPTION_STATUS.PAUSED
    ).length,
    total: subscriptions.length,
  };

  return {
    product: {
      ...product,
      ...resolveProductSalesAvailability(product),
    },
    currentRate,
    prices,
    subscriptionCounts,
    hasHistory: prices.length > 0 || subscriptions.length > 0,
    auditLogs,
  };
}

export async function createProduct(
  shopId: Types.ObjectId | string,
  actorUserId: Types.ObjectId | string,
  input: {
    name: string;
    description?: string | null;
    category: ProductCategory;
    baseUnit: ProductBaseUnit;
    displayUnit: ProductDisplayUnit;
    minimumQuantityBase: number;
    quantityStepBase: number;
    availableForSubscriptions?: boolean;
    availableForPos?: boolean;
    initialPricePaise?: number;
    initialPriceEffectiveFromDate?: string;
    initialPriceReason?: string;
  }
) {
  const trimmedName = input.name.trim();
  const normalizedName = normalizeProductName(trimmedName);

  const availableForSubscriptions =
    input.availableForSubscriptions !== undefined
      ? input.availableForSubscriptions
      : true;
  const availableForPos =
    input.availableForPos !== undefined ? input.availableForPos : true;
  validateSalesAvailability(availableForSubscriptions, availableForPos);

  const pricingQuantityBase = validateProductUnitConfig({
    baseUnit: input.baseUnit,
    displayUnit: input.displayUnit,
    minimumQuantityBase: input.minimumQuantityBase,
    quantityStepBase: input.quantityStepBase,
  });

  if (input.initialPricePaise !== undefined) {
    if (
      !Number.isSafeInteger(input.initialPricePaise) ||
      input.initialPricePaise < 1 ||
      input.initialPricePaise > MAX_PRODUCT_PRICE_PAISE
    ) {
      throw new AppError(
        400,
        'INVALID_PRICE_PAISE',
        'Initial price must be a positive integer in paise.'
      );
    }
  }

  const todayIst = getIstBusinessDateString();
  const initialFrom =
    input.initialPriceEffectiveFromDate?.trim() || todayIst;
  if (!isValidBusinessDateString(initialFrom)) {
    throw new AppError(
      400,
      'INVALID_EFFECTIVE_DATE',
      'Initial price effective date must be a valid YYYY-MM-DD business date.'
    );
  }
  if (input.initialPricePaise !== undefined && initialFrom < todayIst) {
    throw new AppError(
      400,
      'RETROACTIVE_PRICE_NOT_ALLOWED',
      'Initial product rate cannot be backdated before today.'
    );
  }

  const duplicate = await ProductModel.findOne({
    shopId,
    normalizedName,
  }).lean();
  if (duplicate) {
    throw new AppError(
      409,
      'DUPLICATE_PRODUCT_NAME',
      'A product with this name already exists in your shop.'
    );
  }

  return runCapacityTransaction(async (session) => {
    const dupInsideTx = await ProductModel.findOne({ shopId, normalizedName })
      .session(session ?? null)
      .lean();
    if (dupInsideTx) {
      throw new AppError(
        409,
        'DUPLICATE_PRODUCT_NAME',
        'A product with this name already exists in your shop.'
      );
    }

    const productCode = await allocateProductCode(shopId, session);
    const createdProducts = await ProductModel.create(
      [
        {
          shopId,
          productCode,
          name: trimmedName,
          normalizedName,
          description: input.description?.trim() || null,
          category: input.category,
          baseUnit: input.baseUnit,
          displayUnit: input.displayUnit,
          pricingQuantityBase,
          minimumQuantityBase: input.minimumQuantityBase,
          quantityStepBase: input.quantityStepBase,
          availableForSubscriptions,
          availableForPos,
          status: PRODUCT_STATUS.ACTIVE,
          version: 1,
          createdBy: actorUserId,
          updatedBy: actorUserId,
        },
      ],
      session ? { session } : undefined
    );
    const product = Array.isArray(createdProducts)
      ? createdProducts[0]
      : createdProducts;

    let initialPrice: IProductPrice | null = null;
    if (input.initialPricePaise !== undefined) {
      const createdPrices = await ProductPriceModel.create(
        [
          {
            shopId,
            productId: product._id,
            pricePaise: input.initialPricePaise,
            pricingQuantityBase,
            effectiveFromDate: initialFrom,
            effectiveToDateExclusive: null,
            status: PRODUCT_PRICE_STATUS.ACTIVE,
            changeReason: input.initialPriceReason?.trim() || 'Initial product rate',
            createdBy: actorUserId,
          },
        ],
        session ? { session } : undefined
      );
      const priceDoc = Array.isArray(createdPrices)
        ? createdPrices[0]
        : createdPrices;
      initialPrice = priceDoc.toJSON();

      await recordAuditLog({
        shopId,
        actorUserId,
        action: 'PRODUCT_PRICE_CREATED',
        entityType: 'Product',
        entityId: String(product._id),
        metadata: {
          productCode,
          priceId: String(priceDoc._id),
          previousValue: null,
          newValue: {
            pricePaise: priceDoc.pricePaise,
            pricingQuantityBase: priceDoc.pricingQuantityBase,
            effectiveFromDate: priceDoc.effectiveFromDate,
          },
          effectiveDate: priceDoc.effectiveFromDate,
          changeReason: priceDoc.changeReason,
        },
        session,
      });
    }

    await recordAuditLog({
      shopId,
      actorUserId,
      action: 'PRODUCT_CREATED',
      entityType: 'Product',
      entityId: String(product._id),
      metadata: {
        productCode,
        previousValue: null,
        newValue: {
          name: product.name,
          category: product.category,
          baseUnit: product.baseUnit,
          displayUnit: product.displayUnit,
          minimumQuantityBase: product.minimumQuantityBase,
          quantityStepBase: product.quantityStepBase,
          ...resolveProductSalesAvailability(product),
        },
        effectiveDate: todayIst,
      },
      session,
    });

    return {
      product: {
        ...product.toJSON(),
        ...resolveProductSalesAvailability(product),
      },
      currentRate: initialPrice,
    };
  });
}

export async function updateProduct(
  shopId: Types.ObjectId | string,
  productId: string,
  actorUserId: Types.ObjectId | string,
  input: {
    name?: string;
    description?: string | null;
    category?: ProductCategory;
    baseUnit?: ProductBaseUnit;
    displayUnit?: ProductDisplayUnit;
    minimumQuantityBase?: number;
    quantityStepBase?: number;
    availableForSubscriptions?: boolean;
    availableForPos?: boolean;
    expectedVersion?: number;
    changeReason?: string;
  }
) {
  return runCapacityTransaction(async (session) => {
    const product = await ProductModel.findOne({ _id: productId, shopId }).session(
      session ?? null
    );
    if (!product) {
      throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found.');
    }

    if (
      input.expectedVersion !== undefined &&
      product.version !== input.expectedVersion
    ) {
      throw new AppError(
        409,
        'PRODUCT_VERSION_CONFLICT',
        'Product was modified concurrently. Refresh and try again.'
      );
    }

    const prevAvailability = resolveProductSalesAvailability(product);
    const previousValue = {
      name: product.name,
      description: product.description ?? null,
      category: product.category,
      baseUnit: product.baseUnit,
      displayUnit: product.displayUnit,
      minimumQuantityBase: product.minimumQuantityBase,
      quantityStepBase: product.quantityStepBase,
      availableForSubscriptions: prevAvailability.availableForSubscriptions,
      availableForPos: prevAvailability.availableForPos,
    };

    const nextBaseUnit = input.baseUnit ?? product.baseUnit;
    const nextDisplayUnit = input.displayUnit ?? product.displayUnit;
    const nextMinQty = input.minimumQuantityBase ?? product.minimumQuantityBase;
    const nextStepQty = input.quantityStepBase ?? product.quantityStepBase;
    const nextAvailSubscriptions =
      input.availableForSubscriptions ?? prevAvailability.availableForSubscriptions;
    const nextAvailPos = input.availableForPos ?? prevAvailability.availableForPos;
    validateSalesAvailability(nextAvailSubscriptions, nextAvailPos);

    if (input.baseUnit !== undefined && input.baseUnit !== product.baseUnit) {
      const priceCount = await ProductPriceModel.countDocuments({
        shopId,
        productId: product._id,
      }).session(session ?? null);
      const subCount = await CustomerSubscriptionModel.countDocuments({
        shopId,
        productId: product._id,
      }).session(session ?? null);

      if (priceCount > 0 || subCount > 0) {
        throw new AppError(
          409,
          'PRODUCT_BASE_UNIT_LOCKED',
          'Base unit cannot be changed after the product has price history or customer subscriptions.'
        );
      }
    }

    const nextPricingQty = validateProductUnitConfig({
      baseUnit: nextBaseUnit,
      displayUnit: nextDisplayUnit,
      minimumQuantityBase: nextMinQty,
      quantityStepBase: nextStepQty,
    });

    if (input.name !== undefined) {
      const trimmed = input.name.trim();
      const norm = normalizeProductName(trimmed);
      if (norm !== product.normalizedName) {
        const dup = await ProductModel.findOne({
          shopId,
          normalizedName: norm,
          _id: { $ne: product._id },
        })
          .session(session ?? null)
          .lean();
        if (dup) {
          throw new AppError(
            409,
            'DUPLICATE_PRODUCT_NAME',
            'Another product in your shop already uses this name.'
          );
        }
        product.name = trimmed;
        product.normalizedName = norm;
      }
    }

    if (input.description !== undefined) {
      product.description = input.description?.trim() || null;
    }
    if (input.category !== undefined) {
      product.category = input.category;
    }
    product.baseUnit = nextBaseUnit;
    product.displayUnit = nextDisplayUnit;
    product.pricingQuantityBase = nextPricingQty;
    product.minimumQuantityBase = nextMinQty;
    product.quantityStepBase = nextStepQty;
    product.availableForSubscriptions = nextAvailSubscriptions;
    product.availableForPos = nextAvailPos;
    product.updatedBy = new mongoose.Types.ObjectId(String(actorUserId));

    const updated = await ProductModel.findOneAndUpdate(
      { _id: product._id, shopId, version: product.version },
      {
        $set: {
          name: product.name,
          normalizedName: product.normalizedName,
          description: product.description,
          category: product.category,
          baseUnit: product.baseUnit,
          displayUnit: product.displayUnit,
          pricingQuantityBase: product.pricingQuantityBase,
          minimumQuantityBase: product.minimumQuantityBase,
          quantityStepBase: product.quantityStepBase,
          availableForSubscriptions: product.availableForSubscriptions,
          availableForPos: product.availableForPos,
          updatedBy: product.updatedBy,
        },
        $inc: { version: 1 },
      },
      { new: true, session: session ?? undefined }
    );

    if (!updated) {
      throw new AppError(
        409,
        'PRODUCT_VERSION_CONFLICT',
        'Product was modified concurrently. Refresh and try again.'
      );
    }

    const updatedAvailability = resolveProductSalesAvailability(updated);
    const newValue = {
      name: updated.name,
      description: updated.description ?? null,
      category: updated.category,
      baseUnit: updated.baseUnit,
      displayUnit: updated.displayUnit,
      minimumQuantityBase: updated.minimumQuantityBase,
      quantityStepBase: updated.quantityStepBase,
      availableForSubscriptions: updatedAvailability.availableForSubscriptions,
      availableForPos: updatedAvailability.availableForPos,
    };

    await recordAuditLog({
      shopId,
      actorUserId,
      action: 'PRODUCT_UPDATED',
      entityType: 'Product',
      entityId: String(updated._id),
      metadata: {
        productCode: updated.productCode,
        previousValue,
        newValue,
        effectiveDate: getIstBusinessDateString(),
        changeReason: input.changeReason?.trim() || null,
      },
      session,
    });

    return {
      ...updated.toJSON(),
      ...updatedAvailability,
    };
  });
}

export async function updateProductStatus(
  shopId: Types.ObjectId | string,
  productId: string,
  actorUserId: Types.ObjectId | string,
  input: {
    status: ProductStatus;
    reason?: string;
    stopAffectedSubscriptions?: boolean;
    effectiveDate?: string;
  }
) {
  const todayIst = getIstBusinessDateString();
  const effectiveDate = input.effectiveDate?.trim() || todayIst;
  if (!isValidBusinessDateString(effectiveDate)) {
    throw new AppError(
      400,
      'INVALID_EFFECTIVE_DATE',
      'Effective date must be a valid YYYY-MM-DD business date.'
    );
  }
  if (effectiveDate < todayIst) {
    throw new AppError(
      400,
      'RETROACTIVE_STATUS_CHANGE_NOT_ALLOWED',
      'Product deactivation or subscription stop date cannot be in the past.'
    );
  }

  return runCapacityTransaction(async (session) => {
    const product = await ProductModel.findOne({ _id: productId, shopId }).session(
      session ?? null
    );
    if (!product) {
      throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found.');
    }

    if (product.status === input.status) {
      return {
        product: product.toJSON(),
        stoppedSubscriptionsCount: 0,
      };
    }

    if (input.status === PRODUCT_STATUS.INACTIVE) {
      const affectedSubscriptions = await CustomerSubscriptionModel.find({
        shopId,
        productId: product._id,
        status: {
          $in: [
            CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE,
            CUSTOMER_SUBSCRIPTION_STATUS.PAUSED,
          ],
        },
      }).session(session ?? null);

      if (affectedSubscriptions.length > 0 && !input.stopAffectedSubscriptions) {
        const activeCount = affectedSubscriptions.filter(
          (s) => s.status === CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE
        ).length;
        const pausedCount = affectedSubscriptions.filter(
          (s) => s.status === CUSTOMER_SUBSCRIPTION_STATUS.PAUSED
        ).length;
        throw new AppError(
          409,
          'PRODUCT_HAS_ACTIVE_SUBSCRIPTIONS',
          `This product has ${affectedSubscriptions.length} active or paused customer subscription(s). Confirm stopping affected subscriptions from an effective date before deactivating.`,
          {
            affectedSubscriptionsCount: affectedSubscriptions.length,
            activeCount,
            pausedCount,
          }
        );
      }

      let stoppedCount = 0;
      for (const sub of affectedSubscriptions) {
        const existingRevisions = await CustomerSubscriptionRevisionModel.find({
          shopId,
          subscriptionId: sub._id,
        })
          .sort({ revisionNumber: 1 })
          .session(session ?? null);

        const futureRevision = existingRevisions.find(
          (r) => r.effectiveFromDate > effectiveDate
        );
        if (futureRevision) {
          throw new AppError(
            409,
            'OVERLAPPING_SUBSCRIPTION_REVISION',
            `Subscription ${sub.subscriptionCode} has a scheduled revision on ${futureRevision.effectiveFromDate}. Choose an effective date on or after ${futureRevision.effectiveFromDate}.`
          );
        }

        const latestRev = existingRevisions[existingRevisions.length - 1];
        if (!latestRev) {
          throw new AppError(
            500,
            'SUBSCRIPTION_REVISION_MISSING',
            `Subscription ${sub.subscriptionCode} is missing revision history.`
          );
        }

        if (
          !latestRev.effectiveToDateExclusive ||
          latestRev.effectiveToDateExclusive > effectiveDate
        ) {
          latestRev.effectiveToDateExclusive = effectiveDate;
          await latestRev.save(session ? { session } : undefined);
        }

        const nextRevisionNumber = (latestRev.revisionNumber ?? 1) + 1;
        await CustomerSubscriptionRevisionModel.create(
          [
            {
              subscriptionId: sub._id,
              shopId,
              customerId: sub.customerId,
              productId: sub.productId,
              revisionNumber: nextRevisionNumber,
              effectiveFromDate: effectiveDate,
              effectiveToDateExclusive: null,
              lifecycleStatus: CUSTOMER_SUBSCRIPTION_STATUS.STOPPED,
              quantityBase: latestRev.quantityBase,
              frequency: latestRev.frequency,
              selectedWeekdays: latestRev.selectedWeekdays,
              intervalDays: latestRev.intervalDays ?? null,
              recurrenceAnchorDate: latestRev.recurrenceAnchorDate,
              deliveryShift: latestRev.deliveryShift,
              pricingMode: latestRev.pricingMode,
              fixedPricePaise: latestRev.fixedPricePaise ?? null,
              fixedPricingQuantityBase:
                latestRev.fixedPricingQuantityBase ?? null,
              notes: latestRev.notes ?? null,
              changeReason:
                input.reason?.trim() ||
                `Product ${product.productCode} deactivated`,
              createdBy: actorUserId,
            },
          ],
          session ? { session } : undefined
        );

        const previousSubStatus = sub.status;
        const updatedSub = await CustomerSubscriptionModel.findOneAndUpdate(
          { _id: sub._id, shopId, version: sub.version },
          {
            $set: {
              status: CUSTOMER_SUBSCRIPTION_STATUS.STOPPED,
              updatedBy: actorUserId,
            },
            $inc: { version: 1 },
          },
          { new: true, session: session ?? undefined }
        );
        if (!updatedSub) {
          throw new AppError(
            409,
            'SUBSCRIPTION_VERSION_CONFLICT',
            `Subscription ${sub.subscriptionCode} was modified concurrently. Please retry.`
          );
        }

        await recordAuditLog({
          shopId,
          actorUserId,
          action: 'SUBSCRIPTION_STOPPED',
          entityType: 'CustomerSubscription',
          entityId: String(sub._id),
          metadata: {
            subscriptionCode: sub.subscriptionCode,
            customerId: String(sub.customerId),
            productId: String(sub.productId),
            previousValue: { status: previousSubStatus },
            newValue: { status: CUSTOMER_SUBSCRIPTION_STATUS.STOPPED },
            effectiveDate,
            changeReason:
              input.reason?.trim() ||
              `Product ${product.productCode} deactivated`,
          },
          session,
        });

        stoppedCount += 1;
      }

      const now = new Date();
      const updatedProduct = await ProductModel.findOneAndUpdate(
        { _id: product._id, shopId, version: product.version },
        {
          $set: {
            status: PRODUCT_STATUS.INACTIVE,
            deactivatedAt: now,
            deactivatedBy: actorUserId,
            deactivationReason: input.reason?.trim() || null,
            updatedBy: actorUserId,
          },
          $inc: { version: 1 },
        },
        { new: true, session: session ?? undefined }
      );
      if (!updatedProduct) {
        throw new AppError(
          409,
          'PRODUCT_VERSION_CONFLICT',
          'Product was modified concurrently. Refresh and try again.'
        );
      }

      await recordAuditLog({
        shopId,
        actorUserId,
        action: 'PRODUCT_DEACTIVATED',
        entityType: 'Product',
        entityId: String(product._id),
        metadata: {
          productCode: product.productCode,
          previousValue: { status: PRODUCT_STATUS.ACTIVE },
          newValue: { status: PRODUCT_STATUS.INACTIVE },
          effectiveDate,
          changeReason: input.reason?.trim() || null,
          stoppedSubscriptionsCount: stoppedCount,
        },
        session,
      });

      return {
        product: updatedProduct.toJSON(),
        stoppedSubscriptionsCount: stoppedCount,
      };
    }

    // Reactivate product — NEVER auto-restart stopped subscriptions.
    const reactivatedProduct = await ProductModel.findOneAndUpdate(
      { _id: product._id, shopId, version: product.version },
      {
        $set: {
          status: PRODUCT_STATUS.ACTIVE,
          deactivatedAt: null,
          deactivatedBy: null,
          deactivationReason: null,
          updatedBy: actorUserId,
        },
        $inc: { version: 1 },
      },
      { new: true, session: session ?? undefined }
    );
    if (!reactivatedProduct) {
      throw new AppError(
        409,
        'PRODUCT_VERSION_CONFLICT',
        'Product was modified concurrently. Refresh and try again.'
      );
    }

    await recordAuditLog({
      shopId,
      actorUserId,
      action: 'PRODUCT_REACTIVATED',
      entityType: 'Product',
      entityId: String(product._id),
      metadata: {
        productCode: product.productCode,
        previousValue: { status: PRODUCT_STATUS.INACTIVE },
        newValue: { status: PRODUCT_STATUS.ACTIVE },
        effectiveDate: todayIst,
        changeReason: input.reason?.trim() || 'Product reactivated',
      },
      session,
    });

    return {
      product: reactivatedProduct.toJSON(),
      stoppedSubscriptionsCount: 0,
    };
  });
}
