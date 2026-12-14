import mongoose, { Schema, type Document, type Types } from 'mongoose';
import {
  CUSTOMER_DELIVERY_EXCEPTION_TYPES,
  EXCEPTION_APPLICABLE_SHIFTS,
  EXCEPTION_SCOPE_TYPES,
  EXTRA_RECURRENCE_MODES,
  FULFILMENT_MODES,
  OPERATIONAL_EXCEPTION_STATUS,
  WEEKDAYS,
  type CustomerDeliveryExceptionType,
  type ExceptionApplicableShift,
  type ExceptionScopeType,
  type ExtraRecurrenceMode,
  type FulfilmentMode,
  type OperationalExceptionStatus,
  type WeekdayName,
} from '../constants/domain.ts';

export interface ICustomerDeliveryException extends Document {
  _id: Types.ObjectId;
  shopId: Types.ObjectId;
  customerId: Types.ObjectId;
  customerSubscriptionId?: Types.ObjectId | null;
  productId?: Types.ObjectId | null;
  exceptionType: CustomerDeliveryExceptionType;
  scopeType: ExceptionScopeType;
  startDate: string; // YYYY-MM-DD (IST)
  endDateInclusive: string; // YYYY-MM-DD (IST)
  applicableShift: ExceptionApplicableShift;
  overrideQuantityBase?: number | null;
  extraQuantityBase?: number | null;
  overrideFulfilmentMode?: FulfilmentMode | null;
  recurrenceMode?: ExtraRecurrenceMode | null;
  selectedWeekdays: WeekdayName[];
  status: OperationalExceptionStatus;
  reason: string;
  notes?: string | null;
  version: number;
  createdBy: Types.ObjectId;
  updatedBy: Types.ObjectId;
  cancelledBy?: Types.ObjectId | null;
  cancelledAt?: Date | null;
  cancellationReason?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const customerDeliveryExceptionSchema = new Schema<ICustomerDeliveryException>(
  {
    shopId: {
      type: Schema.Types.ObjectId,
      ref: 'Shop',
      required: true,
    },
    customerId: {
      type: Schema.Types.ObjectId,
      ref: 'Customer',
      required: true,
    },
    customerSubscriptionId: {
      type: Schema.Types.ObjectId,
      ref: 'CustomerSubscription',
      default: null,
    },
    productId: {
      type: Schema.Types.ObjectId,
      ref: 'Product',
      default: null,
    },
    exceptionType: {
      type: String,
      enum: Object.values(CUSTOMER_DELIVERY_EXCEPTION_TYPES),
      required: true,
    },
    scopeType: {
      type: String,
      enum: Object.values(EXCEPTION_SCOPE_TYPES),
      required: true,
    },
    startDate: {
      type: String,
      required: true,
      trim: true,
    },
    endDateInclusive: {
      type: String,
      required: true,
      trim: true,
    },
    applicableShift: {
      type: String,
      enum: Object.values(EXCEPTION_APPLICABLE_SHIFTS),
      default: EXCEPTION_APPLICABLE_SHIFTS.ALL_SHIFTS,
      required: true,
    },
    overrideQuantityBase: {
      type: Number,
      default: null,
      min: 1,
      validate: {
        validator: (v: unknown) =>
          v === null || v === undefined || Number.isInteger(v),
        message: 'overrideQuantityBase must be a positive integer.',
      },
    },
    extraQuantityBase: {
      type: Number,
      default: null,
      min: 1,
      validate: {
        validator: (v: unknown) =>
          v === null || v === undefined || Number.isInteger(v),
        message: 'extraQuantityBase must be a positive integer.',
      },
    },
    overrideFulfilmentMode: {
      type: String,
      enum: [...Object.values(FULFILMENT_MODES), null],
      default: null,
    },
    recurrenceMode: {
      type: String,
      enum: [...Object.values(EXTRA_RECURRENCE_MODES), null],
      default: null,
    },
    selectedWeekdays: {
      type: [String],
      enum: [...WEEKDAYS],
      default: [],
    },
    status: {
      type: String,
      enum: Object.values(OPERATIONAL_EXCEPTION_STATUS),
      default: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
      required: true,
    },
    reason: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 240,
    },
    notes: {
      type: String,
      default: null,
      trim: true,
      maxlength: 500,
    },
    version: {
      type: Number,
      required: true,
      default: 1,
      min: 1,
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
    cancelledBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
    cancellationReason: {
      type: String,
      default: null,
      trim: true,
      maxlength: 240,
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

customerDeliveryExceptionSchema.index({ shopId: 1, customerId: 1, startDate: 1 });
customerDeliveryExceptionSchema.index({
  shopId: 1,
  customerSubscriptionId: 1,
  startDate: 1,
});
customerDeliveryExceptionSchema.index({
  shopId: 1,
  status: 1,
  startDate: 1,
  endDateInclusive: 1,
});

export const CustomerDeliveryExceptionModel =
  (mongoose.models
    .CustomerDeliveryException as mongoose.Model<ICustomerDeliveryException>) ||
  mongoose.model<ICustomerDeliveryException>(
    'CustomerDeliveryException',
    customerDeliveryExceptionSchema
  );
