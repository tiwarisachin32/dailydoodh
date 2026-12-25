export const USER_ROLES = {
  SUPER_ADMIN: 'SUPER_ADMIN',
  SHOP_OWNER: 'SHOP_OWNER',
  DELIVERY_EMPLOYEE: 'DELIVERY_EMPLOYEE',
  CUSTOMER: 'CUSTOMER',
} as const;

export type UserRole = (typeof USER_ROLES)[keyof typeof USER_ROLES];

export const CUSTOMER_PORTAL_ACCESS_STATUS = {
  NOT_ENABLED: 'NOT_ENABLED',
  ACTIVATION_PENDING: 'ACTIVATION_PENDING',
  ACTIVE: 'ACTIVE',
  SUSPENDED: 'SUSPENDED',
} as const;

export type CustomerPortalAccessStatus =
  (typeof CUSTOMER_PORTAL_ACCESS_STATUS)[keyof typeof CUSTOMER_PORTAL_ACCESS_STATUS];

export const CUSTOMER_MILK_REQUEST_TYPES = {
  SKIP_DELIVERY: 'SKIP_DELIVERY',
  QUANTITY_OVERRIDE: 'QUANTITY_OVERRIDE',
  EXTRA_MILK: 'EXTRA_MILK',
  VACATION: 'VACATION',
  VACATION_RESUME: 'VACATION_RESUME',
  SUBSCRIPTION_CHANGE: 'SUBSCRIPTION_CHANGE',
} as const;

export type CustomerMilkRequestType =
  (typeof CUSTOMER_MILK_REQUEST_TYPES)[keyof typeof CUSTOMER_MILK_REQUEST_TYPES];

export const CUSTOMER_MILK_REQUEST_STATUS = {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
  CANCELLED: 'CANCELLED',
  APPLIED: 'APPLIED',
} as const;

export type CustomerMilkRequestStatus =
  (typeof CUSTOMER_MILK_REQUEST_STATUS)[keyof typeof CUSTOMER_MILK_REQUEST_STATUS];

export const CUSTOMER_REQUEST_APPROVAL_MODES = {
  AUTO_BEFORE_CUTOFF: 'AUTO_BEFORE_CUTOFF',
  MANUAL: 'MANUAL',
} as const;

export type CustomerRequestApprovalMode =
  (typeof CUSTOMER_REQUEST_APPROVAL_MODES)[keyof typeof CUSTOMER_REQUEST_APPROVAL_MODES];

export const CUSTOMER_REQUEST_POLICY_RULE_KEYS = {
  SKIP_DELIVERY: 'SKIP_DELIVERY',
  TEMP_QTY_DECREASE: 'TEMP_QTY_DECREASE',
  TEMP_QTY_INCREASE: 'TEMP_QTY_INCREASE',
  EXTRA_MILK: 'EXTRA_MILK',
  VACATION: 'VACATION',
  VACATION_RESUME: 'VACATION_RESUME',
  SUBSCRIPTION_CHANGE: 'SUBSCRIPTION_CHANGE',
  FULFILMENT_CHANGE: 'FULFILMENT_CHANGE',
} as const;

export type CustomerRequestPolicyRuleKey =
  (typeof CUSTOMER_REQUEST_POLICY_RULE_KEYS)[keyof typeof CUSTOMER_REQUEST_POLICY_RULE_KEYS];

export const CUSTOMER_REQUEST_APPROVAL_SOURCES = {
  MANUAL: 'MANUAL',
  AUTO_POLICY: 'AUTO_POLICY',
} as const;

export type CustomerRequestApprovalSource =
  (typeof CUSTOMER_REQUEST_APPROVAL_SOURCES)[keyof typeof CUSTOMER_REQUEST_APPROVAL_SOURCES];

export const USER_STATUS = {
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
} as const;

export type UserStatus = (typeof USER_STATUS)[keyof typeof USER_STATUS];

export const SHOP_STATUS = {
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
  SUSPENDED: 'SUSPENDED',
} as const;

export type ShopStatus = (typeof SHOP_STATUS)[keyof typeof SHOP_STATUS];

export const SUBSCRIPTION_STATUS = {
  TRIAL: 'TRIAL',
  ACTIVE: 'ACTIVE',
  GRACE_PERIOD: 'GRACE_PERIOD',
  EXPIRED: 'EXPIRED',
  SUSPENDED: 'SUSPENDED',
} as const;

export type SubscriptionStatus =
  (typeof SUBSCRIPTION_STATUS)[keyof typeof SUBSCRIPTION_STATUS];

export const BILLING_CYCLES = {
  CALENDAR_MONTH: 'CALENDAR_MONTH',
} as const;

export type BillingCycle = (typeof BILLING_CYCLES)[keyof typeof BILLING_CYCLES];

/**
 * Prepared for Phase 2 Customer Management:
 * - ACTIVE and PAUSED customers count toward plan limits.
 * - INACTIVE customers do not count toward plan limits and retain all historical records.
 */
export const CUSTOMER_STATUS = {
  ACTIVE: 'ACTIVE',
  PAUSED: 'PAUSED',
  INACTIVE: 'INACTIVE',
} as const;

export type CustomerStatus =
  (typeof CUSTOMER_STATUS)[keyof typeof CUSTOMER_STATUS];

export const DELIVERY_SHIFTS = {
  MORNING: 'MORNING',
  EVENING: 'EVENING',
  BOTH: 'BOTH',
} as const;

export type DeliveryShift =
  (typeof DELIVERY_SHIFTS)[keyof typeof DELIVERY_SHIFTS];

export const EMPLOYEE_PROFILE_STATUS = {
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
} as const;

export type EmployeeProfileStatus =
  (typeof EMPLOYEE_PROFILE_STATUS)[keyof typeof EMPLOYEE_PROFILE_STATUS];

export const EMPLOYEE_RESPONSIBILITY_MODES = {
  HOME_DELIVERY_ONLY: 'HOME_DELIVERY_ONLY',
  STORE_PICKUP_ONLY: 'STORE_PICKUP_ONLY',
  POS_ONLY: 'POS_ONLY',
  HOME_DELIVERY_AND_STORE_PICKUP: 'HOME_DELIVERY_AND_STORE_PICKUP',
  HOME_DELIVERY_AND_POS: 'HOME_DELIVERY_AND_POS',
  STORE_PICKUP_AND_POS: 'STORE_PICKUP_AND_POS',
  ALL_OPERATIONS: 'ALL_OPERATIONS',
} as const;

export type EmployeeResponsibilityMode =
  (typeof EMPLOYEE_RESPONSIBILITY_MODES)[keyof typeof EMPLOYEE_RESPONSIBILITY_MODES];

export const EMPLOYEE_DEFAULT_PERMISSIONS = {
  canHandleHomeDelivery: true,
  canViewAssignedCustomers: true,
  canMarkDelivery: true,
  canUpdateDeliveredQuantity: false,
  canRecordCustomerCancellation: false,
  canCollectPayment: false,
  canViewAssignedCustomerBalance: false,
  canAddExtraDeliveryItems: false,
  canUndoOwnDelivery: false,
  canBulkMarkDelivery: false,
  canHandleStorePickup: false,
  canViewPickupQueue: false,
  canConfirmStorePickup: false,
  canAdjustPickupQuantity: false,
  canAddExtraPickupItems: false,
  canMarkPickupNotCollected: false,
  canHandlePosSales: false,
  canViewPosCatalog: false,
  canCreatePosSale: false,
  canApplyPosDiscount: false,
  canCancelPosSale: false,
  canRefundPosSale: false,
  canAccessPosReceipts: false,
} as const;

