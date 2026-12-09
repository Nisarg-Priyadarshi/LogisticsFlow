import { useCallback, useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  AlertCircle,
  ClipboardList,
  MapPin,
  Package,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import SummaryCards from '../../features/dashboard/SummaryCards';
import RecentDeliveriesTable from '../../features/dashboard/RecentDeliveriesTable';
import DriverLocationSharingCard from '../../features/drivers/DriverLocationSharingCard';
import { getDashboardStats } from '../../services/dashboardService';

function DriverDashboardPage() {
  const { user } = useAuth();
  const outletContext = useOutletContext();
  const globalSearch = outletContext?.globalSearch || '';

  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDriverStats = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const response = await getDashboardStats();
      setStats(response?.data || null);
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          'Failed to load your assigned delivery statistics.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDriverStats();
  }, [loadDriverStats]);

  const quickLinks = [
    {
      title: 'My Assigned Deliveries',
      description: 'View parcels currently assigned to your route.',
      path: '/deliveries',
      icon: Package,
    },
    {
      title: 'Route Assignments',
      description: 'Review dispatch schedules and stop priorities.',
      path: '/assignments',
      icon: ClipboardList,
    },
    {
      title: 'Delivery Tracking',
      description: 'Inspect active stops and route telemetry.',
      path: '/tracking',
      icon: MapPin,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="lf-card-enter lf-surface-hover rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
              <ShieldCheck className="h-3.5 w-3.5" />
              Driver Workspace
            </div>
            <h2 className="mt-2 text-xl font-semibold text-slate-900">
              Welcome back, {user?.name || 'Driver'}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Metrics and recent deliveries below reflect only shipments assigned to you.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={loadDriverStats}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`}
              />
              Refresh
            </button>
            <Link
              to="/deliveries"
              className="inline-flex shrink-0 items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-blue-700"
            >
              View My Deliveries
            </Link>
          </div>
        </div>
      </div>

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
            onClick={loadDriverStats}
            className="self-start rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 sm:self-auto"
          >
            Retry
          </button>
        </div>
      )}

      <SummaryCards summary={stats?.summary} isLoading={isLoading} />

      <DriverLocationSharingCard />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {quickLinks.map((item, idx) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.path}
              to={item.path}
              style={{ animationDelay: `${idx * 60}ms` }}
              className="group lf-card-enter lf-surface-hover rounded-xl border border-slate-200 bg-white p-5 shadow-xs hover:border-blue-200 hover:bg-blue-50/20"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600 transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-3">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-sm font-semibold text-slate-900 group-hover:text-blue-700">
                {item.title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                {item.description}
              </p>
            </Link>
          );
        })}
      </div>

      <RecentDeliveriesTable
        deliveries={stats?.recentDeliveries || []}
        globalSearch={globalSearch}
        isLoading={isLoading}
      />
    </div>
  );
}

export default DriverDashboardPage;
