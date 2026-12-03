import { Milk } from 'lucide-react';

interface BrandLogoProps {
  showTagline?: boolean;
  compact?: boolean;
}

export function BrandLogo({
  showTagline = false,
  compact = false,
}: BrandLogoProps) {
  return (
    <div className="flex items-center gap-3">
      <div
        className={`flex items-center justify-center rounded-xl bg-teal-700 text-white shrink-0 ${
          compact ? 'h-9 w-9' : 'h-10 w-10'
        }`}
      >
        <Milk className={compact ? 'h-5 w-5' : 'h-5 w-5'} aria-hidden="true" />
      </div>
      <div className="min-w-0">
        <span
          className={`block font-bold tracking-tight text-slate-900 whitespace-nowrap ${
            compact ? 'text-base' : 'text-lg'
          }`}
        >
          DailyDoodh
        </span>
        {showTagline && (
          <span className="block text-xs text-slate-500">
            Milk Delivery Made Simple
          </span>
        )}
      </div>
    </div>
  );
}
