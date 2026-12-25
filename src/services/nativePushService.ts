import type { PluginListenerHandle } from '@capacitor/core';
import {
  PushNotifications,
  type ActionPerformed,
  type Channel,
  type PermissionStatus,
  type PushNotificationSchema,
  type Token,
} from '@capacitor/push-notifications';
import i18n, { getCurrentLocale } from '../i18n';
import type { SupportedLocale, UserRole } from '../types/api';
import { isNativeCapacitorPlatform } from './apiConfig';
import { isSafeRoleDeepLink, notificationsApi } from './notificationsApi';

const INSTALLATION_ID_STORAGE_KEY = 'dd_push_installation_id';

export const ANDROID_PUSH_CHANNEL_IDS = {
  MILK_DELIVERY: 'milk_delivery',
  BILLING_PAYMENTS: 'billing_payments',
  REQUESTS_UPDATES: 'requests_updates',
  SECURITY_ALERTS: 'security_alerts',
} as const;

export type PushPermissionState =
  | 'granted'
  | 'prompt'
  | 'prompt-with-rationale'
  | 'denied'
  | 'unsupported';

export interface ForegroundPushBannerPayload {
  id: string;
  title: string;
  body: string;
  deepLink: string | null;
  notificationId: string | null;
}

export interface PendingPushDeepLink {
  deepLink: string;
  role: string | null;
  receivedAt: number;
}

export interface PushNotificationsPluginAdapter {
  checkPermissions(): Promise<PermissionStatus>;
  requestPermissions(): Promise<PermissionStatus>;
  register(): Promise<void>;
  unregister(): Promise<void>;
  createChannel(channel: Channel): Promise<void>;
  addListener(
    eventName: 'registration',
    listenerFunc: (token: Token) => void
  ): Promise<PluginListenerHandle>;
  addListener(
    eventName: 'registrationError',
    listenerFunc: (error: unknown) => void
  ): Promise<PluginListenerHandle>;
  addListener(
    eventName: 'pushNotificationReceived',
    listenerFunc: (notification: PushNotificationSchema) => void
  ): Promise<PluginListenerHandle>;
  addListener(
    eventName: 'pushNotificationActionPerformed',
    listenerFunc: (notification: ActionPerformed) => void
  ): Promise<PluginListenerHandle>;
  removeAllListeners(): Promise<void>;
}

let pluginOverride: PushNotificationsPluginAdapter | null = null;
let nativeOverrideForTesting: boolean | null = null;
let pendingDeepLink: PendingPushDeepLink | null = null;
let lastRegisteredToken: string | null = null;

function isNativeRuntime(): boolean {
  if (nativeOverrideForTesting !== null) {
    return nativeOverrideForTesting;
  }
  return isNativeCapacitorPlatform();
}

function getPlugin(): PushNotificationsPluginAdapter {
  return pluginOverride ?? PushNotifications;
}

export function setPushPluginForTesting(
  plugin: PushNotificationsPluginAdapter | null,
  isNative?: boolean
): void {
  pluginOverride = plugin;
  nativeOverrideForTesting = isNative ?? null;
  if (!plugin) {
    pendingDeepLink = null;
    lastRegisteredToken = null;
  }
}

function generateInstallationId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `dd-${crypto.randomUUID()}`;
  }
  const bytes = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `dd-${hex}`;
}

export function getOrCreatePushInstallationId(): string {
  if (typeof window === 'undefined' || !window.localStorage) {
    return generateInstallationId();
  }
  try {
    const existing = window.localStorage.getItem(INSTALLATION_ID_STORAGE_KEY);
    if (
      existing &&
      existing.length >= 8 &&
      existing.length <= 128 &&
      /^[a-zA-Z0-9._-]+$/.test(existing)
    ) {
      return existing;
    }
    const created = generateInstallationId();
    window.localStorage.setItem(INSTALLATION_ID_STORAGE_KEY, created);
    return created;
  } catch {
    return generateInstallationId();
  }
}

export function setPendingPushDeepLink(
  rawDeepLink: string | null | undefined,
  role?: string | null
): void {
  if (!rawDeepLink || typeof rawDeepLink !== 'string') {
    return;
  }
  const trimmed = rawDeepLink.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('://')) {
    return;
  }
  pendingDeepLink = {
    deepLink: trimmed.slice(0, 200),
    role: role ?? null,
    receivedAt: Date.now(),
  };
}

/**
 * Validates and consumes any queued cold-start or background tap deep link ONLY
 * after the user is authenticated and allowed to enter the target role path.
 */
