import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Filter,
  MapPin,
  Package,
  Phone,
  RefreshCw,
  Search,
  ShieldCheck,
  Truck,
  User,
  X,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/common/StatusBadge';
import PriorityBadge from '../components/common/PriorityBadge';
import TrackingTimeline from '../features/tracking/TrackingTimeline';
import FailDeliveryModal from '../features/tracking/FailDeliveryModal';
import OtpVerificationPanel from '../features/tracking/OtpVerificationPanel';
import DeliveryMap from '../features/tracking/DeliveryMap';
import FleetMapPanel from '../features/tracking/FleetMapPanel';
import {
  getDeliveryTrackingDetail,
  getTrackedDeliveries,
  updateDeliveryStatus,
} from '../services/trackingService';
import {
  DELIVERY_STATUS_OPTIONS,
  formatDateTime,
} from '../utils/deliveryFormatters';
import { ROLES } from '../utils/navigation';

function DeliveryTrackingPage() {
  const { user } = useAuth();
  const isDriver = user?.role === ROLES.DRIVER;

  const [viewMode, setViewMode] = useState('timeline');
  const [deliveries, setDeliveries] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [trackingDetail, setTrackingDetail] = useState(null);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [isLoadingList, setIsLoadingList] = useState(true);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [listError, setListError] = useState('');
  const [detailError, setDetailError] = useState('');
  const [banner, setBanner] = useState(null);

  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [failTarget, setFailTarget] = useState(null);
  const [failError, setFailError] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchTrackedList = useCallback(async () => {
    setIsLoadingList(true);
    setListError('');
    try {
      const response = await getTrackedDeliveries({
        search: debouncedSearch || undefined,
        status: statusFilter !== 'all' ? statusFilter : undefined,
        limit: 50,
      });
      const list = response?.data?.deliveries || [];
      setDeliveries(list);
      setSelectedId((prev) => {
        if (prev && list.some((item) => item._id === prev)) {
          return prev;
        }
        return list[0]?._id || '';
      });
    } catch (error) {
      setListError(
        error?.response?.data?.message ||
          'Failed to load tracked deliveries.'
      );
    } finally {
      setIsLoadingList(false);
    }
  }, [debouncedSearch, statusFilter]);

  useEffect(() => {
    fetchTrackedList();
  }, [fetchTrackedList]);

  const fetchDetail = useCallback(async (deliveryId) => {
    if (!deliveryId) {
      setTrackingDetail(null);
      return;
    }
    setIsLoadingDetail(true);
    setDetailError('');
    try {
      const response = await getDeliveryTrackingDetail(deliveryId);
      setTrackingDetail(response?.data || null);
    } catch (error) {
      setDetailError(
        error?.response?.data?.message ||
          'Failed to load delivery tracking timeline.'
      );
    } finally {
      setIsLoadingDetail(false);
    }
  }, []);

  useEffect(() => {
    fetchDetail(selectedId);
  }, [selectedId, fetchDetail]);

  const handleStatusUpdate = async (deliveryId, status, reason) => {
    setIsUpdatingStatus(true);
    setFailError('');
    try {
      const res = await updateDeliveryStatus(deliveryId, { status, reason });
      setTrackingDetail(res?.data || null);
      setBanner({
        type: 'success',
        text: `Delivery ${res?.data?.delivery?.trackingId || ''} updated to ${status.replace('_', ' ')}.`,
      });
      setFailTarget(null);
      await fetchTrackedList();
    } catch (error) {
      const msg =
        error?.response?.data?.message || 'Unable to update delivery status.';
      if (status === 'failed') {
        setFailError(msg);
      } else {
        setBanner({ type: 'error', text: msg });
      }
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const activeDelivery = trackingDetail?.delivery || null;
  const timeline = trackingDetail?.timeline || [];
  const latestUpdate = trackingDetail?.latestStatusUpdate || null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            Delivery Tracking & Status Workflow
          </h2>
          <p className="text-sm text-slate-500">
            {isDriver
              ? 'Track your assigned deliveries, update transit milestones, and review full status history.'
              : 'Monitor live shipment progress, latest updates, and chronological status audit logs.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!isDriver && (
            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('timeline')}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  viewMode === 'timeline'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Delivery Timeline
              </button>
              <button
                type="button"
                onClick={() => setViewMode('fleet_map')}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  viewMode === 'fleet_map'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Live Fleet Map
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              fetchTrackedList();
              if (selectedId) fetchDetail(selectedId);
            }}
            disabled={isLoadingList || isLoadingDetail}
            className="inline-flex items-center gap-1.5 self-start rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${
                isLoadingList || isLoadingDetail ? 'animate-spin' : ''
              }`}
            />
            Refresh Tracking
          </button>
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

      {!isDriver && viewMode === 'fleet_map' ? (
        <FleetMapPanel />
      ) : (
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left: Delivery List Selector */}
        <section
          aria-label="Tracked deliveries list"
          className="flex flex-col rounded-xl border border-slate-200 bg-white shadow-xs xl:col-span-5"
        >
          <div className="space-y-3 border-b border-slate-200 p-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search tracking ID or customer..."
                aria-label="Search tracked deliveries"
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

            <div className="relative">
              <Filter className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter tracked deliveries by status"
                className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none"
              >
                <option value="all">All Delivery Statuses</option>
                {DELIVERY_STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="max-h-[640px] flex-1 divide-y divide-slate-100 overflow-y-auto">
            {isLoadingList ? (
              <div className="flex items-center justify-center gap-2 px-4 py-12 text-xs text-slate-500">
                <RefreshCw className="h-4 w-4 animate-spin text-blue-600" />
                Loading deliveries...
              </div>
            ) : listError ? (
              <div className="px-4 py-10 text-center text-xs text-rose-600">
                {listError}
              </div>
            ) : deliveries.length === 0 ? (
              <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
                <Package className="h-6 w-6 text-slate-400" />
                <p className="text-sm font-semibold text-slate-800">
                  No deliveries to track
                </p>
                <p className="text-xs text-slate-500">
                  {isDriver
                    ? 'Deliveries assigned to you will appear here.'
                    : 'No deliveries match the current search or status filter.'}
                </p>
              </div>
            ) : (
              deliveries.map((item) => {
                const isSelected = item._id === selectedId;
                return (
                  <button
                    key={item._id}
                    type="button"
                    onClick={() => setSelectedId(item._id)}
                    className={`w-full px-4 py-3.5 text-left transition-colors ${
                      isSelected
                        ? 'bg-blue-50/70 ring-1 ring-inset ring-blue-200'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-slate-900 tabular-nums">
                          {item.trackingId}
                        </p>
                        <p className="text-xs font-medium text-slate-700">
                          {item.customerName}
                        </p>
                      </div>
                      <StatusBadge status={item.status} />
                    </div>

                    <p className="mt-1.5 truncate text-xs text-slate-500">
                      {item.deliveryAddress}
                    </p>

                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                      <span>
                        {item.assignedDriver?.name || 'Unassigned'}
                      </span>
                      <span>
                        ETA: {formatDateTime(item.expectedDeliveryAt)}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </section>

        {/* Right: Selected Delivery Tracking Detail & Timeline */}
        <section
          aria-label="Delivery tracking detail"
          className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 xl:col-span-7"
        >
          {!selectedId ? (
            <div className="flex h-full min-h-[360px] flex-col items-center justify-center gap-2 text-center">
              <MapPin className="h-7 w-7 text-slate-300" />
              <p className="text-sm font-semibold text-slate-700">
                Select a delivery to inspect tracking
              </p>
              <p className="text-xs text-slate-500">
                Choose any parcel from the list to view its status history and driver progress.
              </p>
            </div>
          ) : isLoadingDetail && !activeDelivery ? (
            <div className="flex min-h-[360px] items-center justify-center gap-2 text-sm text-slate-500">
              <RefreshCw className="h-5 w-5 animate-spin text-blue-600" />
              Loading tracking timeline...
            </div>
          ) : detailError ? (
            <div className="flex min-h-[360px] flex-col items-center justify-center gap-3 text-center">
              <AlertCircle className="h-6 w-6 text-rose-600" />
              <p className="text-sm font-medium text-rose-700">{detailError}</p>
            </div>
          ) : activeDelivery ? (
            <div className="space-y-6">
              {/* Top Header + Driver Actions */}
              <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="text-xl font-bold text-slate-900 tabular-nums">
                      {activeDelivery.trackingId}
                    </h3>
                    <StatusBadge status={activeDelivery.status} />
                    <PriorityBadge priority={activeDelivery.priority} />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {activeDelivery.packageDescription} ·{' '}
                    {activeDelivery.packageWeight} kg
                  </p>
                </div>

                {/* Driver Workflow Action Buttons */}
                {isDriver && (
                  <div className="flex flex-wrap items-center gap-2">
                    {activeDelivery.status === 'accepted' && (
                      <button
                        type="button"
                        disabled={isUpdatingStatus}
                        onClick={() =>
                          handleStatusUpdate(activeDelivery._id, 'picked_up')
                        }
                        className="rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 disabled:opacity-60"
                      >
                        {isUpdatingStatus ? 'Updating...' : 'Mark Picked Up'}
                      </button>
                    )}

                    {activeDelivery.status === 'picked_up' && (
                      <button
                        type="button"
                        disabled={isUpdatingStatus}
                        onClick={() =>
                          handleStatusUpdate(activeDelivery._id, 'in_transit')
                        }
                        className="rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 disabled:opacity-60"
                      >
                        {isUpdatingStatus ? 'Updating...' : 'Mark In Transit'}
                      </button>
                    )}

                    {['accepted', 'picked_up', 'in_transit'].includes(
                      activeDelivery.status
                    ) && (
                      <button
                        type="button"
                        disabled={isUpdatingStatus}
                        onClick={() => {
                          setFailError('');
                          setFailTarget(activeDelivery);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-60"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Report Failed
                      </button>
                    )}
                  </div>
                )}
              </div>

              {isDriver && activeDelivery.status === 'in_transit' && (
                <OtpVerificationPanel
                  delivery={activeDelivery}
                  otpState={trackingDetail?.otpState}
                  onOtpStateUpdate={(nextOtpStateOrFn) =>
                    setTrackingDetail((prev) => {
                      if (!prev) return prev;
                      const nextState =
                        typeof nextOtpStateOrFn === 'function'
                          ? nextOtpStateOrFn(prev.otpState)
                          : nextOtpStateOrFn;
                      return { ...prev, otpState: nextState };
                    })
                  }
                  onVerifiedSuccess={async (updatedDetail) => {
                    setTrackingDetail(updatedDetail);
                    setBanner({
                      type: 'success',
                      text: `Delivery ${updatedDetail?.delivery?.trackingId || ''} verified via OTP and marked as delivered.`,
                    });
                    await fetchTrackedList();
                  }}
                />
              )}

              {activeDelivery.status === 'delivered' &&
                activeDelivery.otpVerified && (
                  <div className="flex items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800">
                    <span className="inline-flex items-center gap-2 font-semibold">
                      <ShieldCheck className="h-4 w-4 text-emerald-600" />
                      Delivered & OTP Verified
                    </span>
                    {activeDelivery.otpVerifiedAt && (
                      <span className="text-emerald-700 tabular-nums">
                        {formatDateTime(activeDelivery.otpVerifiedAt)}
                      </span>
                    )}
                  </div>
                )}

              {/* Metadata Grid */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-slate-100 p-3.5 text-xs">
                  <div className="flex items-center gap-1.5 text-slate-500">
                    <User className="h-3.5 w-3.5" />
                    Customer Contact
                  </div>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {activeDelivery.customerName}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 text-slate-600">
                    <Phone className="h-3 w-3 text-slate-400" />
                    {activeDelivery.customerPhone}
                  </p>
                </div>

                <div className="rounded-lg border border-slate-100 p-3.5 text-xs">
                  <div className="flex items-center gap-1.5 text-slate-500">
                    <Truck className="h-3.5 w-3.5" />
                    Assigned Driver
                  </div>
                  {activeDelivery.assignedDriver ? (
                    <>
                      <p className="mt-1 text-sm font-semibold text-slate-900">
                        {activeDelivery.assignedDriver.name}
                      </p>
                      <p className="mt-0.5 text-slate-600">
                        {activeDelivery.assignedDriver.vehicleType} ·{' '}
                        {activeDelivery.assignedDriver.vehicleNumber}
                        {activeDelivery.assignedDriver.phone
                          ? ` · ${activeDelivery.assignedDriver.phone}`
                          : ''}
                      </p>
                    </>
                  ) : (
                    <p className="mt-1 text-slate-500">
                      Not assigned to a driver yet
                    </p>
                  )}
                </div>

                <div className="rounded-lg border border-slate-100 p-3.5 text-xs">
                  <div className="flex items-center gap-1.5 text-slate-500">
                    <MapPin className="h-3.5 w-3.5" />
                    Pickup Address
                  </div>
                  <p className="mt-1 font-medium text-slate-900">
                    {activeDelivery.pickupAddress}
                  </p>
                </div>

                <div className="rounded-lg border border-slate-100 p-3.5 text-xs">
                  <div className="flex items-center gap-1.5 text-slate-500">
                    <MapPin className="h-3.5 w-3.5 text-blue-600" />
                    Delivery Address
                  </div>
                  <p className="mt-1 font-medium text-slate-900">
                    {activeDelivery.deliveryAddress}
                  </p>
                </div>

                <div className="rounded-lg border border-slate-100 p-3.5 text-xs">
                  <div className="flex items-center gap-1.5 text-slate-500">
                    <Calendar className="h-3.5 w-3.5" />
                    Dates
                  </div>
                  <p className="mt-1 text-slate-700">
                    <span className="font-medium">Created:</span>{' '}
                    {formatDateTime(activeDelivery.createdAt)}
                  </p>
                  <p className="mt-0.5 text-slate-700">
                    <span className="font-medium">Expected:</span>{' '}
                    {formatDateTime(activeDelivery.expectedDeliveryAt)}
                  </p>
                </div>

                <div className="rounded-lg border border-slate-100 p-3.5 text-xs">
                  <div className="flex items-center gap-1.5 text-slate-500">
                    <Clock className="h-3.5 w-3.5" />
                    Latest Status Update
                  </div>
                  {latestUpdate ? (
                    <>
                      <p className="mt-1 font-semibold text-slate-900">
                        {latestUpdate.newStatus.replace('_', ' ')} ·{' '}
                        <span className="font-normal text-slate-500">
                          {formatDateTime(latestUpdate.timestamp)}
                        </span>
                      </p>
                      {latestUpdate.note && (
                        <p className="mt-0.5 line-clamp-2 text-slate-600">
                          {latestUpdate.note}
                        </p>
                      )}
                    </>
                  ) : (
                    <p className="mt-1 text-slate-500">
                      Initial pending state (no transitions yet)
                    </p>
                  )}
                </div>
              </div>

              {/* Interactive Route & Driver Location Map */}
              <div className="space-y-2.5">
                <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <MapPin className="h-3.5 w-3.5" />
                  Route & Driver Map (OpenStreetMap)
                </h4>
                <DeliveryMap
                  drivers={
                    activeDelivery.assignedDriver?.currentLocation?.coordinates
                      ? [
                          {
                            id: activeDelivery.assignedDriver.id,
                            name: activeDelivery.assignedDriver.name,
                            vehicleType:
                              activeDelivery.assignedDriver.vehicleType,
                            vehicleNumber:
                              activeDelivery.assignedDriver.vehicleNumber,
                            coordinates:
                              activeDelivery.assignedDriver.currentLocation
                                .coordinates,
                            updatedAt:
                              activeDelivery.assignedDriver.locationUpdatedAt,
                          },
                        ]
                      : []
                  }
                  pickup={
                    activeDelivery.pickupLocation?.coordinates
                      ? {
                          coordinates:
                            activeDelivery.pickupLocation.coordinates,
                          label: 'Pickup Point',
                          address: activeDelivery.pickupAddress,
                        }
                      : null
                  }
                  destination={
                    activeDelivery.deliveryLocation?.coordinates
                      ? {
                          coordinates:
                            activeDelivery.deliveryLocation.coordinates,
                          label: 'Delivery Destination',
                          address: activeDelivery.deliveryAddress,
                        }
                      : null
                  }
                  heightClass="h-64"
                  emptyMessage="No GPS coordinates available for this delivery or assigned driver yet."
                />
              </div>

              {/* Progress Stepper & Chronological Timeline */}
              <TrackingTimeline
                currentStatus={activeDelivery.status}
                timeline={timeline}
              />
            </div>
          ) : null}
        </section>
      </div>
      )}

      <FailDeliveryModal
        delivery={failTarget}
        onClose={() => !isUpdatingStatus && setFailTarget(null)}
        onConfirm={(delivery, reason) =>
          handleStatusUpdate(delivery._id, 'failed', reason)
        }
        isSubmitting={isUpdatingStatus}
        serverError={failError}
      />
    </div>
  );
}

export default DeliveryTrackingPage;