export const HOME_DELIVERY_PERMISSION_KEYS = [
  'canViewAssignedCustomers',
  'canMarkDelivery',
  'canUpdateDeliveredQuantity',
  'canRecordCustomerCancellation',
  'canAddExtraDeliveryItems',
  'canUndoOwnDelivery',
  'canBulkMarkDelivery',
] as const;

export const STORE_PICKUP_PERMISSION_KEYS = [
  'canViewPickupQueue',
  'canConfirmStorePickup',
  'canAdjustPickupQuantity',
  'canAddExtraPickupItems',
  'canMarkPickupNotCollected',
] as const;

export const POS_PERMISSION_KEYS = [
  'canViewPosCatalog',
  'canCreatePosSale',
  'canApplyPosDiscount',
  'canCancelPosSale',
  'canRefundPosSale',
  'canAccessPosReceipts',
] as const;

export const EMPLOYEE_FINANCIAL_PERMISSION_KEYS = [
  'canCollectPayment',
  'canViewAssignedCustomerBalance',
] as const;

export const DEFAULT_POS_RECEIPT_PREFIX = 'POS';

export const POS_SALE_STATUS = {
  COMPLETED: 'COMPLETED',
  PARTIALLY_REFUNDED: 'PARTIALLY_REFUNDED',
  REFUNDED: 'REFUNDED',
  CANCELLED: 'CANCELLED',
  PENDING_SETTLEMENT: 'PENDING_SETTLEMENT',
} as const;

export type PosSaleStatus =
  (typeof POS_SALE_STATUS)[keyof typeof POS_SALE_STATUS];

export const POS_PAYMENT_METHODS = {
  CASH: 'CASH',
  UPI: 'UPI',
  CARD: 'CARD',
  BANK_TRANSFER: 'BANK_TRANSFER',
  SPLIT: 'SPLIT',
} as const;

export type PosPaymentMethod =
  (typeof POS_PAYMENT_METHODS)[keyof typeof POS_PAYMENT_METHODS];

export const POS_CUSTOMER_MODES = {
  WALK_IN: 'WALK_IN',
  REGISTERED: 'REGISTERED',
} as const;

export type PosCustomerMode =
  (typeof POS_CUSTOMER_MODES)[keyof typeof POS_CUSTOMER_MODES];

export const POS_AUDIT_ACTIONS = {
  POS_FOUNDATION_VIEWED: 'POS_FOUNDATION_VIEWED',
  POS_CATALOG_VIEWED: 'POS_CATALOG_VIEWED',
  POS_PREVIEW_GENERATED: 'POS_PREVIEW_GENERATED',
  POS_SALE_CREATED: 'POS_SALE_CREATED',
  POS_SALE_DISCOUNT_APPLIED: 'POS_SALE_DISCOUNT_APPLIED',
  POS_SALE_CANCELLED: 'POS_SALE_CANCELLED',
  POS_SALE_REFUNDED: 'POS_SALE_REFUNDED',
  POS_RECEIPT_ACCESSED: 'POS_RECEIPT_ACCESSED',
} as const;

export type PosAuditAction =
  (typeof POS_AUDIT_ACTIONS)[keyof typeof POS_AUDIT_ACTIONS];

export const PRODUCT_SALES_CHANNELS = {
  SHARED: 'SHARED',
  SUBSCRIPTION_ONLY: 'SUBSCRIPTION_ONLY',
  POS_ONLY: 'POS_ONLY',
} as const;

export type ProductSalesChannel =
  (typeof PRODUCT_SALES_CHANNELS)[keyof typeof PRODUCT_SALES_CHANNELS];

export const POS_DISCOUNT_MODES = {
  NONE: 'NONE',
  FIXED_PAISE: 'FIXED_PAISE',
  PERCENT: 'PERCENT',
} as const;

export type PosDiscountMode =
  (typeof POS_DISCOUNT_MODES)[keyof typeof POS_DISCOUNT_MODES];

export const MAX_POS_CART_ITEMS = 50;

export const FULFILMENT_MODES = {
  HOME_DELIVERY: 'HOME_DELIVERY',
  STORE_PICKUP: 'STORE_PICKUP',
} as const;

export type FulfilmentMode =
  (typeof FULFILMENT_MODES)[keyof typeof FULFILMENT_MODES];

/**
 * Subscription-level fulfilment modes. `HYBRID` is strictly a schedule rule
 * on CustomerSubscription / CustomerSubscriptionRevision and must NEVER be
 * persisted as the concrete fulfilmentMode on a DeliveryItem.
 */
export const SUBSCRIPTION_FULFILMENT_MODES = {
  HOME_DELIVERY: 'HOME_DELIVERY',
  STORE_PICKUP: 'STORE_PICKUP',
  HYBRID: 'HYBRID',
} as const;

export type SubscriptionFulfilmentMode =
  (typeof SUBSCRIPTION_FULFILMENT_MODES)[keyof typeof SUBSCRIPTION_FULFILMENT_MODES];

export const PICKUP_ITEM_STATUS = {
  PENDING: 'PENDING',
  COLLECTED: 'COLLECTED',
  PARTIALLY_COLLECTED: 'PARTIALLY_COLLECTED',
  NOT_COLLECTED: 'NOT_COLLECTED',
  CANCELLED: 'CANCELLED',
} as const;

export type PickupItemStatus =
  (typeof PICKUP_ITEM_STATUS)[keyof typeof PICKUP_ITEM_STATUS];

export const PICKUP_STOP_STATUS = {
  PENDING: 'PENDING',
  COLLECTED: 'COLLECTED',
  PARTIALLY_COLLECTED: 'PARTIALLY_COLLECTED',
  NOT_COLLECTED: 'NOT_COLLECTED',
  CANCELLED: 'CANCELLED',
} as const;

export type PickupStopStatus =
  (typeof PICKUP_STOP_STATUS)[keyof typeof PICKUP_STOP_STATUS];

/**
 * Canonical store pickup audit actions shared by Phase 8.13.1 permissions
 * and Phase 8.13.2 daily store pickup operations.
 */
export const PICKUP_AUDIT_ACTIONS = {
  PICKUP_GENERATED: 'PICKUP_GENERATED',
  PICKUP_CONFIRMED: 'PICKUP_CONFIRMED',
  PICKUP_QUANTITY_ADJUSTED: 'PICKUP_QUANTITY_ADJUSTED',
  PICKUP_EXTRA_ADDED: 'PICKUP_EXTRA_ADDED',
  PICKUP_MARKED_NOT_COLLECTED: 'PICKUP_MARKED_NOT_COLLECTED',
  PICKUP_CANCELLED: 'PICKUP_CANCELLED',
  PICKUP_UNDONE: 'PICKUP_UNDONE',
  FULFILMENT_SWITCHED: 'FULFILMENT_SWITCHED',
} as const;

export type PickupAuditAction =
  (typeof PICKUP_AUDIT_ACTIONS)[keyof typeof PICKUP_AUDIT_ACTIONS];

export const STORE_PICKUP_BILLING_INTEGRATION_READY = true;

export const OPENING_BALANCE_TYPES = {
  NONE: 'NONE',
  DUE: 'DUE',
  ADVANCE: 'ADVANCE',
} as const;

export type OpeningBalanceType =
  (typeof OPENING_BALANCE_TYPES)[keyof typeof OPENING_BALANCE_TYPES];

export const ROUTE_STATUS = {
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
} as const;

export type RouteStatus = (typeof ROUTE_STATUS)[keyof typeof ROUTE_STATUS];

export const CUSTOMER_DEACTIVATION_REASONS = [
  'RELOCATED',
  'STOPPED_PURCHASING',
  'CHANGED_SUPPLIER',
  'SERVICE_DISCONTINUED',
  'OTHER',
] as const;

