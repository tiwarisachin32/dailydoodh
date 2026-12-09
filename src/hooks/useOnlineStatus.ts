import { useEffect, useRef, useState } from 'react';

const RECONNECTED_BANNER_DURATION_MS = 3_500;

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine
  );
  const [justReconnected, setJustReconnected] = useState(false);
  const wasOfflineRef = useRef(
    typeof navigator === 'undefined' ? false : !navigator.onLine
  );

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    let reconnectTimer: ReturnType<typeof setTimeout> | undefined;

    const handleOffline = () => {
      if (reconnectTimer) {
        clearTimeout(reconnectTimer);
      }
      wasOfflineRef.current = true;
      setJustReconnected(false);
      setIsOnline(false);
    };

    const handleOnline = () => {
      setIsOnline(true);
      if (wasOfflineRef.current) {
        wasOfflineRef.current = false;
        setJustReconnected(true);
        reconnectTimer = setTimeout(() => {
          setJustReconnected(false);
        }, RECONNECTED_BANNER_DURATION_MS);
      }
    };

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);

    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
      if (reconnectTimer) {
        clearTimeout(reconnectTimer);
      }
    };
  }, []);

  return { isOnline, justReconnected };
}
