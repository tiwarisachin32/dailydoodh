import type { Request, Response } from 'express';
import {
  enableCustomerPortalAccess,
  getCustomerPortalAccessSummary,
  getCustomerPortalProfile,
  reactivateCustomerPortalAccess,
  resetCustomerPortalPassword,
  suspendCustomerPortalAccess,
} from '../services/customerPortalAuthService.ts';
import {
  getCustomerPortalCalendar,
  getCustomerPortalDashboard,
  getCustomerPortalSubscriptions,
} from '../services/customerPortalDataService.ts';
import {
  cancelCustomerMilkRequest,
  getCustomerMilkRequestOptions,
  listCustomerMilkRequests,
  previewCustomerMilkRequest,
  submitCustomerMilkRequest,
  type CustomerMilkRequestSubmitInput,
} from '../services/customerMilkRequestService.ts';
import {
  approveAndApplyCustomerMilkRequest,
  listShopCustomerRequests,
  rejectCustomerMilkRequest,
} from '../services/customerRequestApprovalService.ts';
import {
  getShopCustomerRequestPolicy,
  updateShopCustomerRequestPolicy,
  type UpdateCustomerRequestPolicyInput,
} from '../services/customerRequestPolicyService.ts';
import {
  CUSTOMER_REQUEST_APPROVAL_SOURCES,
  USER_ROLES,
  type CustomerMilkRequestStatus,
  type CustomerMilkRequestType,
  type ExceptionApplicableShift,
} from '../constants/domain.ts';
import {
  getCustomerBillsOverview,
  getCustomerInvoiceDetail,
  getCustomerInvoicePdf,
  getCustomerPaymentReceiptPdf,
  getCustomerRefundReceiptPdf,
  getCustomerStatementPdf,
  getCustomerStatementSummary,
  listCustomerInvoices,
  listCustomerPayments,
  listCustomerRefunds,
} from '../services/customerBillsService.ts';
import { sanitizeDownloadFilename } from '../utils/pdfShared.ts';
import { sendSuccess } from '../utils/response.ts';

// ---------------------------------------------------------------------------
// Shop Owner: Customer App Access Management
// ---------------------------------------------------------------------------
export async function handleGetCustomerPortalAccess(
  req: Request,
  res: Response
): Promise<void> {
  const access = await getCustomerPortalAccessSummary(
    req.tenantShopId!,
    req.params.id
  );
  sendSuccess(res, { access });
}

export async function handleEnableCustomerPortalAccess(
  req: Request,
  res: Response
): Promise<void> {
  const result = await enableCustomerPortalAccess(
    req.tenantShopId!,
    req.params.id,
    req.auth!.user._id
  );
  sendSuccess(res, result, 201);
}

export async function handleResetCustomerPortalPassword(
  req: Request,
  res: Response
): Promise<void> {
  const result = await resetCustomerPortalPassword(
    req.tenantShopId!,
    req.params.id,
    req.auth!.user._id
  );
  sendSuccess(res, result);
}

export async function handleSuspendCustomerPortalAccess(
  req: Request,
  res: Response
): Promise<void> {
  const { reason } = (req.body ?? {}) as { reason?: string | null };
  const access = await suspendCustomerPortalAccess(
    req.tenantShopId!,
    req.params.id,
    req.auth!.user._id,
    reason
  );
  sendSuccess(res, { access });
}

export async function handleReactivateCustomerPortalAccess(
  req: Request,
  res: Response
): Promise<void> {
  const access = await reactivateCustomerPortalAccess(
    req.tenantShopId!,
    req.params.id,
    req.auth!.user._id
  );
  sendSuccess(res, { access });
}

// ---------------------------------------------------------------------------
// Shop Owner: Customer Milk Request Approvals & Cutoff Policy (Phase 8.15.4)
// ---------------------------------------------------------------------------
export async function handleListShopCustomerRequests(
  req: Request,
  res: Response
): Promise<void> {
  const validatedQuery = (
    req as Request & {
      validatedQuery?: {
        status?: 'ALL' | CustomerMilkRequestStatus;
        requestType?: 'ALL' | CustomerMilkRequestType;
        shift?: 'ALL' | ExceptionApplicableShift;
        customerId?: string;
        page?: number;
        limit?: number;
      };
    }
  ).validatedQuery;
  const result = await listShopCustomerRequests(
    req.tenantShopId!,
    validatedQuery
  );
  sendSuccess(res, result);
}

export async function handleGetShopCustomerRequestPolicy(
  req: Request,
  res: Response
): Promise<void> {
  const result = await getShopCustomerRequestPolicy(req.tenantShopId!);
  sendSuccess(res, result);
}

