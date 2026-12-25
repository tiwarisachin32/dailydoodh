import { Router } from 'express';
import { PLATFORM_MODULES, USER_ROLES } from '../constants/domain.ts';
import {
  handleAssignCustomer,
  handleBulkAssignCustomers,
  handleCheckCustomerDuplicate,
  handleCommitCustomerCsvImport,
  handleCreateCustomer,
  handleDownloadCsvTemplate,
  handleExportCustomers,
  handleGetCustomer,
  handleGetCustomerAssignmentHistory,
  handleGetCustomerOpeningBalanceHistory,
  handleGetCustomerStatusHistory,
  handleListCustomers,
  handleOnboardCustomer,
  handlePreviewCustomerCsvImport,
  handleUpdateCustomer,
  handleUpdateCustomerStatus,
} from '../controllers/customerController.ts';
import {
  handleApproveShopCustomerRequest,
  handleEnableCustomerPortalAccess,
  handleGetCustomerPortalAccess,
  handleGetShopCustomerRequestPolicy,
  handleListShopCustomerRequests,
  handleReactivateCustomerPortalAccess,
  handleRejectShopCustomerRequest,
  handleResetCustomerPortalPassword,
  handleSuspendCustomerPortalAccess,
  handleUpdateShopCustomerRequestPolicy,
} from '../controllers/customerPortalController.ts';
import {
  handleCreateCustomerSubscription,
  handleGetCustomerMonthlyCalendar,
  handleGetCustomerMonthlyEstimate,
  handleGetCustomerSubscriptionDetail,
  handleGetCustomerSubscriptionHistory,
  handleGetShopDailyRequirements,
  handleListCustomerSubscriptions,
  handleListShopCustomerSubscriptions,
  handleTransitionCustomerSubscriptionStatus,
  handleUpdateCustomerSubscription,
} from '../controllers/customerSubscriptionController.ts';
import {
  handleGenerateShopDeliveries,
  handleGetCustomerDeliveryHistory,
  handleGetShopDeliveryDetail,
  handleGetShopDeliverySummary,
  handleGetShopStopHistory,
  handleListShopDeliveries,
  handleReconcileShopDeliveries,
  handleShopAddExtraItem,
  handleShopBulkComplete,
  handleShopCancelItem,
  handleShopCompleteItem,
  handleShopCompleteStop,
  handleShopCorrectItem,
  handleShopNotDeliveredItem,
  handleShopReassignStop,
} from '../controllers/deliveryController.ts';
import {
  handleShopAddExtraPickupItem,
  handleShopPreviewFulfilmentSchedule,
  handleShopSwitchOccurrenceFulfilment,
  handleShopCancelPickupItem,
  handleShopConfirmPickupItem,
  handleShopGeneratePickups,
  handleShopGetPickupItemHistory,
  handleShopListPickups,
  handleShopMarkPickupNotCollected,
  handleShopUndoPickupItem,
} from '../controllers/pickupController.ts';
import {
  handleGetShopPosCatalog,
  handleGetShopPosFoundation,
  handlePreviewShopPosBilling,
  handleSearchShopPosCustomers,
} from '../controllers/posController.ts';
import {
  handleCancelFutureProductPrice,
  handleCreateProduct,
  handleCreateProductPrice,
  handleGetProduct,
  handleListProductPrices,
  handleListProducts,
  handleUpdateProduct,
  handleUpdateProductStatus,
} from '../controllers/productController.ts';
import {
  handleCreateRoute,
  handleGetRoute,
  handleGetRouteCustomers,
  handleListRoutes,
  handleReorderRouteCustomers,
  handleUpdateRoute,
  handleUpdateRouteStatus,
} from '../controllers/routeController.ts';
import {
  getShopDashboard,
  getShopProfile,
  getShopSubscription,
  handleGetShopOnboarding,
  handleUpdateShopOnboarding,
  quoteShopSubscriptionHandler,
  submitShopSubscriptionPaymentHandler,
  updateShopProfile,
} from '../controllers/shopController.ts';
import {
  handleDownloadShopUpiQr,
  handleGetDocumentSettings,
  handleGetShopLogoAsset,
  handlePrepareWhatsAppShare,
  handleRemoveShopLogo,
  handleUpdateDocumentSettings,
  handleUploadShopLogo,
  parseLogoUploadMiddleware,
} from '../controllers/documentSettingsController.ts';
import {
  handleCreateEmployee,
  handleExportEmployees,
  handleGetEmployee,
  handleGetEmployeeCustomers,
  handleGetEmployeeHistory,
  handleListEmployees,
  handleResetEmployeePassword,
  handleUpdateEmployee,
  handleUpdateEmployeePermissions,
  handleUpdateEmployeeStatus,
} from '../controllers/shopEmployeeController.ts';
import {
  authenticate,
  requirePasswordChanged,
  requireRoles,
} from '../middleware/auth.ts';
import { requireDatabase } from '../middleware/dbReady.ts';
import {
  bulkDownloadRateLimiter,
  importRateLimiter,
} from '../middleware/rateLimit.ts';
import {
  attachSubscriptionState,
  requireShopModuleEntitlement,
  requireWritableSubscription,
} from '../middleware/subscription.ts';
import { requireTenantScope } from '../middleware/tenant.ts';
import { validateRequest } from '../middleware/validate.ts';
import { asyncHandler } from '../utils/asyncHandler.ts';
import {
  handleCancelCustomerDeliveryException,
  handleCreateCustomerDeliveryException,
  handleEndCustomerDeliveryExceptionEarly,
  handleGetDeliveryExceptionDetail,
  handleListCustomerExceptions,
  handleListShopDeliveryExceptions,
  handlePreviewCustomerDeliveryException,
  handleUpdateCustomerDeliveryException,
} from '../controllers/customerDeliveryExceptionController.ts';
import {
  handleAssignLeaveCoverage,
  handleCancelEmployeeLeave,
  handleCancelTemporaryAssignment,
  handleCreateEmployeeLeave,
  handleEndEmployeeLeaveEarly,
  handleGetEmployeeLeaveDetail,
  handleListEmployeeLeaves,
  handleListShopEmployeeLeaves,
  handlePreviewEmployeeLeave,
  handleUpdateEmployeeLeave,
  handleUpdateTemporaryAssignment,
} from '../controllers/employeeLeaveController.ts';
import {
  handleGetOperationsCalendar,
  handleGetOperationsDailySummary,
} from '../controllers/operationsCalendarController.ts';
import {
  handleCancelShopHoliday,
  handleCreateShopHoliday,
  handleGetShopHolidayDetail,
  handleListShopHolidays,
  handlePreviewShopHoliday,
  handleUpdateShopHoliday,
} from '../controllers/shopHolidayController.ts';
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
  addExtraDeliveryItemSchema,
  assignCustomerSchema,
  assignLeaveCoverageSchema,
  bulkAssignCustomersSchema,
  bulkCompleteDeliveriesSchema,
  cancelCustomerDeliveryExceptionSchema,
  cancelDeliveryItemSchema,
  cancelEmployeeLeaveSchema,
  cancelProductPriceSchema,
  cancelShopHolidaySchema,
  cancelTemporaryAssignmentSchema,
  checkCustomerDuplicateQuerySchema,
  completeDeliveryItemSchema,
  completeDeliveryStopSchema,
  correctDeliveryItemSchema,
  createCustomerDeliveryExceptionSchema,
  createCustomerSchema,
  createCustomerSubscriptionSchema,
  createEmployeeLeaveSchema,
  createEmployeeSchema,
  createProductPriceSchema,
  createProductSchema,
  createRouteSchema,
  createShopHolidaySchema,
  csvImportCommitSchema,
  csvImportPreviewSchema,
  customerCalendarQuerySchema,
  customerDeliveryHistoryQuerySchema,
  customerExceptionsQuerySchema,
  customerListQuerySchema,
  customerSubscriptionsQuerySchema,
  dailyRequirementsQuerySchema,
  employeeLeavesQuerySchema,
  employeeListQuerySchema,
  endCustomerDeliveryExceptionEarlySchema,
  endEmployeeLeaveEarlySchema,
  generateDeliveriesSchema,
  idParamSchema,
  notDeliveredDeliveryItemSchema,
  onboardCustomerSchema,
  operationsCalendarQuerySchema,
  operationsDailySummaryQuerySchema,
  posBillingPreviewSchema,
  posCatalogQuerySchema,
  posCustomersQuerySchema,
  previewCustomerDeliveryExceptionSchema,
  previewEmployeeLeaveSchema,
  previewShopHolidaySchema,
  productListQuerySchema,
  productPriceParamSchema,
  quoteShopSubscriptionSchema,
  reassignDeliveryStopSchema,
  reconcileDeliveriesSchema,
  reorderRouteCustomersSchema,
  resetEmployeePasswordSchema,
  routeListQuerySchema,
  shopDeliveriesQuerySchema,
  shopDeliveryExceptionsQuerySchema,
  shopDeliverySummaryQuerySchema,
  shopEmployeeLeavesQuerySchema,
  shopHolidaysQuerySchema,
  submitShopSubscriptionPaymentSchema,
  subscriptionOverviewQuerySchema,
  suspendCustomerPortalSchema,
  updateCustomerDeliveryExceptionSchema,
  updateCustomerSchema,
  updateCustomerStatusSchema,
  updateCustomerSubscriptionSchema,
  updateCustomerSubscriptionStatusSchema,
  updateEmployeeLeaveSchema,
  updateEmployeePermissionsSchema,
  updateEmployeeSchema,
  updateEmployeeStatusSchema,
  updateProductSchema,
  updateProductStatusSchema,
  updateRouteSchema,
  updateRouteStatusSchema,
  updateShopHolidaySchema,
  updateShopOnboardingSchema,
  updateShopProfileSchema,
  updateDocumentSettingsSchema,
  updateTemporaryAssignmentSchema,
  notificationDeviceParamSchema,
  registerNotificationDeviceSchema,
  adjustmentListQuerySchema,
  allocatePaymentSchema,
  billingSummaryQuerySchema,
  bulkBillingSchema,
  bulkJobsQuerySchema,
  closeBillingPeriodSchema,
  completenessQuerySchema,
  createCustomerRefundSchema,
  createExpenseCategorySchema,
  createExpenseSchema,
  createFinancialAdjustmentSchema,
  customerLedgerQuerySchema,
  customerStatementPdfQuerySchema,
  customerStatementQuerySchema,
  expenseListQuerySchema,
  financeDashboardQuerySchema,
  financeDateRangeQuerySchema,
  fulfilmentOperationsReportQuerySchema,
  generateInvoiceSchema,
  initializeOpeningBalancesSchema,
  invoiceListQuerySchema,
  invoicePdfQuerySchema,
  monthParamSchema,
  paymentListQuerySchema,
  previewInvoiceSchema,
  previewPaymentSchema,
  recordPaymentSchema,
  refundListQuerySchema,
  reissueInvoiceSchema,
  reopenBillingPeriodSchema,
  retryBulkJobSchema,
  reverseExpenseSchema,
  reverseFinancialAdjustmentSchema,
  reversePaymentSchema,
  unallocatePaymentSchema,
  updateExpenseCategorySchema,
  voidInvoiceSchema,
  whatsappSharePrepareQuerySchema,
  bulkInvoiceDownloadSchema,
  generatePickupsSchema,
  pickupListQuerySchema,
  confirmPickupItemSchema,
  notCollectedPickupItemSchema,
  cancelPickupItemSchema,
  undoPickupItemSchema,
  addExtraPickupItemSchema,
  previewFulfilmentScheduleSchema,
  switchOccurrenceFulfilmentSchema,
  shopCustomerRequestsQuerySchema,
  approveCustomerMilkRequestSchema,
  rejectCustomerMilkRequestSchema,
  updateCustomerRequestPolicySchema,
  notificationListQuerySchema,
  markAllNotificationsReadSchema,
  updateNotificationPreferencesSchema,
} from '../validators/schemas.ts';
import {
  handleBulkDownloadInvoicesPdf,
  handleBulkGenerateInvoices,
  handleCloseBillingPeriod,
  handleDownloadInvoicePdf,
  handleExportInvoicesCsv,
  handleGenerateInvoice,
  handleGetBillingSummary,
  handleGetBulkBillingJob,
  handleGetInvoiceDetail,
  handleListBillingPeriods,
  handleListBulkBillingJobs,
  handleListInvoices,
  handlePreviewInvoice,
  handleReissueInvoice,
  handleReopenBillingPeriod,
  handleRetryBulkBillingJob,
  handleVoidInvoice,
  handleGetBillingCompleteness,
} from '../controllers/billingController.ts';
import {
  handleCreateExpense,
  handleCreateExpenseCategory,
  handleExportExpensesCsv,
  handleGetExpenseDetail,
  handleInitializeDefaultExpenseCategories,
  handleListExpenseCategories,
  handleListExpenses,
  handleReverseExpense,
  handleUpdateExpenseCategory,
} from '../controllers/expenseController.ts';
import {
  handleExportAdvancesCsv,
  handleExportBillingReportCsv,
  handleExportCashMovementCsv,
  handleExportFulfilmentOperationsCsv,
  handleExportOutstandingDuesCsv,
  handleExportUnbilledDeliveriesCsv,
  handleGetAdvancesReport,
  handleGetBillingReport,
  handleGetCashMovementReport,
  handleGetCollectionsReport,
  handleGetExpensesReport,
  handleGetFinanceDashboard,
  handleGetFinancialReconciliation,
  handleGetFulfilmentOperationsReport,
  handleGetOutstandingDuesReport,
  handleGetUnbilledDeliveriesReport,
} from '../controllers/financeReportController.ts';
import {
  handleAllocatePayment,
  handleCreateCustomerRefund,
  handleCreateFinancialAdjustment,
  handleDownloadCustomerAccountStatementPdf,
  handleDownloadCustomerRefundPdf,
  handleDownloadPaymentPdf,
  handleExportCustomerLedgerCsv,
  handleExportPaymentsCsv,
  handleGetCustomerAccountOverview,
  handleGetCustomerAccountStatement,
  handleGetCustomerLedger,
  handleGetPaymentDetail,
  handleInitializeOpeningBalances,
  handleListCustomerRefunds,
  handleListFinancialAdjustments,
  handleListPayments,
  handlePreviewOpeningBalancesMigration,
  handlePreviewPayment,
  handleRecordPayment,
  handleReverseFinancialAdjustment,
  handleReversePayment,
  handleUnallocatePayment,
} from '../controllers/paymentFinanceController.ts';

