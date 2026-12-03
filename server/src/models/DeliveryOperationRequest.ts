import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface IDeliveryOperationRequest extends Document {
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
  updatedAt: Date;
}

const deliveryOperationRequestSchema = new Schema<IDeliveryOperationRequest>(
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
      maxlength: 80,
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
      trim: true,
    },
    status: {
      type: String,
      enum: ['COMPLETED'],
      default: 'COMPLETED',
      required: true,
    },
    responseStatusCode: {
      type: Number,
      required: true,
      default: 200,
    },
    responseBody: {
      type: Schema.Types.Mixed,
      required: true,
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

deliveryOperationRequestSchema.index(
  { shopId: 1, actorUserId: 1, operationType: 1, idempotencyKey: 1 },
  { unique: true }
);
deliveryOperationRequestSchema.index({ shopId: 1, idempotencyKey: 1 });
deliveryOperationRequestSchema.index({ shopId: 1, createdAt: -1 });

export const DeliveryOperationRequestModel =
  (mongoose.models
    .DeliveryOperationRequest as mongoose.Model<IDeliveryOperationRequest>) ||
  mongoose.model<IDeliveryOperationRequest>(
    'DeliveryOperationRequest',
    deliveryOperationRequestSchema
  );
