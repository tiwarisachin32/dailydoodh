import { z } from 'zod';
import {
  MAX_WHATSAPP_TEMPLATE_LENGTH,
  WHATSAPP_SHARE_TYPES,
  validateWhatsAppTemplate,
} from '../services/whatsappShareService.ts';
import {
  ADJUSTMENT_KINDS,
  ALL_PLATFORM_MODULES,
  ALLOCATION_CREDIT_SOURCE_TYPES,
  ALLOCATION_TARGET_TYPES,
  CUSTOMER_DELIVERY_EXCEPTION_TYPES,
  CUSTOMER_MILK_REQUEST_STATUS,
  CUSTOMER_MILK_REQUEST_TYPES,
  CUSTOMER_REQUEST_APPROVAL_MODES,
  CUSTOMER_STATUS,
  CUSTOMER_SUBSCRIPTION_STATUS,
  DELIVERY_EXCEPTION_REASONS,
  DELIVERY_ITEM_STATUS,
  DELIVERY_SHIFTS,
  DELIVERY_STOP_STATUS,
  EMPLOYEE_LEAVE_TYPES,
  EMPLOYEE_PROFILE_STATUS,
  EXCEPTION_APPLICABLE_SHIFTS,
  EXCEPTION_SCOPE_TYPES,
  EXPENSE_CATEGORY_STATUS,
  EXPENSE_STATUS,
  EXTRA_RECURRENCE_MODES,
  FULFILMENT_MODES,
  SUBSCRIPTION_FULFILMENT_MODES,
  INVOICE_PAYMENT_STATUS,
  INVOICE_STATUS,
  INVOICE_TYPES,
  LEAVE_REPLACEMENT_STRATEGIES,
  LEDGER_DIRECTIONS,
  MAX_DELIVERY_BULK_BATCH_SIZE,
  MAX_FINANCIAL_TRANSACTION_PAISE,
  MAX_PRODUCT_PRICE_PAISE,
  MODULE_ENTITLEMENT_SOURCES,
  MODULE_ENTITLEMENT_STATUS,
  NOTIFICATION_CATEGORIES,
  NOTIFICATION_MAX_PAGE_LIMIT,
  OPENING_BALANCE_TYPES,
  OPERATIONAL_EXCEPTION_STATUS,
  PAYMENT_ALLOCATION_STRATEGIES,
  PAYMENT_METHODS,
  PAYMENT_STATUS,
  PICKUP_ITEM_STATUS,
  PLATFORM_MODULES,
  PRODUCT_BASE_UNITS,
  PRODUCT_CATEGORIES,
  PRODUCT_DISPLAY_UNITS,
  PRODUCT_STATUS,
  ROUTE_STATUS,
  SAAS_PAYMENT_STATUS,
  SHOP_STATUS,
  SUBSCRIPTION_DELIVERY_SHIFTS,
  SUBSCRIPTION_DISCOUNT_TYPES,
  SUBSCRIPTION_FREQUENCIES,
  SUBSCRIPTION_PRICING_MODES,
  SUBSCRIPTION_STATUS,
  SUPPORTED_LOCALES,
  TEMPORARY_ASSIGNMENT_SCOPES,
  WEEKDAYS,
} from '../constants/domain.ts';
import { hasSafePlainText, validateUpiId } from '../services/upiQrService.ts';

const mobileSchema = z
  .string()
  .trim()
  .min(10, 'Mobile number must be at least 10 digits')
  .max(16, 'Mobile number is too long')
  .regex(/^[+\d\s-]+$/, 'Invalid mobile number format');

const optionalMobileSchema = mobileSchema.nullable().optional().or(z.literal(''));

const timeHhMmSchema = z
  .string()
  .trim()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Time must be in HH:MM 24-hour format')
  .nullable()
  .optional()
  .or(z.literal(''));

const businessDateSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format');

const objectIdSchema = z
  .string()
  .trim()
  .regex(/^[a-fA-F0-9]{24}$/, 'Invalid identifier format');

export const idParamSchema = z
  .object({
    id: objectIdSchema,
  })
  .strict();

export const shopIdParamSchema = z
  .object({
    shopId: objectIdSchema,
  })
  .strict();

export const loginSchema = z
  .object({
    identifier: z
      .string()
      .trim()
      .min(3, 'Enter your registered mobile number or email')
      .max(160),
    password: z.string().min(1, 'Password is required').max(128),
  })
  .strict();

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required').max(128),
    newPassword: z
      .string()
      .min(8, 'New password must be at least 8 characters')
      .max(128),
  })
  .strict();

export const updateUserPreferencesSchema = z
  .object({
    preferredLocale: z.enum(SUPPORTED_LOCALES),
  })
  .strict();

export const customerLoginSchema = z
  .object({
    shopCode: z
      .string()
      .trim()
      .min(2, 'Enter your milk shop code')
      .max(32, 'Shop code is too long'),
    mobile: mobileSchema,
    password: z.string().min(1, 'Password is required').max(128),
  })
  .strict();

const optionalDeviceLabelSchema = z
  .string()
  .trim()
  .max(80, 'Device label is too long')
  .optional()
  .nullable();

export const nativeLoginSchema = z
  .object({
    identifier: z
      .string()
      .trim()
      .min(3, 'Enter your registered mobile number or email')
      .max(160),
    password: z.string().min(1, 'Password is required').max(128),
    deviceLabel: optionalDeviceLabelSchema,
  })
  .strict();

export const nativeCustomerLoginSchema = z
  .object({
    shopCode: z
      .string()
      .trim()
      .min(2, 'Enter your milk shop code')
      .max(32, 'Shop code is too long'),
    mobile: mobileSchema,
    password: z.string().min(1, 'Password is required').max(128),
    deviceLabel: optionalDeviceLabelSchema,
  })
  .strict();

export const nativeRefreshSchema = z
  .object({
    refreshToken: z
      .string()
      .trim()
      .min(32, 'Invalid refresh credential')
      .max(256, 'Invalid refresh credential'),
  })
  .strict();

export const nativeLogoutSchema = z
  .object({
    refreshToken: z.string().trim().max(256).optional().nullable(),
  })
  .strict();

export const suspendCustomerPortalSchema = z
  .object({
    reason: z.string().trim().max(240).optional().nullable(),
  })
  .strict();

export const customerPortalCalendarQuerySchema = z
  .object({
    month: z
      .string()
      .trim()
      .regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Month must be in YYYY-MM format')
      .optional(),
  })
  .strict();

const customerRequestedSubscriptionChangesSchema = z
  .object({
    quantityBase: z.number().int().positive().max(100000).nullable().optional(),
    deliveryShift: z
      .enum([
        SUBSCRIPTION_DELIVERY_SHIFTS.MORNING,
        SUBSCRIPTION_DELIVERY_SHIFTS.EVENING,
      ])
      .nullable()
      .optional(),
    frequency: z
      .enum([
        SUBSCRIPTION_FREQUENCIES.DAILY,
        SUBSCRIPTION_FREQUENCIES.ALTERNATE_DAYS,
        SUBSCRIPTION_FREQUENCIES.SELECTED_WEEKDAYS,
        SUBSCRIPTION_FREQUENCIES.WEEKDAYS,
        SUBSCRIPTION_FREQUENCIES.WEEKENDS,
        SUBSCRIPTION_FREQUENCIES.EVERY_N_DAYS,
      ])
      .nullable()
      .optional(),
    selectedWeekdays: z.array(z.enum(WEEKDAYS)).max(7).optional(),
    intervalDays: z.number().int().min(1).max(365).nullable().optional(),
    status: z
      .enum([
        CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE,
        CUSTOMER_SUBSCRIPTION_STATUS.PAUSED,
        CUSTOMER_SUBSCRIPTION_STATUS.STOPPED,
      ])
      .nullable()
      .optional(),
  })
  .strict();

export const customerMilkRequestSubmitSchema = z
  .object({
    requestType: z.enum([
      CUSTOMER_MILK_REQUEST_TYPES.SKIP_DELIVERY,
      CUSTOMER_MILK_REQUEST_TYPES.QUANTITY_OVERRIDE,
      CUSTOMER_MILK_REQUEST_TYPES.EXTRA_MILK,
      CUSTOMER_MILK_REQUEST_TYPES.VACATION,
      CUSTOMER_MILK_REQUEST_TYPES.VACATION_RESUME,
      CUSTOMER_MILK_REQUEST_TYPES.SUBSCRIPTION_CHANGE,
    ]),
    customerSubscriptionId: objectIdSchema.nullable().optional(),
    productId: objectIdSchema.nullable().optional(),
    targetExceptionId: objectIdSchema.nullable().optional(),
    startDate: businessDateSchema,
    endDateInclusive: businessDateSchema.nullable().optional(),
    applicableShift: z
      .enum([
        EXCEPTION_APPLICABLE_SHIFTS.ALL_SHIFTS,
        EXCEPTION_APPLICABLE_SHIFTS.MORNING,
        EXCEPTION_APPLICABLE_SHIFTS.EVENING,
      ])
      .optional(),
    requestedQuantityBase: z
      .number()
      .int()
      .positive()
      .max(100000)
      .nullable()
      .optional(),
    extraQuantityBase: z
      .number()
      .int()
      .positive()
      .max(100000)
      .nullable()
      .optional(),
    requestedSubscriptionChanges: customerRequestedSubscriptionChangesSchema
      .nullable()
      .optional(),
    reason: z.string().trim().max(240).nullable().optional(),
    idempotencyKey: z
      .string()
      .trim()
      .min(1)
      .max(120)
      .regex(/^[A-Za-z0-9_.:-]+$/, 'Invalid idempotency key format')
      .nullable()
      .optional(),
  })
  .strict();

export const customerMilkRequestListQuerySchema = z
  .object({
    status: z
      .enum([
        'ALL',
        CUSTOMER_MILK_REQUEST_STATUS.PENDING,
        CUSTOMER_MILK_REQUEST_STATUS.APPROVED,
        CUSTOMER_MILK_REQUEST_STATUS.REJECTED,
        CUSTOMER_MILK_REQUEST_STATUS.CANCELLED,
        CUSTOMER_MILK_REQUEST_STATUS.APPLIED,
      ])
      .optional()
      .default('ALL'),
    limit: z.coerce.number().int().min(1).max(100).optional().default(50),
  })
  .strict();

const customerRequestApprovalModeEnum = z.enum([
  CUSTOMER_REQUEST_APPROVAL_MODES.AUTO_BEFORE_CUTOFF,
  CUSTOMER_REQUEST_APPROVAL_MODES.MANUAL,
]);

const hhMmTimeSchema = z
  .string()
  .trim()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Time must be in HH:MM 24-hour format.');

export const shopCustomerRequestsQuerySchema = z
  .object({
    status: z
      .enum([
        'ALL',
        CUSTOMER_MILK_REQUEST_STATUS.PENDING,
        CUSTOMER_MILK_REQUEST_STATUS.APPROVED,
        CUSTOMER_MILK_REQUEST_STATUS.REJECTED,
        CUSTOMER_MILK_REQUEST_STATUS.CANCELLED,
        CUSTOMER_MILK_REQUEST_STATUS.APPLIED,
      ])
      .optional()
      .default('ALL'),
    requestType: z
      .enum([
        'ALL',
        CUSTOMER_MILK_REQUEST_TYPES.SKIP_DELIVERY,
        CUSTOMER_MILK_REQUEST_TYPES.QUANTITY_OVERRIDE,
        CUSTOMER_MILK_REQUEST_TYPES.EXTRA_MILK,
        CUSTOMER_MILK_REQUEST_TYPES.VACATION,
        CUSTOMER_MILK_REQUEST_TYPES.VACATION_RESUME,
        CUSTOMER_MILK_REQUEST_TYPES.SUBSCRIPTION_CHANGE,
      ])
      .optional()
      .default('ALL'),
    shift: z
      .enum([
        'ALL',
        EXCEPTION_APPLICABLE_SHIFTS.MORNING,
        EXCEPTION_APPLICABLE_SHIFTS.EVENING,
        EXCEPTION_APPLICABLE_SHIFTS.ALL_SHIFTS,
      ])
      .optional()
      .default('ALL'),
    customerId: objectIdSchema.optional(),
    page: z.coerce.number().int().min(1).max(1000).optional().default(1),
    limit: z.coerce.number().int().min(1).max(100).optional().default(30),
  })
  .strict();

export const approveCustomerMilkRequestSchema = z
  .object({
    note: z.string().trim().max(240).optional(),
  })
  .strict();

export const rejectCustomerMilkRequestSchema = z
  .object({
    rejectionReason: z
      .string()
      .trim()
      .min(1, 'Rejection reason is required.')
      .max(240),
  })
  .strict();

export const updateCustomerRequestPolicySchema = z
  .object({
    policyEnabled: z.boolean(),
    approvalModes: z
      .object({
        SKIP_DELIVERY: customerRequestApprovalModeEnum,
        TEMP_QTY_DECREASE: customerRequestApprovalModeEnum,
        TEMP_QTY_INCREASE: customerRequestApprovalModeEnum,
        EXTRA_MILK: customerRequestApprovalModeEnum,
        VACATION: customerRequestApprovalModeEnum,
        VACATION_RESUME: customerRequestApprovalModeEnum,
        SUBSCRIPTION_CHANGE: customerRequestApprovalModeEnum,
        FULFILMENT_CHANGE: customerRequestApprovalModeEnum,
      })
      .strict(),
    morningCutoff: z
      .object({
        daysBefore: z.number().int().min(0).max(7),
        timeHhMm: hhMmTimeSchema,
      })
      .strict(),
    eveningCutoff: z
      .object({
        daysBefore: z.number().int().min(0).max(7),
        timeHhMm: hhMmTimeSchema,
      })
      .strict(),
    applyToPickupSchedules: z.boolean(),
    allowOwnerLateApproval: z.boolean(),
  })
  .strict();

const platformModuleEnum = z.enum([
  PLATFORM_MODULES.DELIVERY,
  PLATFORM_MODULES.PICKUP,
  PLATFORM_MODULES.POS,
]);

const moduleDateInputSchema = z
  .string()
  .trim()
  .refine(
    (val) => !Number.isNaN(Date.parse(val)),
    'Must be a valid ISO date or YYYY-MM-DD date string'
  );

export const shopModuleGrantInputSchema = z
  .object({
    module: platformModuleEnum,
    status: z
      .enum([MODULE_ENTITLEMENT_STATUS.ACTIVE, MODULE_ENTITLEMENT_STATUS.REVOKED])
      .optional(),
    source: z
      .enum([
        MODULE_ENTITLEMENT_SOURCES.PLAN_INCLUDED,
        MODULE_ENTITLEMENT_SOURCES.PLATFORM_GRANTED,
        MODULE_ENTITLEMENT_SOURCES.COMPLIMENTARY,
      ])
      .optional(),
    effectiveFrom: moduleDateInputSchema.optional(),
    expiresAt: moduleDateInputSchema.nullable().optional(),
    isComplimentary: z.boolean().optional(),
    reason: z
      .string()
      .trim()
      .max(300)
      .refine((val) => !val || hasSafePlainText(val), 'Invalid characters in reason.')
      .nullable()
      .optional(),
  })
  .strict();

