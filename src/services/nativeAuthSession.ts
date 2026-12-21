import { registerPlugin } from '@capacitor/core';
import { isNativeCapacitorPlatform, resolveApiUrl } from './apiConfig';

export interface NativeAuthTokenBundle {
  accessToken: string;
  accessTokenExpiresAt: string;
  accessTokenExpiresInSeconds: number;
  refreshToken: string;
  refreshTokenExpiresAt: string;
  sessionId: string;
}

export interface SecureAuthStoragePluginInterface {
  setRefreshToken(options: { value: string }): Promise<void>;
  getRefreshToken(): Promise<{ value: string | null }>;
  clearRefreshToken(): Promise<void>;
}

const SecureAuthStorage =
  registerPlugin<SecureAuthStoragePluginInterface>('SecureAuthStorage');

export type NativeAuthMode = 'cookie' | 'native';

const DEFAULT_EXPIRY_SKEW_MS = 30_000;
const AUTH_FAILURE_STATUSES = new Set([401, 403]);
const NATIVE_REFRESH_TIMEOUT_MS = 15_000;

export function getConfiguredAndroidAuthMode(): NativeAuthMode {
  const env = (
    import.meta as unknown as { env?: Record<string, string | undefined> }
  ).env;
  return env?.VITE_ANDROID_AUTH_MODE?.trim().toLowerCase() === 'native'
    ? 'native'
    : 'cookie';
}

export function isNativeTokenAuthActive(): boolean {
  return (
    isNativeCapacitorPlatform() && getConfiguredAndroidAuthMode() === 'native'
  );
}

export interface NativeRefreshResult {
  ok: boolean;
  reason?:
    | 'UNAUTHENTICATED'
    | 'SESSION_INVALIDATED'
    | 'NETWORK_ERROR'
    | 'CONFIG_ERROR';
  statusCode?: number;
  code?: string;
  message?: string;
  payload?: unknown;
}

interface NativeAuthControllerDeps {
  storage: SecureAuthStoragePluginInterface;
  refreshRequest: (refreshToken: string) => Promise<Response>;
  logoutRequest: (
    accessToken: string | null,
    refreshToken: string | null
  ) => Promise<void>;
  onUnauthorized?: (info: { code: string; message?: string }) => void;
  now?: () => number;
}

/**
 * Factory for the platform-aware native session controller.
 * - Holds the short-lived access token strictly in JS memory (never localStorage/sessionStorage/IndexedDB).
 * - Stores only the opaque rotating refresh credential in Android Keystore via SecureAuthStorage.
 * - Coalesces concurrent refreshes into a single-flight promise to avoid false replay detection.
 * - Never clears stored credentials on transient network failures or 5xx errors.
 */
