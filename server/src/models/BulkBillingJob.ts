import mongoose, { Schema, type Document, type Types } from 'mongoose';
import {
  BULK_BILLING_ITEM_STATUS,
  BULK_BILLING_JOB_STATUS,
  type BulkBillingItemStatus,
  type BulkBillingJobStatus,
} from '../constants/domain.ts';

export interface IBulkBillingJobItem {
  customerId: Types.ObjectId;
  customerCode: string;
  customerName: string;
  status: BulkBillingItemStatus;
  invoiceId?: Types.ObjectId | null;
  invoiceNumber?: string | null;
  invoiceTotalPaise?: number | null;
  errorCode?: string | null;
  errorMessage?: string | null;
  processedAt?: Date | null;
}

export interface IBulkBillingJob extends Document {
  _id: Types.ObjectId;
  shopId: Types.ObjectId;
  jobNumber: string;
  billingMonth: string;
  billingPeriodId: Types.ObjectId;
  issueDate: string;
  dueDate: string;
  filters: Record<string, unknown>;
  status: BulkBillingJobStatus;
  totalSelected: number;
  generatedCount: number;
  alreadyGeneratedCount: number;
  skippedCount: number;
  failedCount: number;
  remainingCount: number;
  items: IBulkBillingJobItem[];
  operationId: string;
  createdBy: Types.ObjectId;
  processingLeaseExpiresAt?: Date | null;
  completedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const bulkBillingJobItemSchema = new Schema<IBulkBillingJobItem>(
  {
    customerId: {
      type: Schema.Types.ObjectId,
      ref: 'Customer',
      required: true,
    },
    customerCode: { type: String, required: true, trim: true },
    customerName: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: Object.values(BULK_BILLING_ITEM_STATUS),
      default: BULK_BILLING_ITEM_STATUS.PENDING,
      required: true,
    },
    invoiceId: { type: Schema.Types.ObjectId, ref: 'Invoice', default: null },
    invoiceNumber: { type: String, default: null },
    invoiceTotalPaise: { type: Number, default: null },
    errorCode: { type: String, default: null },
    errorMessage: { type: String, default: null },
    processedAt: { type: Date, default: null },
  },
  { _id: false }
);

const bulkBillingJobSchema = new Schema<IBulkBillingJob>(
  {
    shopId: {
      type: Schema.Types.ObjectId,
      ref: 'Shop',
      required: true,
    },
    jobNumber: {
      type: String,
      required: true,
      trim: true,
    },
    billingMonth: {
      type: String,
      required: true,
      trim: true,
    },
    billingPeriodId: {
      type: Schema.Types.ObjectId,
      ref: 'BillingPeriod',
      required: true,
    },
    issueDate: {
      type: String,
      required: true,
      trim: true,
    },
    dueDate: {
      type: String,
      required: true,
      trim: true,
    },
    filters: {
      type: Schema.Types.Mixed,
      default: {},
    },
    status: {
      type: String,
      enum: Object.values(BULK_BILLING_JOB_STATUS),
      default: BULK_BILLING_JOB_STATUS.PENDING,
      required: true,
    },
    totalSelected: { type: Number, default: 0, min: 0 },
    generatedCount: { type: Number, default: 0, min: 0 },
    alreadyGeneratedCount: { type: Number, default: 0, min: 0 },
    skippedCount: { type: Number, default: 0, min: 0 },
    failedCount: { type: Number, default: 0, min: 0 },
    remainingCount: { type: Number, default: 0, min: 0 },
    items: { type: [bulkBillingJobItemSchema], default: [] },
    operationId: { type: String, required: true, trim: true },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    processingLeaseExpiresAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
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

bulkBillingJobSchema.index({ shopId: 1, createdAt: -1 });
bulkBillingJobSchema.index({ shopId: 1, billingMonth: 1, createdAt: -1 });

export const BulkBillingJobModel =
  (mongoose.models.BulkBillingJob as mongoose.Model<IBulkBillingJob>) ||
  mongoose.model<IBulkBillingJob>('BulkBillingJob', bulkBillingJobSchema);
