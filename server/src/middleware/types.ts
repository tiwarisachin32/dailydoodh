import type { NextFunction, Request, Response } from 'express';
import type { Types } from 'mongoose';
import type { EmployeeResponsibilityMode } from '../constants/domain.ts';
import type { IEmployeePermissions } from '../models/EmployeeProfile.ts';
import type { IShop } from '../models/Shop.ts';
import type { IShopSubscription } from '../models/ShopSubscription.ts';
import type { IUser } from '../models/User.ts';
import type { DerivedSubscriptionState } from '../services/subscriptionService.ts';

export interface AuthContext {
  user: IUser;
  shop: IShop | null;
}

export interface EmployeeRequestContext {
  profileId: Types.ObjectId;
  shopId: Types.ObjectId;
  employeeCode: string;
  fullName: string;
  permissions: IEmployeePermissions;
  responsibility: EmployeeResponsibilityMode;
}

declare global {
  namespace Express {
    interface Request {
      auth?: AuthContext;
      tenantShopId?: string;
      subscriptionRecord?: IShopSubscription | null;
      subscriptionState?: DerivedSubscriptionState;
      employeeContext?: EmployeeRequestContext;
    }
  }
}

export type AsyncMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
) => Promise<void> | void;
