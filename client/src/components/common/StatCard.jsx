const TONE_STYLES = {
  blue: {
    iconBg: 'bg-blue-50 text-blue-600',
    pill: 'bg-blue-50 text-blue-700',
    accent: 'bg-blue-600',
  },
  emerald: {
    iconBg: 'bg-emerald-50 text-emerald-600',
    pill: 'bg-emerald-50 text-emerald-700',
    accent: 'bg-emerald-500',
  },
  indigo: {
    iconBg: 'bg-indigo-50 text-indigo-600',
    pill: 'bg-indigo-50 text-indigo-700',
    accent: 'bg-indigo-600',
  },
  amber: {
    iconBg: 'bg-amber-50 text-amber-600',
    pill: 'bg-amber-50 text-amber-700',
    accent: 'bg-amber-500',
  },
  rose: {
    iconBg: 'bg-rose-50 text-rose-600',
    pill: 'bg-rose-50 text-rose-700',
    accent: 'bg-rose-500',
  },
  orange: {
    iconBg: 'bg-orange-50 text-orange-600',
    pill: 'bg-orange-50 text-orange-700',
    accent: 'bg-orange-500',
  },
};

function StatCard({ title, value, subtitle, indicator, icon: Icon, tone = 'blue' }) {
  const styles = TONE_STYLES[tone] || TONE_STYLES.blue;

  return (
    <article className="relative overflow-hidden rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition-colors hover:border-slate-300">
      <div className={`absolute inset-x-0 top-0 h-0.5 ${styles.accent}`} />

      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
            {title}
          </p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
            {value}
          </p>
        </div>

        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${styles.iconBg}`}
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
        <span className="truncate text-xs text-slate-500">{subtitle}</span>
        <span
          className={`shrink-0 rounded-md px-2 py-0.5 text-[11px] font-medium ${styles.pill}`}
        >
          {indicator}
        </span>
      </div>
    </article>
  );
}

export default StatCard;
