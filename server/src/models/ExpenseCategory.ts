import mongoose, { Schema, type Document, type Types } from 'mongoose';
import {
  EXPENSE_CATEGORY_STATUS,
  type ExpenseCategoryStatus,
} from '../constants/domain.ts';

export interface IExpenseCategory extends Document {
  _id: Types.ObjectId;
  shopId: Types.ObjectId;
  name: string;
  normalizedName: string;
  categoryCode: string;
  status: ExpenseCategoryStatus;
  isDefault: boolean;
  createdBy: Types.ObjectId;
  updatedBy?: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const expenseCategorySchema = new Schema<IExpenseCategory>(
  {
    shopId: {
      type: Schema.Types.ObjectId,
      ref: 'Shop',
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    normalizedName: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    categoryCode: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    status: {
      type: String,
      enum: Object.values(EXPENSE_CATEGORY_STATUS),
      default: EXPENSE_CATEGORY_STATUS.ACTIVE,
      required: true,
    },
    isDefault: {
      type: Boolean,
      default: false,
      required: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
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

expenseCategorySchema.index(
  { shopId: 1, normalizedName: 1 },
  { unique: true }
);
expenseCategorySchema.index({ shopId: 1, categoryCode: 1 }, { unique: true });
expenseCategorySchema.index({ shopId: 1, status: 1, name: 1 });

export const ExpenseCategoryModel =
  (mongoose.models.ExpenseCategory as mongoose.Model<IExpenseCategory>) ||
  mongoose.model<IExpenseCategory>('ExpenseCategory', expenseCategorySchema);
