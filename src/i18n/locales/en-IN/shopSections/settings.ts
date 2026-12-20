const settingsEn = {
  pageTitle: 'Shop Settings',
  loadingLabel: 'Loading shop settings',
  loadError: 'Unable to load shop settings.',
  updateSuccess: 'Shop settings updated successfully.',
  updateError: 'Unable to update shop settings.',
  tabsAriaLabel: 'Shop Settings Sections',
  tabs: {
    general: 'General & Operations',
    documents: 'Documents & Branding',
  },
  readOnlyBanner:
    'Your shop is currently in read-only mode ({{status}}). Settings cannot be modified until the subscription is renewed or reactivated.',
  sections: {
    businessContact: 'Business & Contact Details',
    upiDetails: 'UPI Details (For Future Monthly Receipts)',
    timingsShifts: 'Timings & Delivery Shifts',
    billingFinance: 'Billing, Invoicing & Finance Settings',
    posSettings: 'Walk-in Sales & POS Settings',
  },
  fields: {
    shopName: 'Shop Name',
    ownerName: 'Owner Name',
    contactMobile: 'Contact Mobile',
    whatsappNumber: 'WhatsApp Business Number',
    whatsappPlaceholder: '10-digit WhatsApp number',
    contactEmail: 'Contact Email',
    shopLogo: 'Shop Logo',
    managedViaDocuments: 'Managed via Documents & Branding tab',
    manageLogo: 'Manage Logo',
    logoPlaceholder: 'Upload securely in Documents & Branding tab',
    shopAddress: 'Shop Address',
    locality: 'Locality / Area',
    localityPlaceholder: 'e.g., Kothrud, Sector 14',
    city: 'City',
    state: 'State',
    pinCode: 'PIN Code',
    upiId: 'UPI ID',
    upiIdPlaceholder: 'yourshop@upi',
    upiDisplayName: 'UPI Account Display Name',
    upiDisplayNamePlaceholder: 'e.g., Kaveri Dairy Farm',
    businessOpeningTime: 'Business Opening Time',
    businessClosingTime: 'Business Closing Time',
    morningDeliveryEnabled: 'Morning Delivery Enabled',
    morningStartTime: 'Morning Start Time',
    eveningDeliveryEnabled: 'Evening Delivery Enabled',
    eveningStartTime: 'Evening Start Time',
    defaultDeliveryInstructions: 'Default Delivery Instructions',
    defaultDeliveryInstructionsPlaceholder:
      'Default note shown to delivery staff when customer has no custom instructions',
    invoicePrefix: 'Bill / Invoice Prefix',
    paymentReceiptPrefix: 'Payment Receipt Prefix',
    expensePrefix: 'Expense Prefix',
    defaultInvoiceDueDays: 'Default Invoice Due Days (0–90)',
    defaultAllocationStrategy: 'Default Payment Allocation Strategy',
    allocationOldestDueFirst: 'Oldest Due First (FIFO)',
    allocationManual: 'Manual Allocation Default',
    allowEmployeePaymentCollection:
      'Allow Delivery Employees to Collect Customer Payments (for permitted staff)',
    showPreviousBalanceOnInvoice:
      'Show Previous Balance & Advance Summary on Monthly Milk Bills',
    showPaymentInstructionsOnInvoice:
      'Show UPI & Bank Payment Instructions on Monthly Milk Bills',
    bankPaymentInstructions: 'Bank / UPI Payment Instructions (for Bills)',
    bankPaymentInstructionsPlaceholder:
      'Optional bank account / payment note printed on customer bills',
    invoiceFooterNote: 'Monthly Bill Footer Note',
    invoiceFooterNotePlaceholder:
      'e.g., Thank you for your patronage. Please pay by the 7th.',
    openPosOverview: 'Open POS Overview',
    posGatePausedNote:
      'Platform walk-in POS rollout is currently paused. Saving rules now prepares your shop configuration without enabling counter checkout yet.',
    posEnabled: 'Enable Walk-in POS Sales for This Shop',
    posAllowDiscounts: 'Allow Counter Discounts (when permitted for staff)',
    posAllowCustomerAssociation:
      'Allow Linking Walk-in Sales to Registered Customers (Optional)',
    posAllowWalkInCredit: 'Allow Walk-in Credit / Khata Sales',
    posReceiptPrefix: 'POS Receipt Prefix',
    posMaxDiscountPercent: 'Maximum Counter Discount (%)',
    posNotes: 'POS Counter Notes (Optional)',
    posNotesPlaceholder:
      'Optional note for counter staff (for example, cash/UPI counter rules)',
  },
  posValidation: {
    invalidPrefix:
      'POS receipt prefix must be 2–12 letters, numbers, underscores, or hyphens.',
    invalidMaxDiscount: 'Maximum POS discount must be between 0% and 100%.',
    unsafeNotes: 'POS counter notes cannot include angle brackets (< or >).',
  },
  meta: {
    timezone: 'Timezone',
    currency: 'Currency',
    customerBilling: 'Customer Billing',
    calendarMonthValue: 'Calendar Month (28/29/30/31d)',
  },
  saveButton: 'Save Shop Settings',
  branding: {
    loadingLabel: 'Loading document branding settings',
    loadError: 'Unable to load document branding settings.',
    saveSuccess:
      'Document branding settings saved. Future invoices will use this configuration.',
    saveError: 'Unable to save document branding settings.',
    resetSuccess:
      'Document branding reset to DailyDoodh defaults (teal #00897B and dark slate #0F172A).',
    resetError: 'Unable to reset document branding defaults.',
    uploadLogoSuccess: 'Shop logo uploaded and optimized for A4 invoices.',
    uploadLogoError: 'Unable to upload shop logo.',
    removeLogoSuccess:
      'Active shop logo removed. Historical invoices keep their original snapshotted logo.',
    removeLogoError: 'Unable to remove shop logo.',
    invalidFileFormat:
      'Unsupported file format. Please choose a PNG, JPEG, or WebP image (SVG is not allowed).',
    fileTooLarge: 'Logo file must be 1 MB or smaller.',
    invalidPrimaryColor:
      'Primary color must be a valid 6-digit hex color like #00897B.',
    invalidAccentColor:
      'Accent color must be a valid 6-digit hex color like #0F172A.',
    unsafeHtmlError:
      '{{label}} cannot include HTML tags, angle brackets (< or >), or script text.',
    labelsForSafety: {
      displayName: 'Shop display name',
      tagline: 'Business tagline',
      businessAddress: 'Business address',
      invoiceFooterNote: 'Custom invoice footer',
      termsAndConditions: 'Terms and conditions',
    },
    logoTitle: 'Shop Logo',
    logoHelper:
      'PNG, JPEG, or WebP up to 1 MB. Automatically optimized with metadata stripped.',
    uploadedLogoAlt: 'Uploaded shop logo',
    activeLogoLabel: 'Active logo:',
    noLogoPrefix: 'No logo uploaded. Invoices show your shop initials monogram (',
    noLogoSuffix: ').',
    uploadInputAria: 'Upload shop logo file',
    uploading: 'Uploading...',
    replaceLogo: 'Replace Logo',
    uploadLogo: 'Upload Logo',
    removing: 'Removing...',
    removeLogo: 'Remove Logo',
    headerSectionTitle: 'Header & Contact Details on Invoices',
    shopDisplayName: 'Shop Display Name',
    shopDisplayNamePlaceholder: 'Shop display name',
    businessTagline: 'Business Tagline (Optional)',
    businessTaglinePlaceholder: 'e.g., Farm-Fresh A2 Dairy Every Morning',
    contactNumberOnBills: 'Contact Number on Bills',
    contactNumberPlaceholder: '10-digit mobile',
    whatsappNumber: 'WhatsApp Number',
    whatsappPlaceholder: '10-digit WhatsApp number',
    businessAddressOnBills: 'Business Address on Bills',
    brandColorsTitle: 'Brand Colors',
    primaryBrandColor: 'Primary Brand Color',
    primaryColorPickerAria: 'Primary color picker',
    selectPrimaryColorAria: 'Select primary color {{label}}',
    accentHeadingColor: 'Accent Heading Color',
    accentColorPickerAria: 'Accent color picker',
    selectAccentColorAria: 'Select accent color {{label}}',
    footerTermsTitle: 'Footer & Terms',
    customInvoiceFooter: 'Custom Invoice Footer',
    customInvoiceFooterPlaceholder:
      'e.g., Thank you for supporting local dairy farmers. Please pay by the 7th.',
    termsAndConditions: 'Terms and Conditions (Optional)',
    termsPlaceholder:
      'e.g., Empty glass bottles must be returned clean on the next delivery.',
    togglesTitle: 'Invoice Presentation Toggles',
    togglesHelper:
      'Mandatory financial totals, invoice amounts, balances, and void status always remain visible.',
    toggles: {
      showLogo: 'Show Shop Logo / Monogram on Invoices',
      showCustomerMobileAndAddress: 'Show Customer Mobile & Address',
      showDeliverySummary: 'Show Billing & Delivery Summary Box',
      showPoweredByDailyDoodh: 'Show "Powered by DailyDoodh" Branding',
      showPreviousBalanceOnInvoice: 'Show Previous Dues & Advance Summary',
      showPaymentInstructionsOnInvoice: 'Show UPI & Bank Payment Instructions',
    },
    confirmResetText:
      'Reset display overrides, colors (#00897B / #0F172A), footer, terms, and toggles to defaults?',
    resetting: 'Resetting...',
    confirmReset: 'Confirm Reset',
    resetToDefaults: 'Reset to Defaults',
    saveBrandingButton: 'Save Branding Settings',
    presets: {
      dailyDoodhTeal: 'DailyDoodh Teal',
      pineGreen: 'Pine Green',
      dairyBlue: 'Dairy Blue',
      indigo: 'Indigo',
      warmAmber: 'Warm Amber',
      berryRed: 'Berry Red',
      darkSlate: 'Dark Slate',
      charcoal: 'Charcoal',
      deepForest: 'Deep Forest',
      midnight: 'Midnight',
      espresso: 'Espresso',
    },
  },
  preview: {
    title: 'Live Sample Invoice Preview',
    subtitle: 'Updates dynamically as you edit before saving.',
    unsavedBadge: 'Unsaved preview',
    logoPreviewAlt: '{{name}} logo preview',
    defaultShopName: 'Shop',
    upiQrAlt: 'Fixed shop UPI QR preview',
  },
  upiQr: {
    heading: 'UPI Payment QR',
    subtitle:
      'Generate a fixed shop-specific UPI QR code without pre-filled amounts. Customers enter their payable amount manually.',
    activeBadge: 'Active Fixed UPI QR',
    inactiveBadge: 'QR Inactive',
    savedEnabled: 'Fixed Shop UPI QR settings saved.',
    savedDisabled: 'UPI QR settings saved (UPI QR is currently disabled).',
    saveError: 'Unable to save UPI Payment QR settings.',
    missingUpiIdError: 'Enter a valid shop UPI ID before enabling UPI QR.',
    invalidUpiFormatError:
      'Enter a valid UPI ID in handle@bank format (for example, kaveridairy@okicici) with no spaces.',
    unsafeTextError:
      'Payee name and payment instructions cannot contain HTML tags or angle brackets.',
    downloadError: 'Unable to download UPI QR PNG.',
    clipboardError: 'Clipboard copy is blocked in this browser context.',
    enableTitle: 'Enable UPI QR',
    enableSubtitle:
      'Allows downloading, printing, and displaying your fixed shop UPI QR.',
    showOnInvoicesTitle: 'Show QR on Monthly Invoices',
    showOnInvoicesSubtitle:
      'Shown only on unpaid or partially paid invoices (never on paid or void invoices).',
    shopUpiIdLabel: 'Shop UPI ID',
    shopUpiIdPlaceholder: 'e.g., gokuldairy@okicici',
    upiFormatHint: 'Format: handle@bank (no spaces).',
    payeeDisplayNameLabel: 'Payee Display Name',
    payeeDefaultsHint: 'Defaults to {{name}} if left blank.',
    paymentInstructionsLabel: 'Optional Payment Instructions',
    paymentInstructionsPlaceholder:
      'e.g., Mention customer code in UPI remarks and share payment confirmation.',
    unsavedHint:
      'Save changes to update your QR code and monthly invoice PDFs.',
    allSavedHint: 'All UPI QR settings saved.',
    saveButton: 'Save UPI QR Settings',
    cardBadge: 'Scan & Pay · Fixed Shop QR',
    qrAlt: 'UPI QR code for {{name}}',
    previewStaleNotice:
      'Preview reflects last saved UPI settings. Save to update QR.',
    enterManuallyHint: 'Enter payable amount manually in any UPI app',
    downloadPng: 'Download PNG',
    copiedUpiId: 'Copied UPI ID',
    copyUpiId: 'Copy UPI ID',
    printQr: 'Print QR',
    noQrTitle: 'No functional QR generated',
    noQrFallbackHint:
      'Turn on Enable UPI QR with a valid shop UPI ID and save to generate your fixed Scan & Pay QR.',
  },
  whatsapp: {
    heading: 'WhatsApp Sharing & Message Templates',
    subtitle:
      'Configure manual WhatsApp message templates for bills, receipts, reminders, and advance updates. Messages always open in a preview before launching WhatsApp.',
    saveSuccess: 'WhatsApp sharing settings and message templates saved.',
    saveError: 'Unable to save WhatsApp template settings.',
    maxLengthError: 'Templates must be 1,000 characters or fewer.',
    unsafeHtmlError:
      'Templates cannot include HTML tags, angle brackets (< or >), or scripts.',
    unclosedBracesError:
      'Template contains unclosed {{token}} braces.',
    unsupportedPlaceholdersError: 'Unsupported placeholder(s): {{list}}',
    includeUpiTitle:
      'Include UPI Payment Instructions in Bills & Reminders',
    includeUpiActiveHint:
      'Appends {{upiId}} ({{payee}}) when net dues are positive.',
    includeUpiMissingHint:
      'Add a valid Shop UPI ID in Fixed Shop UPI QR settings above to include UPI payment details.',
    placeholdersTitle:
      'Supported Placeholders (click to insert into selected template)',
    defaultButton: 'Default',
    resetAllButton: 'Reset All Templates to Defaults',
    savingButton: 'Saving Templates...',
    saveButton: 'Save WhatsApp Templates',
    templates: {
      monthlyInvoice: {
        label: 'Monthly Invoice Bill',
        description:
          'Used when sharing an invoice PDF. Keeps original bill amount and current outstanding balance distinct.',
      },
      paymentReceipt: {
        label: 'Payment Receipt',
        description:
          'Used when sharing a posted payment receipt PDF with current balance & advance credit.',
      },
      refundReceipt: {
        label: 'Refund Receipt',
        description:
          'Used when sharing a posted customer refund receipt PDF.',
      },
      outstandingReminder: {
        label: 'Outstanding Payment Reminder',
        description:
          'Used when reminding customers who have an active net due balance.',
      },
      advanceBalance: {
        label: 'Advance Balance Notification',
        description:
          'Used when notifying customers who currently hold an unapplied advance balance.',
      },
      accountStatement: {
        label: 'Customer Account Statement',
        description:
          'Used when sharing a date-range account statement PDF along with period summary & closing balance.',
      },
    },
  },
  modules: {
    posNotEntitledTitle: 'Walk-in POS Platform Entitlement: {{status}}',
    posNotEntitledBody:
      'DailyDoodh Platform Admin must enable Walk-in POS for your shop before counter operations become active. You can review your entitlements on the Subscription & Plan page.',
    viewModuleAccessLink: 'View Subscription & Modules →',
  },
} as const;

export default settingsEn;
