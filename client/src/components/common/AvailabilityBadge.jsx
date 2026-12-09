const AVAILABILITY_STYLES = {
  available: {
    label: 'Available',
    badge: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    dot: 'bg-emerald-500',
  },
  busy: {
    label: 'Busy',
    badge: 'bg-amber-50 text-amber-700 ring-amber-600/20',
    dot: 'bg-amber-500',
  },
  unavailable: {
    label: 'Unavailable',
    badge: 'bg-slate-100 text-slate-700 ring-slate-500/20',
    dot: 'bg-slate-500',
  },
};

function AvailabilityBadge({ availability }) {
  const key = String(availability || 'unavailable').toLowerCase();
  const styles = AVAILABILITY_STYLES[key] || AVAILABILITY_STYLES.unavailable;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset transition-colors duration-200 ${styles.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${styles.dot}`} />
      {styles.label}
    </span>
  );
}

export default AvailabilityBadge;
