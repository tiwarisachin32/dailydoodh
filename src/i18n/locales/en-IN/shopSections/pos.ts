const posEn = {
  pageTitle: 'Walk-in POS',
  loadingLabel: 'Loading walk-in POS foundation',
  loadError: 'Unable to load walk-in POS configuration.',
  shopHeading: 'Walk-in Sales & POS Foundation',
  shopSubtitle:
    'Configure counter rules, staff permissions, and catalog readiness. Walk-in checkout and billing stay paused until the next release.',
  configureSettingsBtn: 'Configure POS Rules',
  manageStaffBtn: 'Manage Staff Access',
  platformGateClosedNotice:
    'Platform feature gate ENABLE_POS_SALES is currently paused. You can prepare shop rules and staff permissions safely ahead of rollout.',
  shopOptInDisabledNotice:
    'Platform POS is enabled, but your shop counter opt-in is currently turned off in Shop Settings.',
  foundationReadyNotice:
    'Walk-in POS counter rules and staff permissions are active for foundation verification. Checkout transactions will open in the next phase.',
  statusEnabled: 'Enabled',
  statusPaused: 'Paused',
  statusDisabled: 'Disabled',
  statusActive: 'Active',
  statusLocked: 'Locked',
  cards: {
    platformGate: 'Platform Feature Gate',
    shopOptIn: 'Shop Counter Opt-In',
    effectivePrefix: 'Effective counter status:',
    catalogReadiness: 'Standard-Rate Catalog',
    catalogSub: '{{unpriced}} unpriced · effective {{date}}',
    teamReadiness: 'Authorized POS Staff',
    teamSub: 'Active staff with Walk-in POS permission',
  },
  rulesHeading: 'Counter Configuration Rules',
  editRulesLink: 'Edit in Shop Settings',
  rules: {
    receiptPrefix: 'POS Receipt Prefix',
    allowDiscounts: 'Counter Discounts',
    discountsAllowedWithCap: 'Allowed (max {{percent}}%)',
    customerAssociation: 'Optional Customer Link',
    walkInCredit: 'Walk-in Credit / Khata',
    counterNotes: 'Counter Notes',
  },
  isolationHeading: 'Financial Isolation & Lifecycle',
  isolationDesc:
    'Walk-in POS sales remain cleanly separated from recurring subscriptions, monthly milk invoices, customer ledger dues, and route delivery sheets.',
  isolatedTag: 'Isolated',
  isolation: {
    subscriptions: 'Recurring Milk Subscriptions',
    invoices: 'Monthly Customer Invoices',
    ledger: 'Customer Khata / Ledger Dues',
    deliveries: 'Home Delivery & Pickup Sheets',
  },
  architectureSummaryTitle: 'Planned Phase 8.14 Lifecycle',
  statusesLine: 'Sale statuses',
  paymentMethodsLine: 'Payment modes',
  counter: {
    sectionAria: 'Walk-in POS counter catalog and billing preview',
    offlineNotice:
      'You are offline. Draft cart items remain saved for this session, and server billing totals will recalculate once reconnected.',
    viewOnlyCatalogNotice:
      'Your account has read-only POS catalog access. Counter billing preview requires POS sale creation permission.',
    priceChangedTitle: 'Standard product rate updated',
    priceChangedBody:
      'One or more items in your draft bill now use updated server pricing effective today:',
    dismissBtn: 'Dismiss',
    catalogTitle: 'Counter Product Catalog',
    catalogSubtitle:
      'Tap a product to add its minimum quantity or increment by configured step units.',
    searchPlaceholder: 'Search POS product name or code...',
    categoryFilterAria: 'Filter POS products by category',
    loadingCatalog: 'Loading POS counter catalog',
    catalogError: 'Unable to load POS counter catalog.',
    emptyCatalogTitle: 'No POS-eligible products found',
    emptyCatalogDesc:
      'Check your search filter or ensure products are active and enabled for walk-in POS sales.',
    rateMissing: 'Rate missing',
    minLabel: 'Min:',
    inBillQty: 'In bill: {{qty}}',
    unpricedItemHint: 'Set an active today rate in Products before billing.',
    addStepBtn: 'Add +{{step}}',
    addToBillBtn: 'Add to Bill',
    billPreviewTitle: 'Draft Bill & Preview',
    clearBillBtn: 'Clear Draft',
    customerHeading: 'Customer',
    walkInMode: 'Walk-in',
    registeredMode: 'Registered',
    walkInOnlyRule: 'Walk-in mode only',
    walkInLabelPlaceholder: 'Optional walk-in note / name (e.g., Counter #1)',
    clearCustomerAria: 'Change selected customer',
    changeCustomerBtn: 'Change',
    searchCustomerPlaceholder: 'Search customer name, code, mobile...',
    searchingCustomers: 'Searching shop customers...',
    noMatchingCustomers: 'No matching active or paused customers found.',
    emptyCartTitle: 'Your counter draft bill is empty',
    emptyCartDesc:
      'Select milk, curd, paneer, ghee, or other products from the catalog to preview totals.',
    pricedPerUnit: 'Priced per {{unit}}',
    removeItemAria: 'Remove {{name}} from draft bill',
    decreaseQtyAria: 'Decrease quantity for {{name}}',
    qtyInputAria: 'Quantity for {{name}} in {{unit}}',
    increaseQtyAria: 'Increase quantity for {{name}}',
    discountHeading: 'Counter Discount',
    discountMaxHint: 'Max {{percent}}%',
    discountsDisabledByShop:
      'Counter discounts are turned off in Shop POS Settings.',
    discountsPermissionRestricted:
      'Your account does not have permission to apply POS counter discounts.',
    discountNone: 'None',
    discountFixed: 'Fixed (₹)',
    discountPercent: 'Percent (%)',
    discountFixedPlaceholder: 'Enter discount in ₹ (e.g., 10 or 5.50)',
    discountPercentPlaceholder: 'Enter discount % (e.g., 5)',
    discountValueAria: 'Discount value',
    subtotalLabel: 'Subtotal',
    discountLabel: 'Applied Discount',
    totalPayableLabel: 'Preview Total',
    calculatingShort: 'Calculating...',
    refreshPreviewBtn: 'Refresh Server Preview',
    previewOnlyDisclaimer:
      'Server-validated preview only. No sale, payment, invoice, or ledger entry is recorded in this step.',
    mobileBarItems: '{{count}} item(s) in draft bill',
    viewBillBtn: 'View Bill',
    errors: {
      invalidQty: 'Enter a valid positive quantity.',
      belowMin: 'Minimum allowed quantity is {{min}}.',
      invalidStep:
        'Quantity must increase in steps of {{step}} from {{min}}.',
      invalidDiscountPercent:
        'Enter a valid percentage with up to 2 decimal places (0 to 100).',
      discountExceedsCap:
        'Discount cannot exceed the shop limit of {{percent}}%.',
      previewFailed: 'Unable to calculate server billing preview.',
    },
  },
  entitlement: {
    blockedNotice: 'Platform Walk-in POS entitlement is {{status}}: {{reason}}',
    defaultBlockedReason:
      'This module is not active in your platform entitlements.',
    upcomingNotice:
      'Walk-in POS entitlement is scheduled to activate on {{date}}.',
    viewSubscriptionLink: 'View Module Entitlements',
    platformModuleLine: 'Platform entitlement: {{status}}',
    expiresShort: 'Expires {{date}}',
  },
} as const;

export default posEn;
