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
  ApiClientError,
  setUnauthorizedHandler,
} from '../../services/apiClient';
import { authApi, type AuthSessionPayload } from '../../services/authApi';
import type {
  AuthUser,
  DerivedSubscriptionState,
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
  isLoading: boolean;
  isAuthenticated: boolean;
  sessionStatus: SessionStatus;
  login: (identifier: string, password: string) => Promise<AuthSessionPayload>;
  refreshSession: () => Promise<void>;
  setSession: (payload: AuthSessionPayload) => void;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [shop, setShop] = useState<ShopSummary | null>(null);
  const [subscriptionState, setSubscriptionState] =
    useState<DerivedSubscriptionState | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [sessionStatus, setSessionStatus] = useState<SessionStatus>('loading');

  const clearSessionState = useCallback(() => {
    setUser(null);
    setShop(null);
    setSubscriptionState(null);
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

  const refreshSession = useCallback(async () => {
    try {
      const session = await authApi.getMe();
      setUser(session.user);
      setShop(session.shop);
      setSubscriptionState(session.subscriptionState ?? null);
      setSessionStatus('authenticated');
    } catch (error) {
      if (error instanceof ApiClientError) {
        if (error.statusCode === 401) {
          clearSessionState();
        } else if (error.statusCode === 403) {
          // Do not treat permission errors as authentication expiry.
          setSessionStatus((prev) =>
            prev === 'authenticated' ? 'authenticated' : 'unauthenticated'
          );
        } else if (error.statusCode === 503) {
          // Do not treat database unavailability as invalid credentials.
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
  }, [clearSessionState]);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  const login = useCallback(
    async (identifier: string, password: string): Promise<AuthSessionPayload> => {
      await authApi.login(identifier, password);

      try {
        const verifiedSession = await authApi.getMe();
        queryClient.clear();
        setUser(verifiedSession.user);
        setShop(verifiedSession.shop);
        setSubscriptionState(verifiedSession.subscriptionState ?? null);
        setSessionStatus('authenticated');
        setIsLoading(false);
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
    [clearSessionState, queryClient]
  );

  const setSession = useCallback((payload: AuthSessionPayload) => {
    setUser(payload.user);
    setShop(payload.shop);
    setSubscriptionState(payload.subscriptionState ?? null);
    setSessionStatus('authenticated');
    setIsLoading(false);
  }, []);

  const logout = useCallback(async () => {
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
      isLoading,
      isAuthenticated: Boolean(user),
      sessionStatus,
      login,
      refreshSession,
      setSession,
      logout,
    }),
    [
      user,
      shop,
      subscriptionState,
      isLoading,
      sessionStatus,
      login,
      refreshSession,
      setSession,
      logout,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
