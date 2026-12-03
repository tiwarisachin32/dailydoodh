import mongoose, { Schema, type Document, type Types } from 'mongoose';
import {
  DELIVERY_EVENT_TYPES,
  USER_ROLES,
  type DeliveryEventType,
  type UserRole,
} from '../constants/domain.ts';

export interface IDeliveryEvent extends Document {
  _id: Types.ObjectId;
  shopId: Types.ObjectId;
  deliveryStopId: Types.ObjectId;
  deliveryItemId?: Types.ObjectId | null;
  customerId: Types.ObjectId;
  actorUserId: Types.ObjectId;
  actorRole: UserRole;
  eventType: DeliveryEventType;
  businessDate: string; // YYYY-MM-DD (Asia/Kolkata)
  previousValues?: Record<string, unknown> | null;
  newValues?: Record<string, unknown> | null;
  reason?: string | null;
  operationId?: string | null;
  createdAt: Date;
}

const deliveryEventSchema = new Schema<IDeliveryEvent>(
  {
    shopId: {
      type: Schema.Types.ObjectId,
      ref: 'Shop',
      required: true,
    },
    deliveryStopId: {
      type: Schema.Types.ObjectId,
      ref: 'DeliveryStop',
      required: true,
    },
    deliveryItemId: {
      type: Schema.Types.ObjectId,
      ref: 'DeliveryItem',
      default: null,
    },
    customerId: {
      type: Schema.Types.ObjectId,
      ref: 'Customer',
      required: true,
    },
    actorUserId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    actorRole: {
      type: String,
      enum: Object.values(USER_ROLES),
      required: true,
    },
    eventType: {
      type: String,
      enum: Object.values(DELIVERY_EVENT_TYPES),
      required: true,
    },
    businessDate: {
      type: String,
      required: true,
      trim: true,
    },
    previousValues: {
      type: Schema.Types.Mixed,
      default: null,
    },
    newValues: {
      type: Schema.Types.Mixed,
      default: null,
    },
    reason: {
      type: String,
      default: null,
      trim: true,
      maxlength: 300,
    },
    operationId: {
      type: String,
      default: null,
      trim: true,
      maxlength: 120,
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

deliveryEventSchema.index({ shopId: 1, deliveryStopId: 1, createdAt: -1 });
deliveryEventSchema.index({
  shopId: 1,
  customerId: 1,
  businessDate: -1,
  createdAt: -1,
});
deliveryEventSchema.index({ shopId: 1, createdAt: -1 });

export const DeliveryEventModel =
  (mongoose.models.DeliveryEvent as mongoose.Model<IDeliveryEvent>) ||
  mongoose.model<IDeliveryEvent>('DeliveryEvent', deliveryEventSchema);
