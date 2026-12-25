import { Router } from 'express';
import { USER_ROLES } from '../constants/domain.ts';
import {
  handleEmployeeAddExtraItem,
  handleEmployeeBulkComplete,
  handleEmployeeCancelItem,
  handleEmployeeCompleteItem,
  handleEmployeeCompleteStop,
  handleEmployeeNotDeliveredItem,
  handleEmployeePrepareToday,
  handleEmployeeUndoItem,
  handleGetEmployeeDeliveryDetail,
  handleGetEmployeeDeliverySummary,
  handleListEmployeeDeliveries,
  handleListEmployeeProductOptions,
} from '../controllers/deliveryController.ts';
import {
  getEmployeeAssignedCustomerDetail,
  getEmployeeCustomerSubscriptions,
  getEmployeeDailyRequirements,
  getEmployeeDashboard,
  getEmployeeOwnLeavesHandler,
  getEmployeePickupCapabilitiesHandler,
  getEmployeeProfile,
  getEmployeeTemporaryAssignmentsHandler,
  listEmployeeAssignedCustomers,
} from '../controllers/employeeController.ts';
import {
  handleEmployeeAddExtraPickupItem,
  handleEmployeeConfirmPickupItem,
  handleEmployeeGetPickupItemHistory,
  handleEmployeeListPickups,
  handleEmployeeMarkPickupNotCollected,
  handleEmployeePrepareTodayPickups,
  handleEmployeeUndoPickupItem,
} from '../controllers/pickupController.ts';
import {
  handleGetEmployeePosCatalog,
  handleGetEmployeePosFoundation,
  handlePreviewEmployeePosBilling,
  handleSearchEmployeePosCustomers,
} from '../controllers/posController.ts';
import {
  handleEmployeeCollectPayment,
  handleEmployeeGetCustomerBalance,
  handleEmployeeListOwnCollectedPayments,
} from '../controllers/employeeFinanceController.ts';
import {
  handleGetNotificationPreferences,
  handleGetNotificationUnreadCount,
  handleListNotificationDevices,
  handleListNotifications,
  handleMarkAllNotificationsRead,
  handleMarkNotificationRead,
  handleRegisterNotificationDevice,
  handleRevokeNotificationDevice,
  handleUpdateNotificationPreferences,
} from '../controllers/notificationController.ts';
import {
  authenticate,
  requirePasswordChanged,
  requireRoles,
} from '../middleware/auth.ts';
import { requireDatabase } from '../middleware/dbReady.ts';
import {
  requireHomeDeliveryAccess,
  requirePosSalesAccess,
  requireStorePickupAccess,
} from '../middleware/employeePermissions.ts';
import {
  attachSubscriptionState,
  requireWritableSubscription,
} from '../middleware/subscription.ts';
import { requireTenantScope } from '../middleware/tenant.ts';
import { validateRequest } from '../middleware/validate.ts';
import { asyncHandler } from '../utils/asyncHandler.ts';
import {
  addExtraDeliveryItemSchema,
  addExtraPickupItemSchema,
  bulkCompleteDeliveriesSchema,
  cancelDeliveryItemSchema,
  completeDeliveryItemSchema,
  completeDeliveryStopSchema,
  confirmPickupItemSchema,
  dailyRequirementsQuerySchema,
  employeeCollectPaymentSchema,
  employeeCustomerListQuerySchema,
  employeeDeliveriesQuerySchema,
  employeeDeliverySummaryQuerySchema,
  employeePrepareTodaySchema,
  idParamSchema,
  notCollectedPickupItemSchema,
  notDeliveredDeliveryItemSchema,
  pickupListQuerySchema,
  posBillingPreviewSchema,
  posCatalogQuerySchema,
  posCustomersQuerySchema,
  prepareTodayPickupsSchema,
  undoDeliveryItemSchema,
  undoPickupItemSchema,
  notificationDeviceParamSchema,
  notificationListQuerySchema,
  markAllNotificationsReadSchema,
  registerNotificationDeviceSchema,
  updateNotificationPreferencesSchema,
} from '../validators/schemas.ts';

export const employeeRouter = Router();

employeeRouter.use(
  requireDatabase,
  authenticate,
  requirePasswordChanged,
  requireRoles(USER_ROLES.DELIVERY_EMPLOYEE),
  requireTenantScope,
  attachSubscriptionState
);