export const shopRouter = Router();

shopRouter.use(
  requireDatabase,
  authenticate,
  requirePasswordChanged,
  requireRoles(USER_ROLES.SHOP_OWNER),
  requireTenantScope,
  attachSubscriptionState
);

shopRouter.get('/profile', asyncHandler(getShopProfile));

shopRouter.patch(
  '/profile',
  requireWritableSubscription,
  validateRequest({ body: updateShopProfileSchema }),
  asyncHandler(updateShopProfile)
);

// Phase 7.2: Document Branding & Secure Logo Settings
shopRouter.get('/document-settings', asyncHandler(handleGetDocumentSettings));
shopRouter.patch(
  '/document-settings',
  requireWritableSubscription,
  validateRequest({ body: updateDocumentSettingsSchema }),
  asyncHandler(handleUpdateDocumentSettings)
);
shopRouter.get('/document-settings/logo', asyncHandler(handleGetShopLogoAsset));
shopRouter.get(
  '/document-settings/logo/:id',
  validateRequest({ params: idParamSchema }),
  asyncHandler(handleGetShopLogoAsset)
);
shopRouter.post(
  '/document-settings/logo',
  requireWritableSubscription,
  parseLogoUploadMiddleware,
  asyncHandler(handleUploadShopLogo)
);
shopRouter.delete(
  '/document-settings/logo',
  requireWritableSubscription,
  asyncHandler(handleRemoveShopLogo)
);
shopRouter.get(
  '/document-settings/upi-qr/download',
  asyncHandler(handleDownloadShopUpiQr)
);
shopRouter.get(
  '/whatsapp-share/prepare',
  validateRequest({ query: whatsappSharePrepareQuerySchema }),
  asyncHandler(handlePrepareWhatsAppShare)
);

