import mongoose, { Schema, type Document, type Types } from 'mongoose';
import {
  PRODUCT_BASE_UNITS,
  PRODUCT_CATEGORIES,
  PRODUCT_DISPLAY_UNITS,
  PRODUCT_STATUS,
  type ProductBaseUnit,
  type ProductCategory,
  type ProductDisplayUnit,
  type ProductStatus,
} from '../constants/domain.ts';

export interface IProduct extends Document {
  _id: Types.ObjectId;
  shopId: Types.ObjectId;
  productCode: string;
  name: string;
  normalizedName: string;
  description?: string | null;
  category: ProductCategory;
  baseUnit: ProductBaseUnit;
  displayUnit: ProductDisplayUnit;
  pricingQuantityBase: number;
  minimumQuantityBase: number;
  quantityStepBase: number;
  availableForSubscriptions?: boolean;
  availableForPos?: boolean;
  status: ProductStatus;
  version: number;
  createdBy: Types.ObjectId;
  updatedBy: Types.ObjectId;
  deactivatedAt?: Date | null;
  deactivatedBy?: Types.ObjectId | null;
  deactivationReason?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const productSchema = new Schema<IProduct>(
  {
    shopId: {
      type: Schema.Types.ObjectId,
      ref: 'Shop',
      required: true,
    },
    productCode: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    normalizedName: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      required: false,
      trim: true,
      maxlength: 300,
      default: null,
    },
    category: {
      type: String,
      enum: Object.values(PRODUCT_CATEGORIES),
      required: true,
    },
    baseUnit: {
      type: String,
      enum: Object.values(PRODUCT_BASE_UNITS),
      required: true,
    },
    displayUnit: {
      type: String,
      enum: Object.values(PRODUCT_DISPLAY_UNITS),
      required: true,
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
    minimumQuantityBase: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: 'minimumQuantityBase must be an integer.',
      },
    },
    quantityStepBase: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: 'quantityStepBase must be an integer.',
      },
    },
    availableForSubscriptions: {
      type: Boolean,
      default: true,
      required: false,
    },
    availableForPos: {
      type: Boolean,
      default: true,
      required: false,
    },
    status: {
      type: String,
      enum: Object.values(PRODUCT_STATUS),
      default: PRODUCT_STATUS.ACTIVE,
      required: true,
    },
    version: {
      type: Number,
      required: true,
      default: 1,
      min: 1,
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
    deactivatedAt: {
      type: Date,
      default: null,
    },
    deactivatedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    deactivationReason: {
      type: String,
      trim: true,
      maxlength: 240,
      default: null,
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

productSchema.index({ shopId: 1, productCode: 1 }, { unique: true });
productSchema.index({ shopId: 1, normalizedName: 1 }, { unique: true });
productSchema.index({ shopId: 1, status: 1 });

export const ProductModel =
  (mongoose.models.Product as mongoose.Model<IProduct>) ||
  mongoose.model<IProduct>('Product', productSchema);