export function consumeSafePendingPushDeepLink(
  role: UserRole,
  mustChangePassword: boolean
): string | null {
  if (!pendingDeepLink) {
    return null;
  }
  const queued = pendingDeepLink;
  pendingDeepLink = null;

  // Discard stale intents older than 10 minutes or when password change is forced.
  if (mustChangePassword || Date.now() - queued.receivedAt > 10 * 60_000) {
    return null;
  }

  // SUPER_ADMIN is web-only on Android.
  if (role === 'SUPER_ADMIN') {
    return null;
  }

  // Reject cross-role intents if account changed after tap.
  if (queued.role && queued.role !== role) {
    return null;
  }

  if (!isSafeRoleDeepLink(queued.deepLink, role)) {
    return null;
  }

  return queued.deepLink;
}

export function clearPendingPushDeepLink(): void {
  pendingDeepLink = null;
}

function mapPermissionState(raw: string | undefined): PushPermissionState {
  switch (raw) {
    case 'granted':
      return 'granted';
    case 'denied':
      return 'denied';
    case 'prompt':
      return 'prompt';
    case 'prompt-with-rationale':
      return 'prompt-with-rationale';
    default:
      return 'unsupported';
  }
}

export async function checkPushNotificationPermission(): Promise<PushPermissionState> {
  if (!isNativeRuntime()) {
    return 'unsupported';
  }
  try {
    const status = await getPlugin().checkPermissions();
    return mapPermissionState(status.receive);
  } catch {
    return 'unsupported';
  }
}

export async function createAndroidNotificationChannels(): Promise<void> {
  if (!isNativeRuntime()) {
    return;
  }
  const plugin = getPlugin();
  const channels: Channel[] = [
    {
      id: ANDROID_PUSH_CHANNEL_IDS.MILK_DELIVERY,
      name: i18n.t('notifications:push.channels.milk_delivery.name', {
        defaultValue: 'Milk Delivery',
      }),
      description: i18n.t('notifications:push.channels.milk_delivery.description', {
        defaultValue: 'Daily delivery, store pickup, and schedule updates',
      }),
      importance: 4,
      visibility: 1,
      vibration: true,
    },
    {
      id: ANDROID_PUSH_CHANNEL_IDS.BILLING_PAYMENTS,
      name: i18n.t('notifications:push.channels.billing_payments.name', {
        defaultValue: 'Billing & Payments',
      }),
      description: i18n.t('notifications:push.channels.billing_payments.description', {
        defaultValue: 'Monthly invoices, payments, refunds, and plan updates',
      }),
      importance: 4,
      visibility: 1,
      vibration: true,
    },
    {
      id: ANDROID_PUSH_CHANNEL_IDS.REQUESTS_UPDATES,
      name: i18n.t('notifications:push.channels.requests_updates.name', {
        defaultValue: 'Requests & Updates',
      }),
      description: i18n.t('notifications:push.channels.requests_updates.description', {
        defaultValue: 'Customer requests, approvals, and general updates',
      }),
      importance: 3,
      visibility: 1,
      vibration: true,
    },
    {
      id: ANDROID_PUSH_CHANNEL_IDS.SECURITY_ALERTS,
      name: i18n.t('notifications:push.channels.security_alerts.name', {
        defaultValue: 'Security & Important Alerts',
      }),
      description: i18n.t('notifications:push.channels.security_alerts.description', {
        defaultValue: 'Account security and urgent notices',
      }),
      importance: 5,
      visibility: 1,
      vibration: true,
    },
  ];

  for (const channel of channels) {
    try {
      await plugin.createChannel(channel);
    } catch {
      // Ignore duplicate/unsupported channel errors on older Android versions.
    }
  }
}

export async function syncPushTokenWithBackend(params: {
  token: string;
  role: UserRole;
  language?: SupportedLocale;
  deviceLabel?: string | null;
}): Promise<boolean> {
  if (!isNativeRuntime() || params.role === 'SUPER_ADMIN') {
    return false;
  }
  const trimmedToken = params.token.trim();
  if (trimmedToken.length < 20) {
    return false;
  }
  try {
    await notificationsApi.registerDevice(params.role, {
      token: trimmedToken,
      installationId: getOrCreatePushInstallationId(),
      platform: 'ANDROID',
      language: params.language ?? getCurrentLocale(),
      deviceLabel: params.deviceLabel ?? 'Android',
    });
    lastRegisteredToken = trimmedToken;
    return true;
  } catch {
    return false;
  }
}

/**
 * Contextual user-initiated permission prompt + Android channel setup + FCM registration.
 * Must only be invoked from an authenticated, non-SUPER_ADMIN Android context.
 */