shopRouter.get('/subscription', asyncHandler(getShopSubscription));
shopRouter.post(
  '/subscription/quote',
  validateRequest({ body: quoteShopSubscriptionSchema }),
  asyncHandler(quoteShopSubscriptionHandler)
);
shopRouter.post(
  '/subscription/payments',
  validateRequest({ body: submitShopSubscriptionPaymentSchema }),
  asyncHandler(submitShopSubscriptionPaymentHandler)
);
shopRouter.get('/dashboard', asyncHandler(getShopDashboard));

// Phase 8.8: Guided Shop Onboarding & Setup Checklist
shopRouter.get('/onboarding', asyncHandler(handleGetShopOnboarding));
shopRouter.patch(
  '/onboarding',
  validateRequest({ body: updateShopOnboardingSchema }),
  asyncHandler(handleUpdateShopOnboarding)
);

// ---------------------------------------------------------------------------
// Customer Routes (static paths registered before /:id)
// ---------------------------------------------------------------------------
shopRouter.get(
  '/customers/export',
  validateRequest({ query: customerListQuerySchema }),
  asyncHandler(handleExportCustomers)
);
shopRouter.get(
  '/customers/check-duplicate',
  validateRequest({ query: checkCustomerDuplicateQuerySchema }),
  asyncHandler(handleCheckCustomerDuplicate)
);
shopRouter.get(
  '/customers/import/template',
  asyncHandler(handleDownloadCsvTemplate)
);
shopRouter.post(
  '/customers/import/preview',
  importRateLimiter,
  requireWritableSubscription,
  validateRequest({ body: csvImportPreviewSchema }),
  asyncHandler(handlePreviewCustomerCsvImport)
);
shopRouter.post(
  '/customers/import/commit',
  importRateLimiter,
  requireWritableSubscription,
  validateRequest({ body: csvImportCommitSchema }),
  asyncHandler(handleCommitCustomerCsvImport)
);
shopRouter.post(
  '/customers/bulk-assign',
  requireWritableSubscription,
  validateRequest({ body: bulkAssignCustomersSchema }),
  asyncHandler(handleBulkAssignCustomers)
);

shopRouter.get(
  '/customers',
  validateRequest({ query: customerListQuerySchema }),
  asyncHandler(handleListCustomers)
);
shopRouter.post(
  '/customers',
  requireWritableSubscription,
  validateRequest({ body: createCustomerSchema }),
  asyncHandler(handleCreateCustomer)
);
shopRouter.post(
  '/customers/onboard',
  requireWritableSubscription,
  validateRequest({ body: onboardCustomerSchema }),
  asyncHandler(handleOnboardCustomer)
);

shopRouter.get(
  '/customers/:id',
  validateRequest({ params: idParamSchema }),
  asyncHandler(handleGetCustomer)
);
shopRouter.patch(
  '/customers/:id',
  requireWritableSubscription,
  validateRequest({ params: idParamSchema, body: updateCustomerSchema }),
  asyncHandler(handleUpdateCustomer)
);
shopRouter.patch(
  '/customers/:id/status',
  requireWritableSubscription,
  validateRequest({ params: idParamSchema, body: updateCustomerStatusSchema }),
  asyncHandler(handleUpdateCustomerStatus)
);
shopRouter.patch(
  '/customers/:id/assignment',
  requireWritableSubscription,
  validateRequest({ params: idParamSchema, body: assignCustomerSchema }),
  asyncHandler(handleAssignCustomer)
);
shopRouter.get(
  '/customers/:id/status-history',
  validateRequest({ params: idParamSchema }),
  asyncHandler(handleGetCustomerStatusHistory)
);
shopRouter.get(
  '/customers/:id/assignment-history',
  validateRequest({ params: idParamSchema }),
  asyncHandler(handleGetCustomerAssignmentHistory)
);
shopRouter.get(
  '/customers/:id/opening-balance-history',
  validateRequest({ params: idParamSchema }),
  asyncHandler(handleGetCustomerOpeningBalanceHistory)
);

// Phase 8.15.1: Shop Owner Customer App Access Management
shopRouter.get(
  '/customers/:id/portal-access',
  validateRequest({ params: idParamSchema }),
  asyncHandler(handleGetCustomerPortalAccess)
);
shopRouter.post(
  '/customers/:id/portal-access/enable',
  requireWritableSubscription,
  validateRequest({ params: idParamSchema }),
  asyncHandler(handleEnableCustomerPortalAccess)
);
shopRouter.post(
  '/customers/:id/portal-access/reset-password',
  requireWritableSubscription,
  validateRequest({ params: idParamSchema }),
  asyncHandler(handleResetCustomerPortalPassword)
);
shopRouter.post(
  '/customers/:id/portal-access/suspend',
  validateRequest({ params: idParamSchema, body: suspendCustomerPortalSchema }),
  asyncHandler(handleSuspendCustomerPortalAccess)
);
shopRouter.post(
  '/customers/:id/portal-access/reactivate',
  requireWritableSubscription,
  validateRequest({ params: idParamSchema }),
  asyncHandler(handleReactivateCustomerPortalAccess)
);

// Phase 8.15.4: Shop Owner Customer Milk Request Approvals & Cutoff Policies
shopRouter.get(
  '/customer-requests/policy',
  asyncHandler(handleGetShopCustomerRequestPolicy)
);
shopRouter.put(
  '/customer-requests/policy',
  requireWritableSubscription,
  validateRequest({ body: updateCustomerRequestPolicySchema }),
  asyncHandler(handleUpdateShopCustomerRequestPolicy)
);
shopRouter.get(
  '/customer-requests',
  validateRequest({ query: shopCustomerRequestsQuerySchema }),
  asyncHandler(handleListShopCustomerRequests)
);
shopRouter.post(
  '/customer-requests/:id/approve',
  requireWritableSubscription,
  validateRequest({
    params: idParamSchema,
    body: approveCustomerMilkRequestSchema,
  }),
  asyncHandler(handleApproveShopCustomerRequest)
);
shopRouter.post(
  '/customer-requests/:id/reject',
  requireWritableSubscription,
  validateRequest({
    params: idParamSchema,
    body: rejectCustomerMilkRequestSchema,
  }),
  asyncHandler(handleRejectShopCustomerRequest)
);

