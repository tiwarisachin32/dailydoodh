import mongoose from 'mongoose';
import { env } from './env.ts';

export type DatabaseConnectionState =
  | 'unconfigured'
  | 'connecting'
  | 'connected'
  | 'disconnected'
  | 'error';

export const MONGO_POOL_CONFIG = {
  maxPoolSize: 10,
  minPoolSize: 1,
  serverSelectionTimeoutMS: 8000,
  socketTimeoutMS: 45000,
} as const;

let connectionState: DatabaseConnectionState = env.mongodbUri
  ? 'disconnected'
  : 'unconfigured';
let lastConnectionError: string | null = null;
let replicaSetSupported: boolean | null = null;
let listenersRegistered = false;

mongoose.set('strictQuery', true);
// Do NOT enable global sanitizeFilter: Zod strict primitive schemas block user-supplied query operators,
// while global sanitizeFilter wraps internal trusted $in/$ne/$lte filters in { $eq: ... } and breaks ObjectId/number casts.

function ensureConnectionListeners(): void {
  if (listenersRegistered) return;
  listenersRegistered = true;

  mongoose.connection.on('connecting', () => {
    connectionState = 'connecting';
  });
  mongoose.connection.on('connected', () => {
    connectionState = 'connected';
    lastConnectionError = null;
    replicaSetSupported = null;
  });
  mongoose.connection.on('reconnected', () => {
    connectionState = 'connected';
    lastConnectionError = null;
    replicaSetSupported = null;
  });
  mongoose.connection.on('disconnected', () => {
    connectionState = env.mongodbUri ? 'disconnected' : 'unconfigured';
    replicaSetSupported = null;
  });
  mongoose.connection.on('error', (error) => {
    connectionState = 'error';
    const raw =
      error instanceof Error ? error.message : 'MongoDB connection error.';
    lastConnectionError = raw.replace(
      /mongodb(\+srv)?:\/\/[^\s]+/gi,
      '[REDACTED_MONGODB_URI]'
    );
    replicaSetSupported = null;
  });
}

export function getDatabaseStatus(): {
  state: DatabaseConnectionState;
  configured: boolean;
  dbName: string;
  lastError: string | null;
} {
  if (mongoose.connection.readyState === 1) {
    connectionState = 'connected';
  }
  return {
    state: connectionState,
    configured: Boolean(env.mongodbUri),
    dbName: env.mongodbDbName,
    lastError: lastConnectionError,
  };
}

export function isDatabaseConnected(): boolean {
  return mongoose.connection.readyState === 1;
}

export async function pingDatabase(): Promise<boolean> {
  if (!isDatabaseConnected() || !mongoose.connection.db) {
    return false;
  }

  try {
    const result = await mongoose.connection.db.admin().ping();
    return result?.ok === 1;
  } catch {
    return false;
  }
}

export async function supportsMongoTransactions(): Promise<boolean> {
  if (replicaSetSupported !== null) {
    return replicaSetSupported;
  }

  if (!isDatabaseConnected() || !mongoose.connection.db) {
    return false;
  }

  try {
    const admin = mongoose.connection.db.admin();
    const hello = await admin.command({ hello: 1 });
    replicaSetSupported = Boolean(hello.setName || hello.msg === 'isdbgrid');
    return replicaSetSupported;
  } catch {
    replicaSetSupported = false;
    return false;
  }
}

export async function connectDatabase(): Promise<boolean> {
  ensureConnectionListeners();

  if (!env.mongodbUri) {
    connectionState = 'unconfigured';
    return false;
  }

  if (mongoose.connection.readyState === 1) {
    connectionState = 'connected';
    return true;
  }

  connectionState = 'connecting';
  lastConnectionError = null;

  try {
    await mongoose.connect(env.mongodbUri, {
      dbName: env.mongodbDbName,
      maxPoolSize: MONGO_POOL_CONFIG.maxPoolSize,
      minPoolSize: MONGO_POOL_CONFIG.minPoolSize,
      serverSelectionTimeoutMS: MONGO_POOL_CONFIG.serverSelectionTimeoutMS,
      socketTimeoutMS: MONGO_POOL_CONFIG.socketTimeoutMS,
    });
    connectionState = 'connected';
    replicaSetSupported = null;
    return true;
  } catch (error) {
    connectionState = 'error';
    // Never log or expose the MongoDB URI in error messages.
    const raw =
      error instanceof Error ? error.message : 'Unable to connect to MongoDB.';
    lastConnectionError = raw.replace(
      /mongodb(\+srv)?:\/\/[^\s]+/gi,
      '[REDACTED_MONGODB_URI]'
    );
    if (env.isProduction) {
      throw new Error(`Database connection failed: ${lastConnectionError}`);
    }
    return false;
  }
}

