import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Printer,
  QrCode,
  Share2,
  ShieldAlert,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiClientError } from '../../services/apiClient';
import { isNativeCapacitorPlatform } from '../../services/apiConfig';
import {
  saveAuthenticatedDocument,
  shareAuthenticatedDocument,
} from '../../services/nativeDocumentService';
import { shopApi } from '../../services/shopApi';
import type { DocumentSettingsRecord } from '../../types/api';

const CLIENT_UPI_RE =
  /^[a-z0-9][a-z0-9._-]{0,62}[a-z0-9]@[a-z0-9][a-z0-9.-]{0,62}[a-z0-9]$/;

function isValidClientUpiFormat(raw: string): boolean {
  const normalized = raw.trim().toLowerCase();
  if (!normalized || normalized.length < 5 || normalized.length > 100) {
    return false;
  }
  const parts = normalized.split('@');
  if (parts.length !== 2) return false;
  const [handle, psp] = parts;
  if (!handle || !psp) return false;
  if (handle.includes('..') || psp.includes('..')) return false;
  if (!/[a-z]/.test(psp)) return false;
  return CLIENT_UPI_RE.test(normalized);
}

function hasUnsafeTextChars(value: string): boolean {
  return (
    value.includes('<') ||
    value.includes('>') ||
    /javascript\s*:|vbscript\s*:|data\s*:\s*text\/html|\bon[a-z]+\s*=/i.test(
      value
    )
  );
}

interface UpiFormState {
  enableUpiQr: boolean;
  upiId: string;
  upiDisplayName: string;
  showUpiQrOnInvoices: boolean;
  bankPaymentInstructions: string;
}

function toUpiFormState(s: DocumentSettingsRecord): UpiFormState {
  return {
    enableUpiQr: Boolean(s.enableUpiQr),
    upiId: s.upiId ?? '',
    upiDisplayName: s.upiDisplayName ?? '',
    showUpiQrOnInvoices: s.showUpiQrOnInvoices !== false,
    bankPaymentInstructions: s.bankPaymentInstructions ?? '',
  };
}

export interface UpiPaymentQrSectionProps {
  settings: DocumentSettingsRecord;
  isReadOnly: boolean;
}

