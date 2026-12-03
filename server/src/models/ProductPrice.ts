import mongoose, { Schema, type Document, type Types } from 'mongoose';
import {
  MAX_PRODUCT_PRICE_PAISE,
  PRODUCT_PRICE_STATUS,
  type ProductPriceStatus,
} from '../constants/domain.ts';

export interface IProductPrice extends Document {
  _id: Types.ObjectId;
  shopId: Types.ObjectId;
  productId: Types.ObjectId;
  pricePaise: number;
  pricingQuantityBase: number;
  effectiveFromDate: string; // Inclusive YYYY-MM-DD (Asia/Kolkata)
  effectiveToDateExclusive?: string | null; // Exclusive YYYY-MM-DD (null = open-ended)
  status: ProductPriceStatus;
  changeReason?: string | null;
  cancelledAt?: Date | null;
  cancelledBy?: Types.ObjectId | null;
  cancellationReason?: string | null;
  createdBy: Types.ObjectId;
  createdAt: Date;
}

const productPriceSchema = new Schema<IProductPrice>(
  {
    shopId: {
      type: Schema.Types.ObjectId,
      ref: 'Shop',
      required: true,
    },
    productId: {
      type: Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    pricePaise: {
      type: Number,
      required: true,
      min: 1,
      max: MAX_PRODUCT_PRICE_PAISE,
      validate: {
        validator: Number.isInteger,
        message: 'Price must be a whole integer in paise.',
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
    status: {
      type: String,
      enum: Object.values(PRODUCT_PRICE_STATUS),
      default: PRODUCT_PRICE_STATUS.ACTIVE,
      required: true,
    },
    changeReason: {
      type: String,
      required: false,
      trim: true,
      maxlength: 240,
      default: null,
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
    cancelledBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    cancellationReason: {
      type: String,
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

productPriceSchema.index({ shopId: 1, productId: 1, effectiveFromDate: 1 });
productPriceSchema.index({
  shopId: 1,
  productId: 1,
  effectiveToDateExclusive: 1,
});
productPriceSchema.index({
  shopId: 1,
  productId: 1,
  status: 1,
  effectiveFromDate: 1,
});

export const ProductPriceModel =
  (mongoose.models.ProductPrice as mongoose.Model<IProductPrice>) ||
  mongoose.model<IProductPrice>('ProductPrice', productPriceSchema);
