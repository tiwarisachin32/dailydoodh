import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import i18n, {
  changeAppLanguage,
  clearExplicitGuestLocaleChoice,
  consumeExplicitGuestLocaleChoice,
  getCurrentLocale,
  normalizeLocale,
  type SupportedLocale,
} from '../../i18n';
import {
  ApiClientError,
  resetApiClientSessionState,
  setUnauthorizedHandler,
} from '../../services/apiClient';
import { isNativeCapacitorPlatform } from '../../services/apiConfig';
import { authApi, type AuthSessionPayload } from '../../services/authApi';
import {
  isNativeTokenAuthActive,
  nativeAuthSession,
  setNativeUnauthorizedBridge,
} from '../../services/nativeAuthSession';
import {
  clearPendingPushDeepLink,
  revokeCurrentDeviceBeforeLogout,
} from '../../services/nativePushService';
import { clearAllPosDraftCarts } from '../../utils/posDraftCart';
import type {
  AuthUser,
  DerivedSubscriptionState,
  EmployeePermissions,
  EmployeeResponsibilityMode,
  ResolvedShopModuleEntitlements,
  ShopSummary,
} from '../../types/api';

export type SessionStatus =
  | 'loading'
  | 'authenticated'
  | 'unauthenticated'
  | 'service_unavailable';

