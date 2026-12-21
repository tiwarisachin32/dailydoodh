import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { isNativeCapacitorPlatform } from './apiConfig';

export type SupportedDocumentKind = 'pdf' | 'zip' | 'csv' | 'png';

export const TEMP_DOCS_SUBDIR = 'dailydoodh-docs';
export const TEMP_FILE_TTL_MS = 30 * 60 * 1_000; // 30 minutes
export const MAX_DOCUMENT_FILENAME_LENGTH = 120;

const DOCUMENT_RULES: Record<
  SupportedDocumentKind,
  {
    extension: string;
    mimeTypes: readonly string[];
    maxBytes: number;
    label: string;
  }
> = {
  pdf: {
    extension: '.pdf',
    mimeTypes: ['application/pdf'],
    maxBytes: 20 * 1024 * 1024, // 20 MB
    label: 'PDF document',
  },
  zip: {
    extension: '.zip',
    mimeTypes: ['application/zip', 'application/x-zip-compressed'],
    maxBytes: 50 * 1024 * 1024, // 50 MB
    label: 'ZIP archive',
  },
  csv: {
    extension: '.csv',
    mimeTypes: ['text/csv', 'application/csv', 'text/plain'],
    maxBytes: 15 * 1024 * 1024, // 15 MB
    label: 'CSV report',
  },
  png: {
    extension: '.png',
    mimeTypes: ['image/png'],
    maxBytes: 5 * 1024 * 1024, // 5 MB
    label: 'PNG image',
  },
};

export interface DocumentValidationResult {
  valid: boolean;
  reason?:
    | 'EMPTY_FILE'
    | 'FILE_TOO_LARGE'
    | 'INVALID_CONTENT_TYPE';
  message?: string;
  maxBytes?: number;
}

export interface TempDocumentHandle {
  path: string;
  uri: string;
  filename: string;
  sizeBytes: number;
  release: () => void;
}

export type NativeShareOutcome =
  | { status: 'shared' }
  | { status: 'cancelled' }
  | { status: 'unsupported'; reason: string }
  | { status: 'failed'; reason: string };

export type NativeSaveOutcome =
  | { status: 'saved'; filename: string; locationLabel: string }
  | { status: 'fallback_shared'; filename: string }
  | { status: 'failed'; reason: string };

/** Active leases prevent cleanup from deleting files currently open in share/view sheets. */
const activeTempDocLeases = new Map<string, number>();

export function getDocumentRule(kind: SupportedDocumentKind) {
  return DOCUMENT_RULES[kind];
}

export function extractFilenameFromContentDisposition(
  disposition: string | null | undefined
): string {
  if (!disposition) return '';
  const matchStar = disposition.match(/filename\*\s*=\s*UTF-8''([^;\r\n]+)/i);
  if (matchStar?.[1]) {
    try {
      return decodeURIComponent(matchStar[1].trim());
    } catch {
      return matchStar[1].trim();
    }
  }
  const match = disposition.match(/filename\s*=\s*"?([^";\r\n]+)"?/i);
  return match?.[1]?.trim() ?? '';
}

/**
 * Sanitizes untrusted server/response filenames to prevent path traversal,
 * null bytes, hidden dotfiles, unsafe characters, or wrong extensions.
 */
export function sanitizeDocumentFilename(
  rawName: string | null | undefined,
  fallbackFilename: string,
  kind: SupportedDocumentKind
): string {
  const { extension } = DOCUMENT_RULES[kind];

  const cleanCandidate = (value: string | null | undefined): string => {
    if (!value || typeof value !== 'string') return '';
    // Strip null bytes and control chars first
    const withoutCtl = value.replace(/[\x00-\x1f\x7f]/g, '').trim();
    if (!withoutCtl) return '';
    // Drop any directory segments (both POSIX and Windows separators)
    const baseName = withoutCtl.split(/[\\/]+/).pop() ?? '';
    // Remove traversal dot sequences and keep only safe filename chars
    const safe = baseName
      .replace(/\.\.+/g, '.')
      .replace(/[^A-Za-z0-9._-]/g, '-')
      .replace(/-{2,}/g, '-')
      .replace(/^[._-]+/, '')
      .replace(/[._-]+$/, '');
    return safe;
  };

  let base = cleanCandidate(rawName);
  if (!base) {
    base = cleanCandidate(fallbackFilename) || `DailyDoodh-Document${extension}`;
  }

  // Strip any existing trailing extension mismatch before forcing expected extension
  const lowerExt = extension.toLowerCase();
  if (base.toLowerCase().endsWith(lowerExt)) {
    base = base.slice(0, -lowerExt.length);
  }
  base = base.replace(/[._-]+$/, '');
  if (!base) {
    base = 'DailyDoodh-Document';
  }

  const maxBaseLen = Math.max(16, MAX_DOCUMENT_FILENAME_LENGTH - lowerExt.length);
  return `${base.slice(0, maxBaseLen)}${lowerExt}`;
}

