import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { financeApi } from '../../../services/financeApi';
import { DocumentPdfPreviewModal } from './DocumentPdfPreviewModal';

interface InvoicePdfPreviewModalProps {
  invoiceId: string;
  invoiceNumber?: string | null;
  customerName?: string | null;
  billingMonth?: string | null;
  autoPrint?: boolean;
  onClose: () => void;
  onPrintFallback?: () => void;
}

export function InvoicePdfPreviewModal({
  invoiceId,
  invoiceNumber,
  customerName,
  billingMonth,
  autoPrint = false,
  onClose,
  onPrintFallback,
}: InvoicePdfPreviewModalProps) {
  const { t } = useTranslation(['finance']);

  const fetchPdf = useCallback(
    (signal?: AbortSignal) =>
      financeApi.getInvoicePdf(invoiceId, { download: false, signal }),
    [invoiceId]
  );

  const downloadFallbackPdf = useCallback(
    () => financeApi.downloadInvoicePdf(invoiceId),
    [invoiceId]
  );

  return (
    <DocumentPdfPreviewModal
      title={t('finance:shared.pdfModal.invoice.title', {
        label: invoiceNumber ?? t('finance:shared.pdfModal.invoice.defaultTitle'),
      })}
      subtitle={[customerName, billingMonth].filter(Boolean).join(' · ') || null}
      ariaLabel={t('finance:shared.pdfModal.invoice.ariaLabel')}
      defaultFilename={`DailyDoodh-${invoiceNumber ?? invoiceId.slice(-6)}.pdf`}
      loadingText={t('finance:shared.pdfModal.invoice.loadingText')}
      errorTitle={t('finance:shared.pdfModal.invoice.errorTitle')}
      fallbackErrorText={t('finance:shared.pdfModal.invoice.fallbackError')}
      fetchPdf={fetchPdf}
      downloadFallbackPdf={downloadFallbackPdf}
      autoPrint={autoPrint}
      onClose={onClose}
      onPrintFallback={onPrintFallback}
    />
  );
}
