import { useEffect, useRef, useState } from 'react';
import { subscribeNativeNetworkStatus } from '../services/nativeLifecycleBridge';

const RECONNECTED_BANNER_DURATION_MS = 3_500;

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine
  );
  const [justReconnected, setJustReconnected] = useState(false);
  const wasOfflineRef = useRef(
    typeof navigator === 'undefined' ? false : !navigator.onLine
  );
  const isOnlineRef = useRef<boolean>(
    typeof navigator === 'undefined' ? true : navigator.onLine
  );

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    let reconnectTimer: ReturnType<typeof setTimeout> | undefined;

    const handleOffline = () => {
      if (!isOnlineRef.current && wasOfflineRef.current) {
        return;
      }
      if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = undefined;
      }
      isOnlineRef.current = false;
      wasOfflineRef.current = true;
      setJustReconnected(false);
      setIsOnline(false);
    };

    const handleOnline = () => {
      isOnlineRef.current = true;
      setIsOnline(true);
      if (wasOfflineRef.current) {
        wasOfflineRef.current = false;
        setJustReconnected(true);
        if (reconnectTimer) {
          clearTimeout(reconnectTimer);
        }
        reconnectTimer = setTimeout(() => {
          setJustReconnected(false);
        }, RECONNECTED_BANNER_DURATION_MS);
      }
    };

    const unsubscribeNative = subscribeNativeNetworkStatus((connected) => {
      if (connected) {
        handleOnline();
      } else {
        handleOffline();
      }
    });

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);

    return () => {
      unsubscribeNative();
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
      if (reconnectTimer) {
        clearTimeout(reconnectTimer);
      }
    };
  }, []);

  return { isOnline, justReconnected };
}
