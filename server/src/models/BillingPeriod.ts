import mongoose, { Schema, type Document, type Types } from 'mongoose';
import {
  BILLING_PERIOD_STATUS,
  type BillingPeriodStatus,
} from '../constants/domain.ts';

export interface IBillingPeriod extends Document {
  _id: Types.ObjectId;
  shopId: Types.ObjectId;
  billingMonth: string; // YYYY-MM
  periodStartDate: string; // YYYY-MM-DD
  periodEndDateExclusive: string; // YYYY-MM-DD
  status: BillingPeriodStatus;
  totalEligibleCustomers: number;
  totalGeneratedInvoices: number;
  totalPostedInvoices: number;
  version: number;
  lockVersion: number;
  createdBy?: Types.ObjectId | null;
  closedBy?: Types.ObjectId | null;
  closedAt?: Date | null;
  closeNotes?: string | null;
  reopenedBy?: Types.ObjectId | null;
  reopenedAt?: Date | null;
  reopenReason?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const billingPeriodSchema = new Schema<IBillingPeriod>(
  {
    shopId: {
      type: Schema.Types.ObjectId,
      ref: 'Shop',
      required: true,
    },
    billingMonth: {
      type: String,
      required: true,
      trim: true,
    },
    periodStartDate: {
      type: String,
      required: true,
      trim: true,
    },
    periodEndDateExclusive: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: Object.values(BILLING_PERIOD_STATUS),
      default: BILLING_PERIOD_STATUS.OPEN,
      required: true,
    },
    totalEligibleCustomers: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalGeneratedInvoices: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalPostedInvoices: {
      type: Number,
      default: 0,
      min: 0,
    },
    version: {
      type: Number,
      default: 1,
      min: 1,
      required: true,
    },
    lockVersion: {
      type: Number,
      default: 1,
      min: 1,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    closedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    closedAt: {
      type: Date,
      default: null,
    },
    closeNotes: {
      type: String,
      trim: true,
      maxlength: 300,
      default: null,
    },
    reopenedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reopenedAt: {
      type: Date,
      default: null,
    },
    reopenReason: {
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

billingPeriodSchema.index({ shopId: 1, billingMonth: 1 }, { unique: true });
billingPeriodSchema.index({ shopId: 1, status: 1, billingMonth: -1 });

export const BillingPeriodModel =
  (mongoose.models.BillingPeriod as mongoose.Model<IBillingPeriod>) ||
  mongoose.model<IBillingPeriod>('BillingPeriod', billingPeriodSchema);
