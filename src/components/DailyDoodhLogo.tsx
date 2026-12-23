import { useState } from 'react';

export type DailyDoodhLogoVariant = 'full' | 'compact' | 'icon';
export type DailyDoodhLogoSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type DailyDoodhLogoTone = 'light' | 'dark' | 'auto';

export interface DailyDoodhLogoProps {
  variant?: DailyDoodhLogoVariant;
  size?: DailyDoodhLogoSize | number;
  showTagline?: boolean;
  tone?: DailyDoodhLogoTone;
  alt?: string;
  className?: string;
}

const FULL_SIZE_PX: Record<DailyDoodhLogoSize, number> = {
  xs: 44,
  sm: 64,
  md: 88,
  lg: 112,
  xl: 140,
};

const COMPACT_ICON_SIZE_PX: Record<DailyDoodhLogoSize, number> = {
  xs: 20,
  sm: 34,
  md: 38,
  lg: 44,
  xl: 52,
};

const FULL_LOGO_SRC = '/assets/brand/dailydoodh-logo-full.png';
const COMPACT_ICON_SRC = '/assets/brand/dailydoodh-icon.png';

export function DailyDoodhLogo({
  variant = 'compact',
  size = 'md',
  showTagline = false,
  tone = 'auto',
  alt,
  className = '',
}: DailyDoodhLogoProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const isDarkSurface = tone === 'dark';

  const resolvedIconPx =
    typeof size === 'number'
      ? size
      : variant === 'full'
      ? FULL_SIZE_PX[size]
      : COMPACT_ICON_SIZE_PX[size];

  const defaultAlt =
    variant === 'full' || showTagline
      ? 'DailyDoodh — Fresh Milk to Your Doorstep'
      : 'DailyDoodh';
  const resolvedAlt = alt ?? defaultAlt;

  const badgeSurfaceClass = isDarkSurface
    ? 'bg-[#F8F1E3] border border-[#70B8D9]/40 shadow-xs'
    : 'bg-[#F8F1E3]/85 border border-[#193E52]/15';

  if (variant === 'full') {
    const outerPaddingPx = isDarkSurface ? 2 : 0;
    return (
      <div
        style={{
          width: resolvedIconPx,
          height: resolvedIconPx,
          maxWidth: '100%',
          padding: outerPaddingPx,
        }}
        className={`inline-flex items-center justify-center shrink-0 aspect-square box-border ${
          isDarkSurface
            ? 'rounded-full bg-[#F8F1E3]/90 ring-2 ring-[#F8F1E3]/70 shadow-sm'
            : ''
        } ${className}`}
      >
        {!imgFailed ? (
          <img
            src={FULL_LOGO_SRC}
            alt={resolvedAlt}
            width={resolvedIconPx - outerPaddingPx * 2}
            height={resolvedIconPx - outerPaddingPx * 2}
            onError={() => setImgFailed(true)}
            className={`block h-full w-full max-h-full max-w-full aspect-square object-contain select-none ${
              isDarkSurface ? '' : 'drop-shadow-xs'
            }`}
          />
        ) : (
          <div
            role="img"
            aria-label={resolvedAlt}
            className="flex h-full w-full flex-col items-center justify-center rounded-full border-2 border-[#193E52] bg-[#F8F1E3] text-center p-1.5"
          >
            <span className="text-xs font-bold leading-tight tracking-tight text-[#193E52]">
              <span className="text-[#347EAA]">daily</span>doodh
            </span>
          </div>
        )}
      </div>
    );
  }

  if (variant === 'icon') {
    const paddingPx = Math.max(2, Math.round(resolvedIconPx * 0.08));
    return (
      <span
        style={{
          width: resolvedIconPx,
          height: resolvedIconPx,
          padding: paddingPx,
        }}
        className={`inline-flex items-center justify-center rounded-xl shrink-0 aspect-square box-border ${badgeSurfaceClass} ${className}`}
      >
        {!imgFailed ? (
          <img
            src={COMPACT_ICON_SRC}
            alt={resolvedAlt}
            width={resolvedIconPx - paddingPx * 2}
            height={resolvedIconPx - paddingPx * 2}
            onError={() => setImgFailed(true)}
            className="block h-full w-full max-h-full max-w-full aspect-square object-contain select-none"
          />
        ) : (
          <span
            role="img"
            aria-label={resolvedAlt}
            className="text-xs font-bold text-[#193E52] tracking-tight"
          >
            DD
          </span>
        )}
      </span>
    );
  }

  // variant === 'compact' (icon + wordmark + optional tagline)
  const textSizeClass =
    resolvedIconPx <= 24
      ? 'text-xs'
      : resolvedIconPx <= 38
      ? 'text-base'
      : 'text-lg';
  const paddingPx = Math.max(3, Math.round(resolvedIconPx * 0.08));

  return (
    <div
      className={`inline-flex items-center gap-2.5 min-w-0 max-w-full ${className}`}
    >
      <span
        style={{
          width: resolvedIconPx,
          height: resolvedIconPx,
          padding: paddingPx,
        }}
        className={`inline-flex items-center justify-center rounded-xl shrink-0 aspect-square box-border ${badgeSurfaceClass}`}
      >
        {!imgFailed ? (
          <img
            src={COMPACT_ICON_SRC}
            alt=""
            aria-hidden="true"
            width={resolvedIconPx - paddingPx * 2}
            height={resolvedIconPx - paddingPx * 2}
            onError={() => setImgFailed(true)}
            className="block h-full w-full max-h-full max-w-full aspect-square object-contain select-none"
          />
        ) : (
          <span
            aria-hidden="true"
            className="text-xs font-bold text-[#193E52] tracking-tight"
          >
            DD
          </span>
        )}
      </span>

      <div className="min-w-0 leading-tight">
        <span
          className={`block font-bold tracking-tight whitespace-nowrap ${textSizeClass} ${
            isDarkSurface ? 'text-[#F8F1E3]' : 'text-[#193E52]'
          }`}
          aria-label={resolvedAlt}
        >
          <span className={isDarkSurface ? 'text-[#70B8D9]' : 'text-[#347EAA]'}>
            daily
          </span>
          <span>doodh</span>
        </span>
        {showTagline && (
          <span
            className={`block text-[11px] font-medium truncate ${
              isDarkSurface ? 'text-[#70B8D9]' : 'text-slate-500'
            }`}
          >
            Fresh Milk to Your Doorstep
          </span>
        )}
      </div>
    </div>
  );
}
