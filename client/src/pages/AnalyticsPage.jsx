import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  Calendar,
  Download,
  FileSpreadsheet,
  FileText,
  RefreshCw,
} from 'lucide-react';
import AnalyticsSummaryCards from '../features/analytics/AnalyticsSummaryCards';
import AnalyticsCharts from '../features/analytics/AnalyticsCharts';
import DriverPerformanceTable from '../features/analytics/DriverPerformanceTable';
import {
  downloadAnalyticsReport,
  getAnalyticsOverview,
} from '../services/analyticsService';

const DATE_PRESETS = [
  { id: 'today', label: 'Today' },
  { id: '7d', label: 'Last 7 Days' },
  { id: '30d', label: 'Last 30 Days' },
  { id: 'this_month', label: 'This Month' },
  { id: 'custom', label: 'Custom Range' },
];

const toLocalDateInputValue = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

function AnalyticsPage() {
  const today = new Date();
  const defaultStart = new Date(today);
  defaultStart.setDate(defaultStart.getDate() - 29);

  const [selectedPreset, setSelectedPreset] = useState('30d');
  const [draftStartDate, setDraftStartDate] = useState(
    toLocalDateInputValue(defaultStart)
  );
  const [draftEndDate, setDraftEndDate] = useState(
    toLocalDateInputValue(today)
  );
  const [appliedCustomRange, setAppliedCustomRange] = useState({
    startDate: toLocalDateInputValue(defaultStart),
    endDate: toLocalDateInputValue(today),
  });

  const [report, setReport] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [filterError, setFilterError] = useState('');
  const [exportingFormat, setExportingFormat] = useState('');
  const [exportMessage, setExportMessage] = useState('');

  const buildQueryParams = useCallback(() => {
    if (selectedPreset === 'custom') {
      return {
        range: 'custom',
        startDate: appliedCustomRange.startDate,
        endDate: appliedCustomRange.endDate,
      };
    }
    return { range: selectedPreset };
  }, [selectedPreset, appliedCustomRange]);

  const loadAnalytics = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const response = await getAnalyticsOverview(buildQueryParams());
      setReport(response?.data || null);
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          'Failed to load analytics and report metrics.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [buildQueryParams]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const handleSelectPreset = (presetId) => {
    setFilterError('');
    setExportMessage('');
    setSelectedPreset(presetId);
  };

  const handleApplyCustomRange = (event) => {
    event.preventDefault();
    setFilterError('');
    setExportMessage('');

    if (!draftStartDate || !draftEndDate) {
      setFilterError('Please select both a start date and an end date.');
      return;
    }
    if (draftStartDate > draftEndDate) {
      setFilterError('Start date must be earlier than or equal to end date.');
      return;
    }

    setAppliedCustomRange({
      startDate: draftStartDate,
      endDate: draftEndDate,
    });
  };

  const handleExport = async (format) => {
    setExportingFormat(format);
    setExportMessage('');
    setError('');
    try {
      const filename = await downloadAnalyticsReport({
        format,
        ...buildQueryParams(),
      });
      setExportMessage(`Downloaded ${filename}`);
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          `Unable to export ${format.toUpperCase()} report.`
      );
    } finally {
      setExportingFormat('');
    }
  };

  const dateRangeLabel = report?.dateRange?.label || '';
  const totalDeliveries = report?.summary?.totalDeliveries || 0;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-semibold tracking-tight text-slate-900">
              Analytics & Reports
            </h2>
            {dateRangeLabel && (
              <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
                <Calendar className="h-3 w-3" />
                {dateRangeLabel}
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Delivery performance, driver efficiency, and exportable operational reports filtered by dispatch creation date.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={loadAnalytics}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 text-slate-500 ${
                isLoading ? 'animate-spin' : ''
              }`}
            />
            {isLoading ? 'Refreshing...' : 'Refresh'}
          </button>

          <button
            type="button"
            onClick={() => handleExport('csv')}
            disabled={Boolean(exportingFormat) || isLoading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs transition-colors hover:bg-slate-50 disabled:opacity-60"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
            {exportingFormat === 'csv' ? 'Exporting CSV...' : 'Download CSV'}
          </button>

          <button
            type="button"
            onClick={() => handleExport('pdf')}
            disabled={Boolean(exportingFormat) || isLoading}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-blue-700 disabled:opacity-60"
          >
            <FileText className="h-3.5 w-3.5" />
            {exportingFormat === 'pdf' ? 'Generating PDF...' : 'Download PDF'}
          </button>
        </div>
      </div>

      {/* Date Filter Bar */}
      <section
        aria-label="Date range filters"
        className="lf-card-enter lf-surface-hover rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
      >
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Report Period:
            </span>
            {DATE_PRESETS.map((preset) => {
              const isActive = selectedPreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectPreset(preset.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          <span className="text-xs text-slate-500">
            Filter field: <code className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-700">createdAt</code>
          </span>
        </div>

        {selectedPreset === 'custom' && (
          <form
            onSubmit={handleApplyCustomRange}
            className="mt-3 flex flex-col gap-3 border-t border-slate-100 pt-3 sm:flex-row sm:items-end"
          >
            <div>
              <label
                htmlFor="analytics-start-date"
                className="block text-xs font-medium text-slate-600"
              >
                From Date
              </label>
              <input
                id="analytics-start-date"
                type="date"
                value={draftStartDate}
                onChange={(e) => setDraftStartDate(e.target.value)}
                className="mt-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="analytics-end-date"
                className="block text-xs font-medium text-slate-600"
              >
                To Date
              </label>
              <input
                id="analytics-end-date"
                type="date"
                value={draftEndDate}
                onChange={(e) => setDraftEndDate(e.target.value)}
                className="mt-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="inline-flex items-center justify-center rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
            >
              Apply Range
            </button>
          </form>
        )}

        {filterError && (
          <p role="alert" className="mt-2 text-xs font-medium text-rose-600">
            {filterError}
          </p>
        )}
      </section>

      {/* Export Confirmation Banner */}
      {exportMessage && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800"
        >
          <Download className="h-4 w-4 text-emerald-600" />
          <span>{exportMessage}</span>
        </div>
      )}

      {/* Error Banner */}
      {error && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
            <span className="font-medium">{error}</span>
          </div>
          <button
            type="button"
            onClick={loadAnalytics}
            className="self-start rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 sm:self-auto"
          >
            Retry
          </button>
        </div>
      )}

      {/* Empty Period Callout */}
      {!isLoading && !error && totalDeliveries === 0 && (
        <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4 text-sm text-slate-600 shadow-xs">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
            <BarChart3 className="h-4 w-4" />
          </div>
          <div>
            <p className="font-medium text-slate-800">
              No deliveries recorded for {dateRangeLabel || 'this period'}
            </p>
            <p className="text-xs text-slate-500">
              Select a wider date preset or create deliveries to populate operational trends and driver comparisons.
            </p>
          </div>
        </div>
      )}

      {/* KPI Summary Cards */}
      <AnalyticsSummaryCards summary={report?.summary} isLoading={isLoading} />

      {/* Charts */}
      <AnalyticsCharts
        dailyTrends={report?.dailyTrends || []}
        statusDistribution={report?.statusDistribution || []}
        driverComparison={report?.driverComparison || []}
        totalDeliveries={totalDeliveries}
        dateRangeLabel={dateRangeLabel}
        isLoading={isLoading}
      />

      {/* Driver Performance Report Table */}
      <DriverPerformanceTable
        drivers={report?.driverPerformance || []}
        isLoading={isLoading}
      />
    </div>
  );
}

export default AnalyticsPage;
