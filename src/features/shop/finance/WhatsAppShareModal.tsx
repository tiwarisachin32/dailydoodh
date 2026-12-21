import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  MessageCircle,
  Phone,
  RefreshCw,
  RotateCcw,
  Share2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LoadingState } from '../../../components/LoadingState';
import { ApiClientError } from '../../../services/apiClient';
import { isNativeCapacitorPlatform } from '../../../services/apiConfig';
import { financeApi } from '../../../services/financeApi';
import {
  saveAuthenticatedDocument,
  shareAuthenticatedDocument,
} from '../../../services/nativeDocumentService';
import {
  buildValidatedWhatsAppUrl,
  openWhatsAppConversationSafely,
} from '../../../services/nativeExternalHandoff';
import type { WhatsAppShareType } from '../../../types/api';
import {
  formatPaiseToInr,
  formatSignedPaiseAccountLabel,
} from '../../../utils/formatters';

export interface WhatsAppShareTarget {
  type: WhatsAppShareType;
  invoiceId?: string;
  paymentId?: string;
  refundId?: string;
  customerId?: string;
  fromDate?: string;
  toDate?: string;
  titleHint?: string;
}

interface WhatsAppShareModalProps {
  target: WhatsAppShareTarget;
  onClose: () => void;
}

function buildClientWhatsAppLink(
  internationalNumber: string | null | undefined,
  message: string
): string | null {
  return buildValidatedWhatsAppUrl(internationalNumber, message);
}

