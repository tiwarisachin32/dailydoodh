import mongoose, { Schema, type Document, type Types } from 'mongoose';
import {
  EMPLOYEE_LEAVE_TYPES,
  EXCEPTION_APPLICABLE_SHIFTS,
  LEAVE_REPLACEMENT_STRATEGIES,
  OPERATIONAL_EXCEPTION_STATUS,
  type EmployeeLeaveType,
  type ExceptionApplicableShift,
  type LeaveReplacementStrategy,
  type OperationalExceptionStatus,
} from '../constants/domain.ts';

export interface IEmployeeLeave extends Document {
  _id: Types.ObjectId;
  shopId: Types.ObjectId;
  employeeId: Types.ObjectId;
  startDate: string; // YYYY-MM-DD (IST)
  endDateInclusive: string; // YYYY-MM-DD (IST)
  applicableShift: ExceptionApplicableShift;
  leaveType: EmployeeLeaveType;
  replacementStrategy: LeaveReplacementStrategy;
  reason: string;
  notes?: string | null;
  status: OperationalExceptionStatus;
  version: number;
  createdBy: Types.ObjectId;
  updatedBy: Types.ObjectId;
  approvedBy?: Types.ObjectId | null;
  approvedAt?: Date | null;
  cancelledBy?: Types.ObjectId | null;
  cancelledAt?: Date | null;
  cancellationReason?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const employeeLeaveSchema = new Schema<IEmployeeLeave>(
  {
    shopId: {
      type: Schema.Types.ObjectId,
      ref: 'Shop',
      required: true,
    },
    employeeId: {
      type: Schema.Types.ObjectId,
      ref: 'EmployeeProfile',
      required: true,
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
    leaveType: {
      type: String,
      enum: Object.values(EMPLOYEE_LEAVE_TYPES),
      required: true,
    },
    replacementStrategy: {
      type: String,
      enum: Object.values(LEAVE_REPLACEMENT_STRATEGIES),
      default: LEAVE_REPLACEMENT_STRATEGIES.UNASSIGNED,
      required: true,
    },
    reason: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 240,
    },
    notes: {
      type: String,
      default: null,
      trim: true,
      maxlength: 500,
    },
    status: {
      type: String,
      enum: Object.values(OPERATIONAL_EXCEPTION_STATUS),
      default: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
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
    approvedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    approvedAt: {
      type: Date,
      default: () => new Date(),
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

employeeLeaveSchema.index({ shopId: 1, employeeId: 1, startDate: 1 });
employeeLeaveSchema.index({
  shopId: 1,
  status: 1,
  startDate: 1,
  endDateInclusive: 1,
});

export const EmployeeLeaveModel =
  (mongoose.models.EmployeeLeave as mongoose.Model<IEmployeeLeave>) ||
  mongoose.model<IEmployeeLeave>('EmployeeLeave', employeeLeaveSchema);
