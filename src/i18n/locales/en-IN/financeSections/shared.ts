const sharedEn = {
  pdfModal: {
    downloadPdf: 'Download PDF',
    printA4: 'Print A4',
    closeAria: 'Close PDF preview',
    mobileHintTap: 'Tap',
    mobileHintToSave: 'above to open or save',
    mobileHintCleanly: 'cleanly on mobile browsers.',
    invoice: {
      defaultTitle: 'Monthly Invoice',
      title: '{{label}} · A4 PDF',
      ariaLabel: 'Monthly Invoice PDF Preview',
      loadingText: 'Generating A4 monthly invoice PDF...',
      errorTitle: 'Unable to load invoice PDF',
      fallbackError: 'Unable to load monthly invoice PDF. Please try again.',
    },
    receipt: {
      refundFallback: 'Refund Receipt',
      paymentFallback: 'Payment Receipt',
      title: '{{label}} · A4 PDF',
      refundAriaLabel: 'Refund Receipt PDF Preview',
      paymentAriaLabel: 'Payment Receipt PDF Preview',
      refundLoadingText: 'Generating A4 refund receipt PDF...',
      paymentLoadingText: 'Generating A4 payment receipt PDF...',
      refundErrorTitle: 'Unable to load refund receipt PDF',
      paymentErrorTitle: 'Unable to load payment receipt PDF',
      refundFallbackError: 'Unable to load refund receipt PDF. Please try again.',
      paymentFallbackError: 'Unable to load payment receipt PDF. Please try again.',
    },
  },
  whatsappModal: {
    titleFallback: 'Share via WhatsApp',
    subtitle: 'Preview message before opening WhatsApp',
    closeAria: 'Close WhatsApp share modal',
    loading: 'Preparing authoritative balances and message preview',
    loadErrorTitle: 'Unable to prepare WhatsApp share',
    loadErrorFallback: 'Please try again.',
    noPhoneSaved: 'No phone saved',
    sourceWhatsapp: 'WhatsApp #',
    sourceMobile: 'Mobile #',
    phoneMeta: 'wa.me/{{number}} ({{source}})',
    invalidPhone: 'Invalid or missing phone',
    phoneErrorDefault: 'Customer phone number is invalid for WhatsApp sharing.',
    phoneUpdateHint: 'Update the customer profile mobile/WhatsApp number first.',
    cards: {
      originalBillAmount: 'Original Bill Amount',
      remainingOnBill: 'Remaining on Bill',
      paymentReceived: 'Payment Received',
      refundAmount: 'Refund Amount',
      periodOpening: 'Period Opening',
      periodClosing: 'Period Closing',
      currentCustomerBalance: 'Current Customer Balance',
      availableAdvance: 'Available Advance',
    },
    messagePreviewLabel: 'Message Preview (editable before opening WhatsApp)',
    resetMessage: 'Reset Message',
    pdfGuidanceBase:
      'WhatsApp deep links open with your message pre-filled, but cannot attach PDF files automatically.',
    pdfGuidanceWebShare:
      'Use Share PDF via Device on supported mobile/desktop browsers, or download the PDF and attach it manually in WhatsApp.',
    pdfGuidanceManual:
      'Download the PDF first and attach it manually inside the WhatsApp chat.',
    downloadingPdf: 'Downloading PDF...',
    downloadPdf: 'Download PDF',
    preparingPdf: 'Preparing PDF...',
    sharePdfViaDevice: 'Share PDF via Device',
    copied: 'Copied',
    copyMessage: 'Copy Message',
    openWhatsApp: 'Open WhatsApp',
    notices: {
      clipboardUnavailable:
        'Clipboard access is unavailable in this browser. Select and copy the message text manually.',
      copyFailed:
        'Unable to copy automatically. Select and copy the message text manually.',
      downloadedManualAttach:
        'Downloaded {{filename}}. You can now attach it manually inside WhatsApp.',
      pdfDownloadError: 'Unable to download the PDF document.',
      directShareUnsupported:
        'Your browser does not support direct PDF file sharing. Download the PDF below and attach it manually in WhatsApp.',
      directShareUnavailable:
        'Direct PDF sharing is unavailable on this device/browser. Please download the PDF and attach it manually in WhatsApp.',
    },
  },
} as const;

export default sharedEn;
