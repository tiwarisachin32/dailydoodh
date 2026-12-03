import mongoose, { type ClientSession, type Types } from 'mongoose';
import type {
  OperationalEventEntityType,
  OperationalEventType,
  UserRole,
} from '../constants/domain.ts';
import { OperationalExceptionEventModel } from '../models/OperationalExceptionEvent.ts';
import { recordAuditLog } from './auditService.ts';

export async function recordOperationalEvent(params: {
  shopId: Types.ObjectId | string;
  entityType: OperationalEventEntityType;
  entityId: Types.ObjectId | string;
  customerId?: Types.ObjectId | string | null;
  employeeId?: Types.ObjectId | string | null;
  actorUserId: Types.ObjectId | string;
  actorRole: UserRole;
  eventType: OperationalEventType;
  effectiveStartDate: string;
  effectiveEndDateInclusive: string;
  previousValues?: Record<string, unknown> | null;
  newValues?: Record<string, unknown> | null;
  reason?: string | null;
  operationId?: string | null;
  session?: ClientSession;
}): Promise<void> {
  await OperationalExceptionEventModel.create(
    [
      {
        shopId: new mongoose.Types.ObjectId(String(params.shopId)),
        entityType: params.entityType,
        entityId: new mongoose.Types.ObjectId(String(params.entityId)),
        relatedCustomerId: params.customerId
          ? new mongoose.Types.ObjectId(String(params.customerId))
          : null,
        relatedEmployeeId: params.employeeId
          ? new mongoose.Types.ObjectId(String(params.employeeId))
          : null,
        actorUserId: new mongoose.Types.ObjectId(String(params.actorUserId)),
        actorRole: params.actorRole,
        eventType: params.eventType,
        effectiveStartDate: params.effectiveStartDate,
        effectiveEndDate: params.effectiveEndDateInclusive,
        previousValues: params.previousValues ?? null,
        newValues: params.newValues ?? null,
        reason: params.reason ?? null,
        operationId: params.operationId ?? null,
      },
    ],
    params.session ? { session: params.session } : undefined
  );

  await recordAuditLog({
    shopId: params.shopId,
    actorUserId: params.actorUserId,
    action: params.eventType,
    entityType: params.entityType,
    entityId: String(params.entityId),
    metadata: {
      customerId: params.customerId ? String(params.customerId) : null,
      employeeId: params.employeeId ? String(params.employeeId) : null,
      effectiveStartDate: params.effectiveStartDate,
      effectiveEndDateInclusive: params.effectiveEndDateInclusive,
      reason: params.reason ?? null,
      operationId: params.operationId ?? null,
    },
    session: params.session,
  });
}