export const createShopSchema = z
  .object({
    shopName: z.string().trim().min(2).max(140),
    ownerName: z.string().trim().min(2).max(120),
    mobile: mobileSchema,
    email: z.string().trim().email('Valid email is required').max(160),
    address: z.string().trim().min(4).max(300),
    city: z.string().trim().min(2).max(100),
    state: z.string().trim().min(2).max(100),
    postalCode: z.string().trim().min(4).max(12),
    upiId: z
      .string()
      .trim()
      .max(100, 'UPI ID must be 100 characters or fewer.')
      .refine((val) => {
        if (!val) return true;
        return validateUpiId(val).valid;
      }, 'Enter a valid UPI ID (for example, dairyshop@okicici).')
      .optional()
      .or(z.literal('')),
    planId: objectIdSchema.optional(),
    initialPassword: z.string().min(8).max(128),
    modules: z
      .array(platformModuleEnum)
      .min(1, 'Select at least one business module for the shop.')
      .max(ALL_PLATFORM_MODULES.length)
      .optional(),
    moduleEntitlements: z
      .array(shopModuleGrantInputSchema)
      .min(1, 'Select at least one business module for the shop.')
      .max(12)
      .optional(),
  })
  .strict();

export const updateShopAdminSchema = z
  .object({
    shopName: z.string().trim().min(2).max(140).optional(),
    ownerName: z.string().trim().min(2).max(120).optional(),
    mobile: mobileSchema.optional(),
    email: z.string().trim().email().max(160).optional(),
    address: z.string().trim().min(4).max(300).optional(),
    city: z.string().trim().min(2).max(100).optional(),
    state: z.string().trim().min(2).max(100).optional(),
    postalCode: z.string().trim().min(4).max(12).optional(),
    upiId: z.string().trim().max(100).nullable().optional(),
  })
  .strict();

export const updateShopStatusSchema = z
  .object({
    status: z.enum([
      SHOP_STATUS.ACTIVE,
      SHOP_STATUS.INACTIVE,
      SHOP_STATUS.SUSPENDED,
    ]),
    reason: z.string().trim().max(240).optional(),
  })
  .strict();

export const resetOwnerAccessSchema = z
  .object({
    temporaryPassword: z.string().min(8).max(128),
  })
  .strict();

const planModulePricingInputSchema = z
  .object({
    DELIVERY: z.number().int().min(0).max(10_000_000).nullable().optional(),
    PICKUP: z.number().int().min(0).max(10_000_000).nullable().optional(),
    POS: z.number().int().min(0).max(10_000_000).nullable().optional(),
  })
  .strict();

const planBundleDiscountInputSchema = z
  .object({
    combinationKey: z.string().trim().max(40).optional(),
    modules: z
      .array(platformModuleEnum)
      .min(1, 'Select at least one module for a bundle rule.')
      .max(ALL_PLATFORM_MODULES.length),
    discountType: z.enum([
      SUBSCRIPTION_DISCOUNT_TYPES.FIXED_PAISE,
      SUBSCRIPTION_DISCOUNT_TYPES.PERCENT,
    ]),
    discountValue: z.number().int().min(0).max(10_000_000),
    label: z
      .string()
      .trim()
      .max(120)
      .refine((val) => !val || hasSafePlainText(val), 'Invalid characters in discount label.')
      .nullable()
      .optional(),
    isActive: z.boolean().default(true),
  })
  .strict()
  .superRefine((val, ctx) => {
    if (
      val.discountType === SUBSCRIPTION_DISCOUNT_TYPES.PERCENT &&
      val.discountValue > 100
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['discountValue'],
        message: 'Percentage discount cannot exceed 100%.',
      });
    }
  });

export const createPlanSchema = z
  .object({
    planCode: z
      .string()
      .trim()
      .min(2)
      .max(32)
      .regex(/^[A-Za-z0-9_-]+$/, 'Plan code may contain letters, numbers, - and _'),
    name: z.string().trim().min(2).max(80),
    description: z
      .string()
      .trim()
      .max(300)
      .refine((val) => !val || hasSafePlainText(val), 'Invalid characters in description.')
      .optional(),
    monthlyPricePaise: z.number().int().min(0).max(10_000_000),
    maxCustomers: z.number().int().min(1).max(1_000_000),
    maxEmployees: z.number().int().min(1).max(10_000),
    includedModules: z
      .array(platformModuleEnum)
      .min(1, 'Plan must include at least one default module.')
      .max(ALL_PLATFORM_MODULES.length)
      .optional(),
    availableModules: z
      .array(platformModuleEnum)
      .min(1, 'Plan must support at least one available module.')
      .max(ALL_PLATFORM_MODULES.length)
      .optional(),
    modulePricing: planModulePricingInputSchema.optional(),
    bundleDiscounts: z.array(planBundleDiscountInputSchema).max(21).optional(),
    pricingEffectiveFrom: moduleDateInputSchema.nullable().optional(),
    pricingChangeNote: z
      .string()
      .trim()
      .max(240)
      .refine((val) => !val || hasSafePlainText(val), 'Invalid characters in pricing note.')
      .nullable()
      .optional(),
    features: z.array(z.string().trim().min(1).max(160)).max(20).default([]),
    isActive: z.boolean().default(true),
    sortOrder: z.number().int().min(0).max(999).default(10),
  })
  .strict();

export const updatePlanSchema = z
  .object({
    name: z.string().trim().min(2).max(80).optional(),
    description: z
      .string()
      .trim()
      .max(300)
      .refine((val) => !val || hasSafePlainText(val), 'Invalid characters in description.')
      .optional(),
    monthlyPricePaise: z.number().int().min(0).max(10_000_000).optional(),
    maxCustomers: z.number().int().min(1).max(1_000_000).optional(),
    maxEmployees: z.number().int().min(1).max(10_000).optional(),
    includedModules: z
      .array(platformModuleEnum)
      .min(1, 'Plan must include at least one default module.')
      .max(ALL_PLATFORM_MODULES.length)
      .optional(),
    availableModules: z
      .array(platformModuleEnum)
      .min(1, 'Plan must support at least one available module.')
      .max(ALL_PLATFORM_MODULES.length)
      .optional(),
    modulePricing: planModulePricingInputSchema.optional(),
    bundleDiscounts: z.array(planBundleDiscountInputSchema).max(21).optional(),
    pricingEffectiveFrom: moduleDateInputSchema.nullable().optional(),
    pricingChangeNote: z
      .string()
      .trim()
      .max(240)
      .refine((val) => !val || hasSafePlainText(val), 'Invalid characters in pricing note.')
      .nullable()
      .optional(),
    features: z.array(z.string().trim().min(1).max(160)).max(20).optional(),
    isActive: z.boolean().optional(),
    sortOrder: z.number().int().min(0).max(999).optional(),
  })
  .strict();

export const updateShopModuleEntitlementsSchema = z
  .object({
    moduleEntitlements: z
      .array(shopModuleGrantInputSchema)
      .min(1, 'Select at least one business module.')
      .max(12),
    reason: z
      .string()
      .trim()
      .max(300)
      .refine((val) => !val || hasSafePlainText(val), 'Invalid characters in reason.')
      .optional(),
    confirmUnresolvedObligations: z.boolean().optional(),
  })
  .strict();

export const checkModuleObligationsSchema = z
  .object({
    targetModules: z.array(platformModuleEnum).max(ALL_PLATFORM_MODULES.length),
    moduleEntitlements: z.array(shopModuleGrantInputSchema).max(12).optional(),
  })
  .strict();

export const updateSubscriptionAdminSchema = z
  .object({
    planId: objectIdSchema.optional(),
    status: z
      .enum([
        SUBSCRIPTION_STATUS.TRIAL,
        SUBSCRIPTION_STATUS.ACTIVE,
        SUBSCRIPTION_STATUS.GRACE_PERIOD,
        SUBSCRIPTION_STATUS.EXPIRED,
        SUBSCRIPTION_STATUS.SUSPENDED,
      ])
      .optional(),
    extendTrialMonths: z.number().int().min(1).max(12).optional(),
    activateMonths: z.number().int().min(1).max(24).optional(),
    reason: z
      .string()
      .trim()
      .max(300)
      .refine((val) => !val || hasSafePlainText(val), 'Invalid characters in reason.')
      .optional(),
  })
  .strict();

export const updatePlatformSettingsSchema = z
  .object({
    applicationName: z.string().trim().min(2).max(80).optional(),
    trialDurationMonths: z.number().int().min(1).max(12).optional(),
    gracePeriodDays: z.number().int().min(0).max(60).optional(),
    supportEmail: z.string().trim().email().max(160).or(z.literal('')).optional(),
    supportMobile: z.string().trim().max(20).optional(),
    platformUpiEnabled: z.boolean().optional(),
    platformUpiId: z
      .string()
      .trim()
      .max(100, 'Platform UPI ID must be 100 characters or fewer.')
      .refine((val) => {
        if (!val) return true;
        return validateUpiId(val).valid;
      }, 'Enter a valid UPI ID (for example, dailydoodh@okicici).')
      .nullable()
      .optional()
      .or(z.literal('')),
    platformUpiPayeeName: z
      .string()
      .trim()
      .min(2, 'Platform payee name must be at least 2 characters.')
      .max(120)
      .refine((val) => hasSafePlainText(val), 'Invalid characters in payee name.')
      .optional(),
    platformPaymentInstructions: z
      .string()
      .trim()
      .max(500)
      .refine(
        (val) => !val || hasSafePlainText(val),
        'Invalid characters in payment instructions.'
      )
      .optional(),
    maintenanceMode: z.boolean().optional(),
    storageQuotaMb: z.number().int().min(64).max(1_000_000).optional(),
  })
  .strict();

export const quoteShopSubscriptionSchema = z
  .object({
    planId: objectIdSchema.optional(),
    selectedModules: z
      .array(platformModuleEnum)
      .min(1, 'Select at least one business module.')
      .max(ALL_PLATFORM_MODULES.length)
      .optional(),
    billingMonths: z.number().int().min(1).max(12).default(1),
  })
  .strict();

export const quoteAdminSubscriptionSchema = z
  .object({
    planId: objectIdSchema,
    shopId: objectIdSchema.optional(),
    selectedModules: z
      .array(platformModuleEnum)
      .min(1, 'Select at least one business module.')
      .max(ALL_PLATFORM_MODULES.length)
      .optional(),
    billingMonths: z.number().int().min(1).max(12).default(1),
    complimentaryModules: z
      .array(
        z
          .object({
            module: platformModuleEnum,
            isComplimentary: z.boolean().optional().default(true),
            reason: z.string().trim().max(240).nullable().optional(),
            status: z
              .enum([
                MODULE_ENTITLEMENT_STATUS.ACTIVE,
                MODULE_ENTITLEMENT_STATUS.REVOKED,
              ])
              .optional(),
          })
          .strict()
      )
      .max(ALL_PLATFORM_MODULES.length)
      .optional(),
    asOfDate: moduleDateInputSchema.optional(),
  })
  .strict();

export const submitShopSubscriptionPaymentSchema = z
  .object({
    planId: objectIdSchema.optional(),
    selectedModules: z
      .array(platformModuleEnum)
      .min(1, 'Select at least one business module.')
      .max(ALL_PLATFORM_MODULES.length)
      .optional(),
    billingMonths: z.number().int().min(1).max(12).default(1),
    utrReference: z
      .string()
      .trim()
      .min(8, 'UTR / transaction reference must be at least 8 characters.')
      .max(64, 'UTR / transaction reference must be 64 characters or fewer.')
      .regex(
        /^[A-Za-z0-9\s-]{8,64}$/,
        'UTR reference may only contain letters, numbers, spaces, and hyphens.'
      ),
    paidDate: businessDateSchema.optional().or(z.literal('')),
    notes: z
      .string()
      .trim()
      .max(300)
      .refine((val) => !val || hasSafePlainText(val), 'Invalid characters in notes.')
      .optional(),
    idempotencyKey: z
      .string()
      .trim()
      .min(4)
      .max(120)
      .regex(/^[A-Za-z0-9_.:-]+$/, 'Invalid idempotency key.')
      .optional(),
    quotationToken: z.string().trim().min(10).max(2048).optional(),
    expectedPricingVersion: z.number().int().min(1).optional(),
    expectedTotalPaise: z.number().int().min(0).max(1_000_000_000).optional(),
  })
  .strict();

export const verifySaasSubscriptionPaymentSchema = z
  .object({
    action: z.enum(['APPROVE', 'REJECT']),
    verificationNotes: z
      .string()
      .trim()
      .max(300)
      .refine(
        (val) => !val || hasSafePlainText(val),
        'Invalid characters in verification notes.'
      )
      .optional(),
    rejectionReason: z
      .string()
      .trim()
      .max(300)
      .refine(
        (val) => !val || hasSafePlainText(val),
        'Invalid characters in rejection reason.'
      )
      .optional(),
  })
  .strict()
  .superRefine((val, ctx) => {
    if (
      val.action === 'REJECT' &&
      (!val.rejectionReason || val.rejectionReason.trim().length < 3)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['rejectionReason'],
        message: 'Provide a clear rejection reason (at least 3 characters).',
      });
    }
  });

export const adminSaasPaymentsQuerySchema = z
  .object({
    status: z
      .enum([
        'ALL',
        SAAS_PAYMENT_STATUS.PENDING_VERIFICATION,
        SAAS_PAYMENT_STATUS.VERIFIED,
        SAAS_PAYMENT_STATUS.REJECTED,
      ])
      .default('ALL'),
    shopId: objectIdSchema.optional(),
    limit: z.coerce.number().int().min(1).max(200).default(50),
  })
  .strict();

