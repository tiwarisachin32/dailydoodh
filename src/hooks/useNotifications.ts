import { useEffect, useState } from 'react';
import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useAuth } from './useAuth';
import { useOnlineStatus } from './useOnlineStatus';
import { notificationsApi } from '../services/notificationsApi';
import type {
  NotificationCategory,
  UpdateNotificationPreferencesPayload,
} from '../types/api';

const UNREAD_POLL_INTERVAL_MS = 60_000;

function useDocumentVisible(): boolean {
  const [isVisible, setIsVisible] = useState<boolean>(() => {
    if (typeof document === 'undefined') return true;
    return document.visibilityState !== 'hidden';
  });

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const handleVisibility = () => {
      setIsVisible(document.visibilityState !== 'hidden');
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  return isVisible;
}

export function getNotificationsScopeKey(
  userId: string | undefined,
  role: string | undefined,
  shopId: string | undefined
) {
  return ['notifications', userId ?? 'anon', role ?? 'none', shopId ?? 'platform'] as const;
}

export function useNotificationUnreadCount() {
  const { user, shop, inAppNotificationsEnabled } = useAuth();
  const { isOnline } = useOnlineStatus();
  const isVisible = useDocumentVisible();
  const enabled = Boolean(user && inAppNotificationsEnabled);
  const scopeKey = getNotificationsScopeKey(user?._id, user?.role, shop?._id);

  return useQuery({
    queryKey: [...scopeKey, 'unread-count'],
    queryFn: () => notificationsApi.getUnreadCount(user!.role),
    enabled: enabled && isOnline,
    staleTime: 30_000,
    refetchOnWindowFocus: true,
    refetchIntervalInBackground: false,
    refetchInterval: enabled && isOnline && isVisible ? UNREAD_POLL_INTERVAL_MS : false,
    retry: 1,
  });
}

export function useNotificationsList(options: {
  unreadOnly: boolean;
  category?: NotificationCategory;
  limit?: number;
  cursor?: string;
  open: boolean;
}) {
  const { user, shop, inAppNotificationsEnabled } = useAuth();
  const { isOnline } = useOnlineStatus();
  const enabled = Boolean(user && inAppNotificationsEnabled && options.open);
  const scopeKey = getNotificationsScopeKey(user?._id, user?.role, shop?._id);

  return useQuery({
    queryKey: [
      ...scopeKey,
      'list',
      options.unreadOnly ? 'unread' : 'all',
      options.category ?? 'ALL',
      options.limit ?? 20,
      options.cursor ?? 'start',
    ],
    queryFn: () =>
      notificationsApi.list(user!.role, {
        unreadOnly: options.unreadOnly,
        category: options.category,
        limit: options.limit ?? 20,
        cursor: options.cursor,
      }),
    enabled: enabled && isOnline,
    staleTime: 15_000,
    retry: 1,
  });
}

export function useMarkNotificationRead() {
  const { user, shop } = useAuth();
  const queryClient = useQueryClient();
  const scopeKey = getNotificationsScopeKey(user?._id, user?.role, shop?._id);

  return useMutation({
    mutationFn: (notificationId: string) =>
      notificationsApi.markRead(user!.role, notificationId),
    onSuccess: (data) => {
      queryClient.setQueryData([...scopeKey, 'unread-count'], {
        unreadCount: data.unreadCount,
      });
      void queryClient.invalidateQueries({ queryKey: [...scopeKey, 'list'] });
    },
  });
}

export function useMarkAllNotificationsRead() {
  const { user, shop } = useAuth();
  const queryClient = useQueryClient();
  const scopeKey = getNotificationsScopeKey(user?._id, user?.role, shop?._id);

  return useMutation({
    mutationFn: (category?: NotificationCategory) =>
      notificationsApi.markAllRead(user!.role, category),
    onSuccess: (data) => {
      queryClient.setQueryData([...scopeKey, 'unread-count'], {
        unreadCount: data.unreadCount,
      });
      void queryClient.invalidateQueries({ queryKey: [...scopeKey, 'list'] });
    },
  });
}

export function useNotificationPreferences() {
  const { user, shop, inAppNotificationsEnabled } = useAuth();
  const { isOnline } = useOnlineStatus();
  const enabled = Boolean(user && inAppNotificationsEnabled);
  const scopeKey = getNotificationsScopeKey(user?._id, user?.role, shop?._id);

  return useQuery({
    queryKey: [...scopeKey, 'preferences'],
    queryFn: () => notificationsApi.getPreferences(user!.role),
    enabled: enabled && isOnline,
    staleTime: 60_000,
    retry: 1,
  });
}

export function useUpdateNotificationPreferences() {
  const { user, shop } = useAuth();
  const queryClient = useQueryClient();
  const scopeKey = getNotificationsScopeKey(user?._id, user?.role, shop?._id);

  return useMutation({
    mutationFn: (payload: UpdateNotificationPreferencesPayload) =>
      notificationsApi.updatePreferences(user!.role, payload),
    onSuccess: (updated) => {
      queryClient.setQueryData([...scopeKey, 'preferences'], updated);
    },
  });
}
