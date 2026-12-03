import type { NextFunction, Request, Response } from 'express';
import type { IShop } from '../models/Shop.ts';
import type { IShopSubscription } from '../models/ShopSubscription.ts';
import type { IUser } from '../models/User.ts';
import type { DerivedSubscriptionState } from '../services/subscriptionService.ts';

export interface AuthContext {
  user: IUser;
  shop: IShop | null;
}

declare global {
  namespace Express {
    interface Request {
      auth?: AuthContext;
      tenantShopId?: string;
      subscriptionRecord?: IShopSubscription | null;
      subscriptionState?: DerivedSubscriptionState;
    }
  }
}

export type AsyncMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
) => Promise<void> | void;
