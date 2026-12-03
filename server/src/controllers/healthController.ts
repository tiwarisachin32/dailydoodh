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
import { sendSuccess } from '../utils/response.ts';

export async function getHealth(_req: Request, res: Response): Promise<void> {
  const db = getDatabaseStatus();
  const dbReady = db.state === 'connected' ? await pingDatabase() : false;
  const transactionsSupported = dbReady ? await supportsMongoTransactions() : false;
  const bootstrap = getManagedBootstrapStatus();
  const foundation = getRuntimeFoundationStatus();
  const bootstrapBlocked =
    bootstrap.enabled && (bootstrap.inProgress || bootstrap.failed);
  const foundationBlocked =
    foundation.inProgress || (foundation.checked && foundation.failed);
  const ready = dbReady && !bootstrapBlocked && !foundationBlocked;

  sendSuccess(res, {
    service: 'DailyDoodh API',
    status: ready ? 'ok' : 'degraded',
    environment: env.nodeEnv,
    ready,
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
  });
}
