import mongoose, { Schema, type Document, type Types } from 'mongoose';
import {
  DELIVERY_STOP_STATUS,
  FULFILMENT_MODES,
  PICKUP_STOP_STATUS,
  SUBSCRIPTION_DELIVERY_SHIFTS,
  type DeliveryStopStatus,
  type FulfilmentMode,
  type PickupStopStatus,
  type SubscriptionDeliveryShift,
} from '../constants/domain.ts';

export interface IDeliveryStop extends Document {
  _id: Types.ObjectId;
  shopId: Types.ObjectId;
  customerId: Types.ObjectId;
  deliveryDate: string; // YYYY-MM-DD (Asia/Kolkata)
  deliveryShift: SubscriptionDeliveryShift;
  fulfilmentMode: FulfilmentMode;
  hasMixedFulfilment?: boolean;
  pickupStatus?: PickupStopStatus | null;
  assignedEmployeeId?: Types.ObjectId | null;
  routeId?: Types.ObjectId | null;
  deliverySequence?: number | null;
  customerNameSnapshot: string;
  customerMobileSnapshot: string;
  deliveryAddressSnapshot: string;
  deliveryInstructionsSnapshot?: string | null;
  temporaryAssignmentId?: Types.ObjectId | null;
  originalAssignedEmployeeId?: Types.ObjectId | null;
  isTemporaryCoverage?: boolean;
  status: DeliveryStopStatus;
  version: number;
  generatedAt: Date;
  completedAt?: Date | null;
  completedBy?: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const deliveryStopSchema = new Schema<IDeliveryStop>(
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
    deliveryDate: {
      type: String,
      required: true,
      trim: true,
    },
    deliveryShift: {
      type: String,
      enum: Object.values(SUBSCRIPTION_DELIVERY_SHIFTS),
      required: true,
    },
    fulfilmentMode: {
      type: String,
      enum: Object.values(FULFILMENT_MODES),
      default: FULFILMENT_MODES.HOME_DELIVERY,
      required: true,
    },
    pickupStatus: {
      type: String,
      enum: [...Object.values(PICKUP_STOP_STATUS), null],
      default: null,
    },
    assignedEmployeeId: {
      type: Schema.Types.ObjectId,
      ref: 'EmployeeProfile',
      default: null,
    },
    routeId: {
      type: Schema.Types.ObjectId,
      ref: 'DeliveryRoute',
      default: null,
    },
    deliverySequence: {
      type: Number,
      default: null,
    },
    customerNameSnapshot: {
      type: String,
      required: true,
      trim: true,
    },
    customerMobileSnapshot: {
      type: String,
      required: true,
      trim: true,
    },
    deliveryAddressSnapshot: {
      type: String,
      required: true,
      trim: true,
    },
    deliveryInstructionsSnapshot: {
      type: String,
      default: null,
      trim: true,
    },
    temporaryAssignmentId: {
      type: Schema.Types.ObjectId,
      ref: 'TemporaryDeliveryAssignment',
      default: null,
    },
    originalAssignedEmployeeId: {
      type: Schema.Types.ObjectId,
      ref: 'EmployeeProfile',
      default: null,
    },
    isTemporaryCoverage: {
      type: Boolean,
      default: false,
    },
    hasMixedFulfilment: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: Object.values(DELIVERY_STOP_STATUS),
      default: DELIVERY_STOP_STATUS.PENDING,
      required: true,
    },
    version: {
      type: Number,
      required: true,
      default: 1,
      min: 1,
    },
    generatedAt: {
      type: Date,
      required: true,
      default: () => new Date(),
    },
    completedAt: {
      type: Date,
      default: null,
    },
    completedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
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

deliveryStopSchema.index(
  { shopId: 1, customerId: 1, deliveryDate: 1, deliveryShift: 1 },
  { unique: true }
);
deliveryStopSchema.index({ shopId: 1, deliveryDate: 1, deliveryShift: 1 });
deliveryStopSchema.index({
  shopId: 1,
  assignedEmployeeId: 1,
  deliveryDate: 1,
  deliveryShift: 1,
});
deliveryStopSchema.index({ shopId: 1, routeId: 1, deliveryDate: 1 });
deliveryStopSchema.index({ shopId: 1, status: 1, deliveryDate: 1 });
deliveryStopSchema.index({ shopId: 1, customerId: 1, deliveryDate: 1 });
deliveryStopSchema.index({ shopId: 1, deliveryDate: 1, temporaryAssignmentId: 1 });
deliveryStopSchema.index({
  shopId: 1,
  fulfilmentMode: 1,
  deliveryDate: 1,
  deliveryShift: 1,
});

export const DeliveryStopModel =
  (mongoose.models.DeliveryStop as mongoose.Model<IDeliveryStop>) ||
  mongoose.model<IDeliveryStop>('DeliveryStop', deliveryStopSchema);