// ---------------------------------------------------------------------------
// Employee Routes (static paths registered before /:id)
// ---------------------------------------------------------------------------
shopRouter.get('/employees/export', asyncHandler(handleExportEmployees));

shopRouter.get(
  '/employees',
  validateRequest({ query: employeeListQuerySchema }),
  asyncHandler(handleListEmployees)
);
shopRouter.post(
  '/employees',
  requireWritableSubscription,
  validateRequest({ body: createEmployeeSchema }),
  asyncHandler(handleCreateEmployee)
);

shopRouter.get(
  '/employees/:id',
  validateRequest({ params: idParamSchema }),
  asyncHandler(handleGetEmployee)
);
shopRouter.patch(
  '/employees/:id',
  requireWritableSubscription,
  validateRequest({ params: idParamSchema, body: updateEmployeeSchema }),
  asyncHandler(handleUpdateEmployee)
);
shopRouter.patch(
  '/employees/:id/status',
  requireWritableSubscription,
  validateRequest({ params: idParamSchema, body: updateEmployeeStatusSchema }),
  asyncHandler(handleUpdateEmployeeStatus)
);
shopRouter.patch(
  '/employees/:id/permissions',
  requireWritableSubscription,
  validateRequest({
    params: idParamSchema,
    body: updateEmployeePermissionsSchema,
  }),
  asyncHandler(handleUpdateEmployeePermissions)
);
shopRouter.post(
  '/employees/:id/reset-password',
  requireWritableSubscription,
  validateRequest({ params: idParamSchema, body: resetEmployeePasswordSchema }),
  asyncHandler(handleResetEmployeePassword)
);
shopRouter.get(
  '/employees/:id/customers',
  validateRequest({ params: idParamSchema }),
  asyncHandler(handleGetEmployeeCustomers)
);
shopRouter.get(
  '/employees/:id/history',
  validateRequest({ params: idParamSchema }),
  asyncHandler(handleGetEmployeeHistory)
);

// ---------------------------------------------------------------------------
// Delivery Route Routes
// ---------------------------------------------------------------------------
shopRouter.get(
  '/routes',
  validateRequest({ query: routeListQuerySchema }),
  asyncHandler(handleListRoutes)
);
shopRouter.post(
  '/routes',
  requireShopModuleEntitlement(PLATFORM_MODULES.DELIVERY),
  requireWritableSubscription,
  validateRequest({ body: createRouteSchema }),
  asyncHandler(handleCreateRoute)
);
shopRouter.get(
  '/routes/:id',
  validateRequest({ params: idParamSchema }),
  asyncHandler(handleGetRoute)
);
shopRouter.patch(
  '/routes/:id',
  requireShopModuleEntitlement(PLATFORM_MODULES.DELIVERY),
  requireWritableSubscription,
  validateRequest({ params: idParamSchema, body: updateRouteSchema }),
  asyncHandler(handleUpdateRoute)
);
shopRouter.patch(
  '/routes/:id/status',
  requireShopModuleEntitlement(PLATFORM_MODULES.DELIVERY),
  requireWritableSubscription,
  validateRequest({ params: idParamSchema, body: updateRouteStatusSchema }),
  asyncHandler(handleUpdateRouteStatus)
);
shopRouter.get(
  '/routes/:id/customers',
  validateRequest({ params: idParamSchema }),
  asyncHandler(handleGetRouteCustomers)
);
shopRouter.post(
  '/routes/:id/reorder-customers',
  requireShopModuleEntitlement(PLATFORM_MODULES.DELIVERY),
  requireWritableSubscription,
  validateRequest({ params: idParamSchema, body: reorderRouteCustomersSchema }),
  asyncHandler(handleReorderRouteCustomers)
);

// ---------------------------------------------------------------------------
// Phase 3: Milk Products & Effective-Dated Rate Cards
// ---------------------------------------------------------------------------
shopRouter.get(
  '/products',
  validateRequest({ query: productListQuerySchema }),
  asyncHandler(handleListProducts)
);
shopRouter.post(
  '/products',
  requireWritableSubscription,
  validateRequest({ body: createProductSchema }),
  asyncHandler(handleCreateProduct)
);
shopRouter.get(
  '/products/:id',
  validateRequest({ params: idParamSchema }),
  asyncHandler(handleGetProduct)
);
shopRouter.patch(
  '/products/:id',
  requireWritableSubscription,
  validateRequest({ params: idParamSchema, body: updateProductSchema }),
  asyncHandler(handleUpdateProduct)
);
shopRouter.patch(
  '/products/:id/status',
  requireWritableSubscription,
  validateRequest({ params: idParamSchema, body: updateProductStatusSchema }),
  asyncHandler(handleUpdateProductStatus)
);
shopRouter.get(
  '/products/:id/prices',
  validateRequest({ params: idParamSchema }),
  asyncHandler(handleListProductPrices)
);
shopRouter.post(
  '/products/:id/prices',
  requireWritableSubscription,
  validateRequest({ params: idParamSchema, body: createProductPriceSchema }),
  asyncHandler(handleCreateProductPrice)
);
shopRouter.post(
  '/products/:id/prices/:priceId/cancel',
  requireWritableSubscription,
  validateRequest({
    params: productPriceParamSchema,
    body: cancelProductPriceSchema,
  }),
  asyncHandler(handleCancelFutureProductPrice)
);

// ---------------------------------------------------------------------------
// Phase 3: Customer Milk Subscriptions, Schedule Previews & Daily Requirements
// ---------------------------------------------------------------------------
shopRouter.get(
  '/customer-subscriptions',
  validateRequest({ query: subscriptionOverviewQuerySchema }),
  asyncHandler(handleListShopCustomerSubscriptions)
);
shopRouter.get(
  '/customers/:id/subscriptions',
  validateRequest({
    params: idParamSchema,
    query: customerSubscriptionsQuerySchema,
  }),
  asyncHandler(handleListCustomerSubscriptions)
);
shopRouter.post(
  '/customers/:id/subscriptions',
  requireWritableSubscription,
  validateRequest({
    params: idParamSchema,
    body: createCustomerSubscriptionSchema,
  }),
  asyncHandler(handleCreateCustomerSubscription)
);
shopRouter.get(
  '/customer-subscriptions/:id',
  validateRequest({ params: idParamSchema }),
  asyncHandler(handleGetCustomerSubscriptionDetail)
);
shopRouter.patch(
  '/customer-subscriptions/:id',
  requireWritableSubscription,
  validateRequest({
    params: idParamSchema,
    body: updateCustomerSubscriptionSchema,
  }),
  asyncHandler(handleUpdateCustomerSubscription)
);
shopRouter.patch(
  '/customer-subscriptions/:id/status',
  requireWritableSubscription,
  validateRequest({
    params: idParamSchema,
    body: updateCustomerSubscriptionStatusSchema,
  }),
  asyncHandler(handleTransitionCustomerSubscriptionStatus)
);
shopRouter.get(
  '/customer-subscriptions/:id/history',
  validateRequest({ params: idParamSchema }),
  asyncHandler(handleGetCustomerSubscriptionHistory)
);
shopRouter.get(
  '/customers/:id/subscription-calendar',
  validateRequest({
    params: idParamSchema,
    query: customerCalendarQuerySchema,
  }),
  asyncHandler(handleGetCustomerMonthlyCalendar)
);
shopRouter.get(
  '/customers/:id/subscription-estimate',
  validateRequest({
    params: idParamSchema,
    query: customerCalendarQuerySchema,
  }),
  asyncHandler(handleGetCustomerMonthlyEstimate)
);
shopRouter.get(
  '/requirements/daily',
  validateRequest({ query: dailyRequirementsQuerySchema }),
  asyncHandler(handleGetShopDailyRequirements)
);

