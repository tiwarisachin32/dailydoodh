import mongoose, { Schema, type Document, type Types } from 'mongoose';
import {
  DEFAULT_LOCALE,
  SUPPORTED_LOCALES,
  USER_ROLES,
  USER_STATUS,
  type SupportedLocale,
  type UserRole,
  type UserStatus,
} from '../constants/domain.ts';

export interface IUser extends Document {
  _id: Types.ObjectId;
  name: string;
  email?: string | null;
  mobile: string;
  passwordHash: string;
  role: UserRole;
  shopId: Types.ObjectId | null;
  status: UserStatus;
  preferredLocale?: SupportedLocale;
  mustChangePassword: boolean;
  tokenVersion: number;
  lastLoginAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    email: {
      type: String,
      required: false,
      lowercase: true,
      trim: true,
      default: null,
    },
    mobile: {
      type: String,
      required: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: Object.values(USER_ROLES),
      required: true,
    },
    shopId: {
      type: Schema.Types.ObjectId,
      ref: 'Shop',
      default: null,
    },
    status: {
      type: String,
      enum: Object.values(USER_STATUS),
      default: USER_STATUS.ACTIVE,
      required: true,
    },
    preferredLocale: {
      type: String,
      enum: SUPPORTED_LOCALES,
      default: DEFAULT_LOCALE,
      required: false,
    },
    mustChangePassword: {
      type: Boolean,
      default: false,
    },
    tokenVersion: {
      type: Number,
      default: 0,
      required: true,
    },
    lastLoginAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        delete ret.passwordHash;
        delete ret.__v;
        return ret;
      },
    },
    toObject: {
      transform(_doc, ret: Record<string, unknown>) {
        delete ret.passwordHash;
        delete ret.__v;
        return ret;
      },
    },
  }
);

userSchema.pre('validate', function enforceShopAssociation() {
  if (this.role === USER_ROLES.SUPER_ADMIN && this.shopId !== null) {
    this.invalidate('shopId', 'SUPER_ADMIN users must not be bound to a shop.');
  }
  if (this.role !== USER_ROLES.SUPER_ADMIN && !this.shopId) {
    this.invalidate(
      'shopId',
      'Shop users (SHOP_OWNER and DELIVERY_EMPLOYEE) must belong to a shop.'
    );
  }
});

userSchema.index({ mobile: 1 }, { unique: true });
userSchema.index(
  { email: 1 },
  {
    unique: true,
    partialFilterExpression: { email: { $type: 'string' } },
  }
);
userSchema.index({ shopId: 1, role: 1, status: 1 });
userSchema.index({ shopId: 1, mobile: 1 });

export const UserModel =
  (mongoose.models.User as mongoose.Model<IUser>) ||
  mongoose.model<IUser>('User', userSchema);
