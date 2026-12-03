import mongoose, { Schema, type Document, type Types } from 'mongoose';
import {
  OPERATIONAL_EVENT_ENTITY_TYPES,
  OPERATIONAL_EVENT_TYPES,
  USER_ROLES,
  type OperationalEventEntityType,
  type OperationalEventType,
  type UserRole,
} from '../constants/domain.ts';

export interface IOperationalExceptionEvent extends Document {
  _id: Types.ObjectId;
  shopId: Types.ObjectId;
  entityType: OperationalEventEntityType;
  entityId: Types.ObjectId;
  relatedCustomerId?: Types.ObjectId | null;
  relatedEmployeeId?: Types.ObjectId | null;
  actorUserId: Types.ObjectId;
  actorRole: UserRole;
  eventType: OperationalEventType;
  effectiveStartDate: string;
  effectiveEndDate: string;
  previousValues?: Record<string, unknown> | null;
  newValues?: Record<string, unknown> | null;
  reason?: string | null;
  operationId?: string | null;
  createdAt: Date;
}

const operationalExceptionEventSchema =
  new Schema<IOperationalExceptionEvent>(
    {
      shopId: {
        type: Schema.Types.ObjectId,
        ref: 'Shop',
        required: true,
      },
      entityType: {
        type: String,
        enum: Object.values(OPERATIONAL_EVENT_ENTITY_TYPES),
        required: true,
      },
      entityId: {
        type: Schema.Types.ObjectId,
        required: true,
      },
      relatedCustomerId: {
        type: Schema.Types.ObjectId,
        ref: 'Customer',
        default: null,
      },
      relatedEmployeeId: {
        type: Schema.Types.ObjectId,
        ref: 'EmployeeProfile',
        default: null,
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
        enum: Object.values(OPERATIONAL_EVENT_TYPES),
        required: true,
      },
      effectiveStartDate: {
        type: String,
        required: true,
        trim: true,
      },
      effectiveEndDate: {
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
        maxlength: 240,
      },
      operationId: {
        type: String,
        default: null,
        trim: true,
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

operationalExceptionEventSchema.index({
  shopId: 1,
  entityType: 1,
  entityId: 1,
  createdAt: -1,
});
operationalExceptionEventSchema.index({
  shopId: 1,
  relatedCustomerId: 1,
  createdAt: -1,
});
operationalExceptionEventSchema.index({
  shopId: 1,
  relatedEmployeeId: 1,
  createdAt: -1,
});
operationalExceptionEventSchema.index({ shopId: 1, createdAt: -1 });

export const OperationalExceptionEventModel =
  (mongoose.models
    .OperationalExceptionEvent as mongoose.Model<IOperationalExceptionEvent>) ||
  mongoose.model<IOperationalExceptionEvent>(
    'OperationalExceptionEvent',
    operationalExceptionEventSchema
  );
