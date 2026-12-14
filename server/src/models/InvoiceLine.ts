import mongoose, { Schema, type Document, type Types } from 'mongoose';
import {
  FULFILMENT_MODES,
  INVOICE_LINE_TYPES,
  PRODUCT_BASE_UNITS,
  PRODUCT_DISPLAY_UNITS,
  SUBSCRIPTION_PRICING_MODES,
  type FulfilmentMode,
  type InvoiceLineType,
  type ProductBaseUnit,
  type ProductDisplayUnit,
  type SubscriptionPricingMode,
} from '../constants/domain.ts';

export interface IInvoiceLine extends Document {
  _id: Types.ObjectId;
  shopId: Types.ObjectId;
  invoiceId: Types.ObjectId;
  lineType: InvoiceLineType;
  fulfilmentMode?: FulfilmentMode;
  productId?: Types.ObjectId | null;
  productNameSnapshot?: string | null;
  productCodeSnapshot?: string | null;
  baseUnit?: ProductBaseUnit | null;
  displayUnit?: ProductDisplayUnit | null;
  quantityBase?: number | null;
  ratePaise?: number | null;
  pricingQuantityBase?: number | null;
  pricingModeSnapshot?: SubscriptionPricingMode | null;
  lineAmountPaise: number;
  deliveredOccurrenceCount: number;
  description: string;
  createdAt: Date;
  updatedAt: Date;
}

const invoiceLineSchema = new Schema<IInvoiceLine>(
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
    lineType: {
      type: String,
      enum: Object.values(INVOICE_LINE_TYPES),
      required: true,
    },
    fulfilmentMode: {
      type: String,
      enum: Object.values(FULFILMENT_MODES),
      default: undefined,
    },
    productId: {
      type: Schema.Types.ObjectId,
      ref: 'Product',
      default: null,
    },
    productNameSnapshot: {
      type: String,
      trim: true,
      default: null,
    },
    productCodeSnapshot: {
      type: String,
      trim: true,
      default: null,
    },
    baseUnit: {
      type: String,
      enum: [...Object.values(PRODUCT_BASE_UNITS), null],
      default: null,
    },
    displayUnit: {
      type: String,
      enum: [...Object.values(PRODUCT_DISPLAY_UNITS), null],
      default: null,
    },
    quantityBase: {
      type: Number,
      default: null,
      min: 0,
    },
    ratePaise: {
      type: Number,
      default: null,
      min: 0,
    },
    pricingQuantityBase: {
      type: Number,
      default: null,
      min: 1,
    },
    pricingModeSnapshot: {
      type: String,
      enum: [...Object.values(SUBSCRIPTION_PRICING_MODES), null],
      default: null,
    },
    lineAmountPaise: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'lineAmountPaise must be an integer.',
      },
    },
    deliveredOccurrenceCount: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 240,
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

invoiceLineSchema.index({ shopId: 1, invoiceId: 1 });

export const InvoiceLineModel =
  (mongoose.models.InvoiceLine as mongoose.Model<IInvoiceLine>) ||
  mongoose.model<IInvoiceLine>('InvoiceLine', invoiceLineSchema);
