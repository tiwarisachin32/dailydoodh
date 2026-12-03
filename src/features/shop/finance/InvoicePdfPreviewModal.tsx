import { useCallback } from 'react';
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
      title={`${invoiceNumber ?? 'Monthly Invoice'} · A4 PDF`}
      subtitle={[customerName, billingMonth].filter(Boolean).join(' · ') || null}
      ariaLabel="Monthly Invoice PDF Preview"
      defaultFilename={`DailyDoodh-${invoiceNumber ?? invoiceId.slice(-6)}.pdf`}
      loadingText="Generating A4 monthly invoice PDF..."
      errorTitle="Unable to load invoice PDF"
      fallbackErrorText="Unable to load monthly invoice PDF. Please try again."
      fetchPdf={fetchPdf}
      downloadFallbackPdf={downloadFallbackPdf}
      autoPrint={autoPrint}
      onClose={onClose}
      onPrintFallback={onPrintFallback}
    />
  );
}
