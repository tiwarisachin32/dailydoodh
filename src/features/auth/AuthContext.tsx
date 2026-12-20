import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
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
import { authApi, type AuthSessionPayload } from '../../services/authApi';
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
  const [isLoading, setIsLoading] = useState(true);
  const [sessionStatus, setSessionStatus] = useState<SessionStatus>('loading');

  const clearSessionState = useCallback(() => {
    resetApiClientSessionState();
    clearExplicitGuestLocaleChoice();
    clearAllPosDraftCarts();
    setUser(null);
    setShop(null);
    setSubscriptionState(null);
    setModuleEntitlements(null);
    setEmployeePermissions(null);
    setEmployeeResponsibility(null);
    setSessionStatus('unauthenticated');
    queryClient.clear();
  }, [queryClient]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearSessionState();
    });
    return () => {
      setUnauthorizedHandler(null);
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

  const refreshSession = useCallback(async () => {
    try {
      const session = await authApi.getMe();
      setUser(session.user);
      setShop(session.shop);
      setSubscriptionState(session.subscriptionState ?? null);
      setModuleEntitlements(session.moduleEntitlements ?? null);
      setEmployeePermissions(session.employeePermissions ?? null);
      setEmployeeResponsibility(session.employeeResponsibility ?? null);
      if (typeof session.customerPortalEnabled === 'boolean') {
        setCustomerPortalEnabled(session.customerPortalEnabled);
      }
      setSessionStatus('authenticated');
      void applySessionLocaleOnHydrate(session.user, false);
    } catch (error) {
      if (error instanceof ApiClientError) {
        if (error.code === 'SESSION_CHANGED') {
          return;
        }
        if (error.statusCode === 401) {
          clearSessionState();
        } else if (error.statusCode === 403) {
          // Do not treat permission errors as authentication expiry.
          setSessionStatus((prev) =>
            prev === 'authenticated' ? 'authenticated' : 'unauthenticated'
          );
        } else if (error.statusCode === 0 || error.statusCode >= 500) {
          // Treat Render cold-start gateways (502/503/504), timeouts, and network errors as temporary unavailability.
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

  const login = useCallback(
    async (identifier: string, password: string): Promise<AuthSessionPayload> => {
      resetApiClientSessionState();
      await authApi.login(identifier, password);
      resetApiClientSessionState();

      try {
        const verifiedSession = await authApi.getMe();
        clearAllPosDraftCarts();
        queryClient.clear();
        setUser(verifiedSession.user);
        setShop(verifiedSession.shop);
        setSubscriptionState(verifiedSession.subscriptionState ?? null);
        setModuleEntitlements(verifiedSession.moduleEntitlements ?? null);
        setEmployeePermissions(verifiedSession.employeePermissions ?? null);
        setEmployeeResponsibility(verifiedSession.employeeResponsibility ?? null);
        if (typeof verifiedSession.customerPortalEnabled === 'boolean') {
          setCustomerPortalEnabled(verifiedSession.customerPortalEnabled);
        }
        setSessionStatus('authenticated');
        setIsLoading(false);
        void applySessionLocaleOnHydrate(verifiedSession.user, true);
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
    [applySessionLocaleOnHydrate, clearSessionState, queryClient]
  );

  const customerLogin = useCallback(
    async (
      shopCode: string,
      mobile: string,
      password: string
    ): Promise<AuthSessionPayload> => {
      resetApiClientSessionState();
      await authApi.customerLogin(shopCode, mobile, password);
      resetApiClientSessionState();

      try {
        const verifiedSession = await authApi.getMe();
        clearAllPosDraftCarts();
        queryClient.clear();
        setUser(verifiedSession.user);
        setShop(verifiedSession.shop);
        setSubscriptionState(verifiedSession.subscriptionState ?? null);
        setModuleEntitlements(verifiedSession.moduleEntitlements ?? null);
        setEmployeePermissions(null);
        setEmployeeResponsibility(null);
        if (typeof verifiedSession.customerPortalEnabled === 'boolean') {
          setCustomerPortalEnabled(verifiedSession.customerPortalEnabled);
        }
        setSessionStatus('authenticated');
        setIsLoading(false);
        void applySessionLocaleOnHydrate(verifiedSession.user, true);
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
    [applySessionLocaleOnHydrate, clearSessionState, queryClient]
  );

  const setSession = useCallback(
    (payload: AuthSessionPayload) => {
      resetApiClientSessionState();
      clearAllPosDraftCarts();
      queryClient.clear();
      setUser(payload.user);
      setShop(payload.shop);
      setSubscriptionState(payload.subscriptionState ?? null);
      setModuleEntitlements(payload.moduleEntitlements ?? null);
      setEmployeePermissions(payload.employeePermissions ?? null);
      setEmployeeResponsibility(payload.employeeResponsibility ?? null);
      setSessionStatus('authenticated');
      setIsLoading(false);
      void applySessionLocaleOnHydrate(payload.user, false);
    },
    [applySessionLocaleOnHydrate, queryClient]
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
    resetApiClientSessionState();
    try {
      await authApi.logout();
    } finally {
      clearSessionState();
    }
  }, [clearSessionState]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      shop,
      subscriptionState,
      moduleEntitlements,
      employeePermissions,
      employeeResponsibility,
      customerPortalEnabled,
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
