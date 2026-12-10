const sharedTe = {
  pdfModal: {
    downloadPdf: 'PDF డౌన్‌లోడ్ చేయండి',
    printA4: 'A4 ప్రింట్ చేయండి',
    closeAria: 'PDF ప్రివ్యూ మూసివేయండి',
    mobileHintTap: 'మొబైల్ బ్రౌజర్‌లలో',
    mobileHintToSave: 'తెరవడానికి లేదా సేవ్ చేయడానికి పైన ఉన్న',
    mobileHintCleanly: 'పై నొక్కండి.',
    invoice: {
      defaultTitle: 'నెలవారీ బిల్లు',
      title: '{{label}} · A4 PDF',
      ariaLabel: 'నెలవారీ బిల్లు PDF ప్రివ్యూ',
      loadingText: 'A4 నెలవారీ బిల్లు PDF రూపొందుతోంది...',
      errorTitle: 'బిల్లు PDF లోడ్ చేయడం సాధ్యం కాలేదు',
      fallbackError: 'నెలవారీ బిల్లు PDF లోడ్ చేయడం సాధ్యం కాలేదు. దయచేసి మళ్ళీ ప్రయత్నించండి.',
    },
    receipt: {
      refundFallback: 'రీఫండ్ రసీదు',
      paymentFallback: 'చెల్లింపు రసీదు',
      title: '{{label}} · A4 PDF',
      refundAriaLabel: 'రీఫండ్ రసీదు PDF ప్రివ్యూ',
      paymentAriaLabel: 'చెల్లింపు రసీదు PDF ప్రివ్యూ',
      refundLoadingText: 'A4 రీఫండ్ రసీదు PDF రూపొందుతోంది...',
      paymentLoadingText: 'A4 చెల్లింపు రసీదు PDF రూపొందుతోంది...',
      refundErrorTitle: 'రీఫండ్ రసీదు PDF లోడ్ చేయడం సాధ్యం కాలేదు',
      paymentErrorTitle: 'చెల్లింపు రసీదు PDF లోడ్ చేయడం సాధ్యం కాలేదు',
      refundFallbackError: 'రీఫండ్ రసీదు PDF లోడ్ చేయడం సాధ్యం కాలేదు. దయచేసి మళ్ళీ ప్రయత్నించండి.',
      paymentFallbackError: 'చెల్లింపు రసీదు PDF లోడ్ చేయడం సాధ్యం కాలేదు. దయచేసి మళ్ళీ ప్రయత్నించండి.',
    },
  },
  whatsappModal: {
    titleFallback: 'WhatsApp ద్వారా షేర్ చేయండి',
    subtitle: 'WhatsApp తెరవడానికి ముందు సందేశాన్ని ప్రివ్యూ చేయండి',
    closeAria: 'WhatsApp షేర్ విండోను మూసివేయండి',
    loading: 'ఖచ్చితమైన నిల్వలు మరియు సందేశ ప్రివ్యూ సిద్ధమవుతోంది',
    loadErrorTitle: 'WhatsApp షేర్ సిద్ధం చేయడం సాధ్యం కాలేదు',
    loadErrorFallback: 'దయచేసి మళ్ళీ ప్రయత్నించండి.',
    noPhoneSaved: 'ఫోన్ నంబర్ సేవ్ కాలేదు',
    sourceWhatsapp: 'WhatsApp #',
    sourceMobile: 'మొబైల్ #',
    phoneMeta: 'wa.me/{{number}} ({{source}})',
    invalidPhone: 'చెల్లని లేదా లేని ఫోన్ నంబర్',
    phoneErrorDefault: 'WhatsApp షేరింగ్ కోసం కస్టమర్ ఫోన్ నంబర్ చెల్లదు.',
    phoneUpdateHint: 'ముందుగా కస్టమర్ ప్రొఫైల్‌లో మొబైల్/WhatsApp నంబర్‌ను అప్‌డేట్ చేయండి.',
    cards: {
      originalBillAmount: 'అసలు బిల్లు మొత్తం',
      remainingOnBill: 'బిల్లుపై మిగిలిన మొత్తం',
      paymentReceived: 'అందిన చెల్లింపు',
      refundAmount: 'రీఫండ్ మొత్తం',
      periodOpening: 'కాలం ప్రారంభ నిల్వ',
      periodClosing: 'కాలం ముగింపు నిల్వ',
      currentCustomerBalance: 'ప్రస్తుత కస్టమర్ నిల్వ',
      availableAdvance: 'అందుబాటులో ఉన్న అడ్వాన్స్',
    },
    messagePreviewLabel: 'సందేశ ప్రివ్యూ (WhatsApp తెరవడానికి ముందు సవరించవచ్చు)',
    resetMessage: 'సందేశం రీసెట్ చేయండి',
    pdfGuidanceBase:
      'WhatsApp డీప్ లింక్‌లు ముందుగా నింపిన సందేశంతో తెరవబడతాయి, కానీ PDF ఫైళ్లను ఆటోమేటిక్‌గా జత చేయలేవు.',
    pdfGuidanceWebShare:
      'మద్దతు ఉన్న మొబైల్/డెస్క్‌టాప్ బ్రౌజర్‌లలో పరికరం ద్వారా PDF షేర్ చేయండి ఉపయోగించండి లేదా PDF డౌన్‌లోడ్ చేసి WhatsApp లో మాన్యువల్‌గా జత చేయండి.',
    pdfGuidanceManual:
      'ముందుగా PDF డౌన్‌లోడ్ చేసి WhatsApp చాట్ లోపల మాన్యువల్‌గా జత చేయండి.',
    downloadingPdf: 'PDF డౌన్‌లోడ్ అవుతోంది...',
    downloadPdf: 'PDF డౌన్‌లోడ్ చేయండి',
    preparingPdf: 'PDF సిద్ధమవుతోంది...',
    sharePdfViaDevice: 'పరికరం ద్వారా PDF షేర్ చేయండి',
    copied: 'కాపీ అయింది',
    copyMessage: 'సందేశాన్ని కాపీ చేయండి',
    openWhatsApp: 'WhatsApp తెరవండి',
    notices: {
      clipboardUnavailable:
        'ఈ బ్రౌజర్‌లో క్లిప్‌బోర్డ్ అందుబాటులో లేదు. సందేశాన్ని మాన్యువల్‌గా ఎంచుకుని కాపీ చేయండి.',
      copyFailed:
        'ఆటోమేటిక్ కాపీ సాధ్యం కాలేదు. సందేశాన్ని మాన్యువల్‌గా ఎంచుకుని కాపీ చేయండి.',
      downloadedManualAttach:
        '{{filename}} డౌన్‌లోడ్ అయింది. ఇప్పుడు మీరు దీన్ని WhatsApp లోపల మాన్యువల్‌గా జత చేయవచ్చు.',
      pdfDownloadError: 'PDF పత్రాన్ని డౌన్‌లోడ్ చేయడం సాధ్యం కాలేదు.',
      directShareUnsupported:
        'మీ బ్రౌజర్ డైరెక్ట్ PDF ఫైల్ షేరింగ్‌కు మద్దతు ఇవ్వదు. క్రింద PDF డౌన్‌లోడ్ చేసి WhatsApp లో మాన్యువల్‌గా జత చేయండి.',
      directShareUnavailable:
        'ఈ పరికరం/బ్రౌజర్‌లో డైరెక్ట్ PDF షేరింగ్ అందుబాటులో లేదు. దయచేసి PDF డౌన్‌లోడ్ చేసి WhatsApp లో మాన్యువల్‌గా జత చేయండి.',
    },
  },
} as const;

export default sharedTe;
