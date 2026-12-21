import mongoose, { Schema, type Document, type Types } from 'mongoose';
import { USER_ROLES } from '../constants/domain.ts';

export type NativeAuthSubjectType = 'USER' | 'CUSTOMER';
export type NativeAllowedRole =
  | typeof USER_ROLES.SHOP_OWNER
  | typeof USER_ROLES.DELIVERY_EMPLOYEE
  | typeof USER_ROLES.CUSTOMER;

export interface INativeAuthSession extends Document {
  _id: Types.ObjectId;
  familyId: string;
  subjectType: NativeAuthSubjectType;
  subjectId: Types.ObjectId;
  role: NativeAllowedRole;
  shopId: Types.ObjectId;
  tokenVersionSnapshot: number;
  refreshTokenHash: string;
  previousRefreshTokenHash: string | null;
  rotationCount: number;
  deviceLabel: string | null;
  issuedAt: Date;
  lastRotatedAt: Date;
  expiresAt: Date;
  revokedAt: Date | null;
  revokedReason: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const nativeAuthSessionSchema = new Schema<INativeAuthSession>(
  {
    familyId: {
      type: String,
      required: true,
      index: true,
      trim: true,
    },
    subjectType: {
      type: String,
      enum: ['USER', 'CUSTOMER'],
      required: true,
      index: true,
    },
    subjectId: {
      type: Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    role: {
      type: String,
      enum: [
        USER_ROLES.SHOP_OWNER,
        USER_ROLES.DELIVERY_EMPLOYEE,
        USER_ROLES.CUSTOMER,
      ],
      required: true,
    },
    shopId: {
      type: Schema.Types.ObjectId,
      ref: 'Shop',
      required: true,
      index: true,
    },
    tokenVersionSnapshot: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    refreshTokenHash: {
      type: String,
      required: true,
      unique: true,
      select: false,
    },
    previousRefreshTokenHash: {
      type: String,
      default: null,
      sparse: true,
      index: true,
      select: false,
    },
    rotationCount: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    deviceLabel: {
      type: String,
      default: null,
      maxlength: 80,
      trim: true,
    },
    issuedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    lastRotatedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    revokedAt: {
      type: Date,
      default: null,
      index: true,
    },
    revokedReason: {
      type: String,
      default: null,
      maxlength: 64,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Automatically purge expired mobile sessions to minimize MongoDB storage.
nativeAuthSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
nativeAuthSessionSchema.index({ subjectType: 1, subjectId: 1, revokedAt: 1 });

export const NativeAuthSessionModel =
  (mongoose.models.NativeAuthSession as mongoose.Model<INativeAuthSession>) ||
  mongoose.model<INativeAuthSession>('NativeAuthSession', nativeAuthSessionSchema);
