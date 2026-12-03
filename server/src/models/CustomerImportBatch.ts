import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface ICustomerImportBatch extends Document {
  _id: Types.ObjectId;
  shopId: Types.ObjectId;
  idempotencyKey: string;
  payloadHash?: string | null;
  createdBy: Types.ObjectId;
  totalRows: number;
  importedCount: number;
  skippedCount: number;
  failedCount: number;
  summary: Record<string, unknown>;
  createdCustomerIds: Types.ObjectId[];
  createdAt: Date;
}

const customerImportBatchSchema = new Schema<ICustomerImportBatch>(
  {
    shopId: {
      type: Schema.Types.ObjectId,
      ref: 'Shop',
      required: true,
    },
    idempotencyKey: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    payloadHash: {
      type: String,
      default: null,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    totalRows: {
      type: Number,
      required: true,
      min: 0,
    },
    importedCount: {
      type: Number,
      required: true,
      min: 0,
    },
    skippedCount: {
      type: Number,
      required: true,
      min: 0,
    },
    failedCount: {
      type: Number,
      required: true,
      min: 0,
    },
    summary: {
      type: Schema.Types.Mixed,
      required: true,
      default: {},
    },
    createdCustomerIds: {
      type: [Schema.Types.ObjectId],
      default: [],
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

customerImportBatchSchema.index(
  { shopId: 1, idempotencyKey: 1 },
  { unique: true }
);

export const CustomerImportBatchModel =
  (mongoose.models
    .CustomerImportBatch as mongoose.Model<ICustomerImportBatch>) ||
  mongoose.model<ICustomerImportBatch>(
    'CustomerImportBatch',
    customerImportBatchSchema
  );
