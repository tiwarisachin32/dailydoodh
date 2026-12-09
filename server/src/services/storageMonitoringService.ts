import mongoose from 'mongoose';
import { getDatabaseStatus, isDatabaseConnected } from '../config/database.ts';
import { env } from '../config/env.ts';

export const STORAGE_STATS_CACHE_TTL_MS = 15 * 60 * 1000;

export type StorageAlertLevel =
  | 'NOMINAL'
  | 'NOTICE_60'
  | 'WARNING_80'
  | 'CRITICAL_90'
  | 'UNKNOWN';

export interface CollectionStorageMetric {
  name: string;
  statsAvailable: boolean;
  unavailableReason: string | null;
  documentCount: number | null;
  avgObjSizeBytes: number | null;
  logicalDataSizeBytes: number | null;
  compressedStorageSizeBytes: number | null;
  indexSizeBytes: number | null;
  logicalPlusIndexBytes: number | null;
  totalAllocatedBytes: number | null;
}

export interface StorageGrowthEstimate {
  isEstimate: true;
  methodology: 'OBSERVED_RATE' | 'WORKLOAD_BENCHMARK' | 'UNAVAILABLE';
  estimatedMonthlyGrowthBytes: number | null;
  estimatedMonthsRemaining: number | null;
  projectedUpgradeDateIso: string | null;
  recommendedTierNote: string;
}

export interface DatabaseStorageSnapshot {
  databaseName: string;
  scope: 'DATABASE_ONLY';
  connected: boolean;
  statsAvailable: boolean;
  unavailableReason: string | null;
  cache: {
    cached: boolean;
    cachedAt: string | null;
    expiresAt: string | null;
    ttlMinutes: number;
  };
  measured: {
    collectionsCount: number | null;
    totalDocuments: number | null;
    logicalDataSizeBytes: number | null;
    compressedStorageSizeBytes: number | null;
    indexSizeBytes: number | null;
    compressedDiskFootprintBytes: number | null;
    atlasM0QuotaFootprintBytes: number | null;
    estimatedAtlasFootprintBytes: number | null;
  };
  quota: {
    scope: 'DATABASE_ONLY';
    accountingBasis: 'LOGICAL_DATA_PLUS_INDEXES';
    configuredQuotaMb: number;
    configuredQuotaBytes: number;
    utilizationPercent: number | null;
    remainingCapacityBytes: number | null;
    alertLevel: StorageAlertLevel;
    sharedClusterNote: string;
  };
  topCollections: CollectionStorageMetric[];
  collections: CollectionStorageMetric[];
  growthEstimate: StorageGrowthEstimate;
}

interface RawStorageSnapshot {
  databaseName: string;
  connected: boolean;
  statsAvailable: boolean;
  unavailableReason: string | null;
  collectionsCount: number | null;
  totalDocuments: number | null;
  logicalDataSizeBytes: number | null;
  compressedStorageSizeBytes: number | null;
  indexSizeBytes: number | null;
  compressedDiskFootprintBytes: number | null;
  atlasM0QuotaFootprintBytes: number | null;
  collections: CollectionStorageMetric[];
}

interface CachedStorageEntry {
  raw: RawStorageSnapshot;
  cachedAtMs: number;
  expiresAtMs: number;
}

let cachedStorageEntry: CachedStorageEntry | null = null;
let inflightInspection: Promise<CachedStorageEntry> | null = null;

function toNullableNumber(val: unknown): number | null {
  if (typeof val === 'number' && Number.isFinite(val) && val >= 0) {
    return val;
  }
  return null;
}

function sanitizeDbErrorMessage(error: unknown): string {
  const raw =
    error instanceof Error ? error.message : 'Storage statistics command unavailable.';
  return raw
    .replace(/mongodb(\+srv)?:\/\/[^\s]+/gi, '[REDACTED_MONGODB_URI]')
    .slice(0, 180);
}