export function createNativeAuthSessionController(
  deps: NativeAuthControllerDeps
) {
  let memoryAccessToken: string | null = null;
  let memoryAccessExpiresAtMs = 0;
  let inFlightRefresh: Promise<NativeRefreshResult> | null = null;
  let sessionGeneration = 0;
  const now = deps.now ?? (() => Date.now());

  function clearMemory(): void {
    memoryAccessToken = null;
    memoryAccessExpiresAtMs = 0;
  }

  async function clearAll(): Promise<void> {
    sessionGeneration += 1;
    clearMemory();
    try {
      await deps.storage.clearRefreshToken();
    } catch {
      // Best-effort wipe; in-memory access token is already cleared.
    }
  }

  async function setTokens(bundle: NativeAuthTokenBundle): Promise<void> {
    sessionGeneration += 1;
    await deps.storage.setRefreshToken({ value: bundle.refreshToken });
    memoryAccessToken = bundle.accessToken;
    const parsedExpiry = Date.parse(bundle.accessTokenExpiresAt);
    memoryAccessExpiresAtMs = Number.isFinite(parsedExpiry)
      ? parsedExpiry
      : now() + Math.max(0, bundle.accessTokenExpiresInSeconds - 15) * 1000;
  }

  function getMemoryAccessToken(): string | null {
    return memoryAccessToken;
  }

  function isAccessTokenFresh(skewMs = DEFAULT_EXPIRY_SKEW_MS): boolean {
    if (!memoryAccessToken) return false;
    return memoryAccessExpiresAtMs - now() > skewMs;
  }

  async function hasStoredRefreshToken(): Promise<boolean> {
    try {
      const res = await deps.storage.getRefreshToken();
      return Boolean(res?.value);
    } catch {
      return false;
    }
  }

  async function executeRefresh(): Promise<NativeRefreshResult> {
    const startGen = sessionGeneration;
    let storedRefreshToken: string | null = null;

    try {
      const res = await deps.storage.getRefreshToken();
      storedRefreshToken = res?.value ?? null;
    } catch {
      return {
        ok: false,
        reason: 'CONFIG_ERROR',
        code: 'KEYSTORE_UNAVAILABLE',
        message: 'Secure device storage is temporarily unavailable.',
      };
    }

    if (!storedRefreshToken) {
      clearMemory();
      return {
        ok: false,
        reason: 'UNAUTHENTICATED',
        statusCode: 401,
        code: 'UNAUTHENTICATED',
      };
    }

    let response: Response;
    try {
      response = await deps.refreshRequest(storedRefreshToken);
    } catch {
      // Network/timeout errors must NOT clear Keystore credentials or force logout.
      return {
        ok: false,
        reason: 'NETWORK_ERROR',
        statusCode: 0,
        code: 'NETWORK_ERROR',
        message: 'Unable to reach the server right now. Please retry.',
      };
    }

    if (startGen !== sessionGeneration) {
      // Login or logout occurred while refresh was in flight; discard stale response.
      return {
        ok: false,
        reason: 'SESSION_INVALIDATED',
        statusCode: 401,
        code: 'SESSION_CHANGED',
      };
    }

    if (response.status >= 500) {
      return {
        ok: false,
        reason: 'NETWORK_ERROR',
        statusCode: response.status,
        code: 'SERVICE_UNAVAILABLE',
        message: 'Server is temporarily unavailable. Please retry.',
      };
    }

    let json: {
      success?: boolean;
      data?: { auth?: NativeAuthTokenBundle } & Record<string, unknown>;
      error?: { code?: string; message?: string };
    } | null = null;
    try {
      json = await response.json();
    } catch {
      json = null;
    }

    if (AUTH_FAILURE_STATUSES.has(response.status) || json?.success === false) {
      const code = json?.error?.code ?? 'SESSION_EXPIRED';
      const message = json?.error?.message;
      if (AUTH_FAILURE_STATUSES.has(response.status)) {
        await clearAll();
        deps.onUnauthorized?.({ code, message });
      }
      return {
        ok: false,
        reason: 'SESSION_INVALIDATED',
        statusCode: response.status,
        code,
        message,
      };
    }

    const bundle = json?.data?.auth;
    if (!response.ok || !bundle?.accessToken || !bundle?.refreshToken) {
      return {
        ok: false,
        reason: 'NETWORK_ERROR',
        statusCode: response.status,
        code: 'INVALID_RESPONSE',
        message: 'Received an unexpected authentication response.',
      };
    }

    // Persist the rotated refresh token into Android Keystore BEFORE publishing the access token.
    try {
      await deps.storage.setRefreshToken({ value: bundle.refreshToken });
    } catch {
      return {
        ok: false,
        reason: 'CONFIG_ERROR',
        code: 'KEYSTORE_WRITE_FAILED',
        message: 'Unable to save session securely on this device.',
      };
    }

    memoryAccessToken = bundle.accessToken;
    const parsedExpiry = Date.parse(bundle.accessTokenExpiresAt);
    memoryAccessExpiresAtMs = Number.isFinite(parsedExpiry)
      ? parsedExpiry
      : now() + Math.max(0, bundle.accessTokenExpiresInSeconds - 15) * 1000;

    return {
      ok: true,
      payload: json?.data,
    };
  }

  function refreshSession(): Promise<NativeRefreshResult> {
    if (inFlightRefresh) {
      return inFlightRefresh;
    }
    inFlightRefresh = executeRefresh().finally(() => {
      inFlightRefresh = null;
    });
    return inFlightRefresh;
  }

  async function ensureFreshAccessToken(): Promise<NativeRefreshResult> {
    if (isAccessTokenFresh()) {
      return { ok: true };
    }
    return refreshSession();
  }

  async function logout(): Promise<void> {
    const accessToken = memoryAccessToken;
    let refreshToken: string | null = null;
    try {
      const res = await deps.storage.getRefreshToken();
      refreshToken = res?.value ?? null;
    } catch {
      refreshToken = null;
    }
    await clearAll();
    try {
      await deps.logoutRequest(accessToken, refreshToken);
    } catch {
      // Server revocation is best-effort when offline; local credentials are already wiped.
    }
  }

  return {
    getMemoryAccessToken,
    isAccessTokenFresh,
    hasStoredRefreshToken,
    setTokens,
    clearMemory,
    clearAll,
    refreshSession,
    ensureFreshAccessToken,
    logout,
  };
}

let nativeUnauthorizedBridge:
  | ((info: { code: string; message?: string }) => void)
  | null = null;

export function setNativeUnauthorizedBridge(
  handler: ((info: { code: string; message?: string }) => void) | null
): void {
  nativeUnauthorizedBridge = handler;
}

const singletonController = createNativeAuthSessionController({
  storage: SecureAuthStorage,
  async refreshRequest(refreshToken: string): Promise<Response> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), NATIVE_REFRESH_TIMEOUT_MS);
    try {
      return await fetch(resolveApiUrl('/api/auth/native/refresh'), {
        method: 'POST',
        credentials: 'omit',
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          'X-Requested-With': 'DailyDoodh',
        },
        body: JSON.stringify({ refreshToken }),
      });
    } finally {
      clearTimeout(timer);
    }
  },
  async logoutRequest(
    accessToken: string | null,
    refreshToken: string | null
  ): Promise<void> {
    const headers: Record<string, string> = {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      'X-Requested-With': 'DailyDoodh',
    };
    if (accessToken) {
      headers.Authorization = `Bearer ${accessToken}`;
    }
    await fetch(resolveApiUrl('/api/auth/native/logout'), {
      method: 'POST',
      credentials: 'omit',
      headers,
      body: JSON.stringify({ refreshToken: refreshToken ?? undefined }),
    });
  },
  onUnauthorized(info) {
    nativeUnauthorizedBridge?.(info);
  },
});

export const nativeAuthSession = singletonController;

export function getAuthFetchCredentials(): RequestCredentials {
  return isNativeTokenAuthActive() ? 'omit' : 'include';
}

export async function applyAuthHeadersForFetch(
  headers: Headers,
  path: string
): Promise<Headers> {
  if (!isNativeTokenAuthActive()) {
    return headers;
  }
  const isPublicNativeAuth =
    path.startsWith('/api/auth/native/login') ||
    path.startsWith('/api/auth/native/customer/login') ||
    path.startsWith('/api/auth/native/refresh') ||
    path.startsWith('/api/auth/native/logout') ||
    path.startsWith('/api/health') ||
    path.startsWith('/api/ready');

  if (!isPublicNativeAuth) {
    if (!nativeAuthSession.isAccessTokenFresh()) {
      await nativeAuthSession.ensureFreshAccessToken();
    }
    const token = nativeAuthSession.getMemoryAccessToken();
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }
  return headers;
}
