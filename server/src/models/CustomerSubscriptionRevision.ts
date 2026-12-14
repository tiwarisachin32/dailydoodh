import mongoose, { Schema, type Document, type Types } from 'mongoose';
import {
  CUSTOMER_SUBSCRIPTION_STATUS,
  MAX_PRODUCT_PRICE_PAISE,
  SUBSCRIPTION_DELIVERY_SHIFTS,
  SUBSCRIPTION_FREQUENCIES,
  SUBSCRIPTION_FULFILMENT_MODES,
  SUBSCRIPTION_PRICING_MODES,
  WEEKDAYS,
  type CustomerSubscriptionStatus,
  type SubscriptionDeliveryShift,
  type SubscriptionFrequency,
  type SubscriptionFulfilmentMode,
  type SubscriptionPricingMode,
  type WeekdayName,
} from '../constants/domain.ts';
import type { HybridFulfilmentSchedule } from '../utils/fulfilmentResolver.ts';

export interface ICustomerSubscriptionRevision extends Document {
  _id: Types.ObjectId;
  subscriptionId: Types.ObjectId;
  shopId: Types.ObjectId;
  customerId: Types.ObjectId;
  productId: Types.ObjectId;
  revisionNumber: number;
  effectiveFromDate: string; // Inclusive YYYY-MM-DD (Asia/Kolkata)
  effectiveToDateExclusive?: string | null; // Exclusive YYYY-MM-DD
  lifecycleStatus: CustomerSubscriptionStatus;
  quantityBase: number;
  frequency: SubscriptionFrequency;
  selectedWeekdays: WeekdayName[];
  intervalDays?: number | null;
  recurrenceAnchorDate: string; // YYYY-MM-DD (Asia/Kolkata)
  deliveryShift: SubscriptionDeliveryShift;
  fulfilmentMode: SubscriptionFulfilmentMode;
  hybridFulfilmentSchedule?: HybridFulfilmentSchedule | null;
  pricingMode: SubscriptionPricingMode;
  fixedPricePaise?: number | null;
  fixedPricingQuantityBase?: number | null;
  notes?: string | null;
  changeReason?: string | null;
  createdBy: Types.ObjectId;
  createdAt: Date;
}

const customerSubscriptionRevisionSchema =
  new Schema<ICustomerSubscriptionRevision>(
    {
      subscriptionId: {
        type: Schema.Types.ObjectId,
        ref: 'CustomerSubscription',
        required: true,
      },
      shopId: {
        type: Schema.Types.ObjectId,
        ref: 'Shop',
        required: true,
      },
      customerId: {
        type: Schema.Types.ObjectId,
        ref: 'Customer',
        required: true,
      },
      productId: {
        type: Schema.Types.ObjectId,
        ref: 'Product',
        required: true,
      },
      revisionNumber: {
        type: Number,
        required: true,
        min: 1,
        validate: {
          validator: Number.isInteger,
          message: 'revisionNumber must be a positive integer.',
        },
      },
      effectiveFromDate: {
        type: String,
        required: true,
        trim: true,
      },
      effectiveToDateExclusive: {
        type: String,
        required: false,
        trim: true,
        default: null,
      },
      lifecycleStatus: {
        type: String,
        enum: Object.values(CUSTOMER_SUBSCRIPTION_STATUS),
        default: CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE,
        required: true,
      },
      quantityBase: {
        type: Number,
        required: true,
        min: 1,
        validate: {
          validator: Number.isInteger,
          message: 'quantityBase must be a positive integer.',
        },
      },
      frequency: {
        type: String,
        enum: Object.values(SUBSCRIPTION_FREQUENCIES),
        required: true,
      },
      selectedWeekdays: {
        type: [String],
        enum: [...WEEKDAYS],
        default: [],
      },
      intervalDays: {
        type: Number,
        required: false,
        min: 1,
        max: 365,
        default: null,
      },
      recurrenceAnchorDate: {
        type: String,
        required: true,
        trim: true,
      },
      deliveryShift: {
        type: String,
        enum: Object.values(SUBSCRIPTION_DELIVERY_SHIFTS),
        required: true,
      },
      fulfilmentMode: {
        type: String,
        enum: Object.values(SUBSCRIPTION_FULFILMENT_MODES),
        default: SUBSCRIPTION_FULFILMENT_MODES.HOME_DELIVERY,
        required: true,
      },
      hybridFulfilmentSchedule: {
        type: Schema.Types.Mixed,
        required: false,
        default: undefined,
      },
      pricingMode: {
        type: String,
        enum: Object.values(SUBSCRIPTION_PRICING_MODES),
        default: SUBSCRIPTION_PRICING_MODES.STANDARD_RATE,
        required: true,
      },
      fixedPricePaise: {
        type: Number,
        required: false,
        min: 1,
        max: MAX_PRODUCT_PRICE_PAISE,
        default: null,
        validate: {
          validator: (v: unknown) =>
            v === null || v === undefined || Number.isInteger(v),
          message: 'fixedPricePaise must be an integer.',
        },
      },
      fixedPricingQuantityBase: {
        type: Number,
        required: false,
        min: 1,
        default: null,
        validate: {
          validator: (v: unknown) =>
            v === null || v === undefined || Number.isInteger(v),
          message: 'fixedPricingQuantityBase must be an integer.',
        },
      },
      notes: {
        type: String,
        required: false,
        trim: true,
        maxlength: 500,
        default: null,
      },
      changeReason: {
        type: String,
        required: false,
        trim: true,
        maxlength: 240,
        default: null,
      },
      createdBy: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true,
      },
    },
    {
      timestamps: { createdAt: true, updatedAt: false },
      toJSON: {
        transform(_doc, ret: Record<string, unknown>) {
          delete ret.__v;
          return ret;
        },
      },
    }
  );

customerSubscriptionRevisionSchema.index({
  shopId: 1,
  subscriptionId: 1,
  effectiveFromDate: 1,
});
customerSubscriptionRevisionSchema.index({
  shopId: 1,
  subscriptionId: 1,
  effectiveToDateExclusive: 1,
});
customerSubscriptionRevisionSchema.index({
  shopId: 1,
  customerId: 1,
  effectiveFromDate: 1,
  effectiveToDateExclusive: 1,
});

export const CustomerSubscriptionRevisionModel =
  (mongoose.models
    .CustomerSubscriptionRevision as mongoose.Model<ICustomerSubscriptionRevision>) ||
  mongoose.model<ICustomerSubscriptionRevision>(
    'CustomerSubscriptionRevision',
    customerSubscriptionRevisionSchema
  );
