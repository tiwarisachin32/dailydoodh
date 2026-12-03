import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface IShopCounter extends Document {
  _id: Types.ObjectId;
  shopId: Types.ObjectId;
  countedCustomers: number; // ACTIVE + PAUSED
  activeEmployees: number; // ACTIVE delivery employees
  customerSeq: number;
  employeeSeq: number;
  routeSeq: number;
  productSeq: number;
  subscriptionSeq: number;
  holidayLockVersion?: number;
  leaveLockVersion?: number;
  invoiceSeq?: number;
  paymentSeq?: number;
  refundSeq?: number;
  adjustmentSeq?: number;
  expenseSeq?: number;
  expenseCategorySeq?: number;
  ledgerEntrySeq?: number;
  bulkBillingJobSeq?: number;
  lastReconciledAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const shopCounterSchema = new Schema<IShopCounter>(
  {
    shopId: {
      type: Schema.Types.ObjectId,
      ref: 'Shop',
      required: true,
      unique: true,
    },
    countedCustomers: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    activeEmployees: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    customerSeq: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    employeeSeq: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    routeSeq: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    productSeq: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    subscriptionSeq: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    holidayLockVersion: {
      type: Number,
      default: 0,
      min: 0,
    },
    leaveLockVersion: {
      type: Number,
      default: 0,
      min: 0,
    },
    invoiceSeq: {
      type: Number,
      default: 0,
      min: 0,
    },
    paymentSeq: {
      type: Number,
      default: 0,
      min: 0,
    },
    refundSeq: {
      type: Number,
      default: 0,
      min: 0,
    },
    adjustmentSeq: {
      type: Number,
      default: 0,
      min: 0,
    },
    expenseSeq: {
      type: Number,
      default: 0,
      min: 0,
    },
    expenseCategorySeq: {
      type: Number,
      default: 0,
      min: 0,
    },
    ledgerEntrySeq: {
      type: Number,
      default: 0,
      min: 0,
    },
    bulkBillingJobSeq: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastReconciledAt: {
      type: Date,
      required: true,
      default: () => new Date(),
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

export const ShopCounterModel =
  (mongoose.models.ShopCounter as mongoose.Model<IShopCounter>) ||
  mongoose.model<IShopCounter>('ShopCounter', shopCounterSchema);
