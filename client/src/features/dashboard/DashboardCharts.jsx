import { memo } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) {
    return null;
  }

  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-md">
      {label && <p className="mb-1 font-semibold text-slate-900">{label}</p>}
      <div className="space-y-1">
        {payload.map((entry) => (
          <div
            key={entry.name}
            className="flex items-center justify-between gap-4"
          >
            <span className="flex items-center gap-1.5 text-slate-600">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color || entry.payload?.color }}
              />
              {entry.name}
            </span>
            <span className="font-semibold text-slate-900 tabular-nums">
              {entry.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ChartEmptyState({ message, isLoading = false }) {
  return (
    <div
      className={`flex h-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-slate-200 px-4 text-center text-xs text-slate-500 ${
        isLoading ? 'lf-skeleton' : 'bg-slate-50/50'
      }`}
    >
      <span>{message}</span>
    </div>
  );
}

function DashboardCharts({
  performanceOverview = [],
  statusDistribution = [],
  weeklyActivity = [],
  totalDeliveries = 0,
  isLoading = false,
}) {
  const totalDistribution = statusDistribution.reduce(
    (sum, item) => sum + item.value,
    0
  );

  const hasPerformanceActivity = performanceOverview.some(
    (item) => item.scheduled > 0 || item.completed > 0
  );

  const hasWeeklyActivity = weeklyActivity.some(
    (item) => item.scheduled > 0 || item.delivered > 0 || item.exceptions > 0
  );

  return (
    <section aria-label="Analytics overview" className="space-y-6">
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Delivery Performance Overview (Area Chart) */}
        <div className="lf-card-enter lf-surface-hover min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-xs xl:col-span-7">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Delivery Performance Overview
              </h2>
              <p className="text-xs text-slate-500">
                Scheduled dispatches vs completed deliveries (14-day trend)
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-600">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-blue-600" />
                Completed
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-slate-400" />
                Scheduled
              </span>
            </div>
          </div>

          <div className="h-72 w-full">
            {isLoading ? (
              <ChartEmptyState isLoading message="Loading delivery performance data..." />
            ) : !hasPerformanceActivity ? (
              <ChartEmptyState message="No delivery activity recorded in the last 14 days." />
            ) : (
              <ResponsiveContainer width="100%" height="100%" debounce={220}>
                <AreaChart
                  data={performanceOverview}
                  margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="completedFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563eb" stopOpacity={0.18} />
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#e2e8f0"
                  />
                  <XAxis
                    dataKey="day"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#64748b', fontSize: 12 }}
                  />
                  <YAxis
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#64748b', fontSize: 12 }}
                  />
                  <Tooltip content={<ChartTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="scheduled"
                    name="Scheduled"
                    stroke="#94a3b8"
                    strokeWidth={2}
                    strokeDasharray="4 4"
                    fill="transparent"
                  />
                  <Area
                    type="monotone"
                    dataKey="completed"
                    name="Completed"
                    stroke="#2563eb"
                    strokeWidth={2.5}
                    fill="url(#completedFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Delivery Status Distribution (Donut Chart) */}
        <div
          style={{ animationDelay: '60ms' }}
          className="lf-card-enter lf-surface-hover min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-xs xl:col-span-5"
        >
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900">
              Delivery Status Distribution
            </h2>
            <p className="text-xs text-slate-500">
              Live parcel breakdown across all current statuses
            </p>
          </div>

          {isLoading ? (
            <div className="h-56">
              <ChartEmptyState isLoading message="Loading status distribution..." />
            </div>
          ) : totalDeliveries === 0 || statusDistribution.length === 0 ? (
            <div className="h-56">
              <ChartEmptyState message="No deliveries in the database yet." />
            </div>
          ) : (
            <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-2 xl:grid-cols-12">
              <div className="relative h-56 w-full xl:col-span-6">
                <ResponsiveContainer width="100%" height="100%" debounce={220}>
                  <PieChart>
                    <Pie
                      data={statusDistribution}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={56}
                      outerRadius={82}
                      paddingAngle={2}
                      strokeWidth={0}
                    >
                      {statusDistribution.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip content={<ChartTooltip />} />
                  </PieChart>
                </ResponsiveContainer>

                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-xl font-bold text-slate-900 tabular-nums">
                    {totalDistribution.toLocaleString()}
                  </span>
                  <span className="text-[11px] font-medium text-slate-500">
                    Total Parcels
                  </span>
                </div>
              </div>

              <div className="space-y-2.5 xl:col-span-6">
                {statusDistribution.map((item) => {
                  const percentage = totalDistribution
                    ? ((item.value / totalDistribution) * 100).toFixed(1)
                    : '0.0';
                  return (
                    <div
                      key={item.name}
                      className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2 text-xs"
                    >
                      <span className="flex items-center gap-2 font-medium text-slate-700">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: item.color }}
                        />
                        {item.name}
                      </span>
                      <span className="font-semibold text-slate-900 tabular-nums">
                        {item.value}{' '}
                        <span className="font-normal text-slate-400">
                          ({percentage}%)
                        </span>
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Weekly Delivery Activity (Bar Chart) */}
      <div
        style={{ animationDelay: '120ms' }}
        className="lf-card-enter lf-surface-hover min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
      >
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Weekly Delivery Activity
            </h2>
            <p className="text-xs text-slate-500">
              Current week scheduled dispatches, completed deliveries, and delayed/failed exceptions
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-slate-300" />
              Scheduled
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-blue-600" />
              Delivered
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-amber-500" />
              Exceptions
            </span>
          </div>
        </div>

        <div className="h-64 w-full">
          {isLoading ? (
            <ChartEmptyState isLoading message="Loading weekly activity..." />
          ) : !hasWeeklyActivity ? (
            <ChartEmptyState message="No delivery activity recorded for the current week." />
          ) : (
            <ResponsiveContainer width="100%" height="100%" debounce={220}>
              <BarChart
                data={weeklyActivity}
                margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
                barGap={6}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#e2e8f0"
                />
                <XAxis
                  dataKey="day"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748b', fontSize: 12 }}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748b', fontSize: 12 }}
                />
                <Tooltip
                  cursor={{ fill: '#f8fafc' }}
                  content={<ChartTooltip />}
                />
                <Bar
                  dataKey="scheduled"
                  name="Scheduled"
                  fill="#cbd5e1"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={28}
                />
                <Bar
                  dataKey="delivered"
                  name="Delivered"
                  fill="#2563eb"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={28}
                />
                <Bar
                  dataKey="exceptions"
                  name="Exceptions"
                  fill="#f59e0b"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={20}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </section>
  );
}

export default memo(DashboardCharts);
