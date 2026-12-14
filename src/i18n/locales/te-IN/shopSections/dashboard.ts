const dashboardTe = {
  pageTitleFallback: 'దుకాణం అవలోకనం',
  loadingLabel: 'దుకాణం డ్యాష్‌బోర్డ్ లోడ్ అవుతోంది',
  loadError: 'దుకాణం డ్యాష్‌బోర్డ్‌ను లోడ్ చేయలేకపోయాము.',
  alerts: {
    shopSuspended: 'దుకాణం నిలిపివేయబడింది',
    expiredReadOnly: 'సబ్‌స్క్రిప్షన్ గడువు ముగిసింది — రీడ్-ఓన్లీ & ఎగుమతి యాక్సెస్',
    gracePeriodActive: 'గ్రేస్ పిరియడ్ యాక్టివ్ ({{days}} రోజులు మిగిలాయి)',
    renewalApproaching: 'పునరుద్ధరణ సమీపిస్తోంది ({{days}} రోజులు మిగిలాయి)',
    viewSubscription: 'సబ్‌స్క్రిప్షన్ చూడండి',
    operationalAlertsAria: 'నిర్వహణ హెచ్చరికలు',
    resolveOrView: 'పరిష్కరించండి / చూడండి',
  },
  header: {
    ownerPlanSummary: 'యజమాని: {{owner}} · ప్లాన్:',
    perMonthSuffix: '/నెల',
    addCustomer: 'కస్టమర్‌ను జోడించండి',
  },
  stats: {
    activeCustomers: 'యాక్టివ్ కస్టమర్లు',
    activeCustomersSub:
      '{{paused}} పాజ్ చేసినవి · {{inactive}} నిష్క్రియం · {{total}} మొత్తం',
    unassignedActive: 'కేటాయించని యాక్టివ్ కస్టమర్లు',
    unassignedActiveSub: 'ఉద్యోగి కేటాయింపు కోసం వేచి ఉన్న యాక్టివ్ కస్టమర్లు',
    deliveryEmployees: 'డెలివరీ ఉద్యోగులు',
    deliveryEmployeesSub: '{{inactive}} నిష్క్రియం · {{total}} మొత్తం సిబ్బంది',
    activeRoutes: 'యాక్టివ్ డెలివరీ రూట్లు',
    activeRoutesSub: '{{days}} రోజులు మిగిలాయి · ముగింపు {{date}}',
  },
  capacity: {
    customerCapacity: 'కస్టమర్ సబ్‌స్క్రిప్షన్ సామర్థ్యం',
    customerCapacityHintPrefix: 'యాక్టివ్ + పాజ్ చేసిన కస్టమర్లు పరిమితిలో లెక్కించబడతాయి · ',
    employeeCapacity: 'డెలివరీ ఉద్యోగి సామర్థ్యం',
    employeeCapacityHintPrefix: 'యాక్టివ్ డెలివరీ సిబ్బంది మాత్రమే · ',
    slotsAvailable: '{{count}} స్థానాలు అందుబాటులో ఉన్నాయి',
  },
  finance: {
    heading: 'ఆర్థిక అవలోకనం ({{month}})',
    subtitle:
      'కస్టమర్ బకాయిలు, అడ్వాన్స్ క్రెడిట్‌లు, నెలవారీ వసూళ్లు, ఖర్చులు & ప్రస్తుత బిల్ చేయని డెలివరీలు.',
    paymentsBtn: 'చెల్లింపులు',
    monthlyBillsBtn: 'నెలవారీ బిల్లులు',
    customerDues: 'కస్టమర్ బకాయిలు',
    customerDuesSub: '{{count}} కస్టమర్లు · {{overdue}} గడువు దాటినవి',
    advanceCredits: 'అడ్వాన్స్ క్రెడిట్‌లు',
    advanceCreditsSub: 'క్రెడిట్ ఉన్న {{count}} కస్టమర్లు',
    monthBilled: 'నెలలో బిల్ అయిన మొత్తం',
    monthBilledSub: '{{count}} పోస్ట్ చేసిన బిల్లులు',
    monthCollected: 'నెలలో వసూలైనది',
    cashLabel: 'నగదు',
    upiLabel: 'UPI',
    chequeLabel: 'చెక్',
    monthExpenses: 'నెలవారీ ఖర్చులు',
    netCashLabel: 'నికర నగదు: {{amount}}',
    unbilledDelivered: 'బిల్ చేయని డెలివరీలు',
    unbilledDeliveredSub: 'ఈ నెలలో {{count}} అంశాలు',
    unmigratedOpeningBanner:
      '{{count}} కస్టమర్(ల)కు మైగ్రేట్ చేయని ప్రారంభ నిల్వలు సమీక్ష మరియు దిగుమతి కోసం సిద్ధంగా ఉన్నాయి.',
    reviewOpeningBalances: 'ప్రారంభ నిల్వలను సమీక్షించండి',
  },
  deliveries: {
    heading: 'నేటి డెలివరీ పురోగతి',
    subtitlePrefix: 'వాస్తవ రోజువారీ డెలివరీ షీట్ — ',
    subtitleSuffix: ' (షీట్ రూపొందించండి, మినహాయింపులు ట్రాక్ చేయండి లేదా డెలివరీగా గుర్తించండి).',
    openSheetBtn: 'డెలివరీ షీట్ తెరవండి',
    openPickupsBtn: 'పికప్ క్యూ తెరవండి',
    todayStops: 'నేటి స్టాప్‌లు',
    todayStopsSub: '{{pending}} పెండింగ్ · {{partial}} పాక్షికం',
    completedAndExceptions: 'పూర్తయినవి & మినహాయింపులు',
    completedAndExceptionsSub: 'స్కిప్/మినహాయింపుతో {{count}}',
    actualDeliveredValue: 'వాస్తవ డెలివరీ విలువ',
    expectedPrefix: 'అంచనా: {{amount}}',
    sheetAlerts: 'షీట్ హెచ్చరికలు',
    sheetAlertsSub: '{{unassigned}} కేటాయించని పెండింగ్ · {{unresolved}} ధరలు లేనివి',
    pickupQueueHeading: 'నేటి స్టోర్ పికప్ పురోగతి',
    pickupScheduledCard: 'షెడ్యూల్ చేసిన పికప్‌లు',
    pickupScheduledSub: '{{stops}} పికప్ స్టాప్‌లు',
    pickupCollectedCard: 'తీసుకున్నవి & పాక్షికం',
    pickupCollectedSub: '{{partial}} పాక్షికం · {{pending}} పెండింగ్',
    pickupNotCollectedCard: 'తీసుకోనివి & రద్దు',
    pickupNotCollectedSub: '{{cancelled}} రద్దు',
    pickupValueCard: 'పికప్ సరఫరా విలువ',
    pickupValueSub: 'అంచనా: {{amount}}',
    combinedSupplyValueTitle: 'నేటి మొత్తం పాల సరఫరా విలువ',
    combinedSupplyValueSub:
      'హోమ్ డెలివరీ {{home}} · స్టోర్ పికప్ {{pickup}} (వసూలైన చెల్లింపుల కంటే భిన్నం)',
    supplyValueVsPaymentsNote:
      'పాల సరఫరా విలువ డెలివరీ/పికప్ పరిమాణాలను ట్రాక్ చేస్తుంది, నగదు/UPI వసూళ్ల నుండి వేరుగా ఉంటుంది.',
    quantitiesSummaryHeading: 'ఉత్పత్తి వారీగా నేటి సరఫరా పరిమాణాలు',
    quantitiesSummarySub:
      'షెడ్యూల్ చేసినవి మరియు వాస్తవంగా డెలివరీ/తీసుకున్న పరిమాణాలు. అదనపు పరిమాణాలు వాస్తవంలో చేర్చబడ్డాయి.',
    noProductTotalsToday: 'నేటి కోసం ఇంకా డెలివరీ లేదా పికప్ అంశాలు నమోదు కాలేదు.',
    colProduct: 'ఉత్పత్తి',
    colScheduled: 'షెడ్యూల్',
    colActual: 'వాస్తవ డెలివరీ / తీసుకున్నవి',
    colExtraIncluded: 'చేర్చిన అదనం',
    colExceptionsCancelled: 'అందనివి / రద్దు',
    colSupplyValue: 'సరఫరా విలువ',
    homeShort: 'హోమ్',
    pickupShort: 'పికప్',
    extraIncludedTag: 'వాస్తవంలో చేర్చబడింది',
    notDeliveredTag: 'డెలివరీ లేదు',
    notCollectedTag: 'తీసుకోలేదు',
    cancelledTag: 'రద్దు',
  },
  adjustments: {
    heading: 'నేటి నిర్వహణ సర్దుబాట్లు',
    subtitle:
      '{{date}} పై ప్రభావం చూపే సెలవులు, పరిమాణ మార్పులు, ప్రణాళికాబద్ధమైన అదనాలు, సిబ్బంది సెలవులు మరియు దుకాణం సెలవులు.',
    shopHolidaysBtn: 'దుకాణం సెలవులు',
    operationsCalendarBtn: 'నిర్వహణ క్యాలెండర్',
    onVacationToday: 'నేడు సెలవులో ఉన్నవారు',
    upcomingCount: '{{count}} రాబోయేవి',
    suppressedLines: 'నిలిపివేసిన లైన్లు',
    suppressedLinesSub: 'సెలవులు, స్కిప్‌లు & దుకాణం బంద్‌లు',
    qtyOverridesExtras: 'పరిమాణ మార్పులు & అదనాలు',
    qtyOverridesExtrasSub: 'మార్పులు / ప్రణాళికాబద్ధమైన అదనాలు',
    staffOnLeaveToday: 'నేడు సెలవులో ఉన్న సిబ్బంది',
    uncoveredCustomers: '{{count}} కవర్ లేని కస్టమర్లు',
    upcomingHolidays: 'రాబోయే సెలవులు',
    noUpcomingClosures: 'రాబోయే మూసివేతలు లేవు',
  },
  requirements: {
    heading: 'డెయిరీ ఉత్పత్తులు & రోజువారీ పాల అవసరం',
    subtitlePrefix: 'అంచనా అవసర పూర్వాంచనా — ',
    subtitleSuffix:
      ' (ప్రణాళికా అంచనా మాత్రమే, వసూలైన ఆదాయం లేదా గుర్తించిన డెలివరీలు కాదు).',
    productsRatesBtn: 'ఉత్పత్తులు & ధరలు',
    subscriptionsBtn: 'సబ్‌స్క్రిప్షన్‌లు',
    dailyForecastBtn: 'రోజువారీ అంచనా',
    activeProducts: 'యాక్టివ్ ఉత్పత్తులు',
    inactiveCatalogItems: '{{count}} నిష్క్రియ కేటలాగ్ అంశాలు',
    customerSubscriptions: 'కస్టమర్ సబ్‌స్క్రిప్షన్‌లు',
    subscriptionsSub: '{{paused}} పాజ్ · {{without}} ప్లాన్ లేనివి',
    todayMorningExpected: 'నేడు ఉదయం అంచనా',
    scheduledCustomers: '{{count}} షెడ్యూల్డ్ కస్టమర్లు',
    todayEveningExpected: 'నేడు సాయంత్రం అంచనా',
    unassignedExpectedLines: '{{count}} కేటాయించని అంచనా లైన్లు',
    colProduct: 'ఉత్పత్తి',
    colMorning: 'ఉదయం',
    colEvening: 'సాయంత్రం',
    colExpectedTotal: 'అంచనా మొత్తం',
  },
  shortcuts: {
    operationsTitle: 'దుకాణం & బృంద నిర్వహణ',
    customersTitle: 'కస్టమర్లు & CSV దిగుమతి నిర్వహణ',
    customersSub: 'జోడించండి, పాజ్ చేయండి, నిష్క్రియం చేయండి, సిబ్బందిని కేటాయించండి లేదా రిజిస్టర్ దిగుమతి చేయండి',
    employeesTitle: 'డెలివరీ బృందం & అనుమతులు',
    employeesSub: 'సిబ్బంది లాగిన్లు సృష్టించండి, పాస్‌వర్డ్‌లు రీసెట్ చేయండి, యాక్సెస్ సెట్ చేయండి',
    routesTitle: 'డెలివరీ రూట్లు & క్రమం',
    routesSub: 'కాలనీలను నిర్వహించి ఇంటింటికీ స్టాప్ క్రమాన్ని అమర్చండి',
    setupWizard: 'సెటప్ విజార్డ్',
    shopSettings: 'దుకాణం సెట్టింగ్‌లు',
    subscription: 'సబ్‌స్క్రిప్షన్',
    financeTitle: 'బిల్లింగ్, చెల్లింపులు, ఖర్చులు & నివేదికలు',
    activeBadge: 'యాక్టివ్',
    monthlyBillsTitle: 'నెలవారీ బిల్లులు & ఇన్‌వాయిస్‌లు',
    monthlyBillsSub:
      'క్యాలెండర్-నెల బిల్లింగ్, బల్క్ రన్‌లు, ప్రింట్ చేయగల బిల్లులు & వ్యవధి ముగింపు.',
    paymentsLedgerTitle: 'చెల్లింపులు & ఖాతా పుస్తకం',
    paymentsLedgerSub:
      'నగదు & UPI వసూళ్లు, బిల్ కేటాయింపు & అడ్వాన్స్ క్రెడిట్‌లు.',
    shopExpensesTitle: 'దుకాణం ఖర్చులు',
    shopExpensesSub:
      'కొనుగోలు, ఇంధనం, ప్యాకేజింగ్ & రోజువారీ దుకాణం నగదు ఖర్చులు.',
    financialReportsTitle: 'ఆర్థిక నివేదికలు',
    financialReportsSub:
      'బకాయి వయస్సు, నగదు కదలిక, బిల్ చేయని డెలివరీలు & ఆడిట్ తనిఖీలు.',
  },
  more: {
    pageTitle: 'మరిన్ని ఎంపికలు',
    links: {
      deliveries: {
        title: 'రోజువారీ డెలివరీలు',
        description:
          'రోజువారీ షీట్లు రూపొందించండి, డెలివరీ గుర్తించండి, స్కిప్ & అదనాలు నిర్వహించండి',
      },
      billing: {
        title: 'నెలవారీ బిల్లులు & ఇన్‌వాయిస్‌లు',
        description:
          'క్యాలెండర్-నెల బిల్లులు, ప్రివ్యూలు, రద్దు/తిరిగి జారీ & వ్యవధి ముగింపు',
      },
      payments: {
        title: 'చెల్లింపులు & కస్టమర్ ఖాతా పుస్తకం',
        description:
          'నగదు/UPI రసీదులు నమోదు చేయండి, బిల్లులు కేటాయించండి & అడ్వాన్స్‌లు నిర్వహించండి',
      },
      expenses: {
        title: 'దుకాణం ఖర్చులు',
        description:
          'కొనుగోలు, ఇంధనం, ప్యాకేజింగ్ & డెయిరీ నిర్వహణ ఖర్చులను ట్రాక్ చేయండి',
      },
      reports: {
        title: 'ఆర్థిక నివేదికలు & సమన్వయం',
        description:
          'బకాయి వయస్సు, నగదు ప్రవాహం, బిల్ చేయని డెలివరీలు & ఆడిట్ తనిఖీలు',
      },
      products: {
        title: 'ఉత్పత్తులు & పాల ధర కార్డులు',
        description: 'పాలు & డెయిరీ యూనిట్లు మరియు అమలు-తేదీ ధరలను కాన్ఫిగర్ చేయండి',
      },
      subscriptions: {
        title: 'కస్టమర్ పాల సబ్‌స్క్రిప్షన్‌లు',
        description: 'పునరావృత ఉదయం & సాయంత్రం షెడ్యూళ్లను చూడండి మరియు ఫిల్టర్ చేయండి',
      },
      requirements: {
        title: 'రోజువారీ అవసర పూర్వాంచనా',
        description: 'ఉత్పత్తి, ఉద్యోగి & రూట్ వారీగా అంచనా పరిమాణ మొత్తాలు',
      },
      calendar: {
        title: 'నిర్వహణ క్యాలెండర్',
        description: 'సెలవులు, స్కిప్‌లు, మార్పులు, సిబ్బంది సెలవులు & దుకాణం బంద్‌లు',
      },
      holidays: {
        title: 'దుకాణం సెలవులు & మూసివేతలు',
        description: 'ప్రభావ ప్రివ్యూతో పూర్తి-రోజు లేదా షిఫ్ట్ మూసివేతలను ప్రకటించండి',
      },
      routes: {
        title: 'డెలివరీ రూట్లు & క్రమం',
        description: 'కాలనీ రూట్లు సృష్టించి కస్టమర్ స్టాప్‌లను క్రమం చేయండి',
      },
      importCsv: {
        title: 'కస్టమర్లను దిగుమతి చేయండి (CSV)',
        description: 'స్ప్రెడ్‌షీట్ నుండి ప్రస్తుత కస్టమర్ రిజిస్టర్ అప్‌లోడ్ చేయండి',
      },
      subscription: {
        title: 'సబ్‌స్క్రిప్షన్ & ప్లాన్ పరిమితులు',
        description: 'ప్లాన్ వినియోగం, ట్రయల్ లేదా పునరుద్ధరణ స్థితిని చూడండి',
      },
      setup: {
        title: 'గైడెడ్ దుకాణం సెటప్ విజార్డ్',
        description:
          'ప్రొఫైల్, ఉత్పత్తులు, బృందం & కస్టమర్ల కోసం దశలవారీ సెటప్ జాబితా',
      },
      settings: {
        title: 'దుకాణం సెట్టింగ్‌లు & బిల్లింగ్ నియమాలు',
        description:
          'WhatsApp నంబర్, UPI వివరాలు, బిల్ ప్రిఫిక్స్‌లు & గడువు రోజులు',
      },
    },
  },
  comingSoon: {
    badge: 'త్వరలో వస్తోంది · {{phase}}',
    returnToDashboard: 'డ్యాష్‌బోర్డ్‌కు తిరిగి వెళ్ళండి',
  },
} as const;

export default dashboardTe;
