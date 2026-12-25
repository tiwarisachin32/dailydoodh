import mongoose, { type Types } from 'mongoose';
import {
  DELIVERY_BILLING_LOCK_STATUS,
  MAX_PRODUCT_PRICE_PAISE,
  PRODUCT_PRICE_STATUS,
} from '../constants/domain.ts';
import { DeliveryItemModel } from '../models/DeliveryItem.ts';
import { ProductModel } from '../models/Product.ts';
import { ProductPriceModel } from '../models/ProductPrice.ts';
import {
  getIstBusinessDateString,
  isValidBusinessDateString,
} from '../utils/dateTime.ts';
import { AppError } from '../utils/errors.ts';
import { resolveEffectiveProductPrice } from '../utils/scheduleMath.ts';
import { recordAuditLog } from './auditService.ts';
import {
  BUSINESS_NOTIFICATION_EVENTS,
  emitCommittedBusinessEvent,
} from './notificationEventService.ts';
import { runCapacityTransaction } from './shopCounterService.ts';

function classifyPricePeriod(
  price: {
    status: string;
    effectiveFromDate: string;
    effectiveToDateExclusive?: string | null;
  },
  todayIst: string
): 'CURRENT' | 'SCHEDULED' | 'HISTORICAL' | 'CANCELLED' {
  if (price.status === PRODUCT_PRICE_STATUS.CANCELLED) {
    return 'CANCELLED';
  }
  if (price.effectiveFromDate > todayIst) {
    return 'SCHEDULED';
  }
  if (
    price.effectiveToDateExclusive &&
    price.effectiveToDateExclusive <= todayIst
  ) {
    return 'HISTORICAL';
  }
  return 'CURRENT';
}

export async function listProductPrices(
  shopId: Types.ObjectId | string,
  productId: string
) {
  const product = await ProductModel.findOne({ _id: productId, shopId }).lean();
  if (!product) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found.');
  }

  const prices = await ProductPriceModel.find({
    shopId,
    productId: product._id,
  })
    .sort({ effectiveFromDate: -1, createdAt: -1 })
    .lean();

  const todayIst = getIstBusinessDateString();
  const activePrices = prices.filter(
    (p) => p.status === PRODUCT_PRICE_STATUS.ACTIVE
  );
  const currentRate = resolveEffectiveProductPrice(activePrices, todayIst);

  return {
    product,
    todayIst,
    currentRate,
    items: prices.map((p) => ({
      ...p,
      periodCategory: classifyPricePeriod(p, todayIst),
      canCancel:
        p.status === PRODUCT_PRICE_STATUS.ACTIVE &&
        p.effectiveFromDate > todayIst,
    })),
  };
}

