const PRIORITY_STYLES = {
  low: {
    label: 'Low',
    classes: 'bg-slate-100 text-slate-700 ring-slate-500/20',
  },
  normal: {
    label: 'Normal',
    classes: 'bg-blue-50 text-blue-700 ring-blue-600/20',
  },
  high: {
    label: 'High',
    classes: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  },
  urgent: {
    label: 'Urgent',
    classes: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  },
};

function PriorityBadge({ priority }) {
  const key = String(priority || 'normal').toLowerCase();
  const style = PRIORITY_STYLES[key] || PRIORITY_STYLES.normal;

  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset transition-colors duration-200 ${style.classes}`}
    >
      {style.label}
    </span>
  );
}

export default PriorityBadge;
