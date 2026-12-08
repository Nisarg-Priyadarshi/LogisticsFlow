import { useCallback, useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { AlertCircle, MapPin, RefreshCw } from 'lucide-react';
import SummaryCards from '../features/dashboard/SummaryCards';
import DashboardCharts from '../features/dashboard/DashboardCharts';
import RecentDeliveriesTable from '../features/dashboard/RecentDeliveriesTable';
import { getDashboardStats } from '../services/dashboardService';

function DashboardPage() {
  const outletContext = useOutletContext();
  const globalSearch = outletContext?.globalSearch || '';

  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const response = await getDashboardStats();
      setStats(response?.data || null);
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          'Failed to load dashboard statistics from the server.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  return (
    <div className="space-y-6">
      {/* Page Intro Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            Last-Mile Operations Overview
          </h2>
          <p className="text-sm text-slate-500">
            Real-time dispatch metrics, SLA performance, and active parcel queue.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={loadDashboard}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 text-slate-500 ${
                isLoading ? 'animate-spin' : ''
              }`}
            />
            {isLoading ? 'Refreshing...' : 'Refresh Data'}
          </button>
          <Link
            to="/tracking"
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-blue-700"
          >
            <MapPin className="h-3.5 w-3.5" />
            Live Tracking
          </Link>
        </div>
      </div>

      {/* API Error Banner */}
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
            onClick={loadDashboard}
            className="self-start rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 sm:self-auto"
          >
            Retry
          </button>
        </div>
      )}

      {/* KPI Summary Cards */}
      <SummaryCards summary={stats?.summary} isLoading={isLoading} />

      {/* Analytics Charts */}
      <DashboardCharts
        performanceOverview={stats?.performanceOverview || []}
        statusDistribution={stats?.statusDistribution || []}
        weeklyActivity={stats?.weeklyActivity || []}
        totalDeliveries={stats?.summary?.totalDeliveries || 0}
        isLoading={isLoading}
      />

      {/* Recent Deliveries Table */}
      <RecentDeliveriesTable
        deliveries={stats?.recentDeliveries || []}
        globalSearch={globalSearch}
        isLoading={isLoading}
      />
    </div>
  );
}

export default DashboardPage;
