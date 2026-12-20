import mongoose, { Schema, type Document, type Types } from 'mongoose';
import {
  ALL_PLATFORM_MODULES,
  MODULE_ENTITLEMENT_SOURCES,
  MODULE_ENTITLEMENT_STATUS,
  SUBSCRIPTION_DISCOUNT_TYPES,
  SUBSCRIPTION_STATUS,
  type ModuleEntitlementSource,
  type ModuleEntitlementStatus,
  type PlatformModule,
  type SubscriptionDiscountType,
  type SubscriptionStatus,
} from '../constants/domain.ts';

export interface IShopModuleEntitlement {
  module: PlatformModule;
  status: ModuleEntitlementStatus;
  source: Exclude<ModuleEntitlementSource, 'LEGACY_DEFAULT'>;
  effectiveFrom: Date;
  expiresAt: Date | null;
  isComplimentary: boolean;
  reason: string | null;
  grantedBy: Types.ObjectId | null;
  grantedAt: Date | null;
  revokedBy?: Types.ObjectId | null;
  revokedAt?: Date | null;
  revocationReason?: string | null;
}

export interface ISubscriptionModuleChargeSnapshot {
  module: PlatformModule;
  basePricePaise: number;
  chargedPaise: number;
  isComplimentary: boolean;
  reason: string | null;
}

export interface IShopSubscriptionPricingSnapshot {
  pricingVersion: number;
  pricingEffectiveFrom: Date | null;
  selectedModules: PlatformModule[];
  complimentaryModules: PlatformModule[];
  moduleCharges: ISubscriptionModuleChargeSnapshot[];
  grossMonthlyPaise: number;
  discountType: SubscriptionDiscountType;
  discountValue: number;
  discountPaise: number;
  discountLabel: string | null;
  netMonthlyPaise: number;
  isLegacyRatePreserved: boolean;
  contractedAt: Date;
}

export interface IShopSubscription extends Document {
  _id: Types.ObjectId;
  shopId: Types.ObjectId;
  planId: Types.ObjectId;
  status: SubscriptionStatus;
  trialStartedAt: Date | null;
  trialEndsAt: Date | null;
  currentPeriodStart: Date | null;
  currentPeriodEnd: Date | null;
  gracePeriodEndsAt: Date | null;
  nextRenewalAt: Date | null;
  customerLimitSnapshot: number;
  employeeLimitSnapshot: number;
  monthlyPriceSnapshotPaise: number;
  moduleEntitlements?: IShopModuleEntitlement[];
  pricingSnapshot?: IShopSubscriptionPricingSnapshot;
  createdAt: Date;
  updatedAt: Date;
}

const moduleChargeSnapshotSchema = new Schema<ISubscriptionModuleChargeSnapshot>(
  {
    module: {
      type: String,
      enum: ALL_PLATFORM_MODULES,
      required: true,
    },
    basePricePaise: {
      type: Number,
      required: true,
      min: 0,
    },
    chargedPaise: {
      type: Number,
      required: true,
      min: 0,
    },
    isComplimentary: {
      type: Boolean,
      required: true,
      default: false,
    },
    reason: {
      type: String,
      default: null,
      trim: true,
      maxlength: 300,
    },
  },
  { _id: false }
);

const shopSubscriptionPricingSnapshotSchema =
  new Schema<IShopSubscriptionPricingSnapshot>(
    {
      pricingVersion: {
        type: Number,
        required: true,
        min: 1,
        default: 1,
      },
      pricingEffectiveFrom: {
        type: Date,
        default: null,
      },
      selectedModules: {
        type: [
          {
            type: String,
            enum: ALL_PLATFORM_MODULES,
          },
        ],
        required: true,
      },
      complimentaryModules: {
        type: [
          {
            type: String,
            enum: ALL_PLATFORM_MODULES,
          },
        ],
        default: [],
      },
      moduleCharges: {
        type: [moduleChargeSnapshotSchema],
        required: true,
      },
      grossMonthlyPaise: {
        type: Number,
        required: true,
        min: 0,
      },
      discountType: {
        type: String,
        enum: Object.values(SUBSCRIPTION_DISCOUNT_TYPES),
        required: true,
        default: SUBSCRIPTION_DISCOUNT_TYPES.NONE,
      },
      discountValue: {
        type: Number,
        required: true,
        min: 0,
        default: 0,
      },
      discountPaise: {
        type: Number,
        required: true,
        min: 0,
        default: 0,
      },
      discountLabel: {
        type: String,
        default: null,
        trim: true,
        maxlength: 120,
      },
      netMonthlyPaise: {
        type: Number,
        required: true,
        min: 0,
      },
      isLegacyRatePreserved: {
        type: Boolean,
        required: true,
        default: false,
      },
      contractedAt: {
        type: Date,
        required: true,
      },
    },
    { _id: false }
  );

