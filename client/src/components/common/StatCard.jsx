import { useState } from 'react';

const TONE_STYLES = {
  blue: {
    iconBg: 'bg-blue-50 text-blue-600 group-hover:bg-blue-100/90',
    pill: 'bg-blue-50 text-blue-700',
    accent: 'from-blue-500 via-blue-600 to-indigo-500',
  },
  emerald: {
    iconBg: 'bg-emerald-50 text-emerald-600 group-hover:bg-emerald-100/90',
    pill: 'bg-emerald-50 text-emerald-700',
    accent: 'from-emerald-400 via-emerald-500 to-teal-500',
  },
  indigo: {
    iconBg: 'bg-indigo-50 text-indigo-600 group-hover:bg-indigo-100/90',
    pill: 'bg-indigo-50 text-indigo-700',
    accent: 'from-indigo-500 via-blue-600 to-violet-500',
  },
  amber: {
    iconBg: 'bg-amber-50 text-amber-600 group-hover:bg-amber-100/90',
    pill: 'bg-amber-50 text-amber-700',
    accent: 'from-amber-400 via-amber-500 to-orange-500',
  },
  rose: {
    iconBg: 'bg-rose-50 text-rose-600 group-hover:bg-rose-100/90',
    pill: 'bg-rose-50 text-rose-700',
    accent: 'from-rose-500 via-pink-500 to-rose-600',
  },
  orange: {
    iconBg: 'bg-orange-50 text-orange-600 group-hover:bg-orange-100/90',
    pill: 'bg-orange-50 text-orange-700',
    accent: 'from-orange-400 via-orange-500 to-amber-500',
  },
};

function StatCard({
  title,
  value,
  subtitle,
  indicator,
  icon: Icon,
  tone = 'blue',
  index = 0,
}) {
  const styles = TONE_STYLES[tone] || TONE_STYLES.blue;
  const [tiltTransform, setTiltTransform] = useState('');
  const isSkeleton = value === '—';

  const handleMouseMove = (event) => {
    if (
      typeof window === 'undefined' ||
      !window.matchMedia('(hover: hover)').matches ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();
    const xRatio = (event.clientX - rect.left) / rect.width - 0.5;
    const yRatio = (event.clientY - rect.top) / rect.height - 0.5;
    const rotateY = (xRatio * 7).toFixed(2);
    const rotateX = (-yRatio * 7).toFixed(2);

    setTiltTransform(
      `perspective(900px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-5px)`
    );
  };

  const handleMouseLeave = () => {
    setTiltTransform('');
  };

  return (
    <article
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        animationDelay: `${Math.min(index, 7) * 55}ms`,
        ...(tiltTransform ? { transform: tiltTransform } : {}),
      }}
      className="group lf-card-enter lf-kpi-card overflow-hidden rounded-xl border border-slate-200 bg-white p-5 shadow-xs hover:border-blue-200/80"
    >
      <div
        className={`absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r transition-all duration-300 group-hover:h-1 ${styles.accent}`}
      />

      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
            {title}
          </p>
          {isSkeleton ? (
            <div className="lf-skeleton mt-2.5 h-7 w-16 rounded-md" />
          ) : (
            <p
              key={String(value)}
              className="mt-2 text-2xl font-bold tracking-tight text-slate-900 tabular-nums transition-transform duration-200 group-hover:translate-x-0.5"
            >
              {value}
            </p>
          )}
        </div>

        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg transition-all duration-200 group-hover:scale-110 group-hover:-rotate-3 group-hover:shadow-xs ${styles.iconBg}`}
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
        <span className="truncate text-xs text-slate-500">{subtitle}</span>
        <span
          className={`shrink-0 rounded-md px-2 py-0.5 text-[11px] font-medium transition-transform duration-200 group-hover:scale-105 ${styles.pill}`}
        >
          {indicator}
        </span>
      </div>
    </article>
  );
}

export default StatCard;