export function validateDocumentContentType(
  contentType: string | null | undefined,
  kind: SupportedDocumentKind
): boolean {
  if (!contentType) return false;
  const normalized = contentType.split(';')[0]?.trim().toLowerCase() ?? '';
  if (!normalized) return false;
  return DOCUMENT_RULES[kind].mimeTypes.includes(normalized);
}

export function validateDocumentSize(
  sizeBytes: number,
  kind: SupportedDocumentKind
): DocumentValidationResult {
  const rule = DOCUMENT_RULES[kind];
  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0) {
    return {
      valid: false,
      reason: 'EMPTY_FILE',
      message: `The server returned an empty ${rule.label}.`,
    };
  }
  if (sizeBytes > rule.maxBytes) {
    return {
      valid: false,
      reason: 'FILE_TOO_LARGE',
      message: `This ${rule.label} exceeds the maximum allowed size (${Math.round(
        rule.maxBytes / (1024 * 1024)
      )} MB).`,
      maxBytes: rule.maxBytes,
    };
  }
  return { valid: true };
}

export function validateDocumentResponse(params: {
  contentType: string | null | undefined;
  contentLengthHeader?: string | null;
  sizeBytes: number;
  kind: SupportedDocumentKind;
}): DocumentValidationResult {
  if (!validateDocumentContentType(params.contentType, params.kind)) {
    const rule = DOCUMENT_RULES[params.kind];
    return {
      valid: false,
      reason: 'INVALID_CONTENT_TYPE',
      message: `Server did not return a valid ${rule.label}.`,
    };
  }

  if (params.contentLengthHeader) {
    const declared = Number(params.contentLengthHeader);
    if (Number.isFinite(declared) && declared > DOCUMENT_RULES[params.kind].maxBytes) {
      return validateDocumentSize(declared, params.kind);
    }
  }

  return validateDocumentSize(params.sizeBytes, params.kind);
}

export function getDocumentMimeType(kind: SupportedDocumentKind): string {
  return DOCUMENT_RULES[kind].mimeTypes[0] ?? 'application/octet-stream';
}

/**
 * Parses timestamp prefix from temp filename: `<epochMs>-<safeName>`.
 */
export function parseTempFileTimestamp(name: string): number | null {
  const match = /^(\d{13})-/.exec(name);
  if (!match?.[1]) return null;
  const ts = Number(match[1]);
  return Number.isFinite(ts) ? ts : null;
}

export function isTempFileExpired(
  name: string,
  nowMs: number = Date.now(),
  ttlMs: number = TEMP_FILE_TTL_MS
): boolean {
  const ts = parseTempFileTimestamp(name);
  if (ts === null) return false;
  return nowMs - ts > ttlMs;
}

export function acquireTempDocLease(path: string): () => void {
  const current = activeTempDocLeases.get(path) ?? 0;
  activeTempDocLeases.set(path, current + 1);
  let released = false;
  return () => {
    if (released) return;
    released = true;
    const count = (activeTempDocLeases.get(path) ?? 1) - 1;
    if (count <= 0) {
      activeTempDocLeases.delete(path);
    } else {
      activeTempDocLeases.set(path, count);
    }
  };
}

export function isTempDocLeased(path: string): boolean {
  return (activeTempDocLeases.get(path) ?? 0) > 0;
}