// ---------------------------------------------------------------------------
// Phase 4: Daily Delivery Generation, Reconciliation, Tracking & Completion
// (Static paths registered before /:id)
// ---------------------------------------------------------------------------
shopRouter.post(
  '/deliveries/generate',
  requireShopModuleEntitlement(PLATFORM_MODULES.DELIVERY),
  requireWritableSubscription,
  validateRequest({ body: generateDeliveriesSchema }),
  asyncHandler(handleGenerateShopDeliveries)
);
shopRouter.post(
  '/deliveries/reconcile',
  requireShopModuleEntitlement(PLATFORM_MODULES.DELIVERY),
  requireWritableSubscription,
  validateRequest({ body: reconcileDeliveriesSchema }),
  asyncHandler(handleReconcileShopDeliveries)
);
shopRouter.get(
  '/deliveries/summary',
  validateRequest({ query: shopDeliverySummaryQuerySchema }),
  asyncHandler(handleGetShopDeliverySummary)
);
shopRouter.post(
  '/deliveries/bulk-complete',
  requireShopModuleEntitlement(PLATFORM_MODULES.DELIVERY),
  requireWritableSubscription,
  validateRequest({ body: bulkCompleteDeliveriesSchema }),
  asyncHandler(handleShopBulkComplete)
);
shopRouter.get(
  '/deliveries',
  validateRequest({ query: shopDeliveriesQuerySchema }),
  asyncHandler(handleListShopDeliveries)
);
shopRouter.get(
  '/deliveries/:id',
  validateRequest({ params: idParamSchema }),
  asyncHandler(handleGetShopDeliveryDetail)
);
shopRouter.post(
  '/deliveries/:id/complete',
  requireShopModuleEntitlement(PLATFORM_MODULES.DELIVERY),
  requireWritableSubscription,
  validateRequest({ params: idParamSchema, body: completeDeliveryStopSchema }),
  asyncHandler(handleShopCompleteStop)
);
shopRouter.post(
  '/deliveries/:id/items',
  requireShopModuleEntitlement(PLATFORM_MODULES.DELIVERY),
  requireWritableSubscription,
  validateRequest({ params: idParamSchema, body: addExtraDeliveryItemSchema }),
  asyncHandler(handleShopAddExtraItem)
);
shopRouter.patch(
  '/deliveries/:id/reassign',
  requireShopModuleEntitlement(PLATFORM_MODULES.DELIVERY),
  requireWritableSubscription,
  validateRequest({ params: idParamSchema, body: reassignDeliveryStopSchema }),
  asyncHandler(handleShopReassignStop)
);
shopRouter.get(
  '/deliveries/:id/history',
  validateRequest({ params: idParamSchema }),
  asyncHandler(handleGetShopStopHistory)
);
shopRouter.post(
  '/delivery-items/:id/complete',
  requireShopModuleEntitlement(PLATFORM_MODULES.DELIVERY),
  requireWritableSubscription,
  validateRequest({ params: idParamSchema, body: completeDeliveryItemSchema }),
  asyncHandler(handleShopCompleteItem)
);
shopRouter.post(
  '/delivery-items/:id/not-delivered',
  requireShopModuleEntitlement(PLATFORM_MODULES.DELIVERY),
  requireWritableSubscription,
  validateRequest({ params: idParamSchema, body: notDeliveredDeliveryItemSchema }),
  asyncHandler(handleShopNotDeliveredItem)
);
shopRouter.post(
  '/delivery-items/:id/cancel',
  requireShopModuleEntitlement(PLATFORM_MODULES.DELIVERY),
  requireWritableSubscription,
  validateRequest({ params: idParamSchema, body: cancelDeliveryItemSchema }),
  asyncHandler(handleShopCancelItem)
);
shopRouter.post(
  '/delivery-items/:id/correct',
  requireShopModuleEntitlement(PLATFORM_MODULES.DELIVERY),
  requireWritableSubscription,
  validateRequest({ params: idParamSchema, body: correctDeliveryItemSchema }),
  asyncHandler(handleShopCorrectItem)
);
shopRouter.get(
  '/customers/:id/deliveries',
  validateRequest({
    params: idParamSchema,
    query: customerDeliveryHistoryQuerySchema,
  }),
  asyncHandler(handleGetCustomerDeliveryHistory)
);

// ---------------------------------------------------------------------------
// Phase 5: Customer Vacations, Temporary Changes, Employee Leave & Holidays
// (Static paths registered before /:id routes)
// ---------------------------------------------------------------------------

// Customer Delivery Exceptions (Vacations, Skips, Quantity Overrides, Extras)
shopRouter.post(
  '/delivery-exceptions/preview',
  validateRequest({ body: previewCustomerDeliveryExceptionSchema }),
  asyncHandler(handlePreviewCustomerDeliveryException)
);
shopRouter.get(
  '/delivery-exceptions',
  validateRequest({ query: shopDeliveryExceptionsQuerySchema }),
  asyncHandler(handleListShopDeliveryExceptions)
);
shopRouter.get(
  '/delivery-exceptions/:id',
  validateRequest({ params: idParamSchema }),
  asyncHandler(handleGetDeliveryExceptionDetail)
);
shopRouter.patch(
  '/delivery-exceptions/:id',
  requireWritableSubscription,
  validateRequest({
    params: idParamSchema,
    body: updateCustomerDeliveryExceptionSchema,
  }),
  asyncHandler(handleUpdateCustomerDeliveryException)
);
shopRouter.post(
  '/delivery-exceptions/:id/cancel',
  requireWritableSubscription,
  validateRequest({
    params: idParamSchema,
    body: cancelCustomerDeliveryExceptionSchema,
  }),
  asyncHandler(handleCancelCustomerDeliveryException)
);
shopRouter.post(
  '/delivery-exceptions/:id/end-early',
  requireWritableSubscription,
  validateRequest({
    params: idParamSchema,
    body: endCustomerDeliveryExceptionEarlySchema,
  }),
  asyncHandler(handleEndCustomerDeliveryExceptionEarly)
);
shopRouter.get(
  '/customers/:id/delivery-exceptions',
  validateRequest({
    params: idParamSchema,
    query: customerExceptionsQuerySchema,
  }),
  asyncHandler(handleListCustomerExceptions)
);
shopRouter.post(
  '/customers/:id/delivery-exceptions',
  requireWritableSubscription,
  validateRequest({
    params: idParamSchema,
    body: createCustomerDeliveryExceptionSchema,
  }),
  asyncHandler(handleCreateCustomerDeliveryException)
);

