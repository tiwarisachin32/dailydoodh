import mongoose, { Schema, type Document, type Types } from 'mongoose';
import {
  ALLOCATION_CREDIT_SOURCE_TYPES,
  ALLOCATION_STATUS,
  ALLOCATION_TARGET_TYPES,
  MAX_FINANCIAL_TRANSACTION_PAISE,
  type AllocationCreditSourceType,
  type AllocationStatus,
  type AllocationTargetType,
} from '../constants/domain.ts';

export interface IPaymentAllocation extends Document {
  _id: Types.ObjectId;
  shopId: Types.ObjectId;
  customerId: Types.ObjectId;
  creditSourceType: AllocationCreditSourceType;
  creditSourceId: Types.ObjectId;
  targetType: AllocationTargetType;
  targetId: Types.ObjectId;
  allocatedAmountPaise: number;
  allocationDate: string; // YYYY-MM-DD
  allocationStatus: AllocationStatus;
  reversalOfAllocationId?: Types.ObjectId | null;
  reversedAt?: Date | null;
  reversedBy?: Types.ObjectId | null;
  reversalReason?: string | null;
  operationId?: string | null;
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const paymentAllocationSchema = new Schema<IPaymentAllocation>(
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
    creditSourceType: {
      type: String,
      enum: Object.values(ALLOCATION_CREDIT_SOURCE_TYPES),
      required: true,
    },
    creditSourceId: {
      type: Schema.Types.ObjectId,
      required: true,
    },
    targetType: {
      type: String,
      enum: Object.values(ALLOCATION_TARGET_TYPES),
      required: true,
    },
    targetId: {
      type: Schema.Types.ObjectId,
      required: true,
    },
    allocatedAmountPaise: {
      type: Number,
      required: true,
      min: 1,
      max: MAX_FINANCIAL_TRANSACTION_PAISE * 10,
      validate: {
        validator: Number.isInteger,
        message: 'allocatedAmountPaise must be a positive integer.',
      },
    },
    allocationDate: {
      type: String,
      required: true,
      trim: true,
    },
    allocationStatus: {
      type: String,
      enum: Object.values(ALLOCATION_STATUS),
      default: ALLOCATION_STATUS.ACTIVE,
      required: true,
    },
    reversalOfAllocationId: {
      type: Schema.Types.ObjectId,
      ref: 'PaymentAllocation',
      default: null,
    },
    reversedAt: {
      type: Date,
      default: null,
    },
    reversedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reversalReason: {
      type: String,
      trim: true,
      maxlength: 300,
      default: null,
    },
    operationId: {
      type: String,
      trim: true,
      default: null,
    },
    createdBy: {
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

paymentAllocationSchema.index({
  shopId: 1,
  customerId: 1,
  allocationStatus: 1,
});
paymentAllocationSchema.index({
  shopId: 1,
  creditSourceType: 1,
  creditSourceId: 1,
  allocationStatus: 1,
});
paymentAllocationSchema.index({
  shopId: 1,
  targetType: 1,
  targetId: 1,
  allocationStatus: 1,
});

export const PaymentAllocationModel =
  (mongoose.models.PaymentAllocation as mongoose.Model<IPaymentAllocation>) ||
  mongoose.model<IPaymentAllocation>(
    'PaymentAllocation',
    paymentAllocationSchema
  );
