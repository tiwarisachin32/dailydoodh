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
  const { t } = useTranslation('pwa');
  const { user, isLoading, sessionStatus, refreshSession } = useAuth();
  const { isOnline, justReconnected } = useOnlineStatus();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();

  const [showExitHint, setShowExitHint] = useState(false);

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

  if (!isNative || !showExitHint) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 pb-safe pointer-events-none px-4 w-full max-w-xs flex justify-center"
    >
      <div className="rounded-xl bg-[#193E52] px-4 py-2.5 text-center text-xs font-medium text-white shadow-lg">
        {t('native.pressBackAgainToExit', {
          defaultValue: 'Press back again to exit',
        })}
      </div>
    </div>
  );
}
