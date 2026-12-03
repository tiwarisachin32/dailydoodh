import mongoose, { Schema, type Document, type Types } from 'mongoose';
import {
  ALLOCATION_TARGET_TYPES,
  DEFAULT_CURRENCY,
  MAX_FINANCIAL_TRANSACTION_PAISE,
  PAYMENT_METHODS,
  PAYMENT_STATUS,
  type AllocationTargetType,
  type PaymentMethod,
  type PaymentStatus,
} from '../constants/domain.ts';

export interface IPaymentReceiptAllocationSnapshot {
  targetType: AllocationTargetType;
  targetId: string;
  label: string;
  allocatedAmountPaise: number;
}

export interface IPaymentReceiptSnapshot {
  snapshotVersion: number;
  allocationStrategy: string;
  originalAllocatedAmountPaise: number;
  originalUnappliedAdvancePaise: number;
  originalCustomerNetBalanceBeforePaise: number;
  originalCustomerNetBalanceAfterPaise: number;
  collectedByEmployeeCode?: string | null;
  collectedByEmployeeName?: string | null;
  originalAllocations: IPaymentReceiptAllocationSnapshot[];
}

export interface ICustomerPayment extends Document {
  _id: Types.ObjectId;
  shopId: Types.ObjectId;
  customerId: Types.ObjectId;
  paymentNumber: string;
  amountPaise: number;
  currency: string;
  paymentDate: string; // YYYY-MM-DD
  paymentMethod: PaymentMethod;
  referenceNumber?: string | null;
  paymentStatus: PaymentStatus;
  notes?: string | null;
  collectedByUserId?: Types.ObjectId | null;
  collectedByEmployeeId?: Types.ObjectId | null;
  recordedByUserId: Types.ObjectId;
  operationId?: string | null;
  version: number;
  reversedBy?: Types.ObjectId | null;
  reversedAt?: Date | null;
  reversalReason?: string | null;
  shopSnapshot?: Record<string, unknown> | null;
  customerSnapshot?: Record<string, unknown> | null;
  receiptSnapshot?: IPaymentReceiptSnapshot | null;
  createdAt: Date;
  updatedAt: Date;
}

const customerPaymentSchema = new Schema<ICustomerPayment>(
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
    paymentNumber: {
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
    paymentDate: {
      type: String,
      required: true,
      trim: true,
    },
    paymentMethod: {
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
    paymentStatus: {
      type: String,
      enum: Object.values(PAYMENT_STATUS),
      default: PAYMENT_STATUS.POSTED,
      required: true,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 300,
      default: null,
    },
    collectedByUserId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    collectedByEmployeeId: {
      type: Schema.Types.ObjectId,
      ref: 'EmployeeProfile',
      default: null,
    },
    recordedByUserId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    operationId: {
      type: String,
      trim: true,
      default: null,
    },
    version: {
      type: Number,
      required: true,
      default: 1,
      min: 1,
    },
    reversedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reversedAt: {
      type: Date,
      default: null,
    },
    reversalReason: {
      type: String,
      trim: true,
      maxlength: 300,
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

customerPaymentSchema.index(
  { shopId: 1, paymentNumber: 1 },
  { unique: true }
);
customerPaymentSchema.index({ shopId: 1, customerId: 1, paymentDate: -1 });
customerPaymentSchema.index({ shopId: 1, paymentDate: -1, paymentStatus: 1 });
customerPaymentSchema.index({ shopId: 1, collectedByEmployeeId: 1, paymentDate: -1 });

export const CustomerPaymentModel =
  (mongoose.models.CustomerPayment as mongoose.Model<ICustomerPayment>) ||
  mongoose.model<ICustomerPayment>('CustomerPayment', customerPaymentSchema);
