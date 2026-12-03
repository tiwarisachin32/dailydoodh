import type { ClientSession, Types } from 'mongoose';
import { AuditLogModel } from '../models/AuditLog.ts';
import { sanitizeAuditMetadata } from '../utils/sanitize.ts';

export interface RecordAuditParams {
  shopId?: Types.ObjectId | string | null;
  actorUserId: Types.ObjectId | string;
  action: string;
  entityType: string;
  entityId: string;
  metadata?: Record<string, unknown>;
  session?: ClientSession;
}

export async function recordAuditLog({
  shopId = null,
  actorUserId,
  action,
  entityType,
  entityId,
  metadata,
  session,
}: RecordAuditParams): Promise<void> {
  const safeMetadata = sanitizeAuditMetadata(metadata);
  const doc = {
    shopId: shopId ?? null,
    actorUserId,
    action,
    entityType,
    entityId,
    safeMetadata,
  };

  if (session) {
    await AuditLogModel.create([doc], { session });
  } else {
    await AuditLogModel.create(doc);
  }
}
