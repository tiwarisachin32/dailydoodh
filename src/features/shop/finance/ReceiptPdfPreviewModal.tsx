import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { financeApi } from '../../../services/financeApi';
import { DocumentPdfPreviewModal } from './DocumentPdfPreviewModal';

interface ReceiptPdfPreviewModalProps {
  kind: 'payment' | 'refund';
  recordId: string;
  receiptNumber?: string | null;
  customerName?: string | null;
  dateLabel?: string | null;
  autoPrint?: boolean;
  onClose: () => void;
  onPrintFallback?: () => void;
}

export function ReceiptPdfPreviewModal({
  kind,
  recordId,
  receiptNumber,
  customerName,
  dateLabel,
  autoPrint = false,
  onClose,
  onPrintFallback,
}: ReceiptPdfPreviewModalProps) {
  const { t } = useTranslation(['finance']);
  const isRefund = kind === 'refund';

  const fetchPdf = useCallback(
    (signal?: AbortSignal) =>
      isRefund
        ? financeApi.getRefundReceiptPdf(recordId, { download: false, signal })
        : financeApi.getPaymentReceiptPdf(recordId, { download: false, signal }),
    [isRefund, recordId]
  );

  const downloadFallbackPdf = useCallback(
    () =>
      isRefund
        ? financeApi.downloadRefundReceiptPdf(recordId)
        : financeApi.downloadPaymentReceiptPdf(recordId),
    [isRefund, recordId]
  );

  const fallbackLabel = isRefund
    ? t('finance:shared.pdfModal.receipt.refundFallback')
    : t('finance:shared.pdfModal.receipt.paymentFallback');

  return (
    <DocumentPdfPreviewModal
      title={t('finance:shared.pdfModal.receipt.title', {
        label: receiptNumber ?? fallbackLabel,
      })}
      subtitle={[customerName, dateLabel].filter(Boolean).join(' · ') || null}
      ariaLabel={
        isRefund
          ? t('finance:shared.pdfModal.receipt.refundAriaLabel')
          : t('finance:shared.pdfModal.receipt.paymentAriaLabel')
      }
      defaultFilename={`DailyDoodh-${receiptNumber ?? recordId.slice(-6)}.pdf`}
      loadingText={
        isRefund
          ? t('finance:shared.pdfModal.receipt.refundLoadingText')
          : t('finance:shared.pdfModal.receipt.paymentLoadingText')
      }
      errorTitle={
        isRefund
          ? t('finance:shared.pdfModal.receipt.refundErrorTitle')
          : t('finance:shared.pdfModal.receipt.paymentErrorTitle')
      }
      fallbackErrorText={
        isRefund
          ? t('finance:shared.pdfModal.receipt.refundFallbackError')
          : t('finance:shared.pdfModal.receipt.paymentFallbackError')
      }
      fetchPdf={fetchPdf}
      downloadFallbackPdf={downloadFallbackPdf}
      autoPrint={autoPrint}
      onClose={onClose}
      onPrintFallback={onPrintFallback}
    />
  );
}
