import mongoose, { Schema, type Document, type Types } from 'mongoose';
import {
  CANCELLATION_SOURCES,
  DELIVERY_BILLING_LOCK_STATUS,
  DELIVERY_EXCEPTION_REASONS,
  DELIVERY_ITEM_SOURCE_TYPES,
  DELIVERY_ITEM_STATUS,
  DELIVERY_RATE_STATUS,
  FULFILMENT_MODES,
  MAX_PRODUCT_PRICE_PAISE,
  PICKUP_ITEM_STATUS,
  PRODUCT_BASE_UNITS,
  PRODUCT_DISPLAY_UNITS,
  SUBSCRIPTION_DELIVERY_SHIFTS,
  SUBSCRIPTION_PRICING_MODES,
  SUPPRESSION_EXCEPTION_TYPES,
  type CancellationSource,
  type DeliveryBillingLockStatus,
  type DeliveryExceptionReason,
  type DeliveryItemSourceType,
  type DeliveryItemStatus,
  type DeliveryRateStatus,
  type FulfilmentMode,
  type PickupItemStatus,
  type ProductBaseUnit,
  type ProductDisplayUnit,
  type SubscriptionDeliveryShift,
  type SubscriptionPricingMode,
  type SuppressionExceptionType,
} from '../constants/domain.ts';