export async function createProductPrice(
  shopId: Types.ObjectId | string,
  productId: string,
  actorUserId: Types.ObjectId | string,
  input: {
    pricePaise: number;
    effectiveFromDate?: string;
    effectiveToDateExclusive?: string | null;
    changeReason?: string;
    expectedProductVersion?: number;
  }
) {
  if (
    !Number.isSafeInteger(input.pricePaise) ||
    input.pricePaise < 1 ||
    input.pricePaise > MAX_PRODUCT_PRICE_PAISE
  ) {
    throw new AppError(
      400,
      'INVALID_PRICE_PAISE',
      'Product rate must be a positive whole integer in paise.'
    );
  }

  const todayIst = getIstBusinessDateString();
  const effectiveFromDate = input.effectiveFromDate?.trim() || todayIst;
  const effectiveToDateExclusive = input.effectiveToDateExclusive?.trim() || null;

  if (!isValidBusinessDateString(effectiveFromDate)) {
    throw new AppError(
      400,
      'INVALID_EFFECTIVE_DATE',
      'Effective start date must be a valid YYYY-MM-DD business date.'
    );
  }
  if (effectiveFromDate < todayIst) {
    throw new AppError(
      400,
      'RETROACTIVE_PRICE_NOT_ALLOWED',
      'Historical rates cannot be modified or inserted retroactively. Choose today or a future date.'
    );
  }
  if (effectiveToDateExclusive !== null) {
    if (!isValidBusinessDateString(effectiveToDateExclusive)) {
      throw new AppError(
        400,
        'INVALID_EFFECTIVE_END_DATE',
        'Effective end date must be a valid YYYY-MM-DD business date.'
      );
    }
    if (effectiveToDateExclusive <= effectiveFromDate) {
      throw new AppError(
        400,
        'INVALID_PRICE_DATE_RANGE',
        'Exclusive end date must be strictly after the effective start date.'
      );
    }
  }

  return runCapacityTransaction(async (session) => {
    const product = await ProductModel.findOne({ _id: productId, shopId }).session(
      session ?? null
    );
    if (!product) {
      throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found.');
    }

    if (
      input.expectedProductVersion !== undefined &&
      product.version !== input.expectedProductVersion
    ) {
      throw new AppError(
        409,
        'PRODUCT_VERSION_CONFLICT',
        'Product rate card was updated concurrently. Refresh and try again.'
      );
    }

    // Serialize all concurrent price mutations on this product via version CAS write lock
    const lockedProduct = await ProductModel.findOneAndUpdate(
      { _id: product._id, shopId, version: product.version },
      {
        $inc: { version: 1 },
        $set: { updatedBy: actorUserId },
      },
      { new: true, session: session ?? undefined }
    );
    if (!lockedProduct) {
      throw new AppError(
        409,
        'PRODUCT_PRICE_CONCURRENCY_CONFLICT',
        'Another price update is already in progress for this product. Please retry.'
      );
    }

    const lockedDeliveriesCount = await DeliveryItemModel.countDocuments({
      shopId,
      productId: product._id,
      billingLockStatus: DELIVERY_BILLING_LOCK_STATUS.LOCKED,
      deliveryDate: { $gte: effectiveFromDate },
      pricingModeSnapshot: 'STANDARD_RATE',
    }).session(session ?? null);
    if (lockedDeliveriesCount > 0) {
      throw new AppError(
        409,
        'PRODUCT_HAS_LOCKED_BILLED_DELIVERIES',
        'Cannot change rates for dates that already contain billed/locked deliveries.'
      );
    }

    const activePrices = await ProductPriceModel.find({
      shopId,
      productId: product._id,
      status: PRODUCT_PRICE_STATUS.ACTIVE,
    })
      .sort({ effectiveFromDate: 1 })
      .session(session ?? null);

    let priceToAutoClose: (typeof activePrices)[number] | null = null;

    for (const existing of activePrices) {
      if (existing.effectiveFromDate === effectiveFromDate) {
        throw new AppError(
          409,
          'OVERLAPPING_PRODUCT_PRICE',
          `An active rate already starts on ${effectiveFromDate}. Cancel a future scheduled rate first or choose another date.`
        );
      }

      if (existing.effectiveFromDate > effectiveFromDate) {
        if (
          effectiveToDateExclusive === null ||
          effectiveToDateExclusive > existing.effectiveFromDate
        ) {
          throw new AppError(
            409,
            'OVERLAPPING_PRODUCT_PRICE',
            `This rate period overlaps an existing rate starting on ${existing.effectiveFromDate}.`
          );
        }
        continue;
      }

      // existing.effectiveFromDate < effectiveFromDate
      if (!existing.effectiveToDateExclusive) {
        priceToAutoClose = existing;
      } else if (existing.effectiveToDateExclusive > effectiveFromDate) {
        throw new AppError(
          409,
          'OVERLAPPING_PRODUCT_PRICE',
          `This rate overlaps an existing bounded rate (${existing.effectiveFromDate} to ${existing.effectiveToDateExclusive}).`
        );
      }
    }

    const previousEnd = priceToAutoClose
      ? priceToAutoClose.effectiveToDateExclusive ?? null
      : null;

    if (priceToAutoClose) {
      priceToAutoClose.effectiveToDateExclusive = effectiveFromDate;
      await priceToAutoClose.save(session ? { session } : undefined);
    }

    const createdPrices = await ProductPriceModel.create(
      [
        {
          shopId,
          productId: product._id,
          pricePaise: input.pricePaise,
          pricingQuantityBase: product.pricingQuantityBase,
          effectiveFromDate,
          effectiveToDateExclusive,
          status: PRODUCT_PRICE_STATUS.ACTIVE,
          changeReason: input.changeReason?.trim() || null,
          createdBy: actorUserId,
        },
      ],
      session ? { session } : undefined
    );
    const createdPrice = Array.isArray(createdPrices)
      ? createdPrices[0]
      : createdPrices;

    await recordAuditLog({
      shopId,
      actorUserId,
      action: 'PRODUCT_PRICE_CREATED',
      entityType: 'Product',
      entityId: String(product._id),
      metadata: {
        productCode: product.productCode,
        priceId: String(createdPrice._id),
        previousValue: priceToAutoClose
          ? {
              priceId: String(priceToAutoClose._id),
              pricePaise: priceToAutoClose.pricePaise,
              effectiveFromDate: priceToAutoClose.effectiveFromDate,
              effectiveToDateExclusive: previousEnd,
            }
          : null,
        newValue: {
          pricePaise: createdPrice.pricePaise,
          pricingQuantityBase: createdPrice.pricingQuantityBase,
          effectiveFromDate: createdPrice.effectiveFromDate,
          effectiveToDateExclusive: createdPrice.effectiveToDateExclusive ?? null,
        },
        effectiveDate: effectiveFromDate,
        changeReason: createdPrice.changeReason,
      },
      session,
    });

    return {
      price: createdPrice.toJSON(),
      productVersion: lockedProduct.version,
      _notifyProductName: product.name,
    };
  }).then((res) => {
    const { _notifyProductName, ...publicResult } = res as typeof res & {
      _notifyProductName?: string;
    };
    const p = publicResult.price as {
      _id?: unknown;
      productId?: unknown;
      pricePaise?: number;
      effectiveFromDate?: string;
    };
    if (p?._id && p?.productId) {
      void emitCommittedBusinessEvent({
        eventId: `price_chg:${String(p._id)}`,
        eventType: BUSINESS_NOTIFICATION_EVENTS.PRODUCT_PRICE_CHANGED,
        shopId: String(shopId),
        payload: {
          priceId: String(p._id),
          productId: String(p.productId),
          productName: _notifyProductName ?? 'Product',
          pricePerUnitPaise: p.pricePaise ?? 0,
          effectiveFromDate: p.effectiveFromDate ?? '',
        },
      });
    }
    return publicResult;
  });
}

