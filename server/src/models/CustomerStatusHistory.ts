import mongoose, { Schema, type Document, type Types } from 'mongoose';
import { CUSTOMER_STATUS, type CustomerStatus } from '../constants/domain.ts';

export interface ICustomerStatusHistory extends Document {
  _id: Types.ObjectId;
  shopId: Types.ObjectId;
  customerId: Types.ObjectId;
  previousStatus: CustomerStatus | null;
  newStatus: CustomerStatus;
  reason?: string | null;
  effectiveDate: string; // YYYY-MM-DD (IST)
  changedBy: Types.ObjectId;
  changedAt: Date;
  safeMetadata?: Record<string, unknown>;
  createdAt: Date;
}

const customerStatusHistorySchema = new Schema<ICustomerStatusHistory>(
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
    previousStatus: {
      type: String,
      enum: [...Object.values(CUSTOMER_STATUS), null],
      default: null,
    },
    newStatus: {
      type: String,
      enum: Object.values(CUSTOMER_STATUS),
      required: true,
    },
    reason: {
      type: String,
      trim: true,
      maxlength: 240,
      default: null,
    },
    effectiveDate: {
      type: String,
      required: true,
      trim: true,
    },
    changedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    changedAt: {
      type: Date,
      required: true,
      default: () => new Date(),
    },
    safeMetadata: {
      type: Schema.Types.Mixed,
      default: {},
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

customerStatusHistorySchema.index({ shopId: 1, customerId: 1, createdAt: -1 });

export const CustomerStatusHistoryModel =
  (mongoose.models
    .CustomerStatusHistory as mongoose.Model<ICustomerStatusHistory>) ||
  mongoose.model<ICustomerStatusHistory>(
    'CustomerStatusHistory',
    customerStatusHistorySchema
  );
