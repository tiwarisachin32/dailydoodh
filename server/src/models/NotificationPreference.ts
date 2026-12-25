import mongoose, { Schema, type Document, type Types } from 'mongoose';
import {
  DEFAULT_LOCALE,
  NOTIFICATION_SUBJECT_TYPES,
  SUPPORTED_LOCALES,
  type NotificationCategory,
  type NotificationSubjectType,
  type SupportedLocale,
} from '../constants/domain.ts';

export type NotificationCategoryPreferences = Partial<
  Record<NotificationCategory, boolean>
>;

export interface INotificationQuietHours {
  enabled: boolean;
  startHhMm: string;
  endHhMm: string;
}

export interface INotificationPreference extends Document {
  _id: Types.ObjectId;
  subjectType: NotificationSubjectType;
  subjectId: Types.ObjectId;
  shopId: Types.ObjectId | null;
  inAppEnabled: boolean;
  pushEnabled: boolean;
  categories: NotificationCategoryPreferences;
  language: SupportedLocale;
  quietHours: INotificationQuietHours;
  updatedAt: Date;
}

const hhMmPattern = /^([01]\d|2[0-3]):[0-5]\d$/;

const categoriesSubSchema = new Schema<NotificationCategoryPreferences>(
  {
    DELIVERY: { type: Boolean },
    BILLING: { type: Boolean },
    PAYMENT: { type: Boolean },
    REQUEST: { type: Boolean },
    SCHEDULE: { type: Boolean },
    ACCOUNT: { type: Boolean },
    SECURITY: { type: Boolean },
    SUBSCRIPTION: { type: Boolean },
    SYSTEM: { type: Boolean },
  },
  { _id: false, versionKey: false }
);

const quietHoursSubSchema = new Schema<INotificationQuietHours>(
  {
    enabled: { type: Boolean, required: true, default: false },
    startHhMm: {
      type: String,
      required: true,
      default: '22:00',
      match: hhMmPattern,
    },
    endHhMm: {
      type: String,
      required: true,
      default: '06:00',
      match: hhMmPattern,
    },
  },
  { _id: false, versionKey: false }
);

const notificationPreferenceSchema = new Schema<INotificationPreference>(
  {
    subjectType: {
      type: String,
      enum: [NOTIFICATION_SUBJECT_TYPES.USER, NOTIFICATION_SUBJECT_TYPES.CUSTOMER],
      required: true,
    },
    subjectId: {
      type: Schema.Types.ObjectId,
      required: true,
    },
    shopId: {
      type: Schema.Types.ObjectId,
      ref: 'Shop',
      default: null,
    },
    inAppEnabled: {
      type: Boolean,
      required: true,
      default: true,
    },
    pushEnabled: {
      type: Boolean,
      required: true,
      default: true,
    },
    categories: {
      type: categoriesSubSchema,
      default: () => ({}),
    },
    language: {
      type: String,
      enum: SUPPORTED_LOCALES,
      required: true,
      default: DEFAULT_LOCALE,
    },
    quietHours: {
      type: quietHoursSubSchema,
      required: true,
      default: () => ({
        enabled: false,
        startHhMm: '22:00',
        endHhMm: '06:00',
      }),
    },
  },
  {
    timestamps: { createdAt: false, updatedAt: true },
    versionKey: false,
  }
);

notificationPreferenceSchema.index(
  { subjectType: 1, subjectId: 1 },
  { unique: true, name: 'uniq_preference_subject' }
);

export const NotificationPreferenceModel =
  (mongoose.models.NotificationPreference as mongoose.Model<INotificationPreference>) ||
  mongoose.model<INotificationPreference>(
    'NotificationPreference',
    notificationPreferenceSchema
  );