export type CustomerDeactivationReason =
  (typeof CUSTOMER_DEACTIVATION_REASONS)[number];

export const MAX_CSV_IMPORT_BYTES = 2 * 1024 * 1024; // 2 MB
export const MAX_CSV_IMPORT_ROWS = 500;

export const PLATFORM_MODULES = {
  DELIVERY: 'DELIVERY',
  PICKUP: 'PICKUP',
  POS: 'POS',
} as const;

export type PlatformModule =
  (typeof PLATFORM_MODULES)[keyof typeof PLATFORM_MODULES];

export const ALL_PLATFORM_MODULES: readonly PlatformModule[] = [
  PLATFORM_MODULES.DELIVERY,
  PLATFORM_MODULES.PICKUP,
  PLATFORM_MODULES.POS,
] as const;

export const MODULE_ENTITLEMENT_STATUS = {
  ACTIVE: 'ACTIVE',
  REVOKED: 'REVOKED',
} as const;

export type ModuleEntitlementStatus =
  (typeof MODULE_ENTITLEMENT_STATUS)[keyof typeof MODULE_ENTITLEMENT_STATUS];

export const MODULE_ENTITLEMENT_SOURCES = {
  LEGACY_DEFAULT: 'LEGACY_DEFAULT',
  PLAN_INCLUDED: 'PLAN_INCLUDED',
  PLATFORM_GRANTED: 'PLATFORM_GRANTED',
  COMPLIMENTARY: 'COMPLIMENTARY',
} as const;

export type ModuleEntitlementSource =
  (typeof MODULE_ENTITLEMENT_SOURCES)[keyof typeof MODULE_ENTITLEMENT_SOURCES];

export const DEFAULT_CURRENCY = 'INR';
export const DEFAULT_TIMEZONE = 'Asia/Kolkata';
export const DEFAULT_TRIAL_MONTHS = 2;
export const DEFAULT_GRACE_PERIOD_DAYS = 7;

export const DEFAULT_PLANS = [
  {
    planCode: 'BASIC',
    name: 'Basic',
    description:
      'Starter plan for small neighbourhood dairy shops managing up to 100 customers.',
    monthlyPricePaise: 9900,
    maxCustomers: 100,
    maxEmployees: 3,
    includedModules: [PLATFORM_MODULES.DELIVERY],
    availableModules: [
      PLATFORM_MODULES.DELIVERY,
      PLATFORM_MODULES.PICKUP,
      PLATFORM_MODULES.POS,
    ],
    features: [
      'Up to 100 active or paused customers',
      'Up to 3 active delivery employees',
      'Calendar-month milk billing & history',
      'WhatsApp receipt sharing',
    ],
    isActive: true,
    sortOrder: 1,
  },
  {
    planCode: 'PROFESSIONAL',
    name: 'Professional',
    description:
      'Growth plan for expanding dairy routes with up to 500 customers and 10 riders.',
    monthlyPricePaise: 24900,
    maxCustomers: 500,
    maxEmployees: 10,
    includedModules: [PLATFORM_MODULES.DELIVERY],
    availableModules: [
      PLATFORM_MODULES.DELIVERY,
      PLATFORM_MODULES.PICKUP,
      PLATFORM_MODULES.POS,
    ],
    features: [
      'Up to 500 active or paused customers',
      'Up to 10 active delivery employees',
      'Calendar-month milk billing & history',
      'WhatsApp receipt sharing & route tracking',
    ],
    isActive: true,
    sortOrder: 2,
  },
  {
    planCode: 'BUSINESS',
    name: 'Business',
    description:
      'Full-scale dairy operations plan supporting up to 2,000 customers and 30 delivery staff.',
    monthlyPricePaise: 49900,
    maxCustomers: 2000,
    maxEmployees: 30,
    includedModules: [PLATFORM_MODULES.DELIVERY],
    availableModules: [
      PLATFORM_MODULES.DELIVERY,
      PLATFORM_MODULES.PICKUP,
      PLATFORM_MODULES.POS,
    ],
    features: [
      'Up to 2,000 active or paused customers',
      'Up to 30 active delivery employees',
      'Calendar-month milk billing & history',
      'Priority support & multi-route operations',
    ],
    isActive: true,
    sortOrder: 3,
  },
] as const;

// ---------------------------------------------------------------------------
// Phase 3: Milk Products, Rate Cards & Recurring Customer Subscriptions
// ---------------------------------------------------------------------------

export const PRODUCT_CATEGORIES = {
  MILK: 'MILK',
  CURD: 'CURD',
  PANEER: 'PANEER',
  GHEE: 'GHEE',
  BUTTERMILK: 'BUTTERMILK',
  OTHER: 'OTHER',
} as const;

export type ProductCategory =
  (typeof PRODUCT_CATEGORIES)[keyof typeof PRODUCT_CATEGORIES];

export const PRODUCT_BASE_UNITS = {
  ML: 'ML',
  GRAM: 'GRAM',
  PIECE: 'PIECE',
  PACKET: 'PACKET',
} as const;

export type ProductBaseUnit =
  (typeof PRODUCT_BASE_UNITS)[keyof typeof PRODUCT_BASE_UNITS];

export const PRODUCT_DISPLAY_UNITS = {
  LITRE: 'LITRE',
  ML: 'ML',
  KG: 'KG',
  GRAM: 'GRAM',
  PIECE: 'PIECE',
  PACKET: 'PACKET',
} as const;

export type ProductDisplayUnit =
  (typeof PRODUCT_DISPLAY_UNITS)[keyof typeof PRODUCT_DISPLAY_UNITS];

export const COMPATIBLE_DISPLAY_UNITS_BY_BASE: Record<
  ProductBaseUnit,
  readonly ProductDisplayUnit[]
> = {
  ML: [PRODUCT_DISPLAY_UNITS.LITRE, PRODUCT_DISPLAY_UNITS.ML],
  GRAM: [PRODUCT_DISPLAY_UNITS.KG, PRODUCT_DISPLAY_UNITS.GRAM],
  PIECE: [PRODUCT_DISPLAY_UNITS.PIECE],
  PACKET: [PRODUCT_DISPLAY_UNITS.PACKET],
};

export function getPricingQuantityBaseForUnit(baseUnit: ProductBaseUnit): number {
  if (baseUnit === PRODUCT_BASE_UNITS.ML || baseUnit === PRODUCT_BASE_UNITS.GRAM) {
    return 1000;
  }
  return 1;
}

export const MAX_QUANTITY_BASE_BY_UNIT: Record<ProductBaseUnit, number> = {
  ML: 1_000_000, // 1,000 litres max per scheduled delivery line
  GRAM: 1_000_000, // 1,000 kg max per scheduled delivery line
  PIECE: 10_000,
  PACKET: 10_000,
};

export const MAX_PRODUCT_PRICE_PAISE = 10_000_000; // ₹1,00,000 per pricing unit

export const PRODUCT_STATUS = {
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
} as const;

export type ProductStatus =
  (typeof PRODUCT_STATUS)[keyof typeof PRODUCT_STATUS];

export const PRODUCT_PRICE_STATUS = {
  ACTIVE: 'ACTIVE',
  CANCELLED: 'CANCELLED',
} as const;

export type ProductPriceStatus =
  (typeof PRODUCT_PRICE_STATUS)[keyof typeof PRODUCT_PRICE_STATUS];

export const SUBSCRIPTION_DELIVERY_SHIFTS = {
  MORNING: 'MORNING',
  EVENING: 'EVENING',
} as const;

export type SubscriptionDeliveryShift =
  (typeof SUBSCRIPTION_DELIVERY_SHIFTS)[keyof typeof SUBSCRIPTION_DELIVERY_SHIFTS];

