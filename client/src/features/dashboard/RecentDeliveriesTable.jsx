import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Eye, Filter, Package, Search, X } from 'lucide-react';
import StatusBadge from '../../components/common/StatusBadge';
import DeliveryDetailsModal from './DeliveryDetailsModal';
import {
  DELIVERY_STATUS_OPTIONS,
  formatDateTime,
} from '../../utils/deliveryFormatters';

function RecentDeliveriesTable({
  deliveries = [],
  globalSearch = '',
  isLoading = false,
}) {
  const [tableSearch, setTableSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedDelivery, setSelectedDelivery] = useState(null);

  const effectiveQuery = (tableSearch || globalSearch).trim().toLowerCase();

  const filteredDeliveries = useMemo(() => {
    return deliveries.filter((delivery) => {
      const matchesStatus =
        statusFilter === 'all' || delivery.status === statusFilter;

      if (!matchesStatus) return false;
      if (!effectiveQuery) return true;

      return (
        delivery.trackingId?.toLowerCase().includes(effectiveQuery) ||
        delivery.customerName?.toLowerCase().includes(effectiveQuery) ||
        delivery.deliveryAddress?.toLowerCase().includes(effectiveQuery) ||
        delivery.assignedDriver?.name?.toLowerCase().includes(effectiveQuery)
      );
    });
  }, [deliveries, effectiveQuery, statusFilter]);

  return (
    <section
      aria-label="Recent deliveries"
      className="lf-card-enter lf-surface-hover rounded-xl border border-slate-200 bg-white shadow-xs"
    >
      {/* Header & Controls */}
      <div className="flex flex-col gap-4 border-b border-slate-200 p-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-base font-semibold text-slate-900">
              Recent Deliveries
            </h2>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 tabular-nums">
              {filteredDeliveries.length} of {deliveries.length}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Latest shipments from MongoDB ordered by most recently created
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          {/* Table Search */}
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={tableSearch}
              onChange={(e) => setTableSearch(e.target.value)}
              placeholder="Filter tracking ID, customer..."
              aria-label="Filter recent deliveries"
              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-8 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15"
            />
            {tableSearch && (
              <button
                type="button"
                onClick={() => setTableSearch('')}
                aria-label="Clear table search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Status Filter */}
          <div className="relative flex items-center">
            <Filter className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-slate-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by delivery status"
              className="h-9 w-full appearance-none rounded-lg border border-slate-200 bg-white pl-8 pr-8 text-sm font-medium text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15 sm:w-44"
            >
              <option value="all">All Statuses</option>
              {DELIVERY_STATUS_OPTIONS.map((status) => (
                <option key={status.value} value={status.value}>
                  {status.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="px-6 py-12 text-center text-sm text-slate-500">
          Loading recent deliveries...
        </div>
      ) : deliveries.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
            <Package className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">
              No deliveries found
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              Deliveries created in the Deliveries module will appear here automatically.
            </p>
          </div>
          <Link
            to="/deliveries"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Go to Deliveries
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      ) : (
        <>
          {/* Desktop / Tablet Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[780px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3.5">Tracking ID</th>
                  <th className="px-5 py-3.5">Customer Name</th>
                  <th className="px-5 py-3.5">Delivery Address</th>
                  <th className="px-5 py-3.5">Assigned Driver</th>
                  <th className="px-5 py-3.5">Delivery Status</th>
                  <th className="px-5 py-3.5">Expected Delivery</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredDeliveries.length > 0 ? (
                  filteredDeliveries.map((delivery) => (
                    <tr
                      key={delivery._id}
                      className="transition-colors hover:bg-slate-50/80"
                    >
                      <td className="whitespace-nowrap px-5 py-3.5 font-semibold text-slate-900 tabular-nums">
                        {delivery.trackingId}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 font-medium text-slate-800">
                        {delivery.customerName}
                      </td>
                      <td className="max-w-xs truncate px-5 py-3.5 text-slate-600">
                        {delivery.deliveryAddress}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-slate-700">
                        {delivery.assignedDriver?.name || (
                          <span className="text-slate-400">Unassigned</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5">
                        <StatusBadge status={delivery.status} />
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-slate-600 tabular-nums">
                        {formatDateTime(delivery.expectedDeliveryAt)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedDelivery(delivery)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-5 py-10 text-center text-sm text-slate-500"
                    >
                      No deliveries match the current search or status filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List */}
          <div className="divide-y divide-slate-100 md:hidden">
            {filteredDeliveries.length > 0 ? (
              filteredDeliveries.map((delivery) => (
                <div key={delivery._id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-slate-900 tabular-nums">
                        {delivery.trackingId}
                      </p>
                      <p className="text-sm font-medium text-slate-700">
                        {delivery.customerName}
                      </p>
                    </div>
                    <StatusBadge status={delivery.status} />
                  </div>

                  <p className="text-xs text-slate-600">
                    {delivery.deliveryAddress}
                  </p>

                  <div className="flex items-center justify-between gap-2 pt-1 text-xs text-slate-500">
                    <div>
                      <span className="font-medium text-slate-700">
                        {delivery.assignedDriver?.name || 'Unassigned'}
                      </span>
                      <span className="mx-1.5">·</span>
                      <span>{formatDateTime(delivery.expectedDeliveryAt)}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedDelivery(delivery)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-700 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      View
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="px-4 py-8 text-center text-sm text-slate-500">
                No deliveries match the current search or status filter.
              </div>
            )}
          </div>
        </>
      )}

      <DeliveryDetailsModal
        delivery={selectedDelivery}
        onClose={() => setSelectedDelivery(null)}
      />
    </section>
  );
}

export default RecentDeliveriesTable;
