import mongoose, { Schema, type Document, type Types } from 'mongoose';
import {
  ALL_NOTIFICATION_CATEGORIES,
  NOTIFICATION_DEFAULT_RETENTION_DAYS,
  NOTIFICATION_MAX_DEDUPE_KEY_LENGTH,
  NOTIFICATION_MAX_DEEP_LINK_LENGTH,
  NOTIFICATION_PRIORITIES,
  NOTIFICATION_SUBJECT_TYPES,
  USER_ROLES,
  type NotificationCategory,
  type NotificationPriority,
  type NotificationSubjectType,
  type UserRole,
} from '../constants/domain.ts';

export type NotificationParamValue = string | number | boolean;
export type NotificationParams = Record<string, NotificationParamValue>;

export interface INotification extends Document {
  _id: Types.ObjectId;
  shopId: Types.ObjectId | null;
  recipientType: NotificationSubjectType;
  recipientId: Types.ObjectId;
  recipientRole: UserRole;
  eventType: string;
  category: NotificationCategory;
  titleKey: string;
  bodyKey: string;
  params: NotificationParams;
  priority: NotificationPriority;
  deepLink: string | null;
  dedupeKey: string;
  readAt: Date | null;
  createdAt: Date;
  expiresAt: Date;
}

function defaultExpiryDate(): Date {
  return new Date(
    Date.now() + NOTIFICATION_DEFAULT_RETENTION_DAYS * 24 * 60 * 60 * 1000
  );
}

const notificationSchema = new Schema<INotification>(
  {
    shopId: {
      type: Schema.Types.ObjectId,
      ref: 'Shop',
      default: null,
    },
    recipientType: {
      type: String,
      enum: [NOTIFICATION_SUBJECT_TYPES.USER, NOTIFICATION_SUBJECT_TYPES.CUSTOMER],
      required: true,
    },
    recipientId: {
      type: Schema.Types.ObjectId,
      required: true,
    },
    recipientRole: {
      type: String,
      enum: [
        USER_ROLES.SUPER_ADMIN,
        USER_ROLES.SHOP_OWNER,
        USER_ROLES.DELIVERY_EMPLOYEE,
        USER_ROLES.CUSTOMER,
      ],
      required: true,
    },
    eventType: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    category: {
      type: String,
      enum: ALL_NOTIFICATION_CATEGORIES,
      required: true,
    },
    titleKey: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    bodyKey: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    params: {
      type: Schema.Types.Mixed,
      default: {},
    },
    priority: {
      type: String,
      enum: [
        NOTIFICATION_PRIORITIES.LOW,
        NOTIFICATION_PRIORITIES.NORMAL,
        NOTIFICATION_PRIORITIES.HIGH,
        NOTIFICATION_PRIORITIES.CRITICAL,
      ],
      required: true,
      default: NOTIFICATION_PRIORITIES.NORMAL,
    },
    deepLink: {
      type: String,
      default: null,
      trim: true,
      maxlength: NOTIFICATION_MAX_DEEP_LINK_LENGTH,
    },
    dedupeKey: {
      type: String,
      required: true,
      trim: true,
      maxlength: NOTIFICATION_MAX_DEDUPE_KEY_LENGTH,
    },
    readAt: {
      type: Date,
      default: null,
    },
    createdAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    expiresAt: {
      type: Date,
      required: true,
      default: defaultExpiryDate,
    },
  },
  {
    timestamps: false,
    versionKey: false,
    minimize: false,
  }
);

notificationSchema.pre('validate', function () {
  if (this.recipientRole === USER_ROLES.SUPER_ADMIN) {
    if (this.shopId !== null && this.shopId !== undefined) {
      this.invalidate('shopId', 'shopId must be null for SUPER_ADMIN notifications.');
    }
  } else if (!this.shopId) {
    this.invalidate(
      'shopId',
      'shopId is required for all shop-scoped recipient notifications.'
    );
  }
});

// Recipient-scoped deduplication prevents duplicate notifications on retries or concurrent triggers.
notificationSchema.index(
  { recipientType: 1, recipientId: 1, dedupeKey: 1 },
  { unique: true, name: 'uniq_recipient_dedupe' }
);

// Cursor-friendly listing index scoped by tenant and recipient.
notificationSchema.index(
  { shopId: 1, recipientType: 1, recipientId: 1, createdAt: -1, _id: -1 },
  { name: 'idx_recipient_inbox_cursor' }
);

// Partial unread index keeps unread badge counts fast while minimizing Atlas index footprint.
notificationSchema.index(
  { shopId: 1, recipientType: 1, recipientId: 1, readAt: 1 },
  {
    partialFilterExpression: { readAt: null },
    name: 'idx_recipient_unread_partial',
  }
);

// Automatic TTL purge after retention window (default 60 days).
notificationSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0, name: 'ttl_notification_expiry' }
);

export const NotificationModel =
  (mongoose.models.Notification as mongoose.Model<INotification>) ||
  mongoose.model<INotification>('Notification', notificationSchema);
