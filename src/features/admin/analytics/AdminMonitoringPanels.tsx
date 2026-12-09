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
import { Link } from 'react-router-dom';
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

function getStorageAlertLabel(
  alertLevel: AdminStorageMonitoringSnapshot['quota']['alertLevel']
): { label: string; textColor: string; barColor: string } {
  switch (alertLevel) {
    case 'CRITICAL_90':
      return {
        label: 'Critical (>90%)',
        textColor: 'text-red-700',
        barColor: 'bg-red-600',
      };
    case 'WARNING_80':
      return {
        label: 'High (>80%)',
        textColor: 'text-amber-700',
        barColor: 'bg-amber-600',
      };
    case 'NOTICE_60':
      return {
        label: 'Monitor (>60%)',
        textColor: 'text-amber-700',
        barColor: 'bg-amber-500',
      };
    case 'NOMINAL':
      return {
        label: 'Nominal',
        textColor: 'text-emerald-700',
        barColor: 'bg-teal-700',
      };
    default:
      return {
        label: 'Unavailable',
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
  const [showAllCollections, setShowAllCollections] = useState(false);
  const alertMeta = getStorageAlertLabel(storage.quota.alertLevel);
  const displayedCollections = showAllCollections
    ? storage.collections
    : storage.topCollections;
  const barPercent =
    storage.quota.utilizationPercent !== null
      ? Math.min(100, Math.max(0, storage.quota.utilizationPercent))
      : 0;

  return (
    <section
      aria-label="MongoDB Storage and Capacity Monitoring"
      className="rounded-2xl border border-slate-200 bg-white p-5 space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <HardDrive className="h-4 w-4 text-teal-700" aria-hidden="true" />
            <h3 className="text-base font-semibold text-slate-900">
              Database Storage & Capacity Monitoring (Database-Only)
            </h3>
          </div>
          <p className="mt-1 text-xs text-slate-600">
            Strictly read-only measurements scoped exclusively to application database{' '}
            <span className="font-mono font-semibold text-slate-800">
              {storage.databaseName}
            </span>
            {storage.cache.cachedAt && (
              <>
                {' '}
                · {storage.cache.cached ? 'Cached' : 'Live'} scan at{' '}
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
            Quota Config ({storage.quota.configuredQuotaMb} MB)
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
            <span>{isRefreshing ? 'Refreshing...' : 'Refresh Storage Stats'}</span>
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
              Live MongoDB storage metrics unavailable
            </p>
            <p className="mt-1 text-xs text-amber-800">
              {storage.unavailableReason ??
                'Storage inspection commands did not return data on this connection.'}
            </p>
            <p className="mt-1 text-xs text-amber-800">
              Unavailable metrics are shown explicitly rather than zeroed.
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
                  Database-Only Quota Utilization (Logical dataSize + indexSize vs{' '}
                  {storage.quota.configuredQuotaMb} MB Threshold)
                </span>
                <p className={`text-sm font-semibold ${alertMeta.textColor}`}>
                  {alertMeta.label} ·{' '}
                  <span className="font-mono tabular-nums">
                    {storage.quota.utilizationPercent !== null
                      ? `${storage.quota.utilizationPercent.toFixed(2)}%`
                      : 'Unavailable'}
                  </span>
                </p>
              </div>
              <div className="text-right font-mono text-xs text-slate-700 tabular-nums">
                <div>
                  DB Logical + Index:{' '}
                  <span className="font-semibold text-slate-900">
                    {formatBytes(
                      storage.measured.atlasM0QuotaFootprintBytes ??
                        storage.measured.estimatedAtlasFootprintBytes
                    )}
                  </span>
                </div>
                <div>
                  DB Headroom:{' '}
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
                title="60% Notice Threshold"
              />
              <div
                className="absolute inset-y-0 w-px bg-amber-700/70"
                style={{ left: '80%' }}
                title="80% Warning Threshold"
              />
              <div
                className="absolute inset-y-0 w-px bg-red-700/80"
                style={{ left: '90%' }}
                title="90% Critical Threshold"
              />
            </div>

            <div className="mt-1.5 flex justify-between text-[11px] font-mono text-slate-500">
              <span>0 MB</span>
              <span>60% / 80% / 90% thresholds</span>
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
                Atlas M0 Accounting (DB-Only)
              </p>
              <p className="mt-1.5 font-mono text-lg font-bold text-slate-900 tabular-nums">
                {formatBytes(
                  storage.measured.atlasM0QuotaFootprintBytes ??
                    storage.measured.estimatedAtlasFootprintBytes
                )}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Logical BSON (dataSize) + indexes
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3.5">
              <p className="text-xs font-medium text-slate-500">
                Logical BSON Size (Measured)
              </p>
              <p className="mt-1.5 font-mono text-lg font-bold text-slate-700 tabular-nums">
                {formatBytes(storage.measured.logicalDataSizeBytes)}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Uncompressed BSON documents
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3.5">
              <p className="text-xs font-medium text-slate-500">
                Total Index Size (Measured)
              </p>
              <p className="mt-1.5 font-mono text-lg font-bold text-sky-800 tabular-nums">
                {formatBytes(storage.measured.indexSizeBytes)}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {storage.measured.collectionsCount ?? '—'} collections ·{' '}
                {storage.measured.totalDocuments?.toLocaleString('en-IN') ?? '—'}{' '}
                docs
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3.5">
              <p className="text-xs font-medium text-slate-500">
                Compressed Disk (WiredTiger)
              </p>
              <p className="mt-1.5 font-mono text-lg font-bold text-teal-800 tabular-nums">
                {formatBytes(storage.measured.compressedStorageSizeBytes)}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Disk + indexes:{' '}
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
            Growth & Upgrade Projection (Estimated)
          </h4>
          <span className="font-mono text-xs text-sky-800">
            Methodology:{' '}
            {storage.growthEstimate.methodology === 'OBSERVED_RATE'
              ? 'Observed Footprint Run-Rate'
              : storage.growthEstimate.methodology === 'WORKLOAD_BENCHMARK'
              ? 'Workload Benchmark'
              : 'Unavailable'}
          </span>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <span className="block text-xs text-sky-900/80">
              Est. Monthly Growth
            </span>
            <span className="font-mono text-base font-bold text-sky-950 tabular-nums">
              {formatBytes(storage.growthEstimate.estimatedMonthlyGrowthBytes)}
              {storage.growthEstimate.estimatedMonthlyGrowthBytes !== null &&
                ' / mo'}
            </span>
          </div>
          <div>
            <span className="block text-xs text-sky-900/80">
              Est. Months Remaining
            </span>
            <span className="font-mono text-base font-bold text-sky-950 tabular-nums">
              {storage.growthEstimate.estimatedMonthsRemaining !== null
                ? `${storage.growthEstimate.estimatedMonthsRemaining} mo`
                : 'Unavailable'}
            </span>
          </div>
          <div>
            <span className="block text-xs text-sky-900/80">
              Projected Quota Date
            </span>
            <span className="font-mono text-base font-bold text-sky-950 tabular-nums">
              {storage.growthEstimate.projectedUpgradeDateIso
                ? formatIstDate(storage.growthEstimate.projectedUpgradeDateIso)
                : storage.growthEstimate.estimatedMonthsRemaining !== null
                ? '> 20 years'
                : 'Unavailable'}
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
                ? `All Measured Collections (${storage.collections.length})`
                : `Top ${displayedCollections.length} Collections by Allocated Storage`}
            </h4>
            {storage.collections.length > 10 && (
              <button
                type="button"
                onClick={() => setShowAllCollections((v) => !v)}
                className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-teal-800 hover:bg-slate-50 cursor-pointer"
              >
                {showAllCollections
                  ? 'Show Top 10'
                  : `View All ${storage.collections.length} Collections`}
              </button>
            )}
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-3 py-2.5 font-semibold">Collection</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Docs</th>
                  <th className="px-3 py-2.5 text-right font-semibold">
                    Avg Doc
                  </th>
                  <th className="px-3 py-2.5 text-right font-semibold">
                    Logical BSON
                  </th>
                  <th className="px-3 py-2.5 text-right font-semibold">
                    Compressed
                  </th>
                  <th className="px-3 py-2.5 text-right font-semibold">
                    Indexes
                  </th>
                  <th className="px-3 py-2.5 text-right font-semibold">
                    Disk + Index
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
                        ? col.documentCount.toLocaleString('en-IN')
                        : 'Unavailable'}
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
  return (
    <section
      aria-label="Application Health and Runtime Telemetry"
      className="rounded-2xl border border-slate-200 bg-white p-5 space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-teal-700" aria-hidden="true" />
            <h3 className="text-base font-semibold text-slate-900">
              Application Health & Runtime Telemetry
            </h3>
          </div>
          <p className="mt-1 text-xs text-slate-600">
            {health.monitoringScopeNote}
          </p>
        </div>
        <div className="text-right font-mono text-xs text-slate-600">
          <div>
            Version:{' '}
            <span className="font-semibold text-slate-900">
              v{health.version}
            </span>{' '}
            ({health.environment})
          </div>
          <div>Snapshot: {formatIstDate(health.timestamp, true)}</div>
        </div>
      </div>

      {/* Status & Telemetry Grid */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
            <Server className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            <span>Service Readiness</span>
          </div>
          <p
            className={`mt-1.5 text-lg font-bold ${
              health.ready ? 'text-emerald-700' : 'text-red-700'
            }`}
          >
            {health.ready ? 'Ready (200 OK)' : `Degraded (${health.status})`}
          </p>
          <p className="mt-0.5 font-mono text-xs text-slate-600 tabular-nums">
            Uptime: {formatDurationSeconds(health.uptimeSeconds)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
            <Database className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            <span>MongoDB Connectivity</span>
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
              ? 'Replica-set transactions enabled'
              : 'Transactions unavailable'}{' '}
            ·{' '}
            <span className="font-mono">
              {health.coldStart.dbConnectDurationMs !== null
                ? `${health.coldStart.dbConnectDurationMs} ms connect`
                : 'connect timing n/a'}
            </span>
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
          <p className="text-xs font-medium text-slate-600">
            API Latency (Process-Local)
          </p>
          <p className="mt-1.5 font-mono text-lg font-bold text-slate-900 tabular-nums">
            {health.apiMetrics.avgLatencyMs !== null
              ? `${health.apiMetrics.avgLatencyMs} ms avg`
              : 'No samples yet'}
          </p>
          <p className="mt-0.5 font-mono text-xs text-slate-600 tabular-nums">
            p95:{' '}
            {health.apiMetrics.p95LatencyMs !== null
              ? `${health.apiMetrics.p95LatencyMs} ms`
              : '—'}{' '}
            · max:{' '}
            {health.apiMetrics.maxLatencyMs !== null
              ? `${health.apiMetrics.maxLatencyMs} ms`
              : '—'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
          <p className="text-xs font-medium text-slate-600">
            API Error Rate & Cold Start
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
              ? 'Recent cold start (< 2 min)'
              : 'Worker warm (> 2 min uptime)'}
          </p>
        </div>
      </div>

      {/* Cold start & Foundation details */}
      <div className="grid grid-cols-1 gap-3 text-xs text-slate-600 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 p-3.5">
          <span className="font-semibold text-slate-800">
            Worker Lifecycle Note:
          </span>{' '}
          {health.coldStart.note} Started at{' '}
          <span className="font-mono">
            {formatIstDate(health.coldStart.processStartedAt, true)}
          </span>
          .
        </div>
        <div className="rounded-xl border border-slate-200 p-3.5">
          <span className="font-semibold text-slate-800">
            Index & Foundation Integrity:
          </span>{' '}
          {health.foundation.failed
            ? `Failed: ${health.foundation.failureReason ?? 'Unknown error'}`
            : health.foundation.indexIssuesCount > 0
            ? `${health.foundation.indexIssuesCount} index verification warning(s)`
            : 'Startup foundation & schema indexes verified.'}
        </div>
      </div>

      {/* Recent Sanitized Errors */}
      <div>
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <ShieldAlert className="h-4 w-4 text-slate-600" aria-hidden="true" />
            <h4 className="text-sm font-semibold text-slate-900">
              Recent Sanitized Server Errors (This Worker Session)
            </h4>
          </div>
          <span className="font-mono text-xs text-slate-500">
            {health.recentErrors.length} recorded
          </span>
        </div>

        {health.recentErrors.length === 0 ? (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5 text-xs text-emerald-900">
            No 5xx internal server errors recorded by this worker instance since startup.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-3 py-2 font-semibold">Time (IST)</th>
                  <th className="px-3 py-2 font-semibold">Route</th>
                  <th className="px-3 py-2 font-semibold">Code</th>
                  <th className="px-3 py-2 font-semibold">Sanitized Detail</th>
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