// Employee Leaves & Temporary Coverage Assignments
shopRouter.post(
  '/employee-leaves/preview',
  validateRequest({ body: previewEmployeeLeaveSchema }),
  asyncHandler(handlePreviewEmployeeLeave)
);
shopRouter.get(
  '/employee-leaves',
  validateRequest({ query: shopEmployeeLeavesQuerySchema }),
  asyncHandler(handleListShopEmployeeLeaves)
);
shopRouter.get(
  '/employee-leaves/:id',
  validateRequest({ params: idParamSchema }),
  asyncHandler(handleGetEmployeeLeaveDetail)
);
shopRouter.patch(
  '/employee-leaves/:id',
  requireWritableSubscription,
  validateRequest({
    params: idParamSchema,
    body: updateEmployeeLeaveSchema,
  }),
  asyncHandler(handleUpdateEmployeeLeave)
);
shopRouter.post(
  '/employee-leaves/:id/cancel',
  requireWritableSubscription,
  validateRequest({
    params: idParamSchema,
    body: cancelEmployeeLeaveSchema,
  }),
  asyncHandler(handleCancelEmployeeLeave)
);
shopRouter.post(
  '/employee-leaves/:id/end-early',
  requireWritableSubscription,
  validateRequest({
    params: idParamSchema,
    body: endEmployeeLeaveEarlySchema,
  }),
  asyncHandler(handleEndEmployeeLeaveEarly)
);
shopRouter.post(
  '/employee-leaves/:id/coverage',
  requireWritableSubscription,
  validateRequest({
    params: idParamSchema,
    body: assignLeaveCoverageSchema,
  }),
  asyncHandler(handleAssignLeaveCoverage)
);
shopRouter.get(
  '/employees/:id/leaves',
  validateRequest({
    params: idParamSchema,
    query: employeeLeavesQuerySchema,
  }),
  asyncHandler(handleListEmployeeLeaves)
);
shopRouter.post(
  '/employees/:id/leaves',
  requireWritableSubscription,
  validateRequest({
    params: idParamSchema,
    body: createEmployeeLeaveSchema,
  }),
  asyncHandler(handleCreateEmployeeLeave)
);
shopRouter.patch(
  '/temporary-assignments/:id',
  requireWritableSubscription,
  validateRequest({
    params: idParamSchema,
    body: updateTemporaryAssignmentSchema,
  }),
  asyncHandler(handleUpdateTemporaryAssignment)
);
shopRouter.post(
  '/temporary-assignments/:id/cancel',
  requireWritableSubscription,
  validateRequest({
    params: idParamSchema,
    body: cancelTemporaryAssignmentSchema,
  }),
  asyncHandler(handleCancelTemporaryAssignment)
);

// Shop Holidays
shopRouter.post(
  '/holidays/preview',
  validateRequest({ body: previewShopHolidaySchema }),
  asyncHandler(handlePreviewShopHoliday)
);
shopRouter.get(
  '/holidays',
  validateRequest({ query: shopHolidaysQuerySchema }),
  asyncHandler(handleListShopHolidays)
);
shopRouter.post(
  '/holidays',
  requireWritableSubscription,
  validateRequest({ body: createShopHolidaySchema }),
  asyncHandler(handleCreateShopHoliday)
);
shopRouter.get(
  '/holidays/:id',
  validateRequest({ params: idParamSchema }),
  asyncHandler(handleGetShopHolidayDetail)
);
shopRouter.patch(
  '/holidays/:id',
  requireWritableSubscription,
  validateRequest({
    params: idParamSchema,
    body: updateShopHolidaySchema,
  }),
  asyncHandler(handleUpdateShopHoliday)
);
shopRouter.post(
  '/holidays/:id/cancel',
  requireWritableSubscription,
  validateRequest({
    params: idParamSchema,
    body: cancelShopHolidaySchema,
  }),
  asyncHandler(handleCancelShopHoliday)
);

// Unified Operations Calendar & Daily Summary
shopRouter.get(
  '/operations/calendar',
  validateRequest({ query: operationsCalendarQuerySchema }),
  asyncHandler(handleGetOperationsCalendar)
);
shopRouter.get(
  '/operations/summary',
  validateRequest({ query: operationsDailySummaryQuerySchema }),
  asyncHandler(handleGetOperationsDailySummary)
);

// ---------------------------------------------------------------------------
// Phase 6: Monthly Billing, Invoices, Payments, Ledger, Expenses & Reports
// (Static paths registered before /:id routes)
// ---------------------------------------------------------------------------

// Billing Periods & Billing Summary
shopRouter.get('/billing-periods', asyncHandler(handleListBillingPeriods));
shopRouter.get(
  '/billing-periods/:month/completeness',
  validateRequest({ params: monthParamSchema, query: completenessQuerySchema }),
  asyncHandler(handleGetBillingCompleteness)
);
shopRouter.post(
  '/billing-periods/:month/close',
  requireWritableSubscription,
  validateRequest({ params: monthParamSchema, body: closeBillingPeriodSchema }),
  asyncHandler(handleCloseBillingPeriod)
);
shopRouter.post(
  '/billing-periods/:month/reopen',
  requireWritableSubscription,
  validateRequest({ params: monthParamSchema, body: reopenBillingPeriodSchema }),
  asyncHandler(handleReopenBillingPeriod)
);
shopRouter.get(
  '/billing/summary',
  validateRequest({ query: billingSummaryQuerySchema }),
  asyncHandler(handleGetBillingSummary)
);

// Invoices & Bulk Billing
shopRouter.post(
  '/invoices/preview',
  validateRequest({ body: previewInvoiceSchema }),
  asyncHandler(handlePreviewInvoice)
);
shopRouter.post(
  '/invoices/generate',
  requireWritableSubscription,
  validateRequest({ body: generateInvoiceSchema }),
  asyncHandler(handleGenerateInvoice)
);
shopRouter.post(
  '/invoices/bulk-generate',
  requireWritableSubscription,
  validateRequest({ body: bulkBillingSchema }),
  asyncHandler(handleBulkGenerateInvoices)
);
shopRouter.get(
  '/invoices/bulk-jobs',
  validateRequest({ query: bulkJobsQuerySchema }),
  asyncHandler(handleListBulkBillingJobs)
);
shopRouter.get(
  '/invoices/bulk-jobs/:id',
  validateRequest({ params: idParamSchema }),
  asyncHandler(handleGetBulkBillingJob)
);
shopRouter.post(
  '/invoices/bulk-jobs/:id/retry',
  requireWritableSubscription,
  validateRequest({ params: idParamSchema, body: retryBulkJobSchema }),
  asyncHandler(handleRetryBulkBillingJob)
);
shopRouter.post(
  '/invoices/bulk-download',
  bulkDownloadRateLimiter,
  validateRequest({ body: bulkInvoiceDownloadSchema }),
  asyncHandler(handleBulkDownloadInvoicesPdf)
);
shopRouter.get(
  '/invoices/export',
  validateRequest({ query: invoiceListQuerySchema }),
  asyncHandler(handleExportInvoicesCsv)
);
shopRouter.get(
  '/invoices',
  validateRequest({ query: invoiceListQuerySchema }),
  asyncHandler(handleListInvoices)
);
shopRouter.get(
  '/invoices/:id/pdf',
  validateRequest({ params: idParamSchema, query: invoicePdfQuerySchema }),
  asyncHandler(handleDownloadInvoicePdf)
);
shopRouter.get(
  '/invoices/:id',
  validateRequest({ params: idParamSchema }),
  asyncHandler(handleGetInvoiceDetail)
);
shopRouter.post(
  '/invoices/:id/void',
  requireWritableSubscription,
  validateRequest({ params: idParamSchema, body: voidInvoiceSchema }),
  asyncHandler(handleVoidInvoice)
);
shopRouter.post(
  '/invoices/:id/reissue',
  requireWritableSubscription,
  validateRequest({ params: idParamSchema, body: reissueInvoiceSchema }),
  asyncHandler(handleReissueInvoice)
);

