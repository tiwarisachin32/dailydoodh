import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  PauseCircle,
  XCircle,
} from 'lucide-react';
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

const STATUS_META: Record<
  AnyStatus,
  {
    label: string;
    colorClass: string;
    Icon: typeof CheckCircle2;
  }
> = {
  ACTIVE: {
    label: 'Active',
    colorClass: 'text-emerald-700',
    Icon: CheckCircle2,
  },
  TRIAL: {
    label: 'Free Trial',
    colorClass: 'text-sky-700',
    Icon: Clock,
  },
  GRACE_PERIOD: {
    label: 'Grace Period',
    colorClass: 'text-amber-700',
    Icon: AlertTriangle,
  },
  EXPIRED: {
    label: 'Expired',
    colorClass: 'text-red-700',
    Icon: XCircle,
  },
  SUSPENDED: {
    label: 'Suspended',
    colorClass: 'text-red-700',
    Icon: PauseCircle,
  },
  INACTIVE: {
    label: 'Inactive',
    colorClass: 'text-slate-600',
    Icon: PauseCircle,
  },
  READ_ONLY: {
    label: 'Read-Only',
    colorClass: 'text-amber-700',
    Icon: AlertTriangle,
  },
  PAUSED: {
    label: 'Paused',
    colorClass: 'text-amber-700',
    Icon: PauseCircle,
  },
  STOPPED: {
    label: 'Stopped',
    colorClass: 'text-slate-600',
    Icon: XCircle,
  },
  PENDING: {
    label: 'Pending',
    colorClass: 'text-sky-700',
    Icon: Clock,
  },
  PARTIALLY_COMPLETED: {
    label: 'Partial',
    colorClass: 'text-amber-700',
    Icon: AlertTriangle,
  },
  DELIVERED: {
    label: 'Delivered',
    colorClass: 'text-emerald-700',
    Icon: CheckCircle2,
  },
  NOT_DELIVERED: {
    label: 'Not Delivered',
    colorClass: 'text-red-700',
    Icon: XCircle,
  },
  CANCELLED: {
    label: 'Cancelled',
    colorClass: 'text-slate-600',
    Icon: XCircle,
  },
  COMPLETED_WITH_EXCEPTIONS: {
    label: 'With Exceptions',
    colorClass: 'text-amber-700',
    Icon: AlertTriangle,
  },
  RESOLVED: {
    label: 'Rate OK',
    colorClass: 'text-emerald-700',
    Icon: CheckCircle2,
  },
  RATE_UNAVAILABLE: {
    label: 'Rate Unavailable',
    colorClass: 'text-red-700',
    Icon: AlertTriangle,
  },
  UPCOMING: {
    label: 'Upcoming',
    colorClass: 'text-sky-700',
    Icon: Clock,
  },
  IN_EFFECT: {
    label: 'In Effect',
    colorClass: 'text-amber-700',
    Icon: AlertTriangle,
  },
  COMPLETED: {
    label: 'Completed',
    colorClass: 'text-emerald-700',
    Icon: CheckCircle2,
  },
  SCHEDULED: {
    label: 'Scheduled',
    colorClass: 'text-sky-700',
    Icon: Clock,
  },
  PENDING_VERIFICATION: {
    label: 'Pending Verification',
    colorClass: 'text-amber-700',
    Icon: Clock,
  },
  VERIFIED: {
    label: 'Verified',
    colorClass: 'text-emerald-700',
    Icon: CheckCircle2,
  },
  REJECTED: {
    label: 'Rejected',
    colorClass: 'text-red-700',
    Icon: XCircle,
  },
};

export function StatusText({ status }: { status: AnyStatus }) {
  const meta = STATUS_META[status] ?? {
    label: status,
    colorClass: 'text-slate-700',
    Icon: Clock,
  };
  const Icon = meta.Icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-sm font-semibold whitespace-nowrap ${meta.colorClass}`}
    >
      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  );
}
