import mongoose, { Schema, type Document, type Types } from 'mongoose';
import {
  CUSTOMER_MILK_REQUEST_STATUS,
  CUSTOMER_MILK_REQUEST_TYPES,
  CUSTOMER_REQUEST_APPROVAL_SOURCES,
  CUSTOMER_REQUEST_POLICY_RULE_KEYS,
  CUSTOMER_SUBSCRIPTION_STATUS,
  EXCEPTION_APPLICABLE_SHIFTS,
  SUBSCRIPTION_DELIVERY_SHIFTS,
  SUBSCRIPTION_FREQUENCIES,
  WEEKDAYS,
  type CustomerMilkRequestStatus,
  type CustomerMilkRequestType,
  type CustomerRequestApprovalSource,
  type CustomerRequestPolicyRuleKey,
  type CustomerSubscriptionStatus,
  type ExceptionApplicableShift,
  type SubscriptionDeliveryShift,
  type SubscriptionFrequency,
  type WeekdayName,
} from '../constants/domain.ts';

export interface ICustomerRequestedSubscriptionChanges {
  quantityBase?: number | null;
  deliveryShift?: SubscriptionDeliveryShift | null;
  frequency?: SubscriptionFrequency | null;
  selectedWeekdays?: WeekdayName[];
  intervalDays?: number | null;
  status?: CustomerSubscriptionStatus | null;
}