interface AuthContextValue {
  user: AuthUser | null;
  shop: ShopSummary | null;
  subscriptionState: DerivedSubscriptionState | null;
  moduleEntitlements: ResolvedShopModuleEntitlements | null;
  employeePermissions: EmployeePermissions | null;
  employeeResponsibility: EmployeeResponsibilityMode | null;
  customerPortalEnabled: boolean;
  inAppNotificationsEnabled: boolean;
  pushNotificationsEnabled: boolean;
  pushConfigured: boolean;
  isLoading: boolean;
  isAuthenticated: boolean;
  sessionStatus: SessionStatus;
  login: (identifier: string, password: string) => Promise<AuthSessionPayload>;
  customerLogin: (
    shopCode: string,
    mobile: string,
    password: string
  ) => Promise<AuthSessionPayload>;
  refreshSession: () => Promise<void>;
  setSession: (payload: AuthSessionPayload) => void;
  updatePreferredLocale: (
    locale: SupportedLocale
  ) => Promise<{ synced: boolean }>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

function assertRoleAllowedOnCurrentPlatform(role: string): void {
  if (isNativeCapacitorPlatform() && role === 'SUPER_ADMIN') {
    throw new ApiClientError(
      403,
      'PLATFORM_ADMIN_WEB_ONLY',
      i18n.t('auth:login.errors.platformAdminWebOnly', {
        defaultValue: 'Platform Admin access is only available on the web portal.',
      })
    );
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [shop, setShop] = useState<ShopSummary | null>(null);
  const [subscriptionState, setSubscriptionState] =
    useState<DerivedSubscriptionState | null>(null);
  const [moduleEntitlements, setModuleEntitlements] =
    useState<ResolvedShopModuleEntitlements | null>(null);
  const [employeePermissions, setEmployeePermissions] =
    useState<EmployeePermissions | null>(null);
  const [employeeResponsibility, setEmployeeResponsibility] =
    useState<EmployeeResponsibilityMode | null>(null);
  const [customerPortalEnabled, setCustomerPortalEnabled] = useState(false);
  const [inAppNotificationsEnabled, setInAppNotificationsEnabled] = useState(false);
  const [pushNotificationsEnabled, setPushNotificationsEnabled] = useState(false);
  const [pushConfigured, setPushConfigured] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [sessionStatus, setSessionStatus] = useState<SessionStatus>('loading');

  const clearSessionState = useCallback(() => {
    resetApiClientSessionState();
    clearExplicitGuestLocaleChoice();
    clearAllPosDraftCarts();
    clearPendingPushDeepLink();
    setUser(null);
    setShop(null);
    setSubscriptionState(null);
    setModuleEntitlements(null);
    setEmployeePermissions(null);
    setEmployeeResponsibility(null);
    setInAppNotificationsEnabled(false);
    setPushNotificationsEnabled(false);
    setPushConfigured(false);
    setSessionStatus('unauthenticated');
    queryClient.clear();
  }, [queryClient]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      if (isNativeTokenAuthActive()) {
        void nativeAuthSession.clearAll();
      }
      clearSessionState();
    });
    setNativeUnauthorizedBridge(() => {
      clearSessionState();
    });
    return () => {
      setUnauthorizedHandler(null);
      setNativeUnauthorizedBridge(null);
    };
  }, [clearSessionState]);

  const applySessionLocaleOnHydrate = useCallback(
    async (sessionUser: AuthUser, preferExplicitGuestChoice: boolean) => {
      const explicitGuest = preferExplicitGuestChoice
        ? consumeExplicitGuestLocaleChoice()
        : null;
      if (explicitGuest) {
        await changeAppLanguage(explicitGuest);
        if (explicitGuest !== sessionUser.preferredLocale) {
          try {
            const updated = await authApi.updatePreferences(explicitGuest);
            setUser(updated.user);
          } catch {
            // Local preference already updated; backend sync is best-effort on login
          }
        }
        return;
      }

      if (sessionUser.preferredLocale) {
        const normalized = normalizeLocale(sessionUser.preferredLocale);
        if (normalized !== getCurrentLocale()) {
          await changeAppLanguage(normalized);
        }
      }
    },
    []
  );

  const hydrateSessionState = useCallback(
    (session: AuthSessionPayload, preferExplicitGuestChoice: boolean) => {
      clearAllPosDraftCarts();
      queryClient.clear();
      setUser(session.user);
      setShop(session.shop);
      setSubscriptionState(session.subscriptionState ?? null);
      setModuleEntitlements(session.moduleEntitlements ?? null);
      setEmployeePermissions(session.employeePermissions ?? null);
      setEmployeeResponsibility(session.employeeResponsibility ?? null);
      if (typeof session.customerPortalEnabled === 'boolean') {
        setCustomerPortalEnabled(session.customerPortalEnabled);
      }
      setInAppNotificationsEnabled(session.inAppNotificationsEnabled === true);
      setPushNotificationsEnabled(session.pushNotificationsEnabled === true);
      setPushConfigured(session.pushConfigured === true);
      setSessionStatus('authenticated');
      setIsLoading(false);
      void applySessionLocaleOnHydrate(session.user, preferExplicitGuestChoice);
    },
    [applySessionLocaleOnHydrate, queryClient]
  );

  const refreshSession = useCallback(async () => {
    try {
      if (isNativeTokenAuthActive()) {
        const hasToken = await nativeAuthSession.hasStoredRefreshToken();
        if (!hasToken) {
          clearSessionState();
          return;
        }
        if (!nativeAuthSession.isAccessTokenFresh()) {
          const refreshed = await nativeAuthSession.refreshSession();
          if (!refreshed.ok) {
            if (refreshed.reason === 'NETWORK_ERROR') {
              setSessionStatus((prev) =>
                prev === 'authenticated' ? 'authenticated' : 'service_unavailable'
              );
              return;
            }
            if (
              refreshed.reason === 'UNAUTHENTICATED' ||
              refreshed.reason === 'SESSION_INVALIDATED'
            ) {
              await nativeAuthSession.clearAll();
              clearSessionState();
            }
            return;
          }
        }
      }

      const session = await authApi.getMe();

      if (isNativeCapacitorPlatform() && session.user.role === 'SUPER_ADMIN') {
        if (isNativeTokenAuthActive()) {
          await nativeAuthSession.logout();
        } else {
          try {
            await authApi.logout();
          } catch {
            // Best-effort cleanup
          }
        }
        clearSessionState();
        return;
      }

      setUser(session.user);
      setShop(session.shop);
      setSubscriptionState(session.subscriptionState ?? null);
      setModuleEntitlements(session.moduleEntitlements ?? null);
      setEmployeePermissions(session.employeePermissions ?? null);
      setEmployeeResponsibility(session.employeeResponsibility ?? null);
      if (typeof session.customerPortalEnabled === 'boolean') {
        setCustomerPortalEnabled(session.customerPortalEnabled);
      }
      setInAppNotificationsEnabled(session.inAppNotificationsEnabled === true);
      setPushNotificationsEnabled(session.pushNotificationsEnabled === true);
      setPushConfigured(session.pushConfigured === true);
      setSessionStatus('authenticated');
      void applySessionLocaleOnHydrate(session.user, false);
    } catch (error) {
      if (error instanceof ApiClientError) {
        if (error.code === 'SESSION_CHANGED') {
          return;
        }
        if (error.statusCode === 401) {
          if (isNativeTokenAuthActive()) {
            await nativeAuthSession.clearAll();
          }
          clearSessionState();
        } else if (error.statusCode === 403) {
          if (
            isNativeTokenAuthActive() &&
            (error.code === 'ACCOUNT_INACTIVE' ||
              error.code === 'CUSTOMER_ACCESS_SUSPENDED' ||
              error.code === 'PLATFORM_ADMIN_WEB_ONLY' ||
              error.code === 'NATIVE_AUTH_DISABLED')
          ) {
            await nativeAuthSession.clearAll();
            clearSessionState();
            return;
          }
          // Do not treat permission errors as authentication expiry.
          setSessionStatus((prev) =>
            prev === 'authenticated' ? 'authenticated' : 'unauthenticated'
          );
        } else if (error.statusCode === 0 || error.statusCode >= 500) {
          // Treat cold-start gateways (502/503/504), timeouts, and network errors as temporary unavailability.
          setSessionStatus((prev) =>
            prev === 'authenticated' ? 'authenticated' : 'service_unavailable'
          );
        }
      } else {
        // Network failures must not clear valid credentials or be misclassified as invalid credentials.
        setSessionStatus((prev) =>
          prev === 'authenticated' ? 'authenticated' : 'service_unavailable'
        );
      }
    } finally {
      setIsLoading(false);
    }
  }, [applySessionLocaleOnHydrate, clearSessionState]);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  // Revalidate session when returning from Android background without dropping credentials on offline errors.
  useEffect(() => {
    if (!isNativeCapacitorPlatform() || typeof document === 'undefined') {
      return;
    }
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void refreshSession();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [refreshSession]);

  const login = useCallback(
    async (identifier: string, password: string): Promise<AuthSessionPayload> => {
      resetApiClientSessionState();

      if (isNativeTokenAuthActive()) {
        const nativeRes = await authApi.nativeLogin(
          identifier,
          password,
          'Android'
        );
        if (!nativeRes.auth) {
          throw new ApiClientError(
            500,
            'INVALID_RESPONSE',
            'Native authentication response did not include session credentials.'
          );
        }
        assertRoleAllowedOnCurrentPlatform(nativeRes.user.role);
        await nativeAuthSession.setTokens(nativeRes.auth);
        resetApiClientSessionState();

        const verifiedSession = await authApi.getMe();
        assertRoleAllowedOnCurrentPlatform(verifiedSession.user.role);
        hydrateSessionState(verifiedSession, true);
        return verifiedSession;
      }

      const loginRes = await authApi.login(identifier, password);
      if (isNativeCapacitorPlatform() && loginRes.user.role === 'SUPER_ADMIN') {
        try {
          await authApi.logout();
        } catch {
          // Best-effort cleanup
        }
        clearSessionState();
        assertRoleAllowedOnCurrentPlatform(loginRes.user.role);
      }
      resetApiClientSessionState();

      try {
        const verifiedSession = await authApi.getMe();
        if (
          isNativeCapacitorPlatform() &&
          verifiedSession.user.role === 'SUPER_ADMIN'
        ) {
          try {
            await authApi.logout();
          } catch {
            // Best-effort cleanup
          }
          clearSessionState();
          assertRoleAllowedOnCurrentPlatform(verifiedSession.user.role);
        }
        hydrateSessionState(verifiedSession, true);
        return verifiedSession;
      } catch (verifyError) {
        if (verifyError instanceof ApiClientError && verifyError.statusCode === 401) {
          clearSessionState();
          throw new ApiClientError(
            401,
            'SESSION_COOKIE_BLOCKED',
            'Your credentials were verified, but your browser did not store or send the session cookie.'
          );
        }
        throw verifyError;
      }
    },
    [clearSessionState, hydrateSessionState]
  );

  const customerLogin = useCallback(
    async (
      shopCode: string,
      mobile: string,
      password: string
    ): Promise<AuthSessionPayload> => {
      resetApiClientSessionState();

      if (isNativeTokenAuthActive()) {
        const nativeRes = await authApi.nativeCustomerLogin(
          shopCode,
          mobile,
          password,
          'Android'
        );
        if (!nativeRes.auth) {
          throw new ApiClientError(
            500,
            'INVALID_RESPONSE',
            'Native authentication response did not include session credentials.'
          );
        }
        await nativeAuthSession.setTokens(nativeRes.auth);
        resetApiClientSessionState();

        const verifiedSession = await authApi.getMe();
        hydrateSessionState(
          {
            ...verifiedSession,
            employeePermissions: null,
            employeeResponsibility: null,
          },
          true
        );
        return verifiedSession;
      }

      await authApi.customerLogin(shopCode, mobile, password);
      resetApiClientSessionState();

      try {
        const verifiedSession = await authApi.getMe();
        hydrateSessionState(
          {
            ...verifiedSession,
            employeePermissions: null,
            employeeResponsibility: null,
          },
          true
        );
        return verifiedSession;
      } catch (verifyError) {
        if (verifyError instanceof ApiClientError && verifyError.statusCode === 401) {
          clearSessionState();
          throw new ApiClientError(
            401,
            'SESSION_COOKIE_BLOCKED',
            'Your credentials were verified, but your browser did not store or send the session cookie.'
          );
        }
        throw verifyError;
      }
    },
    [clearSessionState, hydrateSessionState]
  );

  const setSession = useCallback(
    (payload: AuthSessionPayload) => {
      resetApiClientSessionState();
      hydrateSessionState(payload, false);
    },
    [hydrateSessionState]
  );

  const updatePreferredLocale = useCallback(
    async (locale: SupportedLocale): Promise<{ synced: boolean }> => {
      const normalized = await changeAppLanguage(locale);
      if (!user) {
        return { synced: true };
      }
      try {
        const updated = await authApi.updatePreferences(normalized);
        setUser(updated.user);
        return { synced: true };
      } catch {
        setUser((prev) =>
          prev ? { ...prev, preferredLocale: normalized } : prev
        );
        return { synced: false };
      }
    },
    [user]
  );

  const logout = useCallback(async () => {
    await revokeCurrentDeviceBeforeLogout(user?.role, pushNotificationsEnabled);
    resetApiClientSessionState();
    try {
      if (isNativeTokenAuthActive()) {
        await nativeAuthSession.logout();
      } else {
        await authApi.logout();
      }
    } finally {
      clearSessionState();
    }
  }, [clearSessionState, pushNotificationsEnabled, user?.role]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      shop,
      subscriptionState,
      moduleEntitlements,
      employeePermissions,
      employeeResponsibility,
      customerPortalEnabled,
      inAppNotificationsEnabled,
      pushNotificationsEnabled,
      pushConfigured,
      isLoading,
      isAuthenticated: Boolean(user),
      sessionStatus,
      login,
      customerLogin,
      refreshSession,
      setSession,
      updatePreferredLocale,
      logout,
    }),
    [
      user,
      shop,
      subscriptionState,
      moduleEntitlements,
      employeePermissions,
      employeeResponsibility,
      customerPortalEnabled,
      inAppNotificationsEnabled,
      pushNotificationsEnabled,
      pushConfigured,
      isLoading,
      sessionStatus,
      login,
      customerLogin,
      refreshSession,
      setSession,
      updatePreferredLocale,
      logout,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
