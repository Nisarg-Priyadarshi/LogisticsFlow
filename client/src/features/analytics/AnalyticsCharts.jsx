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

function AnalyticsCharts({
  dailyTrends = [],
  statusDistribution = [],
  driverComparison = [],
  totalDeliveries = 0,
  dateRangeLabel = '',
  isLoading = false,
}) {
  const totalDistribution = statusDistribution.reduce(
    (sum, item) => sum + item.value,
    0
  );

  const hasDailyActivity = dailyTrends.some(
    (item) => item.total > 0 || item.delivered > 0
  );

  const hasOutcomeSeries = dailyTrends.some(
    (item) => item.delivered > 0 || item.failed > 0 || item.returned > 0
  );

  const hasDriverComparison = driverComparison.length > 0;

  return (
    <section aria-label="Delivery trends and analytics charts" className="space-y-6">
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Daily Delivery Activity */}
        <div className="lf-card-enter lf-surface-hover min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-xs xl:col-span-7">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Daily Delivery Activity
              </h2>
              <p className="text-xs text-slate-500">
                Dispatched vs delivered volume ({dateRangeLabel || 'selected range'})
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-600">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-slate-400" />
                Total Dispatched
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-blue-600" />
                Delivered
              </span>
            </div>
          </div>

          <div className="h-72 w-full">
            {isLoading ? (
              <ChartEmptyState isLoading message="Loading daily delivery activity..." />
            ) : !hasDailyActivity ? (
              <ChartEmptyState message="No delivery activity recorded in the selected date range." />
            ) : (
              <ResponsiveContainer width="100%" height="100%" debounce={220}>
                <AreaChart
                  data={dailyTrends}
                  margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="analyticsDeliveredFill" x1="0" y1="0" x2="0" y2="1">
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
                    dataKey="total"
                    name="Total Dispatched"
                    stroke="#94a3b8"
                    strokeWidth={2}
                    strokeDasharray="4 4"
                    fill="transparent"
                  />
                  <Area
                    type="monotone"
                    dataKey="delivered"
                    name="Delivered"
                    stroke="#2563eb"
                    strokeWidth={2.5}
                    fill="url(#analyticsDeliveredFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Delivery Status Distribution */}
        <div
          style={{ animationDelay: '60ms' }}
          className="lf-card-enter lf-surface-hover min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-xs xl:col-span-5"
        >
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900">
              Delivery Status Distribution
            </h2>
            <p className="text-xs text-slate-500">
              Status breakdown for deliveries created in this period
            </p>
          </div>

          {isLoading ? (
            <div className="h-72">
              <ChartEmptyState isLoading message="Loading status distribution..." />
            </div>
          ) : totalDeliveries === 0 || statusDistribution.length === 0 ? (
            <div className="h-72">
              <ChartEmptyState message="No deliveries match the selected date range." />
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
                    Deliveries
                  </span>
                </div>
              </div>

              <div className="max-h-60 space-y-2 overflow-y-auto xl:col-span-6">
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

      {/* Bottom Chart Row */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Successful vs Failed Deliveries Over Time */}
        <div
          style={{ animationDelay: '100ms' }}
          className="lf-card-enter lf-surface-hover min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-xs xl:col-span-6"
        >
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Successful vs Failed Over Time
              </h2>
              <p className="text-xs text-slate-500">
                Daily comparison of delivered, failed, and returned shipments
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
                Delivered
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-rose-500" />
                Failed
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-purple-500" />
                Returned
              </span>
            </div>
          </div>

          <div className="h-64 w-full">
            {isLoading ? (
              <ChartEmptyState isLoading message="Loading outcome comparison..." />
            ) : !hasOutcomeSeries ? (
              <ChartEmptyState message="No completed, failed, or returned deliveries in this range." />
            ) : (
              <ResponsiveContainer width="100%" height="100%" debounce={220}>
                <BarChart
                  data={dailyTrends}
                  margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
                  barGap={4}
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
                    dataKey="delivered"
                    name="Delivered"
                    fill="#10b981"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={24}
                  />
                  <Bar
                    dataKey="failed"
                    name="Failed"
                    fill="#ef4444"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={20}
                  />
                  <Bar
                    dataKey="returned"
                    name="Returned"
                    fill="#a855f7"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={20}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Driver Performance Comparison */}
        <div
          style={{ animationDelay: '140ms' }}
          className="lf-card-enter lf-surface-hover min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-xs xl:col-span-6"
        >
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Driver Performance Comparison
              </h2>
              <p className="text-xs text-slate-500">
                Assigned vs delivered and failed shipments across active fleet drivers
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-slate-300" />
                Assigned
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-blue-600" />
                Delivered
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-rose-500" />
                Failed
              </span>
            </div>
          </div>

          <div className="h-64 w-full">
            {isLoading ? (
              <ChartEmptyState isLoading message="Loading driver comparison..." />
            ) : !hasDriverComparison ? (
              <ChartEmptyState message="No driver assignments recorded in the selected date range." />
            ) : (
              <ResponsiveContainer width="100%" height="100%" debounce={220}>
                <BarChart
                  data={driverComparison}
                  margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
                  barGap={4}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#e2e8f0"
                  />
                  <XAxis
                    dataKey="name"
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
                    dataKey="assigned"
                    name="Assigned"
                    fill="#cbd5e1"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={24}
                  />
                  <Bar
                    dataKey="delivered"
                    name="Delivered"
                    fill="#2563eb"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={24}
                  />
                  <Bar
                    dataKey="failed"
                    name="Failed"
                    fill="#ef4444"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={20}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export default memo(AnalyticsCharts);
