const onboardingTe = {
  checklist: {
    dismissError: 'ప్రస్తుతం సెటప్ చెక్‌లిస్ట్‌ను మూసివేయలేకపోయాము.',
    resumeError: 'ప్రస్తుతం సెటప్ చెక్‌లిస్ట్‌ను తిరిగి తెరవలేకపోయాము.',
    pausedBanner:
      'దుకాణం సెటప్ చెక్‌లిస్ట్ పాజ్ చేయబడింది ({{percent}}% సిద్ధం). ఎప్పుడైనా కొనసాగించండి.',
    restoring: 'పునరుద్ధరిస్తోంది...',
    showChecklist: 'చెక్‌లిస్ట్ చూపండి',
    openWizard: 'విజార్డ్ తెరవండి',
    sectionAria: 'దుకాణం సెటప్ చెక్‌లిస్ట్',
    progressLine:
      'గైడెడ్ సెటప్ · {{total}} లో {{completed}} పూర్తయ్యాయి · {{percent}}% సిద్ధం',
    finishHeading: '{{shopName}} సెటప్‌ను పూర్తి చేయండి',
    finishSubtitle:
      'ఉత్పత్తులు, డెలివరీ సిబ్బంది, కస్టమర్లు మరియు రోజువారీ పాల షెడ్యూళ్లను కాన్ఫిగర్ చేయడానికి దిగువన ఉన్న ముఖ్య దశలను పూర్తి చేయండి లేదా దశలవారీ విజార్డ్ తెరవండి.',
    continueStepBtn: 'సెటప్ కొనసాగించండి (దశ {{step}})',
    dismissAria: 'సెటప్ చెక్‌లిస్ట్‌ను దాచండి',
    dismissTitle: 'ప్రస్తుతానికి చెక్‌లిస్ట్‌ను దాచండి',
    actionReview: 'సమీక్షించండి',
    actionRevisit: 'మళ్ళీ చూడండి',
    actionSetup: 'సెటప్ చేయండి',
  },
  wizard: {
    pageTitle: 'గైడెడ్ దుకాణం సెటప్',
    loadingLabel: 'గైడెడ్ దుకాణం సెటప్ లోడ్ అవుతోంది',
    loadError: 'దుకాణం సెటప్ పురోగతిని లోడ్ చేయలేకపోయాము.',
    progressLine:
      '{{code}} · దశ {{step}} / {{total}} · {{percent}}% సిద్ధం',
    heading: '{{shopName}} సెటప్ గైడ్',
    subtitle:
      'మీ వాస్తవ దుకాణం రికార్డుల నుండి పురోగతి ఆటోమేటిక్‌గా సేవ్ అవుతుంది. మీరు ఐచ్ఛిక దశలను దాటవేయవచ్చు లేదా ఎప్పుడైనా పాజ్ చేసి తిరిగి కొనసాగించవచ్చు.',
    saveAndResumeLater: 'సేవ్ చేసి తర్వాత కొనసాగించండి',
    readOnlyBanner:
      'మీ సబ్‌స్క్రిప్షన్ ప్రస్తుతం రీడ్-ఓన్లీ మోడ్‌లో ఉంది ({{status}}). వ్యాపార మార్పులు చేయడానికి దశ 2 లో మీ DailyDoodh ప్లాన్‌ను పునరుద్ధరించండి.',
    saveProgressError:
      'సెటప్ పురోగతిని సేవ్ చేయలేకపోయాము. మీ నమోదులు భద్రంగా ఉన్నాయి — దయచేసి మళ్ళీ ప్రయత్నించండి.',
    saveProfileError:
      'దుకాణం ప్రొఫైల్ వివరాలను సేవ్ చేయలేకపోయాము. మీ డ్రాఫ్ట్ భద్రంగా ఉంది — దయచేసి తనిఖీ చేసి మళ్ళీ ప్రయత్నించండి.',
    missingProfileRequired:
      'కొనసాగే ముందు దయచేసి అన్ని తప్పనిసరి దుకాణం ప్రొఫైల్ ఫీల్డ్‌లను పూరించండి.',
    duplicateRouteError:
      '"{{name}}" పేరుతో డెలివరీ రూట్ ఇప్పటికే ఉంది.',
    routeCreatedSuccess: 'డెలివరీ రూట్ సృష్టించబడింది మరియు మీ సెటప్‌లో చేర్చబడింది.',
    routeCreateError: 'డెలివరీ రూట్‌ను సృష్టించలేకపోయాము.',
    missingRouteFields: 'రూట్ పేరు మరియు కాలనీ/ప్రాంతం రెండింటినీ నమోదు చేయండి.',
    employeeAddedSuccess: 'డెలివరీ ఉద్యోగి {{name}} జోడించబడ్డారు.',
    employeeAddError: 'డెలివరీ ఉద్యోగిని జోడించలేకపోయాము.',
    missingEmployeeFields:
      'డెలివరీ రైడర్ పేరు మరియు 10 అంకెల మొబైల్ నంబర్ నమోదు చేయండి.',
    launchError:
      'ప్రస్తుతం ఆన్‌బోర్డింగ్ పూర్తి చేయలేకపోయాము. అమ్మకపు ధరతో కనీసం ఒక యాక్టివ్ ఉత్పత్తి కాన్ఫిగర్ చేయబడిందని నిర్ధారించుకోండి.',
    loadProductsError: 'ఉత్పత్తులను లోడ్ చేయలేకపోయాము.',
    stepMetaLine: 'దశ {{step}}',
    coreStep: 'ప్రధాన దశ',
    optionalStep: 'ఐచ్ఛిక దశ',
    stepStatus: {
      COMPLETED: 'పూర్తయింది',
      IN_PROGRESS: 'ప్రోగ్రెస్‌లో ఉంది',
      SKIPPED: 'దాటవేయబడింది',
      PENDING: 'పెండింగ్',
    },
    shortTabs: {
      1: 'ప్రొఫైల్',
      2: 'ప్లాన్ & ట్రయల్',
      3: 'ఉత్పత్తులు',
      4: 'బృందం & రూట్లు',
      5: 'కస్టమర్లు',
      6: 'సబ్‌స్క్రిప్షన్‌లు',
      7: 'బ్రాండింగ్ & ప్రారంభం',
    },
    stepTitles: {
      SHOP_PROFILE: 'దుకాణం ప్రొఫైల్ & షిఫ్ట్‌లను నిర్ధారించండి',
      SUBSCRIPTION_REVIEW: 'ప్లాన్ & ఉచిత ట్రయల్‌ను సమీక్షించండి',
      MILK_PRODUCTS: 'పాల ఉత్పత్తులు & ధరలను కాన్ఫిగర్ చేయండి',
      TEAM_AND_ROUTES: 'డెలివరీ బృందం & రూట్లను జోడించండి',
      CUSTOMERS: 'కస్టమర్లను జోడించండి (మాన్యువల్ లేదా CSV)',
      MILK_SUBSCRIPTIONS: 'రోజువారీ పాల సబ్‌స్క్రిప్షన్‌లను కేటాయించండి',
      BRANDING_AND_LAUNCH: 'బ్రాండింగ్, UPI QR & ప్రారంభం',
    },
    step1: {
      shopName: 'దుకాణం పేరు *',
      ownerName: 'యజమాని పేరు *',
      contactMobile: 'సంప్రదింపు మొబైల్ *',
      whatsappNumber: 'WhatsApp వ్యాపార నంబర్ (ఐచ్ఛికం)',
      whatsappPlaceholder: '10 అంకెల WhatsApp నంబర్',
      streetAddress: 'దుకాణం వీధి చిరునామా *',
      locality: 'కాలనీ / ప్రాంతం (ఐచ్ఛికం)',
      localityPlaceholder: 'ఉదా., కొత్రూడ్, సెక్టార్ 14',
      city: 'నగరం *',
      state: 'రాష్ట్రం *',
      pinCode: 'పిన్ కోడ్ *',
      morningShift: 'ఉదయం డెలివరీ షిఫ్ట్',
      morningStartTime: 'ఉదయం ప్రారంభ సమయం',
      eveningShift: 'సాయంత్రం డెలివరీ షిఫ్ట్',
      eveningStartTime: 'సాయంత్రం ప్రారంభ సమయం',
      openFullSettings: 'పూర్తి దుకాణం సెట్టింగ్‌లను తెరవండి →',
      confirmAndContinue: 'ప్రొఫైల్ నిర్ధారించి కొనసాగండి',
    },
    step2: {
      selectedPlan: 'ఎంచుకున్న ప్లాన్',
      perMonthAfterTrial: '/నెల ట్రయల్ తర్వాత',
      subscriptionStatus: 'సబ్‌స్క్రిప్షన్ స్థితి',
      daysRemaining: '{{days}} రోజులు మిగిలాయి',
      endsSuffix: ' · ముగింపు {{date}}',
      planCapacity: 'ప్లాన్ సామర్థ్యం',
      customersCount: '{{count}} కస్టమర్లు',
      employeesCount: '{{count}} డెలివరీ ఉద్యోగులు',
      upiNoteTitle: 'ప్లాట్‌ఫారమ్ సబ్‌స్క్రిప్షన్ vs మీ దుకాణం UPI వసూలు',
      upiNoteBodyPrefix:
        'మీ DailyDoodh ప్లాట్‌ఫారమ్ సబ్‌స్క్రిప్షన్ DailyDoodh అడ్మిన్ కాన్ఫిగర్ చేసిన ప్లాట్‌ఫారమ్ UPI ని ఉపయోగిస్తుంది (పునరుద్ధరణ లేదా అప్‌గ్రేడ్ చేసినప్పుడు మాత్రమే). మీ కస్టమర్లు నెలవారీ పాల బిల్లులపై నేరుగా ',
      upiNoteBodyStrong: 'మీ దుకాణం స్వంత UPI ID',
      upiNoteBodySuffix:
        ' కు చెల్లిస్తారు, దీనిని దశ 7 లో విడిగా కాన్ఫిగర్ చేస్తారు.',
      viewBillingBtn: 'SaaS బిల్లింగ్ & UPI పునరుద్ధరణ చూడండి',
      skipForNow: 'ప్రస్తుతానికి దాటవేయండి',
      acknowledgeContinue: 'అంగీకరించి కొనసాగండి',
    },
    step3: {
      configuredCount:
        'అమ్మకపు ధరలతో {{count}} యాక్టివ్ ఉత్పత్తి(లు) కాన్ఫిగర్ చేయబడ్డాయి',
      addAtLeastOne:
        'అమ్మకపు ధరతో కనీసం 1 యాక్టివ్ పాలు లేదా డెయిరీ ఉత్పత్తిని జోడించండి',
      examplesHint:
        'ఉదాహరణలు: గేదె పాలు (లీటరు), ఆవు పాలు (లీటరు), A2 పాలు, పెరుగు (కిలో), పనీర్.',
      addProductBtn: 'పాల ఉత్పత్తి & ధర జోడించండి',
      fullCatalogBtn: 'పూర్తి కేటలాగ్',
      colProduct: 'ఉత్పత్తి',
      colUnit: 'యూనిట్',
      colCurrentRate: 'ప్రస్తుత ధర',
      rateMissing: 'ధర లేదు',
      productsWithoutRateWarning:
        '{{count}} ఉత్పత్తి(ల)కు నేడు అమలులో ఉన్న అమ్మకపు ధర లేదు.',
      setRateCardLink: 'ధర కార్డు సెట్ చేయండి',
      continueBtn: 'బృందం & రూట్లకు కొనసాగండి',
    },
    step4: {
      quickAddEmployeeTitle:
        'త్వరిత డెలివరీ ఉద్యోగిని జోడించండి ({{active}}/{{limit}})',
      manageStaffLink: 'సిబ్బందిని నిర్వహించండి',
      riderNamePlaceholder: 'రైడర్ పూర్తి పేరు *',
      riderMobilePlaceholder: '10 అంకెల మొబైల్ *',
      shiftMorning: 'ఉదయం షిఫ్ట్',
      shiftEvening: 'సాయంత్రం షిఫ్ట్',
      shiftBoth: 'రెండు షిఫ్ట్‌లు',
      addingRider: 'జోడిస్తోంది...',
      addRiderBtn: 'డెలివరీ రైడర్‌ను జోడించండి',
      credentialsTitle: 'ఒక-సారి లాగిన్ వివరాలు ({{name}})',
      credentialsMobileLabel: 'మొబైల్:',
      credentialsTempPasswordLabel: 'తాత్కాలిక పాస్‌వర్డ్:',
      copyCredentialsText:
        'DailyDoodh రైడర్ లాగిన్\nమొబైల్: {{mobile}}\nతాత్కాలిక పాస్‌వర్డ్: {{password}}',
      copiedBtn: 'కాపీ అయింది',
      copyCredentialsBtn: 'వివరాలు కాపీ చేయండి',
      quickAddRouteTitle: 'త్వరిత డెలివరీ రూట్ జోడించండి ({{count}})',
      manageRoutesLink: 'రూట్లను నిర్వహించండి',
      routeNamePlaceholder: 'రూట్ పేరు (ఉదా., మార్నింగ్ రూట్ A) *',
      routeLocalityPlaceholder: 'కవర్ చేసే కాలనీ / ప్రాంతం *',
      addRouteBtn: 'డెలివరీ రూట్ జోడించండి',
      optionalHolidaysLabel: 'ఐచ్ఛిక దుకాణం సెలవులు: {{count}}',
      configureHolidaysLink: 'సెలవులు కాన్ఫిగర్ చేయండి →',
      configuredStaffTitle: 'కాన్ఫిగర్ చేసిన సిబ్బంది ({{count}})',
      noStaffYet:
        'ఇంకా డెలివరీ రైడర్లను జోడించలేదు (ఒంటరి యజమానులకు ఐచ్ఛికం).',
      configuredRoutesTitle: 'కాన్ఫిగర్ చేసిన రూట్లు ({{count}})',
      noRoutesYet: 'ఇంకా రూట్లు జోడించలేదు.',
      routesNotRequiredTitle: 'డెలివరీ రూట్లు అవసరం లేదు',
      routesNotRequiredBody:
        'మీ దుకాణానికి ప్రస్తుతం హోమ్ డెలివరీ మాడ్యూల్ ప్రారంభించబడలేదు. డోర్‌స్టెప్ డెలివరీ రూట్లు కాన్ఫిగర్ చేయకుండానే మీరు స్టోర్ పికప్ లేదా POS సిబ్బందిని నిర్వహించవచ్చు.',
      continueBtn: 'కస్టమర్లకు కొనసాగండి',
    },
    step5: {
      customersRegisteredCount:
        '{{count}} / {{limit}} కస్టమర్లు నమోదు అయ్యారు',
      subtitle:
        'మీరు కుటుంబాలను ఒక్కొక్కటిగా జోడించవచ్చు (ప్రారంభ బకాయి లేదా అడ్వాన్స్ నిల్వలతో సహా) లేదా CSV ద్వారా మీ రిజిస్టర్‌ను దిగుమతి చేయవచ్చు.',
      addCustomerBtn: 'కస్టమర్‌ను జోడించండి',
      importCsvBtn: 'CSV దిగుమతి చేయండి',
      colCustomer: 'కస్టమర్',
      colMobile: 'మొబైల్',
      colShift: 'షిఫ్ట్',
      colOpeningBalance: 'ప్రారంభ నిల్వ',
      openingNone: 'ఏమీ లేదు',
      openRegisterLink: 'కస్టమర్ల రిజిస్టర్ తెరవండి →',
      continueBtn: 'పాల సబ్‌స్క్రిప్షన్‌లకు కొనసాగండి',
    },
    step6: {
      summaryCount:
        '{{customers}} కస్టమర్(ల)లో {{lines}} సబ్‌స్క్రిప్షన్ లైన్(లు)',
      subtitle:
        'ప్రతి ఇంటికి రోజువారీ, రోజు విడిచి రోజు, లేదా వారపు రోజుల పాల డెలివరీ పరిమాణాలను కేటాయించండి.',
      viewAllLink: 'అన్ని సబ్‌స్క్రిప్షన్‌లు చూడండి →',
      needProductWarning:
        'ముందుగా ధర ఉన్న కనీసం ఒక పాల ఉత్పత్తిని కాన్ఫిగర్ చేయండి.',
      goToStep3: 'దశ 3 కి వెళ్ళండి',
      needCustomerWarning:
        'సబ్‌స్క్రిప్షన్ కేటాయించే ముందు కనీసం ఒక కస్టమర్‌ను జోడించండి.',
      goToStep5: 'దశ 5 కి వెళ్ళండి',
      selectCustomerAria: 'సబ్‌స్క్రిప్షన్ కోసం కస్టమర్‌ను ఎంచుకోండి',
      assignSubscriptionBtn: 'పాల సబ్‌స్క్రిప్షన్ కేటాయించండి',
      reviewFinalizeBtn: 'సమీక్షించి ఖరారు చేయండి',
      posOnlyNotRequiredTitle: 'పునరావృత పాల సబ్‌స్క్రిప్షన్లు అవసరం లేదు',
      posOnlyNotRequiredBody:
        'మీ దుకాణం ప్రస్తుతం వాక్-ఇన్ POSతో మాత్రమే నడుస్తోంది. పునరావృత పాల సబ్‌స్క్రిప్షన్లు కేటాయించకుండానే మీరు నేరుగా బ్రాండింగ్ మరియు ప్రారంభం వైపు కొనసాగవచ్చు.',
    },
    step7: {
      optionalTitle:
        'ఐచ్ఛిక లోగో, కస్టమర్ UPI QR & WhatsApp టెంప్లేట్‌లు',
      logoUploaded: 'లోగో అప్‌లోడ్ అయింది',
      noLogoYet: 'ఇంకా లోగో లేదు',
      upiQrReady: 'దుకాణం UPI QR సిద్ధం',
      upiOptional: 'దుకాణం UPI ID ఐచ్ఛికం',
      customWaActive: 'కస్టమ్ WhatsApp టెంప్లేట్‌లు',
      defaultWaActive: 'డిఫాల్ట్ WhatsApp టెంప్లేట్‌లు యాక్టివ్',
      hideBrandingEditor: 'బ్రాండింగ్ ఎడిటర్ దాచండి',
      customizeBrandingBtn: 'లోగో, UPI QR & WhatsApp అనుకూలీకరించండి',
      openDocSettingsLink: 'పత్రం సెట్టింగ్‌లు తెరవండి →',
      launchBlockedWarning:
        'రోజువారీ కార్యకలాపాలు ప్రారంభించే ముందు దయచేసి దశ 3 లో యాక్టివ్ అమ్మకపు ధరతో కనీసం ఒక పాల ఉత్పత్తిని కాన్ఫిగర్ చేయండి.',
      finishingSetup: 'సెటప్ పూర్తవుతోంది...',
      completeSetupBtn: 'సెటప్ పూర్తి చేసి రోజువారీ కార్యకలాపాలు ప్రారంభించండి',
    },
  },
} as const;

export default onboardingTe;
