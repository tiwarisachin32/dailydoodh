import type { Request, Response } from 'express';
import {
  getDatabaseStatus,
  pingDatabase,
  supportsMongoTransactions,
} from '../config/database.ts';
import { env } from '../config/env.ts';
import {
  getManagedBootstrapStatus,
  getRuntimeFoundationStatus,
} from '../services/bootstrapService.ts';
import { isFcmConfigured } from '../services/fcmClientService.ts';
import { sendSuccess } from '../utils/response.ts';

let runtimeShuttingDown = false;

export function setRuntimeShuttingDown(shuttingDown: boolean): void {
  runtimeShuttingDown = shuttingDown;
}

export function isRuntimeShuttingDown(): boolean {
  return runtimeShuttingDown;
}

export async function computeHealthPayload() {
  const db = getDatabaseStatus();
  const dbReady = db.state === 'connected' ? await pingDatabase() : false;
  const transactionsSupported = dbReady ? await supportsMongoTransactions() : false;
  const bootstrap = getManagedBootstrapStatus();
  const foundation = getRuntimeFoundationStatus();
  const bootstrapBlocked =
    bootstrap.enabled && (bootstrap.inProgress || bootstrap.failed);
  const foundationBlocked =
    foundation.inProgress || (foundation.checked && foundation.failed);
  const ready =
    !runtimeShuttingDown && dbReady && !bootstrapBlocked && !foundationBlocked;

  return {
    ready,
    payload: {
      service: 'DailyDoodh API',
      status: runtimeShuttingDown ? 'shutting_down' : ready ? 'ok' : 'degraded',
      environment: env.nodeEnv,
      ready,
      shuttingDown: runtimeShuttingDown,
      timestamp: new Date().toISOString(),
      database: {
        state: db.state,
        configured: db.configured,
        ready: dbReady,
        transactionsSupported,
        dbName: db.dbName,
      },
      foundation: {
        startupPhase: foundation.startupPhase,
        checked: foundation.checked,
        inProgress: foundation.inProgress,
        dbNameValid: foundation.checked ? foundation.dbNameValid : dbReady,
        indexIssuesCount: foundation.indexIssuesCount,
        failed: foundation.failed,
        failureReason: foundation.failureReason,
      },
      bootstrap: {
        enabled: bootstrap.enabled,
        inProgress: bootstrap.inProgress,
        completed: bootstrap.completed,
        failed: bootstrap.failed,
      },
      features: {
        customerPortalEnabled: env.enableCustomerPortal,
        nativeMobileAuthEnabled: env.enableNativeMobileAuth,
        inAppNotificationsEnabled: env.enableInAppNotifications,
        pushNotificationsEnabled:
          env.enableInAppNotifications && env.enablePushNotifications,
        pushConfigured: isFcmConfigured(),
      },
    },
  };
}

export async function getHealth(_req: Request, res: Response): Promise<void> {
  const { payload } = await computeHealthPayload();
  sendSuccess(res, payload);
}

export async function getReadiness(_req: Request, res: Response): Promise<void> {
  const { ready, payload } = await computeHealthPayload();
  res.status(ready ? 200 : 503).json({
    success: ready,
    data: payload,
  });
}
