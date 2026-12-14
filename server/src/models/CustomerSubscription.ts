import mongoose, { Schema, type Document, type Types } from 'mongoose';
import {
  CUSTOMER_SUBSCRIPTION_STATUS,
  SUBSCRIPTION_DELIVERY_SHIFTS,
  SUBSCRIPTION_FULFILMENT_MODES,
  type CustomerSubscriptionStatus,
  type SubscriptionDeliveryShift,
  type SubscriptionFulfilmentMode,
} from '../constants/domain.ts';
import type { HybridFulfilmentSchedule } from '../utils/fulfilmentResolver.ts';

export interface ICustomerSubscription extends Document {
  _id: Types.ObjectId;
  shopId: Types.ObjectId;
  customerId: Types.ObjectId;
  subscriptionCode: string;
  productId: Types.ObjectId;
  deliveryShift: SubscriptionDeliveryShift;
  fulfilmentMode: SubscriptionFulfilmentMode;
  hybridFulfilmentSchedule?: HybridFulfilmentSchedule | null;
  status: CustomerSubscriptionStatus;
  version: number;
  createdBy: Types.ObjectId;
  updatedBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const customerSubscriptionSchema = new Schema<ICustomerSubscription>(
  {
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
    subscriptionCode: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },
    productId: {
      type: Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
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
    status: {
      type: String,
      enum: Object.values(CUSTOMER_SUBSCRIPTION_STATUS),
      default: CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE,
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

customerSubscriptionSchema.index(
  { shopId: 1, subscriptionCode: 1 },
  { unique: true }
);
customerSubscriptionSchema.index({ shopId: 1, customerId: 1, status: 1 });
customerSubscriptionSchema.index({ shopId: 1, productId: 1, status: 1 });
customerSubscriptionSchema.index({
  shopId: 1,
  customerId: 1,
  productId: 1,
  deliveryShift: 1,
  status: 1,
});

export const CustomerSubscriptionModel =
  (mongoose.models
    .CustomerSubscription as mongoose.Model<ICustomerSubscription>) ||
  mongoose.model<ICustomerSubscription>(
    'CustomerSubscription',
    customerSubscriptionSchema
  );
