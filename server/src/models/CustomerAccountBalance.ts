import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface ICustomerAccountBalance extends Document {
  _id: Types.ObjectId;
  shopId: Types.ObjectId;
  customerId: Types.ObjectId;
  financeLockVersion: number;
  totalDebitsPaise: number;
  totalCreditsPaise: number;
  netBalancePaise: number; // totalDebitsPaise - totalCreditsPaise (>0 due, <0 advance credit)
  openingDueOutstandingPaise: number;
  outstandingInvoicesPaise: number;
  outstandingDebitAdjustmentsPaise: number;
  unappliedAdvancePaise: number;
  lastTransactionAt?: Date | null;
  lastReconciledAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const customerAccountBalanceSchema = new Schema<ICustomerAccountBalance>(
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
    financeLockVersion: {
      type: Number,
      required: true,
      default: 1,
      min: 1,
    },
    totalDebitsPaise: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    totalCreditsPaise: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    netBalancePaise: {
      type: Number,
      required: true,
      default: 0,
    },
    openingDueOutstandingPaise: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    outstandingInvoicesPaise: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    outstandingDebitAdjustmentsPaise: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    unappliedAdvancePaise: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    lastTransactionAt: {
      type: Date,
      default: null,
    },
    lastReconciledAt: {
      type: Date,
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

customerAccountBalanceSchema.index(
  { shopId: 1, customerId: 1 },
  { unique: true }
);
customerAccountBalanceSchema.index({ shopId: 1, netBalancePaise: -1 });

export const CustomerAccountBalanceModel =
  (mongoose.models.CustomerAccountBalance as mongoose.Model<ICustomerAccountBalance>) ||
  mongoose.model<ICustomerAccountBalance>(
    'CustomerAccountBalance',
    customerAccountBalanceSchema
  );
