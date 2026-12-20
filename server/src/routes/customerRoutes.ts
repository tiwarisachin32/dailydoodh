import { Router } from 'express';
import { USER_ROLES } from '../constants/domain.ts';
import {
  handleCancelCustomerMilkRequest,
  handleGetCustomerBillsInvoiceDetail,
  handleGetCustomerBillsInvoicePdf,
  handleGetCustomerBillsPaymentReceiptPdf,
  handleGetCustomerBillsRefundReceiptPdf,
  handleGetCustomerBillsStatement,
  handleGetCustomerBillsStatementPdf,
  handleGetCustomerBillsSummary,
  handleGetCustomerMilkRequestOptions,
  handleGetCustomerPortalCalendar,
  handleGetCustomerPortalDashboard,
  handleGetCustomerPortalProfile,
  handleGetCustomerPortalSubscriptions,
  handleListCustomerBillsInvoices,
  handleListCustomerBillsPayments,
  handleListCustomerBillsRefunds,
  handleListCustomerMilkRequests,
  handlePreviewCustomerMilkRequest,
  handleSubmitCustomerMilkRequest,
} from '../controllers/customerPortalController.ts';
import {
  authenticate,
  requirePasswordChanged,
  requireRoles,
} from '../middleware/auth.ts';
import { requireDatabase } from '../middleware/dbReady.ts';
import { attachSubscriptionState } from '../middleware/subscription.ts';
import { requireTenantScope } from '../middleware/tenant.ts';
import { validateRequest } from '../middleware/validate.ts';
import { assertCustomerPortalFeatureEnabled } from '../services/customerPortalAuthService.ts';
import { asyncHandler } from '../utils/asyncHandler.ts';
import {
  customerBillsPaginationQuerySchema,
  customerBillsPdfQuerySchema,
  customerBillsStatementPdfQuerySchema,
  customerBillsStatementQuerySchema,
  customerMilkRequestListQuerySchema,
  customerMilkRequestSubmitSchema,
  customerPortalCalendarQuerySchema,
  idParamSchema,
} from '../validators/schemas.ts';

export const customerRouter = Router();

customerRouter.use(
  (_req, _res, next) => {
    try {
      assertCustomerPortalFeatureEnabled();
      next();
    } catch (error) {
      next(error);
    }
  },
  requireDatabase,
  authenticate,
  requirePasswordChanged,
  requireRoles(USER_ROLES.CUSTOMER),
  requireTenantScope,
  attachSubscriptionState
);

// Phase 8.15.1–8.15.3 customer self-service endpoints.
// Shop approvals, configurable cutoff policies, bills & payments are deferred to later phases.
customerRouter.get('/profile', asyncHandler(handleGetCustomerPortalProfile));
customerRouter.get('/dashboard', asyncHandler(handleGetCustomerPortalDashboard));
customerRouter.get(
  '/subscriptions',
  asyncHandler(handleGetCustomerPortalSubscriptions)
);
customerRouter.get(
  '/calendar',
  validateRequest({ query: customerPortalCalendarQuerySchema }),
  asyncHandler(handleGetCustomerPortalCalendar)
);
customerRouter.get(
  '/requests/options',
  asyncHandler(handleGetCustomerMilkRequestOptions)
);
customerRouter.get(
  '/requests',
  validateRequest({ query: customerMilkRequestListQuerySchema }),
  asyncHandler(handleListCustomerMilkRequests)
);
customerRouter.post(
  '/requests/preview',
  validateRequest({ body: customerMilkRequestSubmitSchema }),
  asyncHandler(handlePreviewCustomerMilkRequest)
);
customerRouter.post(
  '/requests',
  validateRequest({ body: customerMilkRequestSubmitSchema }),
  asyncHandler(handleSubmitCustomerMilkRequest)
);
customerRouter.post(
  '/requests/:id/cancel',
  validateRequest({ params: idParamSchema }),
  asyncHandler(handleCancelCustomerMilkRequest)
);

// Phase 8.15.5: Strictly read-only customer bills, invoices, payments, refunds, statements & PDFs
customerRouter.get(
  '/bills/summary',
  asyncHandler(handleGetCustomerBillsSummary)
);
customerRouter.get(
  '/bills/invoices',
  validateRequest({ query: customerBillsPaginationQuerySchema }),
  asyncHandler(handleListCustomerBillsInvoices)
);
customerRouter.get(
  '/bills/invoices/:id',
  validateRequest({ params: idParamSchema }),
  asyncHandler(handleGetCustomerBillsInvoiceDetail)
);
customerRouter.get(
  '/bills/invoices/:id/pdf',
  validateRequest({ params: idParamSchema, query: customerBillsPdfQuerySchema }),
  asyncHandler(handleGetCustomerBillsInvoicePdf)
);
customerRouter.get(
  '/bills/payments',
  validateRequest({ query: customerBillsPaginationQuerySchema }),
  asyncHandler(handleListCustomerBillsPayments)
);
customerRouter.get(
  '/bills/payments/:id/pdf',
  validateRequest({ params: idParamSchema, query: customerBillsPdfQuerySchema }),
  asyncHandler(handleGetCustomerBillsPaymentReceiptPdf)
);
customerRouter.get(
  '/bills/refunds',
  validateRequest({ query: customerBillsPaginationQuerySchema }),
  asyncHandler(handleListCustomerBillsRefunds)
);
customerRouter.get(
  '/bills/refunds/:id/pdf',
  validateRequest({ params: idParamSchema, query: customerBillsPdfQuerySchema }),
  asyncHandler(handleGetCustomerBillsRefundReceiptPdf)
);
customerRouter.get(
  '/bills/statement',
  validateRequest({ query: customerBillsStatementQuerySchema }),
  asyncHandler(handleGetCustomerBillsStatement)
);
customerRouter.get(
  '/bills/statement/pdf',
  validateRequest({ query: customerBillsStatementPdfQuerySchema }),
  asyncHandler(handleGetCustomerBillsStatementPdf)
);