export async function handleUpdateShopCustomerRequestPolicy(
  req: Request,
  res: Response
): Promise<void> {
  const result = await updateShopCustomerRequestPolicy({
    shopId: req.tenantShopId!,
    actorUserId: String(req.auth!.user._id),
    input: req.body as UpdateCustomerRequestPolicyInput,
  });
  sendSuccess(res, result);
}

export async function handleApproveShopCustomerRequest(
  req: Request,
  res: Response
): Promise<void> {
  const { note } = (req.body ?? {}) as { note?: string };
  const result = await approveAndApplyCustomerMilkRequest({
    shopId: req.tenantShopId!,
    requestId: req.params.id,
    actorUserId: req.auth!.user._id,
    actorRole: USER_ROLES.SHOP_OWNER,
    approvalSource: CUSTOMER_REQUEST_APPROVAL_SOURCES.MANUAL,
    note: note ?? null,
  });
  sendSuccess(res, result);
}

export async function handleRejectShopCustomerRequest(
  req: Request,
  res: Response
): Promise<void> {
  const { rejectionReason } = (req.body ?? {}) as { rejectionReason: string };
  const result = await rejectCustomerMilkRequest({
    shopId: req.tenantShopId!,
    requestId: req.params.id,
    actorUserId: req.auth!.user._id,
    rejectionReason,
  });
  sendSuccess(res, result);
}

// ---------------------------------------------------------------------------
// Customer Portal: Authenticated Self-Service (Phases 8.15.1–8.15.3)
// Identity is always derived exclusively from req.auth / req.tenantShopId.
// ---------------------------------------------------------------------------
export async function handleGetCustomerPortalProfile(
  req: Request,
  res: Response
): Promise<void> {
  const profile = await getCustomerPortalProfile(
    String(req.auth!.user._id),
    req.tenantShopId!
  );
  sendSuccess(res, profile);
}

export async function handleGetCustomerPortalDashboard(
  req: Request,
  res: Response
): Promise<void> {
  const dashboard = await getCustomerPortalDashboard(
    String(req.auth!.user._id),
    req.tenantShopId!
  );
  sendSuccess(res, dashboard);
}

export async function handleGetCustomerPortalSubscriptions(
  req: Request,
  res: Response
): Promise<void> {
  const subscriptions = await getCustomerPortalSubscriptions(
    String(req.auth!.user._id),
    req.tenantShopId!
  );
  sendSuccess(res, subscriptions);
}

export async function handleGetCustomerPortalCalendar(
  req: Request,
  res: Response
): Promise<void> {
  const validatedQuery = (
    req as Request & { validatedQuery?: { month?: string } }
  ).validatedQuery;
  const calendar = await getCustomerPortalCalendar(
    String(req.auth!.user._id),
    req.tenantShopId!,
    validatedQuery?.month
  );
  sendSuccess(res, calendar);
}

export async function handleGetCustomerMilkRequestOptions(
  req: Request,
  res: Response
): Promise<void> {
  const options = await getCustomerMilkRequestOptions(
    String(req.auth!.user._id),
    req.tenantShopId!
  );
  sendSuccess(res, options);
}

export async function handleListCustomerMilkRequests(
  req: Request,
  res: Response
): Promise<void> {
  const validatedQuery = (
    req as Request & {
      validatedQuery?: {
        status?: 'ALL' | CustomerMilkRequestStatus;
        limit?: number;
      };
    }
  ).validatedQuery;
  const result = await listCustomerMilkRequests(
    String(req.auth!.user._id),
    req.tenantShopId!,
    validatedQuery
  );
  sendSuccess(res, result);
}

export async function handlePreviewCustomerMilkRequest(
  req: Request,
  res: Response
): Promise<void> {
  const result = await previewCustomerMilkRequest(
    String(req.auth!.user._id),
    req.tenantShopId!,
    req.body as CustomerMilkRequestSubmitInput
  );
  sendSuccess(res, result);
}

export async function handleSubmitCustomerMilkRequest(
  req: Request,
  res: Response
): Promise<void> {
  const result = await submitCustomerMilkRequest(
    String(req.auth!.user._id),
    req.tenantShopId!,
    req.body as CustomerMilkRequestSubmitInput
  );
  sendSuccess(res, result, result.replayed ? 200 : 201);
}

export async function handleCancelCustomerMilkRequest(
  req: Request,
  res: Response
): Promise<void> {
  const result = await cancelCustomerMilkRequest(
    String(req.auth!.user._id),
    req.tenantShopId!,
    req.params.id
  );
  sendSuccess(res, result);
}

