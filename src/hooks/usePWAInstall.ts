import { useCallback, useEffect, useState } from 'react';
import {
  PWA_INSTALL_DISMISSED_UNTIL_KEY,
  computeDismissedUntilTimestamp,
  isInstallPromptDismissed,
  isIosSafariUserAgent,
  isStandaloneDisplayMode,
  shouldShowInstallPrompt,
} from '../utils/pwaPolicy';

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}

function readDismissedState(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  try {
    const raw = window.localStorage.getItem(PWA_INSTALL_DISMISSED_UNTIL_KEY);
    return isInstallPromptDismissed(Date.now(), raw);
  } catch {
    return false;
  }
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(() =>
    isStandaloneDisplayMode()
  );
  const [isIosSafari] = useState<boolean>(() => {
    if (typeof navigator === 'undefined') {
      return false;
    }
    return isIosSafariUserAgent(
      navigator.userAgent,
      navigator.maxTouchPoints ?? 0
    );
  });
  const [isDismissed, setIsDismissed] = useState<boolean>(() =>
    readDismissedState()
  );
  const [iosGuideOpen, setIosGuideOpen] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    const syncInstalledState = () => {
      setIsInstalled(isStandaloneDisplayMode());
    };

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setIosGuideOpen(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    const mediaQuery = window.matchMedia?.('(display-mode: standalone)');
    mediaQuery?.addEventListener?.('change', syncInstalledState);

    return () => {
      window.removeEventListener(
        'beforeinstallprompt',
        handleBeforeInstallPrompt
      );
      window.removeEventListener('appinstalled', handleAppInstalled);
      mediaQuery?.removeEventListener?.('change', syncInstalledState);
    };
  }, []);

  const dismissInstallPrompt = useCallback(() => {
    setIsDismissed(true);
    setIosGuideOpen(false);
    if (typeof window !== 'undefined') {
      try {
        const until = computeDismissedUntilTimestamp(Date.now());
        window.localStorage.setItem(
          PWA_INSTALL_DISMISSED_UNTIL_KEY,
          String(until)
        );
      } catch {
        // Ignore storage write failures in private browsing
      }
    }
  }, []);

  const promptInstall = useCallback(async () => {
    if (isInstalled) {
      return;
    }

    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      setDeferredPrompt(null);
      if (choice.outcome === 'accepted') {
        setIsInstalled(true);
      } else {
        dismissInstallPrompt();
      }
      return;
    }

    if (isIosSafari) {
      setIosGuideOpen(true);
    }
  }, [deferredPrompt, dismissInstallPrompt, isInstalled, isIosSafari]);

  const canPromptBanner = shouldShowInstallPrompt({
    isStandalone: isInstalled,
    isDismissed,
    hasNativePrompt: Boolean(deferredPrompt),
    isIosSafari,
  });

  const canInstallManually =
    !isInstalled && (Boolean(deferredPrompt) || isIosSafari);

  return {
    isInstalled,
    isIosSafari,
    isDismissed,
    hasNativePrompt: Boolean(deferredPrompt),
    canPromptBanner,
    canInstallManually,
    iosGuideOpen,
    openIosGuide: () => setIosGuideOpen(true),
    closeIosGuide: () => setIosGuideOpen(false),
    promptInstall,
    dismissInstallPrompt,
  };
}
