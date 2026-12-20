const settingsTe = {
  pageTitle: 'దుకాణం సెట్టింగ్‌లు',
  loadingLabel: 'దుకాణం సెట్టింగ్‌లు లోడ్ అవుతున్నాయి',
  loadError: 'దుకాణం సెట్టింగ్‌లను లోడ్ చేయలేకపోయాము.',
  updateSuccess: 'దుకాణం సెట్టింగ్‌లు విజయవంతంగా అప్‌డేట్ అయ్యాయి.',
  updateError: 'దుకాణం సెట్టింగ్‌లను అప్‌డేట్ చేయలేకపోయాము.',
  tabsAriaLabel: 'దుకాణం సెట్టింగ్‌ల విభాగాలు',
  tabs: {
    general: 'సాధారణ & నిర్వహణ',
    documents: 'పత్రాలు & బ్రాండింగ్',
  },
  readOnlyBanner:
    'మీ దుకాణం ప్రస్తుతం రీడ్-ఓన్లీ మోడ్‌లో ఉంది ({{status}}). సబ్‌స్క్రిప్షన్ పునరుద్ధరించబడే లేదా తిరిగి యాక్టివేట్ అయ్యే వరకు సెట్టింగ్‌లను మార్చలేరు.',
  sections: {
    businessContact: 'వ్యాపారం & సంప్రదింపు వివరాలు',
    upiDetails: 'UPI వివరాలు (భవిష్యత్ నెలవారీ రసీదుల కోసం)',
    timingsShifts: 'సమయాలు & డెలివరీ షిఫ్ట్‌లు',
    billingFinance: 'బిల్లింగ్, ఇన్‌వాయిసింగ్ & ఫైనాన్స్ సెట్టింగ్‌లు',
    posSettings: 'వాక్-ఇన్ అమ్మకాలు & POS సెట్టింగ్‌లు',
  },
  fields: {
    shopName: 'దుకాణం పేరు',
    ownerName: 'యజమాని పేరు',
    contactMobile: 'సంప్రదింపు మొబైల్',
    whatsappNumber: 'WhatsApp వ్యాపార నంబర్',
    whatsappPlaceholder: '10 అంకెల WhatsApp నంబర్',
    contactEmail: 'సంప్రదింపు ఇమెయిల్',
    shopLogo: 'దుకాణం లోగో',
    managedViaDocuments: 'పత్రాలు & బ్రాండింగ్ ట్యాబ్ ద్వారా నిర్వహించబడుతుంది',
    manageLogo: 'లోగోను నిర్వహించండి',
    logoPlaceholder: 'పత్రాలు & బ్రాండింగ్ ట్యాబ్‌లో సురక్షితంగా అప్‌లోడ్ చేయండి',
    shopAddress: 'దుకాణం చిరునామా',
    locality: 'కాలనీ / ప్రాంతం',
    localityPlaceholder: 'ఉదా., కొత్రూడ్, సెక్టార్ 14',
    city: 'నగరం',
    state: 'రాష్ట్రం',
    pinCode: 'పిన్ కోడ్',
    upiId: 'UPI ID',
    upiIdPlaceholder: 'yourshop@upi',
    upiDisplayName: 'UPI ఖాతా ప్రదర్శన పేరు',
    upiDisplayNamePlaceholder: 'ఉదా., కావేరి డెయిరీ ఫామ్',
    businessOpeningTime: 'వ్యాపారం తెరిచే సమయం',
    businessClosingTime: 'వ్యాపారం మూసివేసే సమయం',
    morningDeliveryEnabled: 'ఉదయం డెలివరీ ప్రారంభించబడింది',
    morningStartTime: 'ఉదయం ప్రారంభ సమయం',
    eveningDeliveryEnabled: 'సాయంత్రం డెలివరీ ప్రారంభించబడింది',
    eveningStartTime: 'సాయంత్రం ప్రారంభ సమయం',
    defaultDeliveryInstructions: 'డిఫాల్ట్ డెలివరీ సూచనలు',
    defaultDeliveryInstructionsPlaceholder:
      'కస్టమర్‌కు ప్రత్యేక సూచనలు లేనప్పుడు డెలివరీ సిబ్బందికి చూపే డిఫాల్ట్ నోట్',
    invoicePrefix: 'బిల్ / ఇన్‌వాయిస్ ప్రిఫిక్స్',
    paymentReceiptPrefix: 'చెల్లింపు రసీదు ప్రిఫిక్స్',
    expensePrefix: 'ఖర్చు ప్రిఫిక్స్',
    defaultInvoiceDueDays: 'డిఫాల్ట్ ఇన్‌వాయిస్ గడువు రోజులు (0–90)',
    defaultAllocationStrategy: 'డిఫాల్ట్ చెల్లింపు కేటాయింపు విధానం',
    allocationOldestDueFirst: 'పాత బకాయి ముందుగా (FIFO)',
    allocationManual: 'మాన్యువల్ కేటాయింపు డిఫాల్ట్',
    allowEmployeePaymentCollection:
      'డెలివరీ ఉద్యోగులు కస్టమర్ చెల్లింపులు వసూలు చేయడానికి అనుమతించండి (అనుమతి ఉన్న సిబ్బందికి)',
    showPreviousBalanceOnInvoice:
      'నెలవారీ పాల బిల్లులపై మునుపటి బకాయి & అడ్వాన్స్ సారాంశం చూపండి',
    showPaymentInstructionsOnInvoice:
      'నెలవారీ పాల బిల్లులపై UPI & బ్యాంక్ చెల్లింపు సూచనలు చూపండి',
    bankPaymentInstructions: 'బ్యాంక్ / UPI చెల్లింపు సూచనలు (బిల్లుల కోసం)',
    bankPaymentInstructionsPlaceholder:
      'కస్టమర్ బిల్లులపై ముద్రించే ఐచ్ఛిక బ్యాంక్ ఖాతా / చెల్లింపు నోట్',
    invoiceFooterNote: 'నెలవారీ బిల్ ఫుటర్ నోట్',
    invoiceFooterNotePlaceholder:
      'ఉదా., మీ ఆదరణకు ధన్యవాదాలు. దయచేసి 7వ తేదీలోపు చెల్లించండి.',
    openPosOverview: 'POS అవలోకనం తెరవండి',
    posGatePausedNote:
      'ప్లాట్‌ఫారమ్ వాక్-ఇన్ POS రోల్‌అవుట్ ప్రస్తుతం నిలిపివేయబడింది. ఇప్పుడు నియమాలు సేవ్ చేస్తే కౌంటర్ చెక్‌అవుట్ ప్రారంభం కాకుండా మీ దుకాణ సెట్టింగ్‌లు సిద్ధమవుతాయి.',
    posEnabled: 'ఈ దుకాణం కోసం వాక్-ఇన్ POS అమ్మకాలను ప్రారంభించండి',
    posAllowDiscounts: 'కౌంటర్ డిస్కౌంట్లను అనుమతించండి (అనుమతి ఉన్న సిబ్బందికి)',
    posAllowCustomerAssociation:
      'వాక్-ఇన్ అమ్మకాలను నమోదిత కస్టమర్లకు లింక్ చేయడానికి అనుమతించండి (ఐచ్ఛికం)',
    posAllowWalkInCredit: 'వాక్-ఇన్ క్రెడిట్ / ఖాతా అమ్మకాలను అనుమతించండి',
    posReceiptPrefix: 'POS రసీదు ప్రిఫిక్స్',
    posMaxDiscountPercent: 'గరిష్ఠ కౌంటర్ డిస్కౌంట్ (%)',
    posNotes: 'POS కౌంటర్ గమనికలు (ఐచ్ఛికం)',
    posNotesPlaceholder:
      'కౌంటర్ సిబ్బందికి ఐచ్ఛిక గమనిక (ఉదాహరణకు నగదు/UPI కౌంటర్ నియమాలు)',
  },
  posValidation: {
    invalidPrefix:
      'POS రసీదు ప్రిఫిక్స్ 2–12 అక్షరాలు, సంఖ్యలు, అండర్‌స్కోర్ లేదా హైఫన్‌లో ఉండాలి.',
    invalidMaxDiscount: 'గరిష్ఠ POS డిస్కౌంట్ 0% నుండి 100% మధ్య ఉండాలి.',
    unsafeNotes: 'POS కౌంటర్ గమనికలలో కోణపు బ్రాకెట్లు (< లేదా >) ఉండకూడదు.',
  },
  meta: {
    timezone: 'టైమ్‌జోన్',
    currency: 'కరెన్సీ',
    customerBilling: 'కస్టమర్ బిల్లింగ్',
    calendarMonthValue: 'క్యాలెండర్ నెల (28/29/30/31 రోజులు)',
  },
  saveButton: 'దుకాణం సెట్టింగ్‌లు సేవ్ చేయండి',
  branding: {
    loadingLabel: 'పత్రం బ్రాండింగ్ సెట్టింగ్‌లు లోడ్ అవుతున్నాయి',
    loadError: 'పత్రం బ్రాండింగ్ సెట్టింగ్‌లను లోడ్ చేయలేకపోయాము.',
    saveSuccess:
      'పత్రం బ్రాండింగ్ సెట్టింగ్‌లు సేవ్ అయ్యాయి. భవిష్యత్ ఇన్‌వాయిస్‌లు ఈ అమరికను ఉపయోగిస్తాయి.',
    saveError: 'పత్రం బ్రాండింగ్ సెట్టింగ్‌లను సేవ్ చేయలేకపోయాము.',
    resetSuccess:
      'పత్రం బ్రాండింగ్ DailyDoodh డిఫాల్ట్‌లకు (టీల్ #00897B మరియు డార్క్ స్లేట్ #0F172A) రీసెట్ చేయబడింది.',
    resetError: 'పత్రం బ్రాండింగ్ డిఫాల్ట్‌లను రీసెట్ చేయలేకపోయాము.',
    uploadLogoSuccess: 'దుకాణం లోగో అప్‌లోడ్ అయింది మరియు A4 బిల్లుల కోసం అనుకూలీకరించబడింది.',
    uploadLogoError: 'దుకాణం లోగోను అప్‌లోడ్ చేయలేకపోయాము.',
    removeLogoSuccess:
      'యాక్టివ్ దుకాణం లోగో తొలగించబడింది. పాత బిల్లులలో వాటి అసలు స్నాప్‌షాట్ లోగో భద్రంగా ఉంటుంది.',
    removeLogoError: 'దుకాణం లోగోను తొలగించలేకపోయాము.',
    invalidFileFormat:
      'మద్దతు లేని ఫైల్ ఫార్మాట్. దయచేసి PNG, JPEG, లేదా WebP చిత్రాన్ని ఎంచుకోండి (SVG అనుమతించబడదు).',
    fileTooLarge: 'లోగో ఫైల్ 1 MB లేదా అంతకంటే తక్కువ ఉండాలి.',
    invalidPrimaryColor:
      'ప్రధాన రంగు #00897B వంటి చెల్లుబాటు అయ్యే 6-అంకెల హెక్స్ రంగు అయి ఉండాలి.',
    invalidAccentColor:
      'యాక్సెంట్ రంగు #0F172A వంటి చెల్లుబాటు అయ్యే 6-అంకెల హెక్స్ రంగు అయి ఉండాలి.',
    unsafeHtmlError:
      '{{label}} లో HTML ట్యాగ్‌లు, కోణపు బ్రాకెట్లు (< లేదా >), లేదా స్క్రిప్ట్ టెక్స్ట్ ఉండకూడదు.',
    labelsForSafety: {
      displayName: 'దుకాణం ప్రదర్శన పేరు',
      tagline: 'వ్యాపార ట్యాగ్‌లైన్',
      businessAddress: 'వ్యాపార చిరునామా',
      invoiceFooterNote: 'కస్టమ్ ఇన్‌వాయిస్ ఫుటర్',
      termsAndConditions: 'నిబంధనలు మరియు షరతులు',
    },
    logoTitle: 'దుకాణం లోగో',
    logoHelper:
      '1 MB వరకు PNG, JPEG, లేదా WebP. మెటాడేటా తొలగించి ఆటోమేటిక్‌గా ఆప్టిమైజ్ చేయబడుతుంది.',
    uploadedLogoAlt: 'అప్‌లోడ్ చేసిన దుకాణం లోగో',
    activeLogoLabel: 'యాక్టివ్ లోగో:',
    noLogoPrefix: 'లోగో అప్‌లోడ్ చేయలేదు. బిల్లులపై మీ దుకాణం మొదటి అక్షరాల మోనోగ్రామ్ (',
    noLogoSuffix: ') కనిపిస్తుంది.',
    uploadInputAria: 'దుకాణం లోగో ఫైల్ అప్‌లోడ్ చేయండి',
    uploading: 'అప్‌లోడ్ అవుతోంది...',
    replaceLogo: 'లోగో మార్చండి',
    uploadLogo: 'లోగో అప్‌లోడ్ చేయండి',
    removing: 'తొలగిస్తోంది...',
    removeLogo: 'లోగో తొలగించండి',
    headerSectionTitle: 'బిల్లులపై హెడర్ & సంప్రదింపు వివరాలు',
    shopDisplayName: 'దుకాణం ప్రదర్శన పేరు',
    shopDisplayNamePlaceholder: 'దుకాణం ప్రదర్శన పేరు',
    businessTagline: 'వ్యాపార ట్యాగ్‌లైన్ (ఐచ్ఛికం)',
    businessTaglinePlaceholder: 'ఉదా., ప్రతి ఉదయం తాజా A2 డెయిరీ పాలు',
    contactNumberOnBills: 'బిల్లులపై సంప్రదింపు నంబర్',
    contactNumberPlaceholder: '10 అంకెల మొబైల్',
    whatsappNumber: 'WhatsApp నంబర్',
    whatsappPlaceholder: '10 అంకెల WhatsApp నంబర్',
    businessAddressOnBills: 'బిల్లులపై వ్యాపార చిరునామా',
    brandColorsTitle: 'బ్రాండ్ రంగులు',
    primaryBrandColor: 'ప్రధాన బ్రాండ్ రంగు',
    primaryColorPickerAria: 'ప్రధాన రంగు పికర్',
    selectPrimaryColorAria: 'ప్రధాన రంగు {{label}} ఎంచుకోండి',
    accentHeadingColor: 'యాక్సెంట్ శీర్షిక రంగు',
    accentColorPickerAria: 'యాక్సెంట్ రంగు పికర్',
    selectAccentColorAria: 'యాక్సెంట్ రంగు {{label}} ఎంచుకోండి',
    footerTermsTitle: 'ఫుటర్ & నిబంధనలు',
    customInvoiceFooter: 'కస్టమ్ ఇన్‌వాయిస్ ఫుటర్',
    customInvoiceFooterPlaceholder:
      'ఉదా., స్థానిక పాడి రైతులను ఆదరించినందుకు ధన్యవాదాలు. దయచేసి 7వ తేదీలోపు చెల్లించండి.',
    termsAndConditions: 'నిబంధనలు మరియు షరతులు (ఐచ్ఛికం)',
    termsPlaceholder:
      'ఉదా., ఖాళీ గాజు సీసాలను తదుపరి డెలివరీ సమయంలో శుభ్రంగా తిరిగి ఇవ్వాలి.',
    togglesTitle: 'బిల్లు ప్రదర్శన నియంత్రణలు',
    togglesHelper:
      'తప్పనిసరి ఆర్థిక మొత్తాలు, బిల్లు మొత్తాలు, బకాయిలు మరియు VOID స్థితి ఎల్లప్పుడూ కనిపిస్తాయి.',
    toggles: {
      showLogo: 'బిల్లులపై దుకాణం లోగో / మోనోగ్రామ్ చూపండి',
      showCustomerMobileAndAddress: 'కస్టమర్ మొబైల్ & చిరునామా చూపండి',
      showDeliverySummary: 'బిల్లింగ్ & డెలివరీ సారాంశం బాక్స్ చూపండి',
      showPoweredByDailyDoodh: '"Powered by DailyDoodh" బ్రాండింగ్ చూపండి',
      showPreviousBalanceOnInvoice: 'మునుపటి బకాయిలు & అడ్వాన్స్ సారాంశం చూపండి',
      showPaymentInstructionsOnInvoice: 'UPI & బ్యాంక్ చెల్లింపు సూచనలు చూపండి',
    },
    confirmResetText:
      'ప్రదర్శన ఓవర్‌రైడ్‌లు, రంగులు (#00897B / #0F172A), ఫుటర్, నిబంధనలు మరియు టోగుల్‌లను డిఫాల్ట్‌లకు రీసెట్ చేయాలా?',
    resetting: 'రీసెట్ అవుతోంది...',
    confirmReset: 'రీసెట్ నిర్ధారించండి',
    resetToDefaults: 'డిఫాల్ట్‌లకు రీసెట్ చేయండి',
    saveBrandingButton: 'బ్రాండింగ్ సెట్టింగ్‌లు సేవ్ చేయండి',
    presets: {
      dailyDoodhTeal: 'DailyDoodh టీల్',
      pineGreen: 'పైన్ గ్రీన్',
      dairyBlue: 'డెయిరీ బ్లూ',
      indigo: 'ఇండిగో',
      warmAmber: 'వార్మ్ ఆంబర్',
      berryRed: 'బెర్రీ రెడ్',
      darkSlate: 'డార్క్ స్లేట్',
      charcoal: 'చార్‌కోల్',
      deepForest: 'డీప్ ఫారెస్ట్',
      midnight: 'మిడ్‌నైట్',
      espresso: 'ఎస్ప్రెస్సో',
    },
  },
  preview: {
    title: 'లైవ్ నమూనా ఇన్‌వాయిస్ ప్రివ్యూ',
    subtitle: 'సేవ్ చేయకముందే మీరు మార్పులు చేసినప్పుడు వెంటనే అప్‌డేట్ అవుతుంది.',
    unsavedBadge: 'సేవ్ చేయని ప్రివ్యూ',
    logoPreviewAlt: '{{name}} లోగో ప్రివ్యూ',
    defaultShopName: 'దుకాణం',
    upiQrAlt: 'నిర్దిష్ట దుకాణం UPI QR ప్రివ్యూ',
  },
  upiQr: {
    heading: 'UPI చెల్లింపు QR',
    subtitle:
      'ముందుగా నింపిన మొత్తం లేకుండా మీ దుకాణానికి ప్రత్యేకమైన UPI QR కోడ్‌ను రూపొందించండి. కస్టమర్లు చెల్లించాల్సిన మొత్తాన్ని స్వయంగా నమోదు చేస్తారు.',
    activeBadge: 'యాక్టివ్ నిర్దిష్ట UPI QR',
    inactiveBadge: 'QR నిష్క్రియం',
    savedEnabled: 'నిర్దిష్ట దుకాణం UPI QR సెట్టింగ్‌లు సేవ్ అయ్యాయి.',
    savedDisabled: 'UPI QR సెట్టింగ్‌లు సేవ్ అయ్యాయి (UPI QR ప్రస్తుతం నిలిపివేయబడింది).',
    saveError: 'UPI చెల్లింపు QR సెట్టింగ్‌లను సేవ్ చేయలేకపోయాము.',
    missingUpiIdError: 'UPI QR ప్రారంభించే ముందు చెల్లుబాటు అయ్యే దుకాణం UPI ID నమోదు చేయండి.',
    invalidUpiFormatError:
      'ఖాళీలు లేకుండా handle@bank ఫార్మాట్‌లో చెల్లుబాటు అయ్యే UPI ID నమోదు చేయండి (ఉదాహరణకు, kaveridairy@okicici).',
    unsafeTextError:
      'పేయీ పేరు మరియు చెల్లింపు సూచనలలో HTML ట్యాగ్‌లు లేదా కోణపు బ్రాకెట్లు ఉండకూడదు.',
    downloadError: 'UPI QR PNG డౌన్‌లోడ్ చేయలేకపోయాము.',
    clipboardError: 'ఈ బ్రౌజర్ సందర్భంలో క్లిప్‌బోర్డ్ కాపీ నిరోధించబడింది.',
    enableTitle: 'UPI QR ప్రారంభించండి',
    enableSubtitle:
      'మీ నిర్దిష్ట దుకాణం UPI QR ను డౌన్‌లోడ్ చేయడానికి, ప్రింట్ చేయడానికి మరియు చూపడానికి అనుమతిస్తుంది.',
    showOnInvoicesTitle: 'నెలవారీ బిల్లులపై QR చూపండి',
    showOnInvoicesSubtitle:
      'చెల్లించని లేదా పాక్షికంగా చెల్లించిన బిల్లులపై మాత్రమే చూపబడుతుంది (చెల్లించిన లేదా VOID బిల్లులపై ఎప్పుడూ చూపదు).',
    shopUpiIdLabel: 'దుకాణం UPI ID',
    shopUpiIdPlaceholder: 'ఉదా., gokuldairy@okicici',
    upiFormatHint: 'ఫార్మాట్: handle@bank (ఖాళీలు లేకుండా).',
    payeeDisplayNameLabel: 'పేయీ ప్రదర్శన పేరు',
    payeeDefaultsHint: 'ఖాళీగా వదిలితే డిఫాల్ట్‌గా {{name}} ఉంటుంది.',
    paymentInstructionsLabel: 'ఐచ్ఛిక చెల్లింపు సూచనలు',
    paymentInstructionsPlaceholder:
      'ఉదా., UPI రిమార్క్స్‌లో కస్టమర్ కోడ్ రాసి చెల్లింపు నిర్ధారణను పంచుకోండి.',
    unsavedHint:
      'మీ QR కోడ్ మరియు నెలవారీ ఇన్‌వాయిస్ PDFలను అప్‌డేట్ చేయడానికి మార్పులను సేవ్ చేయండి.',
    allSavedHint: 'అన్ని UPI QR సెట్టింగ్‌లు సేవ్ అయ్యాయి.',
    saveButton: 'UPI QR సెట్టింగ్‌లు సేవ్ చేయండి',
    cardBadge: 'స్కాన్ & పే · నిర్దిష్ట దుకాణం QR',
    qrAlt: '{{name}} కోసం UPI QR కోడ్',
    previewStaleNotice:
      'ప్రివ్యూ చివరిగా సేవ్ చేసిన UPI సెట్టింగ్‌లను చూపుతుంది. QR అప్‌డేట్ చేయడానికి సేవ్ చేయండి.',
    enterManuallyHint: 'ఏదైనా UPI యాప్‌లో చెల్లించాల్సిన మొత్తాన్ని మాన్యువల్‌గా నమోదు చేయండి',
    downloadPng: 'PNG డౌన్‌లోడ్ చేయండి',
    copiedUpiId: 'UPI ID కాపీ అయింది',
    copyUpiId: 'UPI ID కాపీ చేయండి',
    printQr: 'QR ప్రింట్ చేయండి',
    noQrTitle: 'యాక్టివ్ QR రూపొందించబడలేదు',
    noQrFallbackHint:
      'మీ నిర్దిష్ట స్కాన్ & పే QR రూపొందించడానికి చెల్లుబాటు అయ్యే దుకాణం UPI ID తో "UPI QR ప్రారంభించండి" ఆన్ చేసి సేవ్ చేయండి.',
  },
  whatsapp: {
    heading: 'WhatsApp షేరింగ్ & సందేశ టెంప్లేట్‌లు',
    subtitle:
      'బిల్లులు, రసీదులు, రిమైండర్లు మరియు అడ్వాన్స్ అప్‌డేట్‌ల కోసం మాన్యువల్ WhatsApp సందేశ టెంప్లేట్‌లను కాన్ఫిగర్ చేయండి. WhatsApp ప్రారంభించే ముందు సందేశాలు ఎల్లప్పుడూ ప్రివ్యూలో తెరవబడతాయి.',
    saveSuccess: 'WhatsApp షేరింగ్ సెట్టింగ్‌లు మరియు సందేశ టెంప్లేట్‌లు సేవ్ అయ్యాయి.',
    saveError: 'WhatsApp టెంప్లేట్ సెట్టింగ్‌లను సేవ్ చేయలేకపోయాము.',
    maxLengthError: 'టెంప్లేట్‌లు 1,000 అక్షరాలు లేదా అంతకంటే తక్కువ ఉండాలి.',
    unsafeHtmlError:
      'టెంప్లేట్‌లలో HTML ట్యాగ్‌లు, కోణపు బ్రాకెట్లు (< లేదా >), లేదా స్క్రిప్ట్‌లు ఉండకూడదు.',
    unclosedBracesError:
      'టెంప్లేట్‌లో మూసివేయని {{token}} బ్రాకెట్లు ఉన్నాయి.',
    unsupportedPlaceholdersError: 'మద్దతు లేని ప్లేస్‌హోల్డర్(లు): {{list}}',
    includeUpiTitle:
      'బిల్లులు & రిమైండర్లలో UPI చెల్లింపు సూచనలను చేర్చండి',
    includeUpiActiveHint:
      'నికర బకాయి ధనాత్మకంగా ఉన్నప్పుడు {{upiId}} ({{payee}}) ను జోడిస్తుంది.',
    includeUpiMissingHint:
      'UPI చెల్లింపు వివరాలను చేర్చడానికి పైన నిర్దిష్ట దుకాణం UPI QR సెట్టింగ్‌లలో చెల్లుబాటు అయ్యే దుకాణం UPI ID జోడించండి.',
    placeholdersTitle:
      'మద్దతు ఉన్న ప్లేస్‌హోల్డర్లు (ఎంచుకున్న టెంప్లేట్‌లో చేర్చడానికి క్లిక్ చేయండి)',
    defaultButton: 'డిఫాల్ట్',
    resetAllButton: 'అన్ని టెంప్లేట్‌లను డిఫాల్ట్‌లకు రీసెట్ చేయండి',
    savingButton: 'టెంప్లేట్‌లు సేవ్ అవుతున్నాయి...',
    saveButton: 'WhatsApp టెంప్లేట్‌లు సేవ్ చేయండి',
    templates: {
      monthlyInvoice: {
        label: 'నెలవారీ ఇన్‌వాయిస్ బిల్',
        description:
          'ఇన్‌వాయిస్ PDF పంచుకున్నప్పుడు ఉపయోగించబడుతుంది. అసలు బిల్ మొత్తం మరియు ప్రస్తుత బకాయి నిల్వను వేరుగా ఉంచుతుంది.',
      },
      paymentReceipt: {
        label: 'చెల్లింపు రసీదు',
        description:
          'ప్రస్తుత నిల్వ & అడ్వాన్స్ క్రెడిట్‌తో నమోదైన చెల్లింపు రసీదు PDF పంచుకున్నప్పుడు ఉపయోగించబడుతుంది.',
      },
      refundReceipt: {
        label: 'రిఫండ్ రసీదు',
        description:
          'నమోదైన కస్టమర్ రిఫండ్ రసీదు PDF పంచుకున్నప్పుడు ఉపయోగించబడుతుంది.',
      },
      outstandingReminder: {
        label: 'బకాయి చెల్లింపు రిమైండర్',
        description:
          'చురుకైన నికర బకాయి ఉన్న కస్టమర్లకు గుర్తు చేయడానికి ఉపయోగించబడుతుంది.',
      },
      advanceBalance: {
        label: 'అడ్వాన్స్ నిల్వ నోటిఫికేషన్',
        description:
          'ప్రస్తుతం వినియోగించని అడ్వాన్స్ నిల్వ కలిగి ఉన్న కస్టమర్లకు తెలియజేయడానికి ఉపయోగించబడుతుంది.',
      },
      accountStatement: {
        label: 'కస్టమర్ ఖాతా స్టేట్‌మెంట్',
        description:
          'వ్యవధి సారాంశం & ముగింపు నిల్వతో తేదీ-పరిధి ఖాతా స్టేట్‌మెంట్ PDF పంచుకున్నప్పుడు ఉపయోగించబడుతుంది.',
      },
    },
  },
  modules: {
    posNotEntitledTitle: 'వాక్-ఇన్ POS ప్లాట్‌ఫారమ్ అర్హత: {{status}}',
    posNotEntitledBody:
      'కౌంటర్ కార్యకలాపాలు యాక్టివ్ కావడానికి ముందు DailyDoodh ప్లాట్‌ఫారమ్ అడ్మిన్ మీ దుకాణం కోసం వాక్-ఇన్ POSని ప్రారంభించాలి. మీరు సబ్‌స్క్రిప్షన్ & ప్లాన్ పేజీలో మీ అర్హతలను చూడవచ్చు.',
    viewModuleAccessLink: 'సబ్‌స్క్రిప్షన్ & మాడ్యూళ్లు చూడండి →',
  },
} as const;

export default settingsTe;
