const paymentsTe = {
  paymentStatus: {
    POSTED: 'పోస్ట్ చేయబడింది',
    REVERSED: 'తిప్పబడింది',
  },
  targetTypes: {
    INVOICE: 'ఇన్‌వాయిస్ (బిల్లు)',
    OPENING_BALANCE: 'ప్రారంభ బ్యాలెన్స్',
  },
  eligibility: {
    selectCustomer:
      'ఖాతా వివరాలు లోడ్ చేయడానికి మరియు చెల్లింపు నమోదు చేయడానికి కస్టమర్‌ను ఎంచుకోండి.',
    accountLoadError:
      'కస్టమర్ ఖాతా సారాంశాన్ని లోడ్ చేయడం సాధ్యం కాలేదు. చెల్లింపు నమోదు చేసే ముందు మళ్ళీ ప్రయత్నించండి.',
    accountLoading: 'కస్టమర్ ఆర్థిక ఖాతా సారాంశం లోడ్ అవుతోంది...',
    openingBalancePending:
      'ఈ కస్టమర్ కోసం ప్రారంభ బ్యాలెన్స్ ప్రారంభించడం పెండింగ్‌లో ఉంది. చెల్లింపులు నమోదు చేసే ముందు ప్రారంభ బ్యాలెన్స్‌లను దిగుమతి చేయండి.',
    inactiveWithDues:
      'నిష్క్రియ కస్టమర్‌కు బాకీ ఉంది — ఓపెన్ బ్యాలెన్స్ తీర్చడానికి చెల్లింపు అనుమతించబడుతుంది.',
    inactiveNoDues:
      'నిష్క్రియ కస్టమర్‌కు ప్రస్తుతం ఎటువంటి ఓపెన్ బాకీలు లేవు.',
    advanceOnly:
      'చెల్లించని బిల్లులు లేదా ఓపెన్ బాకీలు లేవు. నమోదు చేసిన ఏ చెల్లింపు అయినా కేటాయించని అడ్వాన్స్ క్రెడిట్‌గా నిల్వ చేయబడుతుంది.',
  },
  selector: {
    selectedCustomerFallback: 'ఎంచుకున్న కస్టమర్',
    customerLabel: 'కస్టమర్ *',
    clearInvoiceLock: 'కస్టమర్‌ను మార్చడానికి బిల్లు ఎంపికను క్లియర్ చేయండి',
    tiedToInvoice: 'బిల్లుకు లింక్ చేయబడింది',
    changeCustomer: 'కస్టమర్‌ను మార్చండి',
    keepSelected: 'ఎంచుకున్నది ఉంచండి',
    switchCustomer: 'మార్చండి',
    searchPlaceholder: 'పేరు, కోడ్, మొబైల్, ప్రాంతం లేదా చిరునామా శోధించండి...',
    searchAria: 'చెల్లింపు కోసం కస్టమర్లను శోధించండి',
    clearSearchAria: 'కస్టమర్ శోధనను క్లియర్ చేయండి',
    loading: 'కస్టమర్లు లోడ్ అవుతున్నారు...',
    loadError: 'కస్టమర్లను లోడ్ చేయడం సాధ్యం కాలేదు.',
    noMatches: '“{{query}}” కోసం సరిపోలే కస్టమర్లు కనుగొనబడలేదు.',
    clearSearch: 'శోధనను క్లియర్ చేయండి',
    noCustomersYet:
      'ఈ దుకాణంలో ఇంకా కస్టమర్లు లేరు. చెల్లింపులు నమోదు చేసే ముందు కస్టమర్‌ను జోడించండి.',
    listboxAria: 'అర్హత గల కస్టమర్లు',
    openingPending: 'ప్రారంభ బ్యాలెన్స్ ప్రారంభించడం పెండింగ్‌లో ఉంది',
    pagination: 'పేజీ {{page}} / {{totalPages}} ({{count}} కస్టమర్లు)',
    prev: 'మునుపటి',
    next: 'తరువాతి',
  },
  formModal: {
    title: 'కస్టమర్ చెల్లింపును నమోదు చేయండి',
    titleWithCustomer: 'కస్టమర్ చెల్లింపును నమోదు చేయండి — {{name}}',
    subtitle:
      'ఓపెన్ బాకీలకు మించి మిగిలిన ఏ మొత్తం అయినా సురక్షితంగా కేటాయించని అడ్వాన్స్ క్రెడిట్‌గా ఉంటుంది.',
    validation: {
      selectCustomer: 'దయచేసి కస్టమర్‌ను ఎంచుకోండి.',
      accountNotReady:
        'కస్టమర్ ఆర్థిక ఖాతా చెల్లింపు నమోదుకు సిద్ధంగా లేదు.',
      manualExceedsAmount:
        'మొత్తం మాన్యువల్ కేటాయింపులు చెల్లింపు మొత్తాన్ని మించకూడదు.',
      chequeRefRequired:
        'చెక్కు చెల్లింపులకు చెక్కు నంబర్ / బ్యాంక్ రిఫరెన్స్ అవసరం.',
      submitError: 'చెల్లింపును నమోదు చేయడం సాధ్యం కాలేదు.',
    },
    loadingSummary: 'కస్టమర్ ఆర్థిక ఖాతా సారాంశం లోడ్ అవుతోంది...',
    summaryLoadError: 'కస్టమర్ ఆర్థిక సారాంశాన్ని లోడ్ చేయడం సాధ్యం కాలేదు.',
    netLabel: 'నికర: {{balance}}',
    outstandingDues: 'బాకీ ఉన్న మొత్తం',
    unpaidInvoices: 'చెల్లించని బిల్లులు',
    availableAdvance: 'అందుబాటులో ఉన్న అడ్వాన్స్',
    openingBalanceWarning:
      'ప్రారంభ బ్యాలెన్స్ ({{amount}} {{type}}) ఇంకా లెడ్జర్‌లో ప్రారంభించబడలేదు. చెల్లింపు పోస్ట్ చేసే ముందు ప్రారంభ బ్యాలెన్స్‌లను దిగుమతి చేయండి.',
    reviewAndImport: 'సమీక్షించి దిగుమతి చేయండి',
    fields: {
      amountReceived: 'స్వీకరించిన మొత్తం (₹) *',
      amountPlaceholder: 'ఉదా., 1500',
      paymentDate: 'చెల్లింపు తేదీ *',
      paymentMethod: 'చెల్లింపు విధానం *',
      chequeClearedOption: 'చెక్కు (క్లియర్ అయింది)',
      chequeReferenceLabel: 'క్లియర్ అయిన చెక్కు నంబర్ / బ్యాంక్ రిఫరెన్స్ *',
      referenceLabel: 'రిఫరెన్స్ / UTR / చెక్కు # (ఐచ్ఛికం)',
      chequeReferencePlaceholder: 'క్లియర్ అయిన చెక్కు నంబర్ & బ్యాంక్ నమోదు చేయండి...',
      referencePlaceholder: 'ఉదా., UPI రిఫరెన్స్ 4129...',
      chequeHint:
        'క్లియర్ అయిన చెక్కు మాత్రమే: బ్యాంక్ క్లియరెన్స్ తర్వాత మాత్రమే చెక్కు చెల్లింపులను నమోదు చేయండి.',
      allocationStrategy: 'కేటాయింపు వ్యూహం',
      strategyFifo: 'పాత బాకీ ముందుగా (FIFO)',
      strategyManual: 'బిల్లు వారీగా మాన్యువల్ కేటాయింపు',
      notesLabel: 'గమనికలు (ఐచ్ఛికం)',
      notesPlaceholder: 'ఐచ్ఛిక రసీదు గమనికలు',
    },
    previewWarning: 'ప్రివ్యూ హెచ్చరిక.',
    preview: {
      title: 'లైవ్ కేటాయింపు ప్రివ్యూ',
      current: 'ప్రస్తుతం: {{balance}}',
      projected: 'అంచనా: {{balance}}',
      manualPrompt:
        'నిర్దిష్ట చెల్లించని బిల్లులు / బాకీలకు వర్తింపజేయడానికి ₹ నమోదు చేయండి:',
      unpaidItem: 'చెల్లించనిది: {{amount}}',
      dueDate: 'గడువు {{date}}',
      unappliedRetained: 'మిగిలిన కేటాయించని అడ్వాన్స్',
    },
    saving: 'చెల్లింపు సేవ్ అవుతోంది...',
    save: 'చెల్లింపు సేవ్ చేయండి',
    fillFullDue: 'పూర్తి బకాయి నింపండి ({{amount}})',
    otherMethodAria: 'ఇతర చెల్లింపు విధానం',
    otherMethodOption: 'ఇతరం (బ్యాంక్ / చెక్కు)...',
    advancedOptionsToggle: 'తేదీ, రిఫరెన్స్, మాన్యువల్ కేటాయింపు & గమనికలు',
    receiptStep: {
      title: 'చెల్లింపు నమోదైంది — రసీదు సిద్ధంగా ఉంది',
      subtitle: 'రసీదు {{number}}',
      customer: 'కస్టమర్',
      method: 'చెల్లింపు విధానం',
      openFullReceipt: 'రసీదు తెరవండి',
      recordAnother: 'మరొకటి నమోదు చేయండి',
    },
  },
  page: {
    pageTitle: 'కస్టమర్ చెల్లింపులు',
    heading: 'చెల్లింపు రసీదులు & వసూళ్లు',
    subtitle:
      'నగదు, UPI, బ్యాంక్ బదిలీ & చెక్కు చెల్లింపులు, కేటాయింపులు మరియు అడ్వాన్స్ క్రెడిట్‌లను ట్రాక్ చేయండి.',
    exportCsv: 'CSV ఎగుమతి చేయండి',
    recordPayment: 'చెల్లింపు నమోదు చేయండి',
    simplified: {
      filtersAndExport: 'ఫిల్టర్లు & CSV ఎగుమతి',
      openReceipt: 'రసీదు తెరవండి',
    },
    pdfError: 'చెల్లింపు రసీదు PDF డౌన్‌లోడ్ చేయడం సాధ్యం కాలేదు.',
    loadError: 'చెల్లింపులను లోడ్ చేయడం సాధ్యం కాలేదు.',
    loading: 'చెల్లింపులు లోడ్ అవుతున్నాయి',
    filters: {
      searchPlaceholder: 'రసీదు #, రిఫరెన్స్ #, కస్టమర్ శోధించండి...',
      fromDateAria: 'ప్రారంభ తేదీ',
      toDateAria: 'ముగింపు తేదీ',
      allModes: 'అన్ని విధానాలు',
      bankShort: 'బ్యాంక్',
      allStatus: 'అన్ని స్థితులు',
    },
    empty: {
      title: 'కస్టమర్ చెల్లింపులు ఏవీ నమోదు కాలేదు',
      description:
        'నెలవారీ బిల్లులను క్లియర్ చేయడానికి లేదా అడ్వాన్స్ క్రెడిట్‌లను జోడించడానికి కస్టమర్ల నుండి నగదు, UPI లేదా బ్యాంక్ చెల్లింపులను నమోదు చేయండి.',
    },
    table: {
      receiptNumber: 'రసీదు #',
      date: 'తేదీ',
      customer: 'కస్టమర్',
      modeRef: 'విధానం / రిఫరెన్స్',
      amount: 'మొత్తం',
      allocated: 'కేటాయించినది',
      unapplied: 'కేటాయించనిది',
      status: 'స్థితి',
      receiptPdf: 'రసీదు PDF',
      customerFallback: 'కస్టమర్',
    },
    actions: {
      preview: 'ప్రివ్యూ',
      saving: 'సేవ్ అవుతోంది...',
      pdf: 'PDF',
      print: 'ప్రింట్',
      whatsapp: 'WhatsApp',
      downloadAria: '{{number}} కోసం రసీదు PDF డౌన్‌లోడ్ చేయండి',
      printAria: '{{number}} కోసం A4 రసీదు ప్రింట్ చేయండి',
      whatsappAria: '{{number}} ని WhatsApp లో భాగస్వామ్యం చేయండి',
      shareHint: '{{number}} భాగస్వామ్యం చేయండి',
    },
    pagination: {
      summary: 'పేజీ {{page}} / {{totalPages}} ({{count}} రసీదులు)',
      previous: 'మునుపటి',
      next: 'తరువాతి',
    },
  },
  detail: {
    pageTitleFallback: 'చెల్లింపు రసీదు',
    backLink: 'కస్టమర్ చెల్లింపులకు తిరిగి వెళ్ళండి',
    loading: 'చెల్లింపు రసీదు లోడ్ అవుతోంది',
    loadError: 'చెల్లింపు రసీదును లోడ్ చేయడం సాధ్యం కాలేదు.',
    advancedControlsToggle: 'అధునాతన అకౌంటింగ్ నియంత్రణలు (తొలగింపు / రివర్స్)',
    feedback: {
      allocated:
        '{{allocated}} కేటాయించబడింది ({{remaining}} కేటాయించనిది మిగిలి ఉంది).',
      allocateError: 'కేటాయించని చెల్లింపు క్రెడిట్‌ను కేటాయించడం సాధ్యం కాలేదు.',
      reversed:
        'చెల్లింపు తిప్పబడింది మరియు సంబంధిత కేటాయింపులు మళ్ళీ తెరవబడ్డాయి.',
      reverseError: 'చెల్లింపును తిప్పడం సాధ్యం కాలేదు.',
      unallocated:
        '{{count}} కేటాయింపు(లు) తొలగించబడ్డాయి ({{amount}} కేటాయించని క్రెడిట్‌కు తిరిగి వచ్చింది).',
      unallocateError: 'చెల్లింపు కేటాయింపును తొలగించడం సాధ్యం కాలేదు.',
      pdfError: 'రసీదు PDF డౌన్‌లోడ్ చేయడం సాధ్యం కాలేదు.',
    },
    actions: {
      previewReceipt: 'రసీదు ప్రివ్యూ',
      downloading: 'డౌన్‌లోడ్ అవుతోంది...',
      downloadPdf: 'PDF డౌన్‌లోడ్ చేయండి',
      shareWhatsapp: 'WhatsApp ద్వారా భాగస్వామ్యం చేయండి',
      printA4: 'A4 ప్రింట్ చేయండి',
      allocateCredit: 'కేటాయించని క్రెడిట్ కేటాయించండి',
      unallocate: 'కేటాయింపులను తొలగించండి',
      reversePayment: 'చెల్లింపును తిప్పండి',
      shareHint: '{{number}} భాగస్వామ్యం చేయండి',
    },
    linkedRefundNote:
      'గమనిక: ఈ చెల్లింపులో {{amount}} లింక్ చేయబడిన రీఫండ్‌లు ఉన్నాయి మరియు దీనిని తిప్పడం సాధ్యం కాదు.',
    customerPrefix: 'కస్టమర్:',
    customerFallback: 'కస్టమర్',
    datePrefix: 'తేదీ: {{date}}',
    kpi: {
      receiptAmount: 'రసీదు మొత్తం',
      allocated: 'కేటాయించినది',
      refunded: 'రీఫండ్ చేయబడినది',
      unappliedAdvance: 'కేటాయించని అడ్వాన్స్',
    },
    meta: {
      paymentMethod: 'చెల్లింపు విధానం',
      referenceNumber: 'రిఫరెన్స్ నంబర్',
      notes: 'గమనికలు',
    },
    reversedBanner: 'తిప్పబడింది: {{reason}} ({{date}})',
    reversedFallback: 'తిప్పబడింది',
    allocations: {
      heading: 'కేటాయింపులు ({{count}})',
      empty: 'ఈ చెల్లింపు నుండి ఇంకా ఎటువంటి కేటాయింపులు వర్తింపజేయబడలేదు.',
      date: 'తేదీ',
      appliedTo: 'వర్తింపజేసినది',
      amount: 'మొత్తం',
      status: 'స్థితి',
    },
    refunds: {
      heading: 'లింక్ చేసిన రీఫండ్‌లు ({{count}})',
      viewReceipt: 'రీఫండ్ రసీదు చూడండి',
      saving: 'సేవ్ అవుతోంది...',
      pdf: 'PDF',
      whatsapp: 'WhatsApp',
      whatsappAria: '{{number}} ని WhatsApp లో భాగస్వామ్యం చేయండి',
    },
    auditTrail: 'ఆడిట్ ట్రయల్',
    allocateModal: {
      title: 'కేటాయించని క్రెడిట్‌ను కేటాయించండి ({{amount}})',
      strategyLabel: 'కేటాయింపు వ్యూహం',
      strategyAuto: 'పాత బాకీ ముందుగా (ఆటో)',
      strategyManual: 'బిల్లు వారీగా మాన్యువల్ కేటాయింపు',
      openAmount: 'ఓపెన్ బాకీ: {{amount}}',
      submitting: 'కేటాయించబడుతోంది...',
      submit: 'కేటాయింపు వర్తింపజేయండి',
    },
    reverseModal: {
      title: 'చెల్లింపును తిప్పండి ({{number}})',
      description:
        'తిప్పడం వలన ఈ రసీదు నుండి అన్ని సక్రియ కేటాయింపులు రద్దు అవుతాయి మరియు రివర్సింగ్ లెడ్జర్ డెబిట్ పోస్ట్ అవుతుంది.',
      reasonLabel: 'తిప్పడానికి కారణం *',
      reasonPlaceholder: 'ఉదా., చెక్కు బౌన్స్ అయింది లేదా డూప్లికేట్ UPI ఎంట్రీ',
      confirmLabel: 'ఈ చెల్లింపు రసీదును తిప్పడానికి నేను ధృవీకరిస్తున్నాను.',
      submitting: 'తిప్పబడుతోంది...',
      submit: 'తిప్పడాన్ని ధృవీకరించండి',
    },
    unallocateModal: {
      title: 'చెల్లింపు కేటాయింపును తొలగించండి ({{number}})',
      description:
        'కేటాయింపును తొలగించడం వలన ఈ చెల్లింపు రసీదు పోస్ట్ చేయబడిన స్థితిలోనే ఉంటూ, ఎంచుకున్న బిల్లు లేదా ప్రారంభ బాకీ కేటాయింపులను తిరిగి కేటాయించని కస్టమర్ క్రెడిట్‌కు మారుస్తుంది (తద్వారా బిల్లులను రద్దు చేయవచ్చు లేదా మళ్ళీ కేటాయించవచ్చు).',
      selectPrompt:
        'కేటాయింపులను ఎంచుకోండి (అన్నింటినీ తొలగించడానికి అన్నీ అన్‌చెక్ చేసి ఉంచండి):',
      reasonLabel: 'కేటాయింపు తొలగించడానికి కారణం *',
      reasonPlaceholder:
        'ఉదా., నెలవారీ బిల్లును రద్దు చేసి మళ్ళీ జారీ చేయాలి',
      confirmLabel:
        'ఈ చెల్లింపు నుండి {{scope}} కేటాయింపు(ల)ను తొలగించడానికి నేను ధృవీకరిస్తున్నాను.',
      scopeSelected: '{{count}} ఎంచుకున్నవి',
      scopeAll: 'అన్ని సక్రియ',
      submitting: 'తొలగించబడుతోంది...',
      submit: 'తొలగింపును ధృవీకరించండి',
    },
  },
} as const;

export default paymentsTe;
