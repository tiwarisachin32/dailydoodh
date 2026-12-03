import mongoose, { Schema, type Document, type Types } from 'mongoose';
import {
  SUBSCRIPTION_STATUS,
  type SubscriptionStatus,
} from '../constants/domain.ts';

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
  createdAt: Date;
  updatedAt: Date;
}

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
