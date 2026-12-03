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
  getEmployeeProfile,
  getEmployeeTemporaryAssignmentsHandler,
  listEmployeeAssignedCustomers,
} from '../controllers/employeeController.ts';
import {
  handleEmployeeCollectPayment,
  handleEmployeeGetCustomerBalance,
  handleEmployeeListOwnCollectedPayments,
} from '../controllers/employeeFinanceController.ts';
import {
  authenticate,
  requirePasswordChanged,
  requireRoles,
} from '../middleware/auth.ts';
import { requireDatabase } from '../middleware/dbReady.ts';
import {
  attachSubscriptionState,
  requireWritableSubscription,
} from '../middleware/subscription.ts';
import { requireTenantScope } from '../middleware/tenant.ts';
import { validateRequest } from '../middleware/validate.ts';
import { asyncHandler } from '../utils/asyncHandler.ts';
import {
  addExtraDeliveryItemSchema,
  bulkCompleteDeliveriesSchema,
  cancelDeliveryItemSchema,
  completeDeliveryItemSchema,
  completeDeliveryStopSchema,
  dailyRequirementsQuerySchema,
  employeeCollectPaymentSchema,
  employeeCustomerListQuerySchema,
  employeeDeliveriesQuerySchema,
  employeeDeliverySummaryQuerySchema,
  employeePrepareTodaySchema,
  idParamSchema,
  notDeliveredDeliveryItemSchema,
  undoDeliveryItemSchema,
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
  validateRequest({ query: employeeCustomerListQuerySchema }),
  asyncHandler(listEmployeeAssignedCustomers)
);
employeeRouter.get(
  '/customers/:id',
  validateRequest({ params: idParamSchema }),
  asyncHandler(getEmployeeAssignedCustomerDetail)
);
employeeRouter.get(
  '/customers/:id/subscriptions',
  validateRequest({ params: idParamSchema }),
  asyncHandler(getEmployeeCustomerSubscriptions)
);
employeeRouter.get(
  '/requirements/daily',
  validateRequest({ query: dailyRequirementsQuerySchema }),
  asyncHandler(getEmployeeDailyRequirements)
);
employeeRouter.get('/products', asyncHandler(handleListEmployeeProductOptions));

// ---------------------------------------------------------------------------
// Phase 4: Employee Delivery Routes (Strictly Non-Financial, Static First)
// ---------------------------------------------------------------------------
employeeRouter.post(
  '/deliveries/prepare-today',
  requireWritableSubscription,
  validateRequest({ body: employeePrepareTodaySchema }),
  asyncHandler(handleEmployeePrepareToday)
);
employeeRouter.get(
  '/deliveries/summary',
  validateRequest({ query: employeeDeliverySummaryQuerySchema }),
  asyncHandler(handleGetEmployeeDeliverySummary)
);
employeeRouter.post(
  '/deliveries/bulk-complete',
  requireWritableSubscription,
  validateRequest({ body: bulkCompleteDeliveriesSchema }),
  asyncHandler(handleEmployeeBulkComplete)
);
employeeRouter.get(
  '/deliveries',
  validateRequest({ query: employeeDeliveriesQuerySchema }),
  asyncHandler(handleListEmployeeDeliveries)
);
employeeRouter.get(
  '/deliveries/:id',
  validateRequest({ params: idParamSchema }),
  asyncHandler(handleGetEmployeeDeliveryDetail)
);
employeeRouter.post(
  '/deliveries/:id/complete',
  requireWritableSubscription,
  validateRequest({ params: idParamSchema, body: completeDeliveryStopSchema }),
  asyncHandler(handleEmployeeCompleteStop)
);
employeeRouter.post(
  '/deliveries/:id/items',
  requireWritableSubscription,
  validateRequest({ params: idParamSchema, body: addExtraDeliveryItemSchema }),
  asyncHandler(handleEmployeeAddExtraItem)
);
employeeRouter.post(
  '/delivery-items/:id/complete',
  requireWritableSubscription,
  validateRequest({ params: idParamSchema, body: completeDeliveryItemSchema }),
  asyncHandler(handleEmployeeCompleteItem)
);
employeeRouter.post(
  '/delivery-items/:id/not-delivered',
  requireWritableSubscription,
  validateRequest({ params: idParamSchema, body: notDeliveredDeliveryItemSchema }),
  asyncHandler(handleEmployeeNotDeliveredItem)
);
employeeRouter.post(
  '/delivery-items/:id/cancel',
  requireWritableSubscription,
  validateRequest({ params: idParamSchema, body: cancelDeliveryItemSchema }),
  asyncHandler(handleEmployeeCancelItem)
);
employeeRouter.post(
  '/delivery-items/:id/undo',
  requireWritableSubscription,
  validateRequest({ params: idParamSchema, body: undoDeliveryItemSchema }),
  asyncHandler(handleEmployeeUndoItem)
);

// Phase 5: Employee Read-Only Leaves & Temporary Coverage Routes
employeeRouter.get('/leaves', asyncHandler(getEmployeeOwnLeavesHandler));
employeeRouter.get(
  '/temporary-assignments',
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


