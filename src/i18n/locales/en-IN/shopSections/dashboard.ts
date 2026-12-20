const dashboardEn = {
  pageTitleFallback: 'Shop Overview',
  loadingLabel: 'Loading shop dashboard',
  loadError: 'Unable to load shop dashboard.',
  alerts: {
    shopSuspended: 'Shop Suspended',
    expiredReadOnly: 'Subscription Expired — Read-Only & Export Access',
    gracePeriodActive: 'Grace Period Active ({{days}} days left)',
    renewalApproaching: 'Renewal Approaching ({{days}} days left)',
    viewSubscription: 'View Subscription',
    operationalAlertsAria: 'Operational Alerts',
    resolveOrView: 'Resolve / View',
  },
  header: {
    ownerPlanSummary: 'Owner: {{owner}} · Plan:',
    perMonthSuffix: '/mo',
    addCustomer: 'Add Customer',
  },
  stats: {
    activeCustomers: 'Active Customers',
    activeCustomersSub:
      '{{paused}} paused · {{inactive}} inactive · {{total}} total',
    unassignedActive: 'Unassigned Active Customers',
    unassignedActiveSub: 'Active customers awaiting employee assignment',
    deliveryEmployees: 'Delivery Employees',
    deliveryEmployeesSub: '{{inactive}} inactive · {{total}} total staff',
    activeRoutes: 'Active Delivery Routes',
    activeRoutesSub: '{{days}}d left · ends {{date}}',
  },
  capacity: {
    customerCapacity: 'Customer Subscription Capacity',
    customerCapacityHintPrefix: 'Active + Paused customers count toward limit · ',
    employeeCapacity: 'Delivery Employee Capacity',
    employeeCapacityHintPrefix: 'Active delivery staff only · ',
    slotsAvailable: '{{count}} slots available',
  },
  finance: {
    heading: 'Financial Overview ({{month}})',
    subtitle:
      'Customer receivables, advance credits, month collections, expenses & current unbilled deliveries.',
    paymentsBtn: 'Payments',
    monthlyBillsBtn: 'Monthly Bills',
    customerDues: 'Customer Dues',
    customerDuesSub: '{{count}} customers · {{overdue}} overdue',
    advanceCredits: 'Advance Credits',
    advanceCreditsSub: '{{count}} customers with credit',
    monthBilled: 'Month Billed',
    monthBilledSub: '{{count}} posted bills',
    monthCollected: 'Month Collected',
    cashLabel: 'Cash',
    upiLabel: 'UPI',
    chequeLabel: 'Cheque',
    monthExpenses: 'Month Expenses',
    netCashLabel: 'Net Cash: {{amount}}',
    unbilledDelivered: 'Unbilled Delivered',
    unbilledDeliveredSub: '{{count}} items this month',
    unmigratedOpeningBanner:
      '{{count}} customer(s) have unmigrated opening balances ready to review and import.',
    reviewOpeningBalances: 'Review Opening Balances',
  },
  deliveries: {
    heading: "Today's Delivery Progress",
    subtitlePrefix: 'Actual daily delivery sheet for ',
    subtitleSuffix: ' (generate, track exceptions, or mark delivered).',
    openSheetBtn: 'Open Delivery Sheet',
    openPickupsBtn: 'Open Pickup Queue',
    todayStops: "Today's Stops",
    todayStopsSub: '{{pending}} pending · {{partial}} partial',
    completedAndExceptions: 'Completed & Exceptions',
    completedAndExceptionsSub: '{{count}} with skip/exception',
    actualDeliveredValue: 'Actual Delivered Value',
    expectedPrefix: 'Expected: {{amount}}',
    sheetAlerts: 'Sheet Alerts',
    sheetAlertsSub: '{{unassigned}} unassigned pending · {{unresolved}} missing rates',
    pickupQueueHeading: "Today's Store Pickup Progress",
    pickupScheduledCard: 'Scheduled Pickups',
    pickupScheduledSub: '{{stops}} pickup stops',
    pickupCollectedCard: 'Collected & Partial',
    pickupCollectedSub: '{{partial}} partial · {{pending}} pending',
    pickupNotCollectedCard: 'Not Collected & Cancelled',
    pickupNotCollectedSub: '{{cancelled}} cancelled',
    pickupValueCard: 'Pickup Supply Value',
    pickupValueSub: 'Expected: {{amount}}',
    combinedSupplyValueTitle: "Today's Combined Milk Supply Value",
    combinedSupplyValueSub:
      'Home Delivery {{home}} · Store Pickup {{pickup}} (distinct from collected payments)',
    supplyValueVsPaymentsNote:
      'Milk supply value tracks delivered/collected items, separate from cash/UPI collected payments.',
    quantitiesSummaryHeading: "Product-Wise Today's Supply Quantities",
    quantitiesSummarySub:
      'Scheduled vs actual delivered/collected quantities. Extra quantities are already included in actuals.',
    noProductTotalsToday: 'No delivery or pickup sheet items recorded for today yet.',
    colProduct: 'Product',
    colScheduled: 'Scheduled',
    colActual: 'Actual Delivered / Collected',
    colExtraIncluded: 'Extra Included',
    colExceptionsCancelled: 'Not Delivered / Cancelled',
    colSupplyValue: 'Supply Value',
    homeShort: 'Home',
    pickupShort: 'Pickup',
    extraIncludedTag: 'Included in actual',
    notDeliveredTag: 'Not deliv.',
    notCollectedTag: 'Not coll.',
    cancelledTag: 'Cancelled',
  },
  adjustments: {
    heading: "Today's Operational Adjustments",
    subtitle:
      'Vacations, quantity overrides, planned extras, staff leaves, and shop holidays affecting {{date}}.',
    shopHolidaysBtn: 'Shop Holidays',
    operationsCalendarBtn: 'Operations Calendar',
    onVacationToday: 'On Vacation Today',
    upcomingCount: '{{count}} upcoming',
    suppressedLines: 'Suppressed Lines',
    suppressedLinesSub: 'Vacations, skips & holidays',
    qtyOverridesExtras: 'Qty Overrides & Extras',
    qtyOverridesExtrasSub: 'Overrides / planned extras',
    staffOnLeaveToday: 'Staff on Leave Today',
    uncoveredCustomers: '{{count}} uncovered customers',
    upcomingHolidays: 'Upcoming Holidays',
    noUpcomingClosures: 'No upcoming closures',
  },
  requirements: {
    heading: 'Dairy Products & Daily Milk Requirements',
    subtitlePrefix: 'Expected requirement forecast for ',
    subtitleSuffix:
      ' (planning forecast only, not collected revenue or marked deliveries).',
    productsRatesBtn: 'Products & Rates',
    subscriptionsBtn: 'Subscriptions',
    dailyForecastBtn: 'Daily Forecast',
    activeProducts: 'Active Products',
    inactiveCatalogItems: '{{count}} inactive catalog items',
    customerSubscriptions: 'Customer Subscriptions',
    subscriptionsSub: '{{paused}} paused · {{without}} w/o plan',
    todayMorningExpected: 'Today Morning Expected',
    scheduledCustomers: '{{count}} scheduled customers',
    todayEveningExpected: 'Today Evening Expected',
    unassignedExpectedLines: '{{count}} unassigned expected lines',
    colProduct: 'Product',
    colMorning: 'Morning',
    colEvening: 'Evening',
    colExpectedTotal: 'Expected Total',
  },
  shortcuts: {
    operationsTitle: 'Shop & Team Operations',
    customersTitle: 'Manage Customers & CSV Import',
    customersSub: 'Add, pause, deactivate, assign staff, or import registers',
    employeesTitle: 'Delivery Team & Permissions',
    employeesSub: 'Create staff logins, reset passwords, configure access',
    routesTitle: 'Delivery Routes & Sequencing',
    routesSub: 'Organize colonies and door-to-door stop order',
    posTitle: 'Walk-in Sales & POS Foundation',
    posSub: 'Status: {{status}} · {{staff}} POS-authorized staff',
    setupWizard: 'Setup Wizard',
    shopSettings: 'Shop Settings',
    subscription: 'Subscription',
    financeTitle: 'Billing, Payments, Expenses & Reports',
    activeBadge: 'Active',
    monthlyBillsTitle: 'Monthly Bills & Invoices',
    monthlyBillsSub:
      'Calendar-month billing, bulk runs, printable bills & period close.',
    paymentsLedgerTitle: 'Payments & Ledger',
    paymentsLedgerSub:
      'Cash & UPI collections, invoice allocation & advance credits.',
    shopExpensesTitle: 'Shop Expenses',
    shopExpensesSub:
      'Procurement, fuel, packaging & daily shop cash outflows.',
    financialReportsTitle: 'Financial Reports',
    financialReportsSub:
      'Dues aging, cash movement, unbilled deliveries & audit checks.',
  },
  more: {
    pageTitle: 'More Options',
    groups: {
      teamCatalog: 'Team, Catalog & Customers',
      moneyReports: 'Money, Bills & Reports',
      dailySchedules: 'Daily Operations & Schedules',
      accountSetup: 'Plan, Settings & Setup',
    },
    links: {
      employees: {
        title: 'Team & Permissions',
        description:
          'Manage staff logins, password resets, and operational permissions',
      },
      deliveries: {
        title: 'Daily Deliveries',
        description:
          'Generate daily sheets, mark delivered, handle skips & extras',
      },
      pickups: {
        title: 'Daily Store Pickups',
        description:
          'Manage scheduled counter pickup queue, quantities & collections',
      },
      pos: {
        title: 'Walk-in POS Foundation',
        description:
          'Configure counter rules, staff POS access & catalog readiness',
      },
      billing: {
        title: 'Monthly Bills & Invoices',
        description:
          'Generate calendar-month bills, previews, void/reissue & period close',
      },
      payments: {
        title: 'Payments & Customer Ledger',
        description:
          'Record Cash/UPI receipts, allocate bills & manage advances',
      },
      expenses: {
        title: 'Shop Expenses',
        description:
          'Track procurement, fuel, packaging & dairy operating expenses',
      },
      reports: {
        title: 'Financial Reports & Reconciliation',
        description:
          'Outstanding dues aging, cash flow, unbilled deliveries & audit checks',
      },
      products: {
        title: 'Products & Milk Rate Cards',
        description: 'Configure milk & dairy units and effective-dated rates',
      },
      subscriptions: {
        title: 'Customer Milk Subscriptions',
        description: 'View and filter recurring morning & evening schedules',
      },
      requirements: {
        title: 'Daily Requirement Forecast',
        description: 'Expected quantity totals by product, employee & route',
      },
      calendar: {
        title: 'Operations Calendar',
        description: 'Vacations, skips, overrides, staff leaves & shop holidays',
      },
      holidays: {
        title: 'Shop Holidays & Closures',
        description: 'Announce full-day or shift closures with impact preview',
      },
      routes: {
        title: 'Delivery Routes & Sequencing',
        description: 'Create colony routes and order customer stops',
      },
      importCsv: {
        title: 'Import Customers (CSV)',
        description: 'Upload existing customer register from spreadsheet',
      },
      subscription: {
        title: 'Subscription & Plan Limits',
        description: 'View plan usage, trial or renewal status',
      },
      setup: {
        title: 'Guided Shop Setup Wizard',
        description:
          'Step-by-step setup checklist for profile, products, team & customers',
      },
      settings: {
        title: 'Shop Settings & Billing Rules',
        description:
          'WhatsApp number, UPI details, invoice prefixes & due days',
      },
    },
  },
  operationsHub: {
    pageTitle: 'Daily Operations',
    todayHeading: "Today's Counter & Route Work",
    todaySubtitle:
      'Open the operational sheets and tools enabled for your shop.',
    planningHeading: 'Schedules, Forecast & Holidays',
  },
  simplified: {
    quickActionsLabel: 'Quick Actions',
    addCustomerAction: 'Add Customer',
    openDeliveryAction: 'Daily Deliveries',
    openPickupAction: 'Store Pickups',
    openPosAction: 'Walk-in POS',
    openOperationsAction: 'Daily Operations',
    receivePaymentAction: 'Receive Payment',
    monthlyBillingAction: 'Monthly Billing',
    totalCustomersCard: 'Total Customers',
    todayProgressCard: "Today's Progress",
    todayPickupOnlySub: '{{collected}} collected · {{pending}} pending',
    todayDeliveryAndPickupSub:
      'Delivery {{delivered}}/{{total}} · Pickup {{pickupCollected}}/{{pickupTotal}}',
    posActiveCard: 'Active',
    posPausedCard: 'Setup / Paused',
    posStaffSub: '{{staff}} counter staff authorized',
    todayCollectionCard: "Today's Collection",
    todayCollectionSub: '{{count}} payment(s) · Month {{monthTotal}}',
    outstandingPaymentsCard: 'Outstanding Payments',
    pendingWorkHeading: 'Pending Daily Work',
    pendingWorkSubtitle: 'Items that need your attention today',
    allCaughtUpTitle: 'All daily tasks are up to date',
    allCaughtUpSub:
      'No pending stops, missing rates, or unassigned customers right now.',
    pendingUnassignedTitle: '{{count}} active customer(s) without assigned staff',
    pendingUnassignedSub:
      'Assign delivery staff so stops appear on daily sheets.',
    pendingStopsTitle: '{{count}} delivery stop(s) pending today',
    pendingStopsSub:
      'Open today’s delivery sheet to track or mark completed.',
    pendingMissingRatesTitle: '{{count}} item(s) missing product rates today',
    pendingMissingRatesSub:
      'Add effective rates before billing these deliveries.',
    pendingLeaveCoverageTitle:
      '{{count}} uncovered stop(s) due to staff leave today',
    pendingLeaveCoverageSub:
      'Assign temporary coverage in the operations calendar.',
    pendingPickupsTitle: '{{count}} store pickup(s) waiting at counter',
    pendingPickupsSub:
      'Confirm customer collections or mark not collected.',
    pendingUnbilledTitle: '{{count}} delivered item(s) ready to bill this month',
    pendingUnbilledSub:
      'Estimated value {{amount}} in current billing cycle.',
    pendingOpeningBalancesTitle: '{{count}} customer opening balance(s) to review',
    pendingOpeningBalancesSub:
      'Import historical balances into the ledger.',
    moreDetailsShow: 'Show more shop details',
    moreDetailsHide: 'Hide extra shop details',
    staffLink: 'Team & Staff',
    productsLink: 'Products & Rates',
    expensesLink: 'Shop Expenses',
    allToolsLink: 'All Tools & Settings',
  },
  comingSoon: {
    badge: 'Coming Soon · {{phase}}',
    returnToDashboard: 'Return to Dashboard',
  },
} as const;

export default dashboardEn;
