import { DailyDoodhLogo, type DailyDoodhLogoTone } from './DailyDoodhLogo';

export interface BrandLogoProps {
  showTagline?: boolean;
  compact?: boolean;
  variant?: 'full' | 'compact' | 'icon';
  tone?: DailyDoodhLogoTone;
  className?: string;
}

export function BrandLogo({
  showTagline = false,
  compact = false,
  variant,
  tone = 'auto',
  className,
}: BrandLogoProps) {
  const resolvedVariant = variant ?? (compact ? 'compact' : 'compact');
  return (
    <DailyDoodhLogo
      variant={resolvedVariant}
      size={compact ? 'sm' : 'md'}
      showTagline={showTagline}
      tone={tone}
      className={className}
    />
  );
}

export { DailyDoodhLogo } from './DailyDoodhLogo';