const shopModuleEntitlementSchema = new Schema<IShopModuleEntitlement>(
  {
    module: {
      type: String,
      enum: ALL_PLATFORM_MODULES,
      required: true,
    },
    status: {
      type: String,
      enum: Object.values(MODULE_ENTITLEMENT_STATUS),
      required: true,
      default: MODULE_ENTITLEMENT_STATUS.ACTIVE,
    },
    source: {
      type: String,
      enum: [
        MODULE_ENTITLEMENT_SOURCES.PLAN_INCLUDED,
        MODULE_ENTITLEMENT_SOURCES.PLATFORM_GRANTED,
        MODULE_ENTITLEMENT_SOURCES.COMPLIMENTARY,
      ],
      required: true,
      default: MODULE_ENTITLEMENT_SOURCES.PLATFORM_GRANTED,
    },
    effectiveFrom: {
      type: Date,
      required: true,
    },
    expiresAt: {
      type: Date,
      default: null,
    },
    isComplimentary: {
      type: Boolean,
      default: false,
      required: true,
    },
    reason: {
      type: String,
      default: null,
      trim: true,
      maxlength: 300,
    },
    grantedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    grantedAt: {
      type: Date,
      default: null,
    },
    revokedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    revokedAt: {
      type: Date,
      default: null,
    },
    revocationReason: {
      type: String,
      default: null,
      trim: true,
      maxlength: 300,
    },
  },
  { _id: false }
);

const shopSubscriptionSchema = new Schema<IShopSubscription>(
  {
    shopId: {
      type: Schema.Types.ObjectId,
      ref: 'Shop',
      required: true,
      unique: true,
    },
    planId: {
      type: Schema.Types.ObjectId,
      ref: 'Plan',
      required: true,
    },
    status: {
      type: String,
      enum: Object.values(SUBSCRIPTION_STATUS),
      required: true,
      default: SUBSCRIPTION_STATUS.TRIAL,
    },
    trialStartedAt: {
      type: Date,
      default: null,
    },
    trialEndsAt: {
      type: Date,
      default: null,
    },
    currentPeriodStart: {
      type: Date,
      default: null,
    },
    currentPeriodEnd: {
      type: Date,
      default: null,
    },
    gracePeriodEndsAt: {
      type: Date,
      default: null,
    },
    nextRenewalAt: {
      type: Date,
      default: null,
    },
    customerLimitSnapshot: {
      type: Number,
      required: true,
      min: 1,
    },
    employeeLimitSnapshot: {
      type: Number,
      required: true,
      min: 1,
    },
    monthlyPriceSnapshotPaise: {
      type: Number,
      required: true,
      min: 0,
    },
    moduleEntitlements: {
      type: [shopModuleEntitlementSchema],
      default: undefined,
    },
    pricingSnapshot: {
      type: shopSubscriptionPricingSnapshotSchema,
      default: undefined,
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

shopSubscriptionSchema.index({ status: 1, nextRenewalAt: 1 });
shopSubscriptionSchema.index({ planId: 1 });

export const ShopSubscriptionModel =
  (mongoose.models.ShopSubscription as mongoose.Model<IShopSubscription>) ||
  mongoose.model<IShopSubscription>('ShopSubscription', shopSubscriptionSchema);