export function WhatsAppShareModal({
  target,
  onClose,
}: WhatsAppShareModalProps) {
  const { t } = useTranslation(['finance', 'common']);
  const prepareQuery = useQuery({
    queryKey: [
      'whatsapp-share-prepare',
      target.type,
      target.invoiceId ?? null,
      target.paymentId ?? null,
      target.refundId ?? null,
      target.customerId ?? null,
      target.fromDate ?? null,
      target.toDate ?? null,
    ],
    queryFn: () =>
      financeApi.prepareWhatsAppShare({
        type: target.type,
        invoiceId: target.invoiceId,
        paymentId: target.paymentId,
        refundId: target.refundId,
        customerId: target.customerId,
        fromDate: target.fromDate,
        toDate: target.toDate,
      }),
    retry: false,
  });

  const share = prepareQuery.data;

  const [messageText, setMessageText] = useState('');
  const [copied, setCopied] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [isSharingFile, setIsSharingFile] = useState(false);
  const [actionNotice, setActionNotice] = useState<{
    type: 'info' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    if (share) {
      setMessageText(share.renderedMessage);
      setActionNotice(null);
    }
  }, [share]);

  const isNative = isNativeCapacitorPlatform();
  const supportsWebShareFiles = useMemo(() => {
    return (
      isNative ||
      (typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function' &&
        typeof navigator.canShare === 'function')
    );
  }, [isNative]);

  const waLink = useMemo(() => {
    if (!share?.phone.valid) return null;
    return buildClientWhatsAppLink(share.phone.internationalNumber, messageText);
  }, [share?.phone.valid, share?.phone.internationalNumber, messageText]);

  const handleCopyMessage = async () => {
    if (!messageText.trim()) return;
    setActionNotice(null);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(messageText.trim());
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } else {
        setActionNotice({
          type: 'error',
          text: t('finance:shared.whatsappModal.notices.clipboardUnavailable'),
        });
      }
    } catch {
      setActionNotice({
        type: 'error',
        text: t('finance:shared.whatsappModal.notices.copyFailed'),
      });
    }
  };

  const handleDownloadPdf = async () => {
    if (!share?.document.pdfPath) return;
    setActionNotice(null);
    setIsDownloadingPdf(true);
    try {
      const { blob, filename } = await financeApi.fetchSharePdfBlob({
        pdfPath: share.document.pdfPath,
        fallbackFilename:
          share.document.pdfSuggestedFilename ?? 'DailyDoodh-Document.pdf',
        download: true,
      });
      const saveRes = await saveAuthenticatedDocument({
        blob,
        filename,
        kind: 'pdf',
        title: share.document.title,
      });
      if (saveRes.status === 'failed' && saveRes.reason !== 'CANCELLED') {
        setActionNotice({
          type: 'error',
          text: saveRes.reason,
        });
        return;
      }
      setActionNotice({
        type: 'info',
        text: t('finance:shared.whatsappModal.notices.downloadedManualAttach', {
          filename,
        }),
      });
    } catch (err) {
      setActionNotice({
        type: 'error',
        text:
          err instanceof ApiClientError
            ? err.message
            : t('finance:shared.whatsappModal.notices.pdfDownloadError'),
      });
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handleSharePdfOnDevice = async () => {
    if (!share?.document.pdfPath) return;
    setActionNotice(null);
    setIsSharingFile(true);
    try {
      const { blob, filename } = await financeApi.fetchSharePdfBlob({
        pdfPath: share.document.pdfPath,
        fallbackFilename:
          share.document.pdfSuggestedFilename ?? 'DailyDoodh-Document.pdf',
      });
      const res = await shareAuthenticatedDocument({
        blob,
        filename,
        kind: 'pdf',
        title: share.document.title,
        text: messageText.trim(),
      });
      if (res.status === 'unsupported') {
        setActionNotice({
          type: 'info',
          text: t('finance:shared.whatsappModal.notices.directShareUnsupported'),
        });
      } else if (res.status === 'failed') {
        setActionNotice({
          type: 'error',
          text: res.reason,
        });
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        // User dismissed the native share sheet
        return;
      }
      setActionNotice({
        type: 'error',
        text:
          err instanceof ApiClientError
            ? err.message
            : t('finance:shared.whatsappModal.notices.directShareUnavailable'),
      });
    } finally {
      setIsSharingFile(false);
    }
  };

  const handleOpenWhatsApp = async () => {
    if (!waLink) return;
    setActionNotice(null);
    const outcome = await openWhatsAppConversationSafely(waLink);
    if (outcome.status === 'unavailable') {
      setActionNotice({
        type: 'error',
        text: t('pwa:nativeWhatsApp.unavailableFallback', {
          defaultValue:
            'WhatsApp is not available on this device. Copy the message or use Share PDF instead.',
        }),
      });
    } else if (outcome.status === 'invalid') {
      setActionNotice({
        type: 'error',
        text: t('pwa:nativeWhatsApp.invalidRecipient', {
          defaultValue:
            'The customer WhatsApp number or message could not be validated.',
        }),
      });
    }
  };

  const netLabel = share
    ? formatSignedPaiseAccountLabel(share.amountsSummary.customerNetBalancePaise)
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/55 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={target.titleHint ?? t('finance:shared.whatsappModal.titleFallback')}
    >
      <div className="w-full max-w-2xl max-h-[92dvh] flex flex-col rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200 shadow-xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5 bg-slate-50/70">
          <div className="min-w-0 flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <MessageCircle className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-semibold text-slate-900 truncate">
                {share?.document.title ??
                  target.titleHint ??
                  t('finance:shared.whatsappModal.titleFallback')}
              </h3>
              <p className="text-xs text-slate-500 truncate">
                {t('finance:shared.whatsappModal.subtitle')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('finance:shared.whatsappModal.closeAria')}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-200/70 cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {prepareQuery.isLoading && (
            <LoadingState label={t('finance:shared.whatsappModal.loading')} />
          )}

          {prepareQuery.isError && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 space-y-3 text-xs text-red-900">
              <div className="flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-red-700" />
                <div className="space-y-1">
                  <p className="font-semibold">
                    {t('finance:shared.whatsappModal.loadErrorTitle')}
                  </p>
                  <p>
                    {prepareQuery.error instanceof Error
                      ? prepareQuery.error.message
                      : t('finance:shared.whatsappModal.loadErrorFallback')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void prepareQuery.refetch()}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-red-300 bg-white px-3.5 font-semibold text-red-800 hover:bg-red-100 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>{t('common:actions.retry')}</span>
              </button>
            </div>
          )}

          {share && (
            <>
              {/* Recipient & Phone Validation */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-slate-900 text-sm">
                      {share.customer.fullName}
                    </p>
                    <p className="font-mono text-[11px] text-slate-500">
                      {share.customer.customerCode} · {share.document.statusLabel}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="inline-flex items-center gap-1 font-mono font-semibold text-slate-800">
                      <Phone className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                      <span>
                        {share.phone.raw || t('finance:shared.whatsappModal.noPhoneSaved')}
                      </span>
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {share.phone.valid
                        ? t('finance:shared.whatsappModal.phoneMeta', {
                            number: share.phone.internationalNumber,
                            source:
                              share.phone.sourceField === 'whatsappNumber'
                                ? t('finance:shared.whatsappModal.sourceWhatsapp')
                                : t('finance:shared.whatsappModal.sourceMobile'),
                          })
                        : t('finance:shared.whatsappModal.invalidPhone')}
                    </p>
                  </div>
                </div>

                {!share.phone.valid && (
                  <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-red-800 flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>
                      {share.phone.error ??
                        t('finance:shared.whatsappModal.phoneErrorDefault')}{' '}
                      {t('finance:shared.whatsappModal.phoneUpdateHint')}
                    </span>
                  </div>
                )}
              </div>

              {/* Financial Context Summary */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                {share.amountsSummary.originalInvoiceAmountPaise !== null && (
                  <div className="rounded-xl border border-slate-200 bg-white p-3">
                    <p className="text-[11px] text-slate-500">
                      {t('finance:shared.whatsappModal.cards.originalBillAmount')}
                    </p>
                    <p className="mt-1 font-mono font-bold text-slate-900 tabular-nums">
                      {formatPaiseToInr(
                        share.amountsSummary.originalInvoiceAmountPaise
                      )}
                    </p>
                  </div>
                )}

                {share.amountsSummary.invoiceRemainingAmountPaise !== null && (
                  <div className="rounded-xl border border-slate-200 bg-white p-3">
                    <p className="text-[11px] text-slate-500">
                      {t('finance:shared.whatsappModal.cards.remainingOnBill')}
                    </p>
                    <p className="mt-1 font-mono font-bold text-slate-900 tabular-nums">
                      {formatPaiseToInr(
                        share.amountsSummary.invoiceRemainingAmountPaise
                      )}
                    </p>
                  </div>
                )}

                {share.amountsSummary.paymentAmountPaise !== null && (
                  <div className="rounded-xl border border-slate-200 bg-white p-3">
                    <p className="text-[11px] text-slate-500">
                      {t('finance:shared.whatsappModal.cards.paymentReceived')}
                    </p>
                    <p className="mt-1 font-mono font-bold text-emerald-700 tabular-nums">
                      {formatPaiseToInr(share.amountsSummary.paymentAmountPaise)}
                    </p>
                  </div>
                )}

                {share.amountsSummary.refundAmountPaise !== null && (
                  <div className="rounded-xl border border-slate-200 bg-white p-3">
                    <p className="text-[11px] text-slate-500">
                      {t('finance:shared.whatsappModal.cards.refundAmount')}
                    </p>
                    <p className="mt-1 font-mono font-bold text-amber-800 tabular-nums">
                      {formatPaiseToInr(share.amountsSummary.refundAmountPaise)}
                    </p>
                  </div>
                )}

                {share.amountsSummary.statementOpeningBalancePaise != null && (
                  <div className="rounded-xl border border-slate-200 bg-white p-3">
                    <p className="text-[11px] text-slate-500">
                      {t('finance:shared.whatsappModal.cards.periodOpening')}
                    </p>
                    <p className="mt-1 font-mono font-bold text-slate-900 tabular-nums">
                      {
                        formatSignedPaiseAccountLabel(
                          share.amountsSummary.statementOpeningBalancePaise
                        ).text
                      }
                    </p>
                  </div>
                )}

                {share.amountsSummary.statementClosingBalancePaise != null && (
                  <div className="rounded-xl border border-slate-200 bg-white p-3">
                    <p className="text-[11px] text-slate-500">
                      {t('finance:shared.whatsappModal.cards.periodClosing')}
                    </p>
                    <p className="mt-1 font-mono font-bold text-slate-900 tabular-nums">
                      {
                        formatSignedPaiseAccountLabel(
                          share.amountsSummary.statementClosingBalancePaise
                        ).text
                      }
                    </p>
                  </div>
                )}

                {netLabel && (
                  <div className="rounded-xl border border-slate-200 bg-white p-3">
                    <p className="text-[11px] text-slate-500">
                      {t('finance:shared.whatsappModal.cards.currentCustomerBalance')}
                    </p>
                    <p
                      className={`mt-1 font-mono font-bold tabular-nums ${
                        netLabel.tone === 'due'
                          ? 'text-red-700'
                          : netLabel.tone === 'advance'
                          ? 'text-emerald-700'
                          : 'text-slate-900'
                      }`}
                    >
                      {netLabel.text}
                    </p>
                  </div>
                )}

                {share.amountsSummary.unappliedAdvancePaise > 0 && (
                  <div className="rounded-xl border border-slate-200 bg-white p-3">
                    <p className="text-[11px] text-slate-500">
                      {t('finance:shared.whatsappModal.cards.availableAdvance')}
                    </p>
                    <p className="mt-1 font-mono font-bold text-emerald-700 tabular-nums">
                      {formatPaiseToInr(
                        share.amountsSummary.unappliedAdvancePaise
                      )}
                    </p>
                  </div>
                )}
              </div>

              {/* Editable Message Preview */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="whatsapp-share-message-preview"
                    className="block text-xs font-semibold text-slate-800"
                  >
                    {t('finance:shared.whatsappModal.messagePreviewLabel')}
                  </label>
                  <button
                    type="button"
                    onClick={() => setMessageText(share.defaultMessage)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    <span>{t('finance:shared.whatsappModal.resetMessage')}</span>
                  </button>
                </div>
                <textarea
                  id="whatsapp-share-message-preview"
                  rows={6}
                  maxLength={1500}
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                />
              </div>

              {/* Honest PDF Sharing Guidance & Buttons */}
              {share.document.pdfPath && (
                <div className="rounded-xl border border-teal-200 bg-teal-50/60 p-3.5 space-y-2.5 text-xs">
                  <div className="flex items-start gap-2 text-teal-950">
                    <FileText
                      className="h-4 w-4 shrink-0 mt-0.5 text-teal-700"
                      aria-hidden="true"
                    />
                    <p>
                      {t('finance:shared.whatsappModal.pdfGuidanceBase')}{' '}
                      {supportsWebShareFiles
                        ? t('finance:shared.whatsappModal.pdfGuidanceWebShare')
                        : t('finance:shared.whatsappModal.pdfGuidanceManual')}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={isDownloadingPdf}
                      onClick={() => void handleDownloadPdf()}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                    >
                      <Download className="h-4 w-4" aria-hidden="true" />
                      <span>
                        {isDownloadingPdf
                          ? t('finance:shared.whatsappModal.downloadingPdf')
                          : t('finance:shared.whatsappModal.downloadPdf')}
                      </span>
                    </button>

                    {supportsWebShareFiles && (
                      <button
                        type="button"
                        disabled={isSharingFile || !messageText.trim()}
                        onClick={() => void handleSharePdfOnDevice()}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-teal-700 bg-teal-700 px-3.5 font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
                      >
                        <Share2 className="h-4 w-4" aria-hidden="true" />
                        <span>
                          {isSharingFile
                            ? t('finance:shared.whatsappModal.preparingPdf')
                            : t('finance:shared.whatsappModal.sharePdfViaDevice')}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {actionNotice && (
                <div
                  role="status"
                  className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                    actionNotice.type === 'error'
                      ? 'border-red-200 bg-red-50 text-red-800'
                      : 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  }`}
                >
                  {actionNotice.text}
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer Actions */}
        <div className="border-t border-slate-200 bg-slate-50/70 px-5 py-3.5 pb-safe flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            {t('common:actions.close')}
          </button>

          {share && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!messageText.trim()}
                onClick={() => void handleCopyMessage()}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                    <span>{t('finance:shared.whatsappModal.copied')}</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    <span>{t('finance:shared.whatsappModal.copyMessage')}</span>
                  </>
                )}
              </button>

              {waLink ? (
                isNative ? (
                  <button
                    type="button"
                    onClick={() => void handleOpenWhatsApp()}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    <span>{t('finance:shared.whatsappModal.openWhatsApp')}</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ) : (
                  <a
                    href={waLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    <span>{t('finance:shared.whatsappModal.openWhatsApp')}</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                )
              ) : (
                <button
                  type="button"
                  disabled
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-slate-300 px-4 text-xs font-semibold text-slate-600 cursor-not-allowed"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>{t('finance:shared.whatsappModal.openWhatsApp')}</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
