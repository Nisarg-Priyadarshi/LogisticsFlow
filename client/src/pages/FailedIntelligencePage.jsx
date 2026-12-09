import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  CornerUpLeft,
  Filter,
  History,
  RefreshCw,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import StatusBadge from '../components/common/StatusBadge';
import PriorityBadge from '../components/common/PriorityBadge';
import RetryDeliveryModal from '../features/failed/RetryDeliveryModal';
import ReturnDeliveryModal from '../features/failed/ReturnDeliveryModal';
import AssignmentHistoryModal from '../features/assignments/AssignmentHistoryModal';
import {
  getFailedDeliveries,
  returnFailedDelivery,
  retryFailedDelivery,
} from '../services/failedDeliveryService';
import { getDrivers } from '../services/driverService';
import { formatDateTime } from '../utils/deliveryFormatters';

const STATUS_TABS = [
  { value: 'failed', label: 'Failed (Action Required)' },
  { value: 'returned', label: 'Returned to Hub' },
  { value: 'all', label: 'All Failed & Returned' },
];

function FailedIntelligencePage() {
  const outletContext = useOutletContext();
  const globalSearch = outletContext?.globalSearch || '';
  const [deliveries, setDeliveries] = useState([]);
  const [counts, setCounts] = useState({ failed: 0, returned: 0 });
  const [availableDrivers, setAvailableDrivers] = useState([]);

  const [statusFilter, setStatusFilter] = useState('failed');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [banner, setBanner] = useState(null);

  const [retryTarget, setRetryTarget] = useState(null);
  const [retryError, setRetryError] = useState('');
  const [isRetrying, setIsRetrying] = useState(false);

  const [returnTarget, setReturnTarget] = useState(null);
  const [returnError, setReturnError] = useState('');
  const [isReturning, setIsReturning] = useState(false);

  const [historyDelivery, setHistoryDelivery] = useState(null);

  const effectiveSearch = (searchInput || globalSearch).trim();

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(effectiveSearch);
    }, 300);
    return () => clearTimeout(timer);
  }, [effectiveSearch]);

  const fetchRecoveryData = useCallback(async () => {
    setIsLoading(true);
    setFetchError('');
    try {
      const [failedRes, driversRes] = await Promise.all([
        getFailedDeliveries({
          status: statusFilter,
          search: debouncedSearch || undefined,
        }),
        getDrivers({ availability: 'available' }),
      ]);

      setDeliveries(failedRes?.data?.deliveries || []);
      setCounts(failedRes?.data?.counts || { failed: 0, returned: 0 });
      setAvailableDrivers(
        (driversRes?.data?.drivers || []).filter((d) => d.isActive)
      );
    } catch (error) {
      setFetchError(
        error?.response?.data?.message ||
          'Failed to load failed delivery records.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter, debouncedSearch]);

  useEffect(() => {
    fetchRecoveryData();
  }, [fetchRecoveryData]);

  const handleConfirmRetry = async (delivery, { driverId, note }) => {
    setIsRetrying(true);
    setRetryError('');
    try {
      await retryFailedDelivery(delivery._id, { driverId, note });
      setBanner({
        type: 'success',
        text: `Delivery ${delivery.trackingId} retried and reassigned successfully.`,
      });
      setRetryTarget(null);
      await fetchRecoveryData();
    } catch (error) {
      setRetryError(
        error?.response?.data?.message ||
          'Unable to retry and reassign this delivery.'
      );
    } finally {
      setIsRetrying(false);
    }
  };

  const handleConfirmReturn = async (delivery, reason) => {
    setIsReturning(true);
    setReturnError('');
    try {
      await returnFailedDelivery(delivery._id, reason);
      setBanner({
        type: 'success',
        text: `Delivery ${delivery.trackingId} marked as returned.`,
      });
      setReturnTarget(null);
      await fetchRecoveryData();
    } catch (error) {
      setReturnError(
        error?.response?.data?.message ||
          'Unable to mark delivery as returned.'
      );
    } finally {
      setIsReturning(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            Failed Delivery Recovery & Reassignment
          </h2>
          <p className="text-sm text-slate-500">
            Review failed shipments, inspect failure reasons, reassign for retry, or mark parcels as returned.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchRecoveryData}
          disabled={isLoading}
          className="inline-flex items-center gap-1.5 self-start rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`}
          />
          Refresh
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="lf-card-enter lf-surface-hover rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium uppercase tracking-wider text-rose-600">
            Failed Awaiting Recovery
          </p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
            {counts.failed}
          </p>
        </div>
        <div
          style={{ animationDelay: '55ms' }}
          className="lf-card-enter lf-surface-hover rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
        >
          <p className="text-xs font-medium uppercase tracking-wider text-purple-600">
            Returned to Hub
          </p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
            {counts.returned}
          </p>
        </div>
        <div
          style={{ animationDelay: '110ms' }}
          className="lf-card-enter lf-surface-hover rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
        >
          <p className="text-xs font-medium uppercase tracking-wider text-emerald-600">
            Available Drivers for Retry
          </p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
            {availableDrivers.length}
          </p>
        </div>
      </div>

      {/* Feedback Banner */}
      {banner && (
        <div
          role="status"
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
            banner.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-700'
          }`}
        >
          <div className="flex items-center gap-2">
            {banner.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
            )}
            <span className="font-medium">{banner.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setBanner(null)}
            aria-label="Dismiss message"
            className="rounded p-1 hover:bg-black/5"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Main Card */}
      <section className="lf-card-enter rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search tracking ID or customer..."
              aria-label="Search failed deliveries"
              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-8 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="relative flex items-center">
            <Filter className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-slate-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter failed or returned deliveries"
              className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-8 pr-4 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none sm:w-52"
            >
              {STATUS_TABS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
            <RefreshCw className="h-6 w-6 animate-spin text-blue-600" />
            <p className="text-sm font-medium text-slate-600">
              Loading failed delivery queue...
            </p>
          </div>
        ) : fetchError ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
            <AlertCircle className="h-6 w-6 text-rose-600" />
            <p className="text-sm font-medium text-slate-800">{fetchError}</p>
            <button
              type="button"
              onClick={fetchRecoveryData}
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              Retry
            </button>
          </div>
        ) : deliveries.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">
                {statusFilter === 'failed'
                  ? 'No failed deliveries awaiting recovery'
                  : 'No records match this filter'}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Deliveries reported as failed by drivers will appear here for retry or return.
              </p>
            </div>
          </div>
        ) : (
          <>
            {/* Desktop / Tablet Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[980px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-4 py-3.5">Delivery</th>
                    <th className="px-4 py-3.5">Customer & Route</th>
                    <th className="px-4 py-3.5">Previous Driver</th>
                    <th className="px-4 py-3.5">Failure / Return Reason</th>
                    <th className="px-4 py-3.5">Failed At</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {deliveries.map((delivery) => {
                    const isFailed = delivery.status === 'failed';
                    return (
                      <tr
                        key={delivery._id}
                        className="transition-colors hover:bg-slate-50/80"
                      >
                        <td className="whitespace-nowrap px-4 py-3.5">
                          <div className="font-semibold text-slate-900 tabular-nums">
                            {delivery.trackingId}
                          </div>
                          <div className="mt-1">
                            <PriorityBadge priority={delivery.priority} />
                          </div>
                        </td>
                        <td className="max-w-xs px-4 py-3.5">
                          <div className="font-medium text-slate-800">
                            {delivery.customerName}
                          </div>
                          <div className="truncate text-xs text-slate-500">
                            {delivery.pickupAddress} → {delivery.deliveryAddress}
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-xs">
                          {delivery.previousDriver ? (
                            <>
                              <div className="font-medium text-slate-800">
                                {delivery.previousDriver.name}
                              </div>
                              <div className="text-slate-500">
                                {delivery.previousDriver.vehicleType} ·{' '}
                                {delivery.previousDriver.vehicleNumber}
                              </div>
                            </>
                          ) : (
                            <span className="text-slate-400">None</span>
                          )}
                        </td>
                        <td className="max-w-xs px-4 py-3.5 text-xs">
                          <p className="line-clamp-2 font-medium text-rose-700">
                            {delivery.failureReason}
                          </p>
                          {delivery.returnReason && (
                            <p className="mt-1 line-clamp-2 text-purple-700">
                              Return: {delivery.returnReason}
                            </p>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-600 tabular-nums">
                          {formatDateTime(delivery.failedAt)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5">
                          <StatusBadge status={delivery.status} />
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {isFailed && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRetryError('');
                                    setRetryTarget(delivery);
                                  }}
                                  className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                                >
                                  <RotateCcw className="h-3.5 w-3.5" />
                                  Retry
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setReturnError('');
                                    setReturnTarget(delivery);
                                  }}
                                  className="inline-flex items-center gap-1 rounded-lg border border-purple-200 bg-white px-2.5 py-1.5 text-xs font-medium text-purple-700 hover:bg-purple-50"
                                >
                                  <CornerUpLeft className="h-3.5 w-3.5" />
                                  Return
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              onClick={() => setHistoryDelivery(delivery)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              <History className="h-3.5 w-3.5" />
                              History
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List */}
            <div className="divide-y divide-slate-100 md:hidden">
              {deliveries.map((delivery) => {
                const isFailed = delivery.status === 'failed';
                return (
                  <div key={delivery._id} className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-slate-900 tabular-nums">
                          {delivery.trackingId}
                        </p>
                        <p className="text-xs font-medium text-slate-700">
                          {delivery.customerName}
                        </p>
                      </div>
                      <StatusBadge status={delivery.status} />
                    </div>

                    <div className="space-y-1 text-xs text-slate-600">
                      <p>
                        <span className="font-medium text-slate-700">
                          Route:
                        </span>{' '}
                        {delivery.pickupAddress} → {delivery.deliveryAddress}
                      </p>
                      {delivery.previousDriver && (
                        <p>
                          <span className="font-medium text-slate-700">
                            Previous Driver:
                          </span>{' '}
                          {delivery.previousDriver.name} (
                          {delivery.previousDriver.vehicleNumber})
                        </p>
                      )}
                      <p className="text-rose-700">
                        <span className="font-medium">Failure:</span>{' '}
                        {delivery.failureReason}
                      </p>
                      {delivery.returnReason && (
                        <p className="text-purple-700">
                          <span className="font-medium">Return:</span>{' '}
                          {delivery.returnReason}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <span className="text-[11px] text-slate-500">
                        {formatDateTime(delivery.failedAt)}
                      </span>

                      <div className="flex items-center gap-1.5">
                        {isFailed && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setRetryError('');
                                setRetryTarget(delivery);
                              }}
                              className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1.5 text-xs font-semibold text-white"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              Retry
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setReturnError('');
                                setReturnTarget(delivery);
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-purple-200 bg-white px-2.5 py-1.5 text-xs font-medium text-purple-700"
                            >
                              <CornerUpLeft className="h-3.5 w-3.5" />
                              Return
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => setHistoryDelivery(delivery)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700"
                        >
                          <History className="h-3.5 w-3.5" />
                          History
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>

      <RetryDeliveryModal
        delivery={retryTarget}
        availableDrivers={availableDrivers}
        onClose={() => !isRetrying && setRetryTarget(null)}
        onConfirm={handleConfirmRetry}
        isSubmitting={isRetrying}
        serverError={retryError}
      />

      <ReturnDeliveryModal
        delivery={returnTarget}
        onClose={() => !isReturning && setReturnTarget(null)}
        onConfirm={handleConfirmReturn}
        isSubmitting={isReturning}
        serverError={returnError}
      />

      <AssignmentHistoryModal
        delivery={historyDelivery}
        onClose={() => setHistoryDelivery(null)}
      />
    </div>
  );
}

export default FailedIntelligencePage;
