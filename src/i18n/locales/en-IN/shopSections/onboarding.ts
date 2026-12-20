const onboardingEn = {
  checklist: {
    dismissError: 'Unable to dismiss checklist right now.',
    resumeError: 'Unable to reopen checklist right now.',
    pausedBanner:
      'Shop Setup Checklist paused ({{percent}}% ready). Resume anytime.',
    restoring: 'Restoring...',
    showChecklist: 'Show Checklist',
    openWizard: 'Open Wizard',
    sectionAria: 'Shop Setup Checklist',
    progressLine:
      'Guided Setup · {{completed}} of {{total}} completed · {{percent}}% ready',
    finishHeading: 'Finish setting up {{shopName}}',
    finishSubtitle:
      'Complete the essential steps below or open the step-by-step wizard to configure products, riders, customers, and daily milk schedules.',
    continueStepBtn: 'Continue Setup (Step {{step}})',
    dismissAria: 'Dismiss setup checklist',
    dismissTitle: 'Dismiss checklist for now',
    actionReview: 'Review',
    actionRevisit: 'Revisit',
    actionSetup: 'Set up',
  },
  wizard: {
    pageTitle: 'Guided Shop Setup',
    loadingLabel: 'Loading guided shop setup',
    loadError: 'Unable to load shop setup progress.',
    progressLine:
      '{{code}} · Step {{step}} of {{total}} · {{percent}}% ready',
    heading: '{{shopName}} Setup Guide',
    subtitle:
      'Progress is saved automatically from your real shop records. You can skip optional steps or pause and resume anytime.',
    saveAndResumeLater: 'Save & Resume Later',
    readOnlyBanner:
      'Your subscription is currently in read-only mode ({{status}}). Renew your DailyDoodh plan in Step 2 to make business changes.',
    saveProgressError:
      'Unable to save setup progress. Your entries are preserved — please retry.',
    saveProfileError:
      'Unable to save shop profile details. Your draft is preserved — please check and retry.',
    missingProfileRequired:
      'Please fill in all required shop profile fields before continuing.',
    duplicateRouteError:
      'A delivery route named "{{name}}" already exists.',
    routeCreatedSuccess: 'Delivery route created and added to your setup.',
    routeCreateError: 'Unable to create delivery route.',
    missingRouteFields: 'Enter both a route name and locality/area.',
    employeeAddedSuccess: 'Delivery employee {{name}} added.',
    employeeAddError: 'Unable to add delivery employee.',
    missingEmployeeFields:
      'Enter the delivery rider name and 10-digit mobile number.',
    launchError:
      'Unable to complete onboarding right now. Please ensure at least one active product with a selling rate is configured.',
    loadProductsError: 'Unable to load products.',
    stepMetaLine: 'Step {{step}}',
    coreStep: 'Core Step',
    optionalStep: 'Optional Step',
    stepStatus: {
      COMPLETED: 'Done',
      IN_PROGRESS: 'In Progress',
      SKIPPED: 'Skipped',
      PENDING: 'Pending',
    },
    shortTabs: {
      1: 'Profile',
      2: 'Plan & Trial',
      3: 'Products',
      4: 'Team & Routes',
      5: 'Customers',
      6: 'Subscriptions',
      7: 'Branding & Go',
    },
    stepTitles: {
      SHOP_PROFILE: 'Confirm Shop Profile & Shifts',
      SUBSCRIPTION_REVIEW: 'Review Plan & Free Trial',
      MILK_PRODUCTS: 'Configure Milk Products & Rates',
      TEAM_AND_ROUTES: 'Add Delivery Team & Routes',
      CUSTOMERS: 'Add Customers (Manual or CSV)',
      MILK_SUBSCRIPTIONS: 'Assign Daily Milk Subscriptions',
      BRANDING_AND_LAUNCH: 'Branding, UPI QR & Launch',
    },
    step1: {
      shopName: 'Shop Name *',
      ownerName: 'Owner Name *',
      contactMobile: 'Contact Mobile *',
      whatsappNumber: 'WhatsApp Business Number (Optional)',
      whatsappPlaceholder: '10-digit WhatsApp number',
      streetAddress: 'Shop Street Address *',
      locality: 'Locality / Area (Optional)',
      localityPlaceholder: 'e.g., Kothrud, Sector 14',
      city: 'City *',
      state: 'State *',
      pinCode: 'PIN Code *',
      morningShift: 'Morning Delivery Shift',
      morningStartTime: 'Morning Start Time',
      eveningShift: 'Evening Delivery Shift',
      eveningStartTime: 'Evening Start Time',
      openFullSettings: 'Open full Shop Settings →',
      confirmAndContinue: 'Confirm Profile & Continue',
    },
    step2: {
      selectedPlan: 'Selected Plan',
      perMonthAfterTrial: '/month after trial',
      subscriptionStatus: 'Subscription Status',
      daysRemaining: '{{days}}d remaining',
      endsSuffix: ' · ends {{date}}',
      planCapacity: 'Plan Capacity',
      customersCount: '{{count}} customers',
      employeesCount: '{{count}} delivery employees',
      upiNoteTitle: 'Platform Subscription vs. Your Shop UPI Collection',
      upiNoteBodyPrefix:
        'Your DailyDoodh platform subscription uses the platform UPI configured by DailyDoodh admin (only when renewing or upgrading). Your customers pay ',
      upiNoteBodyStrong: "your shop's own UPI ID",
      upiNoteBodySuffix:
        ' directly on monthly milk bills, configured separately in Step 7.',
      viewBillingBtn: 'View SaaS Billing & UPI Renewal',
      skipForNow: 'Skip for now',
      acknowledgeContinue: 'Acknowledge & Continue',
    },
    step3: {
      configuredCount:
        '{{count}} active product(s) with selling rates configured',
      addAtLeastOne:
        'Add at least 1 active milk or dairy product with a selling rate',
      examplesHint:
        'Examples: Buffalo Milk (Litre), Cow Milk (Litre), A2 Milk, Curd (Kg), Paneer.',
      addProductBtn: 'Add Milk Product & Rate',
      fullCatalogBtn: 'Full Catalog',
      colProduct: 'Product',
      colUnit: 'Unit',
      colCurrentRate: 'Current Rate',
      rateMissing: 'Rate missing',
      productsWithoutRateWarning:
        '{{count}} product(s) do not have an effective selling rate today.',
      setRateCardLink: 'Set Rate Card',
      continueBtn: 'Continue to Team & Routes',
    },
    step4: {
      quickAddEmployeeTitle:
        'Quick Add Delivery Employee ({{active}}/{{limit}})',
      manageStaffLink: 'Manage Staff',
      riderNamePlaceholder: 'Rider full name *',
      riderMobilePlaceholder: '10-digit mobile *',
      shiftMorning: 'Morning Shift',
      shiftEvening: 'Evening Shift',
      shiftBoth: 'Both Shifts',
      addingRider: 'Adding...',
      addRiderBtn: 'Add Delivery Rider',
      credentialsTitle: 'One-Time Login Credentials ({{name}})',
      credentialsMobileLabel: 'Mobile:',
      credentialsTempPasswordLabel: 'Temp Password:',
      copyCredentialsText:
        'DailyDoodh Rider Login\nMobile: {{mobile}}\nTemp Password: {{password}}',
      copiedBtn: 'Copied',
      copyCredentialsBtn: 'Copy Credentials',
      quickAddRouteTitle: 'Quick Add Delivery Route ({{count}})',
      manageRoutesLink: 'Manage Routes',
      routeNamePlaceholder: 'Route name (e.g., Morning Route A) *',
      routeLocalityPlaceholder: 'Colony / Locality covered *',
      addRouteBtn: 'Add Delivery Route',
      optionalHolidaysLabel: 'Optional Shop Holidays: {{count}}',
      configureHolidaysLink: 'Configure Holidays →',
      configuredStaffTitle: 'Configured Staff ({{count}})',
      noStaffYet:
        'No delivery riders added yet (optional for solo owners).',
      configuredRoutesTitle: 'Configured Routes ({{count}})',
      noRoutesYet: 'No routes added yet.',
      routesNotRequiredTitle: 'Delivery Routes Not Required',
      routesNotRequiredBody:
        'Your shop does not currently have the Home Delivery module enabled. You can manage store pickup or POS staff without configuring doorstep delivery routes.',
      continueBtn: 'Continue to Customers',
    },
    step5: {
      customersRegisteredCount:
        '{{count}} / {{limit}} customers registered',
      subtitle:
        'You can add households one by one (including opening due or advance balances) or import your register via CSV.',
      addCustomerBtn: 'Add Customer',
      importCsvBtn: 'Import CSV',
      colCustomer: 'Customer',
      colMobile: 'Mobile',
      colShift: 'Shift',
      colOpeningBalance: 'Opening Balance',
      openingNone: 'None',
      openRegisterLink: 'Open Customers Register →',
      continueBtn: 'Continue to Milk Subscriptions',
    },
    step6: {
      summaryCount:
        '{{lines}} subscription line(s) across {{customers}} customer(s)',
      subtitle:
        'Assign daily, alternate-day, or weekday milk delivery quantities per household.',
      viewAllLink: 'View All Subscriptions →',
      needProductWarning:
        'Configure at least one priced milk product first.',
      goToStep3: 'Go to Step 3',
      needCustomerWarning:
        'Add at least one customer before assigning a subscription.',
      goToStep5: 'Go to Step 5',
      selectCustomerAria: 'Select customer for subscription',
      assignSubscriptionBtn: 'Assign Milk Subscription',
      reviewFinalizeBtn: 'Review & Finalize',
      posOnlyNotRequiredTitle: 'Recurring Milk Subscriptions Not Required',
      posOnlyNotRequiredBody:
        'Your shop currently operates with Walk-in POS only. You can proceed straight to branding and launch without assigning recurring milk subscriptions.',
    },
    step7: {
      optionalTitle:
        'Optional Logo, Customer UPI QR & WhatsApp Templates',
      logoUploaded: 'Logo uploaded',
      noLogoYet: 'No logo yet',
      upiQrReady: 'Shop UPI QR ready',
      upiOptional: 'Shop UPI ID optional',
      customWaActive: 'Custom WhatsApp templates',
      defaultWaActive: 'Default WhatsApp templates active',
      hideBrandingEditor: 'Hide Branding Editor',
      customizeBrandingBtn: 'Customize Logo, UPI QR & WhatsApp',
      openDocSettingsLink: 'Open Document Settings →',
      launchBlockedWarning:
        'Please configure at least one milk product with an active selling rate in Step 3 before launching daily operations.',
      finishingSetup: 'Finishing Setup...',
      completeSetupBtn: 'Complete Setup & Start Daily Operations',
    },
  },
} as const;

export default onboardingEn;
