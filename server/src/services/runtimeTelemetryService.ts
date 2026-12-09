import fs from 'node:fs';
import path from 'node:path';

export interface SanitizedRuntimeError {
  id: string;
  timestamp: string;
  statusCode: number;
  code: string;
  method: string;
  path: string;
  message: string;
}

export interface ApiRuntimeMetricsSnapshot {
  scope: 'PROCESS_LOCAL';
  note: string;
  totalRequests: number;
  successCount: number;
  clientErrorCount: number;
  serverErrorCount: number;
  errorRatePercent: number | null;
  sampleCount: number;
  avgLatencyMs: number | null;
  p95LatencyMs: number | null;
  maxLatencyMs: number | null;
}

export interface ColdStartSnapshot {
  scope: 'PROCESS_LOCAL';
  processStartedAt: string;
  processUptimeSeconds: number;
  isRecentColdStart: boolean;
  coldStartWindowSeconds: number;
  dbConnectDurationMs: number | null;
  note: string;
}

const MAX_LATENCY_SAMPLES = 200;
const MAX_RECENT_ERRORS = 25;
const COLD_START_WINDOW_SECONDS = 120;

const processStartedAt = new Date();
let dbConnectDurationMs: number | null = null;
let cachedPackageVersion: string | null = null;

let totalRequests = 0;
let successCount = 0;
let clientErrorCount = 0;
let serverErrorCount = 0;
const latencySamplesMs: number[] = [];
const recentErrors: SanitizedRuntimeError[] = [];
let errorSeq = 0;

export function getAppVersion(): string {
  if (cachedPackageVersion) {
    return cachedPackageVersion;
  }
  try {
    const pkgPath = path.resolve(process.cwd(), 'package.json');
    const raw = fs.readFileSync(pkgPath, 'utf8');
    const parsed = JSON.parse(raw) as { version?: unknown };
    if (typeof parsed.version === 'string' && parsed.version.trim()) {
      cachedPackageVersion = parsed.version.trim();
      return cachedPackageVersion;
    }
  } catch {
    // Fallback cleanly if package.json cannot be read
  }
  cachedPackageVersion = '1.0.0';
  return cachedPackageVersion;
}

export function sanitizeTelemetryText(raw: string): string {
  return raw
    .replace(/mongodb(\+srv)?:\/\/[^\s]+/gi, '[REDACTED_MONGODB_URI]')
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED_TOKEN]')
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[REDACTED_EMAIL]')
    .replace(/\b(?:\+?91[-\s]?)?[6-9]\d{9}\b/g, '[REDACTED_PHONE]')
    .replace(/(password|secret|token|jwt|apikey|api_key)\s*[:=]\s*\S+/gi, '$1=[REDACTED]')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 160);
}

export function sanitizeTelemetryPath(rawPath: string): string {
  const pathOnly = rawPath.split('?')[0] ?? '/';
  return pathOnly
    .replace(/[a-f0-9]{24}/gi, ':id')
    .slice(0, 120);
}

export function recordDbConnectDuration(durationMs: number): void {
  if (Number.isFinite(durationMs) && durationMs >= 0) {
    dbConnectDurationMs = Math.round(durationMs);
  }
}

export function recordApiRequestMetric(
  statusCode: number,
  durationMs: number
): void {
  totalRequests += 1;
  if (statusCode >= 500) {
    serverErrorCount += 1;
  } else if (statusCode >= 400) {
    clientErrorCount += 1;
  } else {
    successCount += 1;
  }

  if (Number.isFinite(durationMs) && durationMs >= 0) {
    const rounded = Math.round(durationMs * 10) / 10;
    latencySamplesMs.push(rounded);
    if (latencySamplesMs.length > MAX_LATENCY_SAMPLES) {
      latencySamplesMs.shift();
    }
  }
}

export function recordSanitizedRuntimeError(input: {
  statusCode: number;
  code: string;
  method?: string;
  path?: string;
  message: string;
}): void {
  errorSeq += 1;
  const entry: SanitizedRuntimeError = {
    id: `err-${errorSeq}-${Date.now()}`,
    timestamp: new Date().toISOString(),
    statusCode: input.statusCode,
    code: input.code.slice(0, 48),
    method: (input.method ?? 'UNKNOWN').toUpperCase().slice(0, 12),
    path: sanitizeTelemetryPath(input.path ?? '/api'),
    message: sanitizeTelemetryText(input.message) || 'Unexpected error.',
  };

  recentErrors.unshift(entry);
  if (recentErrors.length > MAX_RECENT_ERRORS) {
    recentErrors.length = MAX_RECENT_ERRORS;
  }
}

export function getApiRuntimeMetricsSnapshot(): ApiRuntimeMetricsSnapshot {
  const sampleCount = latencySamplesMs.length;
  let avgLatencyMs: number | null = null;
  let p95LatencyMs: number | null = null;
  let maxLatencyMs: number | null = null;

  if (sampleCount > 0) {
    const sum = latencySamplesMs.reduce((acc, v) => acc + v, 0);
    avgLatencyMs = Math.round((sum / sampleCount) * 10) / 10;
    const sorted = [...latencySamplesMs].sort((a, b) => a - b);
    const p95Idx = Math.min(
      sorted.length - 1,
      Math.max(0, Math.ceil(sorted.length * 0.95) - 1)
    );
    p95LatencyMs = sorted[p95Idx];
    maxLatencyMs = sorted[sorted.length - 1];
  }

  const errorRatePercent =
    totalRequests > 0
      ? Math.round((serverErrorCount / totalRequests) * 1000) / 10
      : null;

  return {
    scope: 'PROCESS_LOCAL',
    note: 'In-memory metrics collected by this active Node.js worker since last restart; resets on Render sleep or deploy.',
    totalRequests,
    successCount,
    clientErrorCount,
    serverErrorCount,
    errorRatePercent,
    sampleCount,
    avgLatencyMs,
    p95LatencyMs,
    maxLatencyMs,
  };
}

export function getColdStartSnapshot(): ColdStartSnapshot {
  const uptimeSeconds = Math.floor(process.uptime());
  return {
    scope: 'PROCESS_LOCAL',
    processStartedAt: processStartedAt.toISOString(),
    processUptimeSeconds: uptimeSeconds,
    isRecentColdStart: uptimeSeconds < COLD_START_WINDOW_SECONDS,
    coldStartWindowSeconds: COLD_START_WINDOW_SECONDS,
    dbConnectDurationMs,
    note:
      uptimeSeconds < COLD_START_WINDOW_SECONDS
        ? 'Worker started within the last 2 minutes (typical after a Render Free-tier wake-up or redeploy).'
        : 'Worker has remained warm past the initial 2-minute cold-start window.',
  };
}

export function getRecentSanitizedErrors(limit = 15): SanitizedRuntimeError[] {
  return recentErrors.slice(0, Math.max(1, Math.min(MAX_RECENT_ERRORS, limit)));
}

export function resetRuntimeTelemetryForTesting(): void {
  totalRequests = 0;
  successCount = 0;
  clientErrorCount = 0;
  serverErrorCount = 0;
  latencySamplesMs.length = 0;
  recentErrors.length = 0;
  dbConnectDurationMs = null;
  errorSeq = 0;
}
