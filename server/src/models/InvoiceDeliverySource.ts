import mongoose, { Schema, type Document, type Types } from 'mongoose';
import {
  DELIVERY_ITEM_SOURCE_TYPES,
  FULFILMENT_MODES,
  INVOICE_DELIVERY_SOURCE_STATUS,
  PICKUP_ITEM_STATUS,
  SUBSCRIPTION_DELIVERY_SHIFTS,
  SUBSCRIPTION_PRICING_MODES,
  type DeliveryItemSourceType,
  type FulfilmentMode,
  type InvoiceDeliverySourceStatus,
  type PickupItemStatus,
  type SubscriptionDeliveryShift,
  type SubscriptionPricingMode,
} from '../constants/domain.ts';

export interface IInvoiceDeliverySource extends Document {
  _id: Types.ObjectId;
  shopId: Types.ObjectId;
  invoiceId: Types.ObjectId;
  invoiceLineId?: Types.ObjectId | null;
  billingPeriodId: Types.ObjectId;
  customerId: Types.ObjectId;
  deliveryItemId: Types.ObjectId;
  deliveryStopId: Types.ObjectId;
  deliveryDate: string; // YYYY-MM-DD
  deliveryShift: SubscriptionDeliveryShift;
  sourceType: DeliveryItemSourceType;
  fulfilmentMode?: FulfilmentMode;
  pickupStatusSnapshot?: PickupItemStatus | null;
  extraQuantityBase?: number;
  productId: Types.ObjectId;
  deliveredQuantityBase: number;
  ratePaise: number;
  pricingQuantityBase: number;
  pricingModeSnapshot: SubscriptionPricingMode;
  actualAmountPaise: number;
  sourceStatus: InvoiceDeliverySourceStatus;
  createdAt: Date;
  updatedAt: Date;
}

const invoiceDeliverySourceSchema = new Schema<IInvoiceDeliverySource>(
  {
    shopId: {
      type: Schema.Types.ObjectId,
      ref: 'Shop',
      required: true,
    },
    invoiceId: {
      type: Schema.Types.ObjectId,
      ref: 'Invoice',
      required: true,
    },
    invoiceLineId: {
      type: Schema.Types.ObjectId,
      ref: 'InvoiceLine',
      default: null,
    },
    billingPeriodId: {
      type: Schema.Types.ObjectId,
      ref: 'BillingPeriod',
      required: true,
    },
    customerId: {
      type: Schema.Types.ObjectId,
      ref: 'Customer',
      required: true,
    },
    deliveryItemId: {
      type: Schema.Types.ObjectId,
      ref: 'DeliveryItem',
      required: true,
    },
    deliveryStopId: {
      type: Schema.Types.ObjectId,
      ref: 'DeliveryStop',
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
    sourceType: {
      type: String,
      enum: Object.values(DELIVERY_ITEM_SOURCE_TYPES),
      required: true,
    },
    fulfilmentMode: {
      type: String,
      enum: Object.values(FULFILMENT_MODES),
      default: FULFILMENT_MODES.HOME_DELIVERY,
    },
    pickupStatusSnapshot: {
      type: String,
      enum: [...Object.values(PICKUP_ITEM_STATUS), null],
      default: undefined,
    },
    extraQuantityBase: {
      type: Number,
      default: undefined,
      min: 0,
      validate: {
        validator: (v: unknown) => v === undefined || Number.isInteger(v),
        message: 'extraQuantityBase must be an integer.',
      },
    },
    productId: {
      type: Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    deliveredQuantityBase: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: 'deliveredQuantityBase must be an integer.',
      },
    },
    ratePaise: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: 'ratePaise must be an integer.',
      },
    },
    pricingQuantityBase: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: 'pricingQuantityBase must be an integer.',
      },
    },
    pricingModeSnapshot: {
      type: String,
      enum: Object.values(SUBSCRIPTION_PRICING_MODES),
      required: true,
    },
    actualAmountPaise: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'actualAmountPaise must be an integer.',
      },
    },
    sourceStatus: {
      type: String,
      enum: Object.values(INVOICE_DELIVERY_SOURCE_STATUS),
      default: INVOICE_DELIVERY_SOURCE_STATUS.ACTIVE,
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

invoiceDeliverySourceSchema.index(
  { shopId: 1, deliveryItemId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      sourceStatus: INVOICE_DELIVERY_SOURCE_STATUS.ACTIVE,
    },
  }
);
invoiceDeliverySourceSchema.index({ shopId: 1, invoiceId: 1, deliveryDate: 1 });
invoiceDeliverySourceSchema.index({ shopId: 1, customerId: 1, deliveryDate: 1 });

export const InvoiceDeliverySourceModel =
  (mongoose.models.InvoiceDeliverySource as mongoose.Model<IInvoiceDeliverySource>) ||
  mongoose.model<IInvoiceDeliverySource>(
    'InvoiceDeliverySource',
    invoiceDeliverySourceSchema
  );
