import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { isNativeCapacitorPlatform } from '../services/apiConfig';
import {
  EXIT_DOUBLE_PRESS_WINDOW_MS,
  configureNativeSystemBars,
  createDoubleBackExitGuard,
  dismissActiveOverlayForBack,
  exitNativeApp,
  getRoleHomePath,
  hideNativeSplashSafely,
  mountNativeLifecycleListeners,
  resolveBackButtonAction,
} from '../services/nativeLifecycleBridge';
import {
  isSameAppOrigin,
  openSafeExternalUrl,
} from '../services/nativeNavigationSafety';
import { clearAllBackOverlays } from '../services/nativeOverlayStack';
import { cleanupExpiredTempDocuments } from '../services/nativeDocumentService';
import {
  consumeSafePendingPushDeepLink,
  mountNativePushListeners,
  setPendingPushDeepLink,
  type ForegroundPushBannerPayload,
} from '../services/nativePushService';
import { isSafeRoleDeepLink } from '../services/notificationsApi';
import { getCurrentLocale } from '../i18n';

const MAX_SPLASH_HOLD_MS = 5_000;
const FOREGROUND_REVALIDATE_COOLDOWN_MS = 5_000;

/**
 * Coordinates Android-only native UX inside React Router & AuthContext:
 * - Status bar chrome & smooth splash dismissal (with 5s anti-hang failsafe).
 * - Hardware back priority (overlays -> history -> role home -> double-press exit).
 * - Stale-history clearing on logout.
 * - Foreground session revalidation & reconnect read-only query refresh (never retrying mutations).
 * - External link confinement outside the authenticated WebView.
 * Renders nothing on Web/PWA.
 */
