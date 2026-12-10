import {
  Activity,
  AlertTriangle,
  Database,
  HardDrive,
  RefreshCw,
  Server,
  ShieldAlert,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { getCurrentLocale } from '../../../i18n';
import type {
  AdminHealthMonitoringSnapshot,
  AdminStorageMonitoringSnapshot,
} from '../../../types/api';
import {
  formatBytes,
  formatDurationSeconds,
  formatIstDate,
} from '../../../utils/formatters';

interface StorageMonitoringPanelProps {
  storage: AdminStorageMonitoringSnapshot;
  isRefreshing: boolean;
  onRefreshStorage: () => void;
}

function getStorageAlertMeta(
  alertLevel: AdminStorageMonitoringSnapshot['quota']['alertLevel']
): {
  levelKey:
    | 'CRITICAL_90'
    | 'WARNING_80'
    | 'NOTICE_60'
    | 'NOMINAL'
    | 'UNAVAILABLE';
  textColor: string;
  barColor: string;
} {
  switch (alertLevel) {
    case 'CRITICAL_90':
      return {
        levelKey: 'CRITICAL_90',
        textColor: 'text-red-700',
        barColor: 'bg-red-600',
      };
    case 'WARNING_80':
      return {
        levelKey: 'WARNING_80',
        textColor: 'text-amber-700',
        barColor: 'bg-amber-600',
      };
    case 'NOTICE_60':
      return {
        levelKey: 'NOTICE_60',
        textColor: 'text-amber-700',
        barColor: 'bg-amber-500',
      };
    case 'NOMINAL':
      return {
        levelKey: 'NOMINAL',
        textColor: 'text-emerald-700',
        barColor: 'bg-teal-700',
      };
    default:
      return {
        levelKey: 'UNAVAILABLE',
        textColor: 'text-slate-600',
        barColor: 'bg-slate-400',
      };
  }
}

export function StorageMonitoringPanel({
  storage,
  isRefreshing,
  onRefreshStorage,
}: StorageMonitoringPanelProps) {
  const { t } = useTranslation(['admin', 'common']);
  const intlLocale = `${getCurrentLocale()}-u-nu-latn`;
  const [showAllCollections, setShowAllCollections] = useState(false);
  const alertMeta = getStorageAlertMeta(storage.quota.alertLevel);
  const alertLabel = t(`admin:monitoring.alertLevels.${alertMeta.levelKey}`);
  const displayedCollections = showAllCollections
    ? storage.collections
    : storage.topCollections;
  const barPercent =
    storage.quota.utilizationPercent !== null
      ? Math.min(100, Math.max(0, storage.quota.utilizationPercent))
      : 0;

  return (
    <section
      aria-label={t('admin:monitoring.storageAria')}
      className="rounded-2xl border border-slate-200 bg-white p-5 space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <HardDrive className="h-4 w-4 text-teal-700" aria-hidden="true" />
            <h3 className="text-base font-semibold text-slate-900">
              {t('admin:monitoring.storageTitle')}
            </h3>
          </div>
          <p className="mt-1 text-xs text-slate-600">
            {t('admin:monitoring.storageScopePrefix')}{' '}
            <span className="font-mono font-semibold text-slate-800">
              {storage.databaseName}
            </span>
            {storage.cache.cachedAt && (
              <>
                {' '}
                ·{' '}
                {storage.cache.cached
                  ? t('admin:monitoring.scanCached')
                  : t('admin:monitoring.scanLive')}{' '}
                {t('admin:monitoring.scanAt')}{' '}
                <span className="font-mono">
                  {formatIstDate(storage.cache.cachedAt, true)}
                </span>{' '}
                ({storage.cache.ttlMinutes}m TTL)
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/admin/settings"
            className="inline-flex min-h-[44px] items-center rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            {t('admin:monitoring.quotaConfigBtn', {
              mb: storage.quota.configuredQuotaMb,
            })}
          </Link>
          <button
            type="button"
            onClick={onRefreshStorage}
            disabled={isRefreshing}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>
              {isRefreshing
                ? t('admin:dashboard.refreshing')
                : t('admin:monitoring.refreshStorage')}
            </span>
          </button>
        </div>
      </div>

      {!storage.statsAvailable ? (
        <div
          className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 flex items-start gap-2.5"
          role="status"
        >
          <AlertTriangle
            className="h-4 w-4 shrink-0 mt-0.5 text-amber-700"
            aria-hidden="true"
          />
          <div>
            <p className="font-semibold">
              {t('admin:monitoring.unavailableTitle')}
            </p>
            <p className="mt-1 text-xs text-amber-800">
              {storage.unavailableReason ??
                t('admin:monitoring.unavailableDefault')}
            </p>
            <p className="mt-1 text-xs text-amber-800">
              {t('admin:monitoring.unavailableExplicitNote')}
            </p>
          </div>
        </div>
      ) : (
        <>
          {/* Quota Progress Bar */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <span className="text-xs font-medium text-slate-600">
                  {t('admin:monitoring.quotaUtilizationLabel', {
                    mb: storage.quota.configuredQuotaMb,
                  })}
                </span>
                <p className={`text-sm font-semibold ${alertMeta.textColor}`}>
                  {alertLabel} ·{' '}
                  <span className="font-mono tabular-nums">
                    {storage.quota.utilizationPercent !== null
                      ? `${storage.quota.utilizationPercent.toFixed(2)}%`
                      : t('common:actions.unavailable')}
                  </span>
                </p>
              </div>
              <div className="text-right font-mono text-xs text-slate-700 tabular-nums">
                <div>
                  {t('admin:monitoring.dbLogicalPlusIndex')}{' '}
                  <span className="font-semibold text-slate-900">
                    {formatBytes(
                      storage.measured.atlasM0QuotaFootprintBytes ??
                        storage.measured.estimatedAtlasFootprintBytes
                    )}
                  </span>
                </div>
                <div>
                  {t('admin:monitoring.dbHeadroom')}{' '}
                  <span className="font-semibold text-slate-900">
                    {formatBytes(storage.quota.remainingCapacityBytes)}
                  </span>
                </div>
              </div>
            </div>

            <div className="relative mt-3 h-3 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className={`h-full rounded-full transition-all ${alertMeta.barColor}`}
                style={{ width: `${barPercent}%` }}
              />
              {/* 60%, 80%, 90% threshold markers */}
              <div
                className="absolute inset-y-0 w-px bg-slate-500/60"
                style={{ left: '60%' }}
                title={t('admin:monitoring.thresholdsTitle60')}
              />
              <div
                className="absolute inset-y-0 w-px bg-amber-700/70"
                style={{ left: '80%' }}
                title={t('admin:monitoring.thresholdsTitle80')}
              />
              <div
                className="absolute inset-y-0 w-px bg-red-700/80"
                style={{ left: '90%' }}
                title={t('admin:monitoring.thresholdsTitle90')}
              />
            </div>

            <div className="mt-1.5 flex justify-between text-[11px] font-mono text-slate-500">
              <span>0 MB</span>
              <span>{t('admin:monitoring.thresholdsAxis')}</span>
              <span>{storage.quota.configuredQuotaMb} MB</span>
            </div>
            <p className="mt-2 text-xs text-slate-600">
              {storage.quota.sharedClusterNote}
            </p>
          </div>

          {/* 4-Card Measured Storage Distinction */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-3.5">
              <p className="text-xs font-medium text-slate-500">
                {t('admin:monitoring.atlasAccountingTitle')}
              </p>
              <p className="mt-1.5 font-mono text-lg font-bold text-slate-900 tabular-nums">
                {formatBytes(
                  storage.measured.atlasM0QuotaFootprintBytes ??
                    storage.measured.estimatedAtlasFootprintBytes
                )}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {t('admin:monitoring.atlasAccountingSub')}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3.5">
              <p className="text-xs font-medium text-slate-500">
                {t('admin:monitoring.logicalBsonTitle')}
              </p>
              <p className="mt-1.5 font-mono text-lg font-bold text-slate-700 tabular-nums">
                {formatBytes(storage.measured.logicalDataSizeBytes)}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {t('admin:monitoring.logicalBsonSub')}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3.5">
              <p className="text-xs font-medium text-slate-500">
                {t('admin:monitoring.totalIndexTitle')}
              </p>
              <p className="mt-1.5 font-mono text-lg font-bold text-sky-800 tabular-nums">
                {formatBytes(storage.measured.indexSizeBytes)}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {t('admin:monitoring.collectionsDocsSub', {
                  collections: storage.measured.collectionsCount ?? '—',
                  docs:
                    storage.measured.totalDocuments?.toLocaleString(intlLocale) ??
                    '—',
                })}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3.5">
              <p className="text-xs font-medium text-slate-500">
                {t('admin:monitoring.compressedDiskTitle')}
              </p>
              <p className="mt-1.5 font-mono text-lg font-bold text-teal-800 tabular-nums">
                {formatBytes(storage.measured.compressedStorageSizeBytes)}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {t('admin:monitoring.diskPlusIndexes')}{' '}
                {formatBytes(
                  storage.measured.compressedDiskFootprintBytes ?? null
                )}
              </p>
            </div>
          </div>
        </>
      )}

      {/* Growth & Upgrade Projection (Estimated) */}
      <div className="rounded-xl border border-sky-200 bg-sky-50/50 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-sky-900">
            {t('admin:monitoring.growthTitle')}
          </h4>
          <span className="font-mono text-xs text-sky-800">
            {t('admin:monitoring.methodologyLabel')}{' '}
            {storage.growthEstimate.methodology === 'OBSERVED_RATE'
              ? t('admin:monitoring.methodologyObserved')
              : storage.growthEstimate.methodology === 'WORKLOAD_BENCHMARK'
              ? t('admin:monitoring.methodologyBenchmark')
              : t('common:actions.unavailable')}
          </span>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <span className="block text-xs text-sky-900/80">
              {t('admin:monitoring.estMonthlyGrowth')}
            </span>
            <span className="font-mono text-base font-bold text-sky-950 tabular-nums">
              {formatBytes(storage.growthEstimate.estimatedMonthlyGrowthBytes)}
              {storage.growthEstimate.estimatedMonthlyGrowthBytes !== null &&
                ` ${t('admin:monitoring.perMoSuffix')}`}
            </span>
          </div>
          <div>
            <span className="block text-xs text-sky-900/80">
              {t('admin:monitoring.estMonthsRemaining')}
            </span>
            <span className="font-mono text-base font-bold text-sky-950 tabular-nums">
              {storage.growthEstimate.estimatedMonthsRemaining !== null
                ? t('admin:monitoring.monthsShortValue', {
                    months: storage.growthEstimate.estimatedMonthsRemaining,
                  })
                : t('common:actions.unavailable')}
            </span>
          </div>
          <div>
            <span className="block text-xs text-sky-900/80">
              {t('admin:monitoring.projectedQuotaDate')}
            </span>
            <span className="font-mono text-base font-bold text-sky-950 tabular-nums">
              {storage.growthEstimate.projectedUpgradeDateIso
                ? formatIstDate(storage.growthEstimate.projectedUpgradeDateIso)
                : storage.growthEstimate.estimatedMonthsRemaining !== null
                ? t('admin:monitoring.over20Years')
                : t('common:actions.unavailable')}
            </span>
          </div>
        </div>

        <p className="mt-2.5 text-xs text-sky-900">
          {storage.growthEstimate.recommendedTierNote}
        </p>
      </div>

      {/* Collections Breakdown Table */}
      {displayedCollections.length > 0 && (
        <div>
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-sm font-semibold text-slate-900">
              {showAllCollections
                ? t('admin:monitoring.allCollectionsHeading', {
                    count: storage.collections.length,
                  })
                : t('admin:monitoring.topCollectionsHeading', {
                    count: displayedCollections.length,
                  })}
            </h4>
            {storage.collections.length > 10 && (
              <button
                type="button"
                onClick={() => setShowAllCollections((v) => !v)}
                className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-teal-800 hover:bg-slate-50 cursor-pointer"
              >
                {showAllCollections
                  ? t('admin:monitoring.showTop10')
                  : t('admin:monitoring.viewAllCollections', {
                      count: storage.collections.length,
                    })}
              </button>
            )}
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-3 py-2.5 font-semibold">
                    {t('admin:monitoring.colCollection')}
                  </th>
                  <th className="px-3 py-2.5 text-right font-semibold">
                    {t('admin:monitoring.colDocs')}
                  </th>
                  <th className="px-3 py-2.5 text-right font-semibold">
                    {t('admin:monitoring.colAvgDoc')}
                  </th>
                  <th className="px-3 py-2.5 text-right font-semibold">
                    {t('admin:monitoring.colLogicalBson')}
                  </th>
                  <th className="px-3 py-2.5 text-right font-semibold">
                    {t('admin:monitoring.colCompressed')}
                  </th>
                  <th className="px-3 py-2.5 text-right font-semibold">
                    {t('admin:monitoring.colIndexes')}
                  </th>
                  <th className="px-3 py-2.5 text-right font-semibold">
                    {t('admin:monitoring.colDiskIndex')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {displayedCollections.map((col) => (
                  <tr key={col.name} className="hover:bg-slate-50/70">
                    <td className="px-3 py-2 font-mono font-medium text-slate-900">
                      {col.name}
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums text-slate-700">
                      {col.documentCount !== null
                        ? col.documentCount.toLocaleString(intlLocale)
                        : t('common:actions.unavailable')}
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums text-slate-600">
                      {formatBytes(col.avgObjSizeBytes)}
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums text-slate-600">
                      {formatBytes(col.logicalDataSizeBytes)}
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums text-teal-800">
                      {formatBytes(col.compressedStorageSizeBytes)}
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums text-sky-800">
                      {formatBytes(col.indexSizeBytes)}
                    </td>
                    <td className="px-3 py-2 text-right font-mono font-semibold tabular-nums text-slate-900">
                      {formatBytes(col.totalAllocatedBytes)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}

interface HealthMonitoringPanelProps {
  health: AdminHealthMonitoringSnapshot;
}

export function HealthMonitoringPanel({ health }: HealthMonitoringPanelProps) {
  const { t } = useTranslation(['admin', 'common']);

  return (
    <section
      aria-label={t('admin:monitoring.healthAria')}
      className="rounded-2xl border border-slate-200 bg-white p-5 space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-teal-700" aria-hidden="true" />
            <h3 className="text-base font-semibold text-slate-900">
              {t('admin:monitoring.healthTitle')}
            </h3>
          </div>
          <p className="mt-1 text-xs text-slate-600">
            {health.monitoringScopeNote}
          </p>
        </div>
        <div className="text-right font-mono text-xs text-slate-600">
          <div>
            {t('admin:monitoring.versionLabel')}{' '}
            <span className="font-semibold text-slate-900">
              v{health.version}
            </span>{' '}
            ({health.environment})
          </div>
          <div>
            {t('admin:monitoring.snapshotLabel')}{' '}
            {formatIstDate(health.timestamp, true)}
          </div>
        </div>
      </div>

      {/* Status & Telemetry Grid */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
            <Server className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            <span>{t('admin:monitoring.serviceReadiness')}</span>
          </div>
          <p
            className={`mt-1.5 text-lg font-bold ${
              health.ready ? 'text-emerald-700' : 'text-red-700'
            }`}
          >
            {health.ready
              ? t('admin:monitoring.ready200')
              : t('admin:monitoring.degradedStatus', { status: health.status })}
          </p>
          <p className="mt-0.5 font-mono text-xs text-slate-600 tabular-nums">
            {t('admin:monitoring.uptimeLabel')}{' '}
            {formatDurationSeconds(health.uptimeSeconds)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
            <Database className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            <span>{t('admin:monitoring.mongoConnectivity')}</span>
          </div>
          <p
            className={`mt-1.5 text-lg font-bold capitalize ${
              health.database.ready ? 'text-emerald-700' : 'text-red-700'
            }`}
          >
            {health.database.state}
          </p>
          <p className="mt-0.5 text-xs text-slate-600">
            {health.database.transactionsSupported
              ? t('admin:monitoring.txEnabled')
              : t('admin:monitoring.txUnavailable')}{' '}
            ·{' '}
            <span className="font-mono">
              {health.coldStart.dbConnectDurationMs !== null
                ? t('admin:monitoring.connectTimingMs', {
                    ms: health.coldStart.dbConnectDurationMs,
                  })
                : t('admin:monitoring.connectTimingNa')}
            </span>
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
          <p className="text-xs font-medium text-slate-600">
            {t('admin:monitoring.apiLatencyTitle')}
          </p>
          <p className="mt-1.5 font-mono text-lg font-bold text-slate-900 tabular-nums">
            {health.apiMetrics.avgLatencyMs !== null
              ? t('admin:monitoring.avgLatencyMs', {
                  ms: health.apiMetrics.avgLatencyMs,
                })
              : t('admin:monitoring.noSamplesYet')}
          </p>
          <p className="mt-0.5 font-mono text-xs text-slate-600 tabular-nums">
            {t('admin:monitoring.p95Label')}{' '}
            {health.apiMetrics.p95LatencyMs !== null
              ? `${health.apiMetrics.p95LatencyMs} ms`
              : '—'}{' '}
            · {t('admin:monitoring.maxLabel')}{' '}
            {health.apiMetrics.maxLatencyMs !== null
              ? `${health.apiMetrics.maxLatencyMs} ms`
              : '—'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
          <p className="text-xs font-medium text-slate-600">
            {t('admin:monitoring.apiErrorRateTitle')}
          </p>
          <p className="mt-1.5 font-mono text-lg font-bold text-slate-900 tabular-nums">
            {health.apiMetrics.errorRatePercent !== null
              ? `${health.apiMetrics.errorRatePercent}%`
              : '0%'}{' '}
            <span className="text-xs font-normal text-slate-500">
              ({health.apiMetrics.serverErrorCount}/{health.apiMetrics.totalRequests})
            </span>
          </p>
          <p className="mt-0.5 text-xs text-slate-600">
            {health.coldStart.isRecentColdStart
              ? t('admin:monitoring.recentColdStart')
              : t('admin:monitoring.workerWarm')}
          </p>
        </div>
      </div>

      {/* Cold start & Foundation details */}
      <div className="grid grid-cols-1 gap-3 text-xs text-slate-600 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 p-3.5">
          <span className="font-semibold text-slate-800">
            {t('admin:monitoring.workerLifecycleNote')}
          </span>{' '}
          {health.coldStart.note} {t('admin:monitoring.startedAtLabel')}{' '}
          <span className="font-mono">
            {formatIstDate(health.coldStart.processStartedAt, true)}
          </span>
          .
        </div>
        <div className="rounded-xl border border-slate-200 p-3.5">
          <span className="font-semibold text-slate-800">
            {t('admin:monitoring.indexFoundationTitle')}
          </span>{' '}
          {health.foundation.failed
            ? t('admin:monitoring.failedReason', {
                reason:
                  health.foundation.failureReason ??
                  t('admin:monitoring.unknownError'),
              })
            : health.foundation.indexIssuesCount > 0
            ? t('admin:monitoring.indexWarningsCount', {
                count: health.foundation.indexIssuesCount,
              })
            : t('admin:monitoring.indexVerifiedOk')}
        </div>
      </div>

      {/* Recent Sanitized Errors */}
      <div>
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <ShieldAlert className="h-4 w-4 text-slate-600" aria-hidden="true" />
            <h4 className="text-sm font-semibold text-slate-900">
              {t('admin:monitoring.recentErrorsTitle')}
            </h4>
          </div>
          <span className="font-mono text-xs text-slate-500">
            {t('admin:monitoring.recordedCount', {
              count: health.recentErrors.length,
            })}
          </span>
        </div>

        {health.recentErrors.length === 0 ? (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5 text-xs text-emerald-900">
            {t('admin:monitoring.no5xxRecorded')}
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-3 py-2 font-semibold">
                    {t('admin:monitoring.colTimeIst')}
                  </th>
                  <th className="px-3 py-2 font-semibold">
                    {t('admin:monitoring.colRoute')}
                  </th>
                  <th className="px-3 py-2 font-semibold">
                    {t('admin:monitoring.colCode')}
                  </th>
                  <th className="px-3 py-2 font-semibold">
                    {t('admin:monitoring.colSanitizedDetail')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {health.recentErrors.map((err) => (
                  <tr key={err.id}>
                    <td className="px-3 py-2 whitespace-nowrap font-mono text-slate-600">
                      {formatIstDate(err.timestamp, true)}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap font-mono text-slate-800">
                      {err.method} {err.path}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap font-mono text-red-700">
                      {err.statusCode} · {err.code}
                    </td>
                    <td className="px-3 py-2 text-slate-700">{err.message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