// Payments, Allocations & Reversals
shopRouter.post(
  '/payments/preview',
  validateRequest({ body: previewPaymentSchema }),
  asyncHandler(handlePreviewPayment)
);
shopRouter.get(
  '/payments/export',
  validateRequest({ query: paymentListQuerySchema }),
  asyncHandler(handleExportPaymentsCsv)
);
shopRouter.get(
  '/payments',
  validateRequest({ query: paymentListQuerySchema }),
  asyncHandler(handleListPayments)
);
shopRouter.post(
  '/payments',
  requireWritableSubscription,
  validateRequest({ body: recordPaymentSchema }),
  asyncHandler(handleRecordPayment)
);
shopRouter.get(
  '/payments/:id/pdf',
  validateRequest({ params: idParamSchema, query: invoicePdfQuerySchema }),
  asyncHandler(handleDownloadPaymentPdf)
);
shopRouter.get(
  '/payments/:id',
  validateRequest({ params: idParamSchema }),
  asyncHandler(handleGetPaymentDetail)
);
shopRouter.post(
  '/payments/:id/allocate',
  requireWritableSubscription,
  validateRequest({ params: idParamSchema, body: allocatePaymentSchema }),
  asyncHandler(handleAllocatePayment)
);
shopRouter.post(
  '/payments/:id/unallocate',
  requireWritableSubscription,
  validateRequest({ params: idParamSchema, body: unallocatePaymentSchema }),
  asyncHandler(handleUnallocatePayment)
);
shopRouter.post(
  '/payments/:id/reverse',
  requireWritableSubscription,
  validateRequest({ params: idParamSchema, body: reversePaymentSchema }),
  asyncHandler(handleReversePayment)
);

// Customer Accounts, Ledgers & Opening Balance Migration
shopRouter.get(
  '/customers/:id/account',
  validateRequest({ params: idParamSchema }),
  asyncHandler(handleGetCustomerAccountOverview)
);
shopRouter.get(
  '/customers/:id/ledger/export',
  validateRequest({ params: idParamSchema, query: customerLedgerQuerySchema }),
  asyncHandler(handleExportCustomerLedgerCsv)
);
shopRouter.get(
  '/customers/:id/ledger',
  validateRequest({ params: idParamSchema, query: customerLedgerQuerySchema }),
  asyncHandler(handleGetCustomerLedger)
);
shopRouter.get(
  '/customers/:id/statement/pdf',
  validateRequest({
    params: idParamSchema,
    query: customerStatementPdfQuerySchema,
  }),
  asyncHandler(handleDownloadCustomerAccountStatementPdf)
);
shopRouter.get(
  '/customers/:id/statement',
  validateRequest({
    params: idParamSchema,
    query: customerStatementQuerySchema,
  }),
  asyncHandler(handleGetCustomerAccountStatement)
);
shopRouter.get(
  '/opening-balances/preview',
  asyncHandler(handlePreviewOpeningBalancesMigration)
);
shopRouter.post(
  '/opening-balances/initialize',
  requireWritableSubscription,
  validateRequest({ body: initializeOpeningBalancesSchema }),
  asyncHandler(handleInitializeOpeningBalances)
);

// Financial Adjustments & Customer Refunds
shopRouter.get(
  '/financial-adjustments',
  validateRequest({ query: adjustmentListQuerySchema }),
  asyncHandler(handleListFinancialAdjustments)
);
shopRouter.post(
  '/financial-adjustments',
  requireWritableSubscription,
  validateRequest({ body: createFinancialAdjustmentSchema }),
  asyncHandler(handleCreateFinancialAdjustment)
);
shopRouter.post(
  '/financial-adjustments/:id/reverse',
  requireWritableSubscription,
  validateRequest({
    params: idParamSchema,
    body: reverseFinancialAdjustmentSchema,
  }),
  asyncHandler(handleReverseFinancialAdjustment)
);
shopRouter.get(
  '/customer-refunds',
  validateRequest({ query: refundListQuerySchema }),
  asyncHandler(handleListCustomerRefunds)
);
shopRouter.get(
  '/customer-refunds/:id/pdf',
  validateRequest({ params: idParamSchema, query: invoicePdfQuerySchema }),
  asyncHandler(handleDownloadCustomerRefundPdf)
);
shopRouter.post(
  '/customer-refunds',
  requireWritableSubscription,
  validateRequest({ body: createCustomerRefundSchema }),
  asyncHandler(handleCreateCustomerRefund)
);

// Expenses & Expense Categories
shopRouter.get('/expense-categories', asyncHandler(handleListExpenseCategories));
shopRouter.post(
  '/expense-categories/initialize-defaults',
  requireWritableSubscription,
  asyncHandler(handleInitializeDefaultExpenseCategories)
);
shopRouter.post(
  '/expense-categories',
  requireWritableSubscription,
  validateRequest({ body: createExpenseCategorySchema }),
  asyncHandler(handleCreateExpenseCategory)
);
shopRouter.patch(
  '/expense-categories/:id',
  requireWritableSubscription,
  validateRequest({ params: idParamSchema, body: updateExpenseCategorySchema }),
  asyncHandler(handleUpdateExpenseCategory)
);
shopRouter.get(
  '/expenses/export',
  validateRequest({ query: expenseListQuerySchema }),
  asyncHandler(handleExportExpensesCsv)
);
shopRouter.get(
  '/expenses',
  validateRequest({ query: expenseListQuerySchema }),
  asyncHandler(handleListExpenses)
);
shopRouter.post(
  '/expenses',
  requireWritableSubscription,
  validateRequest({ body: createExpenseSchema }),
  asyncHandler(handleCreateExpense)
);
shopRouter.get(
  '/expenses/:id',
  validateRequest({ params: idParamSchema }),
  asyncHandler(handleGetExpenseDetail)
);
shopRouter.post(
  '/expenses/:id/reverse',
  requireWritableSubscription,
  validateRequest({ params: idParamSchema, body: reverseExpenseSchema }),
  asyncHandler(handleReverseExpense)
);