export const SUBSCRIPTION_FREQUENCIES = {
  DAILY: 'DAILY',
  ALTERNATE_DAYS: 'ALTERNATE_DAYS',
  SELECTED_WEEKDAYS: 'SELECTED_WEEKDAYS',
  WEEKDAYS: 'WEEKDAYS',
  WEEKENDS: 'WEEKENDS',
  EVERY_N_DAYS: 'EVERY_N_DAYS',
} as const;

export type SubscriptionFrequency =
  (typeof SUBSCRIPTION_FREQUENCIES)[keyof typeof SUBSCRIPTION_FREQUENCIES];

export const WEEKDAYS = [
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
  'SUNDAY',
] as const;

export type WeekdayName = (typeof WEEKDAYS)[number];

export const SUBSCRIPTION_PRICING_MODES = {
  STANDARD_RATE: 'STANDARD_RATE',
  CUSTOMER_FIXED_RATE: 'CUSTOMER_FIXED_RATE',
} as const;

export type SubscriptionPricingMode =
  (typeof SUBSCRIPTION_PRICING_MODES)[keyof typeof SUBSCRIPTION_PRICING_MODES];

export const CUSTOMER_SUBSCRIPTION_STATUS = {
  ACTIVE: 'ACTIVE',
  PAUSED: 'PAUSED',
  STOPPED: 'STOPPED',
} as const;

export type CustomerSubscriptionStatus =
  (typeof CUSTOMER_SUBSCRIPTION_STATUS)[keyof typeof CUSTOMER_SUBSCRIPTION_STATUS];

// ---------------------------------------------------------------------------
// Phase 4: Daily Delivery Generation, Tracking & Completion
// ---------------------------------------------------------------------------

export const DELIVERY_ITEM_STATUS = {
  PENDING: 'PENDING',
  DELIVERED: 'DELIVERED',
  NOT_DELIVERED: 'NOT_DELIVERED',
  CANCELLED: 'CANCELLED',
} as const;

export type DeliveryItemStatus =
  (typeof DELIVERY_ITEM_STATUS)[keyof typeof DELIVERY_ITEM_STATUS];

export const DELIVERY_STOP_STATUS = {
  PENDING: 'PENDING',
  PARTIALLY_COMPLETED: 'PARTIALLY_COMPLETED',
  DELIVERED: 'DELIVERED',
  NOT_DELIVERED: 'NOT_DELIVERED',
  CANCELLED: 'CANCELLED',
  COMPLETED_WITH_EXCEPTIONS: 'COMPLETED_WITH_EXCEPTIONS',
} as const;

export type DeliveryStopStatus =
  (typeof DELIVERY_STOP_STATUS)[keyof typeof DELIVERY_STOP_STATUS];

export const DELIVERY_ITEM_SOURCE_TYPES = {
  RECURRING_SUBSCRIPTION: 'RECURRING_SUBSCRIPTION',
  EXTRA_ORDER: 'EXTRA_ORDER',
} as const;

export type DeliveryItemSourceType =
  (typeof DELIVERY_ITEM_SOURCE_TYPES)[keyof typeof DELIVERY_ITEM_SOURCE_TYPES];

export const DELIVERY_RATE_STATUS = {
  RESOLVED: 'RESOLVED',
  RATE_UNAVAILABLE: 'RATE_UNAVAILABLE',
} as const;

export type DeliveryRateStatus =
  (typeof DELIVERY_RATE_STATUS)[keyof typeof DELIVERY_RATE_STATUS];

export const DELIVERY_BILLING_LOCK_STATUS = {
  UNLOCKED: 'UNLOCKED',
  LOCKED: 'LOCKED',
} as const;

export type DeliveryBillingLockStatus =
  (typeof DELIVERY_BILLING_LOCK_STATUS)[keyof typeof DELIVERY_BILLING_LOCK_STATUS];

export const DELIVERY_EXCEPTION_REASONS = [
  'CUSTOMER_UNAVAILABLE',
  'CUSTOMER_REQUESTED_SKIP',
  'CUSTOMER_ON_VACATION',
  'SHOP_CLOSED',
  'ADDRESS_UNREACHABLE',
  'PRODUCT_UNAVAILABLE',
  'DELIVERY_FAILED',
  'OTHER',
] as const;

export type DeliveryExceptionReason =
  (typeof DELIVERY_EXCEPTION_REASONS)[number];

export const DELIVERY_EVENT_TYPES = {
  DELIVERY_GENERATED: 'DELIVERY_GENERATED',
  DELIVERY_ITEM_ADDED: 'DELIVERY_ITEM_ADDED',
  DELIVERY_RECONCILED: 'DELIVERY_RECONCILED',
  DELIVERY_RESTORED: 'DELIVERY_RESTORED',
  TEMPORARY_OVERRIDE_APPLIED: 'TEMPORARY_OVERRIDE_APPLIED',
  PLANNED_EXTRA_GENERATED: 'PLANNED_EXTRA_GENERATED',
  TEMPORARY_COVERAGE_APPLIED: 'TEMPORARY_COVERAGE_APPLIED',
  DELIVERY_MARKED_DELIVERED: 'DELIVERY_MARKED_DELIVERED',
  DELIVERY_QUANTITY_ADJUSTED: 'DELIVERY_QUANTITY_ADJUSTED',
  DELIVERY_NOT_COMPLETED: 'DELIVERY_NOT_COMPLETED',
  DELIVERY_CANCELLED: 'DELIVERY_CANCELLED',
  DELIVERY_REASSIGNED: 'DELIVERY_REASSIGNED',
  DELIVERY_UNDONE: 'DELIVERY_UNDONE',
  DELIVERY_CORRECTED: 'DELIVERY_CORRECTED',
  BULK_DELIVERY_COMPLETED: 'BULK_DELIVERY_COMPLETED',
  PICKUP_GENERATED: 'PICKUP_GENERATED',
  PICKUP_CONFIRMED: 'PICKUP_CONFIRMED',
  PICKUP_QUANTITY_ADJUSTED: 'PICKUP_QUANTITY_ADJUSTED',
  PICKUP_EXTRA_ADDED: 'PICKUP_EXTRA_ADDED',
  PICKUP_MARKED_NOT_COLLECTED: 'PICKUP_MARKED_NOT_COLLECTED',
  PICKUP_CANCELLED: 'PICKUP_CANCELLED',
  PICKUP_UNDONE: 'PICKUP_UNDONE',
  FULFILMENT_SWITCHED: 'FULFILMENT_SWITCHED',
} as const;

export type DeliveryEventType =
  (typeof DELIVERY_EVENT_TYPES)[keyof typeof DELIVERY_EVENT_TYPES];

export const DELIVERY_UNDO_WINDOW_MINUTES = 15;
export const MAX_DELIVERY_BULK_BATCH_SIZE = 50;

// ---------------------------------------------------------------------------
// Phase 5: Customer Vacations, Temporary Changes, Employee Leave & Holidays
// ---------------------------------------------------------------------------

export const CUSTOMER_DELIVERY_EXCEPTION_TYPES = {
  VACATION: 'VACATION',
  SKIP_DELIVERY: 'SKIP_DELIVERY',
  QUANTITY_OVERRIDE: 'QUANTITY_OVERRIDE',
  EXTRA_REQUIREMENT: 'EXTRA_REQUIREMENT',
  FULFILMENT_OVERRIDE: 'FULFILMENT_OVERRIDE',
} as const;

export type CustomerDeliveryExceptionType =
  (typeof CUSTOMER_DELIVERY_EXCEPTION_TYPES)[keyof typeof CUSTOMER_DELIVERY_EXCEPTION_TYPES];

