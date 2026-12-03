import mongoose, { Schema, type Document, type Types } from 'mongoose';
import {
  FINANCIAL_AUDIT_EVENT_TYPES,
  USER_ROLES,
  type FinancialAuditEventType,
  type UserRole,
} from '../constants/domain.ts';

export interface IFinancialAuditEvent extends Document {
  _id: Types.ObjectId;
  shopId: Types.ObjectId;
  actorUserId: Types.ObjectId;
  actorRole: UserRole;
  customerId?: Types.ObjectId | null;
  entityType: string;
  entityId: string;
  eventType: FinancialAuditEventType;
  operationId?: string | null;
  businessDate: string; // YYYY-MM-DD
  previousValues?: Record<string, unknown> | null;
  newValues?: Record<string, unknown> | null;
  reason?: string | null;
  createdAt: Date;
}

const financialAuditEventSchema = new Schema<IFinancialAuditEvent>(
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
    actorRole: {
      type: String,
      enum: Object.values(USER_ROLES),
      required: true,
    },
    customerId: {
      type: Schema.Types.ObjectId,
      ref: 'Customer',
      default: null,
    },
    entityType: {
      type: String,
      required: true,
      trim: true,
    },
    entityId: {
      type: String,
      required: true,
      trim: true,
    },
    eventType: {
      type: String,
      enum: Object.values(FINANCIAL_AUDIT_EVENT_TYPES),
      required: true,
    },
    operationId: {
      type: String,
      trim: true,
      default: null,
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
      trim: true,
      maxlength: 300,
      default: null,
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

financialAuditEventSchema.index({ shopId: 1, entityType: 1, entityId: 1, createdAt: -1 });
financialAuditEventSchema.index({ shopId: 1, customerId: 1, createdAt: -1 });
financialAuditEventSchema.index({ shopId: 1, eventType: 1, createdAt: -1 });

export const FinancialAuditEventModel =
  (mongoose.models.FinancialAuditEvent as mongoose.Model<IFinancialAuditEvent>) ||
  mongoose.model<IFinancialAuditEvent>(
    'FinancialAuditEvent',
    financialAuditEventSchema
  );