// Financial Dashboard, Reports & Read-Only Reconciliation
shopRouter.get(
  '/finance/dashboard',
  validateRequest({ query: financeDashboardQuerySchema }),
  asyncHandler(handleGetFinanceDashboard)
);
shopRouter.get(
  '/finance/reconciliation',
  asyncHandler(handleGetFinancialReconciliation)
);
shopRouter.get(
  '/reports/billing/export',
  validateRequest({ query: billingSummaryQuerySchema }),
  asyncHandler(handleExportBillingReportCsv)
);
shopRouter.get(
  '/reports/billing',
  validateRequest({ query: billingSummaryQuerySchema }),
  asyncHandler(handleGetBillingReport)
);
shopRouter.get(
  '/reports/outstanding-dues/export',
  asyncHandler(handleExportOutstandingDuesCsv)
);
shopRouter.get(
  '/reports/outstanding-dues',
  asyncHandler(handleGetOutstandingDuesReport)
);
shopRouter.get(
  '/reports/collections',
  validateRequest({ query: financeDateRangeQuerySchema }),
  asyncHandler(handleGetCollectionsReport)
);
shopRouter.get('/reports/advances/export', asyncHandler(handleExportAdvancesCsv));
shopRouter.get('/reports/advances', asyncHandler(handleGetAdvancesReport));
shopRouter.get(
  '/reports/expenses',
  validateRequest({ query: financeDateRangeQuerySchema }),
  asyncHandler(handleGetExpensesReport)
);
shopRouter.get(
  '/reports/cash-movement/export',
  validateRequest({ query: financeDateRangeQuerySchema }),
  asyncHandler(handleExportCashMovementCsv)
);
shopRouter.get(
  '/reports/cash-movement',
  validateRequest({ query: financeDateRangeQuerySchema }),
  asyncHandler(handleGetCashMovementReport)
);
shopRouter.get(
  '/reports/unbilled-deliveries/export',
  validateRequest({ query: billingSummaryQuerySchema }),
  asyncHandler(handleExportUnbilledDeliveriesCsv)
);
shopRouter.get(
  '/reports/unbilled-deliveries',
  validateRequest({ query: billingSummaryQuerySchema }),
  asyncHandler(handleGetUnbilledDeliveriesReport)
);
shopRouter.get(
  '/reports/fulfilment-operations/export',
  validateRequest({ query: fulfilmentOperationsReportQuerySchema }),
  asyncHandler(handleExportFulfilmentOperationsCsv)
);
shopRouter.get(
  '/reports/fulfilment-operations',
  validateRequest({ query: fulfilmentOperationsReportQuerySchema }),
  asyncHandler(handleGetFulfilmentOperationsReport)
);

// ---------------------------------------------------------------------------
// Phase 8.13.2: Shop Owner Daily Store Pickup Management
// ---------------------------------------------------------------------------
shopRouter.post(
  '/pickups/generate',
  requireShopModuleEntitlement(PLATFORM_MODULES.PICKUP),
  requireWritableSubscription,
  validateRequest({ body: generatePickupsSchema }),
  asyncHandler(handleShopGeneratePickups)
);
shopRouter.get(
  '/pickups',
  validateRequest({ query: pickupListQuerySchema }),
  asyncHandler(handleShopListPickups)
);
shopRouter.get(
  '/pickups/items/:id/history',
  validateRequest({ params: idParamSchema }),
  asyncHandler(handleShopGetPickupItemHistory)
);
shopRouter.post(
  '/pickups/items/:id/confirm',
  requireShopModuleEntitlement(PLATFORM_MODULES.PICKUP),
  requireWritableSubscription,
  validateRequest({ params: idParamSchema, body: confirmPickupItemSchema }),
  asyncHandler(handleShopConfirmPickupItem)
);
shopRouter.post(
  '/pickups/items/:id/not-collected',
  requireShopModuleEntitlement(PLATFORM_MODULES.PICKUP),
  requireWritableSubscription,
  validateRequest({ params: idParamSchema, body: notCollectedPickupItemSchema }),
  asyncHandler(handleShopMarkPickupNotCollected)
);
shopRouter.post(
  '/pickups/items/:id/cancel',
  requireShopModuleEntitlement(PLATFORM_MODULES.PICKUP),
  requireWritableSubscription,
  validateRequest({ params: idParamSchema, body: cancelPickupItemSchema }),
  asyncHandler(handleShopCancelPickupItem)
);
shopRouter.post(
  '/pickups/items/:id/undo',
  requireShopModuleEntitlement(PLATFORM_MODULES.PICKUP),
  requireWritableSubscription,
  validateRequest({ params: idParamSchema, body: undoPickupItemSchema }),
  asyncHandler(handleShopUndoPickupItem)
);
shopRouter.post(
  '/pickups/stops/:id/extra',
  requireShopModuleEntitlement(PLATFORM_MODULES.PICKUP),
  requireWritableSubscription,
  validateRequest({ params: idParamSchema, body: addExtraPickupItemSchema }),
  asyncHandler(handleShopAddExtraPickupItem)
);

// ---------------------------------------------------------------------------
// Phase 8.13.3: Hybrid Fulfilment Preview & Pending Occurrence Mode Switch
// ---------------------------------------------------------------------------
shopRouter.post(
  '/customers/:id/fulfilment-preview',
  validateRequest({ params: idParamSchema, body: previewFulfilmentScheduleSchema }),
  asyncHandler(handleShopPreviewFulfilmentSchedule)
);
shopRouter.post(
  '/delivery-items/:id/switch-fulfilment',
  requireWritableSubscription,
  validateRequest({ params: idParamSchema, body: switchOccurrenceFulfilmentSchema }),
  asyncHandler(handleShopSwitchOccurrenceFulfilment)
);

// ---------------------------------------------------------------------------
// Phase 8.14.1 + 8.14.2: Walk-in POS Architecture, Catalog & Billing Preview
// ---------------------------------------------------------------------------
shopRouter.get('/pos/foundation', asyncHandler(handleGetShopPosFoundation));
shopRouter.get(
  '/pos/catalog',
  requireShopModuleEntitlement(PLATFORM_MODULES.POS),
  validateRequest({ query: posCatalogQuerySchema }),
  asyncHandler(handleGetShopPosCatalog)
);
shopRouter.get(
  '/pos/customers',
  requireShopModuleEntitlement(PLATFORM_MODULES.POS),
  validateRequest({ query: posCustomersQuerySchema }),
  asyncHandler(handleSearchShopPosCustomers)
);
shopRouter.post(
  '/pos/preview',
  requireShopModuleEntitlement(PLATFORM_MODULES.POS),
  validateRequest({ body: posBillingPreviewSchema }),
  asyncHandler(handlePreviewShopPosBilling)
);

// ---------------------------------------------------------------------------
// Phase 9.7.2: In-App Notification Foundation (accessible even if subscription expired; no create endpoint)
// ---------------------------------------------------------------------------
shopRouter.get(
  '/notifications',
  validateRequest({ query: notificationListQuerySchema }),
  asyncHandler(handleListNotifications)
);
shopRouter.get(
  '/notifications/unread-count',
  asyncHandler(handleGetNotificationUnreadCount)
);
shopRouter.post(
  '/notifications/read-all',
  validateRequest({ body: markAllNotificationsReadSchema }),
  asyncHandler(handleMarkAllNotificationsRead)
);
shopRouter.get(
  '/notifications/preferences',
  asyncHandler(handleGetNotificationPreferences)
);
shopRouter.patch(
  '/notifications/preferences',
  validateRequest({ body: updateNotificationPreferencesSchema }),
  asyncHandler(handleUpdateNotificationPreferences)
);
shopRouter.get(
  '/notifications/devices',
  asyncHandler(handleListNotificationDevices)
);
shopRouter.post(
  '/notifications/devices',
  validateRequest({ body: registerNotificationDeviceSchema }),
  asyncHandler(handleRegisterNotificationDevice)
);
shopRouter.delete(
  '/notifications/devices/:deviceId',
  validateRequest({ params: notificationDeviceParamSchema }),
  asyncHandler(handleRevokeNotificationDevice)
);
shopRouter.patch(
  '/notifications/:id/read',
  validateRequest({ params: idParamSchema }),
  asyncHandler(handleMarkNotificationRead)
);







