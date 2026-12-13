import clsx from 'clsx';

type Status = 'active' | 'resolved' | 'false_alarm' | 'offline' | 'online' | 'warning';

const statusMap: Record<Status, { dot: string; badge: string; label: string }> = {
  active:      { dot: 'bg-red-500 animate-pulse',   badge: 'badge-danger',  label: 'Active' },
  resolved:    { dot: 'bg-emerald-500',              badge: 'badge-safe',    label: 'Safe' },
  false_alarm: { dot: 'bg-amber-500',                badge: 'badge-warn',    label: 'Cancelled' },
  offline:     { dot: 'bg-slate-500',                badge: 'badge-neutral', label: 'Offline' },
  online:      { dot: 'bg-emerald-500 animate-pulse',badge: 'badge-safe',    label: 'Online' },
  warning:     { dot: 'bg-amber-500 animate-pulse',  badge: 'badge-warn',    label: 'Warning' },
};

interface StatusBadgeProps {
  status: Status;
  label?: string;
  showDot?: boolean;
  size?: 'sm' | 'md';
}

export function StatusBadge({ status, label, showDot = true, size = 'md' }: StatusBadgeProps) {
  const { dot, badge, label: defaultLabel } = statusMap[status];
  return (
    <span className={clsx(badge, size === 'sm' && 'text-[10px] px-2 py-0.5')}>
      {showDot && <span className={clsx('w-1.5 h-1.5 rounded-full', dot)} aria-hidden />}
      {label ?? defaultLabel}
    </span>
  );
}
