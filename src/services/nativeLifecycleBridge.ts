import { App } from '@capacitor/app';
import { Keyboard } from '@capacitor/keyboard';
import { Network } from '@capacitor/network';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';
import type { PluginListenerHandle } from '@capacitor/core';
import { isNativeCapacitorPlatform } from './apiConfig';
import { tryDismissDomOverlay } from './nativeOverlayStack';

export const EXIT_DOUBLE_PRESS_WINDOW_MS = 2_000;
const STATUS_BAR_COLOR = '#193E52';

export type BackButtonAction =
  | 'DISMISS_OVERLAY'
  | 'GO_BACK'
  | 'GO_HOME'
  | 'PROMPT_EXIT'
  | 'EXIT_APP';

export interface BackButtonDecisionInput {
  hasOpenOverlay: boolean;
  isAtHomeOrRoot: boolean;
  canGoBackInHistory: boolean;
  shouldExitOnSecondPress: boolean;
}

/**
 * Deterministic Android hardware back button priority:
 * 1. Dismiss open dialogs, menus, or overlays.
 * 2. Navigate to previous authorized screen in history.
 * 3. Return to the role-specific home screen.
 * 4. Require a second press within 2 seconds before exiting from home/root.
 */
export function resolveBackButtonAction(
  input: BackButtonDecisionInput
): BackButtonAction {
  if (input.hasOpenOverlay) {
    return 'DISMISS_OVERLAY';
  }
  if (input.isAtHomeOrRoot) {
    return input.shouldExitOnSecondPress ? 'EXIT_APP' : 'PROMPT_EXIT';
  }
  if (input.canGoBackInHistory) {
    return 'GO_BACK';
  }
  return 'GO_HOME';
}

export function createDoubleBackExitGuard(
  windowMs: number = EXIT_DOUBLE_PRESS_WINDOW_MS,
  now: () => number = () => Date.now()
) {
  let lastPressAt = 0;

  return {
    registerHomeBackPress(): boolean {
      const current = now();
      if (lastPressAt > 0 && current - lastPressAt <= windowMs) {
        lastPressAt = 0;
        return true;
      }
      lastPressAt = current;
      return false;
    },
    reset(): void {
      lastPressAt = 0;
    },
  };
}

export function getRoleHomePath(role: string | null | undefined): string {
  switch (role) {
    case 'SUPER_ADMIN':
      return '/admin';
    case 'SHOP_OWNER':
      return '/shop';
    case 'DELIVERY_EMPLOYEE':
      return '/employee';
    case 'CUSTOMER':
      return '/customer';
    default:
      return '/login';
  }
}

export function applyKeyboardInsetPx(heightPx: number): void {
  if (typeof document === 'undefined') return;
  const clamped = Math.max(0, Math.round(heightPx));
  document.documentElement.style.setProperty(
    '--keyboard-inset-bottom',
    `${clamped}px`
  );
  document.body.classList.toggle('keyboard-open', clamped > 0);
}

export function clearKeyboardInset(): void {
  applyKeyboardInsetPx(0);
}

let splashHidden = false;

export async function hideNativeSplashSafely(): Promise<void> {
  if (splashHidden || !isNativeCapacitorPlatform()) {
    return;
  }
  splashHidden = true;
  try {
    await SplashScreen.hide({ fadeOutDuration: 200 });
  } catch {
    // Ignore splash hide errors on environments without native splash view
  }
}

export async function configureNativeSystemBars(): Promise<void> {
  if (!isNativeCapacitorPlatform()) {
    return;
  }
  try {
    // Keep WebView cleanly bounded below the status bar so safe-area padding is never duplicated.
    await StatusBar.setOverlaysWebView({ overlay: false });
    await StatusBar.setStyle({ style: Style.Dark });
    await StatusBar.setBackgroundColor({ color: STATUS_BAR_COLOR });
  } catch {
    // Ignore on unsupported webviews/platforms
  }
}

type ConnectivityListener = (connected: boolean) => void;
const connectivityListeners = new Set<ConnectivityListener>();
let nativeNetworkHandle: PluginListenerHandle | null = null;
let nativeNetworkInitialized = false;