export const EXCEPTION_SCOPE_TYPES = {
  ALL_CUSTOMER_SUBSCRIPTIONS: 'ALL_CUSTOMER_SUBSCRIPTIONS',
  SPECIFIC_SUBSCRIPTION: 'SPECIFIC_SUBSCRIPTION',
  SPECIFIC_PRODUCT: 'SPECIFIC_PRODUCT',
} as const;

export type ExceptionScopeType =
  (typeof EXCEPTION_SCOPE_TYPES)[keyof typeof EXCEPTION_SCOPE_TYPES];

export const EXCEPTION_APPLICABLE_SHIFTS = {
  MORNING: 'MORNING',
  EVENING: 'EVENING',
  ALL_SHIFTS: 'ALL_SHIFTS',
} as const;

export type ExceptionApplicableShift =
  (typeof EXCEPTION_APPLICABLE_SHIFTS)[keyof typeof EXCEPTION_APPLICABLE_SHIFTS];

export const EXTRA_RECURRENCE_MODES = {
  SINGLE_DATE: 'SINGLE_DATE',
  DATE_RANGE: 'DATE_RANGE',
  SELECTED_WEEKDAYS: 'SELECTED_WEEKDAYS',
} as const;

export type ExtraRecurrenceMode =
  (typeof EXTRA_RECURRENCE_MODES)[keyof typeof EXTRA_RECURRENCE_MODES];

export const OPERATIONAL_EXCEPTION_STATUS = {
  SCHEDULED: 'SCHEDULED',
  CANCELLED: 'CANCELLED',
} as const;

export type OperationalExceptionStatus =
  (typeof OPERATIONAL_EXCEPTION_STATUS)[keyof typeof OPERATIONAL_EXCEPTION_STATUS];

export const OPERATIONAL_DISPLAY_STATES = {
  UPCOMING: 'UPCOMING',
  IN_EFFECT: 'IN_EFFECT',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
} as const;

export type OperationalDisplayState =
  (typeof OPERATIONAL_DISPLAY_STATES)[keyof typeof OPERATIONAL_DISPLAY_STATES];

export const EMPLOYEE_LEAVE_TYPES = {
  PERSONAL: 'PERSONAL',
  SICK: 'SICK',
  PLANNED: 'PLANNED',
  EMERGENCY: 'EMERGENCY',
  OTHER: 'OTHER',
} as const;

export type EmployeeLeaveType =
  (typeof EMPLOYEE_LEAVE_TYPES)[keyof typeof EMPLOYEE_LEAVE_TYPES];

export const TEMPORARY_ASSIGNMENT_SCOPES = {
  SPECIFIC_CUSTOMER: 'SPECIFIC_CUSTOMER',
  SPECIFIC_ROUTE: 'SPECIFIC_ROUTE',
  ALL_AFFECTED_CUSTOMERS: 'ALL_AFFECTED_CUSTOMERS',
} as const;

export type TemporaryAssignmentScope =
  (typeof TEMPORARY_ASSIGNMENT_SCOPES)[keyof typeof TEMPORARY_ASSIGNMENT_SCOPES];

export const TEMPORARY_ASSIGNMENT_STATUS = {
  ACTIVE: 'ACTIVE',
  CANCELLED: 'CANCELLED',
} as const;

export type TemporaryAssignmentStatus =
  (typeof TEMPORARY_ASSIGNMENT_STATUS)[keyof typeof TEMPORARY_ASSIGNMENT_STATUS];

export const LEAVE_REPLACEMENT_STRATEGIES = {
  SINGLE_EMPLOYEE: 'SINGLE_EMPLOYEE',
  PER_CUSTOMER: 'PER_CUSTOMER',
  PER_ROUTE: 'PER_ROUTE',
  SPLIT_EMPLOYEES: 'SPLIT_EMPLOYEES',
  UNASSIGNED: 'UNASSIGNED',
} as const;

export type LeaveReplacementStrategy =
  (typeof LEAVE_REPLACEMENT_STRATEGIES)[keyof typeof LEAVE_REPLACEMENT_STRATEGIES];

export const CANCELLATION_SOURCES = {
  CUSTOMER_MANUAL: 'CUSTOMER_MANUAL',
  SHOP_MANUAL: 'SHOP_MANUAL',
  PLANNED_EXCEPTION: 'PLANNED_EXCEPTION',
  RECONCILIATION_INELIGIBLE: 'RECONCILIATION_INELIGIBLE',
} as const;

export type CancellationSource =
  (typeof CANCELLATION_SOURCES)[keyof typeof CANCELLATION_SOURCES];

export const SUPPRESSION_EXCEPTION_TYPES = {
  VACATION: 'VACATION',
  SKIP_DELIVERY: 'SKIP_DELIVERY',
  SHOP_HOLIDAY: 'SHOP_HOLIDAY',
} as const;

export type SuppressionExceptionType =
  (typeof SUPPRESSION_EXCEPTION_TYPES)[keyof typeof SUPPRESSION_EXCEPTION_TYPES];

export const OPERATIONAL_EVENT_ENTITY_TYPES = {
  CUSTOMER_EXCEPTION: 'CUSTOMER_EXCEPTION',
  EMPLOYEE_LEAVE: 'EMPLOYEE_LEAVE',
  TEMPORARY_ASSIGNMENT: 'TEMPORARY_ASSIGNMENT',
  SHOP_HOLIDAY: 'SHOP_HOLIDAY',
  RECONCILIATION: 'RECONCILIATION',
} as const;

export type OperationalEventEntityType =
  (typeof OPERATIONAL_EVENT_ENTITY_TYPES)[keyof typeof OPERATIONAL_EVENT_ENTITY_TYPES];

export const OPERATIONAL_EVENT_TYPES = {
  VACATION_CREATED: 'VACATION_CREATED',
  VACATION_UPDATED: 'VACATION_UPDATED',
  VACATION_CANCELLED: 'VACATION_CANCELLED',
  VACATION_ENDED_EARLY: 'VACATION_ENDED_EARLY',
  SKIP_CREATED: 'SKIP_CREATED',
  SKIP_UPDATED: 'SKIP_UPDATED',
  SKIP_CANCELLED: 'SKIP_CANCELLED',
  QUANTITY_OVERRIDE_CREATED: 'QUANTITY_OVERRIDE_CREATED',
  QUANTITY_OVERRIDE_UPDATED: 'QUANTITY_OVERRIDE_UPDATED',
  QUANTITY_OVERRIDE_CANCELLED: 'QUANTITY_OVERRIDE_CANCELLED',
  QUANTITY_OVERRIDE_ENDED_EARLY: 'QUANTITY_OVERRIDE_ENDED_EARLY',
  EXTRA_REQUIREMENT_CREATED: 'EXTRA_REQUIREMENT_CREATED',
  EXTRA_REQUIREMENT_UPDATED: 'EXTRA_REQUIREMENT_UPDATED',
  EXTRA_REQUIREMENT_CANCELLED: 'EXTRA_REQUIREMENT_CANCELLED',
  EXTRA_REQUIREMENT_ENDED_EARLY: 'EXTRA_REQUIREMENT_ENDED_EARLY',
  FULFILMENT_OVERRIDE_CREATED: 'FULFILMENT_OVERRIDE_CREATED',
  FULFILMENT_OVERRIDE_UPDATED: 'FULFILMENT_OVERRIDE_UPDATED',
  FULFILMENT_OVERRIDE_CANCELLED: 'FULFILMENT_OVERRIDE_CANCELLED',
  FULFILMENT_OVERRIDE_ENDED_EARLY: 'FULFILMENT_OVERRIDE_ENDED_EARLY',
  EMPLOYEE_LEAVE_CREATED: 'EMPLOYEE_LEAVE_CREATED',
  EMPLOYEE_LEAVE_UPDATED: 'EMPLOYEE_LEAVE_UPDATED',
  EMPLOYEE_LEAVE_CANCELLED: 'EMPLOYEE_LEAVE_CANCELLED',
  EMPLOYEE_LEAVE_ENDED_EARLY: 'EMPLOYEE_LEAVE_ENDED_EARLY',
  TEMPORARY_ASSIGNMENT_CREATED: 'TEMPORARY_ASSIGNMENT_CREATED',
  TEMPORARY_ASSIGNMENT_UPDATED: 'TEMPORARY_ASSIGNMENT_UPDATED',
  TEMPORARY_ASSIGNMENT_CANCELLED: 'TEMPORARY_ASSIGNMENT_CANCELLED',
  SHOP_HOLIDAY_CREATED: 'SHOP_HOLIDAY_CREATED',
  SHOP_HOLIDAY_UPDATED: 'SHOP_HOLIDAY_UPDATED',
  SHOP_HOLIDAY_CANCELLED: 'SHOP_HOLIDAY_CANCELLED',
  DELIVERY_RECONCILED_BY_EXCEPTION: 'DELIVERY_RECONCILED_BY_EXCEPTION',
  PENDING_DELIVERY_RESTORED: 'PENDING_DELIVERY_RESTORED',
} as const;

