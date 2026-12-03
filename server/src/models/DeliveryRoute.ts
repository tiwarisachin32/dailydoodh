import mongoose, { Schema, type Document, type Types } from 'mongoose';
import { ROUTE_STATUS, type RouteStatus } from '../constants/domain.ts';

export interface IDeliveryRoute extends Document {
  _id: Types.ObjectId;
  shopId: Types.ObjectId;
  routeCode: string;
  routeName: string;
  locality: string;
  description?: string | null;
  assignedEmployeeId?: Types.ObjectId | null;
  status: RouteStatus;
  createdAt: Date;
  updatedAt: Date;
}

const deliveryRouteSchema = new Schema<IDeliveryRoute>(
  {
    shopId: {
      type: Schema.Types.ObjectId,
      ref: 'Shop',
      required: true,
    },
    routeCode: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },
    routeName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    locality: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 120,
    },
    description: {
      type: String,
      required: false,
      trim: true,
      maxlength: 300,
      default: null,
    },
    assignedEmployeeId: {
      type: Schema.Types.ObjectId,
      ref: 'EmployeeProfile',
      default: null,
    },
    status: {
      type: String,
      enum: Object.values(ROUTE_STATUS),
      default: ROUTE_STATUS.ACTIVE,
      required: true,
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

deliveryRouteSchema.index({ shopId: 1, routeCode: 1 }, { unique: true });
deliveryRouteSchema.index({ shopId: 1, status: 1 });

export const DeliveryRouteModel =
  (mongoose.models.DeliveryRoute as mongoose.Model<IDeliveryRoute>) ||
  mongoose.model<IDeliveryRoute>('DeliveryRoute', deliveryRouteSchema);