async function readCollectionStatsSafe(
  db: NonNullable<typeof mongoose.connection.db>,
  collectionName: string
): Promise<CollectionStorageMetric> {
  try {
    const stats = (await db.command({ collStats: collectionName, scale: 1 })) as Record<
      string,
      unknown
    >;
    const documentCount = toNullableNumber(stats.count);
    const avgObjSizeBytes = toNullableNumber(stats.avgObjSize);
    const logicalDataSizeBytes = toNullableNumber(stats.size);
    const compressedStorageSizeBytes = toNullableNumber(stats.storageSize);
    const indexSizeBytes = toNullableNumber(stats.totalIndexSize);
    const logicalPlusIndexBytes =
      logicalDataSizeBytes !== null && indexSizeBytes !== null
        ? logicalDataSizeBytes + indexSizeBytes
        : logicalDataSizeBytes ?? indexSizeBytes;
    const totalAllocatedBytes =
      compressedStorageSizeBytes !== null && indexSizeBytes !== null
        ? compressedStorageSizeBytes + indexSizeBytes
        : compressedStorageSizeBytes ?? indexSizeBytes;

    return {
      name: collectionName,
      statsAvailable: true,
      unavailableReason: null,
      documentCount,
      avgObjSizeBytes,
      logicalDataSizeBytes,
      compressedStorageSizeBytes,
      indexSizeBytes,
      logicalPlusIndexBytes,
      totalAllocatedBytes,
    };
  } catch (collStatsError) {
    // Fallback to $collStats aggregation stage if direct collStats command is restricted
    try {
      const aggRows = (await db
        .collection(collectionName)
        .aggregate([{ $collStats: { storageStats: { scale: 1 } } }])
        .toArray()) as Array<{ storageStats?: Record<string, unknown> }>;

      const ss = aggRows[0]?.storageStats;
      if (ss) {
        const documentCount = toNullableNumber(ss.count);
        const avgObjSizeBytes = toNullableNumber(ss.avgObjSize);
        const logicalDataSizeBytes = toNullableNumber(ss.size);
        const compressedStorageSizeBytes = toNullableNumber(ss.storageSize);
        const indexSizeBytes = toNullableNumber(ss.totalIndexSize);
        const logicalPlusIndexBytes =
          logicalDataSizeBytes !== null && indexSizeBytes !== null
            ? logicalDataSizeBytes + indexSizeBytes
            : logicalDataSizeBytes ?? indexSizeBytes;
        const totalAllocatedBytes =
          compressedStorageSizeBytes !== null && indexSizeBytes !== null
            ? compressedStorageSizeBytes + indexSizeBytes
            : compressedStorageSizeBytes ?? indexSizeBytes;

        return {
          name: collectionName,
          statsAvailable: true,
          unavailableReason: null,
          documentCount,
          avgObjSizeBytes,
          logicalDataSizeBytes,
          compressedStorageSizeBytes,
          indexSizeBytes,
          logicalPlusIndexBytes,
          totalAllocatedBytes,
        };
      }
    } catch {
      // Ignore secondary error and report primary sanitized reason below
    }

    return {
      name: collectionName,
      statsAvailable: false,
      unavailableReason: sanitizeDbErrorMessage(collStatsError),
      documentCount: null,
      avgObjSizeBytes: null,
      logicalDataSizeBytes: null,
      compressedStorageSizeBytes: null,
      indexSizeBytes: null,
      logicalPlusIndexBytes: null,
      totalAllocatedBytes: null,
    };
  }
}

