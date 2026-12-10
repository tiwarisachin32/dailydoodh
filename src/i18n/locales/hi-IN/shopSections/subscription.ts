const subscriptionHi = {
  pageTitle: 'सदस्यता और प्लान',
  loadingLabel: 'सदस्यता विवरण लोड हो रहा है',
  loadError: 'सदस्यता विवरण लोड नहीं हो सका।',
  banners: {
    suspendedTitle: 'सदस्यता निलंबित',
    expiredTitle: 'सदस्यता समाप्त — केवल-पढ़ने (रीड-ओनली) पहुंच सक्रिय',
    graceTitle: 'अनुग्रह अवधि सक्रिय ({{days}} दिन शेष)',
    renewalTitle: 'नवीनीकरण निकट है ({{days}} दिन शेष)',
    expiredHint:
      'आपके पुराने ग्राहक, डिलीवरी, बिल और खाता विवरण पढ़ने और निर्यात करने के लिए सुरक्षित रहेंगे। दैनिक डिलीवरी और बिलिंग फिर शुरू करने के लिए नीचे नवीनीकरण करें।',
  },
  overview: {
    currentPlanLabel: 'वर्तमान प्लान',
    planHeading: '{{name}} प्लान',
    perMonth: '/ माह',
    trialStarted: 'ट्रायल शुरू हुआ',
    currentPeriodEnds: 'वर्तमान अवधि समाप्त',
    trialEnds: 'ट्रायल समाप्त',
    gracePeriodEnds: 'अनुग्रह अवधि समाप्त',
  },
  capacity: {
    heading: 'प्लान उपयोग और क्षमता',
    customersLabel: 'सक्रिय और रोके गए ग्राहक',
    overCustomerLimit:
      'डाउनग्रेड के बाद प्लान सीमा से अधिक। मौजूदा ग्राहक सुरक्षित हैं; नए जोड़ने या पुनः सक्रिय करने पर रोक है।',
    remainingCustomers:
      '{{count}} ग्राहक स्थान शेष। निष्क्रिय ग्राहकों का पूरा इतिहास बिना कोटा उपयोग के सुरक्षित रहता है।',
    employeesLabel: 'सक्रिय डिलीवरी कर्मचारी',
    overEmployeeLimit:
      'डाउनग्रेड के बाद कर्मचारी सीमा से अधिक। मौजूदा स्टाफ सुरक्षित है; नए जोड़ने पर रोक है।',
    remainingEmployees: '{{count}} कर्मचारी स्थान शेष।',
  },
  plans: {
    heading: 'प्लान और नवीनीकरण विकल्प',
    subtitle:
      'अपनी नवीनीकरण राशि देखने और UPI से भुगतान करने के लिए प्लान व अवधि चुनें।',
    durationLabel: 'अवधि',
    monthsOption_one: '{{count}} माह',
    monthsOption_other: '{{count}} माह',
    currentPlanBadge: 'वर्तमान प्लान',
    upgradeBadge: 'अपग्रेड',
    downgradeBadge: 'डाउनग्रेड',
    switchBadge: 'प्लान बदलें',
    perMoShort: '/ माह',
    preservedRateNote: 'मौजूदा दुकान दर सुरक्षित (सूची: {{rate}}/माह)',
    customersQuotaLabel: 'ग्राहक:',
    employeesQuotaLabel: 'डिलीवरी कर्मचारी:',
    downgradeWarning:
      'वर्तमान सक्रिय उपयोग इस प्लान की सीमा से अधिक है। मौजूदा रिकॉर्ड सुरक्षित रहेंगे, लेकिन बदलने के बाद नए जोड़ने पर रोक रहेगी।',
    selectedForPayment: 'भुगतान के लिए चयनित',
    selectPlan: 'प्लान चुनें',
  },
  upiPayment: {
    selectPlanError: 'पहले एक सदस्यता प्लान चुनें।',
    replaySuccess:
      'यह भुगतान संदर्भ पहले ही दर्ज हो चुका है और सुपर एडमिन सत्यापन की प्रतीक्षा में है।',
    submitSuccess:
      'भुगतान संदर्भ सफलतापूर्वक जमा हुआ। सुपर एडमिन द्वारा UTR सत्यापित होते ही आपका प्लान सक्रिय हो जाएगा।',
    submitError: 'भुगतान संदर्भ जमा नहीं किया जा सका।',
    payViaPlatformUpi: 'प्लेटफ़ॉर्म UPI से भुगतान करें',
    qrAlt: 'DailyDoodh प्लेटफ़ॉर्म सदस्यता UPI QR',
    platformUpiIdLabel: 'प्लेटफ़ॉर्म UPI ID',
    copiedBtn: 'कॉपी हुआ',
    copyBtn: 'कॉपी करें',
    payeeNameLabel: 'प्राप्तकर्ता का नाम',
    openUpiAppBtn: 'भुगतान के लिए UPI ऐप खोलें',
    exactAmountLabel: 'सटीक राशि ({{months}} माह · {{plan}})',
    submitUtrHeading: 'UTR / भुगतान संदर्भ जमा करें',
    submitUtrIntroPrefix: '',
    submitUtrIntroSuffix:
      ' का UPI ट्रांसफर पूरा करने के बाद, नीचे अपना 12-अंकीय UTR या बैंक लेन-देन संदर्भ दर्ज करें। सुपर एडमिन सत्यापन के बाद ही सदस्यता सक्रिय होगी।',
    utrInputLabel: 'UTR / लेन-देन संदर्भ *',
    utrPlaceholder: 'उदा. 432198765432',
    paidDateLabel: 'भुगतान तिथि (IST)',
    notesLabel: 'टिप्पणी (वैकल्पिक)',
    notesPlaceholder: 'UPI ऐप का नाम या प्रेषक टिप्पणी',
    verificationNote: 'मैन्युअल सत्यापन डुप्लीकेट UTR से सुरक्षा प्रदान करता है',
    submitBtn: 'सत्यापन के लिए भुगतान जमा करें',
    suspendedContactTitle: 'खाता निलंबित — सहायता से संपर्क करें',
    supportRenewalTitle: 'नवीनीकरण के लिए DailyDoodh सहायता से संपर्क करें',
    suspendedContactBody:
      'जब तक यह दुकान निलंबित है, स्वयं-सेवा नवीनीकरण अक्षम रहेगा।',
    supportRenewalBody:
      'मैन्युअल UPI भुगतान निर्देश अभी प्रकाशित नहीं हैं। नवीनीकरण या प्लान बदलने के लिए सहायता से संपर्क करें।',
  },
  history: {
    paymentHistoryHeading: 'सदस्यता भुगतान इतिहास',
    noPayments: 'अभी तक कोई सदस्यता भुगतान जमा नहीं किया गया है।',
    colDateUtr: 'तिथि और UTR',
    colPlan: 'प्लान',
    colAmount: 'राशि',
    colStatus: 'स्थिति',
    rejectionReason: 'कारण: {{reason}}',
    monthsShort: '{{count}} माह',
    lifecycleHeading: 'सदस्यता इतिहास',
    noEvents: 'अभी तक कोई सदस्यता गतिविधि दर्ज नहीं हुई है।',
    snapshotSummary: '{{plan}} · {{price}}/माह · {{cust}} ग्राहक / {{emp}} स्टाफ',
  },
} as const;

export default subscriptionHi;