export const updateShopProfileSchema = z
  .object({
    shopName: z.string().trim().min(2).max(140).optional(),
    ownerName: z.string().trim().min(2).max(120).optional(),
    mobile: mobileSchema.optional(),
    whatsappNumber: optionalMobileSchema,
    email: z.string().trim().email().max(160).optional(),
    address: z.string().trim().min(4).max(300).optional(),
    locality: z.string().trim().max(120).nullable().optional(),
    city: z.string().trim().min(2).max(100).optional(),
    state: z.string().trim().min(2).max(100).optional(),
    postalCode: z.string().trim().min(4).max(12).optional(),
    upiId: z
      .string()
      .trim()
      .max(100, 'UPI ID must be 100 characters or fewer.')
      .refine((val) => {
        if (!val) return true;
        return validateUpiId(val).valid;
      }, 'Enter a valid UPI ID (for example, dairyshop@okicici).')
      .nullable()
      .optional()
      .or(z.literal('')),
    upiDisplayName: z
      .string()
      .trim()
      .max(120)
      .refine(
        (val) => !val || (!val.includes('<') && !val.includes('>')),
        'HTML tags and angle brackets are not allowed.'
      )
      .nullable()
      .optional(),
    businessOpeningTime: timeHhMmSchema,
    businessClosingTime: timeHhMmSchema,
    morningDeliveryEnabled: z.boolean().optional(),
    eveningDeliveryEnabled: z.boolean().optional(),
    morningDeliveryStartTime: timeHhMmSchema,
    eveningDeliveryStartTime: timeHhMmSchema,
    defaultDeliveryInstructions: z.string().trim().max(300).nullable().optional(),
    invoicePrefix: z
      .string()
      .trim()
      .min(2)
      .max(12)
      .regex(/^[A-Za-z0-9_-]+$/, 'Invoice prefix may only contain letters, numbers, - and _')
      .optional(),
    paymentReceiptPrefix: z
      .string()
      .trim()
      .min(2)
      .max(12)
      .regex(/^[A-Za-z0-9_-]+$/, 'Payment prefix may only contain letters, numbers, - and _')
      .optional(),
    expensePrefix: z
      .string()
      .trim()
      .min(2)
      .max(12)
      .regex(/^[A-Za-z0-9_-]+$/, 'Expense prefix may only contain letters, numbers, - and _')
      .optional(),
    defaultInvoiceDueDays: z.number().int().min(0).max(90).optional(),
    defaultPaymentAllocationStrategy: z
      .enum([
        PAYMENT_ALLOCATION_STRATEGIES.OLDEST_DUE_FIRST,
        PAYMENT_ALLOCATION_STRATEGIES.MANUAL,
      ])
      .optional(),
    allowEmployeePaymentCollection: z.boolean().optional(),
    showPreviousBalanceOnInvoice: z.boolean().optional(),
    showPaymentInstructionsOnInvoice: z.boolean().optional(),
    bankPaymentInstructions: z
      .string()
      .trim()
      .max(500)
      .refine(
        (val) => !val || (!val.includes('<') && !val.includes('>')),
        'HTML tags and angle brackets are not allowed.'
      )
      .nullable()
      .optional(),
    invoiceFooterNote: z.string().trim().max(400).nullable().optional(),
    logoUrl: z
      .string()
      .trim()
      .url('Logo URL must be a valid http/https URL')
      .refine((u) => /^https?:\/\//i.test(u), 'Only http or https URLs are allowed')
      .nullable()
      .optional()
      .or(z.literal('')),
    posSettings: z
      .object({
        enabled: z.boolean().optional(),
        allowDiscounts: z.boolean().optional(),
        maxDiscountPercent: z.coerce.number().min(0).max(100).optional(),
        allowRegisteredCustomerAssociation: z.boolean().optional(),
        allowWalkInCredit: z.boolean().optional(),
        defaultReceiptPrefix: z
          .string()
          .trim()
          .min(2)
          .max(12)
          .regex(
            /^[A-Za-z0-9_-]+$/,
            'POS receipt prefix may only contain letters, numbers, - and _'
          )
          .optional(),
        posNotes: z
          .string()
          .trim()
          .max(300)
          .refine(
            (val) => !val || (!val.includes('<') && !val.includes('>')),
            'HTML tags and angle brackets are not allowed.'
          )
          .nullable()
          .optional(),
      })
      .strict()
      .optional(),
    storePickupSettings: z
      .object({
        enabled: z.boolean().optional(),
        morningPickupEnabled: z.boolean().optional(),
        eveningPickupEnabled: z.boolean().optional(),
        morningPickupWindow: z
          .string()
          .trim()
          .max(60)
          .refine(
            (val) => !val || (!val.includes('<') && !val.includes('>')),
            'HTML tags and angle brackets are not allowed.'
          )
          .nullable()
          .optional(),
        eveningPickupWindow: z
          .string()
          .trim()
          .max(60)
          .refine(
            (val) => !val || (!val.includes('<') && !val.includes('>')),
            'HTML tags and angle brackets are not allowed.'
          )
          .nullable()
          .optional(),
        pickupInstructions: z
          .string()
          .trim()
          .max(300)
          .refine(
            (val) => !val || (!val.includes('<') && !val.includes('>')),
            'HTML tags and angle brackets are not allowed.'
          )
          .nullable()
          .optional(),
      })
      .strict()
      .optional(),
  })
  .strict();

export const ONBOARDING_STEP_KEYS = [
  'SHOP_PROFILE',
  'SUBSCRIPTION_REVIEW',
  'MILK_PRODUCTS',
  'TEAM_AND_ROUTES',
  'CUSTOMERS',
  'MILK_SUBSCRIPTIONS',
  'BRANDING_AND_LAUNCH',
] as const;

export const updateShopOnboardingSchema = z
  .object({
    currentStep: z.number().int().min(1).max(7).optional(),
    confirmProfile: z.boolean().optional(),
    markSubscriptionReviewed: z.boolean().optional(),
    skipStep: z.enum(ONBOARDING_STEP_KEYS).optional(),
    unskipStep: z.enum(ONBOARDING_STEP_KEYS).optional(),
    dismissChecklist: z.boolean().optional(),
    resumeChecklist: z.boolean().optional(),
    completeOnboarding: z.boolean().optional(),
  })
  .strict();

export const shopListQuerySchema = z
  .object({
    search: z.string().trim().max(100).optional(),
    status: z
      .enum([
        'ALL',
        SHOP_STATUS.ACTIVE,
        SHOP_STATUS.INACTIVE,
        SHOP_STATUS.SUSPENDED,
      ])
      .optional(),
    page: z.coerce.number().int().min(1).max(1000).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict();

// Phase 2 Schemas

const employeeResponsibilityEnum = z.enum([
  'HOME_DELIVERY_ONLY',
  'STORE_PICKUP_ONLY',
  'POS_ONLY',
  'HOME_DELIVERY_AND_STORE_PICKUP',
  'HOME_DELIVERY_AND_POS',
  'STORE_PICKUP_AND_POS',
  'ALL_OPERATIONS',
]);

const employeePermissionsPatchSchema = z
  .object({
    operationalResponsibility: employeeResponsibilityEnum.optional(),
    canHandleHomeDelivery: z.boolean().optional(),
    canViewAssignedCustomers: z.boolean().optional(),
    canMarkDelivery: z.boolean().optional(),
    canUpdateDeliveredQuantity: z.boolean().optional(),
    canRecordCustomerCancellation: z.boolean().optional(),
    canCollectPayment: z.boolean().optional(),
    canViewAssignedCustomerBalance: z.boolean().optional(),
    canAddExtraDeliveryItems: z.boolean().optional(),
    canUndoOwnDelivery: z.boolean().optional(),
    canBulkMarkDelivery: z.boolean().optional(),
    canHandleStorePickup: z.boolean().optional(),
    canViewPickupQueue: z.boolean().optional(),
    canConfirmStorePickup: z.boolean().optional(),
    canAdjustPickupQuantity: z.boolean().optional(),
    canAddExtraPickupItems: z.boolean().optional(),
    canMarkPickupNotCollected: z.boolean().optional(),
    canHandlePosSales: z.boolean().optional(),
    canViewPosCatalog: z.boolean().optional(),
    canCreatePosSale: z.boolean().optional(),
    canApplyPosDiscount: z.boolean().optional(),
    canCancelPosSale: z.boolean().optional(),
    canRefundPosSale: z.boolean().optional(),
    canAccessPosReceipts: z.boolean().optional(),
  })
  .strict();

export const posCatalogQuerySchema = z
  .object({
    search: z.string().trim().max(100).optional(),
    category: z
      .enum([
        'ALL',
        'MILK',
        'CURD',
        'PANEER',
        'GHEE',
        'BUTTERMILK',
        'OTHER',
      ])
      .optional(),
    selectableOnly: z.enum(['true', 'false']).optional(),
  })
  .strict();

export const posCustomersQuerySchema = z
  .object({
    search: z.string().trim().max(100).optional(),
    limit: z.coerce.number().int().min(1).max(50).default(20),
  })
  .strict();

export const posBillingPreviewSchema = z
  .object({
    items: z
      .array(
        z
          .object({
            productId: objectIdSchema,
            quantityBase: z.number().int().min(1).max(1_000_000),
            expectedUnitPricePaise: z
              .number()
              .int()
              .min(0)
              .max(MAX_PRODUCT_PRICE_PAISE)
              .optional(),
            expectedPriceRecordId: z.string().trim().max(64).optional(),
          })
          .strict()
      )
      .min(1, 'Select at least one product for billing preview.')
      .max(50, 'Maximum 50 items per POS billing preview.'),
    customerMode: z.enum(['WALK_IN', 'REGISTERED']).default('WALK_IN'),
    customerId: objectIdSchema.nullable().optional(),
    walkInLabel: z.string().trim().max(80).nullable().optional(),
    discount: z
      .object({
        mode: z.enum(['NONE', 'FIXED_PAISE', 'PERCENT']).default('NONE'),
        value: z.number().finite().optional(),
      })
      .strict()
      .optional(),
  })
  .strict();

export const employeeListQuerySchema = z
  .object({
    search: z.string().trim().max(100).optional(),
    status: z
      .enum([
        'ALL',
        EMPLOYEE_PROFILE_STATUS.ACTIVE,
        EMPLOYEE_PROFILE_STATUS.INACTIVE,
      ])
      .optional(),
    shift: z
      .enum([
        'ALL',
        DELIVERY_SHIFTS.MORNING,
        DELIVERY_SHIFTS.EVENING,
        DELIVERY_SHIFTS.BOTH,
      ])
      .optional(),
    responsibility: z
      .enum([
        'ALL',
        'HOME_DELIVERY_ONLY',
        'STORE_PICKUP_ONLY',
        'POS_ONLY',
        'HOME_DELIVERY_AND_STORE_PICKUP',
        'HOME_DELIVERY_AND_POS',
        'STORE_PICKUP_AND_POS',
        'ALL_OPERATIONS',
      ])
      .optional(),
    page: z.coerce.number().int().min(1).max(1000).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(50),
  })
  .strict();

export const createEmployeeSchema = z
  .object({
    fullName: z.string().trim().min(2).max(120),
    mobile: mobileSchema,
    email: z.string().trim().email().max(160).nullable().optional().or(z.literal('')),
    whatsappNumber: optionalMobileSchema,
    address: z.string().trim().max(300).nullable().optional(),
    locality: z.string().trim().max(120).nullable().optional(),
    joiningDate: businessDateSchema.optional(),
    preferredShift: z
      .enum([
        DELIVERY_SHIFTS.MORNING,
        DELIVERY_SHIFTS.EVENING,
        DELIVERY_SHIFTS.BOTH,
      ])
      .default(DELIVERY_SHIFTS.MORNING),
    assignedRouteIds: z.array(objectIdSchema).max(30).optional(),
    notes: z.string().trim().max(500).nullable().optional(),
    operationalResponsibility: employeeResponsibilityEnum.optional(),
    permissions: employeePermissionsPatchSchema.optional(),
    initialPassword: z.string().min(8).max(128).optional().or(z.literal('')),
    generateTempPassword: z.boolean().optional(),
  })
  .strict();

export const updateEmployeeSchema = z
  .object({
    fullName: z.string().trim().min(2).max(120).optional(),
    mobile: mobileSchema.optional(),
    email: z.string().trim().email().max(160).nullable().optional().or(z.literal('')),
    whatsappNumber: optionalMobileSchema,
    address: z.string().trim().max(300).nullable().optional(),
    locality: z.string().trim().max(120).nullable().optional(),
    joiningDate: businessDateSchema.optional(),
    employmentEndDate: businessDateSchema.nullable().optional().or(z.literal('')),
    preferredShift: z
      .enum([
        DELIVERY_SHIFTS.MORNING,
        DELIVERY_SHIFTS.EVENING,
        DELIVERY_SHIFTS.BOTH,
      ])
      .optional(),
    assignedRouteIds: z.array(objectIdSchema).max(30).optional(),
    notes: z.string().trim().max(500).nullable().optional(),
  })
  .strict();

export const updateEmployeeStatusSchema = z
  .object({
    status: z.enum([
      EMPLOYEE_PROFILE_STATUS.ACTIVE,
      EMPLOYEE_PROFILE_STATUS.INACTIVE,
    ]),
    reason: z.string().trim().max(240).optional(),
    reassignmentAction: z.enum(['REASSIGN', 'UNASSIGN']).optional(),
    targetEmployeeId: objectIdSchema.optional(),
  })
  .strict();

export const updateEmployeePermissionsSchema = employeePermissionsPatchSchema;

export const resetEmployeePasswordSchema = z
  .object({
    temporaryPassword: z.string().min(8).max(128).optional().or(z.literal('')),
    generateTempPassword: z.boolean().optional(),
  })
  .strict();

export const routeListQuerySchema = z
  .object({
    status: z.enum(['ALL', ROUTE_STATUS.ACTIVE, ROUTE_STATUS.INACTIVE]).optional(),
  })
  .strict();

export const createRouteSchema = z
  .object({
    routeName: z.string().trim().min(2).max(120),
    locality: z.string().trim().min(1).max(120),
    description: z.string().trim().max(300).nullable().optional(),
    assignedEmployeeId: objectIdSchema.nullable().optional().or(z.literal('')),
  })
  .strict();

export const updateRouteSchema = z
  .object({
    routeName: z.string().trim().min(2).max(120).optional(),
    locality: z.string().trim().min(1).max(120).optional(),
    description: z.string().trim().max(300).nullable().optional(),
    assignedEmployeeId: objectIdSchema.nullable().optional().or(z.literal('')),
  })
  .strict();

export const updateRouteStatusSchema = z
  .object({
    status: z.enum([ROUTE_STATUS.ACTIVE, ROUTE_STATUS.INACTIVE]),
    unassignCustomers: z.boolean().optional(),
  })
  .strict();

export const reorderRouteCustomersSchema = z
  .object({
    orderedCustomerIds: z.array(objectIdSchema).min(1).max(2000),
  })
  .strict();

export const customerListQuerySchema = z
  .object({
    search: z.string().trim().max(100).optional(),
    status: z
      .enum([
        'ALL',
        CUSTOMER_STATUS.ACTIVE,
        CUSTOMER_STATUS.PAUSED,
        CUSTOMER_STATUS.INACTIVE,
      ])
      .optional(),
    assignedEmployeeId: objectIdSchema.optional(),
    routeId: objectIdSchema.optional(),
    locality: z.string().trim().max(120).optional(),
    unassignedOnly: z.enum(['true', 'false']).optional(),
    sortBy: z
      .enum(['createdAt', 'fullName', 'customerCode', 'deliverySequence'])
      .optional(),
    sortDir: z.enum(['asc', 'desc']).optional(),
    page: z.coerce.number().int().min(1).max(1000).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict();

export const checkCustomerDuplicateQuerySchema = z
  .object({
    mobile: z.string().trim().max(20).optional(),
    whatsappNumber: z.string().trim().max(20).optional(),
    fullName: z.string().trim().max(120).optional(),
    addressLine1: z.string().trim().max(250).optional(),
    excludeCustomerId: objectIdSchema.optional(),
  })
  .strict();

export const createCustomerSchema = z
  .object({
    fullName: z.string().trim().min(2).max(120),
    mobile: mobileSchema,
    whatsappNumber: optionalMobileSchema,
    alternateMobile: optionalMobileSchema,
    email: z.string().trim().email().max(160).nullable().optional().or(z.literal('')),
    addressLine1: z.string().trim().min(2).max(250),
    addressLine2: z.string().trim().max(250).nullable().optional(),
    flatNumber: z.string().trim().max(60).nullable().optional(),
    buildingName: z.string().trim().max(120).nullable().optional(),
    locality: z.string().trim().max(120).nullable().optional(),
    landmark: z.string().trim().max(140).nullable().optional(),
    city: z.string().trim().max(100).nullable().optional(),
    state: z.string().trim().max(100).nullable().optional(),
    postalCode: z.string().trim().max(12).nullable().optional(),
    latitude: z.number().min(-90).max(90).nullable().optional(),
    longitude: z.number().min(-180).max(180).nullable().optional(),
    assignedEmployeeId: objectIdSchema.nullable().optional().or(z.literal('')),
    routeId: objectIdSchema.nullable().optional().or(z.literal('')),
    deliverySequence: z.number().int().min(1).max(100000).nullable().optional(),
    preferredShift: z
      .enum([
        DELIVERY_SHIFTS.MORNING,
        DELIVERY_SHIFTS.EVENING,
        DELIVERY_SHIFTS.BOTH,
      ])
      .default(DELIVERY_SHIFTS.MORNING),
    deliveryInstructions: z.string().trim().max(300).nullable().optional(),
    customerSince: businessDateSchema.optional(),
    openingBalancePaise: z.number().int().min(0).max(100_000_000).default(0),
    openingBalanceType: z
      .enum([
        OPENING_BALANCE_TYPES.NONE,
        OPENING_BALANCE_TYPES.DUE,
        OPENING_BALANCE_TYPES.ADVANCE,
      ])
      .default(OPENING_BALANCE_TYPES.NONE),
    openingBalanceAsOfDate: businessDateSchema.nullable().optional().or(z.literal('')),
    openingBalanceNotes: z.string().trim().max(300).nullable().optional(),
    notes: z.string().trim().max(500).nullable().optional(),
    allowSharedMobile: z.boolean().optional(),
  })
  .strict();

export const updateCustomerSchema = z
  .object({
    fullName: z.string().trim().min(2).max(120).optional(),
    mobile: mobileSchema.optional(),
    whatsappNumber: optionalMobileSchema,
    alternateMobile: optionalMobileSchema,
    email: z.string().trim().email().max(160).nullable().optional().or(z.literal('')),
    addressLine1: z.string().trim().min(2).max(250).optional(),
    addressLine2: z.string().trim().max(250).nullable().optional(),
    flatNumber: z.string().trim().max(60).nullable().optional(),
    buildingName: z.string().trim().max(120).nullable().optional(),
    locality: z.string().trim().max(120).nullable().optional(),
    landmark: z.string().trim().max(140).nullable().optional(),
    city: z.string().trim().max(100).nullable().optional(),
    state: z.string().trim().max(100).nullable().optional(),
    postalCode: z.string().trim().max(12).nullable().optional(),
    latitude: z.number().min(-90).max(90).nullable().optional(),
    longitude: z.number().min(-180).max(180).nullable().optional(),
    assignedEmployeeId: objectIdSchema.nullable().optional().or(z.literal('')),
    routeId: objectIdSchema.nullable().optional().or(z.literal('')),
    deliverySequence: z.number().int().min(1).max(100000).nullable().optional(),
    preferredShift: z
      .enum([
        DELIVERY_SHIFTS.MORNING,
        DELIVERY_SHIFTS.EVENING,
        DELIVERY_SHIFTS.BOTH,
      ])
      .optional(),
    deliveryInstructions: z.string().trim().max(300).nullable().optional(),
    customerSince: businessDateSchema.optional(),
    openingBalancePaise: z.number().int().min(0).max(100_000_000).optional(),
    openingBalanceType: z
      .enum([
        OPENING_BALANCE_TYPES.NONE,
        OPENING_BALANCE_TYPES.DUE,
        OPENING_BALANCE_TYPES.ADVANCE,
      ])
      .optional(),
    openingBalanceAsOfDate: businessDateSchema.nullable().optional().or(z.literal('')),
    openingBalanceNotes: z.string().trim().max(300).nullable().optional(),
    notes: z.string().trim().max(500).nullable().optional(),
  })
  .strict();

export const updateCustomerStatusSchema = z
  .object({
    status: z.enum([
      CUSTOMER_STATUS.ACTIVE,
      CUSTOMER_STATUS.PAUSED,
      CUSTOMER_STATUS.INACTIVE,
    ]),
    reason: z.string().trim().max(240).optional(),
    addressLine1: z.string().trim().min(2).max(250).optional(),
    addressLine2: z.string().trim().max(250).nullable().optional(),
    flatNumber: z.string().trim().max(60).nullable().optional(),
    buildingName: z.string().trim().max(120).nullable().optional(),
    locality: z.string().trim().max(120).nullable().optional(),
    landmark: z.string().trim().max(140).nullable().optional(),
    mobile: mobileSchema.optional(),
    whatsappNumber: optionalMobileSchema,
    assignedEmployeeId: objectIdSchema.nullable().optional().or(z.literal('')),
    routeId: objectIdSchema.nullable().optional().or(z.literal('')),
    subscriptionRestartDecision: z
      .enum(['CONFIRM_RESTART', 'PAUSE_ON_REACTIVATE'])
      .optional(),
  })
  .strict();

export const assignCustomerSchema = z
  .object({
    assignedEmployeeId: objectIdSchema.nullable().optional().or(z.literal('')),
    routeId: objectIdSchema.nullable().optional().or(z.literal('')),
    deliverySequence: z.number().int().min(1).max(100000).nullable().optional(),
    reason: z.string().trim().max(240).optional(),
  })
  .strict();

export const bulkAssignCustomersSchema = z
  .object({
    customerIds: z.array(objectIdSchema).min(1).max(500),
    assignedEmployeeId: objectIdSchema.nullable().optional().or(z.literal('')),
    routeId: objectIdSchema.nullable().optional().or(z.literal('')),
    reason: z.string().trim().max(240).optional(),
  })
  .strict();

export const csvImportPreviewSchema = z
  .object({
    csvContent: z.string().min(1, 'CSV content is required'),
  })
  .strict();

export const csvImportCommitSchema = z
  .object({
    csvContent: z.string().min(1, 'CSV content is required'),
    idempotencyKey: z.string().trim().min(4).max(120),
    allowSharedMobileRows: z.array(z.number().int().min(2)).max(500).optional(),
  })
  .strict();

export const employeeCustomerListQuerySchema = z
  .object({
    search: z.string().trim().max(100).optional(),
    routeId: objectIdSchema.optional(),
    shift: z
      .enum([
        'ALL',
        DELIVERY_SHIFTS.MORNING,
        DELIVERY_SHIFTS.EVENING,
        DELIVERY_SHIFTS.BOTH,
      ])
      .optional(),
    page: z.coerce.number().int().min(1).max(1000).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(50),
  })
  .strict();

// Phase 3 Schemas

const monthStringSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Month must be in YYYY-MM format');

const productCategoryEnum = z.enum([
  PRODUCT_CATEGORIES.MILK,
  PRODUCT_CATEGORIES.CURD,
  PRODUCT_CATEGORIES.PANEER,
  PRODUCT_CATEGORIES.GHEE,
  PRODUCT_CATEGORIES.BUTTERMILK,
  PRODUCT_CATEGORIES.OTHER,
]);

const productBaseUnitEnum = z.enum([
  PRODUCT_BASE_UNITS.ML,
  PRODUCT_BASE_UNITS.GRAM,
  PRODUCT_BASE_UNITS.PIECE,
  PRODUCT_BASE_UNITS.PACKET,
]);

const productDisplayUnitEnum = z.enum([
  PRODUCT_DISPLAY_UNITS.ML,
  PRODUCT_DISPLAY_UNITS.LITRE,
  PRODUCT_DISPLAY_UNITS.GRAM,
  PRODUCT_DISPLAY_UNITS.KG,
  PRODUCT_DISPLAY_UNITS.PIECE,
  PRODUCT_DISPLAY_UNITS.PACKET,
]);

const subscriptionShiftEnum = z.enum([
  SUBSCRIPTION_DELIVERY_SHIFTS.MORNING,
  SUBSCRIPTION_DELIVERY_SHIFTS.EVENING,
]);

const subscriptionFrequencyEnum = z.enum([
  SUBSCRIPTION_FREQUENCIES.DAILY,
  SUBSCRIPTION_FREQUENCIES.ALTERNATE_DAYS,
  SUBSCRIPTION_FREQUENCIES.SELECTED_WEEKDAYS,
  SUBSCRIPTION_FREQUENCIES.WEEKDAYS,
  SUBSCRIPTION_FREQUENCIES.WEEKENDS,
  SUBSCRIPTION_FREQUENCIES.EVERY_N_DAYS,
]);

const weekdayEnum = z.enum(WEEKDAYS);

const subscriptionPricingModeEnum = z.enum([
  SUBSCRIPTION_PRICING_MODES.STANDARD_RATE,
  SUBSCRIPTION_PRICING_MODES.CUSTOMER_FIXED_RATE,
]);

export const productListQuerySchema = z
  .object({
    search: z.string().trim().max(100).optional(),
    category: z
      .enum([
        'ALL',
        PRODUCT_CATEGORIES.MILK,
        PRODUCT_CATEGORIES.CURD,
        PRODUCT_CATEGORIES.PANEER,
        PRODUCT_CATEGORIES.GHEE,
        PRODUCT_CATEGORIES.BUTTERMILK,
        PRODUCT_CATEGORIES.OTHER,
      ])
      .optional(),
    status: z.enum(['ALL', PRODUCT_STATUS.ACTIVE, PRODUCT_STATUS.INACTIVE]).optional(),
    salesChannel: z
      .enum(['ALL', 'SHARED', 'SUBSCRIPTION_ONLY', 'POS_ONLY'])
      .optional(),
    page: z.coerce.number().int().min(1).max(1000).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(50),
  })
  .strict();

export const createProductSchema = z
  .object({
    name: z.string().trim().min(2).max(120),
    description: z.string().trim().max(300).nullable().optional(),
    category: productCategoryEnum,
    baseUnit: productBaseUnitEnum,
    displayUnit: productDisplayUnitEnum,
    minimumQuantityBase: z.number().int().min(1).max(1_000_000),
    quantityStepBase: z.number().int().min(1).max(1_000_000),
    availableForSubscriptions: z.boolean().optional(),
    availableForPos: z.boolean().optional(),
    initialPricePaise: z.number().int().min(1).max(MAX_PRODUCT_PRICE_PAISE).optional(),
    initialPriceEffectiveFromDate: businessDateSchema.optional(),
    initialPriceReason: z.string().trim().max(240).optional(),
  })
  .strict()
  .refine(
    (data) =>
      !(
        data.availableForSubscriptions === false &&
        data.availableForPos === false
      ),
    {
      message:
        'Product must be available for at least subscriptions or walk-in POS sales.',
      path: ['availableForPos'],
    }
  );

export const updateProductSchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    description: z.string().trim().max(300).nullable().optional(),
    category: productCategoryEnum.optional(),
    baseUnit: productBaseUnitEnum.optional(),
    displayUnit: productDisplayUnitEnum.optional(),
    minimumQuantityBase: z.number().int().min(1).max(1_000_000).optional(),
    quantityStepBase: z.number().int().min(1).max(1_000_000).optional(),
    availableForSubscriptions: z.boolean().optional(),
    availableForPos: z.boolean().optional(),
    expectedVersion: z.number().int().min(1).optional(),
    changeReason: z.string().trim().max(240).optional(),
  })
  .strict()
  .refine(
    (data) =>
      !(
        data.availableForSubscriptions === false &&
        data.availableForPos === false
      ),
    {
      message:
        'Product must be available for at least subscriptions or walk-in POS sales.',
      path: ['availableForPos'],
    }
  );

export const updateProductStatusSchema = z
  .object({
    status: z.enum([PRODUCT_STATUS.ACTIVE, PRODUCT_STATUS.INACTIVE]),
    reason: z.string().trim().max(240).optional(),
    stopAffectedSubscriptions: z.boolean().optional(),
    effectiveDate: businessDateSchema.optional(),
  })
  .strict();

export const productPriceParamSchema = z
  .object({
    id: objectIdSchema,
    priceId: objectIdSchema,
  })
  .strict();

export const createProductPriceSchema = z
  .object({
    pricePaise: z.number().int().min(1).max(MAX_PRODUCT_PRICE_PAISE),
    effectiveFromDate: businessDateSchema.optional(),
    effectiveToDateExclusive: businessDateSchema.nullable().optional().or(z.literal('')),
    changeReason: z.string().trim().max(240).optional(),
    expectedProductVersion: z.number().int().min(1).optional(),
  })
  .strict();

export const cancelProductPriceSchema = z
  .object({
    reason: z.string().trim().max(240).optional(),
  })
  .strict();

export const customerSubscriptionsQuerySchema = z
  .object({
    month: monthStringSchema.optional(),
  })
  .strict();

export const subscriptionOverviewQuerySchema = z
  .object({
    search: z.string().trim().max(100).optional(),
    customerId: objectIdSchema.optional(),
    productId: objectIdSchema.optional(),
    employeeId: objectIdSchema.optional(),
    routeId: objectIdSchema.optional(),
    shift: z
      .enum([
        'ALL',
        SUBSCRIPTION_DELIVERY_SHIFTS.MORNING,
        SUBSCRIPTION_DELIVERY_SHIFTS.EVENING,
      ])
      .optional(),
    frequency: z
      .enum([
        'ALL',
        SUBSCRIPTION_FREQUENCIES.DAILY,
        SUBSCRIPTION_FREQUENCIES.ALTERNATE_DAYS,
        SUBSCRIPTION_FREQUENCIES.SELECTED_WEEKDAYS,
        SUBSCRIPTION_FREQUENCIES.WEEKDAYS,
        SUBSCRIPTION_FREQUENCIES.WEEKENDS,
        SUBSCRIPTION_FREQUENCIES.EVERY_N_DAYS,
      ])
      .optional(),
    status: z
      .enum([
        'ALL',
        CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE,
        CUSTOMER_SUBSCRIPTION_STATUS.PAUSED,
        CUSTOMER_SUBSCRIPTION_STATUS.STOPPED,
      ])
      .optional(),
    page: z.coerce.number().int().min(1).max(1000).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(30),
  })
  .strict();

const hybridFulfilmentScheduleSchema = z
  .object({
    defaultMode: z.enum([
      FULFILMENT_MODES.HOME_DELIVERY,
      FULFILMENT_MODES.STORE_PICKUP,
    ]),
    shiftDefaults: z
      .object({
        MORNING: z
          .enum([FULFILMENT_MODES.HOME_DELIVERY, FULFILMENT_MODES.STORE_PICKUP])
          .optional(),
        EVENING: z
          .enum([FULFILMENT_MODES.HOME_DELIVERY, FULFILMENT_MODES.STORE_PICKUP])
          .optional(),
      })
      .strict()
      .optional(),
    weekdayModes: z
      .partialRecord(
        weekdayEnum,
        z.enum([FULFILMENT_MODES.HOME_DELIVERY, FULFILMENT_MODES.STORE_PICKUP])
      )
      .optional(),
    weekdayShiftModes: z
      .partialRecord(
        weekdayEnum,
        z
          .object({
            MORNING: z
              .enum([
                FULFILMENT_MODES.HOME_DELIVERY,
                FULFILMENT_MODES.STORE_PICKUP,
              ])
              .optional(),
            EVENING: z
              .enum([
                FULFILMENT_MODES.HOME_DELIVERY,
                FULFILMENT_MODES.STORE_PICKUP,
              ])
              .optional(),
          })
          .strict()
      )
      .optional(),
  })
  .strict();

export const createCustomerSubscriptionSchema = z
  .object({
    productId: objectIdSchema,
    quantityBase: z.number().int().min(1).max(1_000_000),
    frequency: subscriptionFrequencyEnum,
    selectedWeekdays: z.array(weekdayEnum).max(7).optional(),
    intervalDays: z.number().int().min(2).max(90).nullable().optional(),
    recurrenceAnchorDate: businessDateSchema.optional(),
    deliveryShift: subscriptionShiftEnum,
    fulfilmentMode: z
      .enum([
        SUBSCRIPTION_FULFILMENT_MODES.HOME_DELIVERY,
        SUBSCRIPTION_FULFILMENT_MODES.STORE_PICKUP,
        SUBSCRIPTION_FULFILMENT_MODES.HYBRID,
      ])
      .optional(),
    hybridFulfilmentSchedule: hybridFulfilmentScheduleSchema.nullable().optional(),
    pricingMode: subscriptionPricingModeEnum.default(
      SUBSCRIPTION_PRICING_MODES.STANDARD_RATE
    ),
    fixedPricePaise: z
      .number()
      .int()
      .min(1)
      .max(MAX_PRODUCT_PRICE_PAISE)
      .nullable()
      .optional(),
    startDate: businessDateSchema.optional(),
    endDateExclusive: businessDateSchema.nullable().optional().or(z.literal('')),
    notes: z.string().trim().max(500).nullable().optional(),
    changeReason: z.string().trim().max(240).optional(),
  })
  .strict();

const onboardingSubscriptionItemSchema = z
  .object({
    productId: objectIdSchema,
    quantityBase: z.number().int().min(1).max(1_000_000),
    frequency: subscriptionFrequencyEnum.default(SUBSCRIPTION_FREQUENCIES.DAILY),
    selectedWeekdays: z.array(weekdayEnum).max(7).optional(),
    intervalDays: z.number().int().min(2).max(90).nullable().optional(),
    recurrenceAnchorDate: businessDateSchema.optional(),
    shift: z
      .enum([
        DELIVERY_SHIFTS.MORNING,
        DELIVERY_SHIFTS.EVENING,
        DELIVERY_SHIFTS.BOTH,
      ])
      .optional(),
    deliveryShift: subscriptionShiftEnum.optional(),
    fulfilmentMode: z
      .enum([
        SUBSCRIPTION_FULFILMENT_MODES.HOME_DELIVERY,
        SUBSCRIPTION_FULFILMENT_MODES.STORE_PICKUP,
        SUBSCRIPTION_FULFILMENT_MODES.HYBRID,
      ])
      .optional(),
    hybridFulfilmentSchedule: hybridFulfilmentScheduleSchema.nullable().optional(),
    pricingMode: subscriptionPricingModeEnum.default(
      SUBSCRIPTION_PRICING_MODES.STANDARD_RATE
    ),
    fixedPricePaise: z
      .number()
      .int()
      .min(1)
      .max(MAX_PRODUCT_PRICE_PAISE)
      .nullable()
      .optional(),
    startDate: businessDateSchema.optional(),
    endDateExclusive: businessDateSchema.nullable().optional().or(z.literal('')),
    notes: z.string().trim().max(500).nullable().optional(),
    changeReason: z.string().trim().max(240).optional(),
  })
  .strict();

export const onboardCustomerSchema = createCustomerSchema
  .extend({
    preferredShift: z
      .enum([
        DELIVERY_SHIFTS.MORNING,
        DELIVERY_SHIFTS.EVENING,
        DELIVERY_SHIFTS.BOTH,
      ])
      .optional(),
    idempotencyKey: z.string().trim().min(4).max(120).optional(),
    subscription: onboardingSubscriptionItemSchema.nullable().optional(),
    additionalSubscriptions: z
      .array(onboardingSubscriptionItemSchema)
      .max(10)
      .optional(),
    subscriptions: z
      .array(onboardingSubscriptionItemSchema)
      .max(10)
      .optional(),
  })
  .strict();

export const updateCustomerSubscriptionSchema = z
  .object({
    effectiveFromDate: businessDateSchema.optional(),
    endDateExclusive: businessDateSchema.nullable().optional().or(z.literal('')),
    quantityBase: z.number().int().min(1).max(1_000_000).optional(),
    frequency: subscriptionFrequencyEnum.optional(),
    selectedWeekdays: z.array(weekdayEnum).max(7).optional(),
    intervalDays: z.number().int().min(2).max(90).nullable().optional(),
    recurrenceAnchorDate: businessDateSchema.optional(),
    deliveryShift: subscriptionShiftEnum.optional(),
    fulfilmentMode: z
      .enum([
        SUBSCRIPTION_FULFILMENT_MODES.HOME_DELIVERY,
        SUBSCRIPTION_FULFILMENT_MODES.STORE_PICKUP,
        SUBSCRIPTION_FULFILMENT_MODES.HYBRID,
      ])
      .optional(),
    hybridFulfilmentSchedule: hybridFulfilmentScheduleSchema.nullable().optional(),
    pricingMode: subscriptionPricingModeEnum.optional(),
    fixedPricePaise: z
      .number()
      .int()
      .min(1)
      .max(MAX_PRODUCT_PRICE_PAISE)
      .nullable()
      .optional(),
    notes: z.string().trim().max(500).nullable().optional(),
    changeReason: z.string().trim().max(240).optional(),
    expectedVersion: z.number().int().min(1).optional(),
  })
  .strict();

export const updateCustomerSubscriptionStatusSchema = z
  .object({
    status: z.enum([
      CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE,
      CUSTOMER_SUBSCRIPTION_STATUS.PAUSED,
      CUSTOMER_SUBSCRIPTION_STATUS.STOPPED,
    ]),
    effectiveDate: businessDateSchema.optional(),
    reason: z.string().trim().max(240).optional(),
    expectedVersion: z.number().int().min(1).optional(),
  })
  .strict();

export const customerCalendarQuerySchema = z
  .object({
    month: monthStringSchema.optional(),
    productId: objectIdSchema.optional(),
    shift: z
      .enum([
        'ALL',
        SUBSCRIPTION_DELIVERY_SHIFTS.MORNING,
        SUBSCRIPTION_DELIVERY_SHIFTS.EVENING,
      ])
      .optional(),
  })
  .strict();

export const dailyRequirementsQuerySchema = z
  .object({
    date: businessDateSchema.optional(),
  })
  .strict();

// ---------------------------------------------------------------------------
// Phase 4: Daily Delivery Generation, Tracking & Completion Schemas
// ---------------------------------------------------------------------------

const operationIdSchema = z
  .string()
  .trim()
  .min(1, 'Operation ID cannot be empty')
  .max(120, 'Operation ID is too long');

const deliveryShiftFilterSchema = z.enum([
  'ALL',
  SUBSCRIPTION_DELIVERY_SHIFTS.MORNING,
  SUBSCRIPTION_DELIVERY_SHIFTS.EVENING,
]);

const deliveryExceptionReasonEnum = z.enum([...DELIVERY_EXCEPTION_REASONS]);

export const generateDeliveriesSchema = z
  .object({
    date: businessDateSchema.optional(),
    shift: deliveryShiftFilterSchema.default('ALL'),
    allowHistoricalBackfill: z.boolean().optional(),
    reason: z.string().trim().max(240).optional(),
    operationId: operationIdSchema.optional(),
    idempotencyKey: operationIdSchema.optional(),
  })
  .strict();

export const reconcileDeliveriesSchema = z
  .object({
    date: businessDateSchema.optional(),
    shift: deliveryShiftFilterSchema.default('ALL'),
    syncPendingAssignments: z.boolean().default(true),
    reason: z.string().trim().max(240).optional(),
    operationId: operationIdSchema.optional(),
    idempotencyKey: operationIdSchema.optional(),
  })
  .strict();

export const shopDeliveriesQuerySchema = z
  .object({
    date: businessDateSchema.optional(),
    shift: deliveryShiftFilterSchema.optional(),
    employeeId: z
      .union([objectIdSchema, z.literal('UNASSIGNED'), z.literal('ALL')])
      .optional(),
    routeId: z
      .union([objectIdSchema, z.literal('UNASSIGNED'), z.literal('ALL')])
      .optional(),
    status: z
      .enum([
        'ALL',
        'COMPLETED',
        DELIVERY_STOP_STATUS.PENDING,
        DELIVERY_STOP_STATUS.PARTIALLY_COMPLETED,
        DELIVERY_STOP_STATUS.DELIVERED,
        DELIVERY_STOP_STATUS.NOT_DELIVERED,
        DELIVERY_STOP_STATUS.CANCELLED,
        DELIVERY_STOP_STATUS.COMPLETED_WITH_EXCEPTIONS,
      ])
      .optional(),
    search: z.string().trim().max(100).optional(),
    page: z.coerce.number().int().min(1).max(1000).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(50),
  })
  .strict();

export const shopDeliverySummaryQuerySchema = z
  .object({
    date: businessDateSchema.optional(),
    shift: deliveryShiftFilterSchema.optional(),
  })
  .strict();

export const completeDeliveryStopSchema = z
  .object({
    expectedVersion: z.number().int().min(1).optional(),
    notes: z.string().trim().max(300).nullable().optional(),
    operationId: operationIdSchema.optional(),
    idempotencyKey: operationIdSchema.optional(),
  })
  .strict();

export const addExtraDeliveryItemSchema = z
  .object({
    productId: objectIdSchema,
    quantityBase: z.number().int().min(1).max(1_000_000),
    markDelivered: z.boolean().default(false),
    notes: z.string().trim().max(300).nullable().optional(),
    reason: z.string().trim().max(240).optional(),
    expectedStopVersion: z.number().int().min(1).optional(),
    operationId: operationIdSchema,
    idempotencyKey: operationIdSchema.optional(),
  })
  .strict();

export const completeDeliveryItemSchema = z
  .object({
    deliveredQuantityBase: z.number().int().min(1).max(1_000_000).optional(),
    reason: z.string().trim().max(240).optional(),
    notes: z.string().trim().max(300).nullable().optional(),
    expectedVersion: z.number().int().min(1).optional(),
    operationId: operationIdSchema.optional(),
    idempotencyKey: operationIdSchema.optional(),
  })
  .strict();

export const notDeliveredDeliveryItemSchema = z
  .object({
    exceptionCode: deliveryExceptionReasonEnum,
    reason: z.string().trim().max(240).optional(),
    notes: z.string().trim().max(300).nullable().optional(),
    expectedVersion: z.number().int().min(1).optional(),
    operationId: operationIdSchema.optional(),
    idempotencyKey: operationIdSchema.optional(),
  })
  .strict();

export const cancelDeliveryItemSchema = z
  .object({
    reason: z.string().trim().min(2, 'Cancellation reason is required').max(240),
    exceptionCode: deliveryExceptionReasonEnum.optional(),
    notes: z.string().trim().max(300).nullable().optional(),
    expectedVersion: z.number().int().min(1).optional(),
    operationId: operationIdSchema.optional(),
    idempotencyKey: operationIdSchema.optional(),
  })
  .strict();

export const correctDeliveryItemSchema = z
  .object({
    status: z.enum([
      DELIVERY_ITEM_STATUS.DELIVERED,
      DELIVERY_ITEM_STATUS.NOT_DELIVERED,
      DELIVERY_ITEM_STATUS.CANCELLED,
      DELIVERY_ITEM_STATUS.PENDING,
    ]),
    deliveredQuantityBase: z.number().int().min(0).max(1_000_000).optional(),
    exceptionCode: deliveryExceptionReasonEnum.nullable().optional(),
    reason: z.string().trim().min(2, 'Correction reason is required').max(240),
    notes: z.string().trim().max(300).nullable().optional(),
    expectedVersion: z.number().int().min(1),
    operationId: operationIdSchema.optional(),
    idempotencyKey: operationIdSchema.optional(),
  })
  .strict();

export const undoDeliveryItemSchema = z
  .object({
    reason: z.string().trim().max(240).optional(),
    expectedVersion: z.number().int().min(1).optional(),
    operationId: operationIdSchema.optional(),
    idempotencyKey: operationIdSchema.optional(),
  })
  .strict();

export const reassignDeliveryStopSchema = z
  .object({
    assignedEmployeeId: objectIdSchema.nullable(),
    stopIds: z
      .array(objectIdSchema)
      .min(1)
      .max(MAX_DELIVERY_BULK_BATCH_SIZE)
      .optional(),
    reason: z.string().trim().max(240).optional(),
    operationId: operationIdSchema.optional(),
    idempotencyKey: operationIdSchema.optional(),
  })
  .strict();

export const bulkCompleteDeliveriesSchema = z
  .object({
    stopIds: z
      .array(objectIdSchema)
      .min(1, 'Select at least one delivery stop')
      .max(
        MAX_DELIVERY_BULK_BATCH_SIZE,
        `Cannot bulk complete more than ${MAX_DELIVERY_BULK_BATCH_SIZE} stops at once`
      ),
    notes: z.string().trim().max(300).nullable().optional(),
    operationId: operationIdSchema,
    idempotencyKey: operationIdSchema.optional(),
  })
  .strict();

export const customerDeliveryHistoryQuerySchema = z
  .object({
    month: monthStringSchema.optional(),
    shift: deliveryShiftFilterSchema.optional(),
    status: z
      .enum([
        'ALL',
        DELIVERY_ITEM_STATUS.PENDING,
        DELIVERY_ITEM_STATUS.DELIVERED,
        DELIVERY_ITEM_STATUS.NOT_DELIVERED,
        DELIVERY_ITEM_STATUS.CANCELLED,
      ])
      .optional(),
  })
  .strict();

export const employeePrepareTodaySchema = z
  .object({
    shift: deliveryShiftFilterSchema.default('ALL'),
    operationId: operationIdSchema.optional(),
    idempotencyKey: operationIdSchema.optional(),
  })
  .strict();

export const employeeDeliveriesQuerySchema = z
  .object({
    shift: deliveryShiftFilterSchema.optional(),
    status: z
      .enum([
        'ALL',
        'PENDING',
        'COMPLETED',
        DELIVERY_STOP_STATUS.PENDING,
        DELIVERY_STOP_STATUS.PARTIALLY_COMPLETED,
        DELIVERY_STOP_STATUS.DELIVERED,
        DELIVERY_STOP_STATUS.NOT_DELIVERED,
        DELIVERY_STOP_STATUS.CANCELLED,
        DELIVERY_STOP_STATUS.COMPLETED_WITH_EXCEPTIONS,
      ])
      .optional(),
    routeId: z.union([objectIdSchema, z.literal('ALL')]).optional(),
    search: z.string().trim().max(100).optional(),
    page: z.coerce.number().int().min(1).max(1000).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(50),
  })
  .strict();

export const employeeDeliverySummaryQuerySchema = z
  .object({
    shift: deliveryShiftFilterSchema.optional(),
  })
  .strict();

// ---------------------------------------------------------------------------
// Phase 5: Customer Exceptions, Employee Leave, Coverage & Shop Holidays
// ---------------------------------------------------------------------------

const customerExceptionTypeEnum = z.enum([
  CUSTOMER_DELIVERY_EXCEPTION_TYPES.VACATION,
  CUSTOMER_DELIVERY_EXCEPTION_TYPES.SKIP_DELIVERY,
  CUSTOMER_DELIVERY_EXCEPTION_TYPES.QUANTITY_OVERRIDE,
  CUSTOMER_DELIVERY_EXCEPTION_TYPES.EXTRA_REQUIREMENT,
  CUSTOMER_DELIVERY_EXCEPTION_TYPES.FULFILMENT_OVERRIDE,
]);

const exceptionScopeTypeEnum = z.enum([
  EXCEPTION_SCOPE_TYPES.ALL_CUSTOMER_SUBSCRIPTIONS,
  EXCEPTION_SCOPE_TYPES.SPECIFIC_SUBSCRIPTION,
  EXCEPTION_SCOPE_TYPES.SPECIFIC_PRODUCT,
]);

const exceptionApplicableShiftEnum = z.enum([
  EXCEPTION_APPLICABLE_SHIFTS.MORNING,
  EXCEPTION_APPLICABLE_SHIFTS.EVENING,
  EXCEPTION_APPLICABLE_SHIFTS.ALL_SHIFTS,
]);

const extraRecurrenceModeEnum = z.enum([
  EXTRA_RECURRENCE_MODES.SINGLE_DATE,
  EXTRA_RECURRENCE_MODES.DATE_RANGE,
  EXTRA_RECURRENCE_MODES.SELECTED_WEEKDAYS,
]);

const operationalExceptionStatusFilterEnum = z.enum([
  'ALL',
  OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
  OPERATIONAL_EXCEPTION_STATUS.CANCELLED,
]);

const employeeLeaveTypeEnum = z.enum([
  EMPLOYEE_LEAVE_TYPES.PERSONAL,
  EMPLOYEE_LEAVE_TYPES.SICK,
  EMPLOYEE_LEAVE_TYPES.PLANNED,
  EMPLOYEE_LEAVE_TYPES.EMERGENCY,
  EMPLOYEE_LEAVE_TYPES.OTHER,
]);

const leaveReplacementStrategyEnum = z.enum([
  LEAVE_REPLACEMENT_STRATEGIES.SINGLE_EMPLOYEE,
  LEAVE_REPLACEMENT_STRATEGIES.PER_CUSTOMER,
  LEAVE_REPLACEMENT_STRATEGIES.PER_ROUTE,
  LEAVE_REPLACEMENT_STRATEGIES.SPLIT_EMPLOYEES,
  LEAVE_REPLACEMENT_STRATEGIES.UNASSIGNED,
]);

const temporaryAssignmentScopeEnum = z.enum([
  TEMPORARY_ASSIGNMENT_SCOPES.SPECIFIC_CUSTOMER,
  TEMPORARY_ASSIGNMENT_SCOPES.SPECIFIC_ROUTE,
  TEMPORARY_ASSIGNMENT_SCOPES.ALL_AFFECTED_CUSTOMERS,
]);

export const customerExceptionsQuerySchema = z
  .object({
    exceptionType: z
      .enum([
        'ALL',
        CUSTOMER_DELIVERY_EXCEPTION_TYPES.VACATION,
        CUSTOMER_DELIVERY_EXCEPTION_TYPES.SKIP_DELIVERY,
        CUSTOMER_DELIVERY_EXCEPTION_TYPES.QUANTITY_OVERRIDE,
        CUSTOMER_DELIVERY_EXCEPTION_TYPES.EXTRA_REQUIREMENT,
      ])
      .optional(),
    status: operationalExceptionStatusFilterEnum.optional(),
  })
  .strict();

export const shopDeliveryExceptionsQuerySchema = z
  .object({
    customerId: objectIdSchema.optional(),
    exceptionType: z
      .enum([
        'ALL',
        CUSTOMER_DELIVERY_EXCEPTION_TYPES.VACATION,
        CUSTOMER_DELIVERY_EXCEPTION_TYPES.SKIP_DELIVERY,
        CUSTOMER_DELIVERY_EXCEPTION_TYPES.QUANTITY_OVERRIDE,
        CUSTOMER_DELIVERY_EXCEPTION_TYPES.EXTRA_REQUIREMENT,
      ])
      .optional(),
    status: operationalExceptionStatusFilterEnum.optional(),
    fromDate: businessDateSchema.optional(),
    toDate: businessDateSchema.optional(),
    page: z.coerce.number().int().min(1).max(1000).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(30),
  })
  .strict();

export const previewCustomerDeliveryExceptionSchema = z
  .object({
    customerId: objectIdSchema,
    exceptionType: customerExceptionTypeEnum,
    scopeType: exceptionScopeTypeEnum.optional(),
    customerSubscriptionId: objectIdSchema.nullable().optional().or(z.literal('')),
    productId: objectIdSchema.nullable().optional().or(z.literal('')),
    startDate: businessDateSchema,
    endDateInclusive: businessDateSchema.optional(),
    applicableShift: exceptionApplicableShiftEnum.optional(),
    overrideQuantityBase: z.number().int().min(1).max(1_000_000).nullable().optional(),
    extraQuantityBase: z.number().int().min(1).max(1_000_000).nullable().optional(),
    recurrenceMode: extraRecurrenceModeEnum.nullable().optional(),
    selectedWeekdays: z.array(weekdayEnum).max(7).optional(),
    reason: z.string().trim().max(240).optional(),
    excludeExceptionId: objectIdSchema.optional(),
  })
  .strict();

export const createCustomerDeliveryExceptionSchema = z
  .object({
    exceptionType: customerExceptionTypeEnum,
    scopeType: exceptionScopeTypeEnum.optional(),
    customerSubscriptionId: objectIdSchema.nullable().optional().or(z.literal('')),
    productId: objectIdSchema.nullable().optional().or(z.literal('')),
    startDate: businessDateSchema,
    endDateInclusive: businessDateSchema.optional(),
    applicableShift: exceptionApplicableShiftEnum.default(
      EXCEPTION_APPLICABLE_SHIFTS.ALL_SHIFTS
    ),
    overrideQuantityBase: z.number().int().min(1).max(1_000_000).nullable().optional(),
    extraQuantityBase: z.number().int().min(1).max(1_000_000).nullable().optional(),
    overrideFulfilmentMode: z
      .enum([FULFILMENT_MODES.HOME_DELIVERY, FULFILMENT_MODES.STORE_PICKUP])
      .nullable()
      .optional(),
    recurrenceMode: extraRecurrenceModeEnum.nullable().optional(),
    selectedWeekdays: z.array(weekdayEnum).max(7).optional(),
    reason: z.string().trim().min(2, 'Reason is required').max(240),
    notes: z.string().trim().max(500).nullable().optional(),
    autoReconcileToday: z.boolean().optional(),
    operationId: operationIdSchema.optional(),
    idempotencyKey: operationIdSchema.optional(),
  })
  .strict();

export const updateCustomerDeliveryExceptionSchema = z
  .object({
    startDate: businessDateSchema.optional(),
    endDateInclusive: businessDateSchema.optional(),
    applicableShift: exceptionApplicableShiftEnum.optional(),
    overrideQuantityBase: z.number().int().min(1).max(1_000_000).optional(),
    extraQuantityBase: z.number().int().min(1).max(1_000_000).optional(),
    reason: z.string().trim().min(2).max(240).optional(),
    notes: z.string().trim().max(500).nullable().optional(),
    expectedVersion: z.number().int().min(1).optional(),
    autoReconcileToday: z.boolean().optional(),
  })
  .strict();

export const cancelCustomerDeliveryExceptionSchema = z
  .object({
    reason: z.string().trim().max(240).optional(),
    expectedVersion: z.number().int().min(1).optional(),
    restorePendingToday: z.boolean().optional(),
  })
  .strict();

export const endCustomerDeliveryExceptionEarlySchema = z
  .object({
    endDateInclusive: businessDateSchema.optional(),
    reason: z.string().trim().max(240).optional(),
    expectedVersion: z.number().int().min(1).optional(),
  })
  .strict();

export const employeeLeavesQuerySchema = z
  .object({
    status: operationalExceptionStatusFilterEnum.optional(),
  })
  .strict();

export const shopEmployeeLeavesQuerySchema = z
  .object({
    employeeId: objectIdSchema.optional(),
    status: operationalExceptionStatusFilterEnum.optional(),
    fromDate: businessDateSchema.optional(),
    toDate: businessDateSchema.optional(),
    page: z.coerce.number().int().min(1).max(1000).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(30),
  })
  .strict();

export const previewEmployeeLeaveSchema = z
  .object({
    employeeId: objectIdSchema,
    startDate: businessDateSchema,
    endDateInclusive: businessDateSchema,
    applicableShift: exceptionApplicableShiftEnum.optional(),
    excludeLeaveId: objectIdSchema.optional(),
  })
  .strict();

const customerCoverageEntrySchema = z
  .object({
    customerId: objectIdSchema,
    replacementEmployeeId: objectIdSchema.nullable(),
  })
  .strict();

const routeCoverageEntrySchema = z
  .object({
    routeId: objectIdSchema,
    replacementEmployeeId: objectIdSchema.nullable(),
  })
  .strict();

const splitCoverageEntrySchema = z
  .object({
    assignmentScope: temporaryAssignmentScopeEnum,
    customerId: objectIdSchema.nullable().optional(),
    routeId: objectIdSchema.nullable().optional(),
    replacementEmployeeId: objectIdSchema.nullable(),
  })
  .strict();

export const createEmployeeLeaveSchema = z
  .object({
    startDate: businessDateSchema,
    endDateInclusive: businessDateSchema,
    applicableShift: exceptionApplicableShiftEnum.default(
      EXCEPTION_APPLICABLE_SHIFTS.ALL_SHIFTS
    ),
    leaveType: employeeLeaveTypeEnum.default(EMPLOYEE_LEAVE_TYPES.PLANNED),
    reason: z.string().trim().min(2, 'Leave reason is required').max(240),
    notes: z.string().trim().max(500).nullable().optional(),
    replacementStrategy: leaveReplacementStrategyEnum.optional(),
    replacementEmployeeId: objectIdSchema.nullable().optional().or(z.literal('')),
    customerAssignments: z.array(customerCoverageEntrySchema).max(500).optional(),
    routeAssignments: z.array(routeCoverageEntrySchema).max(100).optional(),
    splitAssignments: z.array(splitCoverageEntrySchema).max(500).optional(),
    autoReconcileToday: z.boolean().optional(),
    operationId: operationIdSchema.optional(),
    idempotencyKey: operationIdSchema.optional(),
  })
  .strict();

export const updateEmployeeLeaveSchema = z
  .object({
    startDate: businessDateSchema.optional(),
    endDateInclusive: businessDateSchema.optional(),
    applicableShift: exceptionApplicableShiftEnum.optional(),
    leaveType: employeeLeaveTypeEnum.optional(),
    reason: z.string().trim().min(2).max(240).optional(),
    notes: z.string().trim().max(500).nullable().optional(),
    expectedVersion: z.number().int().min(1).optional(),
  })
  .strict();

export const cancelEmployeeLeaveSchema = z
  .object({
    reason: z.string().trim().max(240).optional(),
    expectedVersion: z.number().int().min(1).optional(),
  })
  .strict();

export const endEmployeeLeaveEarlySchema = z
  .object({
    endDateInclusive: businessDateSchema.optional(),
    reason: z.string().trim().max(240).optional(),
    expectedVersion: z.number().int().min(1).optional(),
  })
  .strict();

export const assignLeaveCoverageSchema = z
  .object({
    replacementStrategy: leaveReplacementStrategyEnum,
    replacementEmployeeId: objectIdSchema.nullable().optional().or(z.literal('')),
    customerAssignments: z.array(customerCoverageEntrySchema).max(500).optional(),
    routeAssignments: z.array(routeCoverageEntrySchema).max(100).optional(),
    splitAssignments: z.array(splitCoverageEntrySchema).max(500).optional(),
    replaceExisting: z.boolean().optional(),
  })
  .strict();

export const updateTemporaryAssignmentSchema = z
  .object({
    replacementEmployeeId: objectIdSchema.nullable(),
    reason: z.string().trim().max(240).optional(),
    expectedVersion: z.number().int().min(1).optional(),
  })
  .strict();

export const cancelTemporaryAssignmentSchema = z
  .object({
    reason: z.string().trim().max(240).optional(),
  })
  .strict();

export const shopHolidaysQuerySchema = z
  .object({
    status: operationalExceptionStatusFilterEnum.optional(),
    fromDate: businessDateSchema.optional(),
    toDate: businessDateSchema.optional(),
  })
  .strict();

export const previewShopHolidaySchema = z
  .object({
    startDate: businessDateSchema,
    endDateInclusive: businessDateSchema,
    applicableShift: exceptionApplicableShiftEnum.optional(),
    excludeHolidayId: objectIdSchema.optional(),
  })
  .strict();

export const createShopHolidaySchema = z
  .object({
    holidayName: z.string().trim().min(2, 'Holiday name is required').max(140),
    startDate: businessDateSchema,
    endDateInclusive: businessDateSchema,
    applicableShift: exceptionApplicableShiftEnum.default(
      EXCEPTION_APPLICABLE_SHIFTS.ALL_SHIFTS
    ),
    reason: z.string().trim().max(240).optional(),
    notes: z.string().trim().max(500).nullable().optional(),
    autoReconcileToday: z.boolean().optional(),
    operationId: operationIdSchema.optional(),
    idempotencyKey: operationIdSchema.optional(),
  })
  .strict();

export const updateShopHolidaySchema = z
  .object({
    holidayName: z.string().trim().min(2).max(140).optional(),
    startDate: businessDateSchema.optional(),
    endDateInclusive: businessDateSchema.optional(),
    applicableShift: exceptionApplicableShiftEnum.optional(),
    reason: z.string().trim().min(2).max(240).optional(),
    notes: z.string().trim().max(500).nullable().optional(),
    expectedVersion: z.number().int().min(1).optional(),
  })
  .strict();

export const cancelShopHolidaySchema = z
  .object({
    reason: z.string().trim().max(240).optional(),
    expectedVersion: z.number().int().min(1).optional(),
  })
  .strict();

export const operationsCalendarQuerySchema = z
  .object({
    month: monthStringSchema.optional(),
    startDate: businessDateSchema.optional(),
    endDate: businessDateSchema.optional(),
    customerId: objectIdSchema.optional(),
    employeeId: objectIdSchema.optional(),
    routeId: objectIdSchema.optional(),
    eventType: z
      .enum([
        'ALL',
        'VACATION',
        'SKIP_DELIVERY',
        'QUANTITY_OVERRIDE',
        'EXTRA_REQUIREMENT',
        'EMPLOYEE_LEAVE',
        'TEMPORARY_COVERAGE',
        'SHOP_HOLIDAY',
      ])
      .optional(),
  })
  .strict();

export const operationsDailySummaryQuerySchema = z
  .object({
    date: businessDateSchema.optional(),
  })
  .strict();

// ---------------------------------------------------------------------------
// Phase 6: Monthly Billing, Invoices, Payments, Ledger, Expenses & Reports
// ---------------------------------------------------------------------------

export const monthParamSchema = z
  .object({
    month: monthStringSchema,
  })
  .strict();

export const billingSummaryQuerySchema = z
  .object({
    billingMonth: monthStringSchema.optional(),
    fulfilmentMode: z
      .enum(['ALL', FULFILMENT_MODES.HOME_DELIVERY, FULFILMENT_MODES.STORE_PICKUP])
      .optional(),
  })
  .strict();

export const previewInvoiceSchema = z
  .object({
    customerId: objectIdSchema,
    billingMonth: monthStringSchema,
    invoiceType: z
      .enum([INVOICE_TYPES.REGULAR_MONTHLY, INVOICE_TYPES.SUPPLEMENTAL])
      .default(INVOICE_TYPES.REGULAR_MONTHLY),
    supplementsInvoiceId: objectIdSchema.nullable().optional(),
    includePreCutoverDeliveries: z.boolean().optional(),
    additionalChargePaise: z
      .number()
      .int()
      .min(0)
      .max(MAX_FINANCIAL_TRANSACTION_PAISE)
      .optional(),
    discountPaise: z
      .number()
      .int()
      .min(0)
      .max(MAX_FINANCIAL_TRANSACTION_PAISE)
      .optional(),
  })
  .strict();

export const generateInvoiceSchema = z
  .object({
    customerId: objectIdSchema,
    billingMonth: monthStringSchema,
    invoiceType: z
      .enum([INVOICE_TYPES.REGULAR_MONTHLY, INVOICE_TYPES.SUPPLEMENTAL])
      .default(INVOICE_TYPES.REGULAR_MONTHLY),
    supplementsInvoiceId: objectIdSchema.nullable().optional(),
    includePreCutoverDeliveries: z.boolean().optional(),
    confirmPreCutoverInclusion: z.boolean().optional(),
    preCutoverReason: z.string().trim().max(300).nullable().optional(),
    issueDate: businessDateSchema.optional(),
    dueDate: businessDateSchema.optional(),
    additionalChargePaise: z
      .number()
      .int()
      .min(0)
      .max(MAX_FINANCIAL_TRANSACTION_PAISE)
      .optional(),
    additionalChargeDescription: z.string().trim().max(180).nullable().optional(),
    discountPaise: z
      .number()
      .int()
      .min(0)
      .max(MAX_FINANCIAL_TRANSACTION_PAISE)
      .optional(),
    discountDescription: z.string().trim().max(180).nullable().optional(),
    notes: z.string().trim().max(400).nullable().optional(),
    operationId: operationIdSchema,
  })
  .strict();

export const bulkBillingSchema = z
  .object({
    billingMonth: monthStringSchema,
    customerIds: z.array(objectIdSchema).max(2000).optional(),
    routeId: objectIdSchema.nullable().optional(),
    assignedEmployeeId: objectIdSchema.nullable().optional(),
    includePreCutoverDeliveries: z.boolean().optional(),
    issueDate: businessDateSchema.optional(),
    dueDate: businessDateSchema.optional(),
    maxCustomers: z.number().int().min(1).max(50).optional(),
    operationId: operationIdSchema,
  })
  .strict();

export const retryBulkJobSchema = z
  .object({
    maxCustomers: z.number().int().min(1).max(50).optional(),
  })
  .strict()
  .default({});

export const completenessQuerySchema = z
  .object({
    customerId: objectIdSchema.optional(),
  })
  .strict();

export const bulkJobsQuerySchema = z
  .object({
    billingMonth: monthStringSchema.optional(),
  })
  .strict();

export const invoiceListQuerySchema = z
  .object({
    billingMonth: monthStringSchema.optional(),
    customerId: objectIdSchema.optional(),
    invoiceStatus: z
      .enum([INVOICE_STATUS.POSTED, INVOICE_STATUS.VOIDED])
      .optional(),
    paymentStatus: z
      .enum([
        INVOICE_PAYMENT_STATUS.UNPAID,
        INVOICE_PAYMENT_STATUS.PARTIALLY_PAID,
        INVOICE_PAYMENT_STATUS.PAID,
      ])
      .optional(),
    fulfilmentMode: z
      .enum(['ALL', FULFILMENT_MODES.HOME_DELIVERY, FULFILMENT_MODES.STORE_PICKUP])
      .optional(),
    overdueOnly: z.enum(['true', 'false']).optional(),
    search: z.string().trim().max(100).optional(),
    page: z.coerce.number().int().min(1).max(1000).default(1),
    limit: z.coerce.number().int().min(1).max(200).default(50),
  })
  .strict();

export const invoicePdfQuerySchema = z
  .object({
    download: z.enum(['0', '1', 'true', 'false']).optional(),
  })
  .strict();

export const bulkInvoiceDownloadSchema = z
  .object({
    invoiceIds: z
      .array(objectIdSchema)
      .min(1, 'Select at least one invoice to download.')
      .max(200, 'Too many invoice IDs in a single selection.'),
    format: z.enum(['COMBINED_PDF', 'ZIP']),
  })
  .strict();

export const voidInvoiceSchema = z
  .object({
    expectedVersion: z.number().int().min(1),
    reason: z.string().trim().min(3, 'Void reason is required').max(300),
    confirm: z.boolean(),
    operationId: operationIdSchema.optional(),
  })
  .strict();

export const reissueInvoiceSchema = z
  .object({
    includePreCutoverDeliveries: z.boolean().optional(),
    confirmPreCutoverInclusion: z.boolean().optional(),
    preCutoverReason: z.string().trim().max(300).nullable().optional(),
    issueDate: businessDateSchema.optional(),
    dueDate: businessDateSchema.optional(),
    additionalChargePaise: z
      .number()
      .int()
      .min(0)
      .max(MAX_FINANCIAL_TRANSACTION_PAISE)
      .optional(),
    additionalChargeDescription: z.string().trim().max(180).nullable().optional(),
    discountPaise: z
      .number()
      .int()
      .min(0)
      .max(MAX_FINANCIAL_TRANSACTION_PAISE)
      .optional(),
    discountDescription: z.string().trim().max(180).nullable().optional(),
    notes: z.string().trim().max(400).nullable().optional(),
    operationId: operationIdSchema,
  })
  .strict();

export const closeBillingPeriodSchema = z
  .object({
    notes: z.string().trim().max(300).nullable().optional(),
    confirm: z.boolean(),
  })
  .strict();

export const reopenBillingPeriodSchema = z
  .object({
    reason: z.string().trim().min(3, 'Reopen reason is required').max(300),
    expectedVersion: z.number().int().min(1),
  })
  .strict();

const manualAllocationEntrySchema = z
  .object({
    targetType: z.enum([
      ALLOCATION_TARGET_TYPES.INVOICE,
      ALLOCATION_TARGET_TYPES.OPENING_DUE,
      ALLOCATION_TARGET_TYPES.DEBIT_ADJUSTMENT,
    ]),
    targetId: objectIdSchema,
    amountPaise: z.number().int().min(1).max(MAX_FINANCIAL_TRANSACTION_PAISE),
  })
  .strict();

const paymentMethodEnum = z.enum([
  PAYMENT_METHODS.CASH,
  PAYMENT_METHODS.UPI,
  PAYMENT_METHODS.BANK_TRANSFER,
  PAYMENT_METHODS.CHEQUE,
  PAYMENT_METHODS.OTHER,
]);

const allocationStrategyEnum = z.enum([
  PAYMENT_ALLOCATION_STRATEGIES.OLDEST_DUE_FIRST,
  PAYMENT_ALLOCATION_STRATEGIES.MANUAL,
]);

export const previewPaymentSchema = z
  .object({
    customerId: objectIdSchema,
    amountPaise: z.number().int().min(1).max(MAX_FINANCIAL_TRANSACTION_PAISE),
    allocationStrategy: allocationStrategyEnum.optional(),
    manualAllocations: z.array(manualAllocationEntrySchema).max(100).optional(),
  })
  .strict();

export const recordPaymentSchema = z
  .object({
    customerId: objectIdSchema,
    amountPaise: z.number().int().min(1).max(MAX_FINANCIAL_TRANSACTION_PAISE),
    paymentDate: businessDateSchema.optional(),
    paymentMethod: paymentMethodEnum,
    referenceNumber: z.string().trim().max(120).nullable().optional(),
    notes: z.string().trim().max(300).nullable().optional(),
    allocationStrategy: allocationStrategyEnum.optional(),
    manualAllocations: z.array(manualAllocationEntrySchema).max(100).optional(),
    collectedByEmployeeId: objectIdSchema.nullable().optional(),
    operationId: operationIdSchema,
  })
  .strict()
  .superRefine((data, ctx) => {
    if (
      data.paymentMethod === PAYMENT_METHODS.CHEQUE &&
      !data.referenceNumber?.trim()
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['referenceNumber'],
        message: 'Cheque number / bank reference is required for CHEQUE payments.',
      });
    }
  });

export const allocatePaymentSchema = z
  .object({
    allocationStrategy: allocationStrategyEnum.optional(),
    manualAllocations: z.array(manualAllocationEntrySchema).max(100).optional(),
    operationId: operationIdSchema,
  })
  .strict();

export const unallocatePaymentSchema = z
  .object({
    allocationIds: z.array(objectIdSchema).max(100).optional(),
    reason: z.string().trim().min(3, 'Unallocation reason is required').max(300),
    expectedVersion: z.number().int().min(1).optional(),
    confirm: z.boolean(),
    operationId: operationIdSchema,
  })
  .strict();

export const reversePaymentSchema = z
  .object({
    expectedVersion: z.number().int().min(1),
    reason: z.string().trim().min(3, 'Reversal reason is required').max(300),
    confirm: z.boolean(),
    operationId: operationIdSchema.optional(),
  })
  .strict();

export const paymentListQuerySchema = z
  .object({
    customerId: objectIdSchema.optional(),
    fromDate: businessDateSchema.optional(),
    toDate: businessDateSchema.optional(),
    paymentMethod: paymentMethodEnum.optional(),
    paymentStatus: z
      .enum([PAYMENT_STATUS.POSTED, PAYMENT_STATUS.REVERSED])
      .optional(),
    collectedByEmployeeId: objectIdSchema.optional(),
    search: z.string().trim().max(100).optional(),
    page: z.coerce.number().int().min(1).max(1000).default(1),
    limit: z.coerce.number().int().min(1).max(200).default(50),
  })
  .strict();

export const createFinancialAdjustmentSchema = z
  .object({
    customerId: objectIdSchema,
    adjustmentKind: z.enum([
      ADJUSTMENT_KINDS.DISCOUNT,
      ADJUSTMENT_KINDS.ADDITIONAL_CHARGE,
      ADJUSTMENT_KINDS.BILLING_CORRECTION,
      ADJUSTMENT_KINDS.OUTSTANDING_CORRECTION,
      ADJUSTMENT_KINDS.PROMOTIONAL_CREDIT,
      ADJUSTMENT_KINDS.OTHER,
    ]),
    direction: z.enum([LEDGER_DIRECTIONS.DEBIT, LEDGER_DIRECTIONS.CREDIT]),
    amountPaise: z.number().int().min(1).max(MAX_FINANCIAL_TRANSACTION_PAISE),
    effectiveDate: businessDateSchema.optional(),
    reason: z.string().trim().min(3, 'Adjustment reason is required').max(300),
    relatedInvoiceId: objectIdSchema.nullable().optional(),
    isRefundableCredit: z.boolean().optional(),
    autoAllocate: z.boolean().optional(),
    operationId: operationIdSchema,
  })
  .strict();

export const adjustmentListQuerySchema = z
  .object({
    customerId: objectIdSchema.optional(),
    status: z.enum(['POSTED', 'REVERSED']).optional(),
  })
  .strict();

export const reverseFinancialAdjustmentSchema = z
  .object({
    expectedVersion: z.number().int().min(1),
    reason: z.string().trim().min(3, 'Reversal reason is required').max(300),
    confirm: z.boolean(),
    operationId: operationIdSchema.optional(),
  })
  .strict();

export const createCustomerRefundSchema = z
  .object({
    customerId: objectIdSchema,
    amountPaise: z.number().int().min(1).max(MAX_FINANCIAL_TRANSACTION_PAISE),
    refundDate: businessDateSchema.optional(),
    refundMethod: paymentMethodEnum,
    referenceNumber: z.string().trim().max(120).nullable().optional(),
    reason: z.string().trim().min(3, 'Refund reason is required').max(300),
    sourceCreditType: z
      .enum([
        ALLOCATION_CREDIT_SOURCE_TYPES.PAYMENT,
        ALLOCATION_CREDIT_SOURCE_TYPES.OPENING_ADVANCE,
        ALLOCATION_CREDIT_SOURCE_TYPES.CREDIT_ADJUSTMENT,
      ])
      .optional(),
    sourceCreditId: objectIdSchema.optional(),
    operationId: operationIdSchema,
  })
  .strict()
  .superRefine((data, ctx) => {
    if (
      data.refundMethod === PAYMENT_METHODS.CHEQUE &&
      !data.referenceNumber?.trim()
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['referenceNumber'],
        message: 'Cheque number / bank reference is required for CHEQUE refunds.',
      });
    }
  });

