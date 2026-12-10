const paymentsHi = {
  paymentStatus: {
    POSTED: 'पोस्ट किया गया',
    REVERSED: 'पलटा गया',
  },
  targetTypes: {
    INVOICE: 'चालान (बिल)',
    OPENING_BALANCE: 'प्रारंभिक बकाया',
  },
  eligibility: {
    selectCustomer:
      'खाता विवरण देखने और भुगतान दर्ज करने के लिए ग्राहक चुनें।',
    accountLoadError:
      'ग्राहक खाता सारांश लोड नहीं हो सका। भुगतान दर्ज करने से पहले पुनः प्रयास करें।',
    accountLoading: 'ग्राहक वित्तीय खाता सारांश लोड हो रहा है...',
    openingBalancePending:
      'इस ग्राहक का प्रारंभिक बकाया इनिशियलाइज़ेशन लंबित है। भुगतान दर्ज करने से पहले प्रारंभिक बकाया आयात करें।',
    inactiveWithDues:
      'निष्क्रिय ग्राहक पर बकाया है — खुला बकाया चुकाने के लिए भुगतान की अनुमति है।',
    inactiveNoDues: 'निष्क्रिय ग्राहक पर वर्तमान में कोई खुला बकाया नहीं है।',
    advanceOnly:
      'कोई अवैतनिक बिल या खुला बकाया नहीं है। दर्ज किया गया कोई भी भुगतान गैर-आवंटित एडवांस क्रेडिट के रूप में रहेगा।',
  },
  selector: {
    selectedCustomerFallback: 'चयनित ग्राहक',
    customerLabel: 'ग्राहक *',
    clearInvoiceLock: 'ग्राहक बदलने के लिए बिल चयन हटाएं',
    tiedToInvoice: 'बिल से जुड़ा है',
    changeCustomer: 'ग्राहक बदलें',
    keepSelected: 'चयनित रखें',
    switchCustomer: 'बदलें',
    searchPlaceholder: 'नाम, कोड, मोबाइल, इलाका या पता खोजें...',
    searchAria: 'भुगतान के लिए ग्राहक खोजें',
    clearSearchAria: 'ग्राहक खोज साफ़ करें',
    loading: 'ग्राहक लोड हो रहे हैं...',
    loadError: 'ग्राहक लोड नहीं हो सके।',
    noMatches: '“{{query}}” के लिए कोई मिलता-जुलता ग्राहक नहीं मिला।',
    clearSearch: 'खोज साफ़ करें',
    noCustomersYet:
      'इस दुकान में अभी तक कोई ग्राहक नहीं है। भुगतान दर्ज करने से पहले ग्राहक जोड़ें।',
    listboxAria: 'पात्र ग्राहक',
    openingPending: 'प्रारंभिक बकाया इनिशियलाइज़ेशन लंबित',
    pagination: 'पृष्ठ {{page}} / {{totalPages}} ({{count}} ग्राहक)',
    prev: 'पिछला',
    next: 'अगला',
  },
  formModal: {
    title: 'ग्राहक भुगतान दर्ज करें',
    titleWithCustomer: 'ग्राहक भुगतान दर्ज करें — {{name}}',
    subtitle:
      'खुले बकाया से अधिक बची हुई कोई भी राशि सुरक्षित रूप से गैर-आवंटित एडवांस क्रेडिट के रूप में रहती है।',
    validation: {
      selectCustomer: 'कृपया एक ग्राहक चुनें।',
      accountNotReady:
        'ग्राहक वित्तीय खाता भुगतान दर्ज करने के लिए तैयार नहीं है।',
      manualExceedsAmount:
        'कुल मैनुअल आवंटन भुगतान राशि से अधिक नहीं हो सकता।',
      chequeRefRequired:
        'चेक भुगतान के लिए चेक नंबर / बैंक संदर्भ आवश्यक है।',
      submitError: 'भुगतान दर्ज नहीं किया जा सका।',
    },
    loadingSummary: 'ग्राहक वित्तीय खाता सारांश लोड हो रहा है...',
    summaryLoadError: 'ग्राहक वित्तीय सारांश लोड नहीं हो सका।',
    netLabel: 'नेट: {{balance}}',
    outstandingDues: 'बकाया राशि',
    unpaidInvoices: 'अवैतनिक बिल',
    availableAdvance: 'उपलब्ध एडवांस',
    openingBalanceWarning:
      'प्रारंभिक शेष ({{amount}} {{type}}) अभी तक बहीखाते में इनिशियलाइज़ नहीं हुआ है। भुगतान पोस्ट करने से पहले प्रारंभिक शेष आयात करें।',
    reviewAndImport: 'समीक्षा करें और आयात करें',
    fields: {
      amountReceived: 'प्राप्त राशि (₹) *',
      amountPlaceholder: 'जैसे, 1500',
      paymentDate: 'भुगतान तिथि *',
      paymentMethod: 'भुगतान का तरीका *',
      chequeClearedOption: 'चेक (क्लियर हुआ)',
      chequeReferenceLabel: 'क्लियर चेक नंबर / बैंक संदर्भ *',
      referenceLabel: 'संदर्भ / UTR / चेक # (वैकल्पिक)',
      chequeReferencePlaceholder: 'क्लियर चेक नंबर और बैंक दर्ज करें...',
      referencePlaceholder: 'जैसे, UPI संदर्भ 4129...',
      chequeHint:
        'केवल क्लियर हुआ चेक: बैंक क्लियरेंस के बाद ही चेक भुगतान दर्ज करें।',
      allocationStrategy: 'आवंटन रणनीति',
      strategyFifo: 'सबसे पुराना बकाया पहले (FIFO)',
      strategyManual: 'बिल के अनुसार मैनुअल आवंटन',
      notesLabel: 'टिप्पणियां (वैकल्पिक)',
      notesPlaceholder: 'वैकल्पिक रसीद नोट',
    },
    previewWarning: 'प्रीव्यू चेतावनी।',
    preview: {
      title: 'लाइव आवंटन प्रीव्यू',
      current: 'वर्तमान: {{balance}}',
      projected: 'अनुमानित: {{balance}}',
      manualPrompt:
        'विशिष्ट अवैतनिक बिलों / बकाया पर लागू करने के लिए ₹ दर्ज करें:',
      unpaidItem: 'अवैतनिक: {{amount}}',
      dueDate: 'देय {{date}}',
      unappliedRetained: 'शेष गैर-आवंटित एडवांस',
    },
    saving: 'भुगतान सहेजा जा रहा है...',
    save: 'भुगतान सहेजें',
  },
  page: {
    pageTitle: 'ग्राहक भुगतान',
    heading: 'भुगतान रसीदें और संग्रह',
    subtitle:
      'नकद, UPI, बैंक ट्रांसफर और चेक भुगतान, आवंटन और एडवांस क्रेडिट ट्रैक करें।',
    exportCsv: 'CSV निर्यात करें',
    recordPayment: 'भुगतान दर्ज करें',
    pdfError: 'भुगतान रसीद PDF डाउनलोड नहीं हो सकी।',
    loadError: 'भुगतान लोड नहीं हो सके।',
    loading: 'भुगतान लोड हो रहे हैं',
    filters: {
      searchPlaceholder: 'रसीद #, संदर्भ #, ग्राहक खोजें...',
      fromDateAria: 'प्रारंभ तिथि',
      toDateAria: 'अंतिम तिथि',
      allModes: 'सभी माध्यम',
      bankShort: 'बैंक',
      allStatus: 'सभी स्थिति',
    },
    empty: {
      title: 'कोई ग्राहक भुगतान दर्ज नहीं किया गया',
      description:
        'मासिक बिल चुकाने या एडवांस क्रेडिट जोड़ने के लिए ग्राहकों से नकद, UPI या बैंक भुगतान दर्ज करें।',
    },
    table: {
      receiptNumber: 'रसीद #',
      date: 'तिथि',
      customer: 'ग्राहक',
      modeRef: 'माध्यम / संदर्भ',
      amount: 'राशि',
      allocated: 'आवंटित',
      unapplied: 'गैर-आवंटित',
      status: 'स्थिति',
      receiptPdf: 'रसीद PDF',
      customerFallback: 'ग्राहक',
    },
    actions: {
      preview: 'प्रीव्यू',
      saving: 'सहेज रहा है...',
      pdf: 'PDF',
      print: 'प्रिंट',
      whatsapp: 'WhatsApp',
      downloadAria: '{{number}} के लिए रसीद PDF डाउनलोड करें',
      printAria: '{{number}} के लिए A4 रसीद प्रिंट करें',
      whatsappAria: '{{number}} को WhatsApp पर साझा करें',
      shareHint: '{{number}} साझा करें',
    },
    pagination: {
      summary: 'पृष्ठ {{page}} / {{totalPages}} ({{count}} रसीदें)',
      previous: 'पिछला',
      next: 'अगला',
    },
  },
  detail: {
    pageTitleFallback: 'भुगतान रसीद',
    backLink: 'ग्राहक भुगतान पर वापस जाएं',
    loading: 'भुगतान रसीद लोड हो रही है',
    loadError: 'भुगतान रसीद लोड नहीं हो सकी।',
    feedback: {
      allocated:
        '{{allocated}} आवंटित किया गया ({{remaining}} गैर-आवंटित शेष)।',
      allocateError: 'गैर-आवंटित भुगतान क्रेडिट आवंटित नहीं हो सका।',
      reversed: 'भुगतान पलट दिया गया और संबंधित आवंटन फिर से खुल गए।',
      reverseError: 'भुगतान पलटा नहीं जा सका।',
      unallocated:
        '{{count}} आवंटन हटाए गए ({{amount}} गैर-आवंटित क्रेडिट में वापस)।',
      unallocateError: 'भुगतान का आवंटन नहीं हटाया जा सका।',
      pdfError: 'रसीद PDF डाउनलोड नहीं हो सकी।',
    },
    actions: {
      previewReceipt: 'रसीद प्रीव्यू करें',
      downloading: 'डाउनलोड हो रहा है...',
      downloadPdf: 'PDF डाउनलोड करें',
      shareWhatsapp: 'WhatsApp से साझा करें',
      printA4: 'A4 प्रिंट करें',
      allocateCredit: 'गैर-आवंटित क्रेडिट आवंटित करें',
      unallocate: 'आवंटन हटाएं',
      reversePayment: 'भुगतान पलटें',
      shareHint: '{{number}} साझा करें',
    },
    linkedRefundNote:
      'नोट: इस भुगतान में {{amount}} के लिंक्ड रिफंड हैं और इसे पलटा नहीं जा सकता।',
    customerPrefix: 'ग्राहक:',
    customerFallback: 'ग्राहक',
    datePrefix: 'तिथि: {{date}}',
    kpi: {
      receiptAmount: 'रसीद राशि',
      allocated: 'आवंटित',
      refunded: 'रिफंड किया गया',
      unappliedAdvance: 'गैर-आवंटित एडवांस',
    },
    meta: {
      paymentMethod: 'भुगतान का तरीका',
      referenceNumber: 'संदर्भ संख्या',
      notes: 'टिप्पणियां',
    },
    reversedBanner: 'पलटा गया: {{reason}} ({{date}})',
    reversedFallback: 'पलटा गया',
    allocations: {
      heading: 'आवंटन ({{count}})',
      empty: 'इस भुगतान से अभी तक कोई आवंटन लागू नहीं किया गया है।',
      date: 'तिथि',
      appliedTo: 'लागू किया गया',
      amount: 'राशि',
      status: 'स्थिति',
    },
    refunds: {
      heading: 'लिंक्ड रिफंड ({{count}})',
      viewReceipt: 'रिफंड रसीद देखें',
      saving: 'सहेज रहा है...',
      pdf: 'PDF',
      whatsapp: 'WhatsApp',
      whatsappAria: '{{number}} को WhatsApp पर साझा करें',
    },
    auditTrail: 'ऑडिट ट्रेल',
    allocateModal: {
      title: 'गैर-आवंटित क्रेडिट आवंटित करें ({{amount}})',
      strategyLabel: 'आवंटन रणनीति',
      strategyAuto: 'सबसे पुराना बकाया पहले (ऑटो)',
      strategyManual: 'बिल के अनुसार मैनुअल आवंटन',
      openAmount: 'खुला बकाया: {{amount}}',
      submitting: 'आवंटित हो रहा है...',
      submit: 'आवंटन लागू करें',
    },
    reverseModal: {
      title: 'भुगतान पलटें ({{number}})',
      description:
        'भुगतान पलटने से इस रसीद के सभी सक्रिय आवंटन रद्द हो जाते हैं और एक रिवर्सिंग लेजर डेबिट पोस्ट होता है।',
      reasonLabel: 'पलटने का कारण *',
      reasonPlaceholder: 'जैसे, चेक बाउंस हुआ या डुप्लिकेट UPI एंट्री',
      confirmLabel: 'मैं इस भुगतान रसीद को पलटने की पुष्टि करता/करती हूं।',
      submitting: 'पलटा जा रहा है...',
      submit: 'पलटने की पुष्टि करें',
    },
    unallocateModal: {
      title: 'भुगतान आवंटन हटाएं ({{number}})',
      description:
        'आवंटन हटाने से यह भुगतान रसीद पोस्टेड रहती है जबकि चयनित बिल या प्रारंभिक बकाया आवंटन वापस गैर-आवंटित ग्राहक क्रेडिट में आ जाते हैं (ताकि बिल रद्द या पुनः आवंटित किए जा सकें)।',
      selectPrompt:
        'आवंटन चुनें (सभी को हटाने के लिए सभी को अनचेक छोड़ दें):',
      reasonLabel: 'आवंटन हटाने का कारण *',
      reasonPlaceholder: 'जैसे, मासिक बिल रद्द करके फिर से जारी करना है',
      confirmLabel:
        'मैं इस भुगतान से {{scope}} आवंटन हटाने की पुष्टि करता/करती हूं।',
      scopeSelected: '{{count}} चयनित',
      scopeAll: 'सभी सक्रिय',
      submitting: 'हटाया जा रहा है...',
      submit: 'आवंटन हटाने की पुष्टि करें',
    },
  },
} as const;

export default paymentsHi;
