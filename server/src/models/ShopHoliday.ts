import mongoose, { Schema, type Document, type Types } from 'mongoose';
import {
  EXCEPTION_APPLICABLE_SHIFTS,
  OPERATIONAL_EXCEPTION_STATUS,
  type ExceptionApplicableShift,
  type OperationalExceptionStatus,
} from '../constants/domain.ts';

export interface IShopHoliday extends Document {
  _id: Types.ObjectId;
  shopId: Types.ObjectId;
  holidayName: string;
  startDate: string; // YYYY-MM-DD (IST)
  endDateInclusive: string; // YYYY-MM-DD (IST)
  applicableShift: ExceptionApplicableShift;
  reason: string;
  notes?: string | null;
  status: OperationalExceptionStatus;
  version: number;
  createdBy: Types.ObjectId;
  updatedBy: Types.ObjectId;
  cancelledBy?: Types.ObjectId | null;
  cancelledAt?: Date | null;
  cancellationReason?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const shopHolidaySchema = new Schema<IShopHoliday>(
  {
    shopId: {
      type: Schema.Types.ObjectId,
      ref: 'Shop',
      required: true,
    },
    holidayName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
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
    status: {
      type: String,
      enum: Object.values(OPERATIONAL_EXCEPTION_STATUS),
      default: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
      required: true,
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

shopHolidaySchema.index({ shopId: 1, startDate: 1, endDateInclusive: 1 });
shopHolidaySchema.index({ shopId: 1, status: 1, startDate: 1 });

export const ShopHolidayModel =
  (mongoose.models.ShopHoliday as mongoose.Model<IShopHoliday>) ||
  mongoose.model<IShopHoliday>('ShopHoliday', shopHolidaySchema);
