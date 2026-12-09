import { Download, PlusSquare, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallPromptProps {
  variant?: 'banner' | 'menu-row';
}

export function PWAInstallPrompt({
  variant = 'banner',
}: PWAInstallPromptProps) {
  const {
    isInstalled,
    isIosSafari,
    canPromptBanner,
    canInstallManually,
    iosGuideOpen,
    openIosGuide,
    closeIosGuide,
    promptInstall,
    dismissInstallPrompt,
  } = usePWAInstall();

  const handleAction = () => {
    if (isIosSafari) {
      openIosGuide();
      return;
    }
    void promptInstall();
  };

  const iosModal = iosGuideOpen ? (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/55 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ios-install-guide-title"
      onClick={closeIosGuide}
    >
      <div
        className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white p-5 pb-safe shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/assets/brand/icon-192.png"
              alt="DailyDoodh App Icon"
              className="h-11 w-11 rounded-xl border border-slate-200 object-cover shrink-0"
            />
            <div>
              <h2
                id="ios-install-guide-title"
                className="text-base font-bold text-slate-900"
              >
                Install DailyDoodh on iPhone
              </h2>
              <p className="text-xs text-slate-500">
                Add to your Home Screen via Safari
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeIosGuide}
            aria-label="Close install instructions"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <ol className="mt-4 space-y-3 text-sm text-slate-700">
          <li className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-teal-700 text-xs font-bold text-white">
              1
            </span>
            <div className="min-w-0">
              <p className="font-semibold text-slate-900">
                Tap the Share button in Safari
              </p>
              <p className="mt-0.5 text-xs text-slate-600 flex items-center gap-1.5 flex-wrap">
                <span>Look for</span>
                <Share
                  className="inline h-4 w-4 text-teal-700"
                  aria-hidden="true"
                />
                <span>in the bottom or top Safari bar.</span>
              </p>
            </div>
          </li>

          <li className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-teal-700 text-xs font-bold text-white">
              2
            </span>
            <div className="min-w-0">
              <p className="font-semibold text-slate-900">
                Choose “Add to Home Screen”
              </p>
              <p className="mt-0.5 text-xs text-slate-600 flex items-center gap-1.5 flex-wrap">
                <span>Scroll down and tap</span>
                <PlusSquare
                  className="inline h-4 w-4 text-teal-700"
                  aria-hidden="true"
                />
                <span>Add to Home Screen.</span>
              </p>
            </div>
          </li>

          <li className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-teal-700 text-xs font-bold text-white">
              3
            </span>
            <div className="min-w-0">
              <p className="font-semibold text-slate-900">
                Tap “Add” to finish
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                DailyDoodh will open in full-screen standalone mode right from your Home Screen.
              </p>
            </div>
          </li>
        </ol>

        <div className="mt-5 flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pb-1">
          <button
            type="button"
            onClick={dismissInstallPrompt}
            className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Don&apos;t show again for 7 days
          </button>
          <button
            type="button"
            onClick={closeIosGuide}
            className="min-h-[44px] rounded-xl bg-teal-700 px-5 text-sm font-semibold text-white hover:bg-teal-800 cursor-pointer"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  ) : null;

  if (variant === 'menu-row') {
    if (isInstalled || !canInstallManually) {
      return null;
    }

    return (
      <>
        <button
          type="button"
          onClick={handleAction}
          className="flex min-h-[56px] w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F8F1E3] text-[#193E52] border border-amber-200/80">
              <Smartphone className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900">
                Install DailyDoodh App
              </p>
              <p className="text-xs text-slate-500 truncate">
                {isIosSafari
                  ? 'Add to iPhone Home Screen via Safari'
                  : 'Quick launch from your home screen'}
              </p>
            </div>
          </div>
          <span className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-xl bg-teal-700 px-3 text-xs font-semibold text-white">
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Install
          </span>
        </button>
        {iosModal}
      </>
    );
  }

  if (!canPromptBanner) {
    return iosModal;
  }

  return (
    <>
      <aside
        aria-label="Install DailyDoodh App"
        className="rounded-2xl border border-teal-200 bg-white p-3.5 sm:p-4 shadow-xs"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/assets/brand/icon-192.png"
              alt="DailyDoodh"
              className="h-10 w-10 shrink-0 rounded-xl border border-slate-200 object-cover"
            />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900">
                Install DailyDoodh
              </p>
              <p className="text-xs text-slate-600">
                {isIosSafari
                  ? 'Add to your iPhone Home Screen for fast full-screen access.'
                  : 'Install on your home screen for faster daily deliveries & billing.'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={dismissInstallPrompt}
              className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Not now
            </button>
            <button
              type="button"
              onClick={handleAction}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-4 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer"
            >
              {isIosSafari ? (
                <>
                  <Share className="h-4 w-4" aria-hidden="true" />
                  How to Install
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Install App
                </>
              )}
            </button>
          </div>
        </div>
      </aside>
      {iosModal}
    </>
  );
}