export type OperationalEventType =
  (typeof OPERATIONAL_EVENT_TYPES)[keyof typeof OPERATIONAL_EVENT_TYPES];

export const MAX_EXCEPTION_RANGE_DAYS = 180;
export const MAX_CALENDAR_WINDOW_DAYS = 62;

// ---------------------------------------------------------------------------
// Phase 6: Monthly Billing, Invoices, Payments, Customer Ledger & Expenses
// ---------------------------------------------------------------------------

export const MAX_FINANCIAL_TRANSACTION_PAISE = 100_000_000; // ₹10,00,000 max per single financial transaction
export const DEFAULT_INVOICE_PREFIX = 'INV';
export const DEFAULT_PAYMENT_RECEIPT_PREFIX = 'PAY';
export const DEFAULT_EXPENSE_PREFIX = 'EXP';
export const DEFAULT_INVOICE_DUE_DAYS = 7;

export const BILLING_PERIOD_STATUS = {
  OPEN: 'OPEN',
  CLOSED: 'CLOSED',
} as const;

export type BillingPeriodStatus =
  (typeof BILLING_PERIOD_STATUS)[keyof typeof BILLING_PERIOD_STATUS];

export const INVOICE_TYPES = {
  REGULAR_MONTHLY: 'REGULAR_MONTHLY',
  SUPPLEMENTAL: 'SUPPLEMENTAL',
} as const;

export type InvoiceType = (typeof INVOICE_TYPES)[keyof typeof INVOICE_TYPES];

export const INVOICE_STATUS = {
  DRAFT: 'DRAFT',
  POSTED: 'POSTED',
  VOIDED: 'VOIDED',
} as const;

export type InvoiceStatus = (typeof INVOICE_STATUS)[keyof typeof INVOICE_STATUS];

export const INVOICE_PAYMENT_STATUS = {
  UNPAID: 'UNPAID',
  PARTIALLY_PAID: 'PARTIALLY_PAID',
  PAID: 'PAID',
} as const;

export type InvoicePaymentStatus =
  (typeof INVOICE_PAYMENT_STATUS)[keyof typeof INVOICE_PAYMENT_STATUS];

export const INVOICE_LINE_TYPES = {
  DELIVERY: 'DELIVERY',
  ADDITIONAL_CHARGE: 'ADDITIONAL_CHARGE',
  DISCOUNT: 'DISCOUNT',
} as const;

export type InvoiceLineType =
  (typeof INVOICE_LINE_TYPES)[keyof typeof INVOICE_LINE_TYPES];

export const INVOICE_DELIVERY_SOURCE_STATUS = {
  ACTIVE: 'ACTIVE',
  VOIDED: 'VOIDED',
} as const;

export type InvoiceDeliverySourceStatus =
  (typeof INVOICE_DELIVERY_SOURCE_STATUS)[keyof typeof INVOICE_DELIVERY_SOURCE_STATUS];

export const BULK_BILLING_JOB_STATUS = {
  PENDING: 'PENDING',
  PROCESSING: 'PROCESSING',
  COMPLETED: 'COMPLETED',
  PARTIAL: 'PARTIAL',
  FAILED: 'FAILED',
} as const;

export type BulkBillingJobStatus =
  (typeof BULK_BILLING_JOB_STATUS)[keyof typeof BULK_BILLING_JOB_STATUS];

export const BULK_BILLING_ITEM_STATUS = {
  PENDING: 'PENDING',
  GENERATED: 'GENERATED',
  ALREADY_GENERATED: 'ALREADY_GENERATED',
  SKIPPED: 'SKIPPED',
  FAILED: 'FAILED',
} as const;

export type BulkBillingItemStatus =
  (typeof BULK_BILLING_ITEM_STATUS)[keyof typeof BULK_BILLING_ITEM_STATUS];

export const LEDGER_DIRECTIONS = {
  DEBIT: 'DEBIT',
  CREDIT: 'CREDIT',
} as const;

export type LedgerDirection =
  (typeof LEDGER_DIRECTIONS)[keyof typeof LEDGER_DIRECTIONS];

export const LEDGER_ENTRY_TYPES = {
  OPENING_DUE: 'OPENING_DUE',
  OPENING_ADVANCE: 'OPENING_ADVANCE',
  INVOICE_POSTED: 'INVOICE_POSTED',
  PAYMENT_RECEIVED: 'PAYMENT_RECEIVED',
  DEBIT_ADJUSTMENT: 'DEBIT_ADJUSTMENT',
  CREDIT_ADJUSTMENT: 'CREDIT_ADJUSTMENT',
  INVOICE_REVERSAL: 'INVOICE_REVERSAL',
  PAYMENT_REVERSAL: 'PAYMENT_REVERSAL',
  ADJUSTMENT_REVERSAL: 'ADJUSTMENT_REVERSAL',
  CUSTOMER_REFUND: 'CUSTOMER_REFUND',
} as const;

export type LedgerEntryType =
  (typeof LEDGER_ENTRY_TYPES)[keyof typeof LEDGER_ENTRY_TYPES];

export const LEDGER_SOURCE_TYPES = {
  OPENING_BALANCE: 'OPENING_BALANCE',
  INVOICE: 'INVOICE',
  PAYMENT: 'PAYMENT',
  ADJUSTMENT: 'ADJUSTMENT',
  REFUND: 'REFUND',
} as const;

export type LedgerSourceType =
  (typeof LEDGER_SOURCE_TYPES)[keyof typeof LEDGER_SOURCE_TYPES];

export const PAYMENT_METHODS = {
  CASH: 'CASH',
  UPI: 'UPI',
  BANK_TRANSFER: 'BANK_TRANSFER',
  CHEQUE: 'CHEQUE',
  OTHER: 'OTHER',
} as const;

export type PaymentMethod =
  (typeof PAYMENT_METHODS)[keyof typeof PAYMENT_METHODS];

export const PAYMENT_STATUS = {
  POSTED: 'POSTED',
  REVERSED: 'REVERSED',
} as const;

export type PaymentStatus = (typeof PAYMENT_STATUS)[keyof typeof PAYMENT_STATUS];

export const ALLOCATION_STATUS = {
  ACTIVE: 'ACTIVE',
  REVERSED: 'REVERSED',
} as const;

export type AllocationStatus =
  (typeof ALLOCATION_STATUS)[keyof typeof ALLOCATION_STATUS];

