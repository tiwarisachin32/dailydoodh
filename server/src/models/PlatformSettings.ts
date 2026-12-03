import mongoose, { Schema, type Document, type Types } from 'mongoose';
import {
  DEFAULT_CURRENCY,
  DEFAULT_GRACE_PERIOD_DAYS,
  DEFAULT_TIMEZONE,
  DEFAULT_TRIAL_MONTHS,
} from '../constants/domain.ts';

export interface IPlatformSettings extends Document {
  _id: Types.ObjectId;
  singletonKey: string;
  applicationName: string;
  trialDurationMonths: number;
  gracePeriodDays: number;
  defaultCurrency: string;
  defaultTimezone: string;
  supportEmail: string;
  supportMobile: string;
  maintenanceMode: boolean;
  updatedAt: Date;
}

const platformSettingsSchema = new Schema<IPlatformSettings>(
  {
    singletonKey: {
      type: String,
      default: 'GLOBAL',
      unique: true,
      required: true,
    },
    applicationName: {
      type: String,
      default: 'DailyDoodh',
      required: true,
      trim: true,
    },
    trialDurationMonths: {
      type: Number,
      default: DEFAULT_TRIAL_MONTHS,
      min: 1,
      max: 12,
      required: true,
    },
    gracePeriodDays: {
      type: Number,
      default: DEFAULT_GRACE_PERIOD_DAYS,
      min: 0,
      max: 60,
      required: true,
    },
    defaultCurrency: {
      type: String,
      default: DEFAULT_CURRENCY,
      uppercase: true,
      trim: true,
      required: true,
    },
    defaultTimezone: {
      type: String,
      default: DEFAULT_TIMEZONE,
      trim: true,
      required: true,
    },
    supportEmail: {
      type: String,
      default: '',
      lowercase: true,
      trim: true,
    },
    supportMobile: {
      type: String,
      default: '',
      trim: true,
    },
    maintenanceMode: {
      type: Boolean,
      default: false,
      required: true,
    },
  },
  {
    timestamps: { createdAt: false, updatedAt: true },
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        delete ret.__v;
        delete ret.singletonKey;
        return ret;
      },
    },
  }
);

export const PlatformSettingsModel =
  (mongoose.models.PlatformSettings as mongoose.Model<IPlatformSettings>) ||
  mongoose.model<IPlatformSettings>('PlatformSettings', platformSettingsSchema);
