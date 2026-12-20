import mongoose, { Schema, type Document, type Types } from 'mongoose';
import {
  BILLING_CYCLES,
  CUSTOMER_REQUEST_APPROVAL_MODES,
  DEFAULT_CURRENCY,
  DEFAULT_EXPENSE_PREFIX,
  DEFAULT_INVOICE_DUE_DAYS,
  DEFAULT_INVOICE_PREFIX,
  DEFAULT_PAYMENT_RECEIPT_PREFIX,
  DEFAULT_POS_RECEIPT_PREFIX,
  DEFAULT_TIMEZONE,
  PAYMENT_ALLOCATION_STRATEGIES,
  SHOP_STATUS,
  type BillingCycle,
  type CustomerRequestApprovalMode,
  type PaymentAllocationStrategy,
  type ShopStatus,
} from '../constants/domain.ts';

export interface IShopDocumentBranding {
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
  enableUpiQr?: boolean;
  showUpiQrOnInvoices?: boolean;
  whatsappIncludeUpiInstructions?: boolean;
  whatsappTemplates?: {
    monthlyInvoice?: string | null;
    paymentReceipt?: string | null;
    refundReceipt?: string | null;
    outstandingReminder?: string | null;
    advanceBalance?: string | null;
    accountStatement?: string | null;
  };
}

