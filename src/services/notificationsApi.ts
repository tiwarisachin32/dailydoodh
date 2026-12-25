import type {
  NotificationCategory,
  NotificationDeviceRecord,
  NotificationListResponse,
  NotificationMarkAllReadResponse,
  NotificationMarkReadResponse,
  NotificationPreferences,
  NotificationUnreadCountResponse,
  RegisterNotificationDevicePayload,
  RegisterNotificationDeviceResponse,
  UpdateNotificationPreferencesPayload,
  UserRole,
} from '../types/api';
import { apiRequest } from './apiClient';

export function getNotificationsBasePath(role: UserRole): string {
  switch (role) {
    case 'SUPER_ADMIN':
      return '/api/admin/notifications';
    case 'SHOP_OWNER':
      return '/api/shop/notifications';
    case 'DELIVERY_EMPLOYEE':
      return '/api/employee/notifications';
    case 'CUSTOMER':
      return '/api/customer/notifications';
  }
}

export function getAllowedDeepLinkPrefix(role: UserRole): string {
  switch (role) {
    case 'SUPER_ADMIN':
      return '/admin';
    case 'SHOP_OWNER':
      return '/shop';
    case 'DELIVERY_EMPLOYEE':
      return '/employee';
    case 'CUSTOMER':
      return '/customer';
  }
}

export function isSafeRoleDeepLink(
  rawLink: string | null | undefined,
  role: UserRole
): rawLink is string {
  if (!rawLink || typeof rawLink !== 'string') return false;
  const trimmed = rawLink.trim();
  if (!trimmed || trimmed.length > 200) return false;
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return false;
  if (trimmed.includes('\\') || trimmed.includes('#') || /\s/.test(trimmed)) {
    return false;
  }
  const lower = trimmed.toLowerCase();
  if (
    lower.includes('http:') ||
    lower.includes('https:') ||
    lower.includes('javascript:') ||
    lower.includes('data:') ||
    lower.includes('vbscript:') ||
    lower.includes('upi:') ||
    lower.includes('mailto:') ||
    lower.includes('tel:') ||
    lower.includes('..')
  ) {
    return false;
  }
  let decoded = trimmed;
  try {
    decoded = decodeURIComponent(trimmed);
  } catch {
    return false;
  }
  if (
    decoded.includes('..') ||
    decoded.includes('\\') ||
    !decoded.startsWith('/') ||
    decoded.startsWith('//')
  ) {
    return false;
  }
  const pathname = decoded.split('?')[0];
  const prefix = getAllowedDeepLinkPrefix(role);
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export const notificationsApi = {
  async list(
    role: UserRole,
    params: {
      unreadOnly?: boolean;
      category?: NotificationCategory;
      limit?: number;
      cursor?: string;
    } = {}
  ): Promise<NotificationListResponse> {
    const search = new URLSearchParams();
    if (params.unreadOnly) search.set('unreadOnly', 'true');
    if (params.category) search.set('category', params.category);
    if (params.limit) search.set('limit', String(params.limit));
    if (params.cursor) search.set('cursor', params.cursor);
    const qs = search.toString();
    const res = await apiRequest<NotificationListResponse>(
      `${getNotificationsBasePath(role)}${qs ? `?${qs}` : ''}`
    );
    return res.data;
  },

  async getUnreadCount(
    role: UserRole
  ): Promise<NotificationUnreadCountResponse> {
    const res = await apiRequest<NotificationUnreadCountResponse>(
      `${getNotificationsBasePath(role)}/unread-count`
    );
    return res.data;
  },

  async markRead(
    role: UserRole,
    notificationId: string
  ): Promise<NotificationMarkReadResponse> {
    const res = await apiRequest<NotificationMarkReadResponse>(
      `${getNotificationsBasePath(role)}/${encodeURIComponent(notificationId)}/read`,
      { method: 'PATCH' }
    );
    return res.data;
  },

  async markAllRead(
    role: UserRole,
    category?: NotificationCategory
  ): Promise<NotificationMarkAllReadResponse> {
    const res = await apiRequest<NotificationMarkAllReadResponse>(
      `${getNotificationsBasePath(role)}/read-all`,
      {
        method: 'POST',
        body: JSON.stringify(category ? { category } : {}),
      }
    );
    return res.data;
  },

  async getPreferences(role: UserRole): Promise<NotificationPreferences> {
    const res = await apiRequest<NotificationPreferences>(
      `${getNotificationsBasePath(role)}/preferences`
    );
    return res.data;
  },

  async updatePreferences(
    role: UserRole,
    payload: UpdateNotificationPreferencesPayload
  ): Promise<NotificationPreferences> {
    const res = await apiRequest<NotificationPreferences>(
      `${getNotificationsBasePath(role)}/preferences`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
    return res.data;
  },

  async listDevices(
    role: UserRole
  ): Promise<{ devices: NotificationDeviceRecord[] }> {
    if (role === 'SUPER_ADMIN') {
      return { devices: [] };
    }
    const res = await apiRequest<{ devices: NotificationDeviceRecord[] }>(
      `${getNotificationsBasePath(role)}/devices`
    );
    return res.data;
  },

  async registerDevice(
    role: UserRole,
    payload: RegisterNotificationDevicePayload
  ): Promise<RegisterNotificationDeviceResponse> {
    if (role === 'SUPER_ADMIN') {
      throw new Error('Platform Admin push device registration is disabled.');
    }
    const res = await apiRequest<RegisterNotificationDeviceResponse>(
      `${getNotificationsBasePath(role)}/devices`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    return res.data;
  },

  async revokeDevice(
    role: UserRole,
    deviceIdOrInstallationId: string
  ): Promise<{ revoked: boolean }> {
    if (role === 'SUPER_ADMIN') {
      return { revoked: false };
    }
    const res = await apiRequest<{ revoked: boolean }>(
      `${getNotificationsBasePath(role)}/devices/${encodeURIComponent(deviceIdOrInstallationId)}`,
      { method: 'DELETE' }
    );
    return res.data;
  },
};

