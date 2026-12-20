import { lazy, type ComponentType } from 'react';

export const CHUNK_RELOAD_STORAGE_KEY = 'dd_chunk_reload_at';
export const DEFAULT_CHUNK_RELOAD_COOLDOWN_MS = 15_000;

const CHUNK_ERROR_MESSAGE_RE =
  /failed to fetch dynamically imported module|loading chunk [\w-]+ failed|importing a module script failed|error loading dynamically imported module|unable to preload css/i;

export function isChunkLoadError(error: unknown): boolean {
  if (!error) return false;
  if (typeof error === 'string') {
    return CHUNK_ERROR_MESSAGE_RE.test(error);
  }
  if (error instanceof Error) {
    if (error.name === 'ChunkLoadError') return true;
    return CHUNK_ERROR_MESSAGE_RE.test(error.message ?? '');
  }
  if (typeof error === 'object' && 'message' in error) {
    const msg = (error as { message?: unknown }).message;
    return typeof msg === 'string' && CHUNK_ERROR_MESSAGE_RE.test(msg);
  }
  return false;
}

export function triggerGuardedChunkReload(
  cooldownMs = DEFAULT_CHUNK_RELOAD_COOLDOWN_MS,
  storage?: Pick<Storage, 'getItem' | 'setItem'>,
  reloadFn?: () => void
): boolean {
  const targetStorage =
    storage ?? (typeof window !== 'undefined' ? window.sessionStorage : undefined);
  const triggerReload =
    reloadFn ??
    (typeof window !== 'undefined' ? () => window.location.reload() : undefined);

  if (!triggerReload) {
    return false;
  }

  const now = Date.now();
  try {
    if (targetStorage) {
      const rawPrev = targetStorage.getItem(CHUNK_RELOAD_STORAGE_KEY);
      const prevTs = rawPrev ? Number(rawPrev) : NaN;
      if (Number.isFinite(prevTs) && now - prevTs < cooldownMs) {
        return false;
      }
      targetStorage.setItem(CHUNK_RELOAD_STORAGE_KEY, String(now));
    }
  } catch {
    // Ignore storage quota or private browsing errors and avoid unbounded reload loops
    return false;
  }

  triggerReload();
  return true;
}

export async function importWithChunkRecovery<TModule>(
  loader: () => Promise<TModule>,
  options?: {
    retryDelayMs?: number;
    onReload?: () => boolean;
  }
): Promise<TModule> {
  try {
    return await loader();
  } catch (firstError) {
    if (!isChunkLoadError(firstError)) {
      throw firstError;
    }

    const delayMs = options?.retryDelayMs ?? 250;
    if (delayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }

    try {
      return await loader();
    } catch (secondError) {
      if (isChunkLoadError(secondError)) {
        const triggerReload =
          options?.onReload ?? (() => triggerGuardedChunkReload());
        triggerReload();
      }
      throw secondError;
    }
  }
}

export function lazyNamedWithRecovery<TModule, TKey extends keyof TModule>(
  loader: () => Promise<TModule>,
  exportName: TKey
) {
  type TComponent =
    TModule[TKey] extends ComponentType<infer TProps>
      ? ComponentType<TProps>
      : ComponentType<Record<string, never>>;
  return lazy<TComponent>(async () => {
    const mod = await importWithChunkRecovery(loader);
    return {
      default: mod[exportName] as unknown as TComponent,
    };
  });
}
