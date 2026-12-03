import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface ICustomerAssignmentHistory extends Document {
  _id: Types.ObjectId;
  shopId: Types.ObjectId;
  customerId: Types.ObjectId;
  previousEmployeeId?: Types.ObjectId | null;
  newEmployeeId?: Types.ObjectId | null;
  previousRouteId?: Types.ObjectId | null;
  newRouteId?: Types.ObjectId | null;
  reason?: string | null;
  effectiveDate: string; // YYYY-MM-DD (IST)
  changedBy: Types.ObjectId;
  createdAt: Date;
}

const customerAssignmentHistorySchema = new Schema<ICustomerAssignmentHistory>(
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
    previousEmployeeId: {
      type: Schema.Types.ObjectId,
      ref: 'EmployeeProfile',
      default: null,
    },
    newEmployeeId: {
      type: Schema.Types.ObjectId,
      ref: 'EmployeeProfile',
      default: null,
    },
    previousRouteId: {
      type: Schema.Types.ObjectId,
      ref: 'DeliveryRoute',
      default: null,
    },
    newRouteId: {
      type: Schema.Types.ObjectId,
      ref: 'DeliveryRoute',
      default: null,
    },
    reason: {
      type: String,
      trim: true,
      maxlength: 240,
      default: null,
    },
    effectiveDate: {
      type: String,
      required: true,
      trim: true,
    },
    changedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

customerAssignmentHistorySchema.index({ shopId: 1, customerId: 1, createdAt: -1 });
customerAssignmentHistorySchema.index({
  shopId: 1,
  newEmployeeId: 1,
  createdAt: -1,
});
customerAssignmentHistorySchema.index({
  shopId: 1,
  previousEmployeeId: 1,
  createdAt: -1,
});

export const CustomerAssignmentHistoryModel =
  (mongoose.models
    .CustomerAssignmentHistory as mongoose.Model<ICustomerAssignmentHistory>) ||
  mongoose.model<ICustomerAssignmentHistory>(
    'CustomerAssignmentHistory',
    customerAssignmentHistorySchema
  );
