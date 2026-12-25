import { cert, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getMessaging, type Message } from 'firebase-admin/messaging';
import { env } from '../config/env.ts';
import {
  NOTIFICATION_DEVICE_REVOCATION_REASONS,
  type AndroidNotificationChannelId,
  type NotificationDeviceRevocationReason,
} from '../constants/domain.ts';

export interface FcmServiceAccountCredentials {
  projectId: string;
  clientEmail: string;
  privateKey: string;
}

export interface FcmDeviceMessage {
  token: string;
  title: string;
  body: string;
  channelId: AndroidNotificationChannelId;
  collapseTag: string;
  priority: 'high' | 'normal';
  data: Record<string, string>;
}

export type FcmSendOutcome =
  | {
      status: 'SENT';
      messageId: string;
    }
  | {
      status: 'INVALID_TOKEN';
      errorCode: string;
      revocationReason: NotificationDeviceRevocationReason;
    }
  | {
      status: 'RETRYABLE_FAILURE';
      errorCode: string;
    }
  | {
      status: 'PERMANENT_FAILURE';
      errorCode: string;
    }
  | {
      status: 'DISABLED';
      errorCode: 'PUSH_DISABLED';
    }
  | {
      status: 'UNCONFIGURED';
      errorCode: 'FCM_NOT_CONFIGURED';
    };

export type FcmSenderFn = (message: FcmDeviceMessage) => Promise<FcmSendOutcome>;

const FCM_APP_NAME = 'dailydoodh-fcm-push';

let cachedApp: App | null = null;
let cachedCredentialsSignature: string | null = null;
let testSenderOverride: FcmSenderFn | null = null;

function parseServiceAccountFromEnv(): FcmServiceAccountCredentials | null {
  if (env.fcmServiceAccountJson) {
    try {
      const parsed = JSON.parse(env.fcmServiceAccountJson) as {
        project_id?: unknown;
        client_email?: unknown;
        private_key?: unknown;
      };
      const projectId =
        typeof parsed.project_id === 'string' ? parsed.project_id.trim() : '';
      const clientEmail =
        typeof parsed.client_email === 'string' ? parsed.client_email.trim() : '';
      const privateKey =
        typeof parsed.private_key === 'string'
          ? parsed.private_key.replace(/\\n/g, '\n').trim()
          : '';
      if (
        projectId &&
        clientEmail &&
        privateKey.includes('BEGIN PRIVATE KEY')
      ) {
        return { projectId, clientEmail, privateKey };
      }
      return null;
    } catch {
      return null;
    }
  }

  if (env.fcmProjectId && env.fcmClientEmail && env.fcmPrivateKey) {
    if (!env.fcmPrivateKey.includes('BEGIN PRIVATE KEY')) {
      return null;
    }
    return {
      projectId: env.fcmProjectId,
      clientEmail: env.fcmClientEmail,
      privateKey: env.fcmPrivateKey,
    };
  }

  return null;
}

/**
 * Returns true only when valid server-side FCM HTTP v1 credentials are configured
 * (or a test sender mock is installed). Never exposes credential contents.
 */
export function isFcmConfigured(): boolean {
  if (testSenderOverride) {
    return true;
  }
  return parseServiceAccountFromEnv() !== null;
}

/**
 * Returns true only when BOTH in-app and push rollout flags are enabled
 * AND FCM credentials are configured.
 */
export function isPushDeliveryActive(): boolean {
  return (
    env.enableInAppNotifications &&
    env.enablePushNotifications &&
    isFcmConfigured()
  );
}

function getOrInitializeFcmApp(): App | null {
  const credentials = parseServiceAccountFromEnv();
  if (!credentials) {
    return null;
  }

  const signature = `${credentials.projectId}:${credentials.clientEmail}`;
  if (cachedApp && cachedCredentialsSignature === signature) {
    return cachedApp;
  }

  const existing = getApps().find((app) => app.name === FCM_APP_NAME);
  if (existing && cachedCredentialsSignature === signature) {
    cachedApp = existing;
    return existing;
  }

  cachedApp =
    existing ??
    initializeApp(
      {
        credential: cert({
          projectId: credentials.projectId,
          clientEmail: credentials.clientEmail,
          privateKey: credentials.privateKey,
        }),
        projectId: credentials.projectId,
      },
      FCM_APP_NAME
    );
  cachedCredentialsSignature = signature;
  return cachedApp;
}

