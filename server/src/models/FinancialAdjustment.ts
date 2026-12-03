import mongoose, { Schema, type Document, type Types } from 'mongoose';
import {
  ADJUSTMENT_KINDS,
  ADJUSTMENT_STATUS,
  DEFAULT_CURRENCY,
  LEDGER_DIRECTIONS,
  MAX_FINANCIAL_TRANSACTION_PAISE,
  type AdjustmentKind,
  type AdjustmentStatus,
  type LedgerDirection,
} from '../constants/domain.ts';

export interface IFinancialAdjustment extends Document {
  _id: Types.ObjectId;
  shopId: Types.ObjectId;
  customerId: Types.ObjectId;
  adjustmentNumber: string;
  adjustmentKind: AdjustmentKind;
  direction: LedgerDirection;
  amountPaise: number;
  currency: string;
  effectiveDate: string; // YYYY-MM-DD
  reason: string;
  relatedInvoiceId?: Types.ObjectId | null;
  isRefundableCredit?: boolean;
  status: AdjustmentStatus;
  version: number;
  operationId?: string | null;
  createdBy: Types.ObjectId;
  reversedBy?: Types.ObjectId | null;
  reversedAt?: Date | null;
  reversalReason?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const financialAdjustmentSchema = new Schema<IFinancialAdjustment>(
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
    adjustmentNumber: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    adjustmentKind: {
      type: String,
      enum: Object.values(ADJUSTMENT_KINDS),
      required: true,
    },
    direction: {
      type: String,
      enum: Object.values(LEDGER_DIRECTIONS),
      required: true,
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
    effectiveDate: {
      type: String,
      required: true,
      trim: true,
    },
    reason: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300,
    },
    relatedInvoiceId: {
      type: Schema.Types.ObjectId,
      ref: 'Invoice',
      default: null,
    },
    isRefundableCredit: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: Object.values(ADJUSTMENT_STATUS),
      default: ADJUSTMENT_STATUS.POSTED,
      required: true,
    },
    version: {
      type: Number,
      required: true,
      default: 1,
      min: 1,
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

financialAdjustmentSchema.index(
  { shopId: 1, adjustmentNumber: 1 },
  { unique: true }
);
financialAdjustmentSchema.index({ shopId: 1, customerId: 1, effectiveDate: -1 });
financialAdjustmentSchema.index({ shopId: 1, relatedInvoiceId: 1 });

export const FinancialAdjustmentModel =
  (mongoose.models.FinancialAdjustment as mongoose.Model<IFinancialAdjustment>) ||
  mongoose.model<IFinancialAdjustment>(
    'FinancialAdjustment',
    financialAdjustmentSchema
  );