export interface IDeliveryItem extends Document {
  _id: Types.ObjectId;
  shopId: Types.ObjectId;
  deliveryStopId: Types.ObjectId;
  customerId: Types.ObjectId;
  deliveryDate: string; // YYYY-MM-DD (Asia/Kolkata)
  deliveryShift: SubscriptionDeliveryShift;
  productId: Types.ObjectId;
  customerSubscriptionId?: Types.ObjectId | null;
  subscriptionRevisionId?: Types.ObjectId | null;
  productPriceId?: Types.ObjectId | null;
  sourceType: DeliveryItemSourceType;
  occurrenceKey: string;
  operationId?: string | null;
  productNameSnapshot: string;
  baseUnitSnapshot: ProductBaseUnit;
  displayUnitSnapshot: ProductDisplayUnit;
  scheduledQuantityBase: number;
  deliveredQuantityBase: number;
  extraQuantityBase: number;
  pricingModeSnapshot: SubscriptionPricingMode;
  pricePaiseSnapshot?: number | null;
  pricingQuantityBaseSnapshot: number;
  rateStatus: DeliveryRateStatus;
  estimatedAmountPaise?: number | null;
  actualAmountPaise: number;
  fulfilmentMode: FulfilmentMode;
  status: DeliveryItemStatus;
  pickupStatus?: PickupItemStatus | null;
  previousPickupStatus?: PickupItemStatus | null;
  exceptionCode?: DeliveryExceptionReason | null;
  completionReason?: string | null;
  notes?: string | null;
  version: number;
  deliveredAt?: Date | null;
  deliveredBy?: Types.ObjectId | null;
  collectedAt?: Date | null;
  collectedBy?: Types.ObjectId | null;
  // Backward-compatible Phase 6 billing lock fields
  billingLockStatus: DeliveryBillingLockStatus;
  lockedInvoiceId?: Types.ObjectId | null;
  lockedAt?: Date | null;
  lockedBy?: Types.ObjectId | null;
  // Phase 5 exception & cancellation provenance fields
  plannedExceptionId?: Types.ObjectId | null;
  quantityOverrideExceptionId?: Types.ObjectId | null;
  regularScheduledQuantityBase?: number | null;
  cancellationSource?: CancellationSource | null;
  cancelledByExceptionId?: Types.ObjectId | null;
  cancelledByExceptionType?: SuppressionExceptionType | null;
  createdBy: Types.ObjectId;
  updatedBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const deliveryItemSchema = new Schema<IDeliveryItem>(
  {
    shopId: {
      type: Schema.Types.ObjectId,
      ref: 'Shop',
      required: true,
    },
    deliveryStopId: {
      type: Schema.Types.ObjectId,
      ref: 'DeliveryStop',
      required: true,
    },
    customerId: {
      type: Schema.Types.ObjectId,
      ref: 'Customer',
      required: true,
    },
    deliveryDate: {
      type: String,
      required: true,
      trim: true,
    },
    deliveryShift: {
      type: String,
      enum: Object.values(SUBSCRIPTION_DELIVERY_SHIFTS),
      required: true,
    },
    productId: {
      type: Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    customerSubscriptionId: {
      type: Schema.Types.ObjectId,
      ref: 'CustomerSubscription',
      default: null,
    },
    subscriptionRevisionId: {
      type: Schema.Types.ObjectId,
      ref: 'CustomerSubscriptionRevision',
      default: null,
    },
    productPriceId: {
      type: Schema.Types.ObjectId,
      ref: 'ProductPrice',
      default: null,
    },
    sourceType: {
      type: String,
      enum: Object.values(DELIVERY_ITEM_SOURCE_TYPES),
      required: true,
    },
    occurrenceKey: {
      type: String,
      required: true,
      trim: true,
    },
    operationId: {
      type: String,
      default: null,
      trim: true,
    },
    productNameSnapshot: {
      type: String,
      required: true,
      trim: true,
    },
    baseUnitSnapshot: {
      type: String,
      enum: Object.values(PRODUCT_BASE_UNITS),
      required: true,
    },
    displayUnitSnapshot: {
      type: String,
      enum: Object.values(PRODUCT_DISPLAY_UNITS),
      required: true,
    },
    scheduledQuantityBase: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'scheduledQuantityBase must be an integer.',
      },
    },
    deliveredQuantityBase: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'deliveredQuantityBase must be an integer.',
      },
    },
    extraQuantityBase: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'extraQuantityBase must be an integer.',
      },
    },
    pricingModeSnapshot: {
      type: String,
      enum: Object.values(SUBSCRIPTION_PRICING_MODES),
      default: SUBSCRIPTION_PRICING_MODES.STANDARD_RATE,
      required: true,
    },
    pricePaiseSnapshot: {
      type: Number,
      default: null,
      min: 1,
      max: MAX_PRODUCT_PRICE_PAISE,
      validate: {
        validator: (v: unknown) =>
          v === null || v === undefined || Number.isInteger(v),
        message: 'pricePaiseSnapshot must be an integer.',
      },
    },
    pricingQuantityBaseSnapshot: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: 'pricingQuantityBaseSnapshot must be an integer.',
      },
    },
    rateStatus: {
      type: String,
      enum: Object.values(DELIVERY_RATE_STATUS),
      default: DELIVERY_RATE_STATUS.RESOLVED,
      required: true,
    },
    estimatedAmountPaise: {
      type: Number,
      default: null,
      min: 0,
      validate: {
        validator: (v: unknown) =>
          v === null || v === undefined || Number.isInteger(v),
        message: 'estimatedAmountPaise must be an integer.',
      },
    },
    actualAmountPaise: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'actualAmountPaise must be an integer.',
      },
    },
    fulfilmentMode: {
      type: String,
      enum: Object.values(FULFILMENT_MODES),
      default: FULFILMENT_MODES.HOME_DELIVERY,
      required: true,
    },
    status: {
      type: String,
      enum: Object.values(DELIVERY_ITEM_STATUS),
      default: DELIVERY_ITEM_STATUS.PENDING,
      required: true,
    },
    pickupStatus: {
      type: String,
      enum: [...Object.values(PICKUP_ITEM_STATUS), null],
      default: null,
    },
    previousPickupStatus: {
      type: String,
      enum: [...Object.values(PICKUP_ITEM_STATUS), null],
      default: null,
    },
    exceptionCode: {
      type: String,
      enum: [...DELIVERY_EXCEPTION_REASONS],
      default: null,
    },
    completionReason: {
      type: String,
      default: null,
      trim: true,
      maxlength: 240,
    },
    notes: {
      type: String,
      default: null,
      trim: true,
      maxlength: 300,
    },
    version: {
      type: Number,
      required: true,
      default: 1,
      min: 1,
    },
    deliveredAt: {
      type: Date,
      default: null,
    },
    deliveredBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    collectedAt: {
      type: Date,
      default: null,
    },
    collectedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    billingLockStatus: {
      type: String,
      enum: Object.values(DELIVERY_BILLING_LOCK_STATUS),
      default: DELIVERY_BILLING_LOCK_STATUS.UNLOCKED,
      required: true,
    },
    lockedInvoiceId: {
      type: Schema.Types.ObjectId,
      default: null,
    },
    lockedAt: {
      type: Date,
      default: null,
    },
    lockedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    plannedExceptionId: {
      type: Schema.Types.ObjectId,
      ref: 'CustomerDeliveryException',
      default: null,
    },
    quantityOverrideExceptionId: {
      type: Schema.Types.ObjectId,
      ref: 'CustomerDeliveryException',
      default: null,
    },
    regularScheduledQuantityBase: {
      type: Number,
      default: null,
      min: 1,
      validate: {
        validator: (v: unknown) =>
          v === null || v === undefined || Number.isInteger(v),
        message: 'regularScheduledQuantityBase must be an integer.',
      },
    },
    cancellationSource: {
      type: String,
      enum: [...Object.values(CANCELLATION_SOURCES), null],
      default: null,
    },
    cancelledByExceptionId: {
      type: Schema.Types.ObjectId,
      default: null,
    },
    cancelledByExceptionType: {
      type: String,
      enum: [...Object.values(SUPPRESSION_EXCEPTION_TYPES), null],
      default: null,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

deliveryItemSchema.index({ shopId: 1, occurrenceKey: 1 }, { unique: true });
deliveryItemSchema.index({ shopId: 1, deliveryStopId: 1 });
deliveryItemSchema.index({ shopId: 1, customerId: 1, deliveryDate: 1 });
deliveryItemSchema.index({ shopId: 1, status: 1, deliveryDate: 1 });
deliveryItemSchema.index({ shopId: 1, deliveryDate: 1, deliveryShift: 1 });
deliveryItemSchema.index({
  shopId: 1,
  deliveryDate: 1,
  cancelledByExceptionId: 1,
});
deliveryItemSchema.index({
  shopId: 1,
  fulfilmentMode: 1,
  deliveryDate: 1,
  deliveryShift: 1,
});

export const DeliveryItemModel =
  (mongoose.models.DeliveryItem as mongoose.Model<IDeliveryItem>) ||
  mongoose.model<IDeliveryItem>('DeliveryItem', deliveryItemSchema);
