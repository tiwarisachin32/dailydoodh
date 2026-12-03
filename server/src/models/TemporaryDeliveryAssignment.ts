import mongoose, { Schema, type Document, type Types } from 'mongoose';
import {
  EXCEPTION_APPLICABLE_SHIFTS,
  TEMPORARY_ASSIGNMENT_SCOPES,
  TEMPORARY_ASSIGNMENT_STATUS,
  type ExceptionApplicableShift,
  type TemporaryAssignmentScope,
  type TemporaryAssignmentStatus,
} from '../constants/domain.ts';

export interface ITemporaryDeliveryAssignment extends Document {
  _id: Types.ObjectId;
  shopId: Types.ObjectId;
  employeeLeaveId?: Types.ObjectId | null;
  originalEmployeeId: Types.ObjectId;
  replacementEmployeeId?: Types.ObjectId | null; // null represents explicit UNASSIGNED coverage
  customerId?: Types.ObjectId | null;
  routeId?: Types.ObjectId | null;
  startDate: string; // YYYY-MM-DD (IST)
  endDateInclusive: string; // YYYY-MM-DD (IST)
  applicableShift: ExceptionApplicableShift;
  assignmentScope: TemporaryAssignmentScope;
  reason: string;
  status: TemporaryAssignmentStatus;
  version: number;
  createdBy: Types.ObjectId;
  updatedBy: Types.ObjectId;
  cancelledBy?: Types.ObjectId | null;
  cancelledAt?: Date | null;
  cancellationReason?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const temporaryDeliveryAssignmentSchema =
  new Schema<ITemporaryDeliveryAssignment>(
    {
      shopId: {
        type: Schema.Types.ObjectId,
        ref: 'Shop',
        required: true,
      },
      employeeLeaveId: {
        type: Schema.Types.ObjectId,
        ref: 'EmployeeLeave',
        default: null,
      },
      originalEmployeeId: {
        type: Schema.Types.ObjectId,
        ref: 'EmployeeProfile',
        required: true,
      },
      replacementEmployeeId: {
        type: Schema.Types.ObjectId,
        ref: 'EmployeeProfile',
        default: null,
      },
      customerId: {
        type: Schema.Types.ObjectId,
        ref: 'Customer',
        default: null,
      },
      routeId: {
        type: Schema.Types.ObjectId,
        ref: 'DeliveryRoute',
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
      assignmentScope: {
        type: String,
        enum: Object.values(TEMPORARY_ASSIGNMENT_SCOPES),
        required: true,
      },
      reason: {
        type: String,
        required: true,
        trim: true,
        minlength: 2,
        maxlength: 240,
      },
      status: {
        type: String,
        enum: Object.values(TEMPORARY_ASSIGNMENT_STATUS),
        default: TEMPORARY_ASSIGNMENT_STATUS.ACTIVE,
        required: true,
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
      updatedBy: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true,
      },
      cancelledBy: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        default: null,
      },
      cancelledAt: {
        type: Date,
        default: null,
      },
      cancellationReason: {
        type: String,
        default: null,
        trim: true,
        maxlength: 240,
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

temporaryDeliveryAssignmentSchema.index({ shopId: 1, employeeLeaveId: 1 });
temporaryDeliveryAssignmentSchema.index({
  shopId: 1,
  originalEmployeeId: 1,
  startDate: 1,
});
temporaryDeliveryAssignmentSchema.index({
  shopId: 1,
  replacementEmployeeId: 1,
  startDate: 1,
});
temporaryDeliveryAssignmentSchema.index({
  shopId: 1,
  customerId: 1,
  startDate: 1,
});

export const TemporaryDeliveryAssignmentModel =
  (mongoose.models
    .TemporaryDeliveryAssignment as mongoose.Model<ITemporaryDeliveryAssignment>) ||
  mongoose.model<ITemporaryDeliveryAssignment>(
    'TemporaryDeliveryAssignment',
    temporaryDeliveryAssignmentSchema
  );