export async function cancelFutureProductPrice(
  shopId: Types.ObjectId | string,
  productId: string,
  priceId: string,
  actorUserId: Types.ObjectId | string,
  input: { reason?: string }
) {
  const todayIst = getIstBusinessDateString();

  return runCapacityTransaction(async (session) => {
    const product = await ProductModel.findOne({ _id: productId, shopId }).session(
      session ?? null
    );
    if (!product) {
      throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found.');
    }

    const lockedProduct = await ProductModel.findOneAndUpdate(
      { _id: product._id, shopId, version: product.version },
      {
        $inc: { version: 1 },
        $set: { updatedBy: actorUserId },
      },
      { new: true, session: session ?? undefined }
    );
    if (!lockedProduct) {
      throw new AppError(
        409,
        'PRODUCT_PRICE_CONCURRENCY_CONFLICT',
        'Product rate card was modified concurrently. Please retry.'
      );
    }

    const targetPrice = await ProductPriceModel.findOne({
      _id: priceId,
      shopId,
      productId: product._id,
    }).session(session ?? null);
    if (!targetPrice) {
      throw new AppError(404, 'PRODUCT_PRICE_NOT_FOUND', 'Product price record not found.');
    }

    if (targetPrice.status === PRODUCT_PRICE_STATUS.CANCELLED) {
      throw new AppError(
        400,
        'PRICE_ALREADY_CANCELLED',
        'This scheduled rate has already been cancelled.'
      );
    }

    if (targetPrice.effectiveFromDate <= todayIst) {
      throw new AppError(
        400,
        'CANNOT_CANCEL_EFFECTIVE_PRICE',
        'Current or historical product prices cannot be cancelled once their effective date has started.'
      );
    }

    const previousValue = {
      priceId: String(targetPrice._id),
      pricePaise: targetPrice.pricePaise,
      effectiveFromDate: targetPrice.effectiveFromDate,
      effectiveToDateExclusive: targetPrice.effectiveToDateExclusive ?? null,
      status: targetPrice.status,
    };

    targetPrice.status = PRODUCT_PRICE_STATUS.CANCELLED;
    targetPrice.cancelledAt = new Date();
    targetPrice.cancelledBy = new mongoose.Types.ObjectId(
      String(actorUserId)
    );
    targetPrice.cancellationReason =
      input.reason?.trim() || 'Scheduled rate cancelled before effective date';
    await targetPrice.save(session ? { session } : undefined);

    // If an immediately preceding active price was auto-closed on targetPrice.effectiveFromDate,
    // extend it to the next active rate's effectiveFromDate (or null if none) so there is no gap.
    const remainingActive = await ProductPriceModel.find({
      shopId,
      productId: product._id,
      status: PRODUCT_PRICE_STATUS.ACTIVE,
    })
      .sort({ effectiveFromDate: 1 })
      .session(session ?? null);

    const precedingClosed = remainingActive.find(
      (p) => p.effectiveToDateExclusive === targetPrice.effectiveFromDate
    );
    if (precedingClosed) {
      const nextAfterTarget = remainingActive.find(
        (p) => p.effectiveFromDate > targetPrice.effectiveFromDate
      );
      precedingClosed.effectiveToDateExclusive = nextAfterTarget
        ? nextAfterTarget.effectiveFromDate
        : null;
      await precedingClosed.save(session ? { session } : undefined);
    }

    await recordAuditLog({
      shopId,
      actorUserId,
      action: 'PRODUCT_PRICE_CANCELLED',
      entityType: 'Product',
      entityId: String(product._id),
      metadata: {
        productCode: product.productCode,
        priceId: String(targetPrice._id),
        previousValue,
        newValue: {
          status: PRODUCT_PRICE_STATUS.CANCELLED,
        },
        effectiveDate: targetPrice.effectiveFromDate,
        changeReason: targetPrice.cancellationReason,
      },
      session,
    });

    return {
      price: targetPrice.toJSON(),
      productVersion: lockedProduct.version,
    };
  });
}
