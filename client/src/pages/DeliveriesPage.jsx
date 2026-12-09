import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Filter,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/common/StatusBadge';
import PriorityBadge from '../components/common/PriorityBadge';
import DeliveryFormModal from '../features/deliveries/DeliveryFormModal';
import DeliveryDetailsModal from '../features/deliveries/DeliveryDetailsModal';
import DeleteDeliveryModal from '../features/deliveries/DeleteDeliveryModal';
import {
  createDelivery,
  deleteDelivery,
  getDeliveries,
  updateDelivery,
} from '../services/deliveryService';
import {
  DELIVERY_PRIORITY_OPTIONS,
  DELIVERY_STATUS_OPTIONS,
  formatDateTime,
  TERMINAL_DELIVERY_STATUSES,
} from '../utils/deliveryFormatters';
import { ROLES } from '../utils/navigation';

const SORT_OPTIONS = [
  { value: 'createdAt:desc', label: 'Newest Created' },
  { value: 'createdAt:asc', label: 'Oldest Created' },
  { value: 'expectedDeliveryAt:asc', label: 'Expected Soonest' },
  { value: 'expectedDeliveryAt:desc', label: 'Expected Latest' },
];

function DeliveriesPage() {
  const { user } = useAuth();
  const outletContext = useOutletContext();
  const globalSearch = outletContext?.globalSearch || '';
  const canManage =
    user?.role === ROLES.ADMIN || user?.role === ROLES.MANAGER;

  // Query state
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [sortOption, setSortOption] = useState('createdAt:desc');
  const [page, setPage] = useState(1);

  // Data & UI state
  const [deliveries, setDeliveries] = useState([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [banner, setBanner] = useState(null);

  // Modals state
  const [formState, setFormState] = useState({
    isOpen: false,
    mode: 'create',
    delivery: null,
  });
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [detailDelivery, setDetailDelivery] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  const effectiveSearch = (searchInput || globalSearch).trim();

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(effectiveSearch);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [effectiveSearch]);

  const fetchDeliveries = useCallback(async () => {
    setIsLoading(true);
    setFetchError('');

    const [sortBy, sortOrder] = sortOption.split(':');

    try {
      const response = await getDeliveries({
        search: debouncedSearch || undefined,
        status: statusFilter !== 'all' ? statusFilter : undefined,
        priority: priorityFilter !== 'all' ? priorityFilter : undefined,
        sortBy,
        sortOrder,
        page,
        limit: 10,
      });

      setDeliveries(response?.data?.deliveries || []);
      setPagination(
        response?.data?.pagination || {
          total: 0,
          page: 1,
          limit: 10,
          totalPages: 1,
        }
      );
    } catch (error) {
      setFetchError(
        error?.response?.data?.message ||
          'Failed to load deliveries. Please try again.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [debouncedSearch, statusFilter, priorityFilter, sortOption, page]);

  useEffect(() => {
    fetchDeliveries();
  }, [fetchDeliveries]);

  const showBanner = (type, text) => {
    setBanner({ type, text });
  };

  const openCreateModal = () => {
    setFormError('');
    setFormState({ isOpen: true, mode: 'create', delivery: null });
  };

  const openEditModal = (delivery) => {
    setFormError('');
    setFormState({ isOpen: true, mode: 'edit', delivery });
  };

  const closeFormModal = () => {
    if (isSubmitting) return;
    setFormState({ isOpen: false, mode: 'create', delivery: null });
    setFormError('');
  };

  const handleFormSubmit = async (payload) => {
    setIsSubmitting(true);
    setFormError('');
    try {
      if (formState.mode === 'edit' && formState.delivery?._id) {
        const res = await updateDelivery(formState.delivery._id, payload);
        showBanner(
          'success',
          `Delivery ${res?.data?.delivery?.trackingId || formState.delivery.trackingId} updated successfully.`
        );
      } else {
        const res = await createDelivery(payload);
        showBanner(
          'success',
          `Delivery ${res?.data?.delivery?.trackingId || ''} created successfully.`
        );
        setPage(1);
      }
      setFormState({ isOpen: false, mode: 'create', delivery: null });
      await fetchDeliveries();
    } catch (error) {
      setFormError(
        error?.response?.data?.message ||
          'Unable to save delivery. Please check the entered fields.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async (delivery) => {
    setIsDeleting(true);
    setDeleteError('');
    try {
      await deleteDelivery(delivery._id);
      showBanner(
        'success',
        `Delivery ${delivery.trackingId} deleted successfully.`
      );
      setDeleteTarget(null);
      await fetchDeliveries();
    } catch (error) {
      setDeleteError(
        error?.response?.data?.message || 'Unable to delete this delivery.'
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const resetFilters = () => {
    setSearchInput('');
    setStatusFilter('all');
    setPriorityFilter('all');
    setSortOption('createdAt:desc');
    setPage(1);
  };

  const hasActiveFilters =
    Boolean(debouncedSearch) ||
    statusFilter !== 'all' ||
    priorityFilter !== 'all';

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl font-semibold tracking-tight text-slate-900">
              {user?.role === ROLES.DRIVER
                ? 'My Assigned Deliveries'
                : 'Deliveries Management'}
            </h2>
            <span className="rounded-full bg-slate-200/70 px-2.5 py-0.5 text-xs font-medium text-slate-700 tabular-nums">
              {pagination.total} total
            </span>
          </div>
          <p className="text-sm text-slate-500">
            {user?.role === ROLES.DRIVER
              ? 'View parcels assigned to your active routes and inspect delivery instructions.'
              : 'Create, search, filter, update, and manage last-mile shipment records.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={fetchDeliveries}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`}
            />
            Refresh
          </button>

          {canManage && (
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" />
              Create Delivery
            </button>
          )}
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

      {/* Main Card: Filters + Table + Pagination */}
      <section className="lf-card-enter rounded-xl border border-slate-200 bg-white shadow-xs">
        {/* Search & Filter Toolbar */}
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search tracking ID or customer..."
              aria-label="Search deliveries"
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

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 lg:flex lg:items-center">
            <div className="relative">
              <Filter className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by status"
                className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none"
              >
                <option value="all">All Statuses</option>
                {DELIVERY_STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <select
              value={priorityFilter}
              onChange={(e) => {
                setPriorityFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by priority"
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none"
            >
              <option value="all">All Priorities</option>
              {DELIVERY_PRIORITY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <select
              value={sortOption}
              onChange={(e) => {
                setSortOption(e.target.value);
                setPage(1);
              }}
              aria-label="Sort deliveries"
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  Sort: {opt.label}
                </option>
              ))}
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="h-9 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Loading / Error / Empty / Content */}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
            <RefreshCw className="h-6 w-6 animate-spin text-blue-600" />
            <p className="text-sm font-medium text-slate-600">
              Loading deliveries from LogisticsFlow...
            </p>
          </div>
        ) : fetchError ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-rose-50 text-rose-600">
              <AlertCircle className="h-5 w-5" />
            </div>
            <p className="text-sm font-medium text-slate-800">{fetchError}</p>
            <button
              type="button"
              onClick={fetchDeliveries}
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              Retry
            </button>
          </div>
        ) : deliveries.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
              <Package className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">
                {hasActiveFilters
                  ? 'No deliveries match your filters'
                  : user?.role === ROLES.DRIVER
                  ? 'No deliveries assigned yet'
                  : 'No deliveries created yet'}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {hasActiveFilters
                  ? 'Try adjusting your search query, status, or priority filter.'
                  : canManage
                  ? 'Create your first shipment to start tracking deliveries.'
                  : 'Assigned deliveries will appear here once dispatched.'}
              </p>
            </div>
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Clear Filters
              </button>
            ) : (
              canManage && (
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  <Plus className="h-4 w-4" />
                  Create Delivery
                </button>
              )
            )}
          </div>
        ) : (
          <>
            {/* Desktop & Tablet Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[960px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-4 py-3.5">Tracking ID</th>
                    <th className="px-4 py-3.5">Customer</th>
                    <th className="px-4 py-3.5">Pickup Address</th>
                    <th className="px-4 py-3.5">Delivery Address</th>
                    <th className="px-4 py-3.5">Assigned Driver</th>
                    <th className="px-4 py-3.5">Priority</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5">Expected Delivery</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {deliveries.map((delivery) => {
                    const isTerminal = TERMINAL_DELIVERY_STATUSES.includes(
                      delivery.status
                    );

                    return (
                      <tr
                        key={delivery._id}
                        className="transition-colors hover:bg-slate-50/80"
                      >
                        <td className="whitespace-nowrap px-4 py-3.5 font-semibold text-slate-900 tabular-nums">
                          {delivery.trackingId}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5">
                          <div className="font-medium text-slate-800">
                            {delivery.customerName}
                          </div>
                          <div className="text-xs text-slate-400">
                            {delivery.customerPhone}
                          </div>
                        </td>
                        <td className="max-w-[180px] truncate px-4 py-3.5 text-xs text-slate-600">
                          {delivery.pickupAddress}
                        </td>
                        <td className="max-w-[200px] truncate px-4 py-3.5 text-xs text-slate-600">
                          {delivery.deliveryAddress}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-700">
                          {delivery.assignedDriver?.name || (
                            <span className="text-slate-400">Unassigned</span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5">
                          <PriorityBadge priority={delivery.priority} />
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5">
                          <StatusBadge status={delivery.status} />
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-600 tabular-nums">
                          {formatDateTime(delivery.expectedDeliveryAt)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setDetailDelivery(delivery)}
                              title="View delivery details"
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              View
                            </button>

                            {canManage && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => openEditModal(delivery)}
                                  disabled={isTerminal}
                                  title={
                                    isTerminal
                                      ? `Cannot edit ${delivery.status} delivery`
                                      : 'Edit delivery'
                                  }
                                  className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setDeleteError('');
                                    setDeleteTarget(delivery);
                                  }}
                                  title="Delete delivery"
                                  className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </>
                            )}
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
                const isTerminal = TERMINAL_DELIVERY_STATUSES.includes(
                  delivery.status
                );

                return (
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
                      <div className="flex flex-col items-end gap-1">
                        <StatusBadge status={delivery.status} />
                        <PriorityBadge priority={delivery.priority} />
                      </div>
                    </div>

                    <div className="space-y-1 text-xs text-slate-600">
                      <p>
                        <span className="font-medium text-slate-700">
                          From:
                        </span>{' '}
                        {delivery.pickupAddress}
                      </p>
                      <p>
                        <span className="font-medium text-slate-700">To:</span>{' '}
                        {delivery.deliveryAddress}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-slate-500">
                      <div>
                        <span>
                          {delivery.assignedDriver?.name || 'Unassigned'}
                        </span>
                        <span className="mx-1.5">·</span>
                        <span>{formatDateTime(delivery.expectedDeliveryAt)}</span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setDetailDelivery(delivery)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </button>
                        {canManage && (
                          <>
                            <button
                              type="button"
                              onClick={() => openEditModal(delivery)}
                              disabled={isTerminal}
                              aria-label="Edit delivery"
                              className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 disabled:opacity-40"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setDeleteError('');
                                setDeleteTarget(delivery);
                              }}
                              aria-label="Delete delivery"
                              className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pagination Footer */}
            <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200 px-5 py-3.5 text-xs text-slate-600 sm:flex-row">
              <span>
                Showing page{' '}
                <span className="font-semibold text-slate-900">
                  {pagination.page}
                </span>{' '}
                of{' '}
                <span className="font-semibold text-slate-900">
                  {pagination.totalPages}
                </span>{' '}
                ({pagination.total} deliveries)
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={pagination.page <= 1}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Previous
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setPage((p) => Math.min(pagination.totalPages, p + 1))
                  }
                  disabled={pagination.page >= pagination.totalPages}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      {/* Create / Edit Modal */}
      <DeliveryFormModal
        isOpen={formState.isOpen}
        mode={formState.mode}
        initialDelivery={formState.delivery}
        onClose={closeFormModal}
        onSubmit={handleFormSubmit}
        isSubmitting={isSubmitting}
        serverError={formError}
      />

      {/* Details Modal */}
      <DeliveryDetailsModal
        deliverySummary={detailDelivery}
        onClose={() => setDetailDelivery(null)}
      />

      {/* Safe Delete Modal */}
      <DeleteDeliveryModal
        delivery={deleteTarget}
        onClose={() => !isDeleting && setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        isDeleting={isDeleting}
        error={deleteError}
      />
    </div>
  );
}

export default DeliveriesPage;
