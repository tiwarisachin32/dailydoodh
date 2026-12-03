import type { Request, Response } from 'express';
import {
  USER_ROLES,
  type EmployeeLeaveType,
  type ExceptionApplicableShift,
  type LeaveReplacementStrategy,
  type TemporaryAssignmentScope,
} from '../constants/domain.ts';
import {
  assignLeaveCoverage,
  cancelEmployeeLeave,
  cancelTemporaryAssignment,
  createEmployeeLeaveWithCoverage,
  endEmployeeLeaveEarly,
  getEmployeeLeaveDetail,
  listEmployeeLeaves,
  listShopEmployeeLeaves,
  previewEmployeeLeave,
  updateEmployeeLeave,
  updateTemporaryAssignment,
} from '../services/employeeLeaveService.ts';
import { sendSuccess } from '../utils/response.ts';

type ReqWithValidatedQuery = Request & { validatedQuery?: Record<string, unknown> };

function getQueryObject(req: Request): Record<string, unknown> {
  return ((req as ReqWithValidatedQuery).validatedQuery ?? req.query) as Record<
    string,
    unknown
  >;
}

export async function handleListEmployeeLeaves(
  req: Request,
  res: Response
): Promise<void> {
  const q = getQueryObject(req);
  const result = await listEmployeeLeaves(req.tenantShopId!, req.params.id, {
    status: q.status as 'ALL' | 'SCHEDULED' | 'CANCELLED' | undefined,
  });
  sendSuccess(res, result);
}

export async function handleListShopEmployeeLeaves(
  req: Request,
  res: Response
): Promise<void> {
  const q = getQueryObject(req);
  const result = await listShopEmployeeLeaves(req.tenantShopId!, {
    employeeId: q.employeeId as string | undefined,
    status: q.status as 'ALL' | 'SCHEDULED' | 'CANCELLED' | undefined,
    fromDate: q.fromDate as string | undefined,
    toDate: q.toDate as string | undefined,
    page: typeof q.page === 'number' ? q.page : 1,
    limit: typeof q.limit === 'number' ? q.limit : 30,
  });
  sendSuccess(res, result);
}

export async function handleGetEmployeeLeaveDetail(
  req: Request,
  res: Response
): Promise<void> {
  const result = await getEmployeeLeaveDetail(req.tenantShopId!, req.params.id);
  sendSuccess(res, result);
}

export async function handlePreviewEmployeeLeave(
  req: Request,
  res: Response
): Promise<void> {
  const body = req.body as {
    employeeId: string;
    startDate: string;
    endDateInclusive: string;
    applicableShift?: ExceptionApplicableShift;
    excludeLeaveId?: string;
  };
  const result = await previewEmployeeLeave(req.tenantShopId!, body);
  sendSuccess(res, result);
}

export async function handleCreateEmployeeLeave(
  req: Request,
  res: Response
): Promise<void> {
  const body = req.body as {
    startDate: string;
    endDateInclusive: string;
    applicableShift?: ExceptionApplicableShift;
    leaveType?: EmployeeLeaveType;
    reason: string;
    notes?: string | null;
    replacementStrategy?: LeaveReplacementStrategy;
    replacementEmployeeId?: string | null;
    customerAssignments?: Array<{
      customerId: string;
      replacementEmployeeId: string | null;
    }>;
    routeAssignments?: Array<{
      routeId: string;
      replacementEmployeeId: string | null;
    }>;
    splitAssignments?: Array<{
      assignmentScope: TemporaryAssignmentScope;
      customerId?: string | null;
      routeId?: string | null;
      replacementEmployeeId: string | null;
    }>;
    autoReconcileToday?: boolean;
    operationId?: string;
    idempotencyKey?: string;
  };
  const result = await createEmployeeLeaveWithCoverage({
    shopId: req.tenantShopId!,
    actorUserId: req.auth!.user._id,
    actorRole: USER_ROLES.SHOP_OWNER,
    input: {
      ...body,
      employeeId: req.params.id,
      replacementEmployeeId: body.replacementEmployeeId || null,
    },
  });
  sendSuccess(res, result, 201);
}