async function ensureSharedNetworkListener(): Promise<void> {
  if (nativeNetworkInitialized || !isNativeCapacitorPlatform()) {
    return;
  }
  nativeNetworkInitialized = true;
  try {
    const initial = await Network.getStatus();
    for (const listener of connectivityListeners) {
      listener(Boolean(initial.connected));
    }
    nativeNetworkHandle = await Network.addListener(
      'networkStatusChange',
      (status) => {
        for (const listener of connectivityListeners) {
          listener(Boolean(status.connected));
        }
      }
    );
  } catch {
    nativeNetworkInitialized = false;
  }
}

/**
 * Shared single-listener subscription for native @capacitor/network connectivity status.
 * Safe no-op on Web/PWA where browser online/offline events remain authoritative.
 */
export function subscribeNativeNetworkStatus(
  listener: ConnectivityListener
): () => void {
  if (!isNativeCapacitorPlatform()) {
    return () => {};
  }
  connectivityListeners.add(listener);
  void ensureSharedNetworkListener();
  return () => {
    connectivityListeners.delete(listener);
    if (connectivityListeners.size === 0 && nativeNetworkHandle) {
      const handle = nativeNetworkHandle;
      nativeNetworkHandle = null;
      nativeNetworkInitialized = false;
      void handle.remove().catch(() => {});
    }
  };
}

export interface NativeLifecycleHandlers {
  onBackButton: (context: { canGoBack: boolean }) => void;
  onAppForeground: () => void;
  onAppBackground?: () => void;
}

let activeLifecycleCleanup: (() => void) | null = null;

/**
 * Registers @capacitor/app and @capacitor/keyboard listeners exactly once on native Android.
 * Re-initializing cleanly tears down any previous handles to prevent duplicate listeners.
 */
export function mountNativeLifecycleListeners(
  handlers: NativeLifecycleHandlers
): () => void {
  if (!isNativeCapacitorPlatform()) {
    return () => {};
  }

  if (activeLifecycleCleanup) {
    activeLifecycleCleanup();
    activeLifecycleCleanup = null;
  }

  let disposed = false;
  const handles: PluginListenerHandle[] = [];

  const register = async () => {
    try {
      const backHandle = await App.addListener('backButton', ({ canGoBack }) => {
        if (disposed) return;
        handlers.onBackButton({ canGoBack: Boolean(canGoBack) });
      });
      if (disposed) {
        void backHandle.remove().catch(() => {});
        return;
      }
      handles.push(backHandle);
    } catch {
      // Ignore unsupported listener errors
    }

    try {
      const stateHandle = await App.addListener(
        'appStateChange',
        ({ isActive }) => {
          if (disposed) return;
          if (isActive) {
            handlers.onAppForeground();
          } else {
            clearKeyboardInset();
            handlers.onAppBackground?.();
          }
        }
      );
      if (disposed) {
        void stateHandle.remove().catch(() => {});
        return;
      }
      handles.push(stateHandle);
    } catch {
      // Ignore unsupported listener errors
    }

    try {
      const showHandle = await Keyboard.addListener('keyboardWillShow', (info) => {
        if (disposed) return;
        applyKeyboardInsetPx(info.keyboardHeight ?? 0);
      });
      const didShowHandle = await Keyboard.addListener('keyboardDidShow', (info) => {
        if (disposed) return;
        applyKeyboardInsetPx(info.keyboardHeight ?? 0);
      });
      const hideHandle = await Keyboard.addListener('keyboardWillHide', () => {
        if (disposed) return;
        clearKeyboardInset();
      });
      const didHideHandle = await Keyboard.addListener('keyboardDidHide', () => {
        if (disposed) return;
        clearKeyboardInset();
      });

      for (const h of [showHandle, didShowHandle, hideHandle, didHideHandle]) {
        if (disposed) {
          void h.remove().catch(() => {});
        } else {
          handles.push(h);
        }
      }
    } catch {
      // Ignore keyboard plugin listener errors
    }
  };

  void register();

  const cleanup = () => {
    if (disposed) return;
    disposed = true;
    clearKeyboardInset();
    while (handles.length > 0) {
      const h = handles.pop();
      if (h) {
        void h.remove().catch(() => {});
      }
    }
    if (activeLifecycleCleanup === cleanup) {
      activeLifecycleCleanup = null;
    }
  };

  activeLifecycleCleanup = cleanup;
  return cleanup;
}

export async function exitNativeApp(): Promise<void> {
  if (!isNativeCapacitorPlatform()) return;
  try {
    await App.exitApp();
  } catch {
    // Ignore exit failures
  }
}

export function dismissActiveOverlayForBack(): boolean {
  return tryDismissDomOverlay();
}
