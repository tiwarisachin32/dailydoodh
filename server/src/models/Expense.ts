import mongoose, { Schema, type Document, type Types } from 'mongoose';
import {
  DEFAULT_CURRENCY,
  EXPENSE_PAYMENT_STATUS,
  EXPENSE_STATUS,
  MAX_FINANCIAL_TRANSACTION_PAISE,
  PAYMENT_METHODS,
  type ExpensePaymentStatus,
  type ExpenseStatus,
  type PaymentMethod,
} from '../constants/domain.ts';

export interface IExpense extends Document {
  _id: Types.ObjectId;
  shopId: Types.ObjectId;
  expenseNumber: string;
  expenseCategoryId: Types.ObjectId;
  categoryNameSnapshot: string;
  expenseDate: string; // YYYY-MM-DD
  amountPaise: number;
  currency: string;
  paymentMethod: PaymentMethod;
  vendorName?: string | null;
  referenceNumber?: string | null;
  description?: string | null;
  paymentStatus: ExpensePaymentStatus;
  expenseStatus: ExpenseStatus;
  operationId?: string | null;
  createdBy: Types.ObjectId;
  version: number;
  reversedBy?: Types.ObjectId | null;
  reversedAt?: Date | null;
  reversalReason?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const expenseSchema = new Schema<IExpense>(
  {
    shopId: {
      type: Schema.Types.ObjectId,
      ref: 'Shop',
      required: true,
    },
    expenseNumber: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    expenseCategoryId: {
      type: Schema.Types.ObjectId,
      ref: 'ExpenseCategory',
      required: true,
    },
    categoryNameSnapshot: {
      type: String,
      required: true,
      trim: true,
    },
    expenseDate: {
      type: String,
      required: true,
      trim: true,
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
    paymentMethod: {
      type: String,
      enum: Object.values(PAYMENT_METHODS),
      required: true,
    },
    vendorName: {
      type: String,
      trim: true,
      maxlength: 140,
      default: null,
    },
    referenceNumber: {
      type: String,
      trim: true,
      maxlength: 120,
      default: null,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 300,
      default: null,
    },
    paymentStatus: {
      type: String,
      enum: Object.values(EXPENSE_PAYMENT_STATUS),
      default: EXPENSE_PAYMENT_STATUS.PAID,
      required: true,
    },
    expenseStatus: {
      type: String,
      enum: Object.values(EXPENSE_STATUS),
      default: EXPENSE_STATUS.POSTED,
      required: true,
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

expenseSchema.index({ shopId: 1, expenseNumber: 1 }, { unique: true });
expenseSchema.index({ shopId: 1, expenseDate: -1, expenseStatus: 1 });
expenseSchema.index({
  shopId: 1,
  expenseCategoryId: 1,
  expenseDate: -1,
});

export const ExpenseModel =
  (mongoose.models.Expense as mongoose.Model<IExpense>) ||
  mongoose.model<IExpense>('Expense', expenseSchema);
