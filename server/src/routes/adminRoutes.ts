import { Router } from 'express';
import { USER_ROLES } from '../constants/domain.ts';
import {
  checkShopModuleObligationsHandler,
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
  quoteAdminSubscriptionHandler,
  resetShopOwnerAccess,
  updatePlan,
  updatePlatformSettings,
  updateShop,
  updateShopModuleEntitlementsHandler,
  updateShopStatus,
  updateShopSubscription,
  verifySubscriptionPaymentHandler,
} from '../controllers/adminController.ts';
import {
  handleGetNotificationPreferences,
  handleGetNotificationUnreadCount,
  handleListNotifications,
  handleMarkAllNotificationsRead,
  handleMarkNotificationRead,
  handleUpdateNotificationPreferences,
} from '../controllers/notificationController.ts';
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
  checkModuleObligationsSchema,
  createPlanSchema,
  createShopSchema,
  idParamSchema,
  markAllNotificationsReadSchema,
  notificationListQuerySchema,
  quoteAdminSubscriptionSchema,
  resetOwnerAccessSchema,
  shopIdParamSchema,
  shopListQuerySchema,
  updateNotificationPreferencesSchema,
  updatePlanSchema,
  updatePlatformSettingsSchema,
  updateShopAdminSchema,
  updateShopModuleEntitlementsSchema,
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
  '/shops/:id/modules/check-obligations',
  validateRequest({
    params: idParamSchema,
    body: checkModuleObligationsSchema,
  }),
  asyncHandler(checkShopModuleObligationsHandler)
);

adminRouter.patch(
  '/shops/:id/modules',
  validateRequest({
    params: idParamSchema,
    body: updateShopModuleEntitlementsSchema,
  }),
  asyncHandler(updateShopModuleEntitlementsHandler)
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

adminRouter.post(
  '/subscriptions/quote',
  validateRequest({ body: quoteAdminSubscriptionSchema }),
  asyncHandler(quoteAdminSubscriptionHandler)
);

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

// Phase 9.7.2: In-App Notification Foundation (no public create endpoint)
adminRouter.get(
  '/notifications',
  validateRequest({ query: notificationListQuerySchema }),
  asyncHandler(handleListNotifications)
);
adminRouter.get(
  '/notifications/unread-count',
  asyncHandler(handleGetNotificationUnreadCount)
);
adminRouter.post(
  '/notifications/read-all',
  validateRequest({ body: markAllNotificationsReadSchema }),
  asyncHandler(handleMarkAllNotificationsRead)
);
adminRouter.get(
  '/notifications/preferences',
  asyncHandler(handleGetNotificationPreferences)
);
adminRouter.patch(
  '/notifications/preferences',
  validateRequest({ body: updateNotificationPreferencesSchema }),
  asyncHandler(handleUpdateNotificationPreferences)
);
adminRouter.patch(
  '/notifications/:id/read',
  validateRequest({ params: idParamSchema }),
  asyncHandler(handleMarkNotificationRead)
);

