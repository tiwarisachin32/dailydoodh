import type { Request, Response } from 'express';
import type {
  NotificationCategory,
  SupportedLocale,
} from '../constants/domain.ts';
import type { NotificationCategoryPreferences } from '../models/index.ts';
import {
  listActiveDevicesForSubject,
  registerOrRotateDeviceToken,
  revokeDeviceTokenForSubject,
} from '../services/notificationDeviceService.ts';
import {
  buildRecipientContextFromAuth,
  getNotificationPreferencesForRecipient,
  getUnreadCountForRecipient,
  listNotificationsForRecipient,
  markAllNotificationsReadForRecipient,
  markNotificationReadForRecipient,
  updateNotificationPreferencesForRecipient,
} from '../services/notificationService.ts';
import type { NotificationDevicePlatform } from '../constants/domain.ts';
import { sendSuccess } from '../utils/response.ts';

function getAuthRecipient(req: Request) {
  return buildRecipientContextFromAuth(req.auth!);
}

export async function handleListNotifications(
  req: Request,
  res: Response
): Promise<void> {
  const recipient = getAuthRecipient(req);
  const query = req.query as {
    unreadOnly?: boolean;
    category?: NotificationCategory;
    limit?: number;
    cursor?: string;
  };
  const result = await listNotificationsForRecipient(recipient, query);
  sendSuccess(res, result);
}

export async function handleGetNotificationUnreadCount(
  req: Request,
  res: Response
): Promise<void> {
  const recipient = getAuthRecipient(req);
  const unreadCount = await getUnreadCountForRecipient(recipient);
  sendSuccess(res, { unreadCount });
}

export async function handleMarkNotificationRead(
  req: Request,
  res: Response
): Promise<void> {
  const recipient = getAuthRecipient(req);
  const { id } = req.params as { id: string };
  const result = await markNotificationReadForRecipient(recipient, id);
  sendSuccess(res, result);
}

export async function handleMarkAllNotificationsRead(
  req: Request,
  res: Response
): Promise<void> {
  const recipient = getAuthRecipient(req);
  const body = (req.body ?? {}) as { category?: NotificationCategory };
  const result = await markAllNotificationsReadForRecipient(
    recipient,
    body.category
  );
  sendSuccess(res, result);
}

export async function handleGetNotificationPreferences(
  req: Request,
  res: Response
): Promise<void> {
  const recipient = getAuthRecipient(req);
  const preferences = await getNotificationPreferencesForRecipient(recipient);
  sendSuccess(res, preferences);
}

export async function handleUpdateNotificationPreferences(
  req: Request,
  res: Response
): Promise<void> {
  const recipient = getAuthRecipient(req);
  const body = req.body as {
    inAppEnabled?: boolean;
    pushEnabled?: boolean;
    categories?: NotificationCategoryPreferences;
    language?: SupportedLocale;
    quietHours?: {
      enabled?: boolean;
      startHhMm?: string;
      endHhMm?: string;
    };
  };
  const preferences = await updateNotificationPreferencesForRecipient(
    recipient,
    body
  );
  sendSuccess(res, preferences);
}

export async function handleRegisterNotificationDevice(
  req: Request,
  res: Response
): Promise<void> {
  const recipient = getAuthRecipient(req);
  const body = req.body as {
    token: string;
    installationId: string;
    platform?: NotificationDevicePlatform;
    language?: SupportedLocale;
    deviceLabel?: string | null;
    appVersion?: string | null;
  };
  const nativeSessionId = req.auth?.nativeSessionId ?? null;
  const result = await registerOrRotateDeviceToken(recipient, {
    ...body,
    nativeSessionId,
  });
  sendSuccess(res, result, 200);
}

export async function handleListNotificationDevices(
  req: Request,
  res: Response
): Promise<void> {
  const recipient = getAuthRecipient(req);
  const devices = await listActiveDevicesForSubject(recipient);
  sendSuccess(res, { devices });
}

export async function handleRevokeNotificationDevice(
  req: Request,
  res: Response
): Promise<void> {
  const recipient = getAuthRecipient(req);
  const { deviceId } = req.params as { deviceId: string };
  const result = await revokeDeviceTokenForSubject(recipient, deviceId);
  sendSuccess(res, result);
}

