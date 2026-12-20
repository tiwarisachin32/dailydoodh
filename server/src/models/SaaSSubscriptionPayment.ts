import mongoose, { Schema, type Document, type Types } from 'mongoose';
import {
  ALL_PLATFORM_MODULES,
  DEFAULT_CURRENCY,
  SAAS_PAYMENT_REQUEST_TYPE,
  SAAS_PAYMENT_STATUS,
  SUBSCRIPTION_DISCOUNT_TYPES,
  type PlatformModule,
  type SaasPaymentRequestType,
  type SaasPaymentStatus,
  type SubscriptionDiscountType,
} from '../constants/domain.ts';
import type { ISubscriptionModuleChargeSnapshot } from './ShopSubscription.ts';

export interface ISaasPaymentPricingQuoteSnapshot {
  quotationSignature: string | null;
  pricingVersion: number;
  quotedAt: Date;
  quoteExpiresAt: Date;
  effectiveDate: Date;
  nextRenewalDate: Date;
  isLegacyRatePreserved: boolean;
  complimentaryModules: PlatformModule[];
  moduleCharges: ISubscriptionModuleChargeSnapshot[];
  grossMonthlyPaise: number;
  discountType: SubscriptionDiscountType;
  discountValue: number;
  discountPaise: number;
  discountLabel: string | null;
  netMonthlyPaise: number;
  billingMonths: number;
  totalPayablePaise: number;
}

export interface ISaaSSubscriptionPayment extends Document {
  _id: Types.ObjectId;
  shopId: Types.ObjectId;
  subscriptionId: Types.ObjectId;
  planId: Types.ObjectId;
  planCodeSnapshot: string;
  planNameSnapshot: string;
  billingMonths: number;
  monthlyPriceSnapshotPaise: number;
  amountPaise: number;
  currency: string;
  customerLimitSnapshot: number;
  employeeLimitSnapshot: number;
  selectedModules?: PlatformModule[];
  pricingQuoteSnapshot?: ISaasPaymentPricingQuoteSnapshot;
  requestType: SaasPaymentRequestType;
  paymentMethod: 'UPI';
  utrReference: string;
  utrNormalized: string;
  paidDate: string | null;
  notes: string | null;
  status: SaasPaymentStatus;
  submittedByUserId: Types.ObjectId;
  submittedAt: Date;
  platformUpiIdSnapshot: string | null;
  verifiedByUserId: Types.ObjectId | null;
  verifiedAt: Date | null;
  verificationNotes: string | null;
  rejectionReason: string | null;
  appliedPeriodStart: Date | null;
  appliedPeriodEnd: Date | null;
  idempotencyKey: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const paymentModuleChargeSchema = new Schema<ISubscriptionModuleChargeSnapshot>(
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

const paymentPricingQuoteSnapshotSchema =
  new Schema<ISaasPaymentPricingQuoteSnapshot>(
    {
      quotationSignature: {
        type: String,
        default: null,
      },
      pricingVersion: {
        type: Number,
        required: true,
        min: 1,
        default: 1,
      },
      quotedAt: {
        type: Date,
        required: true,
      },
      quoteExpiresAt: {
        type: Date,
        required: true,
      },
      effectiveDate: {
        type: Date,
        required: true,
      },
      nextRenewalDate: {
        type: Date,
        required: true,
      },
      isLegacyRatePreserved: {
        type: Boolean,
        required: true,
        default: false,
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
        type: [paymentModuleChargeSchema],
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
      billingMonths: {
        type: Number,
        required: true,
        min: 1,
        max: 12,
      },
      totalPayablePaise: {
        type: Number,
        required: true,
        min: 0,
      },
    },
    { _id: false }
  );

const saasSubscriptionPaymentSchema = new Schema<ISaaSSubscriptionPayment>(
  {
    shopId: {
      type: Schema.Types.ObjectId,
      ref: 'Shop',
      required: true,
    },
    subscriptionId: {
      type: Schema.Types.ObjectId,
      ref: 'ShopSubscription',
      required: true,
    },
    planId: {
      type: Schema.Types.ObjectId,
      ref: 'Plan',
      required: true,
    },
    planCodeSnapshot: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    planNameSnapshot: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    billingMonths: {
      type: Number,
      required: true,
      min: 1,
      max: 12,
      validate: {
        validator: Number.isInteger,
        message: 'billingMonths must be an integer.',
      },
    },
    monthlyPriceSnapshotPaise: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'monthlyPriceSnapshotPaise must be an integer.',
      },
    },
    amountPaise: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'amountPaise must be an integer.',
      },
    },
    currency: {
      type: String,
      required: true,
      default: DEFAULT_CURRENCY,
      uppercase: true,
      trim: true,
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
    selectedModules: {
      type: [
        {
          type: String,
          enum: ALL_PLATFORM_MODULES,
        },
      ],
      default: undefined,
    },
    pricingQuoteSnapshot: {
      type: paymentPricingQuoteSnapshotSchema,
      default: undefined,
    },
    requestType: {
      type: String,
      required: true,
      enum: Object.values(SAAS_PAYMENT_REQUEST_TYPE),
    },
    paymentMethod: {
      type: String,
      required: true,
      default: 'UPI',
      enum: ['UPI'],
    },
    utrReference: {
      type: String,
      required: true,
      trim: true,
      maxlength: 64,
    },
    utrNormalized: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      maxlength: 64,
    },
    paidDate: {
      type: String,
      default: null,
      trim: true,
    },
    notes: {
      type: String,
      default: null,
      trim: true,
      maxlength: 300,
    },
    status: {
      type: String,
      required: true,
      default: SAAS_PAYMENT_STATUS.PENDING_VERIFICATION,
      enum: Object.values(SAAS_PAYMENT_STATUS),
    },
    submittedByUserId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    submittedAt: {
      type: Date,
      required: true,
      default: () => new Date(),
    },
    platformUpiIdSnapshot: {
      type: String,
      default: null,
      trim: true,
    },
    verifiedByUserId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    verifiedAt: {
      type: Date,
      default: null,
    },
    verificationNotes: {
      type: String,
      default: null,
      trim: true,
      maxlength: 300,
    },
    rejectionReason: {
      type: String,
      default: null,
      trim: true,
      maxlength: 300,
    },
    appliedPeriodStart: {
      type: Date,
      default: null,
    },
    appliedPeriodEnd: {
      type: Date,
      default: null,
    },
    idempotencyKey: {
      type: String,
      default: null,
      trim: true,
      maxlength: 120,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        delete ret.__v;
        delete ret.utrNormalized;
        return ret;
      },
    },
  }
);

saasSubscriptionPaymentSchema.index({ shopId: 1, submittedAt: -1 });
saasSubscriptionPaymentSchema.index({ status: 1, submittedAt: -1 });
saasSubscriptionPaymentSchema.index({ status: 1, verifiedAt: -1 });
saasSubscriptionPaymentSchema.index(
  { shopId: 1, idempotencyKey: 1 },
  {
    unique: true,
    partialFilterExpression: {
      idempotencyKey: { $type: 'string' },
    },
  }
);

export const SaaSSubscriptionPaymentModel =
  (mongoose.models.SaaSSubscriptionPayment as mongoose.Model<ISaaSSubscriptionPayment>) ||
  mongoose.model<ISaaSSubscriptionPayment>(
    'SaaSSubscriptionPayment',
    saasSubscriptionPaymentSchema
  );
