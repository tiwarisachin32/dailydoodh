import { Router } from 'express';
import { USER_ROLES } from '../constants/domain.ts';
import {
  createPlan,
  createShop,
  getAdminDashboard,
  getCounterIntegrityReport,
  getPlatformSettings,
  getShopDetail,
  listPlans,
  listShops,
  listSubscriptions,
  resetShopOwnerAccess,
  updatePlan,
  updatePlatformSettings,
  updateShop,
  updateShopStatus,
  updateShopSubscription,
} from '../controllers/adminController.ts';
import {
  authenticate,
  requirePasswordChanged,
  requireRoles,
} from '../middleware/auth.ts';
import { requireDatabase } from '../middleware/dbReady.ts';
import { validateRequest } from '../middleware/validate.ts';
import { asyncHandler } from '../utils/asyncHandler.ts';
import {
  createPlanSchema,
  createShopSchema,
  idParamSchema,
  resetOwnerAccessSchema,
  shopIdParamSchema,
  shopListQuerySchema,
  updatePlanSchema,
  updatePlatformSettingsSchema,
  updateShopAdminSchema,
  updateShopStatusSchema,
  updateSubscriptionAdminSchema,
} from '../validators/schemas.ts';

export const adminRouter = Router();

adminRouter.use(
  requireDatabase,
  authenticate,
  requirePasswordChanged,
  requireRoles(USER_ROLES.SUPER_ADMIN)
);

adminRouter.get('/dashboard', asyncHandler(getAdminDashboard));

adminRouter.get(
  '/shops',
  validateRequest({ query: shopListQuerySchema }),
  asyncHandler(listShops)
);

adminRouter.post(
  '/shops',
  validateRequest({ body: createShopSchema }),
  asyncHandler(createShop)
);

adminRouter.get(
  '/shops/:id',
  validateRequest({ params: idParamSchema }),
  asyncHandler(getShopDetail)
);

adminRouter.patch(
  '/shops/:id',
  validateRequest({ params: idParamSchema, body: updateShopAdminSchema }),
  asyncHandler(updateShop)
);

adminRouter.patch(
  '/shops/:id/status',
  validateRequest({ params: idParamSchema, body: updateShopStatusSchema }),
  asyncHandler(updateShopStatus)
);

adminRouter.post(
  '/shops/:id/reset-owner-access',
  validateRequest({ params: idParamSchema, body: resetOwnerAccessSchema }),
  asyncHandler(resetShopOwnerAccess)
);

adminRouter.get('/plans', asyncHandler(listPlans));

adminRouter.post(
  '/plans',
  validateRequest({ body: createPlanSchema }),
  asyncHandler(createPlan)
);

adminRouter.patch(
  '/plans/:id',
  validateRequest({ params: idParamSchema, body: updatePlanSchema }),
  asyncHandler(updatePlan)
);

adminRouter.get('/subscriptions', asyncHandler(listSubscriptions));

adminRouter.patch(
  '/subscriptions/:shopId',
  validateRequest({
    params: shopIdParamSchema,
    body: updateSubscriptionAdminSchema,
  }),
  asyncHandler(updateShopSubscription)
);

adminRouter.get('/settings', asyncHandler(getPlatformSettings));

adminRouter.patch(
  '/settings',
  validateRequest({ body: updatePlatformSettingsSchema }),
  asyncHandler(updatePlatformSettings)
);

adminRouter.get('/counters/integrity', asyncHandler(getCounterIntegrityReport));