export const refundListQuerySchema = z
  .object({
    customerId: objectIdSchema.optional(),
  })
  .strict();

export const initializeOpeningBalancesSchema = z
  .object({
    customerIds: z.array(objectIdSchema).max(2000).optional(),
    confirm: z.boolean(),
    operationId: operationIdSchema,
  })
  .strict();

export const customerLedgerQuerySchema = z
  .object({
    fromDate: businessDateSchema.optional(),
    toDate: businessDateSchema.optional(),
    page: z.coerce.number().int().min(1).max(1000).default(1),
    limit: z.coerce.number().int().min(1).max(500).default(100),
  })
  .strict();

export const customerStatementQuerySchema = z
  .object({
    fromDate: businessDateSchema.optional(),
    toDate: businessDateSchema.optional(),
  })
  .strict();

export const customerStatementPdfQuerySchema = z
  .object({
    fromDate: businessDateSchema.optional(),
    toDate: businessDateSchema.optional(),
    download: z.enum(['0', '1', 'true', 'false']).optional(),
  })
  .strict();

export const createExpenseCategorySchema = z
  .object({
    name: z.string().trim().min(2).max(80),
  })
  .strict();

export const updateExpenseCategorySchema = z
  .object({
    name: z.string().trim().min(2).max(80).optional(),
    status: z
      .enum([EXPENSE_CATEGORY_STATUS.ACTIVE, EXPENSE_CATEGORY_STATUS.INACTIVE])
      .optional(),
  })
  .strict();

