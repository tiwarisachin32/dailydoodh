import mongoose, { Schema, type Document, type Types } from 'mongoose';
import {
  CUSTOMER_PORTAL_ACCESS_STATUS,
  CUSTOMER_STATUS,
  DELIVERY_SHIFTS,
  OPENING_BALANCE_TYPES,
  SUPPORTED_LOCALES,
  type CustomerPortalAccessStatus,
  type CustomerStatus,
  type DeliveryShift,
  type OpeningBalanceType,
  type SupportedLocale,
} from '../constants/domain.ts';

export interface ICustomer extends Document {
  _id: Types.ObjectId;
  shopId: Types.ObjectId;
  customerCode: string;
  fullName: string;
  mobile: string;
  whatsappNumber?: string | null;
  alternateMobile?: string | null;
  email?: string | null;
  addressLine1: string;
  addressLine2?: string | null;
  flatNumber?: string | null;
  buildingName?: string | null;
  locality?: string | null;
  landmark?: string | null;
  city: string;
  state: string;
  postalCode?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  assignedEmployeeId?: Types.ObjectId | null;
  routeId?: Types.ObjectId | null;
  deliverySequence?: number | null;
  preferredShift: DeliveryShift;
  deliveryInstructions?: string | null;
  customerSince: string; // YYYY-MM-DD (IST)
  openingBalancePaise: number;
  openingBalanceType: OpeningBalanceType;
  openingBalanceAsOfDate?: string | null;
  openingBalanceNotes?: string | null;
  openingBalanceConsumed: boolean;
  status: CustomerStatus;
  pausedAt?: Date | null;
  pauseReason?: string | null;
  deactivatedAt?: Date | null;
  deactivatedBy?: Types.ObjectId | null;
  deactivationReason?: string | null;
  reactivatedAt?: Date | null;
  notes?: string | null;
  subscriptionVersion?: number;
  exceptionLockVersion?: number;
  // Phase 8.15.1: Optional sparse customer portal authentication fields
  portalAccessStatus?: CustomerPortalAccessStatus;
  portalPasswordHash?: string | null;
  portalMustChangePassword?: boolean;
  portalTokenVersion?: number;
  portalEnabledAt?: Date | null;
  portalEnabledBy?: Types.ObjectId | null;
  portalActivatedAt?: Date | null;
  portalLastLoginAt?: Date | null;
  portalSuspendedAt?: Date | null;
  portalSuspendedBy?: Types.ObjectId | null;
  portalSuspendedReason?: string | null;
  portalPreferredLocale?: SupportedLocale;
  createdBy: Types.ObjectId;
  updatedBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const customerSchema = new Schema<ICustomer>(
  {
    shopId: {
      type: Schema.Types.ObjectId,
      ref: 'Shop',
      required: true,
    },
    customerCode: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },
    fullName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    mobile: {
      type: String,
      required: true,
      trim: true,
    },
    whatsappNumber: {
      type: String,
      required: false,
      trim: true,
      default: null,
    },
    alternateMobile: {
      type: String,
      required: false,
      trim: true,
      default: null,
    },
    email: {
      type: String,
      required: false,
      lowercase: true,
      trim: true,
      default: null,
    },
    addressLine1: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 250,
    },
    addressLine2: {
      type: String,
      required: false,
      trim: true,
      maxlength: 250,
      default: null,
    },
    flatNumber: {
      type: String,
      required: false,
      trim: true,
      maxlength: 60,
      default: null,
    },
    buildingName: {
      type: String,
      required: false,
      trim: true,
      maxlength: 120,
      default: null,
    },
    locality: {
      type: String,
      required: false,
      trim: true,
      maxlength: 120,
      default: null,
    },
    landmark: {
      type: String,
      required: false,
      trim: true,
      maxlength: 140,
      default: null,
    },
    city: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    state: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    postalCode: {
      type: String,
      required: false,
      trim: true,
      maxlength: 12,
      default: null,
    },
    latitude: {
      type: Number,
      required: false,
      min: -90,
      max: 90,
      default: null,
    },
    longitude: {
      type: Number,
      required: false,
      min: -180,
      max: 180,
      default: null,
    },
    assignedEmployeeId: {
      type: Schema.Types.ObjectId,
      ref: 'EmployeeProfile',
      default: null,
    },
    routeId: {
      type: Schema.Types.ObjectId,
      ref: 'DeliveryRoute',
      default: null,
    },
    deliverySequence: {
      type: Number,
      min: 1,
      default: null,
    },
    preferredShift: {
      type: String,
      enum: Object.values(DELIVERY_SHIFTS),
      default: DELIVERY_SHIFTS.MORNING,
      required: true,
    },
    deliveryInstructions: {
      type: String,
      required: false,
      trim: true,
      maxlength: 300,
      default: null,
    },
    customerSince: {
      type: String,
      required: true,
      trim: true,
    },
    openingBalancePaise: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'Opening balance must be an integer in paise.',
      },
    },
    openingBalanceType: {
      type: String,
      enum: Object.values(OPENING_BALANCE_TYPES),
      default: OPENING_BALANCE_TYPES.NONE,
      required: true,
    },
    openingBalanceAsOfDate: {
      type: String,
      required: false,
      trim: true,
      default: null,
    },
    openingBalanceNotes: {
      type: String,
      required: false,
      trim: true,
      maxlength: 300,
      default: null,
    },
    openingBalanceConsumed: {
      type: Boolean,
      default: false,
      required: true,
    },
    status: {
      type: String,
      enum: Object.values(CUSTOMER_STATUS),
      default: CUSTOMER_STATUS.ACTIVE,
      required: true,
    },
    pausedAt: {
      type: Date,
      default: null,
    },
    pauseReason: {
      type: String,
      trim: true,
      maxlength: 240,
      default: null,
    },
    deactivatedAt: {
      type: Date,
      default: null,
    },
    deactivatedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    deactivationReason: {
      type: String,
      trim: true,
      maxlength: 240,
      default: null,
    },
    reactivatedAt: {
      type: Date,
      default: null,
    },
    notes: {
      type: String,
      required: false,
      trim: true,
      maxlength: 500,
      default: null,
    },
    subscriptionVersion: {
      type: Number,
      default: 0,
      min: 0,
    },
    exceptionLockVersion: {
      type: Number,
      default: 0,
      min: 0,
    },
    portalAccessStatus: {
      type: String,
      enum: Object.values(CUSTOMER_PORTAL_ACCESS_STATUS),
      default: undefined,
      required: false,
    },
    portalPasswordHash: {
      type: String,
      select: false,
      default: undefined,
      required: false,
    },
    portalMustChangePassword: {
      type: Boolean,
      default: undefined,
      required: false,
    },
    portalTokenVersion: {
      type: Number,
      min: 0,
      default: undefined,
      required: false,
    },
    portalEnabledAt: {
      type: Date,
      default: undefined,
      required: false,
    },
    portalEnabledBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: undefined,
      required: false,
    },
    portalActivatedAt: {
      type: Date,
      default: undefined,
      required: false,
    },
    portalLastLoginAt: {
      type: Date,
      default: undefined,
      required: false,
    },
    portalSuspendedAt: {
      type: Date,
      default: undefined,
      required: false,
    },
    portalSuspendedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: undefined,
      required: false,
    },
    portalSuspendedReason: {
      type: String,
      trim: true,
      maxlength: 240,
      default: undefined,
      required: false,
    },
    portalPreferredLocale: {
      type: String,
      enum: SUPPORTED_LOCALES,
      default: undefined,
      required: false,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        delete ret.__v;
        delete ret.portalPasswordHash;
        return ret;
      },
    },
    toObject: {
      transform(_doc, ret: Record<string, unknown>) {
        delete ret.__v;
        delete ret.portalPasswordHash;
        return ret;
      },
    },
  }
);

customerSchema.index({ shopId: 1, customerCode: 1 }, { unique: true });
customerSchema.index({ shopId: 1, status: 1 });
customerSchema.index({ shopId: 1, mobile: 1 });
customerSchema.index(
  { shopId: 1, mobile: 1 },
  {
    unique: true,
    name: 'unique_enabled_portal_mobile_per_shop',
    partialFilterExpression: {
      portalAccessStatus: {
        $in: [
          CUSTOMER_PORTAL_ACCESS_STATUS.ACTIVATION_PENDING,
          CUSTOMER_PORTAL_ACCESS_STATUS.ACTIVE,
          CUSTOMER_PORTAL_ACCESS_STATUS.SUSPENDED,
        ],
      },
    },
  }
);
customerSchema.index({ shopId: 1, assignedEmployeeId: 1, status: 1 });
customerSchema.index({ shopId: 1, routeId: 1, deliverySequence: 1 });
customerSchema.index({ shopId: 1, createdAt: -1 });

export const CustomerModel =
  (mongoose.models.Customer as mongoose.Model<ICustomer>) ||
  mongoose.model<ICustomer>('Customer', customerSchema);
