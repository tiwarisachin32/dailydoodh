import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface IFinancialOperationRequest extends Document {
  _id: Types.ObjectId;
  shopId: Types.ObjectId;
  actorUserId: Types.ObjectId;
  operationType: string;
  idempotencyKey: string;
  payloadHash: string;
  status: 'COMPLETED';
  responseStatusCode: number;
  responseBody: Record<string, unknown>;
  createdAt: Date;
}

const financialOperationRequestSchema =
  new Schema<IFinancialOperationRequest>(
    {
      shopId: {
        type: Schema.Types.ObjectId,
        ref: 'Shop',
        required: true,
      },
      actorUserId: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true,
      },
      operationType: {
        type: String,
        required: true,
        trim: true,
      },
      idempotencyKey: {
        type: String,
        required: true,
        trim: true,
        maxlength: 120,
      },
      payloadHash: {
        type: String,
        required: true,
      },
      status: {
        type: String,
        enum: ['COMPLETED'],
        default: 'COMPLETED',
        required: true,
      },
      responseStatusCode: {
        type: Number,
        default: 200,
        required: true,
      },
      responseBody: {
        type: Schema.Types.Mixed,
        default: {},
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

financialOperationRequestSchema.index(
  { shopId: 1, actorUserId: 1, operationType: 1, idempotencyKey: 1 },
  { unique: true }
);
financialOperationRequestSchema.index(
  { createdAt: 1 },
  { expireAfterSeconds: 30 * 24 * 60 * 60 }
);

export const FinancialOperationRequestModel =
  (mongoose.models.FinancialOperationRequest as mongoose.Model<IFinancialOperationRequest>) ||
  mongoose.model<IFinancialOperationRequest>(
    'FinancialOperationRequest',
    financialOperationRequestSchema
  );
