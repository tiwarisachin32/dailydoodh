import mongoose from 'mongoose';
import { MONGO_POOL_CONFIG } from './database.ts';

export const EXPECTED_TEST_DB_NAME = 'dailydoodh_test';

export interface IsolatedTestDbConfig {
  uri: string;
  dbName: string;
}

/**
 * Validates that the isolated test database configuration is completely separate
 * from the application/production database and never falls back to MONGODB_URI.
 */
export function validateIsolatedTestConfig(
  envVars: NodeJS.ProcessEnv = process.env
): IsolatedTestDbConfig {
  const testUri = (envVars.MONGODB_TEST_URI ?? '').trim();
  const appUri = (envVars.MONGODB_URI ?? '').trim();
  const testDbName = (envVars.MONGODB_TEST_DB_NAME ?? '').trim();
  const appDbName = (envVars.MONGODB_DB_NAME ?? 'dailydoodh').trim();

  if (!testUri) {
    throw new Error(
      'MONGODB_TEST_URI is not configured. Live integration tests will not fall back to MONGODB_URI.'
    );
  }

  if (testDbName !== EXPECTED_TEST_DB_NAME) {
    throw new Error(
      `MONGODB_TEST_DB_NAME must be exactly "${EXPECTED_TEST_DB_NAME}". Received: "${testDbName || '(empty)'}".`
    );
  }

  if (appDbName === EXPECTED_TEST_DB_NAME) {
    throw new Error(
      'Refusing to run integration tests: application MONGODB_DB_NAME collides with test database name.'
    );
  }

  if (appUri && testUri === appUri) {
    throw new Error(
      'MONGODB_TEST_URI must use separate credentials/URI from MONGODB_URI.'
    );
  }

  // Ensure URI path does not explicitly target the application database
  try {
    const parsed = new URL(testUri);
    const pathDb = parsed.pathname.replace(/^\/+/, '').trim();
    if (pathDb && pathDb !== EXPECTED_TEST_DB_NAME) {
      throw new Error(
        `MONGODB_TEST_URI path targets "${pathDb}" instead of "${EXPECTED_TEST_DB_NAME}".`
      );
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('MONGODB_TEST_URI path')) {
      throw err;
    }
    throw new Error('MONGODB_TEST_URI must be a valid MongoDB connection URI.');
  }

  return { uri: testUri, dbName: testDbName };
}

export function isIsolatedTestDbConfigured(
  envVars: NodeJS.ProcessEnv = process.env
): boolean {
  try {
    validateIsolatedTestConfig(envVars);
    return true;
  } catch {
    return false;
  }
}

export async function connectIsolatedTestDatabase(): Promise<IsolatedTestDbConfig> {
  const config = validateIsolatedTestConfig(process.env);

  if (mongoose.connection.readyState === 1) {
    const currentName = mongoose.connection.db?.databaseName;
    if (currentName !== EXPECTED_TEST_DB_NAME) {
      throw new Error(
        `Active Mongoose connection points to "${currentName}", refusing to run test suite.`
      );
    }
    return config;
  }

  await mongoose.connect(config.uri, {
    dbName: config.dbName,
    maxPoolSize: MONGO_POOL_CONFIG.maxPoolSize,
    minPoolSize: MONGO_POOL_CONFIG.minPoolSize,
    serverSelectionTimeoutMS: MONGO_POOL_CONFIG.serverSelectionTimeoutMS,
    socketTimeoutMS: MONGO_POOL_CONFIG.socketTimeoutMS,
  });

  const actualDbName = mongoose.connection.db?.databaseName;
  if (actualDbName !== EXPECTED_TEST_DB_NAME) {
    await mongoose.disconnect();
    throw new Error(
      `Connected database "${actualDbName}" does not match "${EXPECTED_TEST_DB_NAME}".`
    );
  }

  return config;
}

export async function disconnectIsolatedTestDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