export interface IShop extends Document {
  _id: Types.ObjectId;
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
  currency: string;
  timezone: string;
  billingCycle: BillingCycle;
  invoicePrefix?: string;
  paymentReceiptPrefix?: string;
  expensePrefix?: string;
  defaultInvoiceDueDays?: number;
  defaultPaymentAllocationStrategy?: PaymentAllocationStrategy;
  allowEmployeePaymentCollection?: boolean;
  showPreviousBalanceOnInvoice?: boolean;
  showPaymentInstructionsOnInvoice?: boolean;
  bankPaymentInstructions?: string | null;
  invoiceFooterNote?: string | null;
  documentBranding?: IShopDocumentBranding;
  storePickupSettings?: IShopStorePickupSettings;
  posSettings?: IShopPosSettings;
  customerRequestPolicy?: IShopCustomerRequestPolicy;
  onboarding?: IShopOnboardingState;
  status: ShopStatus;
  activatedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface IShopPosSettings {
  enabled: boolean;
  allowDiscounts: boolean;
  maxDiscountPercent: number;
  allowRegisteredCustomerAssociation: boolean;
  allowWalkInCredit: boolean;
  defaultReceiptPrefix: string;
  posNotes?: string | null;
}

export interface IShopStorePickupSettings {
  enabled: boolean;
  morningPickupEnabled: boolean;
  eveningPickupEnabled: boolean;
  morningPickupWindow?: string | null;
  eveningPickupWindow?: string | null;
  pickupInstructions?: string | null;
}

export interface IShopShiftCutoffRule {
  daysBefore: number;
  timeHhMm: string; // HH:MM in Asia/Kolkata (24-hour)
}

export interface IShopCustomerRequestPolicy {
  policyEnabled: boolean;
  approvalModes: {
    SKIP_DELIVERY: CustomerRequestApprovalMode;
    TEMP_QTY_DECREASE: CustomerRequestApprovalMode;
    TEMP_QTY_INCREASE: CustomerRequestApprovalMode;
    EXTRA_MILK: CustomerRequestApprovalMode;
    VACATION: CustomerRequestApprovalMode;
    VACATION_RESUME: CustomerRequestApprovalMode;
    SUBSCRIPTION_CHANGE: CustomerRequestApprovalMode;
    FULFILMENT_CHANGE: CustomerRequestApprovalMode;
  };
  morningCutoff: IShopShiftCutoffRule;
  eveningCutoff: IShopShiftCutoffRule;
  applyToPickupSchedules: boolean;
  allowOwnerLateApproval: boolean;
  activatedAt?: Date | null;
  updatedAt?: Date | null;
  updatedBy?: Types.ObjectId | null;
}

export interface IShopOnboardingState {
  currentStep?: number;
  profileConfirmedAt?: Date | null;
  subscriptionReviewedAt?: Date | null;
  skippedSteps?: string[];
  dismissedAt?: Date | null;
  completedAt?: Date | null;
  lastSavedAt?: Date | null;
}

const shopSchema = new Schema<IShop>(
  {
    shopCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    shopName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    ownerName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    mobile: {
      type: String,
      required: true,
      trim: true,
    },
    whatsappNumber: {
      type: String,
      required: false,
      trim: true,
      default: null,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    address: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300,
    },
    locality: {
      type: String,
      required: false,
      trim: true,
      maxlength: 120,
      default: null,
    },
    city: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    state: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    postalCode: {
      type: String,
      required: true,
      trim: true,
      maxlength: 12,
    },
    logoUrl: {
      type: String,
      required: false,
      trim: true,
      default: null,
    },
    upiId: {
      type: String,
      required: false,
      trim: true,
      default: null,
    },
    upiDisplayName: {
      type: String,
      required: false,
      trim: true,
      maxlength: 120,
      default: null,
    },
    businessOpeningTime: {
      type: String,
      required: false,
      trim: true,
      maxlength: 10,
      default: '05:30',
    },
    businessClosingTime: {
      type: String,
      required: false,
      trim: true,
      maxlength: 10,
      default: '21:00',
    },
    morningDeliveryEnabled: {
      type: Boolean,
      required: false,
      default: true,
    },
    eveningDeliveryEnabled: {
      type: Boolean,
      required: false,
      default: true,
    },
    morningDeliveryStartTime: {
      type: String,
      required: false,
      trim: true,
      maxlength: 10,
      default: '06:00',
    },
    eveningDeliveryStartTime: {
      type: String,
      required: false,
      trim: true,
      maxlength: 10,
      default: '17:00',
    },
    defaultDeliveryInstructions: {
      type: String,
      required: false,
      trim: true,
      maxlength: 300,
      default: null,
    },
    currency: {
      type: String,
      default: DEFAULT_CURRENCY,
      uppercase: true,
      trim: true,
    },
    timezone: {
      type: String,
      default: DEFAULT_TIMEZONE,
      trim: true,
    },
    billingCycle: {
      type: String,
      enum: Object.values(BILLING_CYCLES),
      default: BILLING_CYCLES.CALENDAR_MONTH,
    },
    invoicePrefix: {
      type: String,
      trim: true,
      uppercase: true,
      maxlength: 12,
      default: DEFAULT_INVOICE_PREFIX,
    },
    paymentReceiptPrefix: {
      type: String,
      trim: true,
      uppercase: true,
      maxlength: 12,
      default: DEFAULT_PAYMENT_RECEIPT_PREFIX,
    },
    expensePrefix: {
      type: String,
      trim: true,
      uppercase: true,
      maxlength: 12,
      default: DEFAULT_EXPENSE_PREFIX,
    },
    defaultInvoiceDueDays: {
      type: Number,
      min: 0,
      max: 90,
      default: DEFAULT_INVOICE_DUE_DAYS,
    },
    defaultPaymentAllocationStrategy: {
      type: String,
      enum: Object.values(PAYMENT_ALLOCATION_STRATEGIES),
      default: PAYMENT_ALLOCATION_STRATEGIES.OLDEST_DUE_FIRST,
    },
    allowEmployeePaymentCollection: {
      type: Boolean,
      default: false,
    },
    showPreviousBalanceOnInvoice: {
      type: Boolean,
      default: true,
    },
    showPaymentInstructionsOnInvoice: {
      type: Boolean,
      default: true,
    },
    bankPaymentInstructions: {
      type: String,
      trim: true,
      maxlength: 500,
      default: null,
    },
    invoiceFooterNote: {
      type: String,
      trim: true,
      maxlength: 400,
      default: null,
    },
    documentBranding: {
      type: new Schema<IShopDocumentBranding>(
        {
          displayName: { type: String, trim: true, maxlength: 140, default: null },
          tagline: { type: String, trim: true, maxlength: 140, default: null },
          businessAddress: { type: String, trim: true, maxlength: 300, default: null },
          contactMobile: { type: String, trim: true, maxlength: 20, default: null },
          logoAssetId: { type: String, trim: true, maxlength: 64, default: null },
          primaryColor: { type: String, trim: true, maxlength: 7, default: null },
          accentColor: { type: String, trim: true, maxlength: 7, default: null },
          termsAndConditions: {
            type: String,
            trim: true,
            maxlength: 600,
            default: null,
          },
          showLogo: { type: Boolean, default: undefined },
          showCustomerMobileAndAddress: { type: Boolean, default: undefined },
          showDeliverySummary: { type: Boolean, default: undefined },
          showPoweredByDailyDoodh: { type: Boolean, default: undefined },
          enableUpiQr: { type: Boolean, default: undefined },
          showUpiQrOnInvoices: { type: Boolean, default: undefined },
          whatsappIncludeUpiInstructions: { type: Boolean, default: undefined },
          whatsappTemplates: {
            type: new Schema(
              {
                monthlyInvoice: {
                  type: String,
                  trim: true,
                  maxlength: 1000,
                  default: null,
                },
                paymentReceipt: {
                  type: String,
                  trim: true,
                  maxlength: 1000,
                  default: null,
                },
                refundReceipt: {
                  type: String,
                  trim: true,
                  maxlength: 1000,
                  default: null,
                },
                outstandingReminder: {
                  type: String,
                  trim: true,
                  maxlength: 1000,
                  default: null,
                },
                advanceBalance: {
                  type: String,
                  trim: true,
                  maxlength: 1000,
                  default: null,
                },
                accountStatement: {
                  type: String,
                  trim: true,
                  maxlength: 1000,
                  default: null,
                },
              },
              { _id: false }
            ),
            required: false,
            default: undefined,
          },
        },
        { _id: false }
      ),
      required: false,
      default: undefined,
    },
    storePickupSettings: {
      type: new Schema<IShopStorePickupSettings>(
        {
          enabled: { type: Boolean, default: false },
          morningPickupEnabled: { type: Boolean, default: true },
          eveningPickupEnabled: { type: Boolean, default: true },
          morningPickupWindow: {
            type: String,
            trim: true,
            maxlength: 60,
            default: null,
          },
          eveningPickupWindow: {
            type: String,
            trim: true,
            maxlength: 60,
            default: null,
          },
          pickupInstructions: {
            type: String,
            trim: true,
            maxlength: 300,
            default: null,
          },
        },
        { _id: false }
      ),
      required: false,
      default: undefined,
    },
    posSettings: {
      type: new Schema<IShopPosSettings>(
        {
          enabled: { type: Boolean, default: false },
          allowDiscounts: { type: Boolean, default: false },
          maxDiscountPercent: { type: Number, min: 0, max: 100, default: 0 },
          allowRegisteredCustomerAssociation: { type: Boolean, default: true },
          allowWalkInCredit: { type: Boolean, default: false },
          defaultReceiptPrefix: {
            type: String,
            trim: true,
            uppercase: true,
            maxlength: 12,
            default: DEFAULT_POS_RECEIPT_PREFIX,
          },
          posNotes: {
            type: String,
            trim: true,
            maxlength: 300,
            default: null,
          },
        },
        { _id: false }
      ),
      required: false,
      default: undefined,
    },
    customerRequestPolicy: {
      type: new Schema<IShopCustomerRequestPolicy>(
        {
          policyEnabled: { type: Boolean, default: false },
          approvalModes: {
            type: new Schema(
              {
                SKIP_DELIVERY: {
                  type: String,
                  enum: Object.values(CUSTOMER_REQUEST_APPROVAL_MODES),
                  default: CUSTOMER_REQUEST_APPROVAL_MODES.AUTO_BEFORE_CUTOFF,
                },
                TEMP_QTY_DECREASE: {
                  type: String,
                  enum: Object.values(CUSTOMER_REQUEST_APPROVAL_MODES),
                  default: CUSTOMER_REQUEST_APPROVAL_MODES.AUTO_BEFORE_CUTOFF,
                },
                TEMP_QTY_INCREASE: {
                  type: String,
                  enum: Object.values(CUSTOMER_REQUEST_APPROVAL_MODES),
                  default: CUSTOMER_REQUEST_APPROVAL_MODES.MANUAL,
                },
                EXTRA_MILK: {
                  type: String,
                  enum: Object.values(CUSTOMER_REQUEST_APPROVAL_MODES),
                  default: CUSTOMER_REQUEST_APPROVAL_MODES.MANUAL,
                },
                VACATION: {
                  type: String,
                  enum: Object.values(CUSTOMER_REQUEST_APPROVAL_MODES),
                  default: CUSTOMER_REQUEST_APPROVAL_MODES.AUTO_BEFORE_CUTOFF,
                },
                VACATION_RESUME: {
                  type: String,
                  enum: Object.values(CUSTOMER_REQUEST_APPROVAL_MODES),
                  default: CUSTOMER_REQUEST_APPROVAL_MODES.MANUAL,
                },
                SUBSCRIPTION_CHANGE: {
                  type: String,
                  enum: Object.values(CUSTOMER_REQUEST_APPROVAL_MODES),
                  default: CUSTOMER_REQUEST_APPROVAL_MODES.MANUAL,
                },
                FULFILMENT_CHANGE: {
                  type: String,
                  enum: Object.values(CUSTOMER_REQUEST_APPROVAL_MODES),
                  default: CUSTOMER_REQUEST_APPROVAL_MODES.MANUAL,
                },
              },
              { _id: false }
            ),
            default: () => ({}),
          },
          morningCutoff: {
            type: new Schema<IShopShiftCutoffRule>(
              {
                daysBefore: { type: Number, min: 0, max: 7, default: 1 },
                timeHhMm: { type: String, trim: true, maxlength: 5, default: '20:00' },
              },
              { _id: false }
            ),
            default: () => ({ daysBefore: 1, timeHhMm: '20:00' }),
          },
          eveningCutoff: {
            type: new Schema<IShopShiftCutoffRule>(
              {
                daysBefore: { type: Number, min: 0, max: 7, default: 0 },
                timeHhMm: { type: String, trim: true, maxlength: 5, default: '12:00' },
              },
              { _id: false }
            ),
            default: () => ({ daysBefore: 0, timeHhMm: '12:00' }),
          },
          applyToPickupSchedules: { type: Boolean, default: true },
          allowOwnerLateApproval: { type: Boolean, default: true },
          activatedAt: { type: Date, default: null },
          updatedAt: { type: Date, default: null },
          updatedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
        },
        { _id: false }
      ),
      required: false,
      default: undefined,
    },
    onboarding: {
      type: new Schema<IShopOnboardingState>(
        {
          currentStep: { type: Number, min: 1, max: 7, default: 1 },
          profileConfirmedAt: { type: Date, default: null },
          subscriptionReviewedAt: { type: Date, default: null },
          skippedSteps: { type: [String], default: [] },
          dismissedAt: { type: Date, default: null },
          completedAt: { type: Date, default: null },
          lastSavedAt: { type: Date, default: null },
        },
        { _id: false }
      ),
      required: false,
      default: undefined,
    },
    status: {
      type: String,
      enum: Object.values(SHOP_STATUS),
      default: SHOP_STATUS.ACTIVE,
      required: true,
    },
    activatedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

shopSchema.index({ status: 1, createdAt: -1 });
shopSchema.index({ mobile: 1 });
shopSchema.index({ email: 1 });

export const ShopModel =
  (mongoose.models.Shop as mongoose.Model<IShop>) ||
  mongoose.model<IShop>('Shop', shopSchema);
