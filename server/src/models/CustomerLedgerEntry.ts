import mongoose, { Schema, type Document, type Types } from 'mongoose';
import {
  DEFAULT_CURRENCY,
  LEDGER_DIRECTIONS,
  LEDGER_ENTRY_TYPES,
  LEDGER_SOURCE_TYPES,
  MAX_FINANCIAL_TRANSACTION_PAISE,
  type LedgerDirection,
  type LedgerEntryType,
  type LedgerSourceType,
} from '../constants/domain.ts';

export interface ICustomerLedgerEntry extends Document {
  _id: Types.ObjectId;
  shopId: Types.ObjectId;
  customerId: Types.ObjectId;
  entryNumber: string;
  entryType: LedgerEntryType;
  direction: LedgerDirection;
  amountPaise: number;
  currency: string;
  businessDate: string; // YYYY-MM-DD
  postedAt: Date;
  sourceType: LedgerSourceType;
  sourceId: Types.ObjectId;
  relatedInvoiceId?: Types.ObjectId | null;
  description: string;
  reversalOfEntryId?: Types.ObjectId | null;
  operationId?: string | null;
  createdBy: Types.ObjectId;
  createdAt: Date;
}

const customerLedgerEntrySchema = new Schema<ICustomerLedgerEntry>(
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
    entryNumber: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    entryType: {
      type: String,
      enum: Object.values(LEDGER_ENTRY_TYPES),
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
      max: MAX_FINANCIAL_TRANSACTION_PAISE * 10,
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
    businessDate: {
      type: String,
      required: true,
      trim: true,
    },
    postedAt: {
      type: Date,
      required: true,
      default: () => new Date(),
    },
    sourceType: {
      type: String,
      enum: Object.values(LEDGER_SOURCE_TYPES),
      required: true,
    },
    sourceId: {
      type: Schema.Types.ObjectId,
      required: true,
    },
    relatedInvoiceId: {
      type: Schema.Types.ObjectId,
      ref: 'Invoice',
      default: null,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 280,
    },
    reversalOfEntryId: {
      type: Schema.Types.ObjectId,
      ref: 'CustomerLedgerEntry',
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
    timestamps: { createdAt: true, updatedAt: false },
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

customerLedgerEntrySchema.index(
  { shopId: 1, sourceType: 1, sourceId: 1, entryType: 1 },
  { unique: true }
);
customerLedgerEntrySchema.index({
  shopId: 1,
  customerId: 1,
  businessDate: 1,
  postedAt: 1,
  _id: 1,
});
customerLedgerEntrySchema.index({ shopId: 1, entryNumber: 1 }, { unique: true });

export const CustomerLedgerEntryModel =
  (mongoose.models.CustomerLedgerEntry as mongoose.Model<ICustomerLedgerEntry>) ||
  mongoose.model<ICustomerLedgerEntry>(
    'CustomerLedgerEntry',
    customerLedgerEntrySchema
  );
