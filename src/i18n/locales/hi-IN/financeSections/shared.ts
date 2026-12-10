const sharedHi = {
  pdfModal: {
    downloadPdf: 'PDF डाउनलोड करें',
    printA4: 'A4 प्रिंट करें',
    closeAria: 'PDF प्रीव्यू बंद करें',
    mobileHintTap: 'मोबाइल ब्राउज़र पर',
    mobileHintToSave: 'खोलने या सेव करने के लिए ऊपर दिए गए',
    mobileHintCleanly: 'पर टैप करें।',
    invoice: {
      defaultTitle: 'मासिक बिल',
      title: '{{label}} · A4 PDF',
      ariaLabel: 'मासिक बिल PDF प्रीव्यू',
      loadingText: 'A4 मासिक बिल PDF बन रहा है...',
      errorTitle: 'बिल PDF लोड नहीं हो सका',
      fallbackError: 'मासिक बिल PDF लोड नहीं हो सका। कृपया पुनः प्रयास करें।',
    },
    receipt: {
      refundFallback: 'रिफंड रसीद',
      paymentFallback: 'भुगतान रसीद',
      title: '{{label}} · A4 PDF',
      refundAriaLabel: 'रिफंड रसीद PDF प्रीव्यू',
      paymentAriaLabel: 'भुगतान रसीद PDF प्रीव्यू',
      refundLoadingText: 'A4 रिफंड रसीद PDF बन रहा है...',
      paymentLoadingText: 'A4 भुगतान रसीद PDF बन रहा है...',
      refundErrorTitle: 'रिफंड रसीद PDF लोड नहीं हो सका',
      paymentErrorTitle: 'भुगतान रसीद PDF लोड नहीं हो सका',
      refundFallbackError: 'रिफंड रसीद PDF लोड नहीं हो सका। कृपया पुनः प्रयास करें।',
      paymentFallbackError: 'भुगतान रसीद PDF लोड नहीं हो सका। कृपया पुनः प्रयास करें।',
    },
  },
  whatsappModal: {
    titleFallback: 'WhatsApp से भेजें',
    subtitle: 'WhatsApp खोलने से पहले संदेश देखें',
    closeAria: 'WhatsApp शेयर विंडो बंद करें',
    loading: 'सटीक बकाया और संदेश प्रीव्यू तैयार हो रहा है',
    loadErrorTitle: 'WhatsApp शेयर तैयार नहीं हो सका',
    loadErrorFallback: 'कृपया पुनः प्रयास करें।',
    noPhoneSaved: 'कोई नंबर सहेजा नहीं गया',
    sourceWhatsapp: 'WhatsApp #',
    sourceMobile: 'मोबाइल #',
    phoneMeta: 'wa.me/{{number}} ({{source}})',
    invalidPhone: 'अमान्य या अनुपस्थित फोन नंबर',
    phoneErrorDefault: 'WhatsApp शेयर करने के लिए ग्राहक का फोन नंबर अमान्य है।',
    phoneUpdateHint: 'पहले ग्राहक प्रोफ़ाइल में मोबाइल/WhatsApp नंबर अपडेट करें।',
    cards: {
      originalBillAmount: 'मूल बिल राशि',
      remainingOnBill: 'बिल पर शेष राशि',
      paymentReceived: 'प्राप्त भुगतान',
      refundAmount: 'रिफंड राशि',
      periodOpening: 'अवधि प्रारंभिक शेष',
      periodClosing: 'अवधि अंतिम शेष',
      currentCustomerBalance: 'ग्राहक का वर्तमान शेष',
      availableAdvance: 'उपलब्ध एडवांस',
    },
    messagePreviewLabel: 'संदेश प्रीव्यू (WhatsApp खोलने से पहले संपादन योग्य)',
    resetMessage: 'संदेश रीसेट करें',
    pdfGuidanceBase:
      'WhatsApp लिंक पहले से भरे संदेश के साथ खुलते हैं, लेकिन PDF फ़ाइलें अपने-आप संलग्न नहीं कर सकते।',
    pdfGuidanceWebShare:
      'समर्थित मोबाइल/डेस्कटॉप ब्राउज़र पर डिवाइस से PDF शेयर करें, या PDF डाउनलोड करके WhatsApp में मैन्युअल रूप से जोड़ें।',
    pdfGuidanceManual:
      'पहले PDF डाउनलोड करें और फिर WhatsApp चैट में मैन्युअल रूप से संलग्न करें।',
    downloadingPdf: 'PDF डाउनलोड हो रहा है...',
    downloadPdf: 'PDF डाउनलोड करें',
    preparingPdf: 'PDF तैयार हो रहा है...',
    sharePdfViaDevice: 'डिवाइस से PDF शेयर करें',
    copied: 'कॉपी हो गया',
    copyMessage: 'संदेश कॉपी करें',
    openWhatsApp: 'WhatsApp खोलें',
    notices: {
      clipboardUnavailable:
        'इस ब्राउज़र में क्लिपबोर्ड उपलब्ध नहीं है। संदेश को मैन्युअल रूप से चुनकर कॉपी करें।',
      copyFailed:
        'स्वचालित कॉपी विफल रही। संदेश को मैन्युअल रूप से चुनकर कॉपी करें।',
      downloadedManualAttach:
        '{{filename}} डाउनलोड हो गया। अब आप इसे WhatsApp के अंदर मैन्युअल रूप से संलग्न कर सकते हैं।',
      pdfDownloadError: 'PDF दस्तावेज़ डाउनलोड नहीं हो सका।',
      directShareUnsupported:
        'आपका ब्राउज़र सीधे PDF फ़ाइल शेयरिंग का समर्थन नहीं करता है। नीचे से PDF डाउनलोड करें और WhatsApp में मैन्युअल रूप से जोड़ें।',
      directShareUnavailable:
        'इस डिवाइस/ब्राउज़र पर सीधा PDF शेयर उपलब्ध नहीं है। कृपया PDF डाउनलोड करें और WhatsApp में मैन्युअल रूप से जोड़ें।',
    },
  },
} as const;

export default sharedHi;
