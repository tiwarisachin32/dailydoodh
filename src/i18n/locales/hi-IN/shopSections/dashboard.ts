const dashboardHi = {
  pageTitleFallback: 'दुकान अवलोकन',
  loadingLabel: 'दुकान डैशबोर्ड लोड हो रहा है',
  loadError: 'दुकान डैशबोर्ड लोड नहीं हो सका।',
  alerts: {
    shopSuspended: 'दुकान निलंबित',
    expiredReadOnly: 'सदस्यता समाप्त — केवल-पढ़ने और निर्यात पहुंच सक्रिय',
    gracePeriodActive: 'अनुग्रह अवधि सक्रिय ({{days}} दिन शेष)',
    renewalApproaching: 'नवीनीकरण निकट है ({{days}} दिन शेष)',
    viewSubscription: 'सदस्यता देखें',
    operationalAlertsAria: 'परिचालन अलर्ट',
    resolveOrView: 'सुलझाएं / देखें',
  },
  header: {
    ownerPlanSummary: 'मालिक: {{owner}} · प्लान:',
    perMonthSuffix: '/माह',
    addCustomer: 'ग्राहक जोड़ें',
  },
  stats: {
    activeCustomers: 'सक्रिय ग्राहक',
    activeCustomersSub:
      '{{paused}} रोके गए · {{inactive}} निष्क्रिय · {{total}} कुल',
    unassignedActive: 'बिना स्टाफ के सक्रिय ग्राहक',
    unassignedActiveSub: 'डिलीवरी कर्मचारी आवंटन की प्रतीक्षा में सक्रिय ग्राहक',
    deliveryEmployees: 'डिलीवरी कर्मचारी',
    deliveryEmployeesSub: '{{inactive}} निष्क्रिय · {{total}} कुल स्टाफ',
    activeRoutes: 'सक्रिय डिलीवरी रूट',
    activeRoutesSub: '{{days}} दिन शेष · समाप्त {{date}}',
  },
  capacity: {
    customerCapacity: 'ग्राहक सदस्यता क्षमता',
    customerCapacityHintPrefix: 'सक्रिय + रोके गए ग्राहक सीमा में गिने जाते हैं · ',
    employeeCapacity: 'डिलीवरी कर्मचारी क्षमता',
    employeeCapacityHintPrefix: 'केवल सक्रिय डिलीवरी स्टाफ · ',
    slotsAvailable: '{{count}} स्थान उपलब्ध',
  },
  finance: {
    heading: 'वित्तीय अवलोकन ({{month}})',
    subtitle:
      'ग्राहक बकाया, अग्रिम क्रेडिट, माह का संग्रह, खर्च और वर्तमान अनबिल्ड डिलीवरी।',
    paymentsBtn: 'भुगतान',
    monthlyBillsBtn: 'मासिक बिल',
    customerDues: 'ग्राहक बकाया',
    customerDuesSub: '{{count}} ग्राहक · {{overdue}} अतिदेय',
    advanceCredits: 'अग्रिम क्रेडिट',
    advanceCreditsSub: 'क्रेडिट वाले {{count}} ग्राहक',
    monthBilled: 'माह का बिल',
    monthBilledSub: '{{count}} दर्ज बिल',
    monthCollected: 'माह का संग्रह',
    cashLabel: 'नकद',
    upiLabel: 'UPI',
    chequeLabel: 'चेक',
    monthExpenses: 'माह के खर्च',
    netCashLabel: 'शुद्ध नकद: {{amount}}',
    unbilledDelivered: 'अनबिल्ड डिलीवरी',
    unbilledDeliveredSub: 'इस माह {{count}} आइटम',
    unmigratedOpeningBanner:
      '{{count}} ग्राहकों का प्रारंभिक शेष (Opening Balance) समीक्षा और आयात के लिए तैयार है।',
    reviewOpeningBalances: 'प्रारंभिक शेष की समीक्षा करें',
  },
  deliveries: {
    heading: 'आज की डिलीवरी प्रगति',
    subtitlePrefix: 'दैनिक डिलीवरी शीट — ',
    subtitleSuffix: ' (शीट बनाएं, अपवाद ट्रैक करें, या डिलीवर चिह्नित करें)।',
    openSheetBtn: 'डिलीवरी शीट खोलें',
    openPickupsBtn: 'पिकअप कतार खोलें',
    todayStops: 'आज के स्टॉप',
    todayStopsSub: '{{pending}} लंबित · {{partial}} आंशिक',
    completedAndExceptions: 'पूर्ण और अपवाद',
    completedAndExceptionsSub: 'स्किप/अपवाद सहित {{count}}',
    actualDeliveredValue: 'वास्तविक डिलीवर मूल्य',
    expectedPrefix: 'अपेक्षित: {{amount}}',
    sheetAlerts: 'शीट अलर्ट',
    sheetAlertsSub: '{{unassigned}} बिना स्टाफ लंबित · {{unresolved}} दर अनुपलब्ध',
    pickupQueueHeading: 'आज की स्टोर पिकअप प्रगति',
    pickupScheduledCard: 'निर्धारित पिकअप',
    pickupScheduledSub: '{{stops}} पिकअप स्टॉप',
    pickupCollectedCard: 'लिया गया और आंशिक',
    pickupCollectedSub: '{{partial}} आंशिक · {{pending}} लंबित',
    pickupNotCollectedCard: 'नहीं लिया गया और रद्द',
    pickupNotCollectedSub: '{{cancelled}} रद्द',
    pickupValueCard: 'पिकअप आपूर्ति मूल्य',
    pickupValueSub: 'अपेक्षित: {{amount}}',
    combinedSupplyValueTitle: 'आज का कुल दूध आपूर्ति मूल्य',
    combinedSupplyValueSub:
      'होम डिलीवरी {{home}} · स्टोर पिकअप {{pickup}} (संग्रहीत भुगतान से अलग)',
    supplyValueVsPaymentsNote:
      'दूध आपूर्ति मूल्य डिलीवर/पिकअप मात्रा के अनुसार है, नकद/UPI भुगतान संग्रह से अलग।',
    quantitiesSummaryHeading: 'उत्पाद-वार आज की आपूर्ति मात्रा',
    quantitiesSummarySub:
      'निर्धारित बनाम वास्तविक डिलीवर/संग्रहीत मात्रा। अतिरिक्त मात्रा वास्तविक में पहले से शामिल है।',
    noProductTotalsToday: 'आज के लिए अभी तक कोई डिलीवरी या पिकअप आइटम दर्ज नहीं है।',
    colProduct: 'उत्पाद',
    colScheduled: 'निर्धारित',
    colActual: 'वास्तविक डिलीवर / संग्रहीत',
    colExtraIncluded: 'शामिल अतिरिक्त',
    colExceptionsCancelled: 'नहीं मिला / रद्द',
    colSupplyValue: 'आपूर्ति मूल्य',
    homeShort: 'होम',
    pickupShort: 'पिकअप',
    extraIncludedTag: 'वास्तविक में शामिल',
    notDeliveredTag: 'डिलीवर नहीं',
    notCollectedTag: 'नहीं लिया',
    cancelledTag: 'रद्द',
  },
  adjustments: {
    heading: 'आज के परिचालन समायोजन',
    subtitle:
      '{{date}} को प्रभावित करने वाली छुट्टियां, मात्रा बदलाव, अतिरिक्त मांग, स्टाफ अवकाश और दुकान अवकाश।',
    shopHolidaysBtn: 'दुकान अवकाश',
    operationsCalendarBtn: 'परिचालन कैलेंडर',
    onVacationToday: 'आज अवकाश पर',
    upcomingCount: '{{count}} आगामी',
    suppressedLines: 'रद्द पंक्तियां',
    suppressedLinesSub: 'अवकाश, स्किप और छुट्टियां',
    qtyOverridesExtras: 'मात्रा बदलाव व अतिरिक्त',
    qtyOverridesExtrasSub: 'मात्रा बदलाव / नियोजित अतिरिक्त',
    staffOnLeaveToday: 'आज अवकाश पर स्टाफ',
    uncoveredCustomers: '{{count}} बिना कवर ग्राहक',
    upcomingHolidays: 'आगामी छुट्टियां',
    noUpcomingClosures: 'कोई आगामी बंदी नहीं',
  },
  requirements: {
    heading: 'डेयरी उत्पाद और दैनिक दूध आवश्यकता',
    subtitlePrefix: 'अपेक्षित आवश्यकता पूर्वानुमान — ',
    subtitleSuffix:
      ' (केवल योजना पूर्वानुमान, न कि एकत्र राजस्व या चिह्नित डिलीवरी)।',
    productsRatesBtn: 'उत्पाद और दरें',
    subscriptionsBtn: 'सदस्यताएं',
    dailyForecastBtn: 'दैनिक पूर्वानुमान',
    activeProducts: 'सक्रिय उत्पाद',
    inactiveCatalogItems: '{{count}} निष्क्रिय कैटलॉग आइटम',
    customerSubscriptions: 'ग्राहक सदस्यताएं',
    subscriptionsSub: '{{paused}} रोकी गईं · {{without}} बिना प्लान',
    todayMorningExpected: 'आज सुबह अपेक्षित',
    scheduledCustomers: '{{count}} निर्धारित ग्राहक',
    todayEveningExpected: 'आज शाम अपेक्षित',
    unassignedExpectedLines: '{{count}} बिना स्टाफ अपेक्षित पंक्तियां',
    colProduct: 'उत्पाद',
    colMorning: 'सुबह',
    colEvening: 'शाम',
    colExpectedTotal: 'अपेक्षित कुल',
  },
  shortcuts: {
    operationsTitle: 'दुकान और टीम संचालन',
    customersTitle: 'ग्राहक और CSV आयात प्रबंधन',
    customersSub: 'ग्राहक जोड़ें, रोकें, निष्क्रिय करें, स्टाफ सौंपें या रजिस्टर आयात करें',
    employeesTitle: 'डिलीवरी टीम और अनुमतियां',
    employeesSub: 'स्टाफ लॉगिन बनाएं, पासवर्ड रीसेट करें, पहुंच सेट करें',
    routesTitle: 'डिलीवरी रूट और क्रम',
    routesSub: 'कॉलोनियां व्यवस्थित करें और घर-घर स्टॉप क्रम सेट करें',
    posTitle: 'वॉक-इन बिक्री और POS आधार',
    posSub: 'स्थिति: {{status}} · {{staff}} POS-अधिकृत स्टाफ',
    setupWizard: 'सेटअप विज़ार्ड',
    shopSettings: 'दुकान सेटिंग्स',
    subscription: 'सदस्यता',
    financeTitle: 'बिलिंग, भुगतान, खर्च और रिपोर्ट',
    activeBadge: 'सक्रिय',
    monthlyBillsTitle: 'मासिक बिल और चालान',
    monthlyBillsSub:
      'कैलेंडर-माह बिलिंग, बल्क रन, प्रिंट योग्य बिल और अवधि समापन।',
    paymentsLedgerTitle: 'भुगतान और खाता बही',
    paymentsLedgerSub:
      'नकद और UPI संग्रह, बिल समायोजन और अग्रिम क्रेडिट।',
    shopExpensesTitle: 'दुकान के खर्च',
    shopExpensesSub:
      'दूध खरीद, ईंधन, पैकेजिंग और दैनिक नकद निकासी।',
    financialReportsTitle: 'वित्तीय रिपोर्ट',
    financialReportsSub:
      'बकाया आयु विश्लेषण, नकदी प्रवाह, अनबिल्ड डिलीवरी और ऑडिट जांच।',
  },
  more: {
    pageTitle: 'अधिक विकल्प',
    groups: {
      teamCatalog: 'टीम, उत्पाद और ग्राहक',
      moneyReports: 'पैसे, बिल और रिपोर्ट्स',
      dailySchedules: 'दैनिक संचालन और शेड्यूल',
      accountSetup: 'प्लान, सेटिंग्स और सेटअप',
    },
    links: {
      employees: {
        title: 'टीम और अनुमतियाँ',
        description:
          'स्टाफ लॉगिन, पासवर्ड रीसेट और परिचालन अनुमतियाँ प्रबंधित करें',
      },
      deliveries: {
        title: 'दैनिक डिलीवरी',
        description:
          'दैनिक शीट बनाएं, डिलीवर चिह्नित करें, स्किप और अतिरिक्त प्रबंधित करें',
      },
      pickups: {
        title: 'दैनिक स्टोर पिकअप',
        description:
          'निर्धारित काउंटर पिकअप कतार, मात्रा और संग्रह प्रबंधित करें',
      },
      pos: {
        title: 'वॉक-इन POS आधार',
        description:
          'काउंटर नियम, स्टाफ POS पहुंच और कैटलॉग तैयारी कॉन्फ़िगर करें',
      },
      billing: {
        title: 'मासिक बिल और चालान',
        description:
          'कैलेंडर-माह बिल बनाएं, पूर्वावलोकन, रद्द/पुनः जारी और अवधि समापन',
      },
      payments: {
        title: 'भुगतान और ग्राहक खाता बही',
        description:
          'नकद/UPI रसीदें दर्ज करें, बिल समायोजित करें और अग्रिम प्रबंधित करें',
      },
      expenses: {
        title: 'दुकान के खर्च',
        description:
          'खरीद, ईंधन, पैकेजिंग और डेयरी संचालन खर्च ट्रैक करें',
      },
      reports: {
        title: 'वित्तीय रिपोर्ट और मिलान',
        description:
          'बकाया आयु, नकदी प्रवाह, अनबिल्ड डिलीवरी और ऑडिट जांच',
      },
      products: {
        title: 'उत्पाद और दूध दर कार्ड',
        description: 'दूध व डेयरी इकाइयां और प्रभावी-तिथि दरें कॉन्फ़िगर करें',
      },
      subscriptions: {
        title: 'ग्राहक दूध सदस्यताएं',
        description: 'नियमित सुबह और शाम के शेड्यूल देखें और फ़िल्टर करें',
      },
      requirements: {
        title: 'दैनिक आवश्यकता पूर्वानुमान',
        description: 'उत्पाद, कर्मचारी और रूट के अनुसार अपेक्षित कुल मात्रा',
      },
      calendar: {
        title: 'परिचालन कैलेंडर',
        description: 'अवकाश, स्किप, मात्रा बदलाव, स्टाफ छुट्टी और दुकान बंद दिन',
      },
      holidays: {
        title: 'दुकान अवकाश और बंदी',
        description: 'प्रभाव पूर्वावलोकन के साथ पूरे दिन या शिफ्ट बंदी घोषित करें',
      },
      routes: {
        title: 'डिलीवरी रूट और क्रम',
        description: 'कॉलोनी रूट बनाएं और ग्राहक स्टॉप क्रमबद्ध करें',
      },
      importCsv: {
        title: 'ग्राहक आयात करें (CSV)',
        description: 'स्प्रेडशीट से मौजूदा ग्राहक रजिस्टर अपलोड करें',
      },
      subscription: {
        title: 'सदस्यता और प्लान सीमाएं',
        description: 'प्लान उपयोग, ट्रायल या नवीनीकरण स्थिति देखें',
      },
      setup: {
        title: 'गाइडेड दुकान सेटअप विज़ार्ड',
        description:
          'प्रोफ़ाइल, उत्पाद, टीम और ग्राहकों के लिए चरण-दर-चरण सेटअप सूची',
      },
      settings: {
        title: 'दुकान सेटिंग्स और बिलिंग नियम',
        description:
          'WhatsApp नंबर, UPI विवरण, बिल उपसर्ग और देय दिन',
      },
    },
  },
  operationsHub: {
    pageTitle: 'दैनिक संचालन',
    todayHeading: 'आज का काउंटर और रूट कार्य',
    todaySubtitle:
      'आपकी दुकान के लिए सक्रिय संचालन शीट और टूल खोलें।',
    planningHeading: 'शेड्यूल, पूर्वानुमान और अवकाश',
  },
  simplified: {
    quickActionsLabel: 'त्वरित कार्य',
    addCustomerAction: 'नया ग्राहक जोड़ें',
    openDeliveryAction: 'दैनिक डिलीवरी',
    openPickupAction: 'स्टोर पिकअप',
    openPosAction: 'वॉक-इन POS',
    openOperationsAction: 'दैनिक संचालन',
    receivePaymentAction: 'भुगतान प्राप्त करें',
    monthlyBillingAction: 'मासिक बिलिंग',
    totalCustomersCard: 'कुल ग्राहक',
    todayProgressCard: 'आज की प्रगति',
    todayPickupOnlySub: '{{collected}} एकत्र · {{pending}} लंबित',
    todayDeliveryAndPickupSub:
      'डिलीवरी {{delivered}}/{{total}} · पिकअप {{pickupCollected}}/{{pickupTotal}}',
    posActiveCard: 'सक्रिय',
    posPausedCard: 'सेटअप / रुका हुआ',
    posStaffSub: '{{staff}} काउंटर स्टाफ़ अधिकृत',
    todayCollectionCard: 'आज का संग्रह',
    todayCollectionSub: '{{count}} भुगतान · माह {{monthTotal}}',
    outstandingPaymentsCard: 'बकाया भुगतान',
    pendingWorkHeading: 'आज के लंबित कार्य',
    pendingWorkSubtitle: 'वे कार्य जिन पर आज आपका ध्यान चाहिए',
    allCaughtUpTitle: 'आज के सभी कार्य पूरे हैं',
    allCaughtUpSub:
      'अभी कोई लंबित स्टॉप, छूटी हुई दर या बिना स्टाफ़ वाला ग्राहक नहीं है।',
    pendingUnassignedTitle: '{{count}} सक्रिय ग्राहक बिना स्टाफ़ के हैं',
    pendingUnassignedSub:
      'दैनिक शीट में जोड़ने के लिए डिलीवरी स्टाफ़ आवंटित करें।',
    pendingStopsTitle: 'आज {{count}} डिलीवरी स्टॉप लंबित हैं',
    pendingStopsSub:
      'ट्रैक करने या पूर्ण करने के लिए आज की डिलीवरी शीट खोलें।',
    pendingMissingRatesTitle: 'आज {{count}} आइटम की उत्पाद दर गायब है',
    pendingMissingRatesSub:
      'इन डिलीवरी का बिल बनाने से पहले प्रभावी दरें जोड़ें।',
    pendingLeaveCoverageTitle:
      'कर्मचारी अवकाश के कारण आज {{count}} स्टॉप कवर नहीं हैं',
    pendingLeaveCoverageSub:
      'संचालन कैलेंडर में अस्थायी वैकल्पिक स्टाफ़ जोड़ें।',
    pendingPickupsTitle: 'काउंटर पर {{count}} स्टोर पिकअप प्रतीक्षारत हैं',
    pendingPickupsSub:
      'ग्राहक संग्रह की पुष्टि करें या अप्राप्त चिह्नित करें।',
    pendingUnbilledTitle: 'इस माह {{count}} डिलीवर आइटम बिल के लिए तैयार हैं',
    pendingUnbilledSub:
      'वर्तमान बिलिंग चक्र में अनुमानित राशि {{amount}}।',
    pendingOpeningBalancesTitle: '{{count}} ग्राहकों का प्रारंभिक शेष जांचना बाकी है',
    pendingOpeningBalancesSub:
      'पिछले बकाया को खाता बही में आयात करें।',
    moreDetailsShow: 'दुकान का अधिक विवरण देखें',
    moreDetailsHide: 'अतिरिक्त विवरण छिपाएं',
    staffLink: 'टीम और स्टाफ़',
    productsLink: 'उत्पाद और दरें',
    expensesLink: 'दुकान के खर्च',
    allToolsLink: 'सभी टूल और सेटिंग्स',
  },
  comingSoon: {
    badge: 'जल्द आ रहा है · {{phase}}',
    returnToDashboard: 'डैशबोर्ड पर लौटें',
  },
} as const;

export default dashboardHi;
