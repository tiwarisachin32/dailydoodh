import {
  AlertTriangle,
  Download,
  FileText,
  Printer,
  RefreshCw,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiClientError } from '../../../services/apiClient';

interface DocumentPdfPreviewModalProps {
  title: string;
  subtitle?: string | null;
  ariaLabel: string;
  defaultFilename: string;
  loadingText: string;
  errorTitle: string;
  fallbackErrorText: string;
  fetchPdf: (signal?: AbortSignal) => Promise<{ blob: Blob; filename: string }>;
  downloadFallbackPdf: () => Promise<{ filename: string }>;
  autoPrint?: boolean;
  onClose: () => void;
  onPrintFallback?: () => void;
}

export function DocumentPdfPreviewModal({
  title,
  subtitle,
  ariaLabel,
  defaultFilename,
  loadingText,
  errorTitle,
  fallbackErrorText,
  fetchPdf,
  downloadFallbackPdf,
  autoPrint = false,
  onClose,
  onPrintFallback,
}: DocumentPdfPreviewModalProps) {
  const { t } = useTranslation(['finance', 'common']);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const blobUrlRef = useRef<string | null>(null);
  const loadedBlobRef = useRef<{ blob: Blob; filename: string } | null>(null);
  const autoPrintedRef = useRef(false);

  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [filename, setFilename] = useState<string>(defaultFilename);
  const [iframeLoaded, setIframeLoaded] = useState(false);

  const revokeCurrentUrl = useCallback(() => {
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = null;
    }
  }, []);

  const loadPdf = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setError(null);
      setIframeLoaded(false);
      revokeCurrentUrl();
      setBlobUrl(null);
      loadedBlobRef.current = null;

      try {
        const res = await fetchPdf(signal);
        if (signal?.aborted) return;
        const url = URL.createObjectURL(res.blob);
        blobUrlRef.current = url;
        loadedBlobRef.current = res;
        setBlobUrl(url);
        setFilename(res.filename);
      } catch (err) {
        if (signal?.aborted) return;
        setError(err instanceof ApiClientError ? err.message : fallbackErrorText);
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [fetchPdf, fallbackErrorText, revokeCurrentUrl]
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadPdf(controller.signal);
    return () => {
      controller.abort();
      revokeCurrentUrl();
    };
  }, [loadPdf, revokeCurrentUrl]);

  const handleDownload = async () => {
    if (downloading || loading) return;
    setDownloading(true);
    setError(null);
    try {
      if (loadedBlobRef.current) {
        const link = document.createElement('a');
        const tempUrl = URL.createObjectURL(loadedBlobRef.current.blob);
        link.href = tempUrl;
        link.download = loadedBlobRef.current.filename || filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.setTimeout(() => URL.revokeObjectURL(tempUrl), 1000);
      } else {
        await downloadFallbackPdf();
      }
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : fallbackErrorText);
    } finally {
      setDownloading(false);
    }
  };

  const handlePrintA4 = useCallback(() => {
    try {
      const frameWin = iframeRef.current?.contentWindow;
      if (frameWin) {
        frameWin.focus();
        frameWin.print();
        return;
      }
    } catch {
      // Fallback handled below if embedded PDF print is blocked by browser
    }
    if (onPrintFallback) {
      onPrintFallback();
    } else {
      window.print();
    }
  }, [onPrintFallback]);

  useEffect(() => {
    if (autoPrint && iframeLoaded && !autoPrintedRef.current) {
      autoPrintedRef.current = true;
      const timer = window.setTimeout(() => {
        handlePrintA4();
      }, 250);
      return () => window.clearTimeout(timer);
    }
  }, [autoPrint, iframeLoaded, handlePrintA4]);

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
    >
      <div className="flex h-[92dvh] sm:h-[88dvh] w-full max-w-4xl flex-col rounded-t-2xl sm:rounded-2xl border border-slate-200 bg-white shadow-xl overflow-hidden pb-safe">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:px-5">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 shrink-0 text-teal-700" />
              <h2 className="truncate text-sm sm:text-base font-bold text-slate-900">
                {title}
              </h2>
            </div>
            {subtitle && (
              <p className="mt-0.5 truncate text-xs text-slate-500">{subtitle}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={loading || downloading || !blobUrl}
              onClick={() => void handleDownload()}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>
                {downloading
                  ? t('common:actions.downloading')
                  : t('finance:shared.pdfModal.downloadPdf')}
              </span>
            </button>

            <button
              type="button"
              disabled={loading || !blobUrl}
              onClick={handlePrintA4}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>{t('finance:shared.pdfModal.printA4')}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label={t('finance:shared.pdfModal.closeAria')}
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto bg-slate-100 p-3 sm:p-4 flex flex-col">
          {loading && (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 py-12 text-slate-600">
              <div className="h-8 w-8 animate-spin rounded-full border-3 border-teal-700 border-t-transparent" />
              <p className="text-xs font-medium">{loadingText}</p>
            </div>
          )}

          {!loading && error && (
            <div className="mx-auto my-auto max-w-md rounded-2xl border border-red-200 bg-white p-5 text-center space-y-3 shadow-sm">
              <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-red-50 text-red-700">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <p className="text-sm font-semibold text-slate-900">{errorTitle}</p>
              <p className="text-xs text-slate-600">{error}</p>
              <div className="flex justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => void loadPdf()}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>{t('common:actions.retry')}</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex min-h-[44px] items-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                >
                  {t('common:actions.close')}
                </button>
              </div>
            </div>
          )}

          {!loading && !error && blobUrl && (
            <div className="flex flex-1 flex-col gap-2.5 min-h-0">
              <div className="sm:hidden rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-xs text-teal-900">
                {t('finance:shared.pdfModal.mobileHintTap')}{' '}
                <span className="font-semibold">
                  {t('finance:shared.pdfModal.downloadPdf')}
                </span>{' '}
                {t('finance:shared.pdfModal.mobileHintToSave')}{' '}
                <span className="font-mono break-all">{filename}</span>{' '}
                {t('finance:shared.pdfModal.mobileHintCleanly')}
              </div>
              <iframe
                ref={iframeRef}
                src={blobUrl}
                onLoad={() => setIframeLoaded(true)}
                title={title}
                className="h-full min-h-[420px] w-full flex-1 rounded-xl border border-slate-200 bg-white"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
