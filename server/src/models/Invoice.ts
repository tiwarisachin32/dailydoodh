import mongoose, { Schema, type Document, type Types } from 'mongoose';
import {
  DEFAULT_CURRENCY,
  INVOICE_STATUS,
  INVOICE_TYPES,
  type InvoiceStatus,
  type InvoiceType,
} from '../constants/domain.ts';

export interface IInvoiceCustomerSnapshot {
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
}

export interface IInvoiceShopSnapshot {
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
  bankPaymentInstructions?: string | null;
  invoiceFooterNote?: string | null;
  showPreviousBalanceOnInvoice?: boolean;
  showPaymentInstructionsOnInvoice?: boolean;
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
  brandingSnapshotVersion?: number;
  platformBrandingVersion?: number;
  platformTagline?: string | null;
}

export interface IInvoice extends Document {
  _id: Types.ObjectId;
  shopId: Types.ObjectId;
  customerId: Types.ObjectId;
  billingPeriodId: Types.ObjectId;
  billingMonth: string; // YYYY-MM
  invoiceNumber?: string | null;
  invoiceType: InvoiceType;
  invoiceStatus: InvoiceStatus;
  issueDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  periodStartDate: string; // YYYY-MM-DD
  periodEndDateExclusive: string; // YYYY-MM-DD
  customerSnapshot: IInvoiceCustomerSnapshot;
  shopSnapshot: IInvoiceShopSnapshot;
  currency: string;
  deliverySubtotalPaise: number;
  additionalChargePaise: number;
  discountPaise: number;
  invoiceTotalPaise: number;
  previousOutstandingSnapshotPaise: number;
  availableAdvanceSnapshotPaise: number;
  advanceAppliedPaiseAtIssue: number;
  deliveredCalendarDaysCount: number;
  deliveredVisitsCount: number;
  sourceDeliveryItemCount: number;
  homeDeliveryItemCount?: number;
  storePickupItemCount?: number;
  homeDeliverySubtotalPaise?: number;
  storePickupSubtotalPaise?: number;
  reissuedFromInvoiceId?: Types.ObjectId | null;
  supplementsInvoiceId?: Types.ObjectId | null;
  notes?: string | null;
  version: number;
  createdBy: Types.ObjectId;
  postedBy?: Types.ObjectId | null;
  postedAt?: Date | null;
  voidedBy?: Types.ObjectId | null;
  voidedAt?: Date | null;
  voidReason?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const invoiceSchema = new Schema<IInvoice>(
  {
    shopId: {
      type: Schema.Types.ObjectId,
      ref: 'Shop',
      required: true,
    },
    customerId: {
      type: Schema.Types.ObjectId,
      ref: 'Customer',
      required: true,
    },
    billingPeriodId: {
      type: Schema.Types.ObjectId,
      ref: 'BillingPeriod',
      required: true,
    },
    billingMonth: {
      type: String,
      required: true,
      trim: true,
    },
    invoiceNumber: {
      type: String,
      trim: true,
      uppercase: true,
      default: null,
    },
    invoiceType: {
      type: String,
      enum: Object.values(INVOICE_TYPES),
      default: INVOICE_TYPES.REGULAR_MONTHLY,
      required: true,
    },
    invoiceStatus: {
      type: String,
      enum: Object.values(INVOICE_STATUS),
      default: INVOICE_STATUS.POSTED,
      required: true,
    },
    issueDate: {
      type: String,
      required: true,
      trim: true,
    },
    dueDate: {
      type: String,
      required: true,
      trim: true,
    },
    periodStartDate: {
      type: String,
      required: true,
      trim: true,
    },
    periodEndDateExclusive: {
      type: String,
      required: true,
      trim: true,
    },
    customerSnapshot: {
      type: Schema.Types.Mixed,
      required: true,
    },
    shopSnapshot: {
      type: Schema.Types.Mixed,
      required: true,
    },
    currency: {
      type: String,
      default: DEFAULT_CURRENCY,
      uppercase: true,
      trim: true,
      required: true,
    },
    deliverySubtotalPaise: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'deliverySubtotalPaise must be an integer.',
      },
    },
    additionalChargePaise: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'additionalChargePaise must be an integer.',
      },
    },
    discountPaise: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'discountPaise must be an integer.',
      },
    },
    invoiceTotalPaise: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'invoiceTotalPaise must be an integer.',
      },
    },
    previousOutstandingSnapshotPaise: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'previousOutstandingSnapshotPaise must be an integer.',
      },
    },
    availableAdvanceSnapshotPaise: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'availableAdvanceSnapshotPaise must be an integer.',
      },
    },
    advanceAppliedPaiseAtIssue: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'advanceAppliedPaiseAtIssue must be an integer.',
      },
    },
    deliveredCalendarDaysCount: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    deliveredVisitsCount: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    sourceDeliveryItemCount: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    homeDeliveryItemCount: {
      type: Number,
      default: undefined,
      min: 0,
    },
    storePickupItemCount: {
      type: Number,
      default: undefined,
      min: 0,
    },
    homeDeliverySubtotalPaise: {
      type: Number,
      default: undefined,
      min: 0,
      validate: {
        validator: (v: unknown) => v === undefined || Number.isInteger(v),
        message: 'homeDeliverySubtotalPaise must be an integer.',
      },
    },
    storePickupSubtotalPaise: {
      type: Number,
      default: undefined,
      min: 0,
      validate: {
        validator: (v: unknown) => v === undefined || Number.isInteger(v),
        message: 'storePickupSubtotalPaise must be an integer.',
      },
    },
    reissuedFromInvoiceId: {
      type: Schema.Types.ObjectId,
      ref: 'Invoice',
      default: null,
    },
    supplementsInvoiceId: {
      type: Schema.Types.ObjectId,
      ref: 'Invoice',
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 400,
      default: null,
    },
    version: {
      type: Number,
      required: true,
      default: 1,
      min: 1,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    postedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    postedAt: {
      type: Date,
      default: null,
    },
    voidedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    voidedAt: {
      type: Date,
      default: null,
    },
    voidReason: {
      type: String,
      trim: true,
      maxlength: 300,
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

invoiceSchema.index(
  { shopId: 1, invoiceNumber: 1 },
  {
    unique: true,
    partialFilterExpression: { invoiceNumber: { $type: 'string' } },
  }
);
invoiceSchema.index(
  { shopId: 1, customerId: 1, billingMonth: 1 },
  {
    unique: true,
    partialFilterExpression: {
      invoiceType: INVOICE_TYPES.REGULAR_MONTHLY,
      invoiceStatus: INVOICE_STATUS.POSTED,
    },
  }
);
invoiceSchema.index({ shopId: 1, billingMonth: 1, invoiceStatus: 1 });
invoiceSchema.index({ shopId: 1, customerId: 1, issueDate: -1 });
invoiceSchema.index({ shopId: 1, invoiceStatus: 1, dueDate: 1 });

export const InvoiceModel =
  (mongoose.models.Invoice as mongoose.Model<IInvoice>) ||
  mongoose.model<IInvoice>('Invoice', invoiceSchema);