export interface ICustomerMilkRequest extends Document {
  _id: Types.ObjectId;
  shopId: Types.ObjectId;
  customerId: Types.ObjectId;
  requestCode: string;
  requestType: CustomerMilkRequestType;
  status: CustomerMilkRequestStatus;
  customerSubscriptionId?: Types.ObjectId | null;
  productId?: Types.ObjectId | null;
  productNameSnapshot?: string | null;
  targetExceptionId?: Types.ObjectId | null;
  startDate: string; // YYYY-MM-DD (IST)
  endDateInclusive: string; // YYYY-MM-DD (IST)
  applicableShift: ExceptionApplicableShift;
  currentQuantityBase?: number | null;
  requestedQuantityBase?: number | null;
  extraQuantityBase?: number | null;
  requestedSubscriptionChanges?: ICustomerRequestedSubscriptionChanges | null;
  estimatedUnitPricePaise?: number | null;
  estimatedPricingQuantityBase?: number | null;
  estimatedAmountPaise?: number | null;
  estimatedDeltaAmountPaise?: number | null;
  reason?: string | null;
  idempotencyKey?: string | null;
  createdByRole: 'CUSTOMER';
  submittedAt: Date;
  cancelledAt?: Date | null;
  cancelledByRole?: 'CUSTOMER' | 'SHOP_OWNER' | null;
  reviewedAt?: Date | null;
  reviewedBy?: Types.ObjectId | null;
  rejectionReason?: string | null;
  approvalSource?: CustomerRequestApprovalSource | null;
  policyRuleKey?: CustomerRequestPolicyRuleKey | null;
  cutoffEvaluatedAt?: Date | null;
  cutoffDeadlineAt?: Date | null;
  isLateRequest?: boolean;
  ownerOverrideLate?: boolean;
  appliedEntityType?: 'CustomerDeliveryException' | 'CustomerSubscription' | null;
  appliedEntityId?: Types.ObjectId | null;
  applicationError?: string | null;
  lastApplicationAttemptAt?: Date | null;
  applicationAttempts?: number;
  appliedAt?: Date | null;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

const requestedSubscriptionChangesSchema =
  new Schema<ICustomerRequestedSubscriptionChanges>(
    {
      quantityBase: {
        type: Number,
        default: null,
        min: 1,
        validate: {
          validator: (v: unknown) =>
            v === null || v === undefined || Number.isInteger(v),
          message: 'quantityBase must be a positive integer.',
        },
      },
      deliveryShift: {
        type: String,
        enum: [...Object.values(SUBSCRIPTION_DELIVERY_SHIFTS), null],
        default: null,
      },
      frequency: {
        type: String,
        enum: [...Object.values(SUBSCRIPTION_FREQUENCIES), null],
        default: null,
      },
      selectedWeekdays: {
        type: [String],
        enum: [...WEEKDAYS],
        default: [],
      },
      intervalDays: {
        type: Number,
        default: null,
        min: 1,
        max: 365,
      },
      status: {
        type: String,
        enum: [...Object.values(CUSTOMER_SUBSCRIPTION_STATUS), null],
        default: null,
      },
    },
    { _id: false }
  );

const customerMilkRequestSchema = new Schema<ICustomerMilkRequest>(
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
    requestCode: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },
    requestType: {
      type: String,
      enum: Object.values(CUSTOMER_MILK_REQUEST_TYPES),
      required: true,
    },
    status: {
      type: String,
      enum: Object.values(CUSTOMER_MILK_REQUEST_STATUS),
      default: CUSTOMER_MILK_REQUEST_STATUS.PENDING,
      required: true,
    },
    customerSubscriptionId: {
      type: Schema.Types.ObjectId,
      ref: 'CustomerSubscription',
      default: null,
    },
    productId: {
      type: Schema.Types.ObjectId,
      ref: 'Product',
      default: null,
    },
    productNameSnapshot: {
      type: String,
      default: null,
      trim: true,
      maxlength: 120,
    },
    targetExceptionId: {
      type: Schema.Types.ObjectId,
      ref: 'CustomerDeliveryException',
      default: null,
    },
    startDate: {
      type: String,
      required: true,
      trim: true,
    },
    endDateInclusive: {
      type: String,
      required: true,
      trim: true,
    },
    applicableShift: {
      type: String,
      enum: Object.values(EXCEPTION_APPLICABLE_SHIFTS),
      default: EXCEPTION_APPLICABLE_SHIFTS.ALL_SHIFTS,
      required: true,
    },
    currentQuantityBase: {
      type: Number,
      default: null,
      min: 0,
    },
    requestedQuantityBase: {
      type: Number,
      default: null,
      min: 1,
    },
    extraQuantityBase: {
      type: Number,
      default: null,
      min: 1,
    },
    requestedSubscriptionChanges: {
      type: requestedSubscriptionChangesSchema,
      default: null,
    },
    estimatedUnitPricePaise: {
      type: Number,
      default: null,
      min: 0,
    },
    estimatedPricingQuantityBase: {
      type: Number,
      default: null,
      min: 1,
    },
    estimatedAmountPaise: {
      type: Number,
      default: null,
      min: 0,
    },
    estimatedDeltaAmountPaise: {
      type: Number,
      default: null,
    },
    reason: {
      type: String,
      default: null,
      trim: true,
      maxlength: 240,
    },
    idempotencyKey: {
      type: String,
      default: undefined,
      trim: true,
      maxlength: 120,
    },
    createdByRole: {
      type: String,
      enum: ['CUSTOMER'],
      default: 'CUSTOMER',
      required: true,
    },
    submittedAt: {
      type: Date,
      default: () => new Date(),
      required: true,
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
    cancelledByRole: {
      type: String,
      enum: ['CUSTOMER', 'SHOP_OWNER', null],
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    reviewedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    rejectionReason: {
      type: String,
      default: null,
      trim: true,
      maxlength: 240,
    },
    approvalSource: {
      type: String,
      enum: [...Object.values(CUSTOMER_REQUEST_APPROVAL_SOURCES), null],
      default: null,
    },
    policyRuleKey: {
      type: String,
      enum: [...Object.values(CUSTOMER_REQUEST_POLICY_RULE_KEYS), null],
      default: null,
    },
    cutoffEvaluatedAt: {
      type: Date,
      default: null,
    },
    cutoffDeadlineAt: {
      type: Date,
      default: null,
    },
    isLateRequest: {
      type: Boolean,
      default: false,
    },
    ownerOverrideLate: {
      type: Boolean,
      default: false,
    },
    appliedEntityType: {
      type: String,
      enum: ['CustomerDeliveryException', 'CustomerSubscription', null],
      default: null,
    },
    appliedEntityId: {
      type: Schema.Types.ObjectId,
      default: null,
    },
    applicationError: {
      type: String,
      default: null,
      trim: true,
      maxlength: 300,
    },
    lastApplicationAttemptAt: {
      type: Date,
      default: null,
    },
    applicationAttempts: {
      type: Number,
      default: 0,
      min: 0,
    },
    appliedAt: {
      type: Date,
      default: null,
    },
    version: {
      type: Number,
      required: true,
      default: 1,
      min: 1,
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

customerMilkRequestSchema.index(
  { shopId: 1, requestCode: 1 },
  { unique: true }
);
customerMilkRequestSchema.index({
  shopId: 1,
  customerId: 1,
  status: 1,
  startDate: 1,
});
customerMilkRequestSchema.index({
  shopId: 1,
  customerId: 1,
  createdAt: -1,
});
customerMilkRequestSchema.index({
  shopId: 1,
  status: 1,
  submittedAt: -1,
});
customerMilkRequestSchema.index(
  { shopId: 1, customerId: 1, idempotencyKey: 1 },
  {
    unique: true,
    partialFilterExpression: {
      idempotencyKey: { $type: 'string' },
    },
  }
);

export const CustomerMilkRequestModel =
  (mongoose.models
    .CustomerMilkRequest as mongoose.Model<ICustomerMilkRequest>) ||
  mongoose.model<ICustomerMilkRequest>(
    'CustomerMilkRequest',
    customerMilkRequestSchema
  );