async function inspectCurrentDatabaseStorage(): Promise<RawStorageSnapshot> {
  const dbStatus = getDatabaseStatus();
  const db = mongoose.connection.db;

  if (!isDatabaseConnected() || !db) {
    return {
      databaseName: dbStatus.dbName,
      connected: false,
      statsAvailable: false,
      unavailableReason:
        'MongoDB connection is currently unavailable; storage statistics cannot be measured.',
      collectionsCount: null,
      totalDocuments: null,
      logicalDataSizeBytes: null,
      compressedStorageSizeBytes: null,
      indexSizeBytes: null,
      compressedDiskFootprintBytes: null,
      atlasM0QuotaFootprintBytes: null,
      collections: [],
    };
  }

  const databaseName = db.databaseName || dbStatus.dbName;

  let dbStatsDoc: Record<string, unknown> | null = null;
  let dbStatsFailure: string | null = null;

  try {
    dbStatsDoc = (await db.command({ dbStats: 1, scale: 1 })) as Record<
      string,
      unknown
    >;
  } catch (err) {
    dbStatsFailure = sanitizeDbErrorMessage(err);
  }

  let collectionNames: string[] = [];
  let listFailure: string | null = null;
  try {
    const listed = await db
      .listCollections({}, { nameOnly: true })
      .toArray();
    collectionNames = listed
      .map((c) => c.name)
      .filter((name) => typeof name === 'string' && !name.startsWith('system.'))
      .slice(0, 100);
  } catch (err) {
    listFailure = sanitizeDbErrorMessage(err);
  }

  const collections: CollectionStorageMetric[] = [];
  const batchSize = 8;
  for (let i = 0; i < collectionNames.length; i += batchSize) {
    const batch = collectionNames.slice(i, i + batchSize);
    const batchStats = await Promise.all(
      batch.map((name) => readCollectionStatsSafe(db, name))
    );
    collections.push(...batchStats);
  }

  collections.sort((a, b) => {
    const av = a.totalAllocatedBytes ?? a.logicalDataSizeBytes ?? -1;
    const bv = b.totalAllocatedBytes ?? b.logicalDataSizeBytes ?? -1;
    return bv - av;
  });

  const collectionsWithStats = collections.filter((c) => c.statsAvailable);

  const logicalDataSizeBytes =
    toNullableNumber(dbStatsDoc?.dataSize) ??
    (collectionsWithStats.length > 0
      ? collectionsWithStats.reduce(
          (sum, c) => sum + (c.logicalDataSizeBytes ?? 0),
          0
        )
      : null);

  const compressedStorageSizeBytes =
    toNullableNumber(dbStatsDoc?.storageSize) ??
    (collectionsWithStats.length > 0
      ? collectionsWithStats.reduce(
          (sum, c) => sum + (c.compressedStorageSizeBytes ?? 0),
          0
        )
      : null);

  const indexSizeBytes =
    toNullableNumber(dbStatsDoc?.indexSize) ??
    (collectionsWithStats.length > 0
      ? collectionsWithStats.reduce((sum, c) => sum + (c.indexSizeBytes ?? 0), 0)
      : null);

  const compressedDiskFootprintBytes =
    compressedStorageSizeBytes !== null && indexSizeBytes !== null
      ? compressedStorageSizeBytes + indexSizeBytes
      : toNullableNumber(dbStatsDoc?.totalSize);

  // Official MongoDB Atlas M0/Free-tier 512 MB limit accounts for logical dataSize + indexSize
  const atlasM0QuotaFootprintBytes =
    logicalDataSizeBytes !== null && indexSizeBytes !== null
      ? logicalDataSizeBytes + indexSizeBytes
      : logicalDataSizeBytes ?? indexSizeBytes;

  const totalDocuments =
    toNullableNumber(dbStatsDoc?.objects) ??
    (collectionsWithStats.length > 0
      ? collectionsWithStats.reduce((sum, c) => sum + (c.documentCount ?? 0), 0)
      : null);

  const collectionsCount =
    toNullableNumber(dbStatsDoc?.collections) ??
    (collectionNames.length > 0 ? collectionNames.length : null);

  const statsAvailable = Boolean(
    dbStatsDoc || collectionsWithStats.length > 0
  );

  return {
    databaseName,
    connected: true,
    statsAvailable,
    unavailableReason: statsAvailable
      ? null
      : dbStatsFailure ??
        listFailure ??
        'MongoDB dbStats and collStats commands did not return storage statistics.',
    collectionsCount,
    totalDocuments,
    logicalDataSizeBytes,
    compressedStorageSizeBytes,
    indexSizeBytes,
    compressedDiskFootprintBytes,
    atlasM0QuotaFootprintBytes,
    collections,
  };
}