export interface IndexVerificationEntry {
  modelName: string;
  collectionName: string;
  existingCount: number;
  missingBeforeCreate: number;
  createdMissing: boolean;
  status: 'verified' | 'created' | 'conflict' | 'error';
  message?: string;
}

function normalizeIndexKey(key: Record<string, unknown>): string {
  return JSON.stringify(Object.entries(key));
}

function getMongoErrorCode(error: unknown): number | undefined {
  if (!error || typeof error !== 'object') return undefined;
  const record = error as { code?: unknown; cause?: { code?: unknown } };
  if (typeof record.code === 'number') return record.code;
  if (record.cause && typeof record.cause.code === 'number') {
    return record.cause.code;
  }
  return undefined;
}

export function getConnectedDatabaseName(): string {
  return mongoose.connection.db?.databaseName ?? '';
}

async function verifyModelIndexes(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  model: mongoose.Model<any>
): Promise<IndexVerificationEntry> {
  const modelName = model.modelName;
  const collectionName = model.collection.collectionName;

  let existingKeys = new Set<string>();
  try {
    const existing = await model.collection.indexes();
    existingKeys = new Set(
      existing
        .map((idx) =>
          idx && typeof idx.key === 'object' && idx.key
            ? normalizeIndexKey(idx.key as Record<string, unknown>)
            : ''
        )
        .filter(Boolean)
    );
  } catch (error) {
    // Code 26 (NamespaceNotFound) means collection does not exist yet — safe to create indexes.
    if (getMongoErrorCode(error) !== 26) {
      return {
        modelName,
        collectionName,
        existingCount: 0,
        missingBeforeCreate: 0,
        createdMissing: false,
        status: 'error',
        message:
          error instanceof Error
            ? error.message
            : 'Unable to inspect collection indexes.',
      };
    }
  }

  const schemaIndexes = model.schema.indexes();
  const missingCount = schemaIndexes.filter(([spec]) => {
    const normalized = normalizeIndexKey(spec as Record<string, unknown>);
    return !existingKeys.has(normalized);
  }).length;

  if (missingCount === 0) {
    return {
      modelName,
      collectionName,
      existingCount: existingKeys.size,
      missingBeforeCreate: 0,
      createdMissing: false,
      status: 'verified',
    };
  }

  try {
    await model.createIndexes();
    return {
      modelName,
      collectionName,
      existingCount: existingKeys.size,
      missingBeforeCreate: missingCount,
      createdMissing: true,
      status: 'created',
    };
  } catch (error) {
    const code = getMongoErrorCode(error);
    if (code === 11000 || code === 85 || code === 86) {
      return {
        modelName,
        collectionName,
        existingCount: existingKeys.size,
        missingBeforeCreate: missingCount,
        createdMissing: false,
        status: 'conflict',
        message:
          'Index creation encountered a conflict with existing data or index options; existing documents were preserved untouched.',
      };
    }
    return {
      modelName,
      collectionName,
      existingCount: existingKeys.size,
      missingBeforeCreate: missingCount,
      createdMissing: false,
      status: 'error',
      message:
        error instanceof Error ? error.message : 'Index creation failed.',
    };
  }
}

/**
 * Inspects existing indexes non-destructively and creates ONLY missing schema indexes.
 * Runs in bounded concurrent batches so startup readiness checks finish quickly.
 * Never calls syncIndexes() so existing custom indexes and documents are always preserved.
 */
export async function verifyAndEnsureMissingIndexes(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  models: mongoose.Model<any>[]
): Promise<IndexVerificationEntry[]> {
  const results: IndexVerificationEntry[] = [];
  const batchSize = 8;

  for (let i = 0; i < models.length; i += batchSize) {
    const chunk = models.slice(i, i + batchSize);
    const chunkResults = await Promise.all(
      chunk.map((model) => verifyModelIndexes(model))
    );
    results.push(...chunkResults);
  }

  return results;
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  connectionState = env.mongodbUri ? 'disconnected' : 'unconfigured';
  replicaSetSupported = null;
}
