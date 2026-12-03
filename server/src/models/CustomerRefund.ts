import mongoose, { Schema, type Document, type Types } from 'mongoose';
import {
  ALLOCATION_CREDIT_SOURCE_TYPES,
  DEFAULT_CURRENCY,
  MAX_FINANCIAL_TRANSACTION_PAISE,
  PAYMENT_METHODS,
  REFUND_STATUS,
  type AllocationCreditSourceType,
  type PaymentMethod,
  type RefundStatus,
} from '../constants/domain.ts';

export interface IRefundSourceCreditSnapshot {
  sourceCreditType: AllocationCreditSourceType;
  sourceCreditId: string;
  sourceLabel: string;
  sourceBusinessDate?: string | null;
  refundedAmountPaise: number;
}

export interface IRefundReceiptSnapshot {
  snapshotVersion: number;
  originalUnappliedAdvanceBeforePaise: number;
  originalRefundableAdvanceBeforePaise: number;
  remainingUnappliedAdvanceAfterPaise: number;
  remainingRefundableAdvanceAfterPaise: number;
  sourceCredits: IRefundSourceCreditSnapshot[];
}

export interface ICustomerRefund extends Document {
  _id: Types.ObjectId;
  shopId: Types.ObjectId;
  customerId: Types.ObjectId;
  refundNumber: string;
  amountPaise: number;
  currency: string;
  refundDate: string; // YYYY-MM-DD
  refundMethod: PaymentMethod;
  referenceNumber?: string | null;
  reason: string;
  sourceCreditType: AllocationCreditSourceType;
  sourceCreditId: Types.ObjectId;
  sourceAllocations?: Array<{
    sourceCreditType: AllocationCreditSourceType;
    sourceCreditId: Types.ObjectId;
    amountPaise: number;
  }>;
  refundStatus: RefundStatus;
  operationId?: string | null;
  shopSnapshot?: Record<string, unknown> | null;
  customerSnapshot?: Record<string, unknown> | null;
  receiptSnapshot?: IRefundReceiptSnapshot | null;
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const customerRefundSchema = new Schema<ICustomerRefund>(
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
    refundNumber: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    amountPaise: {
      type: Number,
      required: true,
      min: 1,
      max: MAX_FINANCIAL_TRANSACTION_PAISE,
      validate: {
        validator: Number.isInteger,
        message: 'amountPaise must be a positive integer.',
      },
    },
    currency: {
      type: String,
      default: DEFAULT_CURRENCY,
      uppercase: true,
      trim: true,
      required: true,
    },
    refundDate: {
      type: String,
      required: true,
      trim: true,
    },
    refundMethod: {
      type: String,
      enum: Object.values(PAYMENT_METHODS),
      required: true,
    },
    referenceNumber: {
      type: String,
      trim: true,
      maxlength: 120,
      default: null,
    },
    reason: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300,
    },
    sourceCreditType: {
      type: String,
      enum: Object.values(ALLOCATION_CREDIT_SOURCE_TYPES),
      required: true,
    },
    sourceCreditId: {
      type: Schema.Types.ObjectId,
      required: true,
    },
    sourceAllocations: {
      type: [
        {
          _id: false,
          sourceCreditType: {
            type: String,
            enum: Object.values(ALLOCATION_CREDIT_SOURCE_TYPES),
            required: true,
          },
          sourceCreditId: {
            type: Schema.Types.ObjectId,
            required: true,
          },
          amountPaise: {
            type: Number,
            required: true,
            min: 1,
          },
        },
      ],
      default: [],
    },
    refundStatus: {
      type: String,
      enum: Object.values(REFUND_STATUS),
      default: REFUND_STATUS.POSTED,
      required: true,
    },
    operationId: {
      type: String,
      trim: true,
      default: null,
    },
    shopSnapshot: {
      type: Schema.Types.Mixed,
      default: null,
    },
    customerSnapshot: {
      type: Schema.Types.Mixed,
      default: null,
    },
    receiptSnapshot: {
      type: Schema.Types.Mixed,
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

customerRefundSchema.index({ shopId: 1, refundNumber: 1 }, { unique: true });
customerRefundSchema.index({ shopId: 1, customerId: 1, refundDate: -1 });
customerRefundSchema.index({ shopId: 1, sourceCreditType: 1, sourceCreditId: 1 });
customerRefundSchema.index({ shopId: 1, refundDate: -1 });

export const CustomerRefundModel =
  (mongoose.models.CustomerRefund as mongoose.Model<ICustomerRefund>) ||
  mongoose.model<ICustomerRefund>('CustomerRefund', customerRefundSchema);
