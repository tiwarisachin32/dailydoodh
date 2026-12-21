export class ApiConfigError extends Error {
  public readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'ApiConfigError';
    this.code = code;
  }
}

interface CapacitorWindowLike {
  Capacitor?: {
    isNativePlatform?: () => boolean;
    getPlatform?: () => string;
  };
}

export interface ResolveApiUrlOptions {
  apiBaseUrl?: string | null;
  isNative?: boolean;
}

/**
 * Returns true when running inside a native Capacitor WebView shell (Android/iOS).
 * Safely returns false in standard browsers, SSR, and Node/Vitest environments.
 */
export function isNativeCapacitorPlatform(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  const cap = (window as unknown as CapacitorWindowLike).Capacitor;
  if (!cap) {
    return false;
  }
  if (typeof cap.isNativePlatform === 'function') {
    try {
      return Boolean(cap.isNativePlatform());
    } catch {
      return false;
    }
  }
  return false;
}

/**
 * Normalizes and validates an optional API base URL.
 * - Empty/unset returns '' so web/PWA builds continue using relative `/api/...` paths.
 * - When configured, strictly enforces an HTTPS origin with no credentials, path, query, or hash.
 */
export function normalizeApiBaseUrl(raw?: string | null): string {
  if (typeof raw !== 'string') {
    return '';
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return '';
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new ApiConfigError(
      'INVALID_API_BASE_URL',
      'VITE_API_BASE_URL must be a valid HTTPS origin (for example, https://api.example.com).'
    );
  }

  if (parsed.username || parsed.password) {
    throw new ApiConfigError(
      'INVALID_API_BASE_URL',
      'VITE_API_BASE_URL must not contain embedded credentials.'
    );
  }

  if (parsed.protocol !== 'https:') {
    throw new ApiConfigError(
      'INSECURE_API_BASE_URL',
      'VITE_API_BASE_URL must use HTTPS. Cleartext HTTP API endpoints are not allowed.'
    );
  }

  if (parsed.search || parsed.hash) {
    throw new ApiConfigError(
      'INVALID_API_BASE_URL',
      'VITE_API_BASE_URL must not include query parameters or hash fragments.'
    );
  }

  if (parsed.pathname !== '/' && parsed.pathname !== '') {
    throw new ApiConfigError(
      'INVALID_API_BASE_URL',
      'VITE_API_BASE_URL must be an origin only without a path prefix (for example, https://api.example.com).'
    );
  }

  return parsed.origin;
}

/**
 * Reads the build-time configured HTTPS backend origin, if any.
 */
export function getConfiguredApiBaseUrl(): string {
  const env = (
    import.meta as unknown as { env?: Record<string, string | undefined> }
  ).env;
  return normalizeApiBaseUrl(env?.VITE_API_BASE_URL);
}

/**
 * Resolves a root-relative API path against the configured backend URL.
 * - Web/PWA with unset VITE_API_BASE_URL returns the exact relative path unchanged.
 * - Configured HTTPS VITE_API_BASE_URL prefixes the path with the normalized HTTPS origin.
 * - Native Capacitor runtime without VITE_API_BASE_URL fails explicitly instead of hitting https://localhost/api.
 */
export function resolveApiUrl(
  path: string,
  options?: ResolveApiUrlOptions
): string {
  if (typeof path !== 'string' || !path) {
    throw new ApiConfigError(
      'INVALID_API_PATH',
      'API request path must be a non-empty root-relative path.'
    );
  }

  if (path.startsWith('//') || !path.startsWith('/')) {
    throw new ApiConfigError(
      'INVALID_API_PATH',
      'API request path must be a root-relative path starting with a single slash.'
    );
  }

  const isNative = options?.isNative ?? isNativeCapacitorPlatform();
  const baseUrl =
    options && Object.prototype.hasOwnProperty.call(options, 'apiBaseUrl')
      ? normalizeApiBaseUrl(options.apiBaseUrl)
      : getConfiguredApiBaseUrl();

  if (!baseUrl) {
    if (isNative) {
      throw new ApiConfigError(
        'API_BASE_URL_REQUIRED',
        'Android builds require an HTTPS VITE_API_BASE_URL pointing to the DailyDoodh backend.'
      );
    }
    return path;
  }

  return `${baseUrl}${path}`;
}
