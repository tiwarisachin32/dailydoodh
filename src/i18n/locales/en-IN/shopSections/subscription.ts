const subscriptionEn = {
  pageTitle: 'Subscription & Plan',
  loadingLabel: 'Loading subscription details',
  loadError: 'Unable to load subscription details.',
  banners: {
    suspendedTitle: 'Subscription Suspended',
    expiredTitle: 'Subscription Expired — Read-Only Access Active',
    graceTitle: 'Grace Period Active ({{days}} day(s) remaining)',
    renewalTitle: 'Renewal Approaching ({{days}} day(s) left)',
    expiredHint:
      'Your historical customers, deliveries, invoices, and statements remain readable and exportable. Renew below to resume daily deliveries and billing.',
  },
  overview: {
    currentPlanLabel: 'Current Plan',
    planHeading: '{{name}} Plan',
    perMonth: '/ month',
    trialStarted: 'Trial Started',
    currentPeriodEnds: 'Current Period Ends',
    trialEnds: 'Trial Ends',
    gracePeriodEnds: 'Grace Period Ends',
  },
  capacity: {
    heading: 'Plan Usage & Capacity',
    customersLabel: 'Active & Paused Customers',
    overCustomerLimit:
      'Over plan limit after downgrade. Existing customers remain safe; new additions or reactivations are paused.',
    remainingCustomers:
      '{{count}} customer slot(s) remaining. Inactive customers keep full history without using quota.',
    employeesLabel: 'Active Delivery Employees',
    overEmployeeLimit:
      'Over employee limit after downgrade. Existing staff remain intact; new additions are blocked.',
    remainingEmployees: '{{count}} employee slot(s) remaining.',
  },
  plans: {
    heading: 'Plans & Renewal Options',
    subtitle:
      'Select a plan and duration to view your renewal amount and pay via UPI.',
    durationLabel: 'Duration',
    monthsOption_one: '{{count}} Month',
    monthsOption_other: '{{count}} Months',
    currentPlanBadge: 'Current Plan',
    upgradeBadge: 'Upgrade',
    downgradeBadge: 'Downgrade',
    switchBadge: 'Switch Plan',
    perMoShort: '/ mo',
    preservedRateNote: 'Existing shop rate preserved (list: {{rate}}/mo)',
    customersQuotaLabel: 'Customers:',
    employeesQuotaLabel: 'Delivery Employees:',
    downgradeWarning:
      'Current active usage exceeds this plan’s limit. Existing records stay preserved, but new additions will be blocked after switching.',
    selectedForPayment: 'Selected for Payment',
    selectPlan: 'Select Plan',
  },
  upiPayment: {
    selectPlanError: 'Select a subscription plan first.',
    replaySuccess:
      'This payment reference was already recorded and is awaiting Super Admin verification.',
    submitSuccess:
      'Payment reference submitted successfully. Your plan will activate as soon as Super Admin verifies the UTR.',
    submitError: 'Unable to submit payment reference.',
    payViaPlatformUpi: 'Pay via Platform UPI',
    qrAlt: 'DailyDoodh Platform Subscription UPI QR',
    platformUpiIdLabel: 'Platform UPI ID',
    copiedBtn: 'Copied',
    copyBtn: 'Copy',
    payeeNameLabel: 'Payee Name',
    openUpiAppBtn: 'Open UPI App to Pay',
    exactAmountLabel: 'Exact Amount ({{months}} mo · {{plan}})',
    submitUtrHeading: 'Submit UTR / Payment Reference',
    submitUtrIntroPrefix: 'After completing the UPI transfer for ',
    submitUtrIntroSuffix:
      ', enter your 12-digit UTR or bank transaction reference below. Subscriptions activate only after Super Admin verification.',
    utrInputLabel: 'UTR / Transaction Reference *',
    utrPlaceholder: 'e.g. 432198765432',
    paidDateLabel: 'Payment Date (IST)',
    notesLabel: 'Notes (Optional)',
    notesPlaceholder: 'UPI app name or sender note',
    verificationNote: 'Manual verification protects against duplicate UTRs',
    submitBtn: 'Submit Payment for Verification',
    suspendedContactTitle: 'Account Suspended — Contact Support',
    supportRenewalTitle: 'Contact DailyDoodh Support for Renewal',
    suspendedContactBody:
      'Self-serve renewals are disabled while this shop is suspended.',
    supportRenewalBody:
      'Manual UPI payment instructions are not currently published. Contact support to renew or switch plans.',
  },
  history: {
    paymentHistoryHeading: 'Subscription Payment History',
    noPayments: 'No subscription payments submitted yet.',
    colDateUtr: 'Date & UTR',
    colPlan: 'Plan',
    colAmount: 'Amount',
    colStatus: 'Status',
    rejectionReason: 'Reason: {{reason}}',
    monthsShort: '{{count}} mo',
    lifecycleHeading: 'Subscription History',
    noEvents: 'No subscription lifecycle events recorded yet.',
    snapshotSummary: '{{plan}} · {{price}}/mo · {{cust}} cust / {{emp}} emp',
  },
} as const;

export default subscriptionEn;