export function UpiPaymentQrSection({
  settings,
  isReadOnly,
}: UpiPaymentQrSectionProps) {
  const { t } = useTranslation(['shop', 'common', 'pwa']);
  const isNative = isNativeCapacitorPlatform();
  const queryClient = useQueryClient();
  const [form, setForm] = useState<UpiFormState>(() => toUpiFormState(settings));
  const [savedSnapshot, setSavedSnapshot] = useState<UpiFormState>(() =>
    toUpiFormState(settings)
  );
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isSharingQr, setIsSharingQr] = useState(false);

  useEffect(() => {
    const next = toUpiFormState(settings);
    setForm(next);
    setSavedSnapshot(next);
  }, [
    settings.enableUpiQr,
    settings.upiId,
    settings.upiDisplayName,
    settings.showUpiQrOnInvoices,
    settings.bankPaymentInstructions,
  ]);

  useEffect(() => {
    const handleAfterPrint = () => {
      document.body.classList.remove('print-upi-qr-mode');
    };
    window.addEventListener('afterprint', handleAfterPrint);
    return () => {
      window.removeEventListener('afterprint', handleAfterPrint);
      document.body.classList.remove('print-upi-qr-mode');
    };
  }, []);

  const saveMutation = useMutation({
    mutationFn: () =>
      shopApi.updateDocumentSettings({
        enableUpiQr: form.enableUpiQr,
        upiId: form.upiId.trim().toLowerCase() || null,
        upiDisplayName: form.upiDisplayName.trim() || null,
        showUpiQrOnInvoices: form.showUpiQrOnInvoices,
        bankPaymentInstructions: form.bankPaymentInstructions.trim() || null,
      }),
    onSuccess: async (updated) => {
      const next = toUpiFormState(updated);
      setForm(next);
      setSavedSnapshot(next);
      queryClient.setQueryData(['shop-document-settings'], updated);
      setFeedback({
        type: 'success',
        message: updated.enableUpiQr
          ? t('shop:settings.upiQr.savedEnabled')
          : t('shop:settings.upiQr.savedDisabled'),
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['shop-profile'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-dashboard'] }),
      ]);
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        message:
          err instanceof ApiClientError
            ? err.message
            : t('shop:settings.upiQr.saveError'),
      });
    },
  });

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isReadOnly) return;
    setFeedback(null);

    const trimmedUpiId = form.upiId.trim().toLowerCase();
    if (form.enableUpiQr && !trimmedUpiId) {
      setFeedback({
        type: 'error',
        message: t('shop:settings.upiQr.missingUpiIdError'),
      });
      return;
    }

    if (trimmedUpiId && !isValidClientUpiFormat(trimmedUpiId)) {
      setFeedback({
        type: 'error',
        message: t('shop:settings.upiQr.invalidUpiFormatError'),
      });
      return;
    }

    if (
      hasUnsafeTextChars(form.upiDisplayName) ||
      hasUnsafeTextChars(form.bankPaymentInstructions)
    ) {
      setFeedback({
        type: 'error',
        message: t('shop:settings.upiQr.unsafeTextError'),
      });
      return;
    }

    saveMutation.mutate();
  };

  const handleDownloadPng = async () => {
    setFeedback(null);
    setIsDownloading(true);
    try {
      const { blob, filename } = await shopApi.downloadUpiQrPng();
      const res = await saveAuthenticatedDocument({
        blob,
        filename,
        kind: 'png',
        title: settings.effectiveUpiPayeeName || 'UPI QR',
      });
      if (res.status === 'saved' && isNative) {
        setFeedback({
          type: 'success',
          message: t('pwa:nativeDocs.savedTo', {
            location: res.locationLabel,
            defaultValue: 'Saved to {{location}}',
          }),
        });
      } else if (res.status === 'fallback_shared') {
        setFeedback({
          type: 'success',
          message: t('pwa:nativeDocs.sharedFallback', {
            defaultValue: 'Opened device options to save or view this document.',
          }),
        });
      } else if (res.status === 'failed' && res.reason !== 'CANCELLED') {
        setFeedback({ type: 'error', message: res.reason });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof ApiClientError
            ? err.message
            : t('shop:settings.upiQr.downloadError'),
      });
    } finally {
      setIsDownloading(false);
    }
  };

  const handleShareQrPng = async () => {
    setFeedback(null);
    setIsSharingQr(true);
    try {
      const { blob, filename } = await shopApi.downloadUpiQrPng();
      const res = await shareAuthenticatedDocument({
        blob,
        filename,
        kind: 'png',
        title: settings.effectiveUpiPayeeName || 'Shop UPI QR',
      });
      if (res.status === 'unsupported') {
        setFeedback({
          type: 'error',
          message: t('pwa:nativeDocs.noViewerOrShare', {
            defaultValue:
              'Sharing is not available on this device. Try saving the QR image instead.',
          }),
        });
      } else if (res.status === 'failed') {
        setFeedback({ type: 'error', message: res.reason });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof ApiClientError
            ? err.message
            : t('shop:settings.upiQr.downloadError'),
      });
    } finally {
      setIsSharingQr(false);
    }
  };

  const handleCopyUpiId = async () => {
    const value = settings.upiId ?? form.upiId.trim().toLowerCase();
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setFeedback({
        type: 'error',
        message: t('shop:settings.upiQr.clipboardError'),
      });
    }
  };

  const handlePrintQr = () => {
    if (!settings.enableUpiQr || !settings.upiQrDataUrl) return;
    document.body.classList.add('print-upi-qr-mode');
    window.print();
  };

  const hasUnsavedChanges =
    form.enableUpiQr !== savedSnapshot.enableUpiQr ||
    form.upiId.trim().toLowerCase() !== savedSnapshot.upiId.trim().toLowerCase() ||
    form.upiDisplayName.trim() !== savedSnapshot.upiDisplayName.trim() ||
    form.showUpiQrOnInvoices !== savedSnapshot.showUpiQrOnInvoices ||
    form.bankPaymentInstructions.trim() !==
      savedSnapshot.bankPaymentInstructions.trim();

  const canUseVerifiedQr = Boolean(
    settings.enableUpiQr && settings.isUpiConfigValid && settings.upiQrDataUrl
  );

  return (
    <section
      aria-labelledby="upi-payment-qr-heading"
      className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
        <div className="flex items-start gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-800 shrink-0">
            <QrCode className="h-4 w-4" aria-hidden="true" />
          </div>
            <div>
              <h2
                id="upi-payment-qr-heading"
                className="text-base font-semibold text-slate-900"
              >
                {t('shop:settings.upiQr.heading')}
              </h2>
              <p className="text-xs text-slate-500">
                {t('shop:settings.upiQr.subtitle')}
              </p>
            </div>
          </div>

          <span
            className={`inline-flex items-center rounded-lg border px-2.5 py-1 text-xs font-semibold ${
              canUseVerifiedQr
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-slate-200 bg-slate-50 text-slate-600'
            }`}
          >
            {canUseVerifiedQr
              ? t('shop:settings.upiQr.activeBadge')
              : t('shop:settings.upiQr.inactiveBadge')}
          </span>
        </div>

      {feedback && (
        <div
          role="status"
          className={`rounded-xl border p-3.5 text-sm flex items-start gap-2 ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-red-200 bg-red-50 text-red-800'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-950 flex items-start gap-2.5">
        <ShieldAlert className="h-4 w-4 shrink-0 text-amber-700 mt-0.5" aria-hidden="true" />
        <span>{settings.upiOwnershipDisclaimer}</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] gap-6 items-start">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="rounded-xl border border-slate-200 p-4 space-y-3">
            <label className="flex min-h-[36px] items-center justify-between gap-3 cursor-pointer">
              <div>
                <div className="text-sm font-medium text-slate-900">
                  {t('shop:settings.upiQr.enableTitle')}
                </div>
                <div className="text-xs text-slate-500">
                  {t('shop:settings.upiQr.enableSubtitle')}
                </div>
              </div>
              <input
                type="checkbox"
                disabled={isReadOnly || saveMutation.isPending}
                checked={form.enableUpiQr}
                onChange={(e) =>
                  setForm((f) => ({ ...f, enableUpiQr: e.target.checked }))
                }
                className="h-4 w-4 accent-teal-700 shrink-0"
              />
            </label>

            <label className="flex min-h-[36px] items-center justify-between gap-3 cursor-pointer border-t border-slate-100 pt-3">
              <div>
                <div className="text-sm font-medium text-slate-900">
                  {t('shop:settings.upiQr.showOnInvoicesTitle')}
                </div>
                <div className="text-xs text-slate-500">
                  {t('shop:settings.upiQr.showOnInvoicesSubtitle')}
                </div>
              </div>
              <input
                type="checkbox"
                disabled={isReadOnly || saveMutation.isPending}
                checked={form.showUpiQrOnInvoices}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    showUpiQrOnInvoices: e.target.checked,
                  }))
                }
                className="h-4 w-4 accent-teal-700 shrink-0"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="upi-qr-id-input"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                {t('shop:settings.upiQr.shopUpiIdLabel')}
              </label>
              <input
                id="upi-qr-id-input"
                type="text"
                maxLength={100}
                disabled={isReadOnly || saveMutation.isPending}
                value={form.upiId}
                onChange={(e) =>
                  setForm((f) => ({ ...f, upiId: e.target.value }))
                }
                placeholder={t('shop:settings.upiQr.shopUpiIdPlaceholder')}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm font-mono lowercase disabled:bg-slate-50 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              />
              <p className="mt-1 text-[11px] text-slate-500">
                {t('shop:settings.upiQr.upiFormatHint')}
              </p>
            </div>

            <div>
              <label
                htmlFor="upi-qr-payee-input"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                {t('shop:settings.upiQr.payeeDisplayNameLabel')}
              </label>
              <input
                id="upi-qr-payee-input"
                type="text"
                maxLength={120}
                disabled={isReadOnly || saveMutation.isPending}
                value={form.upiDisplayName}
                onChange={(e) =>
                  setForm((f) => ({ ...f, upiDisplayName: e.target.value }))
                }
                placeholder={settings.displayName || settings.shopName}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm disabled:bg-slate-50 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              />
              <p className="mt-1 text-[11px] text-slate-500">
                {t('shop:settings.upiQr.payeeDefaultsHint', {
                  name: settings.displayName,
                })}
              </p>
            </div>
          </div>

          <div>
            <label
              htmlFor="upi-qr-instructions-input"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              {t('shop:settings.upiQr.paymentInstructionsLabel')}
            </label>
            <textarea
              id="upi-qr-instructions-input"
              rows={2}
              maxLength={500}
              disabled={isReadOnly || saveMutation.isPending}
              value={form.bankPaymentInstructions}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  bankPaymentInstructions: e.target.value,
                }))
              }
              placeholder={t(
                'shop:settings.upiQr.paymentInstructionsPlaceholder'
              )}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm disabled:bg-slate-50 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
            />
          </div>

          {!isReadOnly && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <span className="text-xs text-slate-500">
                {hasUnsavedChanges
                  ? t('shop:settings.upiQr.unsavedHint')
                  : t('shop:settings.upiQr.allSavedHint')}
              </span>
              <button
                type="submit"
                disabled={saveMutation.isPending}
                className="min-h-[44px] rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer"
              >
                {saveMutation.isPending
                  ? t('common:actions.saving')
                  : t('shop:settings.upiQr.saveButton')}
              </button>
            </div>
          )}
        </form>

        {/* Verified Fixed QR Card */}
        <div className="upi-qr-print-card rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5 flex flex-col items-center text-center space-y-3">
          <div className="space-y-0.5">
            <div className="text-xs font-bold tracking-wider uppercase text-teal-800">
              {t('shop:settings.upiQr.cardBadge')}
            </div>
            <div className="text-sm font-bold text-slate-900">
              {settings.effectiveUpiPayeeName}
            </div>
          </div>

          {canUseVerifiedQr && settings.upiQrDataUrl ? (
            <>
              <div className="rounded-xl border border-slate-200 bg-white p-2.5 shadow-xs">
                <img
                  src={settings.upiQrDataUrl}
                  alt={t('shop:settings.upiQr.qrAlt', {
                    name: settings.effectiveUpiPayeeName,
                  })}
                  className="h-44 w-44 object-contain"
                />
              </div>

              {hasUnsavedChanges && (
                <div className="no-qr-print rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-900">
                  {t('shop:settings.upiQr.previewStaleNotice')}
                </div>
              )}

              <div className="space-y-1 text-xs">
                <div className="font-mono font-semibold text-slate-800 break-all">
                  {settings.upiId}
                </div>
                <div className="text-slate-600">
                  {t('shop:settings.upiQr.enterManuallyHint')}
                </div>
                {settings.bankPaymentInstructions && (
                  <div className="text-[11px] text-slate-500 max-w-xs">
                    {settings.bankPaymentInstructions}
                  </div>
                )}
              </div>

              <div className="no-qr-print flex flex-wrap items-center justify-center gap-2 pt-1 w-full">
                <button
                  type="button"
                  disabled={isDownloading}
                  onClick={handleDownloadPng}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-teal-700 bg-teal-700 px-3.5 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {isDownloading
                      ? t('common:actions.downloading')
                      : t('shop:settings.upiQr.downloadPng')}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={isSharingQr}
                  onClick={() => void handleShareQrPng()}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-teal-700 bg-white px-3.5 text-xs font-semibold text-teal-800 hover:bg-teal-50 disabled:opacity-60 cursor-pointer"
                >
                  <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {t('pwa:nativeDocs.shareQr', { defaultValue: 'Share QR' })}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyUpiId}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>
                    {copied
                      ? t('shop:settings.upiQr.copiedUpiId')
                      : t('shop:settings.upiQr.copyUpiId')}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handlePrintQr}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('shop:settings.upiQr.printQr')}</span>
                </button>
              </div>
            </>
          ) : (
            <div className="py-8 px-4 space-y-2 text-center">
              <div className="mx-auto h-14 w-14 rounded-2xl border border-dashed border-slate-300 bg-white flex items-center justify-center text-slate-400">
                <QrCode className="h-7 w-7" aria-hidden="true" />
              </div>
              <p className="text-xs font-medium text-slate-700">
                {t('shop:settings.upiQr.noQrTitle')}
              </p>
              <p className="text-[11px] text-slate-500 max-w-[240px]">
                {settings.upiValidationError
                  ? settings.upiValidationError
                  : t('shop:settings.upiQr.noQrFallbackHint')}
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