export const createExpenseSchema = z
  .object({
    expenseCategoryId: objectIdSchema,
    expenseDate: businessDateSchema.optional(),
    amountPaise: z.number().int().min(1).max(MAX_FINANCIAL_TRANSACTION_PAISE),
    paymentMethod: paymentMethodEnum,
    vendorName: z.string().trim().max(140).nullable().optional(),
    referenceNumber: z.string().trim().max(120).nullable().optional(),
    description: z.string().trim().max(300).nullable().optional(),
    operationId: operationIdSchema,
  })
  .strict()
  .superRefine((data, ctx) => {
    if (
      data.paymentMethod === PAYMENT_METHODS.CHEQUE &&
      !data.referenceNumber?.trim()
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['referenceNumber'],
        message: 'Cheque number / bank reference is required for CHEQUE expenses.',
      });
    }
  });

export const expenseListQuerySchema = z
  .object({
    fromDate: businessDateSchema.optional(),
    toDate: businessDateSchema.optional(),
    expenseCategoryId: objectIdSchema.optional(),
    paymentMethod: paymentMethodEnum.optional(),
    expenseStatus: z
      .enum([EXPENSE_STATUS.POSTED, EXPENSE_STATUS.REVERSED])
      .optional(),
    search: z.string().trim().max(100).optional(),
    page: z.coerce.number().int().min(1).max(1000).default(1),
    limit: z.coerce.number().int().min(1).max(200).default(50),
  })
  .strict();

