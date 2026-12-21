import { ApiConfigError, resolveApiUrl } from './apiConfig';
import {
  applyAuthHeadersForFetch,
  getAuthFetchCredentials,
  isNativeTokenAuthActive,
  nativeAuthSession,
} from './nativeAuthSession';

export class ApiClientError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(
    statusCode: number,
    code: string,
    message: string,
    details?: unknown
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

interface ApiResponseEnvelope<T> {
  success: boolean;
  data?: T;
  meta?: Record<string, unknown>;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
}

type UnauthorizedHandler = (info: { path: string; code: string }) => void;

let unauthorizedHandler: UnauthorizedHandler | null = null;

export function setUnauthorizedHandler(
  handler: UnauthorizedHandler | null
): void {
  unauthorizedHandler = handler;
}

export function notifyUnauthorizedResponse(
  status: number,
  path: string,
  code: string
): void {
  if (
    status === 401 &&
    !path.startsWith('/api/auth/login') &&
    !path.startsWith('/api/auth/customer/login') &&
    !path.startsWith('/api/auth/native/login') &&
    !path.startsWith('/api/auth/native/customer/login') &&
    !path.startsWith('/api/auth/native/refresh') &&
    !path.startsWith('/api/auth/me')
  ) {
    unauthorizedHandler?.({ path, code });
  }
}

export const DEFAULT_API_TIMEOUT_MS = 25_000;
const TRANSIENT_RETRY_DELAY_MS = 700;
const RETRYABLE_GATEWAY_STATUSES = new Set([502, 503, 504]);

export interface ApiRequestOptions extends RequestInit {
  timeoutMs?: number;
  disableRetry?: boolean;
  disableDedup?: boolean;
}

interface InFlightGetEntry {
  epoch: number;
  promise: Promise<{ data: unknown; meta?: Record<string, unknown> }>;
}

let sessionEpoch = 0;
const inFlightGetRequests = new Map<string, InFlightGetEntry>();
const activeInternalControllers = new Set<AbortController>();
const activeSlowGetIds = new Set<number>();
let nextSlowGetId = 1;
const coldStartListeners = new Set<(waking: boolean) => void>();

export function subscribeColdStartStatus(
  listener: (waking: boolean) => void
): () => void {
  coldStartListeners.add(listener);
  listener(activeSlowGetIds.size > 0);
  return () => {
    coldStartListeners.delete(listener);
  };
}

function notifyColdStartListeners(): void {
  const waking = activeSlowGetIds.size > 0;
  for (const listener of coldStartListeners) {
    listener(waking);
  }
}

function isSessionBoundaryPath(path: string): boolean {
  return (
    path.startsWith('/api/health') ||
    path.startsWith('/api/ready') ||
    path.startsWith('/api/auth/login') ||
    path.startsWith('/api/auth/logout')
  );
}

export function isIdempotentReadMethod(method?: string): boolean {
  const normalized = (method ?? 'GET').toUpperCase();
  return normalized === 'GET' || normalized === 'HEAD';
}

export function resetApiClientSessionState(): void {
  sessionEpoch += 1;
  inFlightGetRequests.clear();
  activeSlowGetIds.clear();
  notifyColdStartListeners();
  for (const controller of activeInternalControllers) {
    try {
      controller.abort();
    } catch {
      // Ignore abort errors on already settled controllers
    }
  }
  activeInternalControllers.clear();
}

export function clearInFlightApiRequests(): void {
  resetApiClientSessionState();
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchWithTimeout(
  path: string,
  options: ApiRequestOptions,
  timeoutMs: number
): Promise<Response> {
  const externalSignal = options.signal;
  if (externalSignal?.aborted) {
    throw new ApiClientError(0, 'REQUEST_ABORTED', 'Request was cancelled.');
  }

  const controller = externalSignal ? null : new AbortController();
  if (controller) {
    activeInternalControllers.add(controller);
  }
  let timedOut = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const {
    timeoutMs: _timeoutMs,
    disableRetry: _disableRetry,
    disableDedup: _disableDedup,
    ...fetchInit
  } = options;

  const requestUrl = resolveApiUrl(path);
  const credentials = getAuthFetchCredentials();

  try {
    if (externalSignal) {
      const fetchPromise = fetch(requestUrl, {
        ...fetchInit,
        signal: externalSignal,
        credentials,
      });
      const timeoutPromise = new Promise<never>((_resolve, reject) => {
        timer = setTimeout(() => {
          timedOut = true;
          reject(
            new ApiClientError(
              504,
              'REQUEST_TIMEOUT',
              'Server took too long to respond. Please check your connection and retry.'
            )
          );
        }, timeoutMs);
      });
      return await Promise.race([fetchPromise, timeoutPromise]);
    }

    timer = setTimeout(() => {
      timedOut = true;
      controller!.abort();
    }, timeoutMs);

    return await fetch(requestUrl, {
      ...fetchInit,
      signal: controller!.signal,
      credentials,
    });
  } catch (err) {
    if (timedOut) {
      throw new ApiClientError(
        504,
        'REQUEST_TIMEOUT',
        'Server took too long to respond. Please check your connection and retry.'
      );
    }
    if (externalSignal?.aborted) {
      throw new ApiClientError(0, 'REQUEST_ABORTED', 'Request was cancelled.');
    }
    throw err;
  } finally {
    if (controller) {
      activeInternalControllers.delete(controller);
    }
    if (timer !== undefined) {
      clearTimeout(timer);
    }
  }
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {}
): Promise<{ data: T; meta?: Record<string, unknown> }> {
  const requestEpoch = sessionEpoch;
  const sessionBound = !isSessionBoundaryPath(path);
  const method = (options.method ?? 'GET').toUpperCase();
  const isSafeRead = isIdempotentReadMethod(method);
  const canDedup =
    isSafeRead &&
    !options.disableDedup &&
    !options.signal &&
    !options.headers &&
    !options.body;

  if (canDedup) {
    const existing = inFlightGetRequests.get(path);
    if (existing && existing.epoch === requestEpoch) {
      return existing.promise as Promise<{
        data: T;
        meta?: Record<string, unknown>;
      }>;
    }
  }

  const assertSameSession = () => {
    if (sessionBound && requestEpoch !== sessionEpoch) {
      throw new ApiClientError(
        401,
        'SESSION_CHANGED',
        'Session changed while request was in progress.'
      );
    }
  };

  const execute = async (): Promise<{ data: T; meta?: Record<string, unknown> }> => {
    assertSameSession();
    if (options.signal?.aborted) {
      throw new ApiClientError(0, 'REQUEST_ABORTED', 'Request was cancelled.');
    }

    const headers = new Headers(options.headers);
    headers.set('Accept', 'application/json');
    headers.set('X-Requested-With', 'DailyDoodh');

    if (options.body && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }

    const timeoutMs = options.timeoutMs ?? DEFAULT_API_TIMEOUT_MS;
    const maxAttempts =
      isSafeRead && !options.disableRetry && !options.signal ? 2 : 1;
    const isAuthEntryPath =
      path.startsWith('/api/auth/login') ||
      path.startsWith('/api/auth/customer/login') ||
      path.startsWith('/api/auth/native/');
    let refreshedAfter401 = false;

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      assertSameSession();
      if (isNativeTokenAuthActive()) {
        await applyAuthHeadersForFetch(headers, path);
        assertSameSession();
      }

      let response: Response;
      try {
        response = await fetchWithTimeout(
          path,
          { ...options, method, headers },
          timeoutMs
        );
      } catch (err) {
        if (err instanceof ApiConfigError) {
          throw new ApiClientError(0, err.code, err.message);
        }
        assertSameSession();
        const callerAborted = Boolean(options.signal?.aborted);
        if (
          !callerAborted &&
          isSafeRead &&
          attempt < maxAttempts
        ) {
          await sleep(TRANSIENT_RETRY_DELAY_MS);
          assertSameSession();
          continue;
        }
        if (err instanceof ApiClientError) {
          throw err;
        }
        throw new ApiClientError(
          0,
          'NETWORK_ERROR',
          err instanceof Error && err.message
            ? err.message
            : 'Unable to reach the server. Please retry.'
        );
      }

      assertSameSession();

      const contentType = response.headers.get('content-type') ?? '';
      if (
        isSafeRead &&
        attempt < maxAttempts &&
        RETRYABLE_GATEWAY_STATUSES.has(response.status) &&
        !contentType.includes('application/json')
      ) {
        await sleep(TRANSIENT_RETRY_DELAY_MS);
        assertSameSession();
        continue;
      }

      // In native token mode, refresh ONCE and retry ONLY idempotent reads on 401.
      // Financial and operational mutations are NEVER automatically retried.
      if (
        response.status === 401 &&
        isNativeTokenAuthActive() &&
        !isAuthEntryPath &&
        isSafeRead &&
        !refreshedAfter401
      ) {
        refreshedAfter401 = true;
        const refreshResult = await nativeAuthSession.refreshSession();
        assertSameSession();
        if (refreshResult.ok) {
          await applyAuthHeadersForFetch(headers, path);
          const retryResponse = await fetchWithTimeout(
            path,
            { ...options, method, headers },
            timeoutMs
          );
          assertSameSession();
          response = retryResponse;
        } else if (refreshResult.reason === 'NETWORK_ERROR') {
          throw new ApiClientError(
            0,
            refreshResult.code ?? 'NETWORK_ERROR',
            refreshResult.message ?? 'Unable to reach the server. Please retry.'
          );
        }
      }

      const finalContentType = response.headers.get('content-type') ?? '';
      if (!finalContentType.includes('application/json')) {
        throw new ApiClientError(
          response.status,
          'INVALID_RESPONSE',
          'Received an unexpected response from the server.'
        );
      }

      const payload = (await response.json()) as ApiResponseEnvelope<T>;
      assertSameSession();

      if (!response.ok || !payload.success) {
        const errorCode = payload.error?.code ?? 'REQUEST_FAILED';
        notifyUnauthorizedResponse(response.status, path, errorCode);

        throw new ApiClientError(
          response.status,
          errorCode,
          payload.error?.message ?? 'Request failed. Please try again.',
          payload.error?.details
        );
      }

      return {
        data: payload.data as T,
        meta: payload.meta,
      };
    }

    throw new ApiClientError(500, 'REQUEST_FAILED', 'Request failed. Please try again.');
  };

  const runTracked = async (): Promise<{
    data: T;
    meta?: Record<string, unknown>;
  }> => {
    if (!isSafeRead) {
      return execute();
    }
    const slowId = nextSlowGetId++;
    let markedSlow = false;
    const slowTimer = setTimeout(() => {
      markedSlow = true;
      activeSlowGetIds.add(slowId);
      notifyColdStartListeners();
    }, 3_500);

    try {
      return await execute();
    } finally {
      clearTimeout(slowTimer);
      if (markedSlow) {
        activeSlowGetIds.delete(slowId);
        notifyColdStartListeners();
      }
    }
  };

  if (!canDedup) {
    return runTracked();
  }

  let entry!: InFlightGetEntry;
  const pending = runTracked().finally(() => {
    if (inFlightGetRequests.get(path) === entry) {
      inFlightGetRequests.delete(path);
    }
  });
  entry = { epoch: requestEpoch, promise: pending };
  inFlightGetRequests.set(path, entry);
  return pending;
}
