import { useCallback } from 'react';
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

  return (
    <DocumentPdfPreviewModal
      title={`${receiptNumber ?? (isRefund ? 'Refund Receipt' : 'Payment Receipt')} · A4 PDF`}
      subtitle={[customerName, dateLabel].filter(Boolean).join(' · ') || null}
      ariaLabel={isRefund ? 'Refund Receipt PDF Preview' : 'Payment Receipt PDF Preview'}
      defaultFilename={`DailyDoodh-${receiptNumber ?? recordId.slice(-6)}.pdf`}
      loadingText={
        isRefund
          ? 'Generating A4 refund receipt PDF...'
          : 'Generating A4 payment receipt PDF...'
      }
      errorTitle={
        isRefund ? 'Unable to load refund receipt PDF' : 'Unable to load payment receipt PDF'
      }
      fallbackErrorText={
        isRefund
          ? 'Unable to load refund receipt PDF. Please try again.'
          : 'Unable to load payment receipt PDF. Please try again.'
      }
      fetchPdf={fetchPdf}
      downloadFallbackPdf={downloadFallbackPdf}
      autoPrint={autoPrint}
      onClose={onClose}
      onPrintFallback={onPrintFallback}
    />
  );
}
