const STATUS_STYLES = {
  delivered: {
    label: 'Delivered',
    badge: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    dot: 'bg-emerald-500',
  },
  in_transit: {
    label: 'In Transit',
    badge: 'bg-blue-50 text-blue-700 ring-blue-600/20',
    dot: 'bg-blue-600',
  },
  picked_up: {
    label: 'Picked Up',
    badge: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
    dot: 'bg-indigo-500',
  },
  assigned: {
    label: 'Assigned',
    badge: 'bg-sky-50 text-sky-700 ring-sky-600/20',
    dot: 'bg-sky-500',
  },
  accepted: {
    label: 'Accepted',
    badge: 'bg-cyan-50 text-cyan-700 ring-cyan-600/20',
    dot: 'bg-cyan-600',
  },
  pending: {
    label: 'Pending',
    badge: 'bg-amber-50 text-amber-700 ring-amber-600/20',
    dot: 'bg-amber-500',
  },
  delayed: {
    label: 'Delayed',
    badge: 'bg-orange-50 text-orange-700 ring-orange-600/20',
    dot: 'bg-orange-500',
  },
  failed: {
    label: 'Failed',
    badge: 'bg-rose-50 text-rose-700 ring-rose-600/20',
    dot: 'bg-rose-500',
  },
  returned: {
    label: 'Returned',
    badge: 'bg-purple-50 text-purple-700 ring-purple-600/20',
    dot: 'bg-purple-500',
  },
  declined: {
    label: 'Declined',
    badge: 'bg-rose-50 text-rose-700 ring-rose-600/20',
    dot: 'bg-rose-500',
  },
  completed: {
    label: 'Completed',
    badge: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    dot: 'bg-emerald-500',
  },
  cancelled: {
    label: 'Cancelled',
    badge: 'bg-slate-100 text-slate-700 ring-slate-500/20',
    dot: 'bg-slate-500',
  },
};

function StatusBadge({ status }) {
  const normalizedKey = String(status || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_');

  const styles = STATUS_STYLES[normalizedKey] || {
    label: status || 'Unknown',
    badge: 'bg-slate-100 text-slate-700 ring-slate-500/20',
    dot: 'bg-slate-500',
  };

  const isLiveTransit = normalizedKey === 'in_transit';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset transition-colors duration-200 ${styles.badge}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${styles.dot} ${
          isLiveTransit ? 'lf-live-pulse' : ''
        }`}
      />
      {styles.label}
    </span>
  );
}

export default StatusBadge;