export const reverseExpenseSchema = z
  .object({
    expectedVersion: z.number().int().min(1),
    reason: z.string().trim().min(3, 'Reversal reason is required').max(300),
    confirm: z.boolean(),
    operationId: operationIdSchema.optional(),
  })
  .strict();

export const financeDashboardQuerySchema = z
  .object({
    month: monthStringSchema.optional(),
  })
  .strict();

export const financeDateRangeQuerySchema = z
  .object({
    fromDate: businessDateSchema.optional(),
    toDate: businessDateSchema.optional(),
  })
  .strict();

export const fulfilmentOperationsReportQuerySchema = z
  .object({
    fromDate: businessDateSchema.optional(),
    toDate: businessDateSchema.optional(),
    month: monthStringSchema.optional(),
    fulfilmentMode: z
      .enum(['ALL', FULFILMENT_MODES.HOME_DELIVERY, FULFILMENT_MODES.STORE_PICKUP])
      .default('ALL'),
    shift: z
      .enum([
        'ALL',
        SUBSCRIPTION_DELIVERY_SHIFTS.MORNING,
        SUBSCRIPTION_DELIVERY_SHIFTS.EVENING,
      ])
      .default('ALL'),
    search: z.string().trim().max(100).optional(),
  })
  .strict();

export const employeeCollectPaymentSchema = z
  .object({
    customerId: objectIdSchema,
    amountPaise: z.number().int().min(1).max(MAX_FINANCIAL_TRANSACTION_PAISE),
    paymentMethod: paymentMethodEnum,
    referenceNumber: z.string().trim().max(120).nullable().optional(),
    notes: z.string().trim().max(300).nullable().optional(),
    operationId: operationIdSchema,
  })
  .strict()
  .superRefine((data, ctx) => {
    if (
      data.paymentMethod === PAYMENT_METHODS.CHEQUE &&
      !data.referenceNumber?.trim()
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['referenceNumber'],
        message: 'Cheque number / bank reference is required for CHEQUE payments.',
      });
    }
  });