export const ALLOCATION_CREDIT_SOURCE_TYPES = {
  PAYMENT: 'PAYMENT',
  OPENING_ADVANCE: 'OPENING_ADVANCE',
  CREDIT_ADJUSTMENT: 'CREDIT_ADJUSTMENT',
} as const;

export type AllocationCreditSourceType =
  (typeof ALLOCATION_CREDIT_SOURCE_TYPES)[keyof typeof ALLOCATION_CREDIT_SOURCE_TYPES];

export const ALLOCATION_TARGET_TYPES = {
  INVOICE: 'INVOICE',
  OPENING_DUE: 'OPENING_DUE',
  DEBIT_ADJUSTMENT: 'DEBIT_ADJUSTMENT',
} as const;

export type AllocationTargetType =
  (typeof ALLOCATION_TARGET_TYPES)[keyof typeof ALLOCATION_TARGET_TYPES];

export const PAYMENT_ALLOCATION_STRATEGIES = {
  OLDEST_DUE_FIRST: 'OLDEST_DUE_FIRST',
  MANUAL: 'MANUAL',
} as const;

export type PaymentAllocationStrategy =
  (typeof PAYMENT_ALLOCATION_STRATEGIES)[keyof typeof PAYMENT_ALLOCATION_STRATEGIES];

export const ADJUSTMENT_KINDS = {
  DISCOUNT: 'DISCOUNT',
  ADDITIONAL_CHARGE: 'ADDITIONAL_CHARGE',
  BILLING_CORRECTION: 'BILLING_CORRECTION',
  OUTSTANDING_CORRECTION: 'OUTSTANDING_CORRECTION',
  PROMOTIONAL_CREDIT: 'PROMOTIONAL_CREDIT',
  OTHER: 'OTHER',
} as const;

export type AdjustmentKind =
  (typeof ADJUSTMENT_KINDS)[keyof typeof ADJUSTMENT_KINDS];

export const ADJUSTMENT_STATUS = {
  POSTED: 'POSTED',
  REVERSED: 'REVERSED',
} as const;

export type AdjustmentStatus =
  (typeof ADJUSTMENT_STATUS)[keyof typeof ADJUSTMENT_STATUS];

export const REFUND_STATUS = {
  POSTED: 'POSTED',
} as const;

export type RefundStatus = (typeof REFUND_STATUS)[keyof typeof REFUND_STATUS];

export const EXPENSE_CATEGORY_STATUS = {
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
} as const;

export type ExpenseCategoryStatus =
  (typeof EXPENSE_CATEGORY_STATUS)[keyof typeof EXPENSE_CATEGORY_STATUS];

export const EXPENSE_STATUS = {
  POSTED: 'POSTED',
  REVERSED: 'REVERSED',
} as const;

export type ExpenseStatus = (typeof EXPENSE_STATUS)[keyof typeof EXPENSE_STATUS];

export const EXPENSE_PAYMENT_STATUS = {
  PAID: 'PAID',
} as const;

export type ExpensePaymentStatus =
  (typeof EXPENSE_PAYMENT_STATUS)[keyof typeof EXPENSE_PAYMENT_STATUS];

export const DEFAULT_EXPENSE_CATEGORIES = [
  'Milk Purchase',
  'Dairy Product Purchase',
  'Employee Salary',
  'Delivery Fuel',
  'Vehicle Maintenance',
  'Shop Rent',
  'Electricity',
  'Water',
  'Ice & Cooling',
  'Packaging',
  'Equipment',
  'Cleaning',
  'Internet and Phone',
  'Miscellaneous',
] as const;

export const FINANCIAL_AUDIT_EVENT_TYPES = {
  OPENING_BALANCE_INITIALIZED: 'OPENING_BALANCE_INITIALIZED',
  INVOICE_PREVIEWED: 'INVOICE_PREVIEWED',
  INVOICE_POSTED: 'INVOICE_POSTED',
  SUPPLEMENTAL_INVOICE_POSTED: 'SUPPLEMENTAL_INVOICE_POSTED',
  BULK_INVOICE_JOB_STARTED: 'BULK_INVOICE_JOB_STARTED',
  BULK_INVOICE_JOB_COMPLETED: 'BULK_INVOICE_JOB_COMPLETED',
  INVOICE_VOIDED: 'INVOICE_VOIDED',
  INVOICE_REISSUED: 'INVOICE_REISSUED',
  PAYMENT_RECORDED: 'PAYMENT_RECORDED',
  PAYMENT_ALLOCATED: 'PAYMENT_ALLOCATED',
  PAYMENT_UNALLOCATED: 'PAYMENT_UNALLOCATED',
  ADVANCE_APPLIED: 'ADVANCE_APPLIED',
  PAYMENT_REVERSED: 'PAYMENT_REVERSED',
  CUSTOMER_REFUND_RECORDED: 'CUSTOMER_REFUND_RECORDED',
  FINANCIAL_ADJUSTMENT_POSTED: 'FINANCIAL_ADJUSTMENT_POSTED',
  FINANCIAL_ADJUSTMENT_REVERSED: 'FINANCIAL_ADJUSTMENT_REVERSED',
  EXPENSE_CATEGORY_CREATED: 'EXPENSE_CATEGORY_CREATED',
  EXPENSE_CATEGORY_UPDATED: 'EXPENSE_CATEGORY_UPDATED',
  EXPENSE_POSTED: 'EXPENSE_POSTED',
  EXPENSE_REVERSED: 'EXPENSE_REVERSED',
  BILLING_PERIOD_CLOSED: 'BILLING_PERIOD_CLOSED',
  BILLING_PERIOD_REOPENED: 'BILLING_PERIOD_REOPENED',
} as const;

export type FinancialAuditEventType =
  (typeof FINANCIAL_AUDIT_EVENT_TYPES)[keyof typeof FINANCIAL_AUDIT_EVENT_TYPES];

// ---------------------------------------------------------------------------
// Phase 8.7: SaaS Subscription Billing & Manual UPI Payment Verification
// ---------------------------------------------------------------------------

export const SAAS_PAYMENT_STATUS = {
  PENDING_VERIFICATION: 'PENDING_VERIFICATION',
  VERIFIED: 'VERIFIED',
  REJECTED: 'REJECTED',
} as const;

export type SaasPaymentStatus =
  (typeof SAAS_PAYMENT_STATUS)[keyof typeof SAAS_PAYMENT_STATUS];

export const SAAS_PAYMENT_REQUEST_TYPE = {
  NEW_PAID: 'NEW_PAID',
  RENEWAL: 'RENEWAL',
  UPGRADE: 'UPGRADE',
  DOWNGRADE: 'DOWNGRADE',
} as const;

export type SaasPaymentRequestType =
  (typeof SAAS_PAYMENT_REQUEST_TYPE)[keyof typeof SAAS_PAYMENT_REQUEST_TYPE];

export const SUBSCRIPTION_HISTORY_EVENT_TYPES = {
  TRIAL_STARTED: 'TRIAL_STARTED',
  PAYMENT_SUBMITTED: 'PAYMENT_SUBMITTED',
  PAYMENT_VERIFIED_ACTIVATED: 'PAYMENT_VERIFIED_ACTIVATED',
  PAYMENT_REJECTED: 'PAYMENT_REJECTED',
  PLAN_CHANGED: 'PLAN_CHANGED',
  STATUS_CHANGED: 'STATUS_CHANGED',
  TRIAL_EXTENDED: 'TRIAL_EXTENDED',
  SUBSCRIPTION_ACTIVATED_MANUAL: 'SUBSCRIPTION_ACTIVATED_MANUAL',
  MODULE_ENTITLEMENTS_UPDATED: 'MODULE_ENTITLEMENTS_UPDATED',
  MODULE_GRANTED: 'MODULE_GRANTED',
  MODULE_REVOKED: 'MODULE_REVOKED',
  COMPLIMENTARY_MODULE_GRANTED: 'COMPLIMENTARY_MODULE_GRANTED',
} as const;

