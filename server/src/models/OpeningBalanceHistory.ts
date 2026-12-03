import mongoose, { Schema, type Document, type Types } from 'mongoose';
import {
  OPENING_BALANCE_TYPES,
  type OpeningBalanceType,
} from '../constants/domain.ts';

export interface IOpeningBalanceHistory extends Document {
  _id: Types.ObjectId;
  shopId: Types.ObjectId;
  customerId: Types.ObjectId;
  previousType: OpeningBalanceType | null;
  newType: OpeningBalanceType;
  previousAmountPaise: number;
  newAmountPaise: number;
  effectiveDate: string; // YYYY-MM-DD (IST)
  notes?: string | null;
  changedBy: Types.ObjectId;
  changedAt: Date;
  createdAt: Date;
}

const openingBalanceHistorySchema = new Schema<IOpeningBalanceHistory>(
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
    previousType: {
      type: String,
      enum: [...Object.values(OPENING_BALANCE_TYPES), null],
      default: null,
    },
    newType: {
      type: String,
      enum: Object.values(OPENING_BALANCE_TYPES),
      required: true,
    },
    previousAmountPaise: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    newAmountPaise: {
      type: Number,
      required: true,
      min: 0,
    },
    effectiveDate: {
      type: String,
      required: true,
      trim: true,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 300,
      default: null,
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

openingBalanceHistorySchema.index({ shopId: 1, customerId: 1, createdAt: -1 });

export const OpeningBalanceHistoryModel =
  (mongoose.models
    .OpeningBalanceHistory as mongoose.Model<IOpeningBalanceHistory>) ||
  mongoose.model<IOpeningBalanceHistory>(
    'OpeningBalanceHistory',
    openingBalanceHistorySchema
  );