export function computeStorageAlertLevel(
  utilizationPercent: number | null
): StorageAlertLevel {
  if (utilizationPercent === null || !Number.isFinite(utilizationPercent)) {
    return 'UNKNOWN';
  }
  if (utilizationPercent >= 90) return 'CRITICAL_90';
  if (utilizationPercent >= 80) return 'WARNING_80';
  if (utilizationPercent >= 60) return 'NOTICE_60';
  return 'NOMINAL';
}

export function computeStorageGrowthEstimate(input: {
  estimatedAtlasFootprintBytes: number | null;
  remainingCapacityBytes: number | null;
  totalActiveCustomers: number;
  earliestShopCreatedAt: Date | null;
  now?: Date;
}): StorageGrowthEstimate {
  const now = input.now ?? new Date();
  const footprint = input.estimatedAtlasFootprintBytes;
  const remaining = input.remainingCapacityBytes;

  if (footprint === null || remaining === null) {
    return {
      isEstimate: true,
      methodology: 'UNAVAILABLE',
      estimatedMonthlyGrowthBytes: null,
      estimatedMonthsRemaining: null,
      projectedUpgradeDateIso: null,
      recommendedTierNote:
        'Upgrade timeline unavailable because current database storage statistics could not be measured.',
    };
  }

  let estimatedMonthlyGrowthBytes: number;
  let methodology: 'OBSERVED_RATE' | 'WORKLOAD_BENCHMARK';

  const daysSinceLaunch = input.earliestShopCreatedAt
    ? (now.getTime() - input.earliestShopCreatedAt.getTime()) / 86_400_000
    : 0;

  if (daysSinceLaunch >= 14 && footprint > 0) {
    methodology = 'OBSERVED_RATE';
    const monthsElapsed = Math.max(0.5, daysSinceLaunch / 30.4375);
    estimatedMonthlyGrowthBytes = Math.max(
      Math.round(footprint / monthsElapsed),
      // Keep minimum conservative floor proportional to active customers (~100 KB/month per 100 active customers)
      Math.max(1024, Math.round((input.totalActiveCustomers / 100) * 100 * 1024))
    );
  } else {
    methodology = 'WORKLOAD_BENCHMARK';
    // Benchmark: ~120 KB/month compressed footprint per 100 active customers for daily delivery + invoice workload
    estimatedMonthlyGrowthBytes = Math.max(
      256 * 1024,
      Math.round((Math.max(1, input.totalActiveCustomers) / 100) * 120 * 1024)
    );
  }

  const estimatedMonthsRemaining =
    estimatedMonthlyGrowthBytes > 0
      ? Math.round((remaining / estimatedMonthlyGrowthBytes) * 10) / 10
      : null;

  const projectedUpgradeDateIso =
    estimatedMonthsRemaining !== null && estimatedMonthsRemaining <= 240
      ? new Date(
          now.getTime() + estimatedMonthsRemaining * 30.4375 * 86_400_000
        ).toISOString()
      : null;

  const recommendedTierNote =
    remaining <= 0
      ? 'Configured database storage threshold is exhausted. Upgrade MongoDB Atlas tier (Flex or M10+) immediately.'
      : estimatedMonthsRemaining !== null && estimatedMonthsRemaining < 3
      ? 'Approaching database storage threshold. Plan an Atlas Flex/M10+ upgrade and review operational collection sizes.'
      : 'Capacity remains healthy for current shop and customer volume.';

  return {
    isEstimate: true,
    methodology,
    estimatedMonthlyGrowthBytes,
    estimatedMonthsRemaining,
    projectedUpgradeDateIso,
    recommendedTierNote,
  };
}