export async function handleUpdateEmployeeLeave(
  req: Request,
  res: Response
): Promise<void> {
  const body = req.body as {
    startDate?: string;
    endDateInclusive?: string;
    applicableShift?: ExceptionApplicableShift;
    leaveType?: EmployeeLeaveType;
    reason?: string;
    notes?: string | null;
    expectedVersion?: number;
  };
  const result = await updateEmployeeLeave({
    shopId: req.tenantShopId!,
    leaveId: req.params.id,
    actorUserId: req.auth!.user._id,
    actorRole: USER_ROLES.SHOP_OWNER,
    input: body,
  });
  sendSuccess(res, result);
}

export async function handleCancelEmployeeLeave(
  req: Request,
  res: Response
): Promise<void> {
  const body = req.body as { reason?: string; expectedVersion?: number };
  const result = await cancelEmployeeLeave({
    shopId: req.tenantShopId!,
    leaveId: req.params.id,
    actorUserId: req.auth!.user._id,
    actorRole: USER_ROLES.SHOP_OWNER,
    reason: body.reason,
    expectedVersion: body.expectedVersion,
  });
  sendSuccess(res, result);
}

export async function handleEndEmployeeLeaveEarly(
  req: Request,
  res: Response
): Promise<void> {
  const body = req.body as {
    endDateInclusive?: string;
    reason?: string;
    expectedVersion?: number;
  };
  const result = await endEmployeeLeaveEarly({
    shopId: req.tenantShopId!,
    leaveId: req.params.id,
    actorUserId: req.auth!.user._id,
    actorRole: USER_ROLES.SHOP_OWNER,
    endDateInclusive: body.endDateInclusive,
    reason: body.reason,
    expectedVersion: body.expectedVersion,
  });
  sendSuccess(res, result);
}

export async function handleAssignLeaveCoverage(
  req: Request,
  res: Response
): Promise<void> {
  const body = req.body as {
    replacementStrategy: LeaveReplacementStrategy;
    replacementEmployeeId?: string | null;
    customerAssignments?: Array<{
      customerId: string;
      replacementEmployeeId: string | null;
    }>;
    routeAssignments?: Array<{
      routeId: string;
      replacementEmployeeId: string | null;
    }>;
    splitAssignments?: Array<{
      assignmentScope: TemporaryAssignmentScope;
      customerId?: string | null;
      routeId?: string | null;
      replacementEmployeeId: string | null;
    }>;
    replaceExisting?: boolean;
  };
  const result = await assignLeaveCoverage({
    shopId: req.tenantShopId!,
    leaveId: req.params.id,
    actorUserId: req.auth!.user._id,
    actorRole: USER_ROLES.SHOP_OWNER,
    input: {
      ...body,
      replacementEmployeeId: body.replacementEmployeeId || null,
    },
  });
  sendSuccess(res, result);
}

export async function handleUpdateTemporaryAssignment(
  req: Request,
  res: Response
): Promise<void> {
  const body = req.body as {
    replacementEmployeeId: string | null;
    reason?: string;
    expectedVersion?: number;
  };
  const result = await updateTemporaryAssignment({
    shopId: req.tenantShopId!,
    assignmentId: req.params.id,
    actorUserId: req.auth!.user._id,
    actorRole: USER_ROLES.SHOP_OWNER,
    input: body,
  });
  sendSuccess(res, result);
}

export async function handleCancelTemporaryAssignment(
  req: Request,
  res: Response
): Promise<void> {
  const body = req.body as { reason?: string };
  const result = await cancelTemporaryAssignment({
    shopId: req.tenantShopId!,
    assignmentId: req.params.id,
    actorUserId: req.auth!.user._id,
    actorRole: USER_ROLES.SHOP_OWNER,
    reason: body.reason,
  });
  sendSuccess(res, result);
}
