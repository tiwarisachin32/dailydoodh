import { Router } from 'express';
import { USER_ROLES } from '../constants/domain.ts';
import {
  createPlan,
  createShop,
  getAdminAnalytics,
  getAdminDashboard,
  getAdminHealthMonitoring,
  getAdminStorageMonitoring,
  getCounterIntegrityReport,
  getPlatformSettings,
  getShopDetail,
  listPlans,
  listShops,
  listSubscriptionPayments,
  listSubscriptions,
  resetShopOwnerAccess,
  updatePlan,
  updatePlatformSettings,
  updateShop,
  updateShopStatus,
  updateShopSubscription,
  verifySubscriptionPaymentHandler,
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
  adminAnalyticsQuerySchema,
  adminSaasPaymentsQuerySchema,
  adminStorageQuerySchema,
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
  verifySaasSubscriptionPaymentSchema,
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
  '/analytics',
  validateRequest({ query: adminAnalyticsQuerySchema }),
  asyncHandler(getAdminAnalytics)
);

adminRouter.get(
  '/analytics/storage',
  validateRequest({ query: adminStorageQuerySchema }),
  asyncHandler(getAdminStorageMonitoring)
);

adminRouter.get('/analytics/health', asyncHandler(getAdminHealthMonitoring));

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

adminRouter.get(
  '/subscription-payments',
  validateRequest({ query: adminSaasPaymentsQuerySchema }),
  asyncHandler(listSubscriptionPayments)
);

adminRouter.post(
  '/subscription-payments/:id/verify',
  validateRequest({
    params: idParamSchema,
    body: verifySaasSubscriptionPaymentSchema,
  }),
  asyncHandler(verifySubscriptionPaymentHandler)
);

adminRouter.get('/settings', asyncHandler(getPlatformSettings));

adminRouter.patch(
  '/settings',
  validateRequest({ body: updatePlatformSettingsSchema }),
  asyncHandler(updatePlatformSettings)
);

adminRouter.get('/counters/integrity', asyncHandler(getCounterIntegrityReport));
