export const PWA_INSTALL_DISMISSED_UNTIL_KEY =
  'dailydoodh_pwa_install_dismissed_until';
export const PWA_INSTALL_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;
export const COLD_START_SLOW_THRESHOLD_MS = 3_500;

export interface DisplayModeEnv {
  matchMedia?: (query: string) => { matches: boolean };
  navigator?: { standalone?: boolean };
  referrer?: string;
}

export function isStandaloneDisplayMode(env?: DisplayModeEnv): boolean {
  const target: DisplayModeEnv | undefined =
    env ??
    (typeof window !== 'undefined'
      ? {
          matchMedia: window.matchMedia?.bind(window),
          navigator: window.navigator as { standalone?: boolean },
          referrer: typeof document !== 'undefined' ? document.referrer : '',
        }
      : undefined);

  if (!target) {
    return false;
  }

  try {
    if (
      target.matchMedia?.('(display-mode: standalone)')?.matches ||
      target.matchMedia?.('(display-mode: fullscreen)')?.matches ||
      target.matchMedia?.('(display-mode: minimal-ui)')?.matches
    ) {
      return true;
    }
  } catch {
    // Ignore matchMedia errors in restricted browsers
  }

  if (target.navigator?.standalone === true) {
    return true;
  }

  if (target.referrer?.startsWith('android-app://')) {
    return true;
  }

  return false;
}

export function isIosSafariUserAgent(
  userAgent: string,
  maxTouchPoints = 0
): boolean {
  if (!userAgent) {
    return false;
  }

  const isIosDevice =
    /iPad|iPhone|iPod/i.test(userAgent) ||
    (/Macintosh/i.test(userAgent) && maxTouchPoints > 1);

  if (!isIosDevice) {
    return false;
  }

  // Exclude non-Safari iOS browsers where Apple WebKit "Add to Home Screen"
  // shares differently or Chrome-on-iOS tokens are present.
  const isThirdPartyIosBrowser =
    /CriOS|FxiOS|EdgiOS|OPiOS|DuckDuckGo|YaBrowser|GSA/i.test(userAgent);

  if (isThirdPartyIosBrowser) {
    return false;
  }

  return /Safari/i.test(userAgent);
}

export function isInstallPromptDismissed(
  nowMs: number,
  dismissedUntilRaw: string | null
): boolean {
  if (!dismissedUntilRaw) {
    return false;
  }
  const parsed = Number(dismissedUntilRaw);
  return Number.isFinite(parsed) && parsed > nowMs;
}

export function computeDismissedUntilTimestamp(
  nowMs: number,
  cooldownMs = PWA_INSTALL_COOLDOWN_MS
): number {
  return nowMs + cooldownMs;
}

export function shouldShowInstallPrompt(params: {
  isStandalone: boolean;
  isDismissed: boolean;
  hasNativePrompt: boolean;
  isIosSafari: boolean;
}): boolean {
  if (params.isStandalone || params.isDismissed) {
    return false;
  }
  return params.hasNativePrompt || params.isIosSafari;
}

export function isApiOrSensitivePath(pathname: string): boolean {
  const normalized = pathname.trim().toLowerCase();
  if (normalized === '/api' || normalized.startsWith('/api/')) {
    return true;
  }
  if (
    normalized === '/assets/aistudio' ||
    normalized.startsWith('/assets/aistudio/') ||
    normalized.startsWith('/src/assets/aistudio/')
  ) {
    return true;
  }
  if (/\.pdf(\?.*)?$/i.test(normalized)) {
    return true;
  }
  return false;
}

export function shouldDeferAppUpdate(
  activeMutationsCount: number,
  hasBlockingFlow = false
): boolean {
  return activeMutationsCount > 0 || hasBlockingFlow;
}
