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
    !path.startsWith('/api/auth/me')
  ) {
    unauthorizedHandler?.({ path, code });
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<{ data: T; meta?: Record<string, unknown> }> {
  const headers = new Headers(options.headers);
  headers.set('Accept', 'application/json');
  headers.set('X-Requested-With', 'DailyDoodh');

  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(path, {
    ...options,
    headers,
    credentials: 'include',
  });

  const contentType = response.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) {
    throw new ApiClientError(
      response.status,
      'INVALID_RESPONSE',
      'Received an unexpected response from the server.'
    );
  }

  const payload = (await response.json()) as ApiResponseEnvelope<T>;
  if (!response.ok || !payload.success) {
    const errorCode = payload.error?.code ?? 'REQUEST_FAILED';
    if (
      response.status === 401 &&
      !path.startsWith('/api/auth/login') &&
      !path.startsWith('/api/auth/me')
    ) {
      unauthorizedHandler?.({ path, code: errorCode });
    }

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
