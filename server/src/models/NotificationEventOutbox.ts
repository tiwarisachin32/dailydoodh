import mongoose, { Schema, type Document, type Types } from 'mongoose';
import {
  NOTIFICATION_OUTBOX_CHANNELS,
  type NotificationOutboxChannel,
} from '../constants/domain.ts';

export const NOTIFICATION_OUTBOX_STATUS = {
  PENDING: 'PENDING',
  PROCESSING: 'PROCESSING',
  COMPLETED: 'COMPLETED',
  FAILED: 'FAILED',
} as const;

export type NotificationOutboxStatus =
  (typeof NOTIFICATION_OUTBOX_STATUS)[keyof typeof NOTIFICATION_OUTBOX_STATUS];

export interface INotificationEventOutbox extends Document {
  _id: Types.ObjectId;
  eventId: string;
  eventType: string;
  channel: NotificationOutboxChannel;
  shopId: Types.ObjectId | null;
  payload: Record<string, unknown>;
  /** SHA-256 token hashes already sent successfully for this outbox push job (per-device dedupe). */
  sentTokenHashes?: string[];
  status: NotificationOutboxStatus;
  attempts: number;
  maxAttempts: number;
  nextAttemptAt: Date;
  leaseExpiresAt: Date | null;
  lastErrorCode: string | null;
  processedAt: Date | null;
  createdAt: Date;
  expiresAt: Date;
}

export const NOTIFICATION_OUTBOX_COMPLETED_TTL_DAYS = 7;
export const NOTIFICATION_OUTBOX_FAILED_TTL_DAYS = 14;
export const NOTIFICATION_OUTBOX_DEFAULT_MAX_ATTEMPTS = 5;

function defaultOutboxExpiry(): Date {
  return new Date(
    Date.now() + NOTIFICATION_OUTBOX_FAILED_TTL_DAYS * 24 * 60 * 60 * 1000
  );
}

const notificationEventOutboxSchema = new Schema<INotificationEventOutbox>(
  {
    eventId: {
      type: String,
      required: true,
      trim: true,
      maxlength: 180,
    },
    eventType: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    channel: {
      type: String,
      enum: Object.values(NOTIFICATION_OUTBOX_CHANNELS),
      required: true,
      default: NOTIFICATION_OUTBOX_CHANNELS.IN_APP,
    },
    shopId: {
      type: Schema.Types.ObjectId,
      ref: 'Shop',
      default: null,
    },
    payload: {
      type: Schema.Types.Mixed,
      default: () => ({}),
    },
    sentTokenHashes: {
      type: [String],
      default: undefined,
    },
    status: {
      type: String,
      enum: [
        NOTIFICATION_OUTBOX_STATUS.PENDING,
        NOTIFICATION_OUTBOX_STATUS.PROCESSING,
        NOTIFICATION_OUTBOX_STATUS.COMPLETED,
        NOTIFICATION_OUTBOX_STATUS.FAILED,
      ],
      required: true,
      default: NOTIFICATION_OUTBOX_STATUS.PENDING,
    },
    attempts: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    maxAttempts: {
      type: Number,
      required: true,
      default: NOTIFICATION_OUTBOX_DEFAULT_MAX_ATTEMPTS,
      min: 1,
      max: 10,
    },
    nextAttemptAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    leaseExpiresAt: {
      type: Date,
      default: null,
    },
    lastErrorCode: {
      type: String,
      default: null,
      maxlength: 80,
    },
    processedAt: {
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
      default: defaultOutboxExpiry,
    },
  },
  {
    timestamps: false,
    versionKey: false,
    minimize: false,
  }
);

// Unique event ID prevents duplicate processing across retries and concurrent workers.
notificationEventOutboxSchema.index(
  { eventId: 1 },
  { unique: true, name: 'uniq_outbox_event_id' }
);

// Supports fast claiming of due PENDING and stale-lease PROCESSING events by channel.
notificationEventOutboxSchema.index(
  { status: 1, nextAttemptAt: 1, leaseExpiresAt: 1 },
  { name: 'idx_outbox_due_lease' }
);

notificationEventOutboxSchema.index(
  { channel: 1, status: 1, nextAttemptAt: 1 },
  { name: 'idx_outbox_channel_status_due' }
);

// Automatically cleans up processed/expired outbox documents to minimize Atlas storage.
notificationEventOutboxSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0, name: 'ttl_outbox_expiry' }
);

export const NotificationEventOutboxModel =
  (mongoose.models
    .NotificationEventOutbox as mongoose.Model<INotificationEventOutbox>) ||
  mongoose.model<INotificationEventOutbox>(
    'NotificationEventOutbox',
    notificationEventOutboxSchema
  );
