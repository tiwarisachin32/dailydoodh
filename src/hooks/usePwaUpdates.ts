import { useIsMutating } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { shouldDeferAppUpdate } from '../utils/pwaPolicy';

const SW_UPDATE_CHECK_INTERVAL_MS = 30 * 60 * 1000;

export function usePwaUpdates() {
  const activeMutations = useIsMutating();
  const registrationRef = useRef<ServiceWorkerRegistration | null>(null);
  const [dismissedUpdate, setDismissedUpdate] = useState(false);
  const [applyingUpdate, setApplyingUpdate] = useState(false);

  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_swUrl, registration) {
      registrationRef.current = registration ?? null;
    },
    onRegisterError(error) {
      if (import.meta.env.DEV) {
        console.warn('[DailyDoodh PWA] Service worker registration skipped:', error);
      }
    },
  });

  useEffect(() => {
    if (needRefresh) {
      setDismissedUpdate(false);
    }
  }, [needRefresh]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }

    const checkForUpdates = () => {
      if (!navigator.onLine || document.visibilityState !== 'visible') {
        return;
      }
      void registrationRef.current?.update().catch(() => {
        // Ignore periodic SW update check errors while offline or waking
      });
    };

    const intervalId = window.setInterval(
      checkForUpdates,
      SW_UPDATE_CHECK_INTERVAL_MS
    );
    document.addEventListener('visibilitychange', checkForUpdates);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', checkForUpdates);
    };
  }, []);

  const updateDeferred = shouldDeferAppUpdate(activeMutations);

  const applyUpdate = useCallback(async () => {
    if (updateDeferred || applyingUpdate) {
      return;
    }
    setApplyingUpdate(true);
    try {
      await updateServiceWorker(true);
    } finally {
      setApplyingUpdate(false);
    }
  }, [applyingUpdate, updateDeferred, updateServiceWorker]);

  const dismissUpdate = useCallback(() => {
    setDismissedUpdate(true);
    setNeedRefresh(false);
  }, [setNeedRefresh]);

  return {
    updateAvailable: needRefresh && !dismissedUpdate,
    updateDeferred,
    activeMutations,
    applyingUpdate,
    applyUpdate,
    dismissUpdate,
  };
}