export type SubscriptionHistoryEventType =
  (typeof SUBSCRIPTION_HISTORY_EVENT_TYPES)[keyof typeof SUBSCRIPTION_HISTORY_EVENT_TYPES];

export const SUBSCRIPTION_DISCOUNT_TYPES = {
  NONE: 'NONE',
  FIXED_PAISE: 'FIXED_PAISE',
  PERCENT: 'PERCENT',
} as const;

export type SubscriptionDiscountType =
  (typeof SUBSCRIPTION_DISCOUNT_TYPES)[keyof typeof SUBSCRIPTION_DISCOUNT_TYPES];

export const SUPPORTED_LOCALES = ['en-IN', 'hi-IN', 'te-IN'] as const;
export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];
export const DEFAULT_LOCALE: SupportedLocale = 'en-IN';

// ---------------------------------------------------------------------------
// Phase 9.7.2: In-App Notification Foundation
// ---------------------------------------------------------------------------

export const NOTIFICATION_SUBJECT_TYPES = {
  USER: 'USER',
  CUSTOMER: 'CUSTOMER',
} as const;

export type NotificationSubjectType =
  (typeof NOTIFICATION_SUBJECT_TYPES)[keyof typeof NOTIFICATION_SUBJECT_TYPES];

export const NOTIFICATION_CATEGORIES = {
  DELIVERY: 'DELIVERY',
  BILLING: 'BILLING',
  PAYMENT: 'PAYMENT',
  REQUEST: 'REQUEST',
  SCHEDULE: 'SCHEDULE',
  ACCOUNT: 'ACCOUNT',
  SECURITY: 'SECURITY',
  SUBSCRIPTION: 'SUBSCRIPTION',
  SYSTEM: 'SYSTEM',
} as const;

export type NotificationCategory =
  (typeof NOTIFICATION_CATEGORIES)[keyof typeof NOTIFICATION_CATEGORIES];

export const ALL_NOTIFICATION_CATEGORIES: readonly NotificationCategory[] = [
  NOTIFICATION_CATEGORIES.DELIVERY,
  NOTIFICATION_CATEGORIES.BILLING,
  NOTIFICATION_CATEGORIES.PAYMENT,
  NOTIFICATION_CATEGORIES.REQUEST,
  NOTIFICATION_CATEGORIES.SCHEDULE,
  NOTIFICATION_CATEGORIES.ACCOUNT,
  NOTIFICATION_CATEGORIES.SECURITY,
  NOTIFICATION_CATEGORIES.SUBSCRIPTION,
  NOTIFICATION_CATEGORIES.SYSTEM,
] as const;

export const NOTIFICATION_PRIORITIES = {
  LOW: 'LOW',
  NORMAL: 'NORMAL',
  HIGH: 'HIGH',
  CRITICAL: 'CRITICAL',
} as const;

export type NotificationPriority =
  (typeof NOTIFICATION_PRIORITIES)[keyof typeof NOTIFICATION_PRIORITIES];

export const NOTIFICATION_DEFAULT_RETENTION_DAYS = 60;
export const NOTIFICATION_MAX_RETENTION_DAYS = 90;
export const NOTIFICATION_MAX_PARAMS_BYTES = 1024;
export const NOTIFICATION_DEFAULT_PAGE_LIMIT = 20;
export const NOTIFICATION_MAX_PAGE_LIMIT = 50;
export const NOTIFICATION_MAX_DEDUPE_KEY_LENGTH = 160;
export const NOTIFICATION_MAX_DEEP_LINK_LENGTH = 200;

// ---------------------------------------------------------------------------
// Phase 9.7.4: Android FCM Push Notifications
// ---------------------------------------------------------------------------

export const NOTIFICATION_OUTBOX_CHANNELS = {
  IN_APP: 'IN_APP',
  FCM_PUSH: 'FCM_PUSH',
} as const;

export type NotificationOutboxChannel =
  (typeof NOTIFICATION_OUTBOX_CHANNELS)[keyof typeof NOTIFICATION_OUTBOX_CHANNELS];

export const NOTIFICATION_DEVICE_PLATFORMS = {
  ANDROID: 'ANDROID',
} as const;

export type NotificationDevicePlatform =
  (typeof NOTIFICATION_DEVICE_PLATFORMS)[keyof typeof NOTIFICATION_DEVICE_PLATFORMS];

export const NOTIFICATION_DEVICE_TOKEN_STATUS = {
  ACTIVE: 'ACTIVE',
  REVOKED: 'REVOKED',
  INVALID: 'INVALID',
} as const;

export type NotificationDeviceTokenStatus =
  (typeof NOTIFICATION_DEVICE_TOKEN_STATUS)[keyof typeof NOTIFICATION_DEVICE_TOKEN_STATUS];

export const NOTIFICATION_DEVICE_REVOCATION_REASONS = {
  USER_LOGOUT: 'USER_LOGOUT',
  USER_REMOVED: 'USER_REMOVED',
  DEVICE_LIMIT_EVICTED: 'DEVICE_LIMIT_EVICTED',
  SHARED_DEVICE_REASSIGNED: 'SHARED_DEVICE_REASSIGNED',
  PASSWORD_CHANGED: 'PASSWORD_CHANGED',
  PASSWORD_RESET: 'PASSWORD_RESET',
  ACCOUNT_SUSPENDED: 'ACCOUNT_SUSPENDED',
  ACCOUNT_DEACTIVATED: 'ACCOUNT_DEACTIVATED',
  SHOP_SUSPENDED: 'SHOP_SUSPENDED',
  SHOP_DEACTIVATED: 'SHOP_DEACTIVATED',
  SESSION_REVOKED: 'SESSION_REVOKED',
  TOKEN_ROTATED: 'TOKEN_ROTATED',
  FCM_UNREGISTERED: 'FCM_UNREGISTERED',
  FCM_INVALID_ARGUMENT: 'FCM_INVALID_ARGUMENT',
  FCM_SENDER_MISMATCH: 'FCM_SENDER_MISMATCH',
} as const;

export type NotificationDeviceRevocationReason =
  (typeof NOTIFICATION_DEVICE_REVOCATION_REASONS)[keyof typeof NOTIFICATION_DEVICE_REVOCATION_REASONS];

export const ANDROID_NOTIFICATION_CHANNELS = {
  MILK_DELIVERY: 'milk_delivery',
  BILLING_PAYMENTS: 'billing_payments',
  REQUESTS_UPDATES: 'requests_updates',
  SECURITY_ALERTS: 'security_alerts',
} as const;

export type AndroidNotificationChannelId =
  (typeof ANDROID_NOTIFICATION_CHANNELS)[keyof typeof ANDROID_NOTIFICATION_CHANNELS];

export const NOTIFICATION_MAX_DEVICES_PER_SUBJECT = 5;
export const NOTIFICATION_DEVICE_TOKEN_RETENTION_DAYS = 90;
export const NOTIFICATION_DEVICE_REVOKED_TTL_DAYS = 14;
export const NOTIFICATION_PUSH_TITLE_MAX_LENGTH = 80;
export const NOTIFICATION_PUSH_BODY_MAX_LENGTH = 180;
export const NOTIFICATION_PUSH_ALLOWED_ROLES = [
  USER_ROLES.SHOP_OWNER,
  USER_ROLES.DELIVERY_EMPLOYEE,
  USER_ROLES.CUSTOMER,
] as const;



