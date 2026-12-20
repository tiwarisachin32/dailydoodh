import mongoose, { Schema, type Document, type Types } from 'mongoose';
import {
  ALL_PLATFORM_MODULES,
  SUBSCRIPTION_HISTORY_EVENT_TYPES,
  type PlatformModule,
  type SubscriptionHistoryEventType,
} from '../constants/domain.ts';

export interface IShopSubscriptionHistory extends Document {
  _id: Types.ObjectId;
  shopId: Types.ObjectId;
  subscriptionId: Types.ObjectId;
  eventType: SubscriptionHistoryEventType;
  actorUserId: Types.ObjectId | null;
  actorRole: string;
  previousStatus: string | null;
  newStatus: string;
  previousPlanId: Types.ObjectId | null;
  newPlanId: Types.ObjectId;
  planCodeSnapshot: string;
  planNameSnapshot: string;
  monthlyPriceSnapshotPaise: number;
  customerLimitSnapshot: number;
  employeeLimitSnapshot: number;
  periodStart: Date | null;
  periodEnd: Date | null;
  gracePeriodEndsAt: Date | null;
  paymentId: Types.ObjectId | null;
  amountPaise: number | null;
  reason: string | null;
  affectedModules?: PlatformModule[];
  moduleChangesSummary?: Record<string, unknown> | null;
  pricingSnapshotSummary?: Record<string, unknown> | null;
  createdAt: Date;
}

const shopSubscriptionHistorySchema = new Schema<IShopSubscriptionHistory>(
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
    eventType: {
      type: String,
      required: true,
      enum: Object.values(SUBSCRIPTION_HISTORY_EVENT_TYPES),
    },
    actorUserId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    actorRole: {
      type: String,
      required: true,
      trim: true,
    },
    previousStatus: {
      type: String,
      default: null,
    },
    newStatus: {
      type: String,
      required: true,
    },
    previousPlanId: {
      type: Schema.Types.ObjectId,
      ref: 'Plan',
      default: null,
    },
    newPlanId: {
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
    monthlyPriceSnapshotPaise: {
      type: Number,
      required: true,
      min: 0,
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
    periodStart: {
      type: Date,
      default: null,
    },
    periodEnd: {
      type: Date,
      default: null,
    },
    gracePeriodEndsAt: {
      type: Date,
      default: null,
    },
    paymentId: {
      type: Schema.Types.ObjectId,
      ref: 'SaaSSubscriptionPayment',
      default: null,
    },
    amountPaise: {
      type: Number,
      default: null,
    },
    reason: {
      type: String,
      default: null,
      trim: true,
      maxlength: 300,
    },
    affectedModules: {
      type: [
        {
          type: String,
          enum: ALL_PLATFORM_MODULES,
        },
      ],
      default: undefined,
    },
    moduleChangesSummary: {
      type: Schema.Types.Mixed,
      default: undefined,
    },
    pricingSnapshotSummary: {
      type: Schema.Types.Mixed,
      default: undefined,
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

shopSubscriptionHistorySchema.index({ shopId: 1, createdAt: -1 });
shopSubscriptionHistorySchema.index({ subscriptionId: 1, createdAt: -1 });

export const ShopSubscriptionHistoryModel =
  (mongoose.models.ShopSubscriptionHistory as mongoose.Model<IShopSubscriptionHistory>) ||
  mongoose.model<IShopSubscriptionHistory>(
    'ShopSubscriptionHistory',
    shopSubscriptionHistorySchema
  );