// ---------------------------------------------------------------------------
// Customer Portal: Strictly Read-Only Bills, Invoices, Payments & PDFs (8.15.5)
// ---------------------------------------------------------------------------
function sendPdfResponse(
  res: Response,
  buffer: Buffer,
  filename: string,
  downloadParam: string | undefined,
  fallbackBase: string
): void {
  const isDownload = downloadParam === '1' || downloadParam === 'true';
  const safeFilename = sanitizeDownloadFilename(filename, '.pdf', fallbackBase);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `${isDownload ? 'attachment' : 'inline'}; filename="${safeFilename}"`
  );
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.status(200).send(buffer);
}

export async function handleGetCustomerBillsSummary(
  req: Request,
  res: Response
): Promise<void> {
  const result = await getCustomerBillsOverview(
    String(req.auth!.user._id),
    req.tenantShopId!
  );
  sendSuccess(res, result);
}

export async function handleListCustomerBillsInvoices(
  req: Request,
  res: Response
): Promise<void> {
  const validatedQuery = (
    req as Request & { validatedQuery?: { page?: number; limit?: number } }
  ).validatedQuery;
  const result = await listCustomerInvoices(
    String(req.auth!.user._id),
    req.tenantShopId!,
    validatedQuery
  );
  sendSuccess(res, result);
}

export async function handleGetCustomerBillsInvoiceDetail(
  req: Request,
  res: Response
): Promise<void> {
  const result = await getCustomerInvoiceDetail(
    String(req.auth!.user._id),
    req.tenantShopId!,
    req.params.id
  );
  sendSuccess(res, result);
}

export async function handleGetCustomerBillsInvoicePdf(
  req: Request,
  res: Response
): Promise<void> {
  const validatedQuery = (
    req as Request & { validatedQuery?: { download?: string } }
  ).validatedQuery;
  const { buffer, filename } = await getCustomerInvoicePdf(
    String(req.auth!.user._id),
    req.tenantShopId!,
    req.params.id
  );
  sendPdfResponse(res, buffer, filename, validatedQuery?.download, 'invoice');
}

export async function handleListCustomerBillsPayments(
  req: Request,
  res: Response
): Promise<void> {
  const validatedQuery = (
    req as Request & { validatedQuery?: { page?: number; limit?: number } }
  ).validatedQuery;
  const result = await listCustomerPayments(
    String(req.auth!.user._id),
    req.tenantShopId!,
    validatedQuery
  );
  sendSuccess(res, result);
}

export async function handleGetCustomerBillsPaymentReceiptPdf(
  req: Request,
  res: Response
): Promise<void> {
  const validatedQuery = (
    req as Request & { validatedQuery?: { download?: string } }
  ).validatedQuery;
  const { buffer, filename } = await getCustomerPaymentReceiptPdf(
    String(req.auth!.user._id),
    req.tenantShopId!,
    req.params.id
  );
  sendPdfResponse(
    res,
    buffer,
    filename,
    validatedQuery?.download,
    'payment-receipt'
  );
}

export async function handleListCustomerBillsRefunds(
  req: Request,
  res: Response
): Promise<void> {
  const validatedQuery = (
    req as Request & { validatedQuery?: { page?: number; limit?: number } }
  ).validatedQuery;
  const result = await listCustomerRefunds(
    String(req.auth!.user._id),
    req.tenantShopId!,
    validatedQuery
  );
  sendSuccess(res, result);
}

export async function handleGetCustomerBillsRefundReceiptPdf(
  req: Request,
  res: Response
): Promise<void> {
  const validatedQuery = (
    req as Request & { validatedQuery?: { download?: string } }
  ).validatedQuery;
  const { buffer, filename } = await getCustomerRefundReceiptPdf(
    String(req.auth!.user._id),
    req.tenantShopId!,
    req.params.id
  );
  sendPdfResponse(
    res,
    buffer,
    filename,
    validatedQuery?.download,
    'refund-receipt'
  );
}

export async function handleGetCustomerBillsStatement(
  req: Request,
  res: Response
): Promise<void> {
  const validatedQuery = (
    req as Request & { validatedQuery?: { fromDate?: string; toDate?: string } }
  ).validatedQuery;
  const result = await getCustomerStatementSummary(
    String(req.auth!.user._id),
    req.tenantShopId!,
    validatedQuery
  );
  sendSuccess(res, result);
}

export async function handleGetCustomerBillsStatementPdf(
  req: Request,
  res: Response
): Promise<void> {
  const validatedQuery = (
    req as Request & {
      validatedQuery?: { fromDate?: string; toDate?: string; download?: string };
    }
  ).validatedQuery;
  const { buffer, filename } = await getCustomerStatementPdf(
    String(req.auth!.user._id),
    req.tenantShopId!,
    {
      fromDate: validatedQuery?.fromDate,
      toDate: validatedQuery?.toDate,
    }
  );
  sendPdfResponse(res, buffer, filename, validatedQuery?.download, 'statement');
}