export function getActiveTempDocLeaseCount(): number {
  return activeTempDocLeases.size;
}

/**
 * Chunked base64 encoder to avoid stack overflows on large PDF/ZIP blobs.
 */
export async function blobToBase64Chunked(blob: Blob): Promise<string> {
  const buffer = await blob.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  const chunks: string[] = [];
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));
    chunks.push(String.fromCharCode(...slice));
  }
  return btoa(chunks.join(''));
}

/**
 * Triggers a standard Web/PWA browser blob download (unchanged behavior).
 */
export function triggerBrowserBlobDownload(
  blob: Blob,
  filename: string,
  kind: SupportedDocumentKind
): void {
  const safeName = sanitizeDocumentFilename(filename, filename, kind);
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = safeName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

/**
 * Removes expired temporary documents in app-private Cache storage without
 * touching any file held by an active share or view lease.
 */
export async function cleanupExpiredTempDocuments(
  nowMs: number = Date.now(),
  ttlMs: number = TEMP_FILE_TTL_MS
): Promise<{ deletedCount: number; skippedActiveCount: number }> {
  if (!isNativeCapacitorPlatform()) {
    return { deletedCount: 0, skippedActiveCount: 0 };
  }

  let deletedCount = 0;
  let skippedActiveCount = 0;

  try {
    const listing = await Filesystem.readdir({
      directory: Directory.Cache,
      path: TEMP_DOCS_SUBDIR,
    });

    for (const entry of listing.files) {
      const name = typeof entry === 'string' ? entry : entry.name;
      if (!name) continue;
      const relPath = `${TEMP_DOCS_SUBDIR}/${name}`;
      if (!isTempFileExpired(name, nowMs, ttlMs)) continue;
      if (isTempDocLeased(relPath)) {
        skippedActiveCount += 1;
        continue;
      }
      try {
        await Filesystem.deleteFile({
          directory: Directory.Cache,
          path: relPath,
        });
        deletedCount += 1;
      } catch {
        // Ignore individual delete failures (file may already be evicted by OS)
      }
    }
  } catch {
    // Subdir may not exist yet; safe no-op
  }

  return { deletedCount, skippedActiveCount };
}

/**
 * Writes an authenticated document blob into app-private temporary Cache storage
 * and returns a secure FileProvider URI suitable for Android sharing/viewing.
 */
export async function writeTempDocumentOnNative(
  blob: Blob,
  filename: string,
  kind: SupportedDocumentKind
): Promise<TempDocumentHandle> {
  const sizeCheck = validateDocumentSize(blob.size, kind);
  if (!sizeCheck.valid) {
    throw new Error(sizeCheck.message ?? 'Document validation failed.');
  }

  const safeName = sanitizeDocumentFilename(filename, filename, kind);
  const stampedName = `${Date.now()}-${safeName}`;
  const relPath = `${TEMP_DOCS_SUBDIR}/${stampedName}`;

  // Best-effort cleanup of expired unleased files before writing new file.
  void cleanupExpiredTempDocuments();

  const base64Data = await blobToBase64Chunked(blob);
  await Filesystem.writeFile({
    directory: Directory.Cache,
    path: relPath,
    data: base64Data,
    recursive: true,
  });

  const { uri } = await Filesystem.getUri({
    directory: Directory.Cache,
    path: relPath,
  });

  const release = acquireTempDocLease(relPath);
  return {
    path: relPath,
    uri,
    filename: safeName,
    sizeBytes: blob.size,
    release,
  };
}

function isUserCancelError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  const msg = `${err.name} ${err.message}`.toLowerCase();
  return (
    err.name === 'AbortError' ||
    msg.includes('cancel') ||
    msg.includes('dismissed')
  );
}

/**
 * Shares an authenticated document via Android FileProvider content URI
 * (never exposing raw private paths or auth tokens). Falls back to Web Share API
 * or browser download on Web/PWA.
 */
