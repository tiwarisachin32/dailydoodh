import mongoose, { Schema, type Document, type Types } from 'mongoose';
import {
  DEFAULT_LOCALE,
  NOTIFICATION_DEVICE_PLATFORMS,
  NOTIFICATION_DEVICE_REVOCATION_REASONS,
  NOTIFICATION_DEVICE_TOKEN_RETENTION_DAYS,
  NOTIFICATION_DEVICE_TOKEN_STATUS,
  NOTIFICATION_PUSH_ALLOWED_ROLES,
  NOTIFICATION_SUBJECT_TYPES,
  SUPPORTED_LOCALES,
  type NotificationDevicePlatform,
  type NotificationDeviceRevocationReason,
  type NotificationDeviceTokenStatus,
  type NotificationSubjectType,
  type SupportedLocale,
  type UserRole,
} from '../constants/domain.ts';

export interface INotificationDeviceToken extends Document {
  _id: Types.ObjectId;
  shopId: Types.ObjectId;
  subjectType: NotificationSubjectType;
  subjectId: Types.ObjectId;
  role: UserRole;
  installationId: string;
  nativeSessionId: Types.ObjectId | null;
  /** AES-256-GCM encrypted FCM registration token; never selected or returned to clients. */
  tokenEncrypted: string;
  /** SHA-256 hex digest of the raw FCM token for unique indexing and safe logging/dedupe. */
  tokenHash: string;
  platform: NotificationDevicePlatform;
  language: SupportedLocale;
  deviceLabel: string | null;
  appVersion: string | null;
  status: NotificationDeviceTokenStatus;
  revokedReason: NotificationDeviceRevocationReason | null;
  revokedAt: Date | null;
  lastActiveAt: Date;
  lastErrorCode: string | null;
  createdAt: Date;
  updatedAt: Date;
  expiresAt: Date;
}

function defaultDeviceTokenExpiry(): Date {
  return new Date(
    Date.now() + NOTIFICATION_DEVICE_TOKEN_RETENTION_DAYS * 24 * 60 * 60 * 1000
  );
}

const notificationDeviceTokenSchema = new Schema<INotificationDeviceToken>(
  {
    shopId: {
      type: Schema.Types.ObjectId,
      ref: 'Shop',
      required: true,
    },
    subjectType: {
      type: String,
      enum: [
        NOTIFICATION_SUBJECT_TYPES.USER,
        NOTIFICATION_SUBJECT_TYPES.CUSTOMER,
      ],
      required: true,
    },
    subjectId: {
      type: Schema.Types.ObjectId,
      required: true,
    },
    role: {
      type: String,
      enum: NOTIFICATION_PUSH_ALLOWED_ROLES,
      required: true,
    },
    installationId: {
      type: String,
      required: true,
      trim: true,
      minlength: 8,
      maxlength: 128,
    },
    nativeSessionId: {
      type: Schema.Types.ObjectId,
      ref: 'NativeAuthSession',
      default: null,
    },
    tokenEncrypted: {
      type: String,
      required: true,
      select: false,
      maxlength: 8192,
    },
    tokenHash: {
      type: String,
      required: true,
      trim: true,
      minlength: 64,
      maxlength: 64,
    },
    platform: {
      type: String,
      enum: Object.values(NOTIFICATION_DEVICE_PLATFORMS),
      required: true,
      default: NOTIFICATION_DEVICE_PLATFORMS.ANDROID,
    },
    language: {
      type: String,
      enum: SUPPORTED_LOCALES,
      required: true,
      default: DEFAULT_LOCALE,
    },
    deviceLabel: {
      type: String,
      trim: true,
      maxlength: 80,
      default: null,
    },
    appVersion: {
      type: String,
      trim: true,
      maxlength: 40,
      default: null,
    },
    status: {
      type: String,
      enum: Object.values(NOTIFICATION_DEVICE_TOKEN_STATUS),
      required: true,
      default: NOTIFICATION_DEVICE_TOKEN_STATUS.ACTIVE,
    },
    revokedReason: {
      type: String,
      enum: [...Object.values(NOTIFICATION_DEVICE_REVOCATION_REASONS), null],
      default: null,
    },
    revokedAt: {
      type: Date,
      default: null,
    },
    lastActiveAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    lastErrorCode: {
      type: String,
      trim: true,
      maxlength: 80,
      default: null,
    },
    expiresAt: {
      type: Date,
      required: true,
      default: defaultDeviceTokenExpiry,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Globally unique hash enables atomic shared-device reassignment across accounts.
notificationDeviceTokenSchema.index(
  { tokenHash: 1 },
  { unique: true, name: 'uniq_device_token_hash' }
);

// Fast lookup of active devices per recipient sorted by recency (for dispatch & max-5 cap).
notificationDeviceTokenSchema.index(
  { subjectType: 1, subjectId: 1, status: 1, lastActiveAt: -1 },
  { name: 'idx_device_subject_status_active' }
);

// Fast rotation/cleanup for a specific installation belonging to an authenticated subject.
notificationDeviceTokenSchema.index(
  { subjectType: 1, subjectId: 1, installationId: 1 },
  { name: 'idx_device_subject_installation' }
);

// Fast shop-wide revocation on shop suspension/deactivation.
notificationDeviceTokenSchema.index(
  { shopId: 1, status: 1 },
  { name: 'idx_device_shop_status' }
);

// Fast session-bound revocation on native logout/refresh-family revocation.
notificationDeviceTokenSchema.index(
  { nativeSessionId: 1 },
  { sparse: true, name: 'idx_device_native_session' }
);

// Automatic cleanup of expired/revoked device token records.
notificationDeviceTokenSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0, name: 'ttl_device_token_expiry' }
);

export const NotificationDeviceTokenModel =
  (mongoose.models
    .NotificationDeviceToken as mongoose.Model<INotificationDeviceToken>) ||
  mongoose.model<INotificationDeviceToken>(
    'NotificationDeviceToken',
    notificationDeviceTokenSchema
  );
