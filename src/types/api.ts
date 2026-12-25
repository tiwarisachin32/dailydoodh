export type SupportedLocale = 'en-IN' | 'hi-IN' | 'te-IN';
export type UserRole =
  | 'SUPER_ADMIN'
  | 'SHOP_OWNER'
  | 'DELIVERY_EMPLOYEE'
  | 'CUSTOMER';
export type UserStatus = 'ACTIVE' | 'INACTIVE';
export type CustomerPortalAccessStatus =
  | 'NOT_ENABLED'
  | 'ACTIVATION_PENDING'
  | 'ACTIVE'
  | 'SUSPENDED';
export type ShopStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
export type SubscriptionStatus =
  | 'TRIAL'
  | 'ACTIVE'
  | 'GRACE_PERIOD'
  | 'EXPIRED'
  | 'SUSPENDED';

export interface AuthUser {
  _id: string;
  name: string;
  email?: string | null;
  mobile: string;
  role: UserRole;
  shopId: string | null;
  customerId?: string;
  customerCode?: string;
  portalAccessStatus?: CustomerPortalAccessStatus;
  status: UserStatus;
  preferredLocale?: SupportedLocale;
  mustChangePassword: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerPortalAccessSummary {
  customerId: string;
  customerCode: string;
  customerStatus: string;
  mobile: string;
  shopCode: string;
  shopName: string;
  portalFeatureEnabled: boolean;
  portalEligibleByModule: boolean;
  portalAccessStatus: CustomerPortalAccessStatus;
  mustChangePassword: boolean;
  enabledAt: string | null;
  activatedAt: string | null;
  lastLoginAt: string | null;
  suspendedAt: string | null;
  suspendedReason: string | null;
}

export interface CustomerPortalProfileResponse {
  customer: {
    _id: string;
    customerCode: string;
    fullName: string;
    mobile: string;
    whatsappNumber: string | null;
    email: string | null;
    addressLine1: string;
    addressLine2: string | null;
    flatNumber: string | null;
    buildingName: string | null;
    locality: string | null;
    landmark: string | null;
    city: string;
    state: string;
    postalCode: string | null;
    preferredShift: DeliveryShift;
    customerSince: string;
    status: CustomerStatus;
    portalAccessStatus: CustomerPortalAccessStatus;
    portalActivatedAt: string | null;
    portalLastLoginAt: string | null;
    preferredLocale: SupportedLocale;
  };
  shop: {
    _id: string;
    shopCode: string;
    shopName: string;
    mobile: string;
    whatsappNumber: string | null;
    email: string;
    address: string;
    locality: string | null;
    city: string;
    state: string;
    postalCode: string;
    businessOpeningTime: string | null;
    businessClosingTime: string | null;
    status: ShopStatus;
  };
  subscriptionState: {
    effectiveStatus: SubscriptionStatus;
    isReadOnly: boolean;
  };
  permissions: {
    canModifyOrders: boolean;
    canSubmitPayments: boolean;
    readOnlyHistoricalAccess: boolean;
  };
}

export type CustomerCalendarDisplayStatus =
  | 'DELIVERED'
  | 'COLLECTED'
  | 'PARTIALLY_FULFILLED'
  | 'PENDING'
  | 'SKIPPED'
  | 'CANCELLED'
  | 'VACATION'
  | 'HOLIDAY'
  | 'PLANNED_EXTRA'
  | 'SCHEDULED'
  | 'UNSCHEDULED';

export interface CustomerPortalCalendarLine {
  id: string;
  date: string;
  recordKind: 'ACTUAL' | 'PROJECTED';
  sourceType: 'RECURRING_SUBSCRIPTION' | 'EXTRA_ORDER' | 'EXTRA_REQUIREMENT';
  subscriptionCode: string | null;
  productId: string;
  productName: string;
  baseUnit: ProductBaseUnit;
  displayUnit: ProductDisplayUnit;
  deliveryShift: SubscriptionDeliveryShift;
  fulfilmentMode: 'HOME_DELIVERY' | 'STORE_PICKUP';
  status: CustomerCalendarDisplayStatus;
  rawStatus: string;
  scheduledQuantityBase: number;
  actualQuantityBase: number;
  extraQuantityBase: number;
  isQuantityOverride: boolean;
  isPlannedExtra: boolean;
  pricePaise: number | null;
  pricingQuantityBase: number | null;
  rateStatus: 'RESOLVED' | 'RATE_UNAVAILABLE';
  amountPaise: number | null;
  isActualAmount: boolean;
}

export interface CustomerPortalCalendarDay {
  date: string;
  weekday: string;
  isToday: boolean;
  isPast: boolean;
  isFuture: boolean;
  hasActualRecords: boolean;
  hasProjectedRecords: boolean;
  dayStatus: CustomerCalendarDisplayStatus;
  lines: CustomerPortalCalendarLine[];
}

export interface CustomerPortalFulfilledProductSummary {
  productId: string;
  productName: string;
  baseUnit: ProductBaseUnit;
  displayUnit: ProductDisplayUnit;
  deliveredQuantityBase: number;
  collectedQuantityBase: number;
  extraQuantityBase: number;
  totalFulfilledQuantityBase: number;
  fulfilledLinesCount: number;
  actualChargesPaise: number;
  missingRateCount: number;
}

export interface CustomerPortalUnitBreakdown {
  baseUnit: ProductBaseUnit;
  totalFulfilledQuantityBase: number;
  projectedRemainingQuantityBase: number;
}

export interface CustomerPortalCalendarSummary {
  fulfilledByProduct: CustomerPortalFulfilledProductSummary[];
  breakdownByUnit: CustomerPortalUnitBreakdown[];
  actualChargesPaise: number;
  projectedEstimatedPaise: number;
  deliveredDaysCount: number;
  collectedDaysCount: number;
  partiallyFulfilledDaysCount: number;
  pendingDaysCount: number;
  scheduledUpcomingDaysCount: number;
  skippedOrCancelledDaysCount: number;
  holidayOrVacationDaysCount: number;
  hasMissingRates: boolean;
  chargesLabel: 'PROVISIONAL_ACTUAL_NOT_FINAL_INVOICE';
}

export interface CustomerPortalSubscriptionSummary {
  _id: string;
  subscriptionCode: string;
  productId: string;
  productName: string;
  productCategory: string;
  baseUnit: ProductBaseUnit;
  displayUnit: ProductDisplayUnit;
  quantityBase: number;
  deliveryShift: SubscriptionDeliveryShift;
  fulfilmentMode: 'HOME_DELIVERY' | 'STORE_PICKUP' | 'HYBRID';
  hybridFulfilmentSchedule: {
    defaultMode: 'HOME_DELIVERY' | 'STORE_PICKUP';
    shiftDefaults?: Partial<
      Record<SubscriptionDeliveryShift, 'HOME_DELIVERY' | 'STORE_PICKUP'>
    >;
    weekdayModes?: Partial<Record<string, 'HOME_DELIVERY' | 'STORE_PICKUP'>>;
  } | null;
  frequency: SubscriptionFrequency;
  selectedWeekdays: WeekdayName[];
  intervalDays: number | null;
  recurrenceAnchorDate: string | null;
  pricingMode: SubscriptionPricingMode;
  effectivePricePaise: number | null;
  effectivePricingQuantityBase: number | null;
  effectivePriceFromDate: string | null;
  rateStatus: 'RESOLVED' | 'RATE_UNAVAILABLE';
  status: CustomerSubscriptionStatus;
  effectiveFromDate: string | null;
  effectiveToDateExclusive: string | null;
}

export interface CustomerPortalSafeHeader {
  _id: string;
  customerCode: string;
  fullName: string;
  preferredShift: DeliveryShift;
  customerSince: string;
  status: CustomerStatus;
  portalAccessStatus: CustomerPortalAccessStatus;
}

export interface CustomerPortalDashboardResponse {
  customer: CustomerPortalSafeHeader;
  shop: CustomerPortalProfileResponse['shop'];
  today: {
    date: string;
    weekday: string;
    dayStatus: CustomerCalendarDisplayStatus;
    lines: CustomerPortalCalendarLine[];
  };
  nextScheduledOccurrence: {
    date: string;
    weekday: string;
    lines: CustomerPortalCalendarLine[];
  } | null;
  currentMonth: {
    month: string;
    summary: CustomerPortalCalendarSummary;
  };
  activeSubscriptions: CustomerPortalSubscriptionSummary[];
  subscriptionCounts: {
    active: number;
    paused: number;
    stopped: number;
    total: number;
  };
  subscriptionState: CustomerPortalProfileResponse['subscriptionState'];
  permissions: CustomerPortalProfileResponse['permissions'];
}

export interface CustomerPortalSubscriptionsResponse {
  customer: CustomerPortalSafeHeader;
  shop: {
    _id: string;
    shopCode: string;
    shopName: string;
  };
  asOfDate: string;
  subscriptions: CustomerPortalSubscriptionSummary[];
  counts: {
    active: number;
    paused: number;
    stopped: number;
    total: number;
  };
  subscriptionState: CustomerPortalProfileResponse['subscriptionState'];
  permissions: CustomerPortalProfileResponse['permissions'];
}

export interface CustomerPortalCalendarResponse {
  customer: CustomerPortalSafeHeader;
  shop: {
    _id: string;
    shopCode: string;
    shopName: string;
  };
  month: string;
  daysInMonth: number;
  todayIst: string;
  minMonth: string;
  maxMonth: string;
  days: CustomerPortalCalendarDay[];
  summary: CustomerPortalCalendarSummary;
  subscriptionState: CustomerPortalProfileResponse['subscriptionState'];
  permissions: CustomerPortalProfileResponse['permissions'];
}

export type CustomerMilkRequestType =
  | 'SKIP_DELIVERY'
  | 'QUANTITY_OVERRIDE'
  | 'EXTRA_MILK'
  | 'VACATION'
  | 'VACATION_RESUME'
  | 'SUBSCRIPTION_CHANGE';

export type CustomerMilkRequestStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED'
  | 'CANCELLED'
  | 'APPLIED';

export interface CustomerRequestedSubscriptionChanges {
  quantityBase?: number | null;
  deliveryShift?: SubscriptionDeliveryShift | null;
  frequency?: SubscriptionFrequency | null;
  selectedWeekdays?: WeekdayName[];
  intervalDays?: number | null;
  status?: CustomerSubscriptionStatus | null;
}

export interface CustomerMilkRequestDto {
  _id: string;
  requestCode: string;
  requestType: CustomerMilkRequestType;
  status: CustomerMilkRequestStatus;
  customerSubscriptionId: string | null;
  productId: string | null;
  productName: string | null;
  baseUnit: ProductBaseUnit | null;
  displayUnit: ProductDisplayUnit | null;
  targetExceptionId: string | null;
  startDate: string;
  endDateInclusive: string;
  applicableShift: 'ALL_SHIFTS' | 'MORNING' | 'EVENING';
  currentQuantityBase: number | null;
  requestedQuantityBase: number | null;
  extraQuantityBase: number | null;
  requestedSubscriptionChanges: CustomerRequestedSubscriptionChanges | null;
  estimatedUnitPricePaise: number | null;
  estimatedPricingQuantityBase: number | null;
  estimatedAmountPaise: number | null;
  estimatedDeltaAmountPaise: number | null;
  reason: string | null;
  rejectionReason: string | null;
  approvalSource?: CustomerRequestApprovalSource | null;
  policyRuleKey?: CustomerRequestPolicyRuleKey | null;
  cutoffDeadlineAt?: string | null;
  isLateRequest?: boolean;
  ownerOverrideLate?: boolean;
  appliedEntityType?: 'CustomerDeliveryException' | 'CustomerSubscription' | null;
  applicationError?: string | null;
  submittedAt: string;
  cancelledAt: string | null;
  reviewedAt: string | null;
  appliedAt: string | null;
}

export type CustomerRequestApprovalMode = 'AUTO_BEFORE_CUTOFF' | 'MANUAL';
export type CustomerRequestApprovalSource = 'MANUAL' | 'AUTO_POLICY';
export type CustomerRequestPolicyRuleKey =
  | 'SKIP_DELIVERY'
  | 'TEMP_QTY_DECREASE'
  | 'TEMP_QTY_INCREASE'
  | 'EXTRA_MILK'
  | 'VACATION'
  | 'VACATION_RESUME'
  | 'SUBSCRIPTION_CHANGE'
  | 'FULFILMENT_CHANGE';

export interface ShopShiftCutoffRule {
  daysBefore: number;
  timeHhMm: string;
}

export interface ShopCustomerRequestPolicy {
  policyEnabled: boolean;
  approvalModes: Record<CustomerRequestPolicyRuleKey, CustomerRequestApprovalMode>;
  morningCutoff: ShopShiftCutoffRule;
  eveningCutoff: ShopShiftCutoffRule;
  applyToPickupSchedules: boolean;
  allowOwnerLateApproval: boolean;
  activatedAt: string | null;
  updatedAt: string | null;
}

export interface UpdateShopCustomerRequestPolicyPayload {
  policyEnabled: boolean;
  approvalModes: Record<CustomerRequestPolicyRuleKey, CustomerRequestApprovalMode>;
  morningCutoff: ShopShiftCutoffRule;
  eveningCutoff: ShopShiftCutoffRule;
  applyToPickupSchedules: boolean;
  allowOwnerLateApproval: boolean;
}

export interface ShopCustomerRequestItem extends CustomerMilkRequestDto {
  customerId: string;
  customerName: string;
  customerCode: string;
  customerMobile: string;
  customerStatus: string;
  appliedEntityId: string | null;
  applicationAttempts: number;
}

export interface ShopCustomerRequestsListResponse {
  items: ShopCustomerRequestItem[];
  counts: {
    pending: number;
    approved: number;
    rejected: number;
    cancelled: number;
    applied: number;
    total: number;
  };
  policy: ShopCustomerRequestPolicy;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ShopCustomerRequestPolicyResponse {
  policy: ShopCustomerRequestPolicy;
  recommendedDefaults: {
    approvalModes: Record<CustomerRequestPolicyRuleKey, CustomerRequestApprovalMode>;
    morningCutoff: ShopShiftCutoffRule;
    eveningCutoff: ShopShiftCutoffRule;
    applyToPickupSchedules: boolean;
    allowOwnerLateApproval: boolean;
  };
}

export interface CustomerMilkRequestListResponse {
  requests: CustomerMilkRequestDto[];
  counts: {
    pending: number;
    approved: number;
    rejected: number;
    cancelled: number;
    applied: number;
    total: number;
  };
  canSubmitRequests: boolean;
  subscriptionState: {
    effectiveStatus: string;
    isReadOnly: boolean;
  };
}

export interface CustomerMilkRequestSubscriptionOption {
  _id: string;
  subscriptionCode: string;
  productId: string;
  productName: string;
  baseUnit: ProductBaseUnit;
  displayUnit: ProductDisplayUnit;
  minimumQuantityBase: number;
  quantityStepBase: number;
  quantityBase: number;
  deliveryShift: SubscriptionDeliveryShift;
  fulfilmentMode: 'HOME_DELIVERY' | 'STORE_PICKUP' | 'HYBRID';
  frequency: SubscriptionFrequency;
  selectedWeekdays: WeekdayName[];
  intervalDays: number | null;
  status: CustomerSubscriptionStatus;
  effectivePricePaise: number | null;
  effectivePricingQuantityBase: number | null;
}

export interface CustomerMilkRequestExtraProductOption {
  _id: string;
  name: string;
  category: ProductCategory;
  baseUnit: ProductBaseUnit;
  displayUnit: ProductDisplayUnit;
  minimumQuantityBase: number;
  quantityStepBase: number;
  effectivePricePaise: number | null;
  effectivePricingQuantityBase: number | null;
}

export interface CustomerMilkRequestActiveVacation {
  _id: string;
  startDate: string;
  endDateInclusive: string;
  applicableShift: 'ALL_SHIFTS' | 'MORNING' | 'EVENING';
}

export interface CustomerMilkRequestOptionsResponse {
  todayIst: string;
  maxDateIst: string;
  canSubmitRequests: boolean;
  customerStatus: CustomerStatus;
  subscriptionState: {
    effectiveStatus: string;
    isReadOnly: boolean;
  };
  subscriptions: CustomerMilkRequestSubscriptionOption[];
  extraProducts: CustomerMilkRequestExtraProductOption[];
  activeVacations: CustomerMilkRequestActiveVacation[];
}

export interface CustomerMilkRequestSubmitPayload {
  requestType: CustomerMilkRequestType;
  customerSubscriptionId?: string | null;
  productId?: string | null;
  targetExceptionId?: string | null;
  startDate: string;
  endDateInclusive?: string | null;
  applicableShift?: 'ALL_SHIFTS' | 'MORNING' | 'EVENING';
  requestedQuantityBase?: number | null;
  extraQuantityBase?: number | null;
  requestedSubscriptionChanges?: CustomerRequestedSubscriptionChanges | null;
  reason?: string | null;
  idempotencyKey?: string | null;
}

export interface CustomerMilkRequestPreviewResponse {
  preview: {
    requestType: CustomerMilkRequestType;
    customerSubscriptionId: string | null;
    productId: string | null;
    productName: string | null;
    baseUnit: ProductBaseUnit | null;
    displayUnit: ProductDisplayUnit | null;
    startDate: string;
    endDateInclusive: string;
    applicableShift: 'ALL_SHIFTS' | 'MORNING' | 'EVENING';
    currentQuantityBase: number | null;
    requestedQuantityBase: number | null;
    extraQuantityBase: number | null;
    requestedSubscriptionChanges: CustomerRequestedSubscriptionChanges | null;
    estimatedUnitPricePaise: number | null;
    estimatedPricingQuantityBase: number | null;
    estimatedAmountPaise: number | null;
    estimatedDeltaAmountPaise: number | null;
    reason: string | null;
    requiresShopApproval: boolean;
    policyRuleKey?: CustomerRequestPolicyRuleKey;
    approvalMode?: CustomerRequestApprovalMode;
    cutoffDeadlineAt?: string;
    isLateRequest?: boolean;
    willAutoApprove?: boolean;
  };
}

export interface ShopSummary {
  _id: string;
  shopCode: string;
  shopName: string;
  status: ShopStatus;
  timezone: string;
  currency: string;
  billingCycle: string;
}

export interface ShopRecord {
  _id: string;
  shopCode: string;
  shopName: string;
  ownerName: string;
  mobile: string;
  whatsappNumber?: string | null;
  email: string;
  address: string;
  locality?: string | null;
  city: string;
  state: string;
  postalCode: string;
  logoUrl?: string | null;
  upiId?: string | null;
  upiDisplayName?: string | null;
  businessOpeningTime?: string | null;
  businessClosingTime?: string | null;
  morningDeliveryEnabled: boolean;
  eveningDeliveryEnabled: boolean;
  morningDeliveryStartTime?: string | null;
  eveningDeliveryStartTime?: string | null;
  defaultDeliveryInstructions?: string | null;
  invoicePrefix?: string;
  paymentReceiptPrefix?: string;
  expensePrefix?: string;
  defaultInvoiceDueDays?: number;
  defaultPaymentAllocationStrategy?: 'OLDEST_DUE_FIRST' | 'MANUAL';
  allowEmployeePaymentCollection?: boolean;
  showPreviousBalanceOnInvoice?: boolean;
  showPaymentInstructionsOnInvoice?: boolean;
  bankPaymentInstructions?: string | null;
  invoiceFooterNote?: string | null;
  documentBranding?: {
    displayName?: string | null;
    tagline?: string | null;
    businessAddress?: string | null;
    contactMobile?: string | null;
    logoAssetId?: string | null;
    primaryColor?: string | null;
    accentColor?: string | null;
    termsAndConditions?: string | null;
    showLogo?: boolean;
    showCustomerMobileAndAddress?: boolean;
    showDeliverySummary?: boolean;
    showPoweredByDailyDoodh?: boolean;
  };
  currency: string;
  timezone: string;
  billingCycle: string;
  onboarding?: {
    currentStep?: number;
    profileConfirmedAt?: string | null;
    subscriptionReviewedAt?: string | null;
    skippedSteps?: string[];
    dismissedAt?: string | null;
    completedAt?: string | null;
    lastSavedAt?: string | null;
  };
  status: ShopStatus;
  posSettings?: ShopPosSettings;
  activatedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ShopPosSettings {
  enabled: boolean;
  allowDiscounts: boolean;
  maxDiscountPercent: number;
  allowRegisteredCustomerAssociation: boolean;
  allowWalkInCredit: boolean;
  defaultReceiptPrefix: string;
  posNotes?: string | null;
}

export interface DocumentSettingsRecord {
  displayName: string;
  displayNameOverride: string | null;
  shopName: string;
  tagline: string | null;
  businessAddress: string;
  businessAddressOverride: string | null;
  defaultBusinessAddress: string;
  contactMobile: string | null;
  contactMobileOverride: string | null;
  defaultContactMobile: string | null;
  whatsappNumber: string | null;
  primaryColor: string;
  accentColor: string;
  invoiceFooterNote: string | null;
  termsAndConditions: string | null;
  logoAssetId: string | null;
  logoUrl: string | null;
  hasLogo: boolean;
  logoMeta: {
    id: string;
    mimeType: 'image/png' | 'image/jpeg';
    width: number;
    height: number;
    byteSize: number;
  } | null;
  showLogo: boolean;
  showCustomerMobileAndAddress: boolean;
  showDeliverySummary: boolean;
  showPoweredByDailyDoodh: boolean;
  showPreviousBalanceOnInvoice: boolean;
  showPaymentInstructionsOnInvoice: boolean;
  enableUpiQr: boolean;
  upiId: string | null;
  upiDisplayName: string | null;
  effectiveUpiPayeeName: string;
  showUpiQrOnInvoices: boolean;
  bankPaymentInstructions: string | null;
  isUpiConfigValid: boolean;
  upiValidationError: string | null;
  upiPaymentUri: string | null;
  upiQrDataUrl: string | null;
  upiOwnershipDisclaimer: string;
  whatsappSharing?: {
    includeUpiPaymentInstructions: boolean;
    templates: {
      monthlyInvoice: string;
      paymentReceipt: string;
      refundReceipt: string;
      outstandingReminder: string;
      advanceBalance: string;
      accountStatement?: string;
    };
    defaultTemplates: {
      monthlyInvoice: string;
      paymentReceipt: string;
      refundReceipt: string;
      outstandingReminder: string;
      advanceBalance: string;
      accountStatement?: string;
    };
    supportedPlaceholders: string[];
  };
  initials: string;
  defaults: {
    primaryColor: string;
    accentColor: string;
  };
}

export interface UpdateDocumentSettingsPayload {
  displayName?: string | null;
  tagline?: string | null;
  businessAddress?: string | null;
  contactMobile?: string | null;
  whatsappNumber?: string | null;
  primaryColor?: string;
  accentColor?: string;
  invoiceFooterNote?: string | null;
  termsAndConditions?: string | null;
  showLogo?: boolean;
  showCustomerMobileAndAddress?: boolean;
  showDeliverySummary?: boolean;
  showPoweredByDailyDoodh?: boolean;
  showPreviousBalanceOnInvoice?: boolean;
  showPaymentInstructionsOnInvoice?: boolean;
  enableUpiQr?: boolean;
  upiId?: string | null;
  upiDisplayName?: string | null;
  showUpiQrOnInvoices?: boolean;
  bankPaymentInstructions?: string | null;
  whatsappIncludeUpiInstructions?: boolean;
  whatsappTemplates?: {
    monthlyInvoice?: string | null;
    paymentReceipt?: string | null;
    refundReceipt?: string | null;
    outstandingReminder?: string | null;
    advanceBalance?: string | null;
    accountStatement?: string | null;
  };
  resetToDefaults?: boolean;
}

export type SaasPaymentStatus =
  | 'PENDING_VERIFICATION'
  | 'VERIFIED'
  | 'REJECTED';

export type SaasPaymentRequestType =
  | 'NEW_PAID'
  | 'RENEWAL'
  | 'UPGRADE'
  | 'DOWNGRADE';

export type PlatformModule = 'DELIVERY' | 'PICKUP' | 'POS';

export type ModuleEntitlementStatus = 'ACTIVE' | 'REVOKED';

export type ModuleEntitlementSource =
  | 'PLAN_INCLUDED'
  | 'PLATFORM_GRANTED'
  | 'COMPLIMENTARY'
  | 'LEGACY_DEFAULT';

export type StoredModuleEntitlementSource = Exclude<
  ModuleEntitlementSource,
  'LEGACY_DEFAULT'
>;

export type ModuleRuntimeStatus =
  | 'ACTIVE'
  | 'UPCOMING'
  | 'EXPIRED'
  | 'REVOKED'
  | 'NOT_ENTITLED';

export type ModuleBlockingLayer =
  | 'NONE'
  | 'PLATFORM_NOT_ENTITLED'
  | 'MODULE_EXPIRED'
  | 'MODULE_UPCOMING'
  | 'MODULE_REVOKED'
  | 'GLOBAL_ROLLOUT_DISABLED'
  | 'SUBSCRIPTION_READ_ONLY'
  | 'SHOP_SETTING_DISABLED';

export interface ShopModuleGrantInput {
  module: PlatformModule;
  status?: ModuleEntitlementStatus;
  source?: StoredModuleEntitlementSource;
  effectiveFrom?: string;
  expiresAt?: string | null;
  isComplimentary?: boolean;
  reason?: string | null;
}

export interface SerializedModuleEntitlementRecord {
  module: PlatformModule;
  status: ModuleEntitlementStatus;
  source: ModuleEntitlementSource;
  effectiveFrom: string;
  expiresAt: string | null;
  isComplimentary: boolean;
  reason: string | null;
  grantedAt: string | null;
  revokedAt: string | null;
  revocationReason: string | null;
}

export interface ResolvedSingleModuleState {
  module: PlatformModule;
  entitled: boolean;
  entitlementStatus: ModuleRuntimeStatus;
  source: ModuleEntitlementSource | null;
  isComplimentary: boolean;
  effectiveFrom: string | null;
  expiresAt: string | null;
  reason: string | null;
  upcomingEntitlement: {
    source: ModuleEntitlementSource;
    effectiveFrom: string;
    expiresAt: string | null;
    isComplimentary: boolean;
    reason: string | null;
  } | null;
  globalFlagEnabled: boolean;
  subscriptionWritable: boolean;
  shopEnabled: boolean;
  operationalEnabled: boolean;
  activeForOperations: boolean;
  blockingLayer: ModuleBlockingLayer;
  blockingReason: string | null;
  hasHistoricalAccess: boolean;
}

export interface ResolvedShopModuleEntitlements {
  isLegacyDefault: boolean;
  evaluatedAt: string;
  activeModules: PlatformModule[];
  upcomingModules: PlatformModule[];
  expiredModules: PlatformModule[];
  revokedModules: PlatformModule[];
  canUseHomeDelivery: boolean;
  canUseStorePickup: boolean;
  canUseHybrid: boolean;
  canUsePos: boolean;
  canMutateDelivery: boolean;
  canMutatePickup: boolean;
  canMutatePos: boolean;
  modules: Record<PlatformModule, ResolvedSingleModuleState>;
  rawEntitlements: SerializedModuleEntitlementRecord[];
}

export interface ModuleObligationsReport {
  checkedModules: PlatformModule[];
  hasBlockingObligations: boolean;
  requiresConfirmation: boolean;
  delivery: {
    activeOrPausedSubscriptionsCount: number;
    hybridSubscriptionsCount: number;
    pendingDeliveryItemsCount: number;
    scheduledOverridesCount: number;
  };
  pickup: {
    activeOrPausedSubscriptionsCount: number;
    hybridSubscriptionsCount: number;
    pendingPickupItemsCount: number;
    scheduledOverridesCount: number;
  };
  pos: {
    shopPosEnabled: boolean;
    activePosOnlyProductsCount: number;
    activePosEmployeesCount: number;
  };
  sampleCustomers: Array<{
    customerId: string;
    subscriptionId?: string;
    subscriptionCode?: string;
    fulfilmentMode?: string;
    obligationType: string;
  }>;
  warnings: string[];
  financeContinuityNotice: string;
}

export type SubscriptionDiscountType = 'NONE' | 'FIXED_PAISE' | 'PERCENT';

export interface PlanModulePricing {
  DELIVERY: number | null;
  PICKUP: number | null;
  POS: number | null;
}

export interface PlanBundleDiscount {
  combinationKey: string;
  modules: PlatformModule[];
  discountType: Exclude<SubscriptionDiscountType, 'NONE'>;
  discountValue: number;
  label?: string | null;
  isActive: boolean;
}

export interface PlanPricingRevision {
  version: number;
  effectiveFrom: string;
  monthlyPricePaise: number;
  modulePricing?: PlanModulePricing;
  bundleDiscounts?: PlanBundleDiscount[];
  notes?: string | null;
  updatedAt: string;
}

export interface ResolvedPlanPricingSchedule {
  pricingVersion: number;
  effectiveFrom: string | null;
  monthlyPricePaise: number;
  modulePricing: PlanModulePricing;
  bundleDiscounts: PlanBundleDiscount[];
  upcomingRevision: {
    version: number;
    effectiveFrom: string;
    monthlyPricePaise: number;
    modulePricing: PlanModulePricing;
    bundleDiscounts: PlanBundleDiscount[];
    notes: string | null;
  } | null;
}

export interface ModuleChargeLine {
  module: PlatformModule;
  basePricePaise: number;
  chargedPaise: number;
  isComplimentary: boolean;
  reason: string | null;
  isPlanIncluded?: boolean;
  configured?: boolean;
  rateSource?:
    | 'MODULE_CONFIGURED'
    | 'PLAN_BASE_FALLBACK'
    | 'PLAN_INCLUDED'
    | 'UNCONFIGURED';
}

export interface MidCycleUpgradeInfo {
  isMidCycle: boolean;
  currentPeriodEnd: string | null;
  prorationSupportedInCurrentPhase: false;
  prorationDeferredToPhase8142C: true;
  creditPaise: 0;
  note: string;
}

export interface SubscriptionQuotation {
  planId: string;
  planCode: string;
  planName: string;
  maxCustomers: number;
  maxEmployees: number;
  pricingVersion: number;
  pricingEffectiveFrom: string | null;
  selectedModules: PlatformModule[];
  combinationKey: string;
  complimentaryModules: PlatformModule[];
  unconfiguredModules: PlatformModule[];
  isSelfServePurchasable: boolean;
  moduleCharges: ModuleChargeLine[];
  grossMonthlyPaise: number;
  discountType: SubscriptionDiscountType;
  discountValue: number;
  discountPaise: number;
  discountLabel: string | null;
  listMonthlyPaise: number;
  netMonthlyPaise: number;
  contractedMonthlyPaise: number | null;
  isLegacyRatePreserved: boolean;
  billingMonths: number;
  totalPayablePaise: number;
  requestType: SaasPaymentRequestType;
  effectiveDate: string;
  nextRenewalDate: string;
  quotedAt: string;
  quoteExpiresAt: string;
  quotationSignature: string;
  quotationToken: string;
  midCycleUpgrade: MidCycleUpgradeInfo;
  upcomingRevision: ResolvedPlanPricingSchedule['upcomingRevision'];
}

export interface ShopSubscriptionPricingSnapshot {
  pricingVersion: number;
  pricingEffectiveFrom: string | null;
  selectedModules: PlatformModule[];
  complimentaryModules: PlatformModule[];
  moduleCharges: ModuleChargeLine[];
  grossMonthlyPaise: number;
  discountType: SubscriptionDiscountType;
  discountValue: number;
  discountPaise: number;
  discountLabel: string | null;
  netMonthlyPaise: number;
  isLegacyRatePreserved: boolean;
  contractedAt: string;
}

export interface PlanRecord {
  _id: string;
  planCode: string;
  name: string;
  description?: string;
  monthlyPricePaise: number;
  maxCustomers: number;
  maxEmployees: number;
  features: string[];
  includedModules?: PlatformModule[];
  availableModules?: PlatformModule[];
  modulePricing?: PlanModulePricing;
  bundleDiscounts?: PlanBundleDiscount[];
  pricingEffectiveFrom?: string | null;
  pricingVersion?: number;
  pricingRevisions?: PlanPricingRevision[];
  pricingSchedule?: ResolvedPlanPricingSchedule;
  isActive: boolean;
  sortOrder: number;
  subscriberCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface ShopPlanOption extends PlanRecord {
  effectiveMonthlyPricePaise: number;
  isLegacyRatePreserved?: boolean;
  requestType: SaasPaymentRequestType;
  isCurrentPlan: boolean;
  wouldExceedCustomers: boolean;
  wouldExceedEmployees: boolean;
}

export interface PlatformUpiDetails {
  enabled: boolean;
  isConfigured: boolean;
  upiId: string | null;
  payeeName: string;
  instructions: string;
  upiPaymentUri: string | null;
  qrDataUrl: string | null;
}

export interface SaaSSubscriptionPaymentRecord {
  _id: string;
  shopId: string | { _id: string; shopCode: string; shopName: string; ownerName?: string; mobile?: string; status?: ShopStatus };
  subscriptionId: string;
  planId: string | { _id: string; planCode: string; name: string; monthlyPricePaise?: number };
  planCodeSnapshot: string;
  planNameSnapshot: string;
  billingMonths: number;
  monthlyPriceSnapshotPaise: number;
  amountPaise: number;
  customerLimitSnapshot: number;
  employeeLimitSnapshot: number;
  requestType: SaasPaymentRequestType;
  paymentMethod: 'UPI';
  utrReference: string;
  paidDate?: string | null;
  notes?: string | null;
  status: SaasPaymentStatus;
  submittedByUserId: string | { _id: string; name?: string; mobile?: string; email?: string };
  submittedAt: string;
  verifiedByUserId?: string | { _id: string; name?: string; email?: string } | null;
  verifiedAt?: string | null;
  verificationNotes?: string | null;
  rejectionReason?: string | null;
  appliedPeriodStart?: string | null;
  appliedPeriodEnd?: string | null;
  platformUpiIdSnapshot?: string | null;
  selectedModules?: PlatformModule[];
  pricingQuoteSnapshot?: {
    quotationSignature: string;
    pricingVersion: number;
    quotedAt: string;
    quoteExpiresAt: string;
    effectiveDate: string;
    nextRenewalDate: string;
    isLegacyRatePreserved: boolean;
    complimentaryModules: PlatformModule[];
    moduleCharges: ModuleChargeLine[];
    grossMonthlyPaise: number;
    discountType: SubscriptionDiscountType;
    discountValue: number;
    discountPaise: number;
    discountLabel: string | null;
    listMonthlyPaise: number;
    netMonthlyPaise: number;
    totalPayablePaise: number;
  } | null;
  createdAt: string;
}

export interface ShopSubscriptionHistoryRecord {
  _id: string;
  shopId: string;
  subscriptionId: string;
  eventType: string;
  actorUserId?: string | null;
  actorRole?: string | null;
  previousStatus?: string | null;
  newStatus?: string | null;
  previousPlanId?: string | null;
  newPlanId?: string | null;
  planCodeSnapshot: string;
  planNameSnapshot: string;
  monthlyPriceSnapshotPaise: number;
  customerLimitSnapshot: number;
  employeeLimitSnapshot: number;
  periodStart?: string | null;
  periodEnd?: string | null;
  gracePeriodEndsAt?: string | null;
  paymentId?: string | null;
  amountPaise?: number | null;
  reason?: string | null;
  affectedModules?: PlatformModule[];
  moduleChangesSummary?: {
    previousActiveModules?: PlatformModule[];
    newActiveModules?: PlatformModule[];
    upcomingModules?: PlatformModule[];
    restrictedModules?: PlatformModule[];
    confirmedUnresolvedObligations?: boolean;
    obligationsDetected?: boolean;
  } | null;
  pricingSnapshotSummary?: {
    pricingVersion: number;
    selectedModules: PlatformModule[];
    complimentaryModules: PlatformModule[];
    grossMonthlyPaise: number;
    discountPaise: number;
    netMonthlyPaise: number;
    discountLabel?: string | null;
    isLegacyRatePreserved: boolean;
  } | null;
  createdAt: string;
}

export interface AdminSubscriptionRevenueSummary {
  verifiedRevenueTotalPaise: number;
  verifiedRevenueThisMonthPaise: number;
  verifiedPaymentCount: number;
  pendingVerificationCount: number;
  pendingVerificationAmountPaise: number;
  projectedActiveMonthlyRevenuePaise: number;
}

export interface DerivedSubscriptionState {
  effectiveStatus: SubscriptionStatus;
  storedStatus: SubscriptionStatus;
  isReadOnly: boolean;
  canMutateBusinessData: boolean;
  canAccessBillingAndRenewal: boolean;
  renewalRequired: boolean;
  daysRemaining: number;
  trialDaysRemaining: number;
  graceDaysRemaining: number;
  activeEndDate: string | null;
  gracePeriodEndsAt: string | null;
  reason: string;
}

export interface ShopSubscriptionRecord {
  _id: string;
  shopId: string | ShopRecord;
  planId: string | PlanRecord;
  status: SubscriptionStatus;
  trialStartedAt: string | null;
  trialEndsAt: string | null;
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
  gracePeriodEndsAt: string | null;
  nextRenewalAt: string | null;
  customerLimitSnapshot: number;
  employeeLimitSnapshot: number;
  monthlyPriceSnapshotPaise: number;
  moduleEntitlements?: SerializedModuleEntitlementRecord[];
  pricingSnapshot?: ShopSubscriptionPricingSnapshot | null;
  createdAt: string;
  updatedAt: string;
}

export interface PlatformSettingsRecord {
  _id: string;
  applicationName: string;
  trialDurationMonths: number;
  gracePeriodDays: number;
  defaultCurrency: string;
  defaultTimezone: string;
  supportEmail: string;
  supportMobile: string;
  platformUpiEnabled?: boolean;
  platformUpiId?: string | null;
  platformUpiPayeeName?: string;
  platformPaymentInstructions?: string;
  maintenanceMode: boolean;
  storageQuotaMb?: number;
  updatedAt: string;
}

export interface AuditLogRecord {
  _id: string;
  shopId: string | null;
  actorUserId: string;
  action: string;
  entityType: string;
  entityId: string;
  safeMetadata: Record<string, unknown>;
  createdAt: string;
}

export interface ShopUsageSummary {
  customerLimit: number;
  employeeLimit: number;
  activeOrPausedCustomers: number;
  activeEmployees: number;
  remainingCustomerSlots: number;
  remainingEmployeeSlots: number;
  isOverCustomerLimit?: boolean;
  isOverEmployeeLimit?: boolean;
}

export interface HealthResponse {
  service: string;
  status: string;
  timestamp: string;
  database: {
    state: 'unconfigured' | 'connecting' | 'connected' | 'disconnected' | 'error';
    configured: boolean;
    dbName: string;
    transactionsSupported?: boolean;
  };
  features?: {
    customerPortalEnabled?: boolean;
    nativeMobileAuthEnabled?: boolean;
    inAppNotificationsEnabled?: boolean;
    pushNotificationsEnabled?: boolean;
    pushConfigured?: boolean;
  };
}

// Phase 2 Types
export type DeliveryShift = 'MORNING' | 'EVENING' | 'BOTH';
export type CustomerStatus = 'ACTIVE' | 'PAUSED' | 'INACTIVE';
export type OpeningBalanceType = 'NONE' | 'DUE' | 'ADVANCE';
export type RouteStatus = 'ACTIVE' | 'INACTIVE';
export type EmployeeProfileStatus = 'ACTIVE' | 'INACTIVE';
export type EmployeeResponsibilityMode =
  | 'HOME_DELIVERY_ONLY'
  | 'STORE_PICKUP_ONLY'
  | 'POS_ONLY'
  | 'HOME_DELIVERY_AND_STORE_PICKUP'
  | 'HOME_DELIVERY_AND_POS'
  | 'STORE_PICKUP_AND_POS'
  | 'ALL_OPERATIONS';

export interface EmployeePermissions {
  canHandleHomeDelivery: boolean;
  canViewAssignedCustomers: boolean;
  canMarkDelivery: boolean;
  canUpdateDeliveredQuantity: boolean;
  canRecordCustomerCancellation: boolean;
  canCollectPayment: boolean;
  canViewAssignedCustomerBalance: boolean;
  canAddExtraDeliveryItems: boolean;
  canUndoOwnDelivery: boolean;
  canBulkMarkDelivery: boolean;
  canHandleStorePickup: boolean;
  canViewPickupQueue: boolean;
  canConfirmStorePickup: boolean;
  canAdjustPickupQuantity: boolean;
  canAddExtraPickupItems: boolean;
  canMarkPickupNotCollected: boolean;
  canHandlePosSales: boolean;
  canViewPosCatalog: boolean;
  canCreatePosSale: boolean;
  canApplyPosDiscount: boolean;
  canCancelPosSale: boolean;
  canRefundPosSale: boolean;
  canAccessPosReceipts: boolean;
}

export interface StorePickupPermissions {
  canHandleStorePickup: boolean;
  canViewPickupQueue: boolean;
  canConfirmStorePickup: boolean;
  canAdjustPickupQuantity: boolean;
  canAddExtraPickupItems: boolean;
  canMarkPickupNotCollected: boolean;
}

export interface EmployeePickupCapabilitiesResponse {
  shopId: string;
  employeeProfileId: string;
  employeeCode: string;
  employeeName: string;
  operationalResponsibility: EmployeeResponsibilityMode;
  permissions: StorePickupPermissions;
  operationsAvailable: boolean;
  invoiceLockEnforced: boolean;
  auditActions: string[];
  pickupModuleStatus: string;
}

export interface DeliveryRouteSummary {
  _id: string;
  routeCode: string;
  routeName: string;
  locality: string;
  status: RouteStatus;
}

export interface EmployeeProfileRecord {
  _id: string;
  shopId: string;
  userId: string;
  employeeCode: string;
  fullName: string;
  mobile: string;
  email?: string | null;
  whatsappNumber?: string | null;
  address?: string | null;
  locality?: string | null;
  joiningDate: string;
  employmentEndDate?: string | null;
  preferredShift: DeliveryShift;
  assignedRouteIds: string[];
  permissions: EmployeePermissions;
  operationalResponsibility?: EmployeeResponsibilityMode;
  notes?: string | null;
  status: EmployeeProfileStatus;
  deactivatedAt?: string | null;
  deactivationReason?: string | null;
  reactivatedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  assignedCustomerCounts?: { active: number; paused: number; total: number };
  assignedRoutes?: DeliveryRouteSummary[];
}

export interface DeliveryRouteRecord {
  _id: string;
  shopId: string;
  routeCode: string;
  routeName: string;
  locality: string;
  description?: string | null;
  assignedEmployeeId?: string | null;
  status: RouteStatus;
  createdAt: string;
  updatedAt: string;
  assignedEmployee?: {
    _id: string;
    employeeCode: string;
    fullName: string;
    status: EmployeeProfileStatus;
  } | null;
  assignedCustomersCount?: number;
}

export interface CustomerRecord {
  _id: string;
  shopId: string;
  customerCode: string;
  fullName: string;
  mobile: string;
  whatsappNumber?: string | null;
  alternateMobile?: string | null;
  email?: string | null;
  addressLine1: string;
  addressLine2?: string | null;
  flatNumber?: string | null;
  buildingName?: string | null;
  locality?: string | null;
  landmark?: string | null;
  city: string;
  state: string;
  postalCode?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  assignedEmployeeId?: string | null;
  routeId?: string | null;
  deliverySequence?: number | null;
  preferredShift: DeliveryShift;
  deliveryInstructions?: string | null;
  customerSince: string;
  openingBalancePaise: number;
  openingBalanceType: OpeningBalanceType;
  openingBalanceAsOfDate?: string | null;
  openingBalanceNotes?: string | null;
  openingBalanceConsumed: boolean;
  status: CustomerStatus;
  pausedAt?: string | null;
  pauseReason?: string | null;
  deactivatedAt?: string | null;
  deactivationReason?: string | null;
  reactivatedAt?: string | null;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
  assignedEmployee?: {
    _id: string;
    employeeCode: string;
    fullName: string;
    mobile?: string;
    status: EmployeeProfileStatus;
  } | null;
  route?: DeliveryRouteSummary | null;
}

export interface CustomerStatusHistoryRecord {
  _id: string;
  customerId: string;
  previousStatus: CustomerStatus | null;
  newStatus: CustomerStatus;
  reason?: string | null;
  effectiveDate: string;
  changedBy: string;
  changedAt: string;
  createdAt: string;
}

export interface CustomerAssignmentHistoryRecord {
  _id: string;
  customerId: string;
  previousEmployee?: { _id: string; employeeCode: string; fullName: string } | null;
  newEmployee?: { _id: string; employeeCode: string; fullName: string } | null;
  previousRoute?: { _id: string; routeCode: string; routeName: string } | null;
  newRoute?: { _id: string; routeCode: string; routeName: string } | null;
  reason?: string | null;
  effectiveDate: string;
  createdAt: string;
}

export interface OpeningBalanceHistoryRecord {
  _id: string;
  customerId: string;
  previousType: OpeningBalanceType | null;
  newType: OpeningBalanceType;
  previousAmountPaise: number;
  newAmountPaise: number;
  effectiveDate: string;
  notes?: string | null;
  changedAt: string;
  createdAt: string;
}

export type OnboardingShiftSelection = 'MORNING' | 'EVENING' | 'BOTH';

export interface OnboardingSubscriptionItemPayload {
  productId: string;
  quantityBase: number;
  frequency?: SubscriptionFrequency;
  selectedWeekdays?: WeekdayName[];
  intervalDays?: number | null;
  recurrenceAnchorDate?: string;
  shift?: OnboardingShiftSelection;
  deliveryShift?: SubscriptionDeliveryShift;
  fulfilmentMode?: SubscriptionFulfilmentMode;
  hybridFulfilmentSchedule?: HybridFulfilmentSchedule | null;
  pricingMode?: SubscriptionPricingMode;
  fixedPricePaise?: number | null;
  startDate?: string;
  endDateExclusive?: string | null;
  notes?: string | null;
  changeReason?: string;
}

export interface OnboardCustomerPayload {
  idempotencyKey?: string;
  fullName: string;
  mobile: string;
  whatsappNumber?: string | null;
  alternateMobile?: string | null;
  email?: string | null;
  addressLine1: string;
  addressLine2?: string | null;
  flatNumber?: string | null;
  buildingName?: string | null;
  locality?: string | null;
  landmark?: string | null;
  city?: string | null;
  state?: string | null;
  postalCode?: string | null;
  assignedEmployeeId?: string | null;
  routeId?: string | null;
  deliverySequence?: number | null;
  preferredShift?: DeliveryShift;
  deliveryInstructions?: string | null;
  customerSince?: string;
  openingBalancePaise?: number;
  openingBalanceType?: OpeningBalanceType;
  openingBalanceAsOfDate?: string | null;
  openingBalanceNotes?: string | null;
  notes?: string | null;
  allowSharedMobile?: boolean;
  subscription?: OnboardingSubscriptionItemPayload | null;
  additionalSubscriptions?: OnboardingSubscriptionItemPayload[];
  subscriptions?: OnboardingSubscriptionItemPayload[];
}

export interface OnboardedSubscriptionLineSummary {
  subscriptionId: string;
  subscriptionCode: string;
  productId: string;
  productName: string;
  displayUnit: ProductDisplayUnit;
  baseUnit: ProductBaseUnit;
  pricingQuantityBase: number;
  deliveryShift: SubscriptionDeliveryShift;
  fulfilmentMode: SubscriptionFulfilmentMode;
  quantityBasePerShift: number;
  effectiveRate: {
    pricePaise: number;
    pricingQuantityBase: number;
    source: SubscriptionPricingMode;
  } | null;
  perShiftChargePaise: number | null;
  rateWarning: string | null;
}

export interface OnboardCustomerResponse {
  idempotentReplay: boolean;
  customer: CustomerRecord;
  subscriptions: CustomerSubscriptionRecord[];
  revisions: CustomerSubscriptionRevisionRecord[];
  rateWarnings: string[];
  summary: {
    customerCode: string;
    subscriptionsCreatedCount: number;
    shiftsCreated: SubscriptionDeliveryShift[];
    totalDailyQuantityBase: number;
    estimatedDailyChargePaise: number | null;
    hasMissingRates: boolean;
    lines: OnboardedSubscriptionLineSummary[];
  };
}

export interface CsvImportPreviewRow {
  rowNumber: number;
  category:
    | 'VALID'
    | 'INVALID'
    | 'DUPLICATE_IN_FILE'
    | 'EXISTING_ACTIVE'
    | 'EXISTING_INACTIVE';
  errors: string[];
  warnings: string[];
  customerName: string;
  mobile: string;
  existingMatches: Array<{
    _id: string;
    customerCode: string;
    fullName: string;
    status: string;
  }>;
}

export interface CsvImportPreviewResponse {
  totalRows: number;
  validRows: number;
  invalidRows: number;
  duplicateRowsInFile: number;
  existingActiveMatches: number;
  inactiveCustomerMatches: number;
  requiredCapacity: number;
  availableCapacity: number;
  customerLimit: number;
  canCommitAllValidWithinCapacity: boolean;
  rows: CsvImportPreviewRow[];
}

export interface EmployeeAssignedCustomer {
  _id: string;
  customerCode: string;
  fullName: string;
  mobile: string;
  whatsappNumber?: string | null;
  addressLine1: string;
  addressLine2?: string | null;
  flatNumber?: string | null;
  buildingName?: string | null;
  locality?: string | null;
  landmark?: string | null;
  city: string;
  state: string;
  postalCode?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  deliverySequence?: number | null;
  preferredShift: DeliveryShift;
  deliveryInstructions?: string | null;
  status: CustomerStatus;
  route?: DeliveryRouteSummary | null;
  openingBalanceType?: OpeningBalanceType;
  openingBalancePaise?: number;
  openingBalanceAsOfDate?: string | null;
  subscriptions?: EmployeeSubscriptionSummary[];
}

// Phase 3 Types
export type ProductCategory =
  | 'MILK'
  | 'CURD'
  | 'PANEER'
  | 'GHEE'
  | 'BUTTERMILK'
  | 'OTHER';

export type ProductBaseUnit = 'ML' | 'GRAM' | 'PIECE' | 'PACKET';
export type ProductDisplayUnit =
  | 'ML'
  | 'LITRE'
  | 'GRAM'
  | 'KG'
  | 'PIECE'
  | 'PACKET';
export type ProductStatus = 'ACTIVE' | 'INACTIVE';
export type ProductPriceStatus = 'ACTIVE' | 'CANCELLED';
export type ProductSalesChannel = 'SHARED' | 'SUBSCRIPTION_ONLY' | 'POS_ONLY';
export type PosDiscountMode = 'NONE' | 'FIXED_PAISE' | 'PERCENT';

export type SubscriptionDeliveryShift = 'MORNING' | 'EVENING';
export type SubscriptionFrequency =
  | 'DAILY'
  | 'ALTERNATE_DAYS'
  | 'SELECTED_WEEKDAYS'
  | 'WEEKDAYS'
  | 'WEEKENDS'
  | 'EVERY_N_DAYS';

export type WeekdayName =
  | 'MONDAY'
  | 'TUESDAY'
  | 'WEDNESDAY'
  | 'THURSDAY'
  | 'FRIDAY'
  | 'SATURDAY'
  | 'SUNDAY';

export type SubscriptionPricingMode = 'STANDARD_RATE' | 'CUSTOMER_FIXED_RATE';
export type CustomerSubscriptionStatus = 'ACTIVE' | 'PAUSED' | 'STOPPED';

export interface ProductPriceRecord {
  _id: string;
  shopId: string;
  productId: string;
  pricePaise: number;
  pricingQuantityBase: number;
  effectiveFromDate: string;
  effectiveToDateExclusive?: string | null;
  status: ProductPriceStatus;
  changeReason?: string | null;
  cancelledAt?: string | null;
  cancellationReason?: string | null;
  periodCategory?: 'CURRENT' | 'SCHEDULED' | 'HISTORICAL' | 'CANCELLED';
  canCancel?: boolean;
  createdAt: string;
}

export interface ProductRecord {
  _id: string;
  shopId: string;
  productCode: string;
  name: string;
  description?: string | null;
  category: ProductCategory;
  baseUnit: ProductBaseUnit;
  displayUnit: ProductDisplayUnit;
  pricingQuantityBase: number;
  minimumQuantityBase: number;
  quantityStepBase: number;
  status: ProductStatus;
  availableForSubscriptions?: boolean;
  availableForPos?: boolean;
  salesChannel?: ProductSalesChannel;
  version: number;
  deactivatedAt?: string | null;
  deactivationReason?: string | null;
  createdAt: string;
  updatedAt: string;
  currentRate?: ProductPriceRecord | null;
  nextScheduledRate?: ProductPriceRecord | null;
  scheduledRatesCount?: number;
  subscriptionCounts?: {
    active: number;
    paused: number;
    stopped: number;
    affected: number;
    total?: number;
  };
}

export interface CustomerSubscriptionRevisionRecord {
  _id: string;
  subscriptionId: string;
  shopId: string;
  customerId: string;
  productId: string;
  revisionNumber: number;
  effectiveFromDate: string;
  effectiveToDateExclusive?: string | null;
  lifecycleStatus: CustomerSubscriptionStatus;
  quantityBase: number;
  frequency: SubscriptionFrequency;
  selectedWeekdays: WeekdayName[];
  intervalDays?: number | null;
  recurrenceAnchorDate: string;
  deliveryShift: SubscriptionDeliveryShift;
  fulfilmentMode?: SubscriptionFulfilmentMode;
  hybridFulfilmentSchedule?: HybridFulfilmentSchedule | null;
  pricingMode: SubscriptionPricingMode;
  fixedPricePaise?: number | null;
  fixedPricingQuantityBase?: number | null;
  notes?: string | null;
  changeReason?: string | null;
  createdAt: string;
}

export interface CustomerSubscriptionRecord {
  _id: string;
  shopId: string;
  customerId: string;
  subscriptionCode: string;
  productId: string;
  deliveryShift: SubscriptionDeliveryShift;
  fulfilmentMode?: SubscriptionFulfilmentMode;
  hybridFulfilmentSchedule?: HybridFulfilmentSchedule | null;
  status: CustomerSubscriptionStatus;
  version: number;
  createdAt: string;
  updatedAt: string;
  product?: ProductRecord | null;
  customer?: {
    _id: string;
    customerCode: string;
    fullName: string;
    mobile: string;
    status: CustomerStatus;
    assignedEmployee?: {
      _id: string;
      employeeCode: string;
      fullName: string;
      status: EmployeeProfileStatus;
    } | null;
    route?: {
      _id: string;
      routeCode: string;
      routeName: string;
      locality: string;
    } | null;
  } | null;
  initialStartDate?: string | null;
  currentRevision?: CustomerSubscriptionRevisionRecord | null;
  effectiveRate?: {
    pricePaise: number;
    pricingQuantityBase: number;
    source: SubscriptionPricingMode;
  } | null;
  monthEstimate?: {
    month: string;
    daysInMonth: number;
    scheduledDeliveries: number;
    totalExpectedQuantityBase: number;
    estimatedMonthlyChargesPaise: number | null;
    hasMissingRates: boolean;
    missingRateDays: number;
  };
}

export type CalendarLineStatus =
  | 'SCHEDULED'
  | 'NOT_SCHEDULED'
  | 'SUBSCRIPTION_PAUSED'
  | 'SUBSCRIPTION_STOPPED'
  | 'CUSTOMER_INACTIVE'
  | 'PRODUCT_UNAVAILABLE'
  | 'RATE_UNAVAILABLE'
  | 'VACATION_SKIPPED'
  | 'DELIVERY_SKIPPED'
  | 'SHOP_HOLIDAY'
  | 'PLANNED_EXTRA';

export interface CalendarPreviewLine {
  date: string;
  weekday: string;
  subscriptionId: string;
  subscriptionCode: string;
  sourceType?: 'RECURRING_SUBSCRIPTION' | 'EXTRA_REQUIREMENT';
  productId: string;
  productCode: string;
  productName: string;
  baseUnit: ProductBaseUnit;
  displayUnit: ProductDisplayUnit;
  deliveryShift: SubscriptionDeliveryShift;
  frequency: SubscriptionFrequency | 'PLANNED_EXTRA';
  pricingMode: SubscriptionPricingMode;
  eligibilityStatus: CalendarLineStatus;
  eligibilityDetail: string;
  regularQuantityBase?: number;
  expectedQuantityBase: number;
  isQuantityOverride?: boolean;
  quantityOverrideDeltaBase?: number;
  overrideReason?: string | null;
  isPlannedExtra?: boolean;
  exceptionId?: string | null;
  suppressionReasons?: Array<{
    type: string;
    id: string;
    label: string;
    reason: string;
  }>;
  pricePaise: number | null;
  pricingQuantityBase: number | null;
  estimatedAmountPaise: number | null;
}

export interface UnitBreakdownSummary {
  baseUnit: ProductBaseUnit;
  originalRecurringQuantityBase: number;
  vacationReductionBase: number;
  skipReductionBase: number;
  holidayReductionBase: number;
  overrideDeltaBase: number;
  plannedExtraQuantityBase: number;
  finalExpectedQuantityBase: number;
}

export interface ProductBreakdownSummary extends UnitBreakdownSummary {
  productId: string;
  productCode: string;
  productName: string;
  displayUnit: ProductDisplayUnit;
}

export interface CustomerMonthlyCalendarResponse {
  month: string;
  daysInMonth: number;
  label: 'Estimated Monthly Charges';
  customer: {
    _id: string;
    customerCode: string;
    fullName: string;
    status: CustomerStatus;
  };
  days: Array<{
    date: string;
    weekday: string;
    lines: CalendarPreviewLine[];
  }>;
  totalsByProduct: Array<{
    productId: string;
    productCode: string;
    productName: string;
    baseUnit: ProductBaseUnit;
    displayUnit: ProductDisplayUnit;
    scheduledDeliveries: number;
    missingRateDeliveries: number;
    totalExpectedQuantityBase: number;
    estimatedAmountPaise: number;
  }>;
  breakdownByUnit?: UnitBreakdownSummary[];
  phase5Summary?: {
    suppressedOccurrencesCount: number;
    vacationSuppressedCount: number;
    skipSuppressedCount: number;
    holidaySuppressedCount: number;
    quantityOverrideOccurrencesCount: number;
    plannedExtraOccurrencesCount: number;
  };
  scheduledOccurrencesCount: number;
  missingRateOccurrencesCount: number;
  hasMissingRates: boolean;
  eligibilityHistoryLimited: boolean;
  warnings: string[];
  estimatedMonthlyChargesPaise: number;
}

export interface UnitRequirementTotal {
  baseUnit: ProductBaseUnit;
  totalQuantityBase: number;
  linesCount: number;
}

export interface ProductRequirementRow {
  productId: string;
  productCode: string;
  productName: string;
  baseUnit: ProductBaseUnit;
  displayUnit: ProductDisplayUnit;
  morningQuantityBase: number;
  morningLinesCount: number;
  eveningQuantityBase: number;
  eveningLinesCount: number;
  totalQuantityBase: number;
  totalLinesCount: number;
}

export interface DailyRequirementsForecastResponse {
  date: string;
  weekday: string;
  label: 'Expected Requirement';
  scheduledCustomersCount: number;
  expectedDeliveryLinesCount: number;
  unassignedDeliveriesCount: number;
  totalsByUnit: UnitRequirementTotal[];
  morningTotalsByUnit: UnitRequirementTotal[];
  eveningTotalsByUnit: UnitRequirementTotal[];
  productTotals: ProductRequirementRow[];
  employeeTotals: Array<{
    employeeId: string;
    employeeCode: string;
    employeeName: string;
    scheduledCustomersCount: number;
    expectedDeliveryLinesCount: number;
    productTotals: ProductRequirementRow[];
  }>;
  routeTotals: Array<{
    routeId: string;
    routeCode: string;
    routeName: string;
    locality: string;
    scheduledCustomersCount: number;
    expectedDeliveryLinesCount: number;
    productTotals: ProductRequirementRow[];
  }>;
  unassignedSummary: {
    customersCount: number;
    deliveryLinesCount: number;
    productTotals: ProductRequirementRow[];
    customers: Array<{
      customerId: string;
      customerCode: string;
      fullName: string;
      addressLine1: string;
      lines: Array<{
        productName: string;
        baseUnit: ProductBaseUnit;
        displayUnit: ProductDisplayUnit;
        quantityBase: number;
        deliveryShift: SubscriptionDeliveryShift;
      }>;
    }>;
  };
  customerLines: Array<{
    subscriptionId: string;
    subscriptionCode: string;
    customerId: string;
    customerCode: string;
    customerName: string;
    addressLine1: string;
    locality?: string | null;
    deliverySequence?: number | null;
    assignedEmployeeId?: string | null;
    assignedEmployeeName?: string | null;
    originalEmployeeId?: string | null;
    originalEmployeeName?: string | null;
    isTemporaryCoverage?: boolean;
    coverageIssue?: string | null;
    routeId?: string | null;
    routeName?: string | null;
    productId: string;
    productCode: string;
    productName: string;
    baseUnit: ProductBaseUnit;
    displayUnit: ProductDisplayUnit;
    deliveryShift: SubscriptionDeliveryShift;
    frequency: SubscriptionFrequency | 'PLANNED_EXTRA';
    sourceType?: 'RECURRING_SUBSCRIPTION' | 'EXTRA_REQUIREMENT';
    quantityBase: number;
    regularQuantityBase?: number;
    isQuantityOverride?: boolean;
    overrideReason?: string | null;
    isPlannedExtra?: boolean;
    pricingMode?: SubscriptionPricingMode;
    pricePaise?: number | null;
    pricingQuantityBase?: number | null;
    estimatedAmountPaise?: number | null;
  }>;
  breakdownByUnit?: UnitBreakdownSummary[];
  breakdownByProduct?: ProductBreakdownSummary[];
  phase5Summary?: {
    suppressedOccurrencesCount: number;
    vacationSuppressedCount: number;
    skipSuppressedCount: number;
    holidaySuppressedCount: number;
    quantityOverrideLinesCount: number;
    plannedExtraLinesCount: number;
    employeesOnLeaveCount: number;
    temporaryCoverageLinesCount: number;
    coverageIssuesCount: number;
  };
  warnings: string[];
}

export interface EmployeeSubscriptionSummary {
  _id: string;
  subscriptionCode: string;
  status: CustomerSubscriptionStatus;
  deliveryShift: SubscriptionDeliveryShift;
  quantityBase: number | null;
  frequency: SubscriptionFrequency | null;
  selectedWeekdays: WeekdayName[];
  intervalDays?: number | null;
  effectiveFromDate?: string | null;
  effectiveToDateExclusive?: string | null;
  product: {
    _id: string;
    productCode: string;
    name: string;
    category: ProductCategory;
    baseUnit: ProductBaseUnit;
    displayUnit: ProductDisplayUnit;
    status?: ProductStatus;
  } | null;
}

// Phase 4 Types
export type DeliveryItemStatus =
  | 'PENDING'
  | 'DELIVERED'
  | 'NOT_DELIVERED'
  | 'CANCELLED';

export type DeliveryStopStatus =
  | 'PENDING'
  | 'PARTIALLY_COMPLETED'
  | 'DELIVERED'
  | 'NOT_DELIVERED'
  | 'CANCELLED'
  | 'COMPLETED_WITH_EXCEPTIONS';

export type DeliveryItemSourceType = 'RECURRING_SUBSCRIPTION' | 'EXTRA_ORDER';
export type DeliveryRateStatus = 'RESOLVED' | 'RATE_UNAVAILABLE';
export type DeliveryBillingLockStatus = 'UNLOCKED' | 'LOCKED';
export type DeliveryExceptionReason =
  | 'CUSTOMER_UNAVAILABLE'
  | 'CUSTOMER_REQUESTED_SKIP'
  | 'CUSTOMER_ON_VACATION'
  | 'SHOP_CLOSED'
  | 'ADDRESS_UNREACHABLE'
  | 'PRODUCT_UNAVAILABLE'
  | 'DELIVERY_FAILED'
  | 'OTHER';

export type DeliveryEventType =
  | 'DELIVERY_GENERATED'
  | 'DELIVERY_ITEM_ADDED'
  | 'DELIVERY_RECONCILED'
  | 'DELIVERY_MARKED_DELIVERED'
  | 'DELIVERY_QUANTITY_ADJUSTED'
  | 'DELIVERY_NOT_COMPLETED'
  | 'DELIVERY_CANCELLED'
  | 'DELIVERY_REASSIGNED'
  | 'DELIVERY_UNDONE'
  | 'DELIVERY_CORRECTED'
  | 'BULK_DELIVERY_COMPLETED';

export type CancellationSource =
  | 'MANUAL'
  | 'PLANNED_EXCEPTION'
  | 'SHOP_HOLIDAY'
  | 'RECONCILIATION';

export interface ShopDeliveryItemRecord {
  _id: string;
  deliveryStopId: string;
  customerId: string;
  deliveryDate: string;
  deliveryShift: SubscriptionDeliveryShift;
  productId: string;
  customerSubscriptionId: string | null;
  sourceType: DeliveryItemSourceType;
  productNameSnapshot: string;
  baseUnitSnapshot: ProductBaseUnit;
  displayUnitSnapshot: ProductDisplayUnit;
  scheduledQuantityBase: number;
  regularScheduledQuantityBase?: number | null;
  isQuantityOverride?: boolean;
  isPlannedExtra?: boolean;
  plannedExceptionId?: string | null;
  quantityOverrideExceptionId?: string | null;
  cancellationSource?: CancellationSource | null;
  cancelledByExceptionId?: string | null;
  cancelledByExceptionType?: string | null;
  deliveredQuantityBase: number;
  pricingModeSnapshot: SubscriptionPricingMode;
  pricePaiseSnapshot: number | null;
  pricingQuantityBaseSnapshot: number;
  rateStatus: DeliveryRateStatus;
  estimatedAmountPaise: number | null;
  actualAmountPaise: number;
  status: DeliveryItemStatus;
  exceptionCode: DeliveryExceptionReason | null;
  completionReason: string | null;
  notes: string | null;
  version: number;
  deliveredAt: string | null;
  deliveredBy: string | null;
  billingLockStatus: DeliveryBillingLockStatus;
  lockedInvoiceId: string | null;
  lockedAt: string | null;
}

export interface ShopDeliveryStopRecord {
  _id: string;
  customerId: string;
  customerCode: string | null;
  customerStatus: CustomerStatus | null;
  latitude: number | null;
  longitude: number | null;
  deliveryDate: string;
  deliveryShift: SubscriptionDeliveryShift;
  assignedEmployeeId: string | null;
  assignedEmployee: {
    _id: string;
    employeeCode: string;
    fullName: string;
    mobile: string | null;
    status: EmployeeProfileStatus;
  } | null;
  temporaryAssignmentId?: string | null;
  originalAssignedEmployeeId?: string | null;
  isTemporaryCoverage?: boolean;
  routeId: string | null;
  route: {
    _id: string;
    routeCode: string;
    routeName: string;
    locality: string;
  } | null;
  deliverySequence: number | null;
  customerNameSnapshot: string;
  customerMobileSnapshot: string;
  deliveryAddressSnapshot: string;
  deliveryInstructionsSnapshot: string | null;
  status: DeliveryStopStatus;
  version: number;
  generatedAt: string;
  completedAt: string | null;
  hasUnresolvedRate?: boolean;
  items: ShopDeliveryItemRecord[];
}

export interface ShopDeliverySummaryResponse {
  date: string;
  shift: 'ALL' | SubscriptionDeliveryShift;
  stops: {
    total: number;
    pending: number;
    partiallyCompleted: number;
    delivered: number;
    notDelivered: number;
    cancelled: number;
    completedWithExceptions: number;
    unassignedPending: number;
  };
  items: {
    total: number;
    pending: number;
    delivered: number;
    notDelivered: number;
    cancelled: number;
    extraOrders: number;
    unresolvedRates: number;
  };
  estimatedAmountPaiseTotal: number;
  actualDeliveredAmountPaiseTotal: number;
  productTotals: Array<{
    productId: string;
    productName: string;
    baseUnit: ProductBaseUnit;
    displayUnit: ProductDisplayUnit;
    scheduledQuantityBase: number;
    deliveredQuantityBase: number;
    estimatedAmountPaise: number;
    actualAmountPaise: number;
  }>;
}

export interface DeliveryEventRecord {
  _id: string;
  deliveryStopId?: string;
  deliveryItemId: string | null;
  eventType: DeliveryEventType;
  businessDate: string;
  actorName: string;
  actorRole: UserRole;
  previousValues: Record<string, unknown> | null;
  newValues: Record<string, unknown> | null;
  reason: string | null;
  createdAt: string;
}

export interface CustomerDeliveryHistoryResponse {
  customer: {
    _id: string;
    customerCode: string;
    fullName: string;
    status: CustomerStatus;
    preferredShift: DeliveryShift;
  };
  month: string;
  daysInMonth: number;
  summary: {
    scheduledCalendarDaysCount: number;
    deliveredCalendarDaysCount: number;
    deliveredVisitsCount: number;
    totalItemsCount: number;
    pendingItemsCount: number;
    deliveredItemsCount: number;
    notDeliveredItemsCount: number;
    cancelledItemsCount: number;
    totalActualAmountPaise: number;
    productTotals: Array<{
      productId: string;
      productName: string;
      baseUnit: ProductBaseUnit;
      displayUnit: ProductDisplayUnit;
      deliveredQuantityBase: number;
      deliveredItemsCount: number;
      actualAmountPaise: number;
    }>;
  };
  items: ShopDeliveryItemRecord[];
  events: DeliveryEventRecord[];
}

export interface EmployeeDeliveryItemRecord {
  _id: string;
  deliveryStopId: string;
  customerId: string;
  deliveryDate: string;
  deliveryShift: SubscriptionDeliveryShift;
  productId: string;
  sourceType: DeliveryItemSourceType;
  productNameSnapshot: string;
  baseUnitSnapshot: ProductBaseUnit;
  displayUnitSnapshot: ProductDisplayUnit;
  scheduledQuantityBase: number;
  regularScheduledQuantityBase?: number | null;
  isQuantityOverride?: boolean;
  isPlannedExtra?: boolean;
  deliveredQuantityBase: number;
  rateUnavailable: boolean;
  status: DeliveryItemStatus;
  exceptionCode: DeliveryExceptionReason | null;
  completionReason: string | null;
  notes: string | null;
  version: number;
  deliveredAt: string | null;
  canUndo: boolean;
}

export interface EmployeeDeliveryStopRecord {
  _id: string;
  customerId: string;
  customerCode: string | null;
  latitude: number | null;
  longitude: number | null;
  deliveryDate: string;
  deliveryShift: SubscriptionDeliveryShift;
  isTemporaryCoverage?: boolean;
  routeId: string | null;
  route: {
    _id: string;
    routeCode: string;
    routeName: string;
    locality: string;
  } | null;
  deliverySequence: number | null;
  customerNameSnapshot: string;
  customerMobileSnapshot: string;
  deliveryAddressSnapshot: string;
  deliveryInstructionsSnapshot: string | null;
  status: DeliveryStopStatus;
  version: number;
  completedAt: string | null;
  hasUnresolvedRate?: boolean;
  items: EmployeeDeliveryItemRecord[];
}

export interface EmployeeSkippedTodayItem {
  customerId: string;
  customerCode: string;
  customerName: string;
  productName: string;
  deliveryShift: SubscriptionDeliveryShift;
  operationalReason: string;
}

export interface EmployeeDeliverySummaryResponse {
  date: string;
  shift: 'ALL' | SubscriptionDeliveryShift;
  stops: {
    total: number;
    pending: number;
    completed: number;
    delivered: number;
    exceptions: number;
  };
  items: {
    total: number;
    pending: number;
    delivered: number;
    notDelivered: number;
    cancelled: number;
  };
  productTotals: Array<{
    productId: string;
    productName: string;
    baseUnit: ProductBaseUnit;
    displayUnit: ProductDisplayUnit;
    scheduledQuantityBase: number;
    deliveredQuantityBase: number;
  }>;
}

export interface EmployeeProductOption {
  _id: string;
  productCode: string;
  name: string;
  category: ProductCategory;
  baseUnit: ProductBaseUnit;
  displayUnit: ProductDisplayUnit;
  minimumQuantityBase: number;
  quantityStepBase: number;
}

export interface GenerateDeliveriesResponse {
  date: string;
  shift: 'ALL' | SubscriptionDeliveryShift;
  createdStopsCount: number;
  createdItemsCount: number;
  existingItemsSkippedCount: number;
  unresolvedRateItemsCount: number;
}

export interface ReconcileDeliveriesResponse {
  date: string;
  shift: 'ALL' | SubscriptionDeliveryShift;
  addedItemsCount: number;
  updatedPendingItemsCount: number;
  cancelledPendingItemsCount: number;
  updatedStopAssignmentsCount: number;
  preservedCompletedItemsCount: number;
  unresolvedRateItemsCount: number;
}

// Phase 5 Types
export type CustomerDeliveryExceptionType =
  | 'VACATION'
  | 'SKIP_DELIVERY'
  | 'QUANTITY_OVERRIDE'
  | 'EXTRA_REQUIREMENT'
  | 'FULFILMENT_OVERRIDE';

export type ExceptionScopeType =
  | 'ALL_CUSTOMER_SUBSCRIPTIONS'
  | 'SPECIFIC_SUBSCRIPTION'
  | 'SPECIFIC_PRODUCT';

export type ExceptionApplicableShift = 'ALL_SHIFTS' | 'MORNING' | 'EVENING';
export type ExtraRecurrenceMode = 'SINGLE_DATE' | 'DATE_RANGE' | 'SELECTED_WEEKDAYS';
export type OperationalExceptionStatus = 'SCHEDULED' | 'CANCELLED';
export type OperationalDisplayState =
  | 'UPCOMING'
  | 'IN_EFFECT'
  | 'COMPLETED'
  | 'CANCELLED';

export type EmployeeLeaveType =
  | 'PLANNED'
  | 'SICK'
  | 'EMERGENCY'
  | 'WEEKLY_OFF'
  | 'OTHER';

export type LeaveReplacementStrategy =
  | 'SINGLE_EMPLOYEE'
  | 'PER_CUSTOMER'
  | 'PER_ROUTE'
  | 'SPLIT_EMPLOYEES'
  | 'UNASSIGNED';

export type TemporaryAssignmentScope =
  | 'ALL_ASSIGNED_CUSTOMERS'
  | 'SPECIFIC_ROUTE'
  | 'SPECIFIC_CUSTOMER';

export type TemporaryAssignmentStatus = 'ACTIVE' | 'CANCELLED';

export interface OperationalExceptionEventRecord {
  _id: string;
  shopId: string;
  entityType:
    | 'CustomerDeliveryException'
    | 'EmployeeLeave'
    | 'TemporaryDeliveryAssignment'
    | 'ShopHoliday';
  entityId: string;
  eventType: string;
  actorUserId: string;
  actorRole: UserRole;
  previousValues?: Record<string, unknown> | null;
  newValues?: Record<string, unknown> | null;
  reason?: string | null;
  createdAt: string;
}

export interface CustomerDeliveryExceptionRecord {
  _id: string;
  shopId: string;
  customerId: string;
  customerSubscriptionId?: string | null;
  productId?: string | null;
  exceptionType: CustomerDeliveryExceptionType;
  scopeType: ExceptionScopeType;
  startDate: string;
  endDateInclusive: string;
  applicableShift: ExceptionApplicableShift;
  overrideQuantityBase?: number | null;
  extraQuantityBase?: number | null;
  overrideFulfilmentMode?: FulfilmentMode | null;
  recurrenceMode?: ExtraRecurrenceMode | null;
  selectedWeekdays?: WeekdayName[];
  status: OperationalExceptionStatus;
  displayState: OperationalDisplayState;
  nextResumptionDate?: string | null;
  reason: string;
  notes?: string | null;
  endedEarlyAt?: string | null;
  cancelledAt?: string | null;
  cancellationReason?: string | null;
  version: number;
  createdAt: string;
  updatedAt: string;
  subscription?: {
    _id: string;
    subscriptionCode: string;
    deliveryShift: SubscriptionDeliveryShift;
    status: CustomerSubscriptionStatus;
  } | null;
  product?: {
    _id: string;
    productCode: string;
    name: string;
    baseUnit: ProductBaseUnit;
    displayUnit: ProductDisplayUnit;
  } | null;
  customer?: {
    _id: string;
    customerCode: string;
    fullName: string;
    status: CustomerStatus;
  } | null;
}

export interface CustomerVacationStatus {
  isOnVacationToday: boolean;
  activeVacation: {
    _id: string;
    startDate: string;
    endDateInclusive: string;
    applicableShift: ExceptionApplicableShift;
    scopeType: ExceptionScopeType;
    reason: string;
  } | null;
  upcomingVacations: Array<{
    _id: string;
    startDate: string;
    endDateInclusive: string;
    applicableShift: ExceptionApplicableShift;
    scopeType: ExceptionScopeType;
    reason: string;
  }>;
  activeExceptionsCount: number;
  nextEligibleDeliveryDate: string | null;
  nextEligibleDeliveryShifts: SubscriptionDeliveryShift[];
}

export interface CustomerDeliveryExceptionPreview {
  startDate: string;
  endDateInclusive: string;
  applicableShift: ExceptionApplicableShift;
  affectedDaysCount: number;
  affectedOccurrencesCount: number;
  alreadySuppressedOccurrencesCount: number;
  expectedQuantityDeltaBase: number;
  estimatedChargeDeltaPaise: number;
  existingPendingItemsCount: number;
  existingProtectedCompletedItemsCount: number;
  nextEligibleDeliveryDate: string | null;
  nextEligibleDeliveryShifts: SubscriptionDeliveryShift[];
  overlappingExceptions: Array<{
    _id: string;
    exceptionType: CustomerDeliveryExceptionType;
    startDate: string;
    endDateInclusive: string;
    applicableShift: ExceptionApplicableShift;
    reason: string;
  }>;
}

export interface TemporaryDeliveryAssignmentRecord {
  _id: string;
  shopId: string;
  employeeLeaveId: string;
  originalEmployeeId: string;
  replacementEmployeeId: string | null;
  assignmentScope: TemporaryAssignmentScope;
  routeId?: string | null;
  customerId?: string | null;
  startDate: string;
  endDateInclusive: string;
  applicableShift: ExceptionApplicableShift;
  status: TemporaryAssignmentStatus;
  reason?: string | null;
  version: number;
  replacementEmployee?: {
    _id: string;
    employeeCode: string;
    fullName: string;
    status: EmployeeProfileStatus;
  } | null;
  route?: {
    _id: string;
    routeCode: string;
    routeName: string;
    locality: string;
  } | null;
  customer?: {
    _id: string;
    customerCode: string;
    fullName: string;
    locality?: string | null;
  } | null;
}

export interface EmployeeLeaveRecord {
  _id: string;
  shopId: string;
  employeeId: string;
  startDate: string;
  endDateInclusive: string;
  applicableShift: ExceptionApplicableShift;
  leaveType: EmployeeLeaveType;
  status: OperationalExceptionStatus;
  displayState: OperationalDisplayState;
  reason: string;
  notes?: string | null;
  endedEarlyAt?: string | null;
  cancelledAt?: string | null;
  cancellationReason?: string | null;
  version: number;
  createdAt: string;
  updatedAt: string;
  employee?: {
    _id: string;
    employeeCode: string;
    fullName: string;
    status: EmployeeProfileStatus;
  } | null;
  temporaryAssignments?: TemporaryDeliveryAssignmentRecord[];
  activeCoverageCount?: number;
  hasUncoveredVisits?: boolean;
}

export interface EmployeeLeavePreview {
  employee: {
    _id: string;
    employeeCode: string;
    fullName: string;
    status: EmployeeProfileStatus;
  };
  startDate: string;
  endDateInclusive: string;
  applicableShift: ExceptionApplicableShift;
  affectedDaysCount: number;
  assignedCustomersCount: number;
  affectedScheduledCustomersCount: number;
  affectedExpectedVisitsCount: number;
  existingPendingStopsCount: number;
  existingCompletedStopsCount: number;
  affectedCustomers: Array<{
    _id: string;
    customerCode: string;
    fullName: string;
    locality: string | null;
    routeId: string | null;
    routeName: string | null;
    preferredShift: DeliveryShift;
  }>;
  affectedRoutes: Array<{
    routeId: string;
    routeName: string;
    routeCode: string;
    assignedCustomersCount: number;
  }>;
  candidateReplacements: Array<{
    _id: string;
    employeeCode: string;
    fullName: string;
    preferredShift: DeliveryShift;
    currentAssignedCustomersCount: number;
    isAvailable: boolean;
    conflictReason: string | null;
  }>;
  overlappingOwnLeaves: Array<{
    _id: string;
    startDate: string;
    endDateInclusive: string;
    applicableShift: ExceptionApplicableShift;
    reason: string;
  }>;
}

export interface ShopHolidayRecord {
  _id: string;
  shopId: string;
  holidayName: string;
  startDate: string;
  endDateInclusive: string;
  applicableShift: ExceptionApplicableShift;
  status: OperationalExceptionStatus;
  displayState: OperationalDisplayState;
  reason: string;
  notes?: string | null;
  cancelledAt?: string | null;
  cancellationReason?: string | null;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface ShopHolidayPreview {
  startDate: string;
  endDateInclusive: string;
  applicableShift: ExceptionApplicableShift;
  affectedDaysCount: number;
  affectedCustomerVisitsCount: number;
  affectedOccurrencesCount: number;
  affectedPlannedExtrasCount: number;
  alreadySuppressedOccurrencesCount: number;
  quantityReductionByUnit: Array<{
    baseUnit: ProductBaseUnit;
    quantityBase: number;
  }>;
  estimatedChargeReductionPaise: number;
  existingPendingItemsCount: number;
  existingProtectedCompletedItemsCount: number;
  overlappingHolidays: Array<{
    _id: string;
    holidayName: string;
    startDate: string;
    endDateInclusive: string;
    applicableShift: ExceptionApplicableShift;
  }>;
}

export type OperationsCalendarEventType =
  | 'VACATION'
  | 'SKIP_DELIVERY'
  | 'QUANTITY_OVERRIDE'
  | 'EXTRA_REQUIREMENT'
  | 'FULFILMENT_OVERRIDE'
  | 'EMPLOYEE_LEAVE'
  | 'TEMPORARY_COVERAGE'
  | 'SHOP_HOLIDAY';

export interface OperationsCalendarEvent {
  id: string;
  entityType: string;
  eventType: OperationsCalendarEventType;
  title: string;
  subtitle: string;
  startDate: string;
  endDateInclusive: string;
  applicableShift: ExceptionApplicableShift;
  displayState: OperationalDisplayState;
  customerId: string | null;
  employeeId: string | null;
  routeId: string | null;
}

export interface OperationsCalendarResponse {
  startDate: string;
  endDate: string;
  days: Array<{
    date: string;
    weekday: string;
    events: OperationsCalendarEvent[];
  }>;
  events: OperationsCalendarEvent[];
}

export interface OperationsDailySummaryResponse {
  date: string;
  forecast: DailyRequirementsForecastResponse;
  events: OperationsCalendarEvent[];
}

export interface ShopDashboardPhase5Summary {
  todayDate: string;
  customersOnVacationToday: number;
  todayCancelledOccurrencesCount: number;
  todayQuantityOverridesCount: number;
  todayPlannedExtrasCount: number;
  employeesOnLeaveToday: number;
  unassignedCoverageStopsCount: number;
  upcomingHolidaysCount: number;
  upcomingVacationsCount: number;
  finalExpectedMorningByUnit: UnitRequirementTotal[];
  finalExpectedEveningByUnit: UnitRequirementTotal[];
  employeesOnLeaveDetails: Array<{
    leaveId: string;
    employeeId: string;
    employeeName: string;
    applicableShift: ExceptionApplicableShift;
    endDateInclusive: string;
  }>;
  upcomingHolidays: Array<{
    _id: string;
    holidayName: string;
    startDate: string;
    endDateInclusive: string;
    applicableShift: ExceptionApplicableShift;
  }>;
}

export interface ShopOperationalAlert {
  code:
    | 'LEAVE_WITHOUT_REPLACEMENT'
    | 'REPLACEMENT_UNAVAILABLE'
    | 'RECONCILIATION_REQUIRED'
    | 'OVERLAPPING_OVERRIDE_CONFLICT'
    | 'UPCOMING_SHOP_HOLIDAY';
  severity: 'warning' | 'info' | 'danger';
  title: string;
  message: string;
  actionPath: string;
}

export interface EmployeeOwnLeaveItem {
  _id: string;
  startDate: string;
  endDateInclusive: string;
  applicableShift: ExceptionApplicableShift;
  leaveType: EmployeeLeaveType;
  status: OperationalExceptionStatus;
  displayState?: OperationalDisplayState;
  reason: string;
}

export interface EmployeeTemporaryAssignmentItem {
  _id: string;
  startDate: string;
  endDateInclusive: string;
  applicableShift: ExceptionApplicableShift;
  assignmentScope: TemporaryAssignmentScope;
  status: TemporaryAssignmentStatus;
  label: 'Temporary route coverage';
  route: {
    _id: string;
    routeCode: string;
    routeName: string;
    locality: string;
  } | null;
  customer: {
    _id: string;
    customerCode: string;
    fullName: string;
    locality?: string | null;
  } | null;
  coveredCustomersCount: number;
}

// Phase 6 Types: Monthly Billing, Invoices, Payments, Ledger, Expenses & Financial Reports
export type PaymentMethod =
  | 'CASH'
  | 'UPI'
  | 'BANK_TRANSFER'
  | 'CHEQUE'
  | 'OTHER';
export type PaymentAllocationStrategy = 'OLDEST_DUE_FIRST' | 'MANUAL';
export type InvoiceStatus = 'POSTED' | 'VOIDED';
export type InvoicePaymentStatus = 'UNPAID' | 'PARTIALLY_PAID' | 'PAID';
export type InvoiceType = 'REGULAR_MONTHLY' | 'SUPPLEMENTAL';
export type BillingPeriodStatus = 'OPEN' | 'CLOSED';
export type PaymentStatus = 'POSTED' | 'REVERSED';
export type AllocationTargetType =
  | 'INVOICE'
  | 'OPENING_DUE'
  | 'DEBIT_ADJUSTMENT';
export type AllocationCreditSourceType =
  | 'PAYMENT'
  | 'OPENING_ADVANCE'
  | 'CREDIT_ADJUSTMENT';
export type AdjustmentKind =
  | 'DISCOUNT'
  | 'ADDITIONAL_CHARGE'
  | 'BILLING_CORRECTION'
  | 'OUTSTANDING_CORRECTION'
  | 'PROMOTIONAL_CREDIT'
  | 'OTHER';
export type LedgerDirection = 'DEBIT' | 'CREDIT';
export type ExpenseStatus = 'POSTED' | 'REVERSED';
export type ExpenseCategoryStatus = 'ACTIVE' | 'INACTIVE';

export interface BillingPeriodRecord {
  _id: string;
  shopId: string;
  billingMonth: string;
  periodStartDate: string;
  periodEndDateExclusive: string;
  status: BillingPeriodStatus;
  totalPostedInvoices?: number;
  closedAt?: string | null;
  closeNotes?: string | null;
  reopenedAt?: string | null;
  reopenReason?: string | null;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface BillingCustomerSummaryRow {
  customerId: string;
  customerCode: string;
  fullName: string;
  mobile: string;
  customerStatus: CustomerStatus;
  eligibilityStatus:
    | 'READY'
    | 'ALREADY_INVOICED'
    | 'SUPPLEMENTAL_CANDIDATE'
    | 'BLOCKED_PENDING'
    | 'BLOCKED_UNRESOLVED_RATE'
    | 'NO_BILLABLE_DELIVERIES';
  regularInvoiceId: string | null;
  regularInvoiceNumber: string | null;
  regularInvoiceTotalPaise: number | null;
  supplementalInvoicesCount: number;
  pendingCount: number;
  rateUnavailableCount: number;
  unlockedDeliveredCount: number;
  unlockedDeliveredPaise: number;
  preCutoverExcludedCount: number;
  preCutoverExcludedPaise: number;
  lockedDeliveredCount: number;
  lockedDeliveredPaise: number;
}

export interface BillingSummaryResponse {
  billingMonth: string;
  currentMonth: string;
  isMonthCompleted: boolean;
  periodStartDate: string;
  periodEndDate: string;
  periodEndDateExclusive: string;
  daysInMonth: number;
  billingPeriod: BillingPeriodRecord | null;
  totals: {
    totalCustomersWithActivity: number;
    eligibleUninvoicedCustomersCount: number;
    alreadyInvoicedCustomersCount: number;
    supplementalCandidatesCount: number;
    blockedPendingCount: number;
    blockedUnresolvedRateCount: number;
    totalPendingItems: number;
    totalRateUnavailableItems: number;
    totalPreCutoverExcludedCount: number;
    totalUnbilledDeliveredAmountPaise: number;
    postedInvoicesCount: number;
    totalPostedInvoiceAmountPaise: number;
  };
  customers: BillingCustomerSummaryRow[];
}

export interface BillingCompletenessResponse {
  billingMonth: string;
  checkedThroughDate: string;
  expectedOccurrencesCount: number;
  generatedOccurrencesCount: number;
  suppressedOccurrencesCount: number;
  missingOccurrencesCount: number;
  missingHomeDeliveryOccurrencesCount?: number;
  missingPickupOccurrencesCount?: number;
  pendingOccurrencesCount: number;
  pendingHomeDeliveryOccurrencesCount?: number;
  pendingPickupOccurrencesCount?: number;
  conflictingOccurrencesCount?: number;
  rateUnavailableOccurrencesCount: number;
  isComplete: boolean;
  missingOccurrences: Array<{
    customerId: string;
    customerCode: string;
    fullName: string;
    deliveryDate: string;
    deliveryShift: 'MORNING' | 'EVENING';
    expectedFulfilmentMode?: 'HOME_DELIVERY' | 'STORE_PICKUP';
    sourceType: 'RECURRING_SUBSCRIPTION' | 'EXTRA_REQUIREMENT';
    productId: string;
    productName: string;
    occurrenceKey: string;
  }>;
  customersWithMissingDeliveries: Array<{
    customerId: string;
    customerCode: string;
    fullName: string;
    missingCount: number;
  }>;
}

export interface FulfilmentQuantityBucket {
  baseUnit: ProductBaseUnit;
  displayUnit: ProductDisplayUnit;
  quantityBase: number;
}

export interface InvoiceFulfilmentSummary {
  hasHomeDelivery: boolean;
  hasStorePickup: boolean;
  isMixedFulfilment: boolean;
  homeDeliveryItemCount: number;
  homeDeliveryDaysCount: number;
  homeDeliveryVisitsCount: number;
  homeDeliverySubtotalPaise: number;
  homeDeliveryQuantityByUnit: FulfilmentQuantityBucket[];
  storePickupItemCount: number;
  storePickupDaysCount: number;
  storePickupVisitsCount: number;
  storePickupSubtotalPaise: number;
  storePickupQuantityByUnit: FulfilmentQuantityBucket[];
  storePickupIncludedExtraQuantityByUnit: FulfilmentQuantityBucket[];
  combinedItemCount: number;
  combinedSubtotalPaise: number;
}

export interface InvoicePreviewGroupedLine {
  productId: string;
  fulfilmentMode?: FulfilmentMode;
  productNameSnapshot: string;
  baseUnit: ProductBaseUnit;
  displayUnit: ProductDisplayUnit;
  quantityBase: number;
  includedExtraQuantityBase?: number;
  ratePaise: number;
  pricingQuantityBase: number;
  pricingModeSnapshot: string;
  lineAmountPaise: number;
  deliveredOccurrenceCount: number;
  description: string;
}

export interface InvoicePreviewResponse {
  previewOnly: boolean;
  billingMonth: string;
  invoiceType: InvoiceType;
  isMonthCompleted: boolean;
  canPostInvoice: boolean;
  blockers: Array<{ code: string; message: string }>;
  warnings: Array<{ code: string; message: string }>;
  periodStatus: BillingPeriodStatus;
  issueDateEstimate: string;
  dueDateEstimate: string;
  periodStartDate: string;
  periodEndDate: string;
  periodEndDateExclusive: string;
  daysInMonth: number;
  customerSnapshot: {
    customerCode: string;
    fullName: string;
    mobile: string;
    whatsappNumber?: string | null;
    addressLine1: string;
    locality?: string | null;
    city: string;
    state: string;
    postalCode?: string | null;
    status: string;
  };
  shopSnapshot: {
    shopCode: string;
    shopName: string;
    ownerName: string;
    mobile: string;
    whatsappNumber?: string | null;
    email: string;
    address: string;
    city: string;
    state: string;
    postalCode: string;
    upiId?: string | null;
    upiDisplayName?: string | null;
    bankPaymentInstructions?: string | null;
    invoiceFooterNote?: string | null;
    showPreviousBalanceOnInvoice: boolean;
    showPaymentInstructionsOnInvoice: boolean;
    logoUrl?: string | null;
  };
  deliveredCalendarDaysCount: number;
  deliveredVisitsCount: number;
  sourceDeliveryItemCount: number;
  fulfilmentSummary?: InvoiceFulfilmentSummary;
  groupedLines: InvoicePreviewGroupedLine[];
  regularSubscriptionSubtotalPaise: number;
  extraDeliveriesSubtotalPaise: number;
  deliverySubtotalPaise: number;
  additionalChargePaise: number;
  discountPaise: number;
  invoiceTotalPaise: number;
  previousOutstandingSnapshotPaise: number;
  availableAdvanceSnapshotPaise: number;
  projectedAdvanceAppliedPaise: number;
  projectedPayableAfterAdvancePaise: number;
  preCutoverExcludedCount: number;
  preCutoverExcludedAmountPaise?: number;
  preCutoverDates?: string[];
  completenessSummary?: {
    expectedOccurrencesCount: number;
    generatedOccurrencesCount: number;
    suppressedOccurrencesCount: number;
    missingOccurrencesCount: number;
    missingHomeDeliveryOccurrencesCount?: number;
    missingPickupOccurrencesCount?: number;
    pendingPickupOccurrencesCount?: number;
    conflictingOccurrencesCount?: number;
    missingOccurrences: BillingCompletenessResponse['missingOccurrences'];
  };
  pendingItemsCount: number;
  pendingPickupItemsCount?: number;
  conflictingItemsCount?: number;
  rateUnavailableItemsCount: number;
  existingRegularInvoice: {
    _id: string;
    invoiceNumber: string | null;
    invoiceTotalPaise: number;
  } | null;
  sourceItems: Array<{
    deliveryItemId: string;
    deliveryDate: string;
    deliveryShift: 'MORNING' | 'EVENING';
    sourceType: 'RECURRING_SUBSCRIPTION' | 'EXTRA_ORDER';
    fulfilmentMode?: FulfilmentMode;
    pickupStatus?: PickupItemStatus | null;
    extraQuantityBase?: number;
    productNameSnapshot: string;
    displayUnitSnapshot: ProductDisplayUnit;
    deliveredQuantityBase: number;
    pricePaiseSnapshot: number;
    pricingQuantityBaseSnapshot: number;
    pricingModeSnapshot: string;
    actualAmountPaise: number;
  }>;
}

export interface InvoiceRecord {
  _id: string;
  shopId: string;
  customerId: string;
  billingPeriodId: string;
  billingMonth: string;
  invoiceNumber: string | null;
  invoiceType: InvoiceType;
  supplementsInvoiceId?: string | null;
  reissuedFromInvoiceId?: string | null;
  invoiceStatus: InvoiceStatus;
  issueDate: string;
  dueDate: string;
  periodStartDate: string;
  periodEndDateExclusive: string;
  customerSnapshot: InvoicePreviewResponse['customerSnapshot'];
  shopSnapshot: InvoicePreviewResponse['shopSnapshot'];
  currency: string;
  deliverySubtotalPaise: number;
  additionalChargePaise: number;
  discountPaise: number;
  invoiceTotalPaise: number;
  previousBalanceSnapshotPaise: number;
  availableAdvanceSnapshotPaise: number;
  advanceAppliedPaiseAtIssue: number;
  payableAfterAdvanceSnapshotPaise: number;
  deliveredCalendarDaysCount: number;
  deliveredVisitsCount: number;
  sourceDeliveryItemCount: number;
  homeDeliveryItemCount?: number;
  storePickupItemCount?: number;
  homeDeliverySubtotalPaise?: number;
  storePickupSubtotalPaise?: number;
  fulfilmentComposition?: 'HOME_DELIVERY' | 'STORE_PICKUP' | 'MIXED';
  notes?: string | null;
  voidedAt?: string | null;
  voidReason?: string | null;
  postedAt?: string | null;
  allocatedAmountPaise: number;
  remainingAmountPaise: number;
  paymentStatus: InvoicePaymentStatus;
  isOverdue: boolean;
  daysOverdue: number;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface InvoiceLineRecord {
  _id: string;
  lineType: 'DELIVERY' | 'DELIVERY_GROUP' | 'ADDITIONAL_CHARGE' | 'DISCOUNT';
  fulfilmentMode?: FulfilmentMode;
  productId?: string | null;
  productNameSnapshot?: string | null;
  baseUnit?: ProductBaseUnit | null;
  displayUnit?: ProductDisplayUnit | null;
  quantityBase?: number | null;
  ratePaise?: number | null;
  pricingQuantityBase?: number | null;
  pricingModeSnapshot?: string | null;
  deliveredOccurrenceCount?: number;
  description: string;
  lineAmountPaise: number;
}

export interface InvoiceDeliverySourceRecord {
  _id: string;
  deliveryItemId: string;
  deliveryDate: string;
  deliveryShift: 'MORNING' | 'EVENING';
  sourceType: 'RECURRING_SUBSCRIPTION' | 'EXTRA_ORDER';
  fulfilmentMode?: FulfilmentMode;
  pickupStatusSnapshot?: string | null;
  extraQuantityBase?: number;
  productNameSnapshot: string;
  baseUnitSnapshot: ProductBaseUnit;
  displayUnitSnapshot: ProductDisplayUnit;
  deliveredQuantityBase: number;
  pricePaiseSnapshot: number;
  pricingQuantityBaseSnapshot: number;
  actualAmountPaise: number;
  sourceStatus: 'ACTIVE' | 'VOIDED';
}

export interface PaymentAllocationRecord {
  _id: string;
  creditSourceType: AllocationCreditSourceType;
  creditSourceId: string;
  targetType: AllocationTargetType;
  targetId: string;
  allocatedAmountPaise: number;
  allocationDate: string;
  allocationStatus: 'ACTIVE' | 'REVERSED';
  reversalReason?: string | null;
  createdAt: string;
  invoice?: {
    _id: string;
    invoiceNumber: string | null;
    billingMonth: string;
    invoiceTotalPaise: number;
  } | null;
}

export interface FinancialAuditEventRecord {
  _id: string;
  entityType: string;
  entityId: string;
  eventType: string;
  businessDate?: string | null;
  reason?: string | null;
  createdAt: string;
}

export interface AuthoritativeObligation {
  targetType: AllocationTargetType;
  targetId: string;
  label: string;
  businessDate: string | null;
  dueDate: string | null;
  originalAmountPaise: number;
  allocatedAmountPaise: number;
  remainingAmountPaise: number;
  isOverdue: boolean;
  daysOverdue: number;
}

export interface AuthoritativeCreditSource {
  creditSourceType: AllocationCreditSourceType;
  creditSourceId: string;
  label: string;
  businessDate: string;
  originalAmountPaise: number;
  allocatedAmountPaise: number;
  refundedAmountPaise: number;
  availableAmountPaise: number;
  isRefundable?: boolean;
}

export interface AuthoritativeCustomerAccountSnapshot {
  customerId: string;
  openingBalanceType: string;
  openingBalancePaise: number;
  openingBalanceAsOfDate: string | null;
  openingBalanceConsumed: boolean;
  openingDuesOriginalPaise: number;
  openingDuesRemainingPaise: number;
  openingAdvancesOriginalPaise: number;
  totalPostedInvoiceChargesPaise: number;
  totalVoidedInvoiceReversalsPaise: number;
  totalDebitAdjustmentsPaise: number;
  totalCreditAdjustmentsPaise: number;
  totalValidPaymentsPaise: number;
  totalPaymentReversalsPaise: number;
  totalRefundsPaise: number;
  totalDebitsPaise: number;
  totalCreditsPaise: number;
  netBalancePaise: number;
  outstandingInvoicesPaise: number;
  outstandingDebitAdjustmentsPaise: number;
  outstandingObligationsPaise: number;
  unappliedAdvancePaise: number;
  refundableAdvancePaise?: number;
  nonRefundableCreditPaise?: number;
  invariantsSatisfied: boolean;
  obligations: AuthoritativeObligation[];
  creditSources: AuthoritativeCreditSource[];
  lastTransactionAt: string | null;
}

export interface InvoiceDetailResponse {
  invoice: InvoiceRecord;
  fulfilmentSummary?: InvoiceFulfilmentSummary;
  lines: InvoiceLineRecord[];
  sourceDeliveries: InvoiceDeliverySourceRecord[];
  allocations: PaymentAllocationRecord[];
  billingPeriod: BillingPeriodRecord | null;
  customerAccount: AuthoritativeCustomerAccountSnapshot;
  supplementalInvoices: Array<{
    _id: string;
    invoiceNumber: string | null;
    invoiceStatus: InvoiceStatus;
    invoiceTotalPaise: number;
    issueDate: string;
  }>;
  unbilledDeliveriesInMonthCount: number;
  auditHistory: FinancialAuditEventRecord[];
}

export interface BulkBillingJobItemRecord {
  customerId: string;
  customerCode: string;
  customerName: string;
  status: 'PENDING' | 'GENERATED' | 'ALREADY_GENERATED' | 'SKIPPED' | 'FAILED';
  invoiceId?: string | null;
  invoiceNumber?: string | null;
  invoiceTotalPaise?: number | null;
  errorCode?: string | null;
  reason?: string | null;
}

export interface BulkBillingJobRecord {
  _id: string;
  jobNumber: string;
  billingMonth: string;
  issueDate: string;
  dueDate: string;
  status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'PARTIAL' | 'FAILED';
  totalSelected: number;
  generatedCount: number;
  alreadyGeneratedCount: number;
  skippedCount: number;
  failedCount: number;
  remainingCount: number;
  items?: BulkBillingJobItemRecord[];
  completedAt?: string | null;
  createdAt: string;
}

export interface CustomerAccountOverviewResponse {
  customer: CustomerRecord;
  account: AuthoritativeCustomerAccountSnapshot;
  currentMonthUnbilledDeliveredPaise: number;
  currentMonthUnbilledDeliveredCount: number;
  latestInvoice: InvoiceRecord | null;
  latestPayment: CustomerPaymentRecord | null;
}

export interface CustomerLedgerEntryRow {
  _id: string;
  entryNumber: string;
  entryType: string;
  direction: LedgerDirection;
  amountPaise: number;
  businessDate: string;
  postedAt: string;
  sourceType: string;
  sourceId: string;
  relatedInvoiceId?: string | null;
  description: string;
  debitPaise: number;
  creditPaise: number;
  runningBalancePaise: number;
  runningBalanceLabel: 'DUE' | 'ADVANCE' | 'SETTLED';
}

export interface CustomerLedgerResponse {
  customer: CustomerRecord;
  fromDate: string | null;
  toDate: string | null;
  openingBalanceBeforeRangePaise: number;
  openingBalanceBeforeRangeLabel: 'DUE' | 'ADVANCE' | 'SETTLED';
  periodDebitsPaise: number;
  periodCreditsPaise: number;
  closingBalancePaise: number;
  items: CustomerLedgerEntryRow[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface PaymentPreviewResponse {
  previewOnly: boolean;
  allocationStrategy: PaymentAllocationStrategy;
  amountPaise: number;
  currentNetBalancePaise: number;
  projectedNetBalancePaise: number;
  openObligations: AuthoritativeObligation[];
  plannedAllocations: Array<{
    targetType: AllocationTargetType;
    targetId: string;
    label: string;
    allocatedAmountPaise: number;
    remainingBeforePaise: number;
    remainingAfterPaise: number;
  }>;
  totalAllocatedPaise: number;
  unappliedAdvanceAddedPaise: number;
}

export interface CustomerPaymentRecord {
  _id: string;
  shopId: string;
  customerId: string;
  paymentNumber: string;
  amountPaise: number;
  currency: string;
  paymentDate: string;
  paymentMethod: PaymentMethod;
  referenceNumber?: string | null;
  paymentStatus: PaymentStatus;
  notes?: string | null;
  collectedByEmployeeId?: string | null;
  reversedAt?: string | null;
  reversalReason?: string | null;
  version: number;
  createdAt: string;
  customer?: {
    _id: string;
    customerCode: string;
    fullName: string;
    mobile?: string;
    addressLine1?: string;
    city?: string;
    state?: string;
  } | null;
  allocatedAmountPaise: number;
  refundedAmountPaise: number;
  unappliedAmountPaise: number;
}

export interface PaymentDetailResponse {
  payment: CustomerPaymentRecord;
  customer: CustomerPaymentRecord['customer'];
  allocations: PaymentAllocationRecord[];
  refunds: CustomerRefundRecord[];
  customerAccount: AuthoritativeCustomerAccountSnapshot;
  auditHistory: FinancialAuditEventRecord[];
}

export interface FinancialAdjustmentRecord {
  _id: string;
  adjustmentNumber: string;
  customerId: string;
  adjustmentKind: AdjustmentKind;
  direction: LedgerDirection;
  amountPaise: number;
  effectiveDate: string;
  reason: string;
  relatedInvoiceId?: string | null;
  isRefundableCredit?: boolean;
  status: 'POSTED' | 'REVERSED';
  reversedAt?: string | null;
  reversalReason?: string | null;
  version: number;
  createdAt: string;
}

export interface CustomerRefundRecord {
  _id: string;
  refundNumber: string;
  customerId: string;
  amountPaise: number;
  refundDate: string;
  refundMethod: PaymentMethod;
  referenceNumber?: string | null;
  reason: string;
  sourceCreditType: AllocationCreditSourceType;
  sourceCreditId: string;
  sourceAllocations?: Array<{
    sourceCreditType: AllocationCreditSourceType;
    sourceCreditId: string;
    amountPaise: number;
  }>;
  refundStatus: string;
  createdAt: string;
}

export interface OpeningBalanceMigrationPreviewItem {
  customerId: string;
  customerCode: string;
  fullName: string;
  status: CustomerStatus;
  openingBalanceType: OpeningBalanceType;
  openingBalancePaise: number;
  openingBalanceAsOfDate: string | null;
  openingBalanceConsumed: boolean;
  hasLedgerEntry: boolean;
  ledgerEntryNumber: string | null;
  isAnomaly: boolean;
  isInvalid: boolean;
  preCutoverUnbilledDeliveriesCount: number;
  preCutoverUnbilledDeliveriesAmountPaise: number;
}

export interface OpeningBalanceMigrationPreviewResponse {
  cutoverConvention: string;
  summary: {
    totalReviewedCustomers: number;
    pendingDuesCount: number;
    pendingAdvancesCount: number;
    totalPendingDuesPaise: number;
    totalPendingAdvancesPaise: number;
    alreadyConsumedCount: number;
    anomalousCount: number;
    overlapCount: number;
  };
  items: OpeningBalanceMigrationPreviewItem[];
}

export interface ExpenseCategoryRecord {
  _id: string;
  name: string;
  categoryCode: string;
  status: ExpenseCategoryStatus;
  isDefault: boolean;
}

export interface ExpenseRecord {
  _id: string;
  expenseNumber: string;
  expenseCategoryId: string;
  categoryNameSnapshot: string;
  expenseDate: string;
  amountPaise: number;
  currency: string;
  paymentMethod: PaymentMethod;
  vendorName?: string | null;
  referenceNumber?: string | null;
  description?: string | null;
  expenseStatus: ExpenseStatus;
  reversedAt?: string | null;
  reversalReason?: string | null;
  version: number;
  createdAt: string;
}

export interface FinanceDashboardResponse {
  month: string;
  currentMonth: string;
  billingPeriodStatus: BillingPeriodStatus;
  historyBasis?: 'CURRENT_CORRECTED_HISTORY';
  historyNote?: string;
  metrics: {
    totalCustomerOutstandingDuesPaise: number;
    totalCustomerAdvanceCreditsPaise: number;
    customersWithPendingDuesCount: number;
    customersWithAdvanceBalanceCount: number;
    totalOverdueReceivablesPaise: number;
    overdueInvoicesCount: number;
    monthBilledAmountPaise: number;
    monthPostedInvoicesCount: number;
    monthCollectedAmountPaise: number;
    monthPaymentsCount: number;
    todayCollectedAmountPaise?: number;
    todayPaymentsCount?: number;
    monthExpensesTotalPaise: number;
    monthExpensesCount: number;
    monthRefundsTotalPaise: number;
    netRecordedCashMovementPaise?: number;
    simplifiedOperatingSurplusPaise: number;
    monthUnbilledDeliveredPaise: number;
    monthUnbilledDeliveredCount: number;
    currentMonthUnbilledDeliveredPaise: number;
    currentMonthUnbilledDeliveredCount: number;
    cashCollectedPaise: number;
    upiCollectedPaise: number;
    chequeCollectedPaise?: number;
    bankAndOtherCollectedPaise: number;
    pendingUnbilledCount: number;
    unmigratedOpeningBalancesCount: number;
  };
}

export interface OutstandingDuesReportResponse {
  totalOutstandingPaise: number;
  customersCount: number;
  aging: {
    openingDuesPaise: number;
    notYetDuePaise: number;
    overdue1to30Paise: number;
    overdue31to60Paise: number;
    overdue61to90Paise: number;
    overdueOver90Paise: number;
  };
  items: Array<{
    customerId: string;
    customerCode: string;
    fullName: string;
    mobile: string;
    status: CustomerStatus;
    netBalancePaise: number;
    outstandingObligationsPaise: number;
    unappliedAdvancePaise: number;
    openingDuePaise: number;
    notYetDuePaise: number;
    overduePaise: number;
    maxDaysOverdue: number;
  }>;
}

export interface CollectionsReportResponse {
  fromDate: string;
  toDate: string;
  historyBasis?: 'CURRENT_CORRECTED_HISTORY';
  historyNote?: string;
  summary: {
    totalCollectedPaise: number;
    paymentsCount: number;
    previousMonthDuesCollectedPaise: number;
    currentPeriodDuesCollectedPaise: number;
    advanceOrUnappliedCollectedPaise: number;
  };
  byMethod: Array<{ method: PaymentMethod; count: number; amountPaise: number }>;
  items: Array<
    CustomerPaymentRecord & {
      previousMonthDuesPaise: number;
      currentPeriodDuesPaise: number;
    }
  >;
}

export interface AdvancesReportResponse {
  totalAdvanceBalancePaise: number;
  customersCount: number;
  items: Array<{
    customerId: string;
    customerCode: string;
    fullName: string;
    mobile: string;
    status: CustomerStatus;
    unappliedAdvancePaise: number;
    netBalancePaise: number;
    creditSources: AuthoritativeCreditSource[];
  }>;
}

export interface ExpensesReportResponse {
  fromDate: string;
  toDate: string;
  summary: {
    totalExpensesPaise: number;
    expensesCount: number;
  };
  byCategory: Array<{
    categoryName: string;
    count: number;
    amountPaise: number;
  }>;
  byMethod: Array<{
    method: PaymentMethod;
    count: number;
    amountPaise: number;
  }>;
  items: ExpenseRecord[];
}

export interface CashMovementReportResponse {
  fromDate: string;
  toDate: string;
  historyBasis?: 'CURRENT_CORRECTED_HISTORY';
  historyNote?: string;
  summary: {
    totalInflowPaise: number;
    totalExpensesOutflowPaise: number;
    totalRefundsOutflowPaise: number;
    totalOutflowPaise: number;
    netRecordedCashMovementPaise?: number;
    netCashFlowPaise: number;
  };
  byMethod: Array<{
    method: PaymentMethod;
    inflowPaise: number;
    outflowPaise: number;
    netPaise: number;
  }>;
}

export type ReportFulfilmentModeFilter = 'ALL' | 'HOME_DELIVERY' | 'STORE_PICKUP';

export interface UnbilledDeliveriesReportResponse {
  billingMonth: string | null;
  fulfilmentMode?: ReportFulfilmentModeFilter;
  summary: {
    itemsCount: number;
    totalUnbilledPaise: number;
    preCutoverCount: number;
    preCutoverPaise: number;
    billableCount: number;
    billablePaise: number;
    homeDeliveryCount?: number;
    homeDeliveryPaise?: number;
    storePickupCount?: number;
    storePickupPaise?: number;
  };
  items: Array<{
    _id: string;
    deliveryDate: string;
    deliveryShift: 'MORNING' | 'EVENING';
    fulfilmentMode?: FulfilmentMode;
    pickupStatus?: string | null;
    extraQuantityBase?: number;
    productNameSnapshot: string;
    displayUnitSnapshot: ProductDisplayUnit;
    deliveredQuantityBase: number;
    actualAmountPaise: number;
    isPreCutover: boolean;
    customer?: {
      _id: string;
      customerCode: string;
      fullName: string;
      mobile: string;
    } | null;
  }>;
}

export interface FulfilmentOperationsReportResponse {
  fromDate: string;
  toDate: string;
  fulfilmentMode: ReportFulfilmentModeFilter;
  shift: 'ALL' | 'MORNING' | 'EVENING';
  summary: {
    totalItemsCount: number;
    homeDeliveryScheduledCount: number;
    homeDeliveryDeliveredCount: number;
    homeDeliveryPendingCount: number;
    homeDeliveryNotDeliveredCount: number;
    homeDeliveryCancelledCount: number;
    pickupScheduledCount: number;
    pickupCollectedCount: number;
    pickupPartiallyCollectedCount: number;
    pickupPendingCount: number;
    pickupNotCollectedCount: number;
    pickupCancelledCount: number;
    totalScheduledQuantityBase: number;
    totalActualQuantityBase: number;
    totalExtraIncludedQuantityBase: number;
    pickupPartialShortfallQuantityBase: number;
    totalCancelledQuantityBase: number;
    totalNotCollectedOrDeliveredQuantityBase: number;
    homeDeliverySupplyValuePaise: number;
    storePickupSupplyValuePaise: number;
    combinedMilkSupplyValuePaise: number;
  };
  dailySeries: Array<{
    date: string;
    homeDeliveryScheduledCount: number;
    homeDeliveryDeliveredCount: number;
    pickupScheduledCount: number;
    pickupCollectedCount: number;
    pickupPartiallyCollectedCount: number;
    pendingCount: number;
    notCollectedOrDeliveredCount: number;
    cancelledCount: number;
    scheduledQuantityBase: number;
    actualQuantityBase: number;
    extraIncludedQuantityBase: number;
    supplyValuePaise: number;
  }>;
  subscriptionModes: {
    totals: {
      totalActiveOrPaused: number;
      homeDeliveryCount: number;
      storePickupCount: number;
      hybridCount: number;
      activeCount: number;
      pausedCount: number;
    };
    items: Array<{
      subscriptionId: string;
      subscriptionCode: string;
      customerId: string;
      customerCode: string;
      customerName: string;
      customerMobile: string;
      productName: string;
      deliveryShift: string;
      quantityBase: number;
      baseUnit: ProductBaseUnit;
      displayUnit: ProductDisplayUnit;
      status: string;
      fulfilmentMode: string;
      hybridDefaultMode: string | null;
    }>;
  };
  employeeActivity: Array<{
    employeeProfileId: string | null;
    userId: string;
    employeeCode: string;
    fullName: string;
    operationalResponsibility: string;
    homeDeliveryCompletedCount: number;
    homeDeliveryNotDeliveredCount: number;
    homeDeliveryQuantityBase: number;
    pickupCollectedCount: number;
    pickupPartiallyCollectedCount: number;
    pickupNotCollectedCount: number;
    pickupQuantityBase: number;
    totalActionsCount: number;
  }>;
  productConsumption: Array<{
    productId: string;
    productName: string;
    baseUnit: ProductBaseUnit;
    displayUnit: ProductDisplayUnit;
    scheduledQuantityBase: number;
    homeDeliveredQuantityBase: number;
    pickupCollectedQuantityBase: number;
    combinedActualQuantityBase: number;
    extraIncludedQuantityBase: number;
    notDeliveredQuantityBase: number;
    notCollectedQuantityBase: number;
    cancelledQuantityBase: number;
    homeDeliveryCount: number;
    pickupCount: number;
    supplyValuePaise: number;
  }>;
  pendingAndUncollected: Array<{
    itemId: string;
    deliveryDate: string;
    deliveryShift: string;
    fulfilmentMode: FulfilmentMode;
    status: string;
    pickupStatus: string | null;
    customerId: string;
    customerCode: string;
    customerName: string;
    productName: string;
    baseUnit: ProductBaseUnit;
    displayUnit: ProductDisplayUnit;
    scheduledQuantityBase: number;
    deliveredQuantityBase: number;
    uncollectedOrPendingQuantityBase: number;
    reason: string | null;
  }>;
}

export interface FinancialReconciliationReportResponse {
  checkedAt: string;
  healthy: boolean;
  summary: {
    customersChecked: number;
    invoicesChecked: number;
    paymentsChecked: number;
    adjustmentsChecked: number;
    refundsChecked: number;
    lockedDeliveryItemsChecked: number;
    errorCount: number;
    warningCount: number;
  };
  anomalies: Array<{
    invariantCode: string;
    severity: 'ERROR' | 'WARNING';
    entityType: string;
    entityId: string;
    message: string;
  }>;
}

export interface EmployeeCustomerBalanceResponse {
  customer: {
    _id: string;
    customerCode: string;
    fullName: string;
  };
  balance: {
    netBalancePaise: number;
    outstandingObligationsPaise: number;
    unappliedAdvancePaise: number;
    openingDuesRemainingPaise: number;
    outstandingInvoicesPaise: number;
  };
}

export type WhatsAppShareType =
  | 'MONTHLY_INVOICE'
  | 'PAYMENT_RECEIPT'
  | 'REFUND_RECEIPT'
  | 'OUTSTANDING_REMINDER'
  | 'ADVANCE_BALANCE'
  | 'ACCOUNT_STATEMENT';

export type StatementBalanceLabel = 'DUE' | 'ADVANCE' | 'SETTLED';

export interface StatementTransactionRow {
  _id: string;
  businessDate: string;
  postedAt: string;
  entryNumber: string;
  referenceNumber: string;
  entryType: string;
  sourceType: string;
  sourceId: string;
  relatedInvoiceId: string | null;
  description: string;
  debitPaise: number;
  creditPaise: number;
  runningBalancePaise: number;
  runningBalanceLabel: StatementBalanceLabel;
}

export interface CustomerAccountStatementSummary {
  openingBalanceBeforeRangePaise: number;
  openingBalanceBeforeRangeLabel: StatementBalanceLabel;
  postedInvoicesPaise: number;
  voidedInvoiceReversalsPaise: number;
  totalBilledPaise: number;
  paymentsReceivedPaise: number;
  paymentReversalsPaise: number;
  totalPaymentsPaise: number;
  debitAdjustmentsPaise: number;
  creditAdjustmentsPaise: number;
  adjustmentReversalsDebitPaise: number;
  adjustmentReversalsCreditPaise: number;
  totalAdjustmentsNetPaise: number;
  totalRefundsPaise: number;
  periodDebitsPaise: number;
  periodCreditsPaise: number;
  closingBalanceAtEndDatePaise: number;
  closingBalanceAtEndDateLabel: StatementBalanceLabel;
  currentAccountBalancePaise: number;
  currentAccountBalanceLabel: StatementBalanceLabel;
  currentOutstandingObligationsPaise: number;
  currentUnappliedAdvancePaise: number;
  hasActivityAfterEndDate: boolean;
  hasClosingVsCurrentDifference: boolean;
  transactionsCount: number;
}

export interface CustomerAccountStatementResponse {
  customer: {
    _id: string;
    customerCode: string;
    fullName: string;
    mobile: string;
    whatsappNumber: string | null;
    addressLine1: string;
    locality: string | null;
    city: string;
    state: string;
    postalCode: string | null;
    status: CustomerStatus;
    customerSince: string;
    openingBalanceType: OpeningBalanceType;
    openingBalancePaise: number;
    openingBalanceAsOfDate: string | null;
    openingBalanceConsumed: boolean;
  };
  period: {
    fromDate: string;
    toDate: string;
    timeZone: 'Asia/Kolkata';
  };
  generatedAt: string;
  summary: CustomerAccountStatementSummary;
  transactions: StatementTransactionRow[];
  unmigratedOpeningBalance: {
    present: boolean;
    type: OpeningBalanceType;
    amountPaise: number;
    asOfDate: string | null;
  };
  reconciliationVerified: true;
}

export interface WhatsAppSharePrepareResponse {
  shareType: WhatsAppShareType;
  customer: {
    customerId: string;
    customerCode: string;
    fullName: string;
    mobile: string;
    whatsappNumber: string | null;
  };
  phone: {
    valid: boolean;
    raw: string;
    internationalNumber: string | null;
    countryKind: 'INDIA' | 'INTERNATIONAL' | null;
    error: string | null;
    sourceField: 'whatsappNumber' | 'mobile' | 'none';
  };
  shop: {
    displayName: string;
    contactMobile: string | null;
    upiId: string | null;
    upiPayeeName: string | null;
    includeUpiPaymentInstructions: boolean;
  };
  document: {
    title: string;
    documentNumber: string | null;
    billingMonth: string | null;
    dueDate: string | null;
    dateLabel: string | null;
    statusLabel: string;
    pdfPath: string | null;
    pdfSuggestedFilename: string | null;
  };
  amountsSummary: {
    originalInvoiceAmountPaise: number | null;
    invoiceRemainingAmountPaise: number | null;
    paymentAmountPaise: number | null;
    refundAmountPaise: number | null;
    currentOutstandingBalancePaise: number;
    customerNetBalancePaise: number;
    unappliedAdvancePaise: number;
    hasDifferentInvoiceAndCurrentBalance: boolean;
    statementOpeningBalancePaise?: number | null;
    statementClosingBalancePaise?: number | null;
    statementBilledPaise?: number | null;
    statementPaymentsPaise?: number | null;
    statementRefundsPaise?: number | null;
  };
  renderedMessage: string;
  defaultMessage: string;
  whatsappUrl: string | null;
}

export type OnboardingStepKey =
  | 'SHOP_PROFILE'
  | 'SUBSCRIPTION_REVIEW'
  | 'MILK_PRODUCTS'
  | 'TEAM_AND_ROUTES'
  | 'CUSTOMERS'
  | 'MILK_SUBSCRIPTIONS'
  | 'BRANDING_AND_LAUNCH';

export type OnboardingStepStatus =
  | 'COMPLETED'
  | 'IN_PROGRESS'
  | 'SKIPPED'
  | 'PENDING';

export interface OnboardingStepState {
  stepNumber: number;
  key: OnboardingStepKey;
  title: string;
  description: string;
  required: boolean;
  canSkip: boolean;
  status: OnboardingStepStatus;
  completedCount?: number;
  detailText: string;
  actionPath: string;
}

export interface ShopOnboardingState {
  shopId: string;
  shopName: string;
  shopCode: string;
  isOperationalShop: boolean;
  isLegacyShopWithoutOnboarding: boolean;
  checklistVisible: boolean;
  isCompleted: boolean;
  isDismissed: boolean;
  currentStep: number;
  nextIncompleteStep: number | null;
  completedStepsCount: number;
  totalStepsCount: number;
  progressPercent: number;
  onboarding: {
    currentStep: number;
    profileConfirmedAt: string | null;
    subscriptionReviewedAt: string | null;
    skippedSteps: OnboardingStepKey[];
    dismissedAt: string | null;
    completedAt: string | null;
    lastSavedAt: string | null;
  };
  subscriptionSummary: {
    planCode: string;
    planName: string;
    monthlyPricePaise: number;
    effectiveStatus: SubscriptionStatus;
    isTrial: boolean;
    trialEndsAt: string | null;
    activeEndDate: string | null;
    daysRemaining: number;
    customerLimit: number;
    employeeLimit: number;
    pendingPaymentsCount: number;
  };
  summary: {
    activeProductsCount: number;
    productsWithRateCount: number;
    productsWithoutRateCount: number;
    activeEmployeesCount: number;
    activeRoutesCount: number;
    scheduledHolidaysCount: number;
    totalCustomersCount: number;
    activeOrPausedCustomersCount: number;
    customersWithOpeningBalanceCount: number;
    activeOrPausedSubscriptionsCount: number;
    subscribedCustomersCount: number;
    hasLogo: boolean;
    hasShopUpiQrConfigured: boolean;
    hasCustomWhatsappTemplates: boolean;
    morningDeliveryEnabled: boolean;
    eveningDeliveryEnabled: boolean;
  };
  moduleEntitlements?: ResolvedShopModuleEntitlements;
  steps: OnboardingStepState[];
  recentProducts: Array<{
    _id: string;
    productCode: string;
    name: string;
    category: string;
    baseUnit: string;
    displayUnit: string;
    minimumQuantityBase: number;
    quantityStepBase: number;
    currentRatePaise: number | null;
    pricingQuantityBase: number | null;
  }>;
  recentEmployees: Array<{
    _id: string;
    employeeCode: string;
    fullName: string;
    mobile: string;
    preferredShift: string;
  }>;
  recentRoutes: Array<{
    _id: string;
    routeCode: string;
    routeName: string;
    locality: string;
  }>;
  recentCustomers: Array<{
    _id: string;
    customerCode: string;
    fullName: string;
    mobile: string;
    locality: string | null;
    status: string;
    preferredShift: string;
    openingBalancePaise: number;
    openingBalanceType: string;
  }>;
}

// Phase 8.9 Platform Analytics & Monitoring Types
export type AnalyticsPeriodType = 'MONTHLY' | 'QUARTERLY' | 'ANNUAL';

export type StorageAlertLevel =
  | 'NOMINAL'
  | 'NOTICE_60'
  | 'WARNING_80'
  | 'CRITICAL_90'
  | 'UNKNOWN';

export interface CollectionStorageMetric {
  name: string;
  statsAvailable: boolean;
  unavailableReason: string | null;
  documentCount: number | null;
  avgObjSizeBytes: number | null;
  logicalDataSizeBytes: number | null;
  compressedStorageSizeBytes: number | null;
  indexSizeBytes: number | null;
  logicalPlusIndexBytes?: number | null;
  totalAllocatedBytes: number | null;
}

export interface StorageGrowthEstimate {
  isEstimate: true;
  methodology: 'OBSERVED_RATE' | 'WORKLOAD_BENCHMARK' | 'UNAVAILABLE';
  estimatedMonthlyGrowthBytes: number | null;
  estimatedMonthsRemaining: number | null;
  projectedUpgradeDateIso: string | null;
  recommendedTierNote: string;
}

export interface AdminStorageMonitoringSnapshot {
  databaseName: string;
  scope?: 'DATABASE_ONLY';
  connected: boolean;
  statsAvailable: boolean;
  unavailableReason: string | null;
  cache: {
    cached: boolean;
    cachedAt: string | null;
    expiresAt: string | null;
    ttlMinutes: number;
  };
  measured: {
    collectionsCount: number | null;
    totalDocuments: number | null;
    logicalDataSizeBytes: number | null;
    compressedStorageSizeBytes: number | null;
    indexSizeBytes: number | null;
    compressedDiskFootprintBytes?: number | null;
    atlasM0QuotaFootprintBytes?: number | null;
    estimatedAtlasFootprintBytes: number | null;
  };
  quota: {
    scope?: 'DATABASE_ONLY';
    accountingBasis?: 'LOGICAL_DATA_PLUS_INDEXES';
    configuredQuotaMb: number;
    configuredQuotaBytes: number;
    utilizationPercent: number | null;
    remainingCapacityBytes: number | null;
    alertLevel: StorageAlertLevel;
    sharedClusterNote: string;
  };
  topCollections: CollectionStorageMetric[];
  collections: CollectionStorageMetric[];
  growthEstimate: StorageGrowthEstimate;
}

export interface AdminHealthMonitoringSnapshot {
  service: string;
  version: string;
  environment: string;
  status: string;
  ready: boolean;
  shuttingDown: boolean;
  uptimeSeconds: number;
  timestamp: string;
  database: {
    state: 'unconfigured' | 'connecting' | 'connected' | 'disconnected' | 'error';
    configured: boolean;
    ready: boolean;
    dbName: string;
    transactionsSupported: boolean;
    lastError: string | null;
  };
  foundation: {
    initialized: boolean;
    ready: boolean;
    failed: boolean;
    failureReason: string | null;
    indexIssuesCount: number;
  };
  coldStart: {
    scope: 'PROCESS_LOCAL';
    processStartedAt: string;
    processUptimeSeconds: number;
    isRecentColdStart: boolean;
    coldStartWindowSeconds: number;
    dbConnectDurationMs: number | null;
    note: string;
  };
  apiMetrics: {
    scope: 'PROCESS_LOCAL';
    note: string;
    totalRequests: number;
    successCount: number;
    clientErrorCount: number;
    serverErrorCount: number;
    errorRatePercent: number | null;
    sampleCount: number;
    avgLatencyMs: number | null;
    p95LatencyMs: number | null;
    maxLatencyMs: number | null;
  };
  recentErrors: Array<{
    id: string;
    timestamp: string;
    statusCode: number;
    code: string;
    method: string;
    path: string;
    message: string;
  }>;
  monitoringScopeNote: string;
}

export interface OperationalAlertItem {
  id: string;
  severity: 'CRITICAL' | 'WARNING' | 'INFO';
  category: 'STORAGE' | 'SUBSCRIPTIONS' | 'PAYMENTS' | 'DATABASE' | 'READINESS';
  title: string;
  description: string;
  metricText: string;
  actionPath: string;
  actionLabel: string;
}

export interface AdminAnalyticsOverviewResponse {
  generatedAt: string;
  cache: {
    analyticsCached: boolean;
    analyticsCachedAt: string;
    analyticsExpiresAt: string;
    storageCached: boolean;
    storageCachedAt: string | null;
    storageExpiresAt: string | null;
  };
  range: {
    period: AnalyticsPeriodType;
    label: string;
    timezone: 'Asia/Kolkata';
    startIso: string;
    endExclusiveIso: string;
  };
  stats: {
    totalShops: number;
    activeShops: number;
    inactiveShops: number;
    suspendedShops: number;
    trialShops: number;
    paidShops: number;
    gracePeriodShops: number;
    expiredShops: number;
  };
  revenueSummary: AdminSubscriptionRevenueSummary;
  upcomingRenewals: Array<{
    shopId: string;
    shopCode: string;
    shopName: string;
    ownerName: string;
    planName: string;
    effectiveStatus: SubscriptionStatus;
    activeEndDate: string;
    daysRemaining: number;
  }>;
  plans: PlanRecord[];
  business: {
    totalShops: number;
    activeShops: number;
    inactiveShops: number;
    suspendedShops: number;
    newlyRegisteredInPeriod: number;
    trialSubscriptions: number;
    paidSubscriptions: number;
    gracePeriodSubscriptions: number;
    expiredSubscriptions: number;
    suspendedSubscriptions: number;
    totalActiveCustomers: number;
    totalPausedCustomers: number;
    totalActiveEmployees: number;
    expiringIn7DaysCount: number;
    expiringIn14DaysCount: number;
    trialToPaidConversion: {
      convertedShopsCount: number;
      totalTrackedShopsCount: number;
      conversionRatePercent: number | null;
    };
    planDistribution: Array<{
      planId: string;
      planCode: string;
      name: string;
      monthlyPricePaise: number;
      isActive: boolean;
      maxCustomers: number;
      maxEmployees: number;
      totalShops: number;
      trialShops: number;
      paidActiveShops: number;
      gracePeriodShops: number;
      expiredShops: number;
    }>;
    monthlyRegistrations: Array<{
      month: string;
      label: string;
      newShopsCount: number;
    }>;
  };
  revenue: {
    verifiedRevenueTotalPaise: number;
    verifiedRevenueInPeriodPaise: number;
    verifiedRevenueThisMonthPaise: number;
    verifiedPaymentCountTotal: number;
    verifiedPaymentCountInPeriod: number;
    pendingVerificationCount: number;
    pendingVerificationAmountPaise: number;
    projectedActiveMrrPaise: number;
    projectedArrPaise: number;
    planWiseRevenue: Array<{
      planId: string;
      planCode: string;
      name: string;
      verifiedRevenueTotalPaise: number;
      verifiedRevenueInPeriodPaise: number;
      verifiedPaymentCountTotal: number;
      verifiedPaymentCountInPeriod: number;
      projectedMrrPaise: number;
      activePaidShopsCount: number;
    }>;
    monthlyTrends: Array<{
      month: string;
      label: string;
      verifiedRevenuePaise: number;
      verifiedPaymentCount: number;
      newShopRegistrations: number;
    }>;
    separationNote: string;
  };
  storage: AdminStorageMonitoringSnapshot;
  health: AdminHealthMonitoringSnapshot;
  alerts: OperationalAlertItem[];
}

export type BulkInvoiceDownloadFormat = 'COMBINED_PDF' | 'ZIP';

export type FulfilmentMode = 'HOME_DELIVERY' | 'STORE_PICKUP';

export type SubscriptionFulfilmentMode =
  | 'HOME_DELIVERY'
  | 'STORE_PICKUP'
  | 'HYBRID';

export type HybridShiftFulfilmentMap = Partial<
  Record<SubscriptionDeliveryShift, FulfilmentMode>
>;

export interface HybridFulfilmentSchedule {
  defaultMode: FulfilmentMode;
  shiftDefaults?: HybridShiftFulfilmentMap;
  weekdayModes?: Partial<Record<WeekdayName, FulfilmentMode>>;
  weekdayShiftModes?: Partial<Record<WeekdayName, HybridShiftFulfilmentMap>>;
}

export type FulfilmentResolutionSource =
  | 'TEMPORARY_OVERRIDE'
  | 'HYBRID_WEEKDAY_SHIFT'
  | 'HYBRID_WEEKDAY'
  | 'HYBRID_SHIFT_DEFAULT'
  | 'HYBRID_DEFAULT'
  | 'SUBSCRIPTION_REVISION'
  | 'SUBSCRIPTION'
  | 'LEGACY_DEFAULT';

export interface FulfilmentPreviewEntry {
  date: string;
  weekday: WeekdayName;
  shift: SubscriptionDeliveryShift;
  suppressed: boolean;
  suppressionReason: string | null;
  fulfilmentMode: FulfilmentMode;
  source: FulfilmentResolutionSource;
  overrideExceptionId: string | null;
  overrideReason: string | null;
  quantityOverrideBase: number | null;
}

export interface FulfilmentPreviewResponse {
  windowStart: string;
  windowEnd: string;
  days: number;
  fulfilmentMode: SubscriptionFulfilmentMode;
  entries: FulfilmentPreviewEntry[];
  summary: {
    totalOccurrences: number;
    homeDeliveryCount: number;
    storePickupCount: number;
    suppressedCount: number;
    overriddenCount: number;
  };
}

export type PickupItemStatus =
  | 'PENDING'
  | 'COLLECTED'
  | 'PARTIALLY_COLLECTED'
  | 'NOT_COLLECTED'
  | 'CANCELLED';

export type PickupStopStatus = PickupItemStatus;

export interface StorePickupSettings {
  enabled: boolean;
  morningPickupEnabled: boolean;
  eveningPickupEnabled: boolean;
  morningPickupWindow?: string | null;
  eveningPickupWindow?: string | null;
  pickupInstructions?: string | null;
}

export interface PickupItemRecord {
  _id: string;
  deliveryStopId: string;
  customerId: string;
  deliveryDate: string;
  deliveryShift: 'MORNING' | 'EVENING';
  fulfilmentMode: 'STORE_PICKUP';
  sourceType: 'RECURRING_SUBSCRIPTION' | 'EXTRA_ORDER' | 'MANUAL_ADJUSTMENT';
  subscriptionId: string | null;
  productId: string;
  productNameSnapshot: string;
  baseUnitSnapshot: 'ML' | 'GRAM' | 'PIECE' | 'PACKET';
  displayUnitSnapshot: 'ML' | 'LITRE' | 'GRAM' | 'KG' | 'PIECE' | 'PACKET';
  occurrenceKey: string;
  scheduledQuantityBase: number;
  deliveredQuantityBase: number;
  extraQuantityBase: number;
  status: 'PENDING' | 'DELIVERED' | 'NOT_DELIVERED' | 'CANCELLED';
  pickupStatus: PickupItemStatus;
  previousPickupStatus: PickupItemStatus | null;
  exceptionCode: DeliveryExceptionReason | null;
  completionReason: string | null;
  notes: string | null;
  collectedAt: string | null;
  collectedBy: string | null;
  collectedByName: string | null;
  billingLockStatus: DeliveryBillingLockStatus;
  version: number;
  canUndo: boolean;
  undoExpiresAt: string | null;
  // Owner-only pricing fields (always stripped for DELIVERY_EMPLOYEE)
  pricingModeSnapshot?: string | null;
  pricePaiseSnapshot?: number | null;
  pricingQuantityBaseSnapshot?: number;
  rateStatus?: DeliveryRateStatus;
  estimatedAmountPaise?: number | null;
  actualAmountPaise?: number | null;
}

export interface PickupStopRecord {
  _id: string;
  customerId: string;
  customerCode: string;
  customerNameSnapshot: string;
  customerMobileSnapshot: string;
  deliveryDate: string;
  deliveryShift: 'MORNING' | 'EVENING';
  fulfilmentMode: 'STORE_PICKUP';
  pickupStatus: PickupStopStatus;
  status: string;
  deliveryInstructionsSnapshot: string | null;
  version: number;
  items: PickupItemRecord[];
}

export interface DailyPickupSummary {
  scheduledStopsCount: number;
  scheduledCount: number;
  collectedCount: number;
  partiallyCollectedCount: number;
  pendingCount: number;
  notCollectedCount: number;
  cancelledCount: number;
}

export interface DailyPickupsResponse {
  date: string;
  shift: 'ALL' | 'MORNING' | 'EVENING';
  status: 'ALL' | PickupItemStatus;
  summary: DailyPickupSummary;
  pickupSettings: StorePickupSettings | null;
  stops: PickupStopRecord[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface GenerateDailyPickupsResponse {
  date: string;
  shift: 'ALL' | 'MORNING' | 'EVENING';
  createdStops: number;
  createdItems: number;
  skippedExisting: number;
  skippedSuppressed: number;
  skippedShiftDisabled: number;
  skippedHomeDeliveryConflict: number;
  skippedHybridConflict: number;
  totalEligible: number;
  replayed?: boolean;
}

export interface PickupEventRecord {
  _id: string;
  eventType: string;
  businessDate: string;
  actorUserId: string;
  actorName: string;
  actorRole: UserRole;
  previousValues: Record<string, unknown> | null;
  newValues: Record<string, unknown> | null;
  reason: string | null;
  createdAt: string;
}

export interface PickupItemHistoryResponse {
  itemId: string;
  productNameSnapshot: string;
  baseUnitSnapshot: 'ML' | 'GRAM' | 'PIECE' | 'PACKET';
  displayUnitSnapshot: 'ML' | 'LITRE' | 'GRAM' | 'KG' | 'PIECE' | 'PACKET';
  pickupStatus: PickupItemStatus;
  events: PickupEventRecord[];
}

export interface PosPermissions {
  canHandlePosSales: boolean;
  canViewPosCatalog: boolean;
  canCreatePosSale: boolean;
  canApplyPosDiscount: boolean;
  canCancelPosSale: boolean;
  canRefundPosSale: boolean;
  canAccessPosReceipts: boolean;
}

export interface ShopPosFoundationResponse {
  featureEnabled: boolean;
  shopPosEnabled: boolean;
  posEnabled: boolean;
  entitled?: boolean;
  entitlementStatus?: ModuleRuntimeStatus;
  blockingLayer?: ModuleBlockingLayer;
  blockingReason?: string | null;
  upcomingEntitlement?: ResolvedSingleModuleState['upcomingEntitlement'];
  expiresAt?: string | null;
  moduleEntitlements?: ResolvedSingleModuleState;
  foundationOnly: boolean;
  posSettings: ShopPosSettings;
  catalogReadiness: {
    todayDate: string;
    activeProductsCount: number;
    pricedTodayCount: number;
    unpricedTodayCount: number;
  };
  teamReadiness: {
    totalActiveEmployees: number;
    posEnabledEmployeesCount: number;
  };
  lifecycle: {
    saleStatuses: string[];
    paymentMethods: string[];
    customerModes: string[];
    auditActions: string[];
  };
  financialIsolation: {
    isolatedFromSubscriptions: boolean;
    isolatedFromMonthlyInvoices: boolean;
    isolatedFromCustomerLedger: boolean;
    isolatedFromDeliveryItems: boolean;
  };
}

export interface EmployeePosFoundationResponse {
  shopId: string;
  employeeProfileId: string;
  employeeCode: string;
  employeeName: string;
  operationalResponsibility: EmployeeResponsibilityMode;
  permissions: PosPermissions;
  featureEnabled: boolean;
  shopPosEnabled: boolean;
  posEnabled: boolean;
  entitled?: boolean;
  entitlementStatus?: ModuleRuntimeStatus;
  blockingLayer?: ModuleBlockingLayer;
  blockingReason?: string | null;
  moduleEntitlements?: ResolvedSingleModuleState;
  operationsAvailable: boolean;
  posModuleStatus: string;
  counterRules: {
    allowDiscounts: boolean;
    maxDiscountPercent: number;
    allowRegisteredCustomerAssociation: boolean;
    allowWalkInCredit: boolean;
    defaultReceiptPrefix: string;
  };
  invoiceAndLedgerIsolated: boolean;
  foundationOnly: boolean;
  auditActions: string[];
}

export interface EmployeePosCatalogItem {
  _id: string;
  productCode: string;
  name: string;
  category: ProductCategory;
  baseUnit: ProductBaseUnit;
  displayUnit: ProductDisplayUnit;
  pricingQuantityBase: number;
  minimumQuantityBase: number;
  quantityStepBase: number;
  availableForSubscriptions?: boolean;
  availableForPos?: boolean;
  hasValidEffectivePrice?: boolean;
  isSelectableForPos?: boolean;
  priceRecordId?: string | null;
  sellingPricePaise: number | null;
  priceEffectiveFromDate: string | null;
}

export type PosCatalogItem = EmployeePosCatalogItem;

export interface PosCounterRules {
  allowDiscounts: boolean;
  maxDiscountPercent: number;
  allowRegisteredCustomerAssociation: boolean;
  allowWalkInCredit: boolean;
  defaultReceiptPrefix: string;
}

export interface EmployeePosCatalogResponse {
  todayDate: string;
  foundationOnly: boolean;
  counterRules?: PosCounterRules;
  items: EmployeePosCatalogItem[];
}

export type PosCatalogResponse = EmployeePosCatalogResponse;

export interface PosCustomerOption {
  _id: string;
  customerCode: string;
  fullName: string;
  mobile: string;
  status: CustomerStatus;
}

export interface PosCustomerSearchResponse {
  allowed: boolean;
  items: PosCustomerOption[];
}

export interface PosBillingPreviewRequestItem {
  productId: string;
  quantityBase: number;
  expectedUnitPricePaise?: number;
  expectedPriceRecordId?: string;
}

export interface PosBillingPreviewRequest {
  items: PosBillingPreviewRequestItem[];
  customerMode: 'WALK_IN' | 'REGISTERED';
  customerId?: string | null;
  walkInLabel?: string | null;
  discount?: {
    mode: PosDiscountMode;
    value?: number;
  };
}

export interface PosBillingPreviewLine {
  productId: string;
  productCodeSnapshot: string;
  productNameSnapshot: string;
  categorySnapshot: ProductCategory;
  baseUnitSnapshot: ProductBaseUnit;
  displayUnitSnapshot: ProductDisplayUnit;
  pricingQuantityBaseSnapshot: number;
  priceRecordIdSnapshot: string | null;
  unitPricePaiseSnapshot: number;
  priceEffectiveFromDate: string;
  quantityBase: number;
  grossLineAmountPaise: number;
  priceChanged: boolean;
  previousUnitPricePaise: number | null;
}

export interface PosPriceChangeNotice {
  productId: string;
  productName: string;
  previousUnitPricePaise: number | null;
  currentUnitPricePaise: number;
  pricingQuantityBase: number;
}

export interface PosBillingPreviewResponse {
  previewOnly: boolean;
  persisted: boolean;
  previewDate: string;
  previewGeneratedAt: string;
  customerMode: 'WALK_IN' | 'REGISTERED';
  customer: PosCustomerOption | null;
  walkInLabel: string | null;
  items: PosBillingPreviewLine[];
  itemCount: number;
  subtotalPaise: number;
  discount: {
    mode: PosDiscountMode;
    requestedValue: number;
    appliedDiscountPaise: number;
    effectiveDiscountPercent: number;
    maxAllowedPercent: number;
    maxAllowedDiscountPaise: number;
    discountsAllowed: boolean;
  };
  totalPayablePaise: number;
  hasPriceChanges: boolean;
  priceChangeNotices: PosPriceChangeNotice[];
}

// Phase 8.15.5: Customer Portal Bills, Invoices, Payments, Refunds & Statements
export type CustomerBillPaymentStatus =
  | 'UNPAID'
  | 'PARTIALLY_PAID'
  | 'PAID'
  | 'VOIDED';

export type CustomerBalanceLabel = 'DUE' | 'ADVANCE' | 'SETTLED';

export interface CustomerBillInvoiceSummary {
  _id: string;
  invoiceNumber: string | null;
  billingMonth: string;
  invoiceType: InvoiceType;
  invoiceStatus: InvoiceStatus;
  issueDate: string;
  dueDate: string;
  periodStartDate: string;
  periodEndDateExclusive: string;
  currency: string;
  deliverySubtotalPaise: number;
  additionalChargePaise: number;
  discountPaise: number;
  invoiceTotalPaise: number;
  previousOutstandingSnapshotPaise: number;
  availableAdvanceSnapshotPaise: number;
  advanceAppliedPaiseAtIssue: number;
  allocatedAmountPaise: number;
  remainingPayablePaise: number;
  paymentStatus: CustomerBillPaymentStatus;
  isOverdue: boolean;
  daysOverdue: number;
  deliveredCalendarDaysCount: number;
  deliveredVisitsCount: number;
  sourceDeliveryItemCount: number;
  homeDeliveryItemCount: number | null;
  storePickupItemCount: number | null;
  voidedAt: string | null;
  voidReason: string | null;
}

export interface CustomerBillInvoiceLine {
  _id: string;
  lineType: 'DELIVERY' | 'ADDITIONAL_CHARGE' | 'DISCOUNT';
  fulfilmentMode: FulfilmentMode | null;
  productName: string | null;
  baseUnit: ProductBaseUnit | null;
  displayUnit: ProductDisplayUnit | null;
  quantityBase: number | null;
  ratePaise: number | null;
  pricingQuantityBase: number | null;
  pricingMode: 'STANDARD_RATE' | 'FIXED_RATE' | null;
  lineAmountPaise: number;
  deliveredOccurrenceCount: number;
  description: string;
}

export interface CustomerBillInvoiceAllocation {
  _id: string;
  allocationDate: string;
  allocatedAmountPaise: number;
  sourceLabel: string;
  sourceType: string;
}

export interface CustomerBillInvoiceDetailResponse {
  invoice: CustomerBillInvoiceSummary & {
    homeDeliverySubtotalPaise: number | null;
    storePickupSubtotalPaise: number | null;
    postedAt: string | null;
    customerSnapshot: {
      customerCode: string;
      fullName: string;
      mobile: string;
      addressLine1: string;
      locality: string | null;
      city: string;
      state: string;
      postalCode: string | null;
    } | null;
  };
  lines: CustomerBillInvoiceLine[];
  allocations: CustomerBillInvoiceAllocation[];
}

export interface CustomerBillsUpiInfo {
  available: boolean;
  payeeName: string | null;
  upiId: string | null;
  upiPaymentUri: string | null;
  qrDataUrl: string | null;
  bankPaymentInstructions: string | null;
  confirmationDisclaimer: string;
  ownershipDisclaimer: string | null;
}

export interface CustomerBillsOverviewResponse {
  customer: {
    _id: string;
    customerCode: string;
    fullName: string;
    status: string;
  };
  shop: {
    _id: string;
    shopCode: string;
    shopName: string;
    currency: string;
    status: string;
    mobile: string;
    whatsappNumber: string | null;
  };
  subscriptionState: {
    isReadOnly: boolean;
    status: string;
  };
  account: {
    netBalancePaise: number;
    balanceLabel: CustomerBalanceLabel;
    outstandingInvoicesPaise: number;
    outstandingDebitAdjustmentsPaise: number;
    openingDuesRemainingPaise: number;
    outstandingObligationsPaise: number;
    unappliedAdvancePaise: number;
    refundableAdvancePaise: number;
    nonRefundableCreditPaise: number;
    totalPostedInvoiceChargesPaise: number;
    totalValidPaymentsPaise: number;
    totalRefundsPaise: number;
  };
  latestInvoice: CustomerBillInvoiceSummary | null;
  counts: {
    issuedInvoicesCount: number;
    postedInvoicesCount: number;
    voidedInvoicesCount: number;
    paymentsCount: number;
    refundsCount: number;
  };
  upi: CustomerBillsUpiInfo;
}

export interface CustomerBillsPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface CustomerBillInvoicesListResponse {
  items: CustomerBillInvoiceSummary[];
  pagination: CustomerBillsPagination;
}

export interface CustomerBillPaymentItem {
  _id: string;
  paymentNumber: string;
  amountPaise: number;
  currency: string;
  paymentDate: string;
  paymentMethod: PaymentMethod;
  referenceNumber: string | null;
  paymentStatus: PaymentStatus;
  reversedAt: string | null;
  reversalReason: string | null;
}

export interface CustomerBillPaymentsListResponse {
  items: CustomerBillPaymentItem[];
  pagination: CustomerBillsPagination;
}

export interface CustomerBillRefundItem {
  _id: string;
  refundNumber: string;
  amountPaise: number;
  currency: string;
  refundDate: string;
  refundMethod: PaymentMethod;
  referenceNumber: string | null;
  reason: string;
  refundStatus: 'POSTED';
}

export interface CustomerBillRefundsListResponse {
  items: CustomerBillRefundItem[];
  pagination: CustomerBillsPagination;
}

export interface CustomerBillStatementTransactionRow {
  _id: string;
  businessDate: string;
  referenceNumber: string;
  entryType: string;
  description: string;
  debitPaise: number;
  creditPaise: number;
  runningBalancePaise: number;
  runningBalanceLabel: CustomerBalanceLabel;
}

export interface CustomerBillStatementResponse {
  period: {
    fromDate: string;
    toDate: string;
    timeZone: 'Asia/Kolkata';
  };
  generatedAt: string;
  summary: {
    openingBalanceBeforeRangePaise: number;
    openingBalanceBeforeRangeLabel: CustomerBalanceLabel;
    totalBilledPaise: number;
    totalPaymentsPaise: number;
    totalAdjustmentsNetPaise: number;
    totalRefundsPaise: number;
    periodDebitsPaise: number;
    periodCreditsPaise: number;
    closingBalanceAtEndDatePaise: number;
    closingBalanceAtEndDateLabel: CustomerBalanceLabel;
    currentAccountBalancePaise: number;
    currentAccountBalanceLabel: CustomerBalanceLabel;
    currentOutstandingObligationsPaise: number;
    currentUnappliedAdvancePaise: number;
    hasActivityAfterEndDate: boolean;
    transactionsCount: number;
  };
  transactions: CustomerBillStatementTransactionRow[];
  reconciliationVerified: boolean;
}

// ---------------------------------------------------------------------------
// Phase 9.7.2: In-App Notification Foundation
// ---------------------------------------------------------------------------
export type NotificationCategory =
  | 'DELIVERY'
  | 'BILLING'
  | 'PAYMENT'
  | 'REQUEST'
  | 'SCHEDULE'
  | 'ACCOUNT'
  | 'SECURITY'
  | 'SUBSCRIPTION'
  | 'SYSTEM';

export type NotificationPriority = 'LOW' | 'NORMAL' | 'HIGH' | 'CRITICAL';

export interface NotificationItem {
  _id: string;
  eventType: string;
  category: NotificationCategory;
  titleKey: string;
  bodyKey: string;
  params: Record<string, string | number | boolean>;
  priority: NotificationPriority;
  deepLink: string | null;
  readAt: string | null;
  createdAt: string;
  expiresAt: string;
}

export interface NotificationListResponse {
  items: NotificationItem[];
  unreadCount: number;
  nextCursor: string | null;
  hasMore: boolean;
}

export interface NotificationUnreadCountResponse {
  unreadCount: number;
}

export interface NotificationMarkReadResponse {
  notification: NotificationItem;
  unreadCount: number;
}

export interface NotificationMarkAllReadResponse {
  modifiedCount: number;
  unreadCount: number;
}

export interface NotificationQuietHours {
  enabled: boolean;
  startHhMm: string;
  endHhMm: string;
}

export interface NotificationPreferences {
  inAppEnabled: boolean;
  pushEnabled: boolean;
  categories: Record<NotificationCategory, boolean>;
  language: SupportedLocale;
  quietHours: NotificationQuietHours;
  updatedAt: string | null;
}

export interface UpdateNotificationPreferencesPayload {
  inAppEnabled?: boolean;
  pushEnabled?: boolean;
  categories?: Partial<Record<NotificationCategory, boolean>>;
  language?: SupportedLocale;
  quietHours?: Partial<NotificationQuietHours>;
}

export interface NotificationDeviceRecord {
  _id: string;
  installationId: string;
  tokenFingerprint: string;
  platform: 'ANDROID';
  language: SupportedLocale;
  deviceLabel: string | null;
  appVersion: string | null;
  status: string;
  lastActiveAt: string;
  createdAt: string;
}

export interface RegisterNotificationDevicePayload {
  token: string;
  installationId: string;
  platform?: 'ANDROID';
  language?: SupportedLocale;
  deviceLabel?: string | null;
  appVersion?: string | null;
}

export interface RegisterNotificationDeviceResponse {
  device: NotificationDeviceRecord;
  rotatedCount: number;
  evictedCount: number;
}