export async function shareAuthenticatedDocument(params: {
  blob: Blob;
  filename: string;
  kind: SupportedDocumentKind;
  title: string;
  text?: string;
}): Promise<NativeShareOutcome> {
  const safeName = sanitizeDocumentFilename(
    params.filename,
    params.filename,
    params.kind
  );
  const sizeCheck = validateDocumentSize(params.blob.size, params.kind);
  if (!sizeCheck.valid) {
    return {
      status: 'failed',
      reason: sizeCheck.message ?? 'Invalid document size.',
    };
  }

  if (isNativeCapacitorPlatform()) {
    let tempHandle: TempDocumentHandle | null = null;
    try {
      const canShareRes = await Share.canShare();
      if (!canShareRes.value) {
        return {
          status: 'unsupported',
          reason: 'Sharing is not available on this device.',
        };
      }
      tempHandle = await writeTempDocumentOnNative(
        params.blob,
        safeName,
        params.kind
      );
      await Share.share({
        title: params.title,
        text: params.text?.trim() || undefined,
        files: [tempHandle.uri],
        dialogTitle: params.title,
      });
      return { status: 'shared' };
    } catch (err) {
      if (isUserCancelError(err)) {
        return { status: 'cancelled' };
      }
      return {
        status: 'failed',
        reason:
          err instanceof Error
            ? err.message
            : 'Unable to open the share sheet on this device.',
      };
    } finally {
      if (tempHandle) {
        // Keep lease briefly so target app can finish reading the FileProvider URI
        const releaseFn = tempHandle.release;
        setTimeout(() => releaseFn(), 60_000);
      }
    }
  }

  // Web/PWA fallback using Web Share API files when supported
  try {
    const file = new File([params.blob], safeName, {
      type: getDocumentMimeType(params.kind),
    });
    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function' &&
      typeof navigator.canShare === 'function' &&
      navigator.canShare({ files: [file] })
    ) {
      await navigator.share({
        files: [file],
        title: params.title,
        text: params.text?.trim() || undefined,
      });
      return { status: 'shared' };
    }
    return {
      status: 'unsupported',
      reason: 'Direct file sharing is not supported in this browser.',
    };
  } catch (err) {
    if (isUserCancelError(err)) {
      return { status: 'cancelled' };
    }
    return {
      status: 'failed',
      reason:
        err instanceof Error ? err.message : 'Unable to share this document.',
    };
  }
}

/**
 * Saves an authenticated document to app-scoped Documents/DailyDoodh on Android
 * (no broad storage permission required), falling back to the share sheet if needed.
 * Preserves standard browser <a download> on Web/PWA.
 */
export async function saveAuthenticatedDocument(params: {
  blob: Blob;
  filename: string;
  kind: SupportedDocumentKind;
  title?: string;
}): Promise<NativeSaveOutcome> {
  const safeName = sanitizeDocumentFilename(
    params.filename,
    params.filename,
    params.kind
  );
  const sizeCheck = validateDocumentSize(params.blob.size, params.kind);
  if (!sizeCheck.valid) {
    return {
      status: 'failed',
      reason: sizeCheck.message ?? 'Invalid document size.',
    };
  }

  if (!isNativeCapacitorPlatform()) {
    triggerBrowserBlobDownload(params.blob, safeName, params.kind);
    return {
      status: 'saved',
      filename: safeName,
      locationLabel: safeName,
    };
  }

  try {
    const base64Data = await blobToBase64Chunked(params.blob);
    const targetPath = `DailyDoodh/${safeName}`;
    await Filesystem.writeFile({
      directory: Directory.Documents,
      path: targetPath,
      data: base64Data,
      recursive: true,
    });
    return {
      status: 'saved',
      filename: safeName,
      locationLabel: `Documents/${targetPath}`,
    };
  } catch {
    // Scoped storage fallback: hand off through the secure share/save sheet
    const shareRes = await shareAuthenticatedDocument({
      blob: params.blob,
      filename: safeName,
      kind: params.kind,
      title: params.title ?? safeName,
    });
    if (shareRes.status === 'shared') {
      return { status: 'fallback_shared', filename: safeName };
    }
    if (shareRes.status === 'cancelled') {
      return { status: 'failed', reason: 'CANCELLED' };
    }
    return {
      status: 'failed',
      reason: shareRes.reason,
    };
  }
}
