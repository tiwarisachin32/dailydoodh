import mongoose, { Schema, type Document, type Types } from 'mongoose';
import {
  ALL_PLATFORM_MODULES,
  SUBSCRIPTION_DISCOUNT_TYPES,
  type PlatformModule,
  type SubscriptionDiscountType,
} from '../constants/domain.ts';

export interface IPlanModulePricing {
  DELIVERY?: number | null;
  PICKUP?: number | null;
  POS?: number | null;
}

export interface IPlanBundleDiscount {
  combinationKey: string;
  modules: PlatformModule[];
  discountType: Exclude<SubscriptionDiscountType, 'NONE'>;
  discountValue: number;
  label?: string | null;
  isActive: boolean;
}

export interface IPlanPricingRevision {
  version: number;
  effectiveFrom: Date;
  monthlyPricePaise: number;
  modulePricing?: IPlanModulePricing;
  bundleDiscounts?: IPlanBundleDiscount[];
  notes?: string | null;
  updatedBy?: Types.ObjectId | null;
  updatedAt: Date;
}

export interface IPlan extends Document {
  _id: Types.ObjectId;
  planCode: string;
  name: string;
  description: string;
  monthlyPricePaise: number;
  maxCustomers: number;
  maxEmployees: number;
  includedModules?: PlatformModule[];
  availableModules?: PlatformModule[];
  modulePricing?: IPlanModulePricing;
  bundleDiscounts?: IPlanBundleDiscount[];
  pricingEffectiveFrom?: Date | null;
  pricingVersion?: number;
  pricingRevisions?: IPlanPricingRevision[];
  features: string[];
  isActive: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

const modulePricingSchema = new Schema<IPlanModulePricing>(
  {
    DELIVERY: {
      type: Number,
      min: 0,
      default: null,
      validate: {
        validator: (v: unknown) => v === null || v === undefined || Number.isInteger(v),
        message: 'DELIVERY module price must be an integer amount in paise.',
      },
    },
    PICKUP: {
      type: Number,
      min: 0,
      default: null,
      validate: {
        validator: (v: unknown) => v === null || v === undefined || Number.isInteger(v),
        message: 'PICKUP module price must be an integer amount in paise.',
      },
    },
    POS: {
      type: Number,
      min: 0,
      default: null,
      validate: {
        validator: (v: unknown) => v === null || v === undefined || Number.isInteger(v),
        message: 'POS module price must be an integer amount in paise.',
      },
    },
  },
  { _id: false }
);

const bundleDiscountSchema = new Schema<IPlanBundleDiscount>(
  {
    combinationKey: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    modules: {
      type: [
        {
          type: String,
          enum: ALL_PLATFORM_MODULES,
        },
      ],
      required: true,
    },
    discountType: {
      type: String,
      enum: [
        SUBSCRIPTION_DISCOUNT_TYPES.FIXED_PAISE,
        SUBSCRIPTION_DISCOUNT_TYPES.PERCENT,
      ],
      required: true,
    },
    discountValue: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'discountValue must be an integer.',
      },
    },
    label: {
      type: String,
      default: null,
      trim: true,
      maxlength: 120,
    },
    isActive: {
      type: Boolean,
      default: true,
      required: true,
    },
  },
  { _id: false }
);

const pricingRevisionSchema = new Schema<IPlanPricingRevision>(
  {
    version: {
      type: Number,
      required: true,
      min: 1,
    },
    effectiveFrom: {
      type: Date,
      required: true,
    },
    monthlyPricePaise: {
      type: Number,
      required: true,
      min: 0,
    },
    modulePricing: {
      type: modulePricingSchema,
      default: undefined,
    },
    bundleDiscounts: {
      type: [bundleDiscountSchema],
      default: undefined,
    },
    notes: {
      type: String,
      default: null,
      trim: true,
      maxlength: 240,
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    updatedAt: {
      type: Date,
      required: true,
    },
  },
  { _id: false }
);

const planSchema = new Schema<IPlan>(
  {
    planCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: 300,
    },
    monthlyPricePaise: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'monthlyPricePaise must be an integer amount in paise.',
      },
    },
    maxCustomers: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: 'maxCustomers must be an integer.',
      },
    },
    maxEmployees: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: 'maxEmployees must be an integer.',
      },
    },
    includedModules: {
      type: [
        {
          type: String,
          enum: ALL_PLATFORM_MODULES,
        },
      ],
      default: undefined,
    },
    availableModules: {
      type: [
        {
          type: String,
          enum: ALL_PLATFORM_MODULES,
        },
      ],
      default: undefined,
    },
    modulePricing: {
      type: modulePricingSchema,
      default: undefined,
    },
    bundleDiscounts: {
      type: [bundleDiscountSchema],
      default: undefined,
    },
    pricingEffectiveFrom: {
      type: Date,
      default: null,
    },
    pricingVersion: {
      type: Number,
      default: 1,
      min: 1,
    },
    pricingRevisions: {
      type: [pricingRevisionSchema],
      default: undefined,
    },
    features: {
      type: [String],
      default: [],
    },
    isActive: {
      type: Boolean,
      default: true,
      required: true,
    },
    sortOrder: {
      type: Number,
      default: 0,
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

planSchema.index({ isActive: 1, sortOrder: 1 });

export const PlanModel =
  (mongoose.models.Plan as mongoose.Model<IPlan>) ||
  mongoose.model<IPlan>('Plan', planSchema);