employeeRouter.get('/profile', asyncHandler(getEmployeeProfile));
employeeRouter.get('/dashboard', asyncHandler(getEmployeeDashboard));
employeeRouter.get(
  '/customers',
  requireHomeDeliveryAccess(),
  validateRequest({ query: employeeCustomerListQuerySchema }),
  asyncHandler(listEmployeeAssignedCustomers)
);
employeeRouter.get(
  '/customers/:id',
  requireHomeDeliveryAccess(),
  validateRequest({ params: idParamSchema }),
  asyncHandler(getEmployeeAssignedCustomerDetail)
);
employeeRouter.get(
  '/customers/:id/subscriptions',
  requireHomeDeliveryAccess(),
  validateRequest({ params: idParamSchema }),
  asyncHandler(getEmployeeCustomerSubscriptions)
);
employeeRouter.get(
  '/requirements/daily',
  requireHomeDeliveryAccess(),
  validateRequest({ query: dailyRequirementsQuerySchema }),
  asyncHandler(getEmployeeDailyRequirements)
);
employeeRouter.get('/products', asyncHandler(handleListEmployeeProductOptions));

// ---------------------------------------------------------------------------
// Phase 4: Employee Delivery Routes (Strictly Non-Financial, Static First)
// ---------------------------------------------------------------------------
employeeRouter.post(
  '/deliveries/prepare-today',
  requireHomeDeliveryAccess(),
  requireWritableSubscription,
  validateRequest({ body: employeePrepareTodaySchema }),
  asyncHandler(handleEmployeePrepareToday)
);
employeeRouter.get(
  '/deliveries/summary',
  requireHomeDeliveryAccess(),
  validateRequest({ query: employeeDeliverySummaryQuerySchema }),
  asyncHandler(handleGetEmployeeDeliverySummary)
);
employeeRouter.post(
  '/deliveries/bulk-complete',
  requireHomeDeliveryAccess(),
  requireWritableSubscription,
  validateRequest({ body: bulkCompleteDeliveriesSchema }),
  asyncHandler(handleEmployeeBulkComplete)
);
employeeRouter.get(
  '/deliveries',
  requireHomeDeliveryAccess(),
  validateRequest({ query: employeeDeliveriesQuerySchema }),
  asyncHandler(handleListEmployeeDeliveries)
);
employeeRouter.get(
  '/deliveries/:id',
  requireHomeDeliveryAccess(),
  validateRequest({ params: idParamSchema }),
  asyncHandler(handleGetEmployeeDeliveryDetail)
);
employeeRouter.post(
  '/deliveries/:id/complete',
  requireHomeDeliveryAccess(),
  requireWritableSubscription,
  validateRequest({ params: idParamSchema, body: completeDeliveryStopSchema }),
  asyncHandler(handleEmployeeCompleteStop)
);
employeeRouter.post(
  '/deliveries/:id/items',
  requireHomeDeliveryAccess(),
  requireWritableSubscription,
  validateRequest({ params: idParamSchema, body: addExtraDeliveryItemSchema }),
  asyncHandler(handleEmployeeAddExtraItem)
);
employeeRouter.post(
  '/delivery-items/:id/complete',
  requireHomeDeliveryAccess(),
  requireWritableSubscription,
  validateRequest({ params: idParamSchema, body: completeDeliveryItemSchema }),
  asyncHandler(handleEmployeeCompleteItem)
);
employeeRouter.post(
  '/delivery-items/:id/not-delivered',
  requireHomeDeliveryAccess(),
  requireWritableSubscription,
  validateRequest({ params: idParamSchema, body: notDeliveredDeliveryItemSchema }),
  asyncHandler(handleEmployeeNotDeliveredItem)
);
employeeRouter.post(
  '/delivery-items/:id/cancel',
  requireHomeDeliveryAccess(),
  requireWritableSubscription,
  validateRequest({ params: idParamSchema, body: cancelDeliveryItemSchema }),
  asyncHandler(handleEmployeeCancelItem)
);
employeeRouter.post(
  '/delivery-items/:id/undo',
  requireHomeDeliveryAccess(),
  requireWritableSubscription,
  validateRequest({ params: idParamSchema, body: undoDeliveryItemSchema }),
  asyncHandler(handleEmployeeUndoItem)
);

