import { useCallback, useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ClipboardList,
  Filter,
  History,
  Plus,
  RefreshCw,
  Search,
  X,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/common/StatusBadge';
import PriorityBadge from '../components/common/PriorityBadge';
import AssignDeliveryModal from '../features/assignments/AssignDeliveryModal';
import DeclineAssignmentModal from '../features/assignments/DeclineAssignmentModal';
import AssignmentHistoryModal from '../features/assignments/AssignmentHistoryModal';
import {
  acceptAssignment,
  createAssignment,
  declineAssignment,
  getAssignments,
  getMyAssignments,
} from '../services/assignmentService';
import { getDeliveries } from '../services/deliveryService';
import { getDrivers } from '../services/driverService';
import { formatDateTime } from '../utils/deliveryFormatters';
import { ROLES } from '../utils/navigation';

const ASSIGNMENT_STATUS_FILTERS = [
  { value: 'all', label: 'All Assignment Statuses' },
  { value: 'assigned', label: 'Assigned' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'declined', label: 'Declined' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

function AssignmentsPage() {
  const { user } = useAuth();
  const outletContext = useOutletContext();
  const globalSearch = outletContext?.globalSearch || '';
  const isManagerOrAdmin =
    user?.role === ROLES.ADMIN || user?.role === ROLES.MANAGER;
  const isDriver = user?.role === ROLES.DRIVER;

  const [assignments, setAssignments] = useState([]);
  const [pendingDeliveries, setPendingDeliveries] = useState([]);
  const [availableDrivers, setAvailableDrivers] = useState([]);

  const [searchInput, setSearchInput] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [banner, setBanner] = useState(null);

  // Modals & action state
  const [assignModal, setAssignModal] = useState({
    isOpen: false,
    deliveryId: '',
  });
  const [assignError, setAssignError] = useState('');
  const [isAssigning, setIsAssigning] = useState(false);

  const [acceptingId, setAcceptingId] = useState(null);
  const [declineTarget, setDeclineTarget] = useState(null);
  const [declineError, setDeclineError] = useState('');
  const [isDeclining, setIsDeclining] = useState(false);

  const [historyDelivery, setHistoryDelivery] = useState(null);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setFetchError('');
    try {
      if (isDriver) {
        const res = await getMyAssignments();
        setAssignments(res?.data?.assignments || []);
      } else {
        const [asgRes, delRes, drvRes] = await Promise.all([
          getAssignments(),
          getDeliveries({ status: 'pending', limit: 100 }),
          getDrivers({ availability: 'available' }),
        ]);

        setAssignments(asgRes?.data?.assignments || []);
        setPendingDeliveries(delRes?.data?.deliveries || []);
        setAvailableDrivers(
          (drvRes?.data?.drivers || []).filter((d) => d.isActive)
        );
      }
    } catch (error) {
      setFetchError(
        error?.response?.data?.message || 'Failed to load assignments.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [isDriver]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filteredAssignments = useMemo(() => {
    const q = (searchInput || globalSearch).trim().toLowerCase();
    return assignments.filter((item) => {
      const matchesStatus =
        statusFilter === 'all' || item.assignmentStatus === statusFilter;
      if (!matchesStatus) return false;
      if (!q) return true;

      return (
        item.delivery?.trackingId?.toLowerCase().includes(q) ||
        item.delivery?.customerName?.toLowerCase().includes(q) ||
        item.delivery?.deliveryAddress?.toLowerCase().includes(q) ||
        item.driver?.name?.toLowerCase().includes(q) ||
        item.driver?.vehicleNumber?.toLowerCase().includes(q)
      );
    });
  }, [assignments, searchInput, globalSearch, statusFilter]);

  const handleAssignSubmit = async ({ deliveryId, driverId }) => {
    setIsAssigning(true);
    setAssignError('');
    try {
      const res = await createAssignment({ deliveryId, driverId });
      const created = res?.data?.assignment;
      setBanner({
        type: 'success',
        text: `Assigned ${created?.delivery?.trackingId || 'delivery'} to ${created?.driver?.name || 'driver'}.`,
      });
      setAssignModal({ isOpen: false, deliveryId: '' });
      await fetchData();
    } catch (error) {
      setAssignError(
        error?.response?.data?.message || 'Failed to assign delivery.'
      );
    } finally {
      setIsAssigning(false);
    }
  };

  const handleAccept = async (assignment) => {
    setAcceptingId(assignment._id);
    try {
      await acceptAssignment(assignment._id);
      setBanner({
        type: 'success',
        text: `Accepted delivery ${assignment.delivery?.trackingId || ''}.`,
      });
      await fetchData();
    } catch (error) {
      setBanner({
        type: 'error',
        text:
          error?.response?.data?.message || 'Unable to accept assignment.',
      });
    } finally {
      setAcceptingId(null);
    }
  };

  const handleConfirmDecline = async (assignment, reason) => {
    setIsDeclining(true);
    setDeclineError('');
    try {
      await declineAssignment(assignment._id, reason);
      setBanner({
        type: 'success',
        text: `Declined ${assignment.delivery?.trackingId || 'delivery'}. It has been returned for reassignment.`,
      });
      setDeclineTarget(null);
      await fetchData();
    } catch (error) {
      setDeclineError(
        error?.response?.data?.message || 'Unable to decline assignment.'
      );
    } finally {
      setIsDeclining(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            {isDriver ? 'My Delivery Assignments' : 'Delivery Assignments'}
          </h2>
          <p className="text-sm text-slate-500">
            {isDriver
              ? 'Review shipments dispatched to you and accept or decline pending assignments.'
              : 'Assign pending deliveries to available drivers and monitor assignment history.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={fetchData}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`}
            />
            Refresh
          </button>

          {isManagerOrAdmin && (
            <button
              type="button"
              onClick={() => {
                setAssignError('');
                setAssignModal({ isOpen: true, deliveryId: '' });
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" />
              Assign Delivery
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

      {/* Pending Queue Summary for Admin/Manager */}
      {isManagerOrAdmin && !isLoading && !fetchError && (
        <section className="lf-card-enter lf-surface-hover rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Pending Deliveries Ready for Dispatch (
                {pendingDeliveries.length})
              </h3>
              <p className="text-xs text-slate-500">
                {availableDrivers.length} active available driver
                {availableDrivers.length === 1 ? '' : 's'} ready for assignment
              </p>
            </div>
          </div>

          {pendingDeliveries.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {pendingDeliveries.slice(0, 6).map((delivery) => (
                <button
                  key={delivery._id}
                  type="button"
                  onClick={() => {
                    setAssignError('');
                    setAssignModal({
                      isOpen: true,
                      deliveryId: delivery._id,
                    });
                  }}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-all duration-150 hover:-translate-y-0.5 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 hover:shadow-xs"
                >
                  <span className="font-semibold tabular-nums">
                    {delivery.trackingId}
                  </span>
                  <span className="text-slate-400">·</span>
                  <span>{delivery.customerName}</span>
                  <span className="rounded bg-blue-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                    Assign
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-xs text-slate-500">
              All deliveries are currently assigned or completed.
            </p>
          )}
        </section>
      )}

      {/* Assignments Table / Cards */}
      <section className="lf-card-enter rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search tracking ID, customer, driver..."
              aria-label="Search assignments"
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
              aria-label="Filter by assignment status"
              className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-8 pr-4 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none sm:w-52"
            >
              {ASSIGNMENT_STATUS_FILTERS.map((opt) => (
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
              Loading assignments...
            </p>
          </div>
        ) : fetchError ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
            <AlertCircle className="h-6 w-6 text-rose-600" />
            <p className="text-sm font-medium text-slate-800">{fetchError}</p>
            <button
              type="button"
              onClick={fetchData}
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              Retry
            </button>
          </div>
        ) : filteredAssignments.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
              <ClipboardList className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">
                {isDriver
                  ? 'No assignments found for your account'
                  : 'No assignments recorded yet'}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {isDriver
                  ? 'New deliveries dispatched to you will appear here for acceptance.'
                  : 'Select a pending delivery and available driver to create an assignment.'}
              </p>
            </div>
          </div>
        ) : (
          <>
            {/* Desktop / Tablet Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[920px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-4 py-3.5">Delivery</th>
                    <th className="px-4 py-3.5">Customer & Route</th>
                    {!isDriver && <th className="px-4 py-3.5">Driver</th>}
                    <th className="px-4 py-3.5">Assignment Status</th>
                    <th className="px-4 py-3.5">Delivery Status</th>
                    <th className="px-4 py-3.5">Assigned At</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredAssignments.map((item) => {
                    const canReassign =
                      isManagerOrAdmin &&
                      item.assignmentStatus === 'declined' &&
                      item.delivery?.status === 'pending';
                    const canDriverRespond =
                      isDriver && item.assignmentStatus === 'assigned';

                    return (
                      <tr
                        key={item._id}
                        className="transition-colors hover:bg-slate-50/80"
                      >
                        <td className="whitespace-nowrap px-4 py-3.5">
                          <div className="font-semibold text-slate-900 tabular-nums">
                            {item.delivery?.trackingId || '—'}
                          </div>
                          {item.delivery?.priority && (
                            <div className="mt-1">
                              <PriorityBadge priority={item.delivery.priority} />
                            </div>
                          )}
                        </td>
                        <td className="max-w-xs px-4 py-3.5">
                          <div className="font-medium text-slate-800">
                            {item.delivery?.customerName || '—'}
                            {item.delivery?.customerPhone && (
                              <span className="ml-2 text-xs font-normal text-slate-500">
                                {item.delivery.customerPhone}
                              </span>
                            )}
                          </div>
                          <div className="truncate text-xs text-slate-500">
                            {item.delivery?.pickupAddress} →{' '}
                            {item.delivery?.deliveryAddress}
                          </div>
                          {item.declineReason && (
                            <p className="mt-1 text-xs text-rose-600">
                              Decline reason: {item.declineReason}
                            </p>
                          )}
                        </td>
                        {!isDriver && (
                          <td className="whitespace-nowrap px-4 py-3.5 text-xs">
                            <div className="font-medium text-slate-800">
                              {item.driver?.name || '—'}
                            </div>
                            <div className="text-slate-500">
                              {item.driver?.vehicleType} ·{' '}
                              {item.driver?.vehicleNumber}
                            </div>
                          </td>
                        )}
                        <td className="whitespace-nowrap px-4 py-3.5">
                          <StatusBadge status={item.assignmentStatus} />
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5">
                          <StatusBadge status={item.delivery?.status} />
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-600 tabular-nums">
                          {formatDateTime(item.assignedAt)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {canDriverRespond && (
                              <>
                                <button
                                  type="button"
                                  disabled={acceptingId === item._id}
                                  onClick={() => handleAccept(item)}
                                  className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                  {acceptingId === item._id
                                    ? 'Accepting...'
                                    : 'Accept'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setDeclineError('');
                                    setDeclineTarget(item);
                                  }}
                                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
                                >
                                  <XCircle className="h-3.5 w-3.5" />
                                  Decline
                                </button>
                              </>
                            )}

                            {isManagerOrAdmin && item.delivery?._id && (
                              <button
                                type="button"
                                onClick={() => setHistoryDelivery(item.delivery)}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                              >
                                <History className="h-3.5 w-3.5" />
                                History
                              </button>
                            )}

                            {canReassign && (
                              <button
                                type="button"
                                onClick={() => {
                                  setAssignError('');
                                  setAssignModal({
                                    isOpen: true,
                                    deliveryId: item.delivery._id,
                                  });
                                }}
                                className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                              >
                                Reassign
                              </button>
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
              {filteredAssignments.map((item) => {
                const canReassign =
                  isManagerOrAdmin &&
                  item.assignmentStatus === 'declined' &&
                  item.delivery?.status === 'pending';
                const canDriverRespond =
                  isDriver && item.assignmentStatus === 'assigned';

                return (
                  <div key={item._id} className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-slate-900 tabular-nums">
                          {item.delivery?.trackingId}
                        </p>
                        <p className="text-xs font-medium text-slate-700">
                          {item.delivery?.customerName}
                        </p>
                      </div>
                      <StatusBadge status={item.assignmentStatus} />
                    </div>

                    <div className="space-y-1 text-xs text-slate-600">
                      <p>
                        <span className="font-medium text-slate-700">
                          From:
                        </span>{' '}
                        {item.delivery?.pickupAddress}
                      </p>
                      <p>
                        <span className="font-medium text-slate-700">To:</span>{' '}
                        {item.delivery?.deliveryAddress}
                      </p>
                      {!isDriver && (
                        <p>
                          <span className="font-medium text-slate-700">
                            Driver:
                          </span>{' '}
                          {item.driver?.name} ({item.driver?.vehicleNumber})
                        </p>
                      )}
                      {item.declineReason && (
                        <p className="text-rose-600">
                          Decline reason: {item.declineReason}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <span className="text-[11px] text-slate-500">
                        {formatDateTime(item.assignedAt)}
                      </span>

                      <div className="flex items-center gap-1.5">
                        {canDriverRespond && (
                          <>
                            <button
                              type="button"
                              disabled={acceptingId === item._id}
                              onClick={() => handleAccept(item)}
                              className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white"
                            >
                              <Check className="h-3.5 w-3.5" />
                              Accept
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setDeclineError('');
                                setDeclineTarget(item);
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-medium text-rose-600"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Decline
                            </button>
                          </>
                        )}
                        {isManagerOrAdmin && item.delivery?._id && (
                          <button
                            type="button"
                            onClick={() => setHistoryDelivery(item.delivery)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700"
                          >
                            <History className="h-3.5 w-3.5" />
                            History
                          </button>
                        )}
                        {canReassign && (
                          <button
                            type="button"
                            onClick={() => {
                              setAssignError('');
                              setAssignModal({
                                isOpen: true,
                                deliveryId: item.delivery._id,
                              });
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1.5 text-xs font-semibold text-white"
                          >
                            Reassign
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>

      <AssignDeliveryModal
        isOpen={assignModal.isOpen}
        pendingDeliveries={pendingDeliveries}
        availableDrivers={availableDrivers}
        initialDeliveryId={assignModal.deliveryId}
        onClose={() =>
          !isAssigning && setAssignModal({ isOpen: false, deliveryId: '' })
        }
        onSubmit={handleAssignSubmit}
        isSubmitting={isAssigning}
        serverError={assignError}
      />

      <DeclineAssignmentModal
        assignment={declineTarget}
        onClose={() => !isDeclining && setDeclineTarget(null)}
        onConfirm={handleConfirmDecline}
        isSubmitting={isDeclining}
        serverError={declineError}
      />

      <AssignmentHistoryModal
        delivery={historyDelivery}
        onClose={() => setHistoryDelivery(null)}
      />
    </div>
  );
}

export default AssignmentsPage;