const HTML_OR_SCRIPT_PATTERN =
  /<\s*\/?\s*[a-zA-Z!/?]|javascript\s*:|vbscript\s*:|data\s*:\s*text\/html|\bon[a-z]+\s*=|<\s*script|<\s*svg|<\s*iframe|<\s*img/i;

const CONTROL_CHAR_SINGLE_LINE_PATTERN = /[\u0000-\u001F\u007F]/;
const CONTROL_CHAR_MULTI_LINE_PATTERN = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;

function isSafeBrandingText(value: string, allowNewlines: boolean): boolean {
  if (HTML_OR_SCRIPT_PATTERN.test(value)) return false;
  if (value.includes('<') || value.includes('>')) return false;
  return allowNewlines
    ? !CONTROL_CHAR_MULTI_LINE_PATTERN.test(value)
    : !CONTROL_CHAR_SINGLE_LINE_PATTERN.test(value);
}

function safeNullableBrandingText(maxLen: number, allowNewlines = false) {
  return z
    .string()
    .trim()
    .max(maxLen, `Must be ${maxLen} characters or fewer.`)
    .refine(
      (val) => isSafeBrandingText(val, allowNewlines),
      'HTML tags, angle brackets, scripts, and control characters are not allowed.'
    )
    .nullable()
    .optional()
    .or(z.literal(''));
}

const hexColorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9A-Fa-f]{6}$/, 'Color must be a valid 6-digit hex code (e.g. #00897B)')
  .transform((v) => v.toUpperCase());

const optionalUpiIdSchema = z
  .string()
  .trim()
  .max(100, 'UPI ID must be 100 characters or fewer.')
  .refine((val) => {
    if (!val) return true;
    return isSafeBrandingText(val, false) && validateUpiId(val).valid;
  }, 'Enter a valid UPI ID (for example, dairyshop@okicici) without HTML or spaces.')
  .nullable()
  .optional()
  .or(z.literal(''));

function safeNullableWhatsappTemplate() {
  return z
    .string()
    .trim()
    .max(
      MAX_WHATSAPP_TEMPLATE_LENGTH,
      `WhatsApp template must be ${MAX_WHATSAPP_TEMPLATE_LENGTH} characters or fewer.`
    )
    .superRefine((val, ctx) => {
      if (!val) return;
      const check = validateWhatsAppTemplate(val);
      if (!check.valid) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: check.error ?? 'Invalid WhatsApp template.',
        });
      }
    })
    .nullable()
    .optional()
    .or(z.literal(''));
}

const whatsappTemplatesUpdateSchema = z
  .object({
    monthlyInvoice: safeNullableWhatsappTemplate(),
    paymentReceipt: safeNullableWhatsappTemplate(),
    refundReceipt: safeNullableWhatsappTemplate(),
    outstandingReminder: safeNullableWhatsappTemplate(),
    advanceBalance: safeNullableWhatsappTemplate(),
    accountStatement: safeNullableWhatsappTemplate(),
  })
  .strict();

export const updateDocumentSettingsSchema = z
  .object({
    displayName: safeNullableBrandingText(140, false),
    tagline: safeNullableBrandingText(140, false),
    businessAddress: safeNullableBrandingText(300, true),
    contactMobile: optionalMobileSchema,
    whatsappNumber: optionalMobileSchema,
    primaryColor: hexColorSchema.optional(),
    accentColor: hexColorSchema.optional(),
    invoiceFooterNote: safeNullableBrandingText(400, true),
    termsAndConditions: safeNullableBrandingText(600, true),
    showLogo: z.boolean().optional(),
    showCustomerMobileAndAddress: z.boolean().optional(),
    showDeliverySummary: z.boolean().optional(),
    showPoweredByDailyDoodh: z.boolean().optional(),
    showPreviousBalanceOnInvoice: z.boolean().optional(),
    showPaymentInstructionsOnInvoice: z.boolean().optional(),
    enableUpiQr: z.boolean().optional(),
    upiId: optionalUpiIdSchema,
    upiDisplayName: safeNullableBrandingText(120, false),
    showUpiQrOnInvoices: z.boolean().optional(),
    bankPaymentInstructions: safeNullableBrandingText(500, true),
    whatsappIncludeUpiInstructions: z.boolean().optional(),
    whatsappTemplates: whatsappTemplatesUpdateSchema.optional(),
    resetToDefaults: z.boolean().optional(),
  })
  .strict();

export const whatsappSharePrepareQuerySchema = z
  .object({
    type: z.enum([
      WHATSAPP_SHARE_TYPES.MONTHLY_INVOICE,
      WHATSAPP_SHARE_TYPES.PAYMENT_RECEIPT,
      WHATSAPP_SHARE_TYPES.REFUND_RECEIPT,
      WHATSAPP_SHARE_TYPES.OUTSTANDING_REMINDER,
      WHATSAPP_SHARE_TYPES.ADVANCE_BALANCE,
      WHATSAPP_SHARE_TYPES.ACCOUNT_STATEMENT,
    ]),
    invoiceId: objectIdSchema.optional(),
    paymentId: objectIdSchema.optional(),
    refundId: objectIdSchema.optional(),
    customerId: objectIdSchema.optional(),
    fromDate: businessDateSchema.optional(),
    toDate: businessDateSchema.optional(),
  })
  .strict();

export const adminAnalyticsQuerySchema = z
  .object({
    period: z.enum(['MONTHLY', 'QUARTERLY', 'ANNUAL']).optional(),
    month: monthStringSchema.optional(),
    quarter: z.coerce.number().int().min(1).max(4).optional(),
    year: z.coerce.number().int().min(2020).max(2100).optional(),
    refresh: z.enum(['true', 'false', '1', '0']).optional(),
    storageRefresh: z.enum(['true', 'false', '1', '0']).optional(),
  })
  .strict();

export const adminStorageQuerySchema = z
  .object({
    refresh: z.enum(['true', 'false', '1', '0']).optional(),
  })
  .strict();

// ---------------------------------------------------------------------------
// Phase 8.13.2: Daily Store Pickup Management (Strict — rejects price fields)
// ---------------------------------------------------------------------------

const pickupShiftFilterEnum = z.enum(['ALL', 'MORNING', 'EVENING']);
const pickupStatusFilterEnum = z.enum([
  'ALL',
  'COMPLETED',
  PICKUP_ITEM_STATUS.PENDING,
  PICKUP_ITEM_STATUS.COLLECTED,
  PICKUP_ITEM_STATUS.PARTIALLY_COLLECTED,
  PICKUP_ITEM_STATUS.NOT_COLLECTED,
  PICKUP_ITEM_STATUS.CANCELLED,
]);

export const generatePickupsSchema = z
  .object({
    date: businessDateSchema.optional(),
    shift: pickupShiftFilterEnum.optional().default('ALL'),
    operationId: operationIdSchema.optional(),
    idempotencyKey: operationIdSchema.optional(),
  })
  .strict();

export const prepareTodayPickupsSchema = z
  .object({
    date: businessDateSchema.optional(),
    shift: pickupShiftFilterEnum.optional().default('ALL'),
    operationId: operationIdSchema.optional(),
    idempotencyKey: operationIdSchema.optional(),
  })
  .strict();

export const pickupListQuerySchema = z
  .object({
    date: businessDateSchema.optional(),
    shift: pickupShiftFilterEnum.optional().default('ALL'),
    status: pickupStatusFilterEnum.optional().default('ALL'),
    search: z.string().trim().max(100).optional(),
    page: z.coerce.number().int().min(1).max(1000).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(30),
  })
  .strict();

export const confirmPickupItemSchema = z
  .object({
    actualQuantityBase: z.number().int().min(1).max(1_000_000).optional(),
    extraQuantityBase: z.number().int().min(0).max(1_000_000).optional(),
    reason: z.string().trim().max(240).nullable().optional(),
    notes: z.string().trim().max(500).nullable().optional(),
    expectedVersion: z.number().int().min(1).optional(),
    operationId: operationIdSchema.optional(),
    idempotencyKey: operationIdSchema.optional(),
  })
  .strict();

export const notCollectedPickupItemSchema = z
  .object({
    exceptionCode: deliveryExceptionReasonEnum.nullable().optional(),
    reason: z.string().trim().max(240).nullable().optional(),
    notes: z.string().trim().max(500).nullable().optional(),
    expectedVersion: z.number().int().min(1).optional(),
    operationId: operationIdSchema.optional(),
    idempotencyKey: operationIdSchema.optional(),
  })
  .strict();

export const cancelPickupItemSchema = z
  .object({
    reason: z.string().trim().max(240).nullable().optional(),
    expectedVersion: z.number().int().min(1).optional(),
    operationId: operationIdSchema.optional(),
    idempotencyKey: operationIdSchema.optional(),
  })
  .strict();

export const undoPickupItemSchema = z
  .object({
    reason: z.string().trim().max(240).nullable().optional(),
    expectedVersion: z.number().int().min(1).optional(),
    operationId: operationIdSchema.optional(),
    idempotencyKey: operationIdSchema.optional(),
  })
  .strict();

export const addExtraPickupItemSchema = z
  .object({
    productId: objectIdSchema,
    quantityBase: z.number().int().min(1).max(1_000_000),
    markCollectedNow: z.boolean().optional().default(true),
    notes: z.string().trim().max(500).nullable().optional(),
    operationId: operationIdSchema,
  })
  .strict();

export const previewFulfilmentScheduleSchema = z
  .object({
    subscriptionId: objectIdSchema.nullable().optional().or(z.literal('')),
    productId: objectIdSchema.nullable().optional().or(z.literal('')),
    frequency: subscriptionFrequencyEnum,
    selectedWeekdays: z.array(weekdayEnum).max(7).optional(),
    intervalDays: z.number().int().min(2).max(90).nullable().optional(),
    recurrenceAnchorDate: businessDateSchema.nullable().optional(),
    deliveryShift: subscriptionShiftEnum,
    fulfilmentMode: z
      .enum([
        SUBSCRIPTION_FULFILMENT_MODES.HOME_DELIVERY,
        SUBSCRIPTION_FULFILMENT_MODES.STORE_PICKUP,
        SUBSCRIPTION_FULFILMENT_MODES.HYBRID,
      ])
      .default(SUBSCRIPTION_FULFILMENT_MODES.HOME_DELIVERY),
    hybridFulfilmentSchedule: z
      .object({
        defaultMode: z.enum([
          FULFILMENT_MODES.HOME_DELIVERY,
          FULFILMENT_MODES.STORE_PICKUP,
        ]),
        shiftDefaults: z
          .object({
            MORNING: z
              .enum([FULFILMENT_MODES.HOME_DELIVERY, FULFILMENT_MODES.STORE_PICKUP])
              .optional(),
            EVENING: z
              .enum([FULFILMENT_MODES.HOME_DELIVERY, FULFILMENT_MODES.STORE_PICKUP])
              .optional(),
          })
          .strict()
          .optional(),
        weekdayModes: z
          .partialRecord(
            weekdayEnum,
            z.enum([FULFILMENT_MODES.HOME_DELIVERY, FULFILMENT_MODES.STORE_PICKUP])
          )
          .optional(),
        weekdayShiftModes: z
          .partialRecord(
            weekdayEnum,
            z
              .object({
                MORNING: z
                  .enum([
                    FULFILMENT_MODES.HOME_DELIVERY,
                    FULFILMENT_MODES.STORE_PICKUP,
                  ])
                  .optional(),
                EVENING: z
                  .enum([
                    FULFILMENT_MODES.HOME_DELIVERY,
                    FULFILMENT_MODES.STORE_PICKUP,
                  ])
                  .optional(),
              })
              .strict()
          )
          .optional(),
      })
      .strict()
      .nullable()
      .optional(),
    startDate: businessDateSchema.optional(),
    endDateExclusive: businessDateSchema.nullable().optional().or(z.literal('')),
    days: z.number().int().min(1).max(60).default(14),
  })
  .strict();

export const switchOccurrenceFulfilmentSchema = z
  .object({
    targetFulfilmentMode: z.enum([
      FULFILMENT_MODES.HOME_DELIVERY,
      FULFILMENT_MODES.STORE_PICKUP,
    ]),
    reason: z.string().trim().min(2).max(240).optional(),
    expectedVersion: z.number().int().min(1).optional(),
    operationId: operationIdSchema.optional(),
    idempotencyKey: operationIdSchema.optional(),
  })
  .strict();

// ---------------------------------------------------------------------------
// Phase 8.15.5: Customer Portal Bills, Invoices, Payments & Statements
// ---------------------------------------------------------------------------
export const customerBillsPaginationQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).max(1000).optional(),
    limit: z.coerce.number().int().min(1).max(50).optional(),
  })
  .strict();

export const customerBillsStatementQuerySchema = z
  .object({
    fromDate: businessDateSchema.optional(),
    toDate: businessDateSchema.optional(),
  })
  .strict();

export const customerBillsPdfQuerySchema = z
  .object({
    download: z.enum(['0', '1', 'true', 'false']).optional(),
  })
  .strict();

export const customerBillsStatementPdfQuerySchema = z
  .object({
    fromDate: businessDateSchema.optional(),
    toDate: businessDateSchema.optional(),
    download: z.enum(['0', '1', 'true', 'false']).optional(),
  })
  .strict();

// ---------------------------------------------------------------------------
// Phase 9.7.2: In-App Notification Foundation (strict — no recipient/tenant overrides)
// ---------------------------------------------------------------------------
const notificationCategoryEnum = z.enum([
  NOTIFICATION_CATEGORIES.DELIVERY,
  NOTIFICATION_CATEGORIES.BILLING,
  NOTIFICATION_CATEGORIES.PAYMENT,
  NOTIFICATION_CATEGORIES.REQUEST,
  NOTIFICATION_CATEGORIES.SCHEDULE,
  NOTIFICATION_CATEGORIES.ACCOUNT,
  NOTIFICATION_CATEGORIES.SECURITY,
  NOTIFICATION_CATEGORIES.SUBSCRIPTION,
  NOTIFICATION_CATEGORIES.SYSTEM,
]);

export const notificationListQuerySchema = z
  .object({
    unreadOnly: z
      .enum(['true', 'false', '1', '0'])
      .optional()
      .transform((value) => value === 'true' || value === '1'),
    category: notificationCategoryEnum.optional(),
    limit: z.coerce
      .number()
      .int()
      .min(1)
      .max(NOTIFICATION_MAX_PAGE_LIMIT)
      .optional(),
    cursor: z.string().trim().min(1).max(200).optional(),
  })
  .strict();

export const markAllNotificationsReadSchema = z
  .object({
    category: notificationCategoryEnum.optional(),
  })
  .strict();

export const updateNotificationPreferencesSchema = z
  .object({
    inAppEnabled: z.boolean().optional(),
    pushEnabled: z.boolean().optional(),
    categories: z
      .object({
        DELIVERY: z.boolean().optional(),
        BILLING: z.boolean().optional(),
        PAYMENT: z.boolean().optional(),
        REQUEST: z.boolean().optional(),
        SCHEDULE: z.boolean().optional(),
        ACCOUNT: z.boolean().optional(),
        SECURITY: z.boolean().optional(),
        SUBSCRIPTION: z.boolean().optional(),
        SYSTEM: z.boolean().optional(),
      })
      .strict()
      .optional(),
    language: z.enum(SUPPORTED_LOCALES).optional(),
    quietHours: z
      .object({
        enabled: z.boolean().optional(),
        startHhMm: hhMmTimeSchema.optional(),
        endHhMm: hhMmTimeSchema.optional(),
      })
      .strict()
      .optional(),
  })
  .strict();

export const registerNotificationDeviceSchema = z
  .object({
    token: z.string().trim().min(20).max(4096),
    installationId: z
      .string()
      .trim()
      .min(8)
      .max(128)
      .regex(/^[a-zA-Z0-9._-]+$/),
    platform: z.enum(['ANDROID']).optional(),
    language: z.enum(SUPPORTED_LOCALES).optional(),
    deviceLabel: z.string().trim().max(80).optional().nullable(),
    appVersion: z.string().trim().max(40).optional().nullable(),
  })
  .strict();

export const notificationDeviceParamSchema = z
  .object({
    deviceId: z.string().trim().min(8).max(128).regex(/^[a-zA-Z0-9._-]+$/),
  })
  .strict();

export const internalNotificationDispatchSchema = z
  .object({
    limit: z.number().int().min(1).max(100).optional(),
  })
  .strict();









