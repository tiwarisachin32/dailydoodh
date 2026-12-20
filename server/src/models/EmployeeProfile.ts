import mongoose, { Schema, type Document, type Types } from 'mongoose';
import {
  DELIVERY_SHIFTS,
  EMPLOYEE_DEFAULT_PERMISSIONS,
  EMPLOYEE_PROFILE_STATUS,
  type DeliveryShift,
  type EmployeeProfileStatus,
} from '../constants/domain.ts';

export interface IEmployeePermissions {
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

export interface IEmployeeProfile extends Document {
  _id: Types.ObjectId;
  shopId: Types.ObjectId;
  userId: Types.ObjectId;
  employeeCode: string;
  fullName: string;
  mobile: string;
  email?: string | null;
  whatsappNumber?: string | null;
  address?: string | null;
  locality?: string | null;
  joiningDate: string; // YYYY-MM-DD (IST)
  employmentEndDate?: string | null;
  preferredShift: DeliveryShift;
  assignedRouteIds: Types.ObjectId[];
  permissions: IEmployeePermissions;
  notes?: string | null;
  status: EmployeeProfileStatus;
  deactivatedAt?: Date | null;
  deactivatedBy?: Types.ObjectId | null;
  deactivationReason?: string | null;
  reactivatedAt?: Date | null;
  leaveLockVersion?: number;
  createdAt: Date;
  updatedAt: Date;
}

const permissionsSchema = new Schema<IEmployeePermissions>(
  {
    canHandleHomeDelivery: {
      type: Boolean,
      default: EMPLOYEE_DEFAULT_PERMISSIONS.canHandleHomeDelivery,
    },
    canViewAssignedCustomers: {
      type: Boolean,
      default: EMPLOYEE_DEFAULT_PERMISSIONS.canViewAssignedCustomers,
    },
    canMarkDelivery: {
      type: Boolean,
      default: EMPLOYEE_DEFAULT_PERMISSIONS.canMarkDelivery,
    },
    canUpdateDeliveredQuantity: {
      type: Boolean,
      default: EMPLOYEE_DEFAULT_PERMISSIONS.canUpdateDeliveredQuantity,
    },
    canRecordCustomerCancellation: {
      type: Boolean,
      default: EMPLOYEE_DEFAULT_PERMISSIONS.canRecordCustomerCancellation,
    },
    canCollectPayment: {
      type: Boolean,
      default: EMPLOYEE_DEFAULT_PERMISSIONS.canCollectPayment,
    },
    canViewAssignedCustomerBalance: {
      type: Boolean,
      default: EMPLOYEE_DEFAULT_PERMISSIONS.canViewAssignedCustomerBalance,
    },
    canAddExtraDeliveryItems: {
      type: Boolean,
      default: EMPLOYEE_DEFAULT_PERMISSIONS.canAddExtraDeliveryItems,
    },
    canUndoOwnDelivery: {
      type: Boolean,
      default: EMPLOYEE_DEFAULT_PERMISSIONS.canUndoOwnDelivery,
    },
    canBulkMarkDelivery: {
      type: Boolean,
      default: EMPLOYEE_DEFAULT_PERMISSIONS.canBulkMarkDelivery,
    },
    canHandleStorePickup: {
      type: Boolean,
      default: EMPLOYEE_DEFAULT_PERMISSIONS.canHandleStorePickup,
    },
    canViewPickupQueue: {
      type: Boolean,
      default: EMPLOYEE_DEFAULT_PERMISSIONS.canViewPickupQueue,
    },
    canConfirmStorePickup: {
      type: Boolean,
      default: EMPLOYEE_DEFAULT_PERMISSIONS.canConfirmStorePickup,
    },
    canAdjustPickupQuantity: {
      type: Boolean,
      default: EMPLOYEE_DEFAULT_PERMISSIONS.canAdjustPickupQuantity,
    },
    canAddExtraPickupItems: {
      type: Boolean,
      default: EMPLOYEE_DEFAULT_PERMISSIONS.canAddExtraPickupItems,
    },
    canMarkPickupNotCollected: {
      type: Boolean,
      default: EMPLOYEE_DEFAULT_PERMISSIONS.canMarkPickupNotCollected,
    },
    canHandlePosSales: {
      type: Boolean,
      default: EMPLOYEE_DEFAULT_PERMISSIONS.canHandlePosSales,
    },
    canViewPosCatalog: {
      type: Boolean,
      default: EMPLOYEE_DEFAULT_PERMISSIONS.canViewPosCatalog,
    },
    canCreatePosSale: {
      type: Boolean,
      default: EMPLOYEE_DEFAULT_PERMISSIONS.canCreatePosSale,
    },
    canApplyPosDiscount: {
      type: Boolean,
      default: EMPLOYEE_DEFAULT_PERMISSIONS.canApplyPosDiscount,
    },
    canCancelPosSale: {
      type: Boolean,
      default: EMPLOYEE_DEFAULT_PERMISSIONS.canCancelPosSale,
    },
    canRefundPosSale: {
      type: Boolean,
      default: EMPLOYEE_DEFAULT_PERMISSIONS.canRefundPosSale,
    },
    canAccessPosReceipts: {
      type: Boolean,
      default: EMPLOYEE_DEFAULT_PERMISSIONS.canAccessPosReceipts,
    },
  },
  { _id: false }
);

const employeeProfileSchema = new Schema<IEmployeeProfile>(
  {
    shopId: {
      type: Schema.Types.ObjectId,
      ref: 'Shop',
      required: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    employeeCode: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },
    fullName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    mobile: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: false,
      lowercase: true,
      trim: true,
      default: null,
    },
    whatsappNumber: {
      type: String,
      required: false,
      trim: true,
      default: null,
    },
    address: {
      type: String,
      required: false,
      trim: true,
      maxlength: 300,
      default: null,
    },
    locality: {
      type: String,
      required: false,
      trim: true,
      maxlength: 120,
      default: null,
    },
    joiningDate: {
      type: String,
      required: true,
      trim: true,
    },
    employmentEndDate: {
      type: String,
      required: false,
      trim: true,
      default: null,
    },
    preferredShift: {
      type: String,
      enum: Object.values(DELIVERY_SHIFTS),
      default: DELIVERY_SHIFTS.MORNING,
      required: true,
    },
    assignedRouteIds: {
      type: [Schema.Types.ObjectId],
      ref: 'DeliveryRoute',
      default: [],
    },
    permissions: {
      type: permissionsSchema,
      default: () => ({ ...EMPLOYEE_DEFAULT_PERMISSIONS }),
    },
    notes: {
      type: String,
      required: false,
      trim: true,
      maxlength: 500,
      default: null,
    },
    status: {
      type: String,
      enum: Object.values(EMPLOYEE_PROFILE_STATUS),
      default: EMPLOYEE_PROFILE_STATUS.ACTIVE,
      required: true,
    },
    deactivatedAt: {
      type: Date,
      default: null,
    },
    deactivatedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    deactivationReason: {
      type: String,
      trim: true,
      maxlength: 240,
      default: null,
    },
    reactivatedAt: {
      type: Date,
      default: null,
    },
    leaveLockVersion: {
      type: Number,
      default: 0,
      min: 0,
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

employeeProfileSchema.index({ shopId: 1, employeeCode: 1 }, { unique: true });
employeeProfileSchema.index({ userId: 1 }, { unique: true });
employeeProfileSchema.index({ shopId: 1, status: 1 });

export const EmployeeProfileModel =
  (mongoose.models.EmployeeProfile as mongoose.Model<IEmployeeProfile>) ||
  mongoose.model<IEmployeeProfile>('EmployeeProfile', employeeProfileSchema);