export function NativeAndroidRuntime() {
  const { t } = useTranslation(['pwa', 'notifications']);
  const {
    user,
    isLoading,
    sessionStatus,
    refreshSession,
    inAppNotificationsEnabled,
    pushNotificationsEnabled,
    pushConfigured,
  } = useAuth();
  const { isOnline, justReconnected } = useOnlineStatus();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();

  const [showExitHint, setShowExitHint] = useState(false);
  const [foregroundPush, setForegroundPush] =
    useState<ForegroundPushBannerPayload | null>(null);
  const foregroundPushTimerRef = useRef<
    ReturnType<typeof setTimeout> | undefined
  >(undefined);

  const isNative = isNativeCapacitorPlatform();
  const userRef = useRef(user);
  const pathRef = useRef(location.pathname);
  const sessionStatusRef = useRef(sessionStatus);
  const prevAuthRef = useRef<boolean>(Boolean(user));
  const lastForegroundCheckRef = useRef<number>(0);
  const exitGuardRef = useRef(
    createDoubleBackExitGuard(EXIT_DOUBLE_PRESS_WINDOW_MS)
  );
  const exitToastTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined
  );

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  useEffect(() => {
    pathRef.current = location.pathname;
  }, [location.pathname]);

  useEffect(() => {
    sessionStatusRef.current = sessionStatus;
  }, [sessionStatus]);

  // Configure Android status bar once and ensure splash screen always hides smoothly.
  useEffect(() => {
    if (!isNative) return;
    void configureNativeSystemBars();
    void cleanupExpiredTempDocuments();
    const fallbackTimer = setTimeout(() => {
      void hideNativeSplashSafely();
    }, MAX_SPLASH_HOLD_MS);
    return () => clearTimeout(fallbackTimer);
  }, [isNative]);

  useEffect(() => {
    if (!isNative || isLoading) return;
    void hideNativeSplashSafely();
  }, [isNative, isLoading]);

  // Clear open overlays and replace history on logout so Back never enters stale authenticated routes.
  useEffect(() => {
    const isAuthed = Boolean(user);
    if (prevAuthRef.current && !isAuthed) {
      clearAllBackOverlays();
      exitGuardRef.current.reset();
      if (location.pathname !== '/login') {
        navigate('/login', { replace: true });
      }
      // Replace browser history state so WebView canGoBack does not return to protected pages.
      if (typeof window !== 'undefined') {
        try {
          window.history.replaceState({ idx: 0 }, '', '/login');
        } catch {
          // Ignore history API errors
        }
      }
    }
    prevAuthRef.current = isAuthed;
  }, [user, location.pathname, navigate]);

  // Register Android hardware back button, foreground revalidation & keyboard listeners once.
  useEffect(() => {
    if (!isNative) return;

    const cleanup = mountNativeLifecycleListeners({
      onBackButton({ canGoBack }) {
        // 1. Dismiss open dialogs, menus, or overlays first.
        if (dismissActiveOverlayForBack()) {
          exitGuardRef.current.reset();
          setShowExitHint(false);
          return;
        }

        const currentUser = userRef.current;
        const currentPath = pathRef.current;
        const homePath = currentUser
          ? currentUser.mustChangePassword
            ? '/change-password'
            : getRoleHomePath(currentUser.role)
          : '/login';

        const isAtHomeOrRoot = currentPath === homePath;
        const historyIdx =
          typeof window !== 'undefined' &&
          typeof (window.history.state as { idx?: number } | null)?.idx === 'number'
            ? ((window.history.state as { idx: number }).idx)
            : 0;
        const canGoBackSafely =
          Boolean(currentUser) &&
          !currentUser?.mustChangePassword &&
          (canGoBack || historyIdx > 0) &&
          historyIdx > 0;

        const action = resolveBackButtonAction({
          hasOpenOverlay: false,
          isAtHomeOrRoot,
          canGoBackInHistory: canGoBackSafely,
          shouldExitOnSecondPress: isAtHomeOrRoot
            ? exitGuardRef.current.registerHomeBackPress()
            : false,
        });

        switch (action) {
          case 'GO_BACK':
            exitGuardRef.current.reset();
            setShowExitHint(false);
            navigate(-1);
            return;
          case 'GO_HOME':
            exitGuardRef.current.reset();
            setShowExitHint(false);
            navigate(homePath, { replace: true });
            return;
          case 'PROMPT_EXIT':
            setShowExitHint(true);
            if (exitToastTimerRef.current) {
              clearTimeout(exitToastTimerRef.current);
            }
            exitToastTimerRef.current = setTimeout(() => {
              setShowExitHint(false);
            }, EXIT_DOUBLE_PRESS_WINDOW_MS);
            return;
          case 'EXIT_APP':
            setShowExitHint(false);
            void exitNativeApp();
            return;
          case 'DISMISS_OVERLAY':
            return;
        }
      },
      onAppForeground() {
        const now = Date.now();
        if (now - lastForegroundCheckRef.current < FOREGROUND_REVALIDATE_COOLDOWN_MS) {
          return;
        }
        lastForegroundCheckRef.current = now;
        void cleanupExpiredTempDocuments();
        if (userRef.current || sessionStatusRef.current === 'service_unavailable') {
          void refreshSession();
          void queryClient.invalidateQueries({ queryKey: ['notifications'] });
        }
      },
    });

    return () => {
      cleanup();
      if (exitToastTimerRef.current) {
        clearTimeout(exitToastTimerRef.current);
      }
    };
  }, [isNative, navigate, refreshSession]);

  // Refresh active read-only queries after reconnecting; NEVER retries mutations.
  useEffect(() => {
    if (!isOnline || !justReconnected) return;
    if (sessionStatusRef.current === 'service_unavailable') {
      void refreshSession();
    }
    if (userRef.current) {
      void queryClient.refetchQueries({
        type: 'active',
        predicate: (query) => query.state.fetchStatus === 'idle',
      });
    }
  }, [isOnline, justReconnected, queryClient, refreshSession]);

  // Keep untrusted external websites out of the authenticated Android WebView.
  useEffect(() => {
    if (!isNative || typeof document === 'undefined') return;

    const handleClick = (event: MouseEvent) => {
      if (event.defaultPrevented) return;
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!anchor) return;
      const rawHref = anchor.getAttribute('href');
      if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('/')) {
        return;
      }
      if (isSameAppOrigin(rawHref, window.location.origin)) {
        return;
      }
      event.preventDefault();
      openSafeExternalUrl(rawHref);
    };

    document.addEventListener('click', handleClick, true);
    return () => document.removeEventListener('click', handleClick, true);
  }, [isNative]);

  // Mount Android FCM listeners when authenticated, push flag is enabled, and FCM is configured.
  useEffect(() => {
    if (
      !isNative ||
      !user ||
      user.role === 'SUPER_ADMIN' ||
      !inAppNotificationsEnabled ||
      !pushNotificationsEnabled ||
      !pushConfigured
    ) {
      return;
    }

    const cleanup = mountNativePushListeners({
      role: user.role,
      language: user.preferredLocale ?? getCurrentLocale(),
      onForegroundNotification(payload) {
        void queryClient.invalidateQueries({ queryKey: ['notifications'] });
        setForegroundPush(payload);
        if (foregroundPushTimerRef.current) {
          clearTimeout(foregroundPushTimerRef.current);
        }
        foregroundPushTimerRef.current = setTimeout(() => {
          setForegroundPush(null);
        }, 6_000);
      },
      onNotificationTap(rawDeepLink, payloadRole) {
        void queryClient.invalidateQueries({ queryKey: ['notifications'] });
        if (!rawDeepLink) return;
        const currentUser = userRef.current;
        if (
          !currentUser ||
          currentUser.mustChangePassword ||
          currentUser.role === 'SUPER_ADMIN' ||
          (payloadRole && payloadRole !== currentUser.role)
        ) {
          setPendingPushDeepLink(rawDeepLink, payloadRole);
          return;
        }
        if (isSafeRoleDeepLink(rawDeepLink, currentUser.role)) {
          navigate(rawDeepLink);
        }
      },
    });

    return () => {
      cleanup();
      if (foregroundPushTimerRef.current) {
        clearTimeout(foregroundPushTimerRef.current);
      }
    };
  }, [
    isNative,
    user,
    inAppNotificationsEnabled,
    pushNotificationsEnabled,
    pushConfigured,
    queryClient,
    navigate,
  ]);

  // Consume any queued cold-start deep link once authentication resolves safely.
  useEffect(() => {
    if (!isNative || isLoading || !user) return;
    const safeTarget = consumeSafePendingPushDeepLink(
      user.role,
      Boolean(user.mustChangePassword)
    );
    if (safeTarget && safeTarget !== location.pathname) {
      navigate(safeTarget);
    }
  }, [isNative, isLoading, user, location.pathname, navigate]);

  if (!isNative || (!showExitHint && !foregroundPush)) {
    return null;
  }

  return (
    <>
      {foregroundPush && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-3 left-1/2 -translate-x-1/2 z-50 pt-safe px-3 w-full max-w-md"
        >
          <div className="flex items-start justify-between gap-3 rounded-xl border border-teal-700/20 bg-white p-3.5 shadow-lg">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-900 truncate">
                {foregroundPush.title}
              </p>
              <p className="mt-0.5 text-xs text-slate-600 line-clamp-2">
                {foregroundPush.body}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {foregroundPush.deepLink && user && isSafeRoleDeepLink(foregroundPush.deepLink, user.role) && (
                <button
                  type="button"
                  onClick={() => {
                    const target = foregroundPush.deepLink;
                    setForegroundPush(null);
                    if (target) navigate(target);
                  }}
                  className="text-xs font-semibold text-teal-700 hover:text-teal-800 cursor-pointer"
                >
                  {t('notifications:push.foregroundOpen')}
                </button>
              )}
              <button
                type="button"
                onClick={() => setForegroundPush(null)}
                className="text-xs font-medium text-slate-500 hover:text-slate-700 cursor-pointer"
              >
                {t('notifications:push.foregroundDismiss')}
              </button>
            </div>
          </div>
        </div>
      )}

      {showExitHint && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 pb-safe pointer-events-none px-4 w-full max-w-xs flex justify-center"
        >
          <div className="rounded-xl bg-[#193E52] px-4 py-2.5 text-center text-xs font-medium text-white shadow-lg">
            {t('pwa:native.pressBackAgainToExit', {
              defaultValue: 'Press back again to exit',
            })}
          </div>
        </div>
      )}
    </>
  );
}

