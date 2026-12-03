import type { ClientSession, Types } from 'mongoose';
import { DeliveryOperationRequestModel } from '../models/DeliveryOperationRequest.ts';
import { computeOperationPayloadHash } from '../utils/deliveryMath.ts';
import { AppError } from '../utils/errors.ts';

export interface IdempotentOperationInput {
  shopId: Types.ObjectId | string;
  actorUserId: Types.ObjectId | string;
  operationType: string;
  idempotencyKey?: string | null;
  payload: unknown;
  session?: ClientSession;
}

export async function checkIdempotentReplay<T>(
  input: IdempotentOperationInput
): Promise<{ replayed: true; response: T } | { replayed: false; payloadHash: string }> {
  const key = input.idempotencyKey?.trim();
  const payloadHash = computeOperationPayloadHash(input.payload);
  if (!key) {
    return { replayed: false, payloadHash };
  }

  const existing = await DeliveryOperationRequestModel.findOne({
    shopId: input.shopId,
    actorUserId: input.actorUserId,
    operationType: input.operationType,
    idempotencyKey: key,
  })
    .session(input.session ?? null)
    .lean();

  if (!existing) {
    return { replayed: false, payloadHash };
  }

  if (existing.payloadHash !== payloadHash) {
    throw new AppError(
      409,
      'IDEMPOTENCY_KEY_CONFLICT',
      'This operation ID was already used with different request details.'
    );
  }

  return {
    replayed: true,
    response: existing.responseBody as T,
  };
}

export async function saveIdempotentResponse(
  input: IdempotentOperationInput & {
    payloadHash: string;
    responseStatusCode?: number;
    responseBody: Record<string, unknown>;
  }
): Promise<void> {
  const key = input.idempotencyKey?.trim();
  if (!key) return;

  try {
    await DeliveryOperationRequestModel.create(
      [
        {
          shopId: input.shopId,
          actorUserId: input.actorUserId,
          operationType: input.operationType,
          idempotencyKey: key,
          payloadHash: input.payloadHash,
          status: 'COMPLETED',
          responseStatusCode: input.responseStatusCode ?? 200,
          responseBody: input.responseBody,
        },
      ],
      input.session ? { session: input.session } : undefined
    );
  } catch (error) {
    const code =
      typeof error === 'object' && error && 'code' in error
        ? (error as { code?: number }).code
        : undefined;
    if (code === 11000) {
      throw new AppError(
        409,
        'IDEMPOTENCY_KEY_CONFLICT',
        'A concurrent request with the same operation ID is already in progress or completed.'
      );
    }
    throw error;
  }
}
