import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  PauseCircle,
  XCircle,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type {
  DeliveryItemStatus,
  DeliveryRateStatus,
  DeliveryStopStatus,
  SaasPaymentStatus,
  ShopStatus,
  SubscriptionStatus,
} from '../types/api';

type AnyStatus =
  | ShopStatus
  | SubscriptionStatus
  | SaasPaymentStatus
  | DeliveryItemStatus
  | DeliveryStopStatus
  | DeliveryRateStatus
  | 'READ_ONLY'
  | 'PAUSED'
  | 'STOPPED'
  | 'UPCOMING'
  | 'IN_EFFECT'
  | 'COMPLETED'
  | 'SCHEDULED';

const STATUS_STYLE: Record<
  AnyStatus,
  {
    colorClass: string;
    Icon: typeof CheckCircle2;
  }
> = {
  ACTIVE: { colorClass: 'text-emerald-700', Icon: CheckCircle2 },
  TRIAL: { colorClass: 'text-sky-700', Icon: Clock },
  GRACE_PERIOD: { colorClass: 'text-amber-700', Icon: AlertTriangle },
  EXPIRED: { colorClass: 'text-red-700', Icon: XCircle },
  SUSPENDED: { colorClass: 'text-red-700', Icon: PauseCircle },
  INACTIVE: { colorClass: 'text-slate-600', Icon: PauseCircle },
  READ_ONLY: { colorClass: 'text-amber-700', Icon: AlertTriangle },
  PAUSED: { colorClass: 'text-amber-700', Icon: PauseCircle },
  STOPPED: { colorClass: 'text-slate-600', Icon: XCircle },
  PENDING: { colorClass: 'text-sky-700', Icon: Clock },
  PARTIALLY_COMPLETED: { colorClass: 'text-amber-700', Icon: AlertTriangle },
  DELIVERED: { colorClass: 'text-emerald-700', Icon: CheckCircle2 },
  NOT_DELIVERED: { colorClass: 'text-red-700', Icon: XCircle },
  CANCELLED: { colorClass: 'text-slate-600', Icon: XCircle },
  COMPLETED_WITH_EXCEPTIONS: { colorClass: 'text-amber-700', Icon: AlertTriangle },
  RESOLVED: { colorClass: 'text-emerald-700', Icon: CheckCircle2 },
  RATE_UNAVAILABLE: { colorClass: 'text-red-700', Icon: AlertTriangle },
  UPCOMING: { colorClass: 'text-sky-700', Icon: Clock },
  IN_EFFECT: { colorClass: 'text-amber-700', Icon: AlertTriangle },
  COMPLETED: { colorClass: 'text-emerald-700', Icon: CheckCircle2 },
  SCHEDULED: { colorClass: 'text-sky-700', Icon: Clock },
  PENDING_VERIFICATION: { colorClass: 'text-amber-700', Icon: Clock },
  VERIFIED: { colorClass: 'text-emerald-700', Icon: CheckCircle2 },
  REJECTED: { colorClass: 'text-red-700', Icon: XCircle },
};

export function StatusText({ status }: { status: AnyStatus }) {
  const { t } = useTranslation('common');
  const style = STATUS_STYLE[status] ?? {
    colorClass: 'text-slate-700',
    Icon: Clock,
  };
  const Icon = style.Icon;
  const label = t(`status.${status}`, { defaultValue: status });

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-sm font-semibold ${style.colorClass}`}
    >
      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
