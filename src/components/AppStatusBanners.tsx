import { CheckCircle2, CloudLightning, RefreshCw, WifiOff, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { usePwaUpdates } from '../hooks/usePwaUpdates';
import { subscribeColdStartStatus } from '../services/apiClient';

export function AppStatusBanners() {
  const { isOnline, justReconnected } = useOnlineStatus();
  const {
    updateAvailable,
    updateDeferred,
    applyingUpdate,
    applyUpdate,
    dismissUpdate,
  } = usePwaUpdates();
  const [isWakingServer, setIsWakingServer] = useState(false);

  useEffect(() => {
    return subscribeColdStartStatus(setIsWakingServer);
  }, []);

  if (!updateAvailable && isOnline && !justReconnected && !isWakingServer) {
    return null;
  }

  return (
    <div className="space-y-2 mb-4 no-print" aria-live="polite">
      {!isOnline && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs sm:text-sm text-amber-950"
        >
          <WifiOff
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
            aria-hidden="true"
          />
          <p className="min-w-0 leading-snug">
            <strong className="font-semibold">You are offline.</strong>{' '}
            Delivery updates, payments, and bills require an active internet connection and will not save while offline.
          </p>
        </div>
      )}

      {isOnline && justReconnected && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs sm:text-sm text-emerald-900"
        >
          <CheckCircle2
            className="h-4 w-4 shrink-0 text-emerald-700"
            aria-hidden="true"
          />
          <p className="font-medium">
            Back online — your connection has been restored.
          </p>
        </div>
      )}

      {isOnline && isWakingServer && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2.5 text-xs sm:text-sm text-sky-950"
        >
          <CloudLightning
            className="h-4 w-4 shrink-0 text-sky-700 animate-pulse"
            aria-hidden="true"
          />
          <p className="min-w-0">
            <strong className="font-semibold">Connecting to DailyDoodh…</strong>{' '}
            The server is waking up; this can take a few seconds.
          </p>
        </div>
      )}

      {updateAvailable && (
        <div
          role="status"
          className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-3 text-xs sm:text-sm text-teal-950"
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <RefreshCw
              className="mt-0.5 h-4 w-4 shrink-0 text-teal-700"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="font-semibold">App update ready</p>
              <p className="text-xs text-teal-800">
                {updateDeferred
                  ? 'Waiting for active save to finish before reloading.'
                  : 'Reload when convenient to get the latest DailyDoodh version.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void applyUpdate()}
              disabled={updateDeferred || applyingUpdate}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-3.5 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${applyingUpdate ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              {updateDeferred
                ? 'Saving in progress...'
                : applyingUpdate
                ? 'Updating...'
                : 'Reload to Update'}
            </button>
            <button
              type="button"
              onClick={dismissUpdate}
              aria-label="Dismiss update notification"
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-teal-200 bg-white text-teal-800 hover:bg-teal-100 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