export function classifyFcmError(error: unknown): Exclude<FcmSendOutcome, { status: 'SENT' }> {
  const errObj = error as { code?: unknown; errorInfo?: { code?: unknown } } | null;
  const rawCode =
    typeof errObj?.code === 'string'
      ? errObj.code
      : typeof errObj?.errorInfo?.code === 'string'
        ? errObj.errorInfo.code
        : 'UNKNOWN_FCM_ERROR';

  const code = rawCode.toUpperCase().replace(/[^A-Z0-9/_-]/g, '').slice(0, 80);

  if (
    code === 'MESSAGING/REGISTRATION-TOKEN-NOT-REGISTERED' ||
    code === 'UNREGISTERED'
  ) {
    return {
      status: 'INVALID_TOKEN',
      errorCode: 'FCM_UNREGISTERED',
      revocationReason: NOTIFICATION_DEVICE_REVOCATION_REASONS.FCM_UNREGISTERED,
    };
  }

  if (
    code === 'MESSAGING/INVALID-REGISTRATION-TOKEN' ||
    code === 'MESSAGING/INVALID-RECIPIENT' ||
    code === 'INVALID_ARGUMENT'
  ) {
    return {
      status: 'INVALID_TOKEN',
      errorCode: 'FCM_INVALID_ARGUMENT',
      revocationReason:
        NOTIFICATION_DEVICE_REVOCATION_REASONS.FCM_INVALID_ARGUMENT,
    };
  }

  if (
    code === 'MESSAGING/MISMATCHED-CREDENTIAL' ||
    code === 'SENDER_ID_MISMATCH'
  ) {
    return {
      status: 'INVALID_TOKEN',
      errorCode: 'FCM_SENDER_MISMATCH',
      revocationReason:
        NOTIFICATION_DEVICE_REVOCATION_REASONS.FCM_SENDER_MISMATCH,
    };
  }

  if (
    code === 'MESSAGING/UNAVAILABLE' ||
    code === 'MESSAGING/SERVER-UNAVAILABLE' ||
    code === 'MESSAGING/INTERNAL-ERROR' ||
    code === 'MESSAGING/MESSAGE-RATE-EXCEEDED' ||
    code === 'MESSAGING/DEVICE-MESSAGE-RATE-EXCEEDED' ||
    code === 'MESSAGING/QUOTA-EXCEEDED' ||
    code === 'UNAVAILABLE' ||
    code === 'INTERNAL' ||
    code === 'RESOURCE_EXHAUSTED' ||
    code === 'DEADLINE_EXCEEDED' ||
    code === 'ETIMEDOUT' ||
    code === 'ECONNRESET' ||
    code === 'ENOTFOUND' ||
    code === 'EAI_AGAIN'
  ) {
    return {
      status: 'RETRYABLE_FAILURE',
      errorCode: code || 'FCM_RETRYABLE_ERROR',
    };
  }

  return {
    status: 'PERMANENT_FAILURE',
    errorCode: code || 'FCM_PERMANENT_ERROR',
  };
}

/**
 * Sends a single Android push message using FCM HTTP v1 via Firebase Admin SDK.
 * Never enables Firebase Auth, Firestore, or Analytics. Never logs tokens or credentials.
 */
export async function sendFcmToDevice(
  message: FcmDeviceMessage
): Promise<FcmSendOutcome> {
  if (!env.enableInAppNotifications || !env.enablePushNotifications) {
    return { status: 'DISABLED', errorCode: 'PUSH_DISABLED' };
  }

  if (testSenderOverride) {
    return testSenderOverride(message);
  }

  const app = getOrInitializeFcmApp();
  if (!app) {
    return { status: 'UNCONFIGURED', errorCode: 'FCM_NOT_CONFIGURED' };
  }

  const fcmPayload: Message = {
    token: message.token,
    notification: {
      title: message.title,
      body: message.body,
    },
    data: message.data,
    android: {
      priority: message.priority,
      ttl: 24 * 60 * 60 * 1000,
      collapseKey: message.collapseTag.slice(0, 64),
      notification: {
        channelId: message.channelId,
        tag: message.collapseTag.slice(0, 64),
        sound: 'default',
      },
    },
  };

  try {
    const messageId = await getMessaging(app).send(fcmPayload);
    return { status: 'SENT', messageId };
  } catch (error) {
    return classifyFcmError(error);
  }
}

export function setFcmSenderForTesting(sender: FcmSenderFn | null): void {
  testSenderOverride = sender;
}

export function resetFcmClientForTesting(): void {
  testSenderOverride = null;
  cachedApp = null;
  cachedCredentialsSignature = null;
}