export async function getDatabaseStorageSnapshot(options?: {
  quotaMb?: number;
  forceRefresh?: boolean;
  totalActiveCustomers?: number;
  earliestShopCreatedAt?: Date | null;
  now?: Date;
}): Promise<DatabaseStorageSnapshot> {
  const now = options?.now ?? new Date();
  const nowMs = now.getTime();
  const configuredQuotaMb = Math.max(
    1,
    Math.round(options?.quotaMb ?? env.storageQuotaMb ?? 512)
  );
  const configuredQuotaBytes = configuredQuotaMb * 1024 * 1024;

  let entry = cachedStorageEntry;
  let servedFromCache = false;

  if (
    !options?.forceRefresh &&
    entry &&
    entry.expiresAtMs > nowMs &&
    entry.raw.connected === isDatabaseConnected()
  ) {
    servedFromCache = true;
  } else {
    if (!inflightInspection || options?.forceRefresh) {
      inflightInspection = inspectCurrentDatabaseStorage()
        .then((raw) => {
          const updatedAt = Date.now();
          const fresh: CachedStorageEntry = {
            raw,
            cachedAtMs: updatedAt,
            expiresAtMs: updatedAt + STORAGE_STATS_CACHE_TTL_MS,
          };
          // Only cache when database is connected; avoid caching transient disconnected failure for 15 min
          if (raw.connected && raw.statsAvailable) {
            cachedStorageEntry = fresh;
          }
          return fresh;
        })
        .finally(() => {
          inflightInspection = null;
        });
    }
    entry = await inflightInspection;
  }

  const raw = entry.raw;
  const footprint = raw.atlasM0QuotaFootprintBytes;
  const utilizationPercent =
    footprint !== null && configuredQuotaBytes > 0
      ? Math.round((footprint / configuredQuotaBytes) * 10000) / 100
      : null;
  const remainingCapacityBytes =
    footprint !== null ? Math.max(0, configuredQuotaBytes - footprint) : null;
  const alertLevel = computeStorageAlertLevel(utilizationPercent);

  const growthEstimate = computeStorageGrowthEstimate({
    estimatedAtlasFootprintBytes: footprint,
    remainingCapacityBytes,
    totalActiveCustomers: options?.totalActiveCustomers ?? 0,
    earliestShopCreatedAt: options?.earliestShopCreatedAt ?? null,
    now,
  });

  return {
    databaseName: raw.databaseName,
    scope: 'DATABASE_ONLY',
    connected: raw.connected,
    statsAvailable: raw.statsAvailable,
    unavailableReason: raw.unavailableReason,
    cache: {
      cached: servedFromCache,
      cachedAt: new Date(entry.cachedAtMs).toISOString(),
      expiresAt: new Date(entry.expiresAtMs).toISOString(),
      ttlMinutes: Math.round(STORAGE_STATS_CACHE_TTL_MS / 60_000),
    },
    measured: {
      collectionsCount: raw.collectionsCount,
      totalDocuments: raw.totalDocuments,
      logicalDataSizeBytes: raw.logicalDataSizeBytes,
      compressedStorageSizeBytes: raw.compressedStorageSizeBytes,
      indexSizeBytes: raw.indexSizeBytes,
      compressedDiskFootprintBytes: raw.compressedDiskFootprintBytes,
      atlasM0QuotaFootprintBytes: raw.atlasM0QuotaFootprintBytes,
      estimatedAtlasFootprintBytes: footprint,
    },
    quota: {
      scope: 'DATABASE_ONLY',
      accountingBasis: 'LOGICAL_DATA_PLUS_INDEXES',
      configuredQuotaMb,
      configuredQuotaBytes,
      utilizationPercent,
      remainingCapacityBytes,
      alertLevel,
      sharedClusterNote:
        'Database-only measurement for this application database (logical BSON dataSize + indexSize, aligned with MongoDB Atlas M0 quota accounting). System databases (admin, local) and any other databases sharing the cluster are excluded, so cluster-wide utilization is not represented here.',
    },
    topCollections: raw.collections.slice(0, 10),
    collections: raw.collections,
    growthEstimate,
  };
}

export function resetStorageMonitoringCacheForTesting(): void {
  cachedStorageEntry = null;
  inflightInspection = null;
}