// ---------------------------------------------------------------------------
// Phase 8.13.1 + 8.13.2: Daily Store Pickup Routes (Strictly Non-Financial)
// ---------------------------------------------------------------------------
employeeRouter.get(
  '/pickups/capabilities',
  requireStorePickupAccess(['canViewPickupQueue']),
  asyncHandler(getEmployeePickupCapabilitiesHandler)
);
employeeRouter.post(
  '/pickups/prepare-today',
  requireStorePickupAccess(['canViewPickupQueue']),
  requireWritableSubscription,
  validateRequest({ body: prepareTodayPickupsSchema }),
  asyncHandler(handleEmployeePrepareTodayPickups)
);
employeeRouter.get(
  '/pickups',
  requireStorePickupAccess(['canViewPickupQueue']),
  validateRequest({ query: pickupListQuerySchema }),
  asyncHandler(handleEmployeeListPickups)
);
employeeRouter.get(
  '/pickups/items/:id/history',
  requireStorePickupAccess(['canViewPickupQueue']),
  validateRequest({ params: idParamSchema }),
  asyncHandler(handleEmployeeGetPickupItemHistory)
);
employeeRouter.post(
  '/pickups/items/:id/confirm',
  requireStorePickupAccess(['canConfirmStorePickup']),
  requireWritableSubscription,
  validateRequest({ params: idParamSchema, body: confirmPickupItemSchema }),
  asyncHandler(handleEmployeeConfirmPickupItem)
);
employeeRouter.post(
  '/pickups/items/:id/not-collected',
  requireStorePickupAccess(['canMarkPickupNotCollected']),
  requireWritableSubscription,
  validateRequest({ params: idParamSchema, body: notCollectedPickupItemSchema }),
  asyncHandler(handleEmployeeMarkPickupNotCollected)
);
employeeRouter.post(
  '/pickups/items/:id/undo',
  requireStorePickupAccess(['canViewPickupQueue']),
  requireWritableSubscription,
  validateRequest({ params: idParamSchema, body: undoPickupItemSchema }),
  asyncHandler(handleEmployeeUndoPickupItem)
);
employeeRouter.post(
  '/pickups/stops/:id/extra',
  requireStorePickupAccess(['canAddExtraPickupItems']),
  requireWritableSubscription,
  validateRequest({ params: idParamSchema, body: addExtraPickupItemSchema }),
  asyncHandler(handleEmployeeAddExtraPickupItem)
);

// Phase 5: Employee Read-Only Leaves & Temporary Coverage Routes
employeeRouter.get('/leaves', asyncHandler(getEmployeeOwnLeavesHandler));
employeeRouter.get(
  '/temporary-assignments',
  requireHomeDeliveryAccess(),
  asyncHandler(getEmployeeTemporaryAssignmentsHandler)
);

// Phase 6: Permission-Isolated Employee Customer Balance & Payment Collection
employeeRouter.get(
  '/customers/:id/balance',
  validateRequest({ params: idParamSchema }),
  asyncHandler(handleEmployeeGetCustomerBalance)
);
employeeRouter.post(
  '/payments/collect',
  requireWritableSubscription,
  validateRequest({ body: employeeCollectPaymentSchema }),
  asyncHandler(handleEmployeeCollectPayment)
);
employeeRouter.get(
  '/payments/collected-by-me',
  asyncHandler(handleEmployeeListOwnCollectedPayments)
);

// Phase 8.14.1 + 8.14.2: Walk-in POS Foundation, Catalog & Billing Preview
employeeRouter.get(
  '/pos/foundation',
  requirePosSalesAccess(),
  asyncHandler(handleGetEmployeePosFoundation)
);
employeeRouter.get(
  '/pos/catalog',
  requirePosSalesAccess(['canViewPosCatalog']),
  validateRequest({ query: posCatalogQuerySchema }),
  asyncHandler(handleGetEmployeePosCatalog)
);
employeeRouter.get(
  '/pos/customers',
  requirePosSalesAccess(['canViewPosCatalog', 'canCreatePosSale']),
  validateRequest({ query: posCustomersQuerySchema }),
  asyncHandler(handleSearchEmployeePosCustomers)
);
employeeRouter.post(
  '/pos/preview',
  requirePosSalesAccess(['canViewPosCatalog', 'canCreatePosSale']),
  validateRequest({ body: posBillingPreviewSchema }),
  asyncHandler(handlePreviewEmployeePosBilling)
);

// Phase 9.7.2: In-App Notification Foundation (accessible even if subscription expired; no create endpoint)
employeeRouter.get(
  '/notifications',
  validateRequest({ query: notificationListQuerySchema }),
  asyncHandler(handleListNotifications)
);
employeeRouter.get(
  '/notifications/unread-count',
  asyncHandler(handleGetNotificationUnreadCount)
);
employeeRouter.post(
  '/notifications/read-all',
  validateRequest({ body: markAllNotificationsReadSchema }),
  asyncHandler(handleMarkAllNotificationsRead)
);
employeeRouter.get(
  '/notifications/preferences',
  asyncHandler(handleGetNotificationPreferences)
);
employeeRouter.patch(
  '/notifications/preferences',
  validateRequest({ body: updateNotificationPreferencesSchema }),
  asyncHandler(handleUpdateNotificationPreferences)
);
employeeRouter.get(
  '/notifications/devices',
  asyncHandler(handleListNotificationDevices)
);
employeeRouter.post(
  '/notifications/devices',
  validateRequest({ body: registerNotificationDeviceSchema }),
  asyncHandler(handleRegisterNotificationDevice)
);
employeeRouter.delete(
  '/notifications/devices/:deviceId',
  validateRequest({ params: notificationDeviceParamSchema }),
  asyncHandler(handleRevokeNotificationDevice)
);
employeeRouter.patch(
  '/notifications/:id/read',
  validateRequest({ params: idParamSchema }),
  asyncHandler(handleMarkNotificationRead)
);