export async function requestAndRegisterPushNotifications(
  role: UserRole
): Promise<PushPermissionState> {
  if (!isNativeRuntime() || role === 'SUPER_ADMIN') {
    return 'unsupported';
  }
  try {
    const plugin = getPlugin();
    const status = await plugin.requestPermissions();
    const permission = mapPermissionState(status.receive);
    if (permission !== 'granted') {
      return permission;
    }
    await createAndroidNotificationChannels();
    await plugin.register();
    return 'granted';
  } catch {
    return 'denied';
  }
}

/**
 * Mounts Capacitor PushNotifications listeners for an authenticated Android session.
 * Never prompts for permission automatically on cold start.
 */
export function mountNativePushListeners(options: {
  role: UserRole;
  language: SupportedLocale;
  onForegroundNotification: (payload: ForegroundPushBannerPayload) => void;
  onNotificationTap: (deepLink: string | null, payloadRole: string | null) => void;
  onRegistrationError?: () => void;
}): () => void {
  if (!isNativeRuntime() || options.role === 'SUPER_ADMIN') {
    return () => {};
  }

  const plugin = getPlugin();
  let disposed = false;
  const handles: PluginListenerHandle[] = [];

  const registerHandle = (promise: Promise<PluginListenerHandle>) => {
    promise
      .then((handle) => {
        if (disposed) {
          void handle.remove().catch(() => {});
        } else {
          handles.push(handle);
        }
      })
      .catch(() => {});
  };

  registerHandle(
    plugin.addListener('registration', (token: Token) => {
      if (disposed || !token?.value) return;
      void syncPushTokenWithBackend({
        token: token.value,
        role: options.role,
        language: options.language,
      });
    })
  );

  registerHandle(
    plugin.addListener('registrationError', () => {
      if (disposed) return;
      options.onRegistrationError?.();
    })
  );

  registerHandle(
    plugin.addListener(
      'pushNotificationReceived',
      (notification: PushNotificationSchema) => {
        if (disposed) return;
        const data = (notification.data ?? {}) as Record<string, unknown>;
        const rawDeepLink =
          typeof data.deepLink === 'string' ? data.deepLink : null;
        const safeDeepLink = isSafeRoleDeepLink(rawDeepLink, options.role)
          ? rawDeepLink
          : null;
        options.onForegroundNotification({
          id: notification.id || `${Date.now()}`,
          title:
            notification.title ||
            i18n.t('notifications:fallbackTitle', { defaultValue: 'Notification' }),
          body:
            notification.body ||
            i18n.t('notifications:fallbackBody', {
              defaultValue: 'You have a new update in your account.',
            }),
          deepLink: safeDeepLink,
          notificationId:
            typeof data.notificationId === 'string' ? data.notificationId : null,
        });
      }
    )
  );

  registerHandle(
    plugin.addListener(
      'pushNotificationActionPerformed',
      (action: ActionPerformed) => {
        if (disposed) return;
        const data = (action.notification?.data ?? {}) as Record<string, unknown>;
        const rawDeepLink =
          typeof data.deepLink === 'string' ? data.deepLink : null;
        const payloadRole = typeof data.role === 'string' ? data.role : null;
        options.onNotificationTap(rawDeepLink, payloadRole);
      }
    )
  );

  // If permission was already granted previously, create channels & register silently (token rotation safe).
  void checkPushNotificationPermission().then((perm) => {
    if (disposed || perm !== 'granted') return;
    void createAndroidNotificationChannels().then(() => {
      if (!disposed) {
        return plugin.register().catch(() => {});
      }
      return undefined;
    });
  });

  return () => {
    disposed = true;
    for (const handle of handles) {
      void handle.remove().catch(() => {});
    }
  };
}

/**
 * Best-effort device revocation before logout clears authentication credentials.
 * Timed out at 1.5s so offline or slow networks never block logout.
 */
export async function revokeCurrentDeviceBeforeLogout(
  role: UserRole | null | undefined,
  pushEnabled: boolean
): Promise<void> {
  clearPendingPushDeepLink();
  if (!isNativeRuntime() || !role || role === 'SUPER_ADMIN' || !pushEnabled) {
    lastRegisteredToken = null;
    return;
  }

  const installationId = getOrCreatePushInstallationId();
  lastRegisteredToken = null;

  await Promise.race([
    notificationsApi.revokeDevice(role, installationId).catch(() => {}),
    new Promise<void>((resolve) => setTimeout(resolve, 1500)),
  ]);

  try {
    await getPlugin().unregister();
  } catch {
    // Ignore unregister failures on logout.
  }
}

export function getLastRegisteredPushTokenForTesting(): string | null {
  return lastRegisteredToken;
}
