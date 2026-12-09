import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  MapPin,
  Package,
  RefreshCw,
  Truck,
} from 'lucide-react';
import AvailabilityBadge from '../../components/common/AvailabilityBadge';
import GpsStatusBadge from '../../components/common/GpsStatusBadge';
import StatusBadge from '../../components/common/StatusBadge';
import DeliveryMap from './DeliveryMap';
import { getDriverLocations } from '../../services/driverService';
import { formatDateTime } from '../../utils/deliveryFormatters';
import {
  getDriverColor,
  getDriverInitials,
} from '../../utils/driverMarkerUtils';

function FleetMapPanel() {
  const [drivers, setDrivers] = useState([]);
  const [staleThresholdMinutes, setStaleThresholdMinutes] = useState(5);
  const [selectedDriverId, setSelectedDriverId] = useState('');
  const [selectedDeliveryId, setSelectedDeliveryId] = useState('');
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchLocations = useCallback(async (silent = false) => {
    if (!silent) setIsLoading(true);
    setError('');
    try {
      const res = await getDriverLocations();
      const list = res?.data?.drivers || [];
      setDrivers(list);
      if (res?.data?.staleThresholdMinutes) {
        setStaleThresholdMinutes(res.data.staleThresholdMinutes);
      }
      setSelectedDriverId((prev) => {
        if (prev && list.some((d) => d._id === prev)) return prev;
        const firstLive = list.find((d) => d.gpsStatus === 'live');
        const firstWithLoc = list.find((d) => d.currentLocation?.coordinates);
        return firstLive?._id || firstWithLoc?._id || list[0]?._id || '';
      });
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          'Failed to load driver fleet locations.'
      );
    } finally {
      if (!silent) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLocations(false);
  }, [fetchLocations]);

  useEffect(() => {
    if (!autoRefresh) return undefined;
    const timer = setInterval(() => {
      fetchLocations(true);
    }, 20000);
    return () => clearInterval(timer);
  }, [autoRefresh, fetchLocations]);

  const selectedDriver =
    drivers.find((d) => d._id === selectedDriverId) || null;

  useEffect(() => {
    if (!selectedDriver) {
      setSelectedDeliveryId('');
      return;
    }
    const activeDels = selectedDriver.activeDeliveries || [];
    setSelectedDeliveryId((prev) => {
      if (prev && activeDels.some((d) => d._id === prev)) return prev;
      return activeDels[0]?._id || '';
    });
  }, [selectedDriver]);

  const selectedDelivery =
    selectedDriver?.activeDeliveries?.find(
      (d) => d._id === selectedDeliveryId
    ) || null;

  const liveSharingCount = drivers.filter(
    (d) => d.gpsStatus === 'live'
  ).length;
  const stoppedOrStaleCount = drivers.filter(
    (d) => d.gpsStatus === 'stopped' || d.gpsStatus === 'stale'
  ).length;

  const mapDrivers = drivers
    .filter((d) => d.currentLocation?.coordinates?.length === 2)
    .map((d) => ({
      id: d._id,
      name: d.name,
      vehicleType: d.vehicleType,
      vehicleNumber: d.vehicleNumber,
      availability: d.availability,
      isLocationSharingEnabled: d.isLocationSharingEnabled,
      gpsStatus: d.gpsStatus,
      coordinates: d.currentLocation.coordinates,
      updatedAt: d.locationUpdatedAt,
    }));

  const pickupMarker = selectedDelivery?.pickupLocation?.coordinates
    ? {
        coordinates: selectedDelivery.pickupLocation.coordinates,
        label: `Pickup (${selectedDelivery.trackingId})`,
        address: selectedDelivery.pickupAddress,
      }
    : null;

  const destinationMarker = selectedDelivery?.deliveryLocation?.coordinates
    ? {
        coordinates: selectedDelivery.deliveryLocation.coordinates,
        label: `Destination (${selectedDelivery.trackingId})`,
        address: selectedDelivery.deliveryAddress,
      }
    : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Fleet GPS Monitoring ({liveSharingCount} live sharing ·{' '}
            {drivers.length} drivers)
          </h3>
          <p className="text-xs text-slate-500">
            Driver availability and GPS sharing status are tracked separately. Locations older than{' '}
            {staleThresholdMinutes} min without updates are flagged as stale
            {stoppedOrStaleCount > 0
              ? ` (${stoppedOrStaleCount} stopped/stale retained for reference)`
              : '.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            Auto-refresh (20s)
          </label>
          <button
            type="button"
            onClick={() => fetchLocations(false)}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`}
            />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Driver Selector List */}
        <section className="lf-surface-hover rounded-xl border border-slate-200 bg-white shadow-xs xl:col-span-4">
          <div className="border-b border-slate-100 px-4 py-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Active Fleet Drivers ({drivers.length})
            </h4>
          </div>

          <div className="max-h-[480px] divide-y divide-slate-100 overflow-y-auto">
            {isLoading ? (
              <div className="flex items-center justify-center gap-2 py-12 text-xs text-slate-500">
                <RefreshCw className="h-4 w-4 animate-spin text-blue-600" />
                Loading fleet locations...
              </div>
            ) : drivers.length === 0 ? (
              <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
                <Truck className="h-6 w-6 text-slate-400" />
                <p className="text-xs font-medium text-slate-600">
                  No active drivers registered yet.
                </p>
              </div>
            ) : (
              drivers.map((drv, idx) => {
                const isSelected = drv._id === selectedDriverId;
                const hasLocation = Boolean(drv.currentLocation?.coordinates);
                const initials = getDriverInitials(drv.name);
                const isLive = drv.gpsStatus === 'live';
                const markerColor = isLive
                  ? getDriverColor(drv._id, idx)
                  : drv.gpsStatus === 'stale'
                  ? '#78716c'
                  : '#64748b';

                return (
                  <button
                    key={drv._id}
                    type="button"
                    onClick={() => setSelectedDriverId(drv._id)}
                    className={`w-full px-4 py-3.5 text-left transition-all duration-150 ${
                      isSelected
                        ? 'bg-blue-50/80 ring-1 ring-inset ring-blue-200'
                        : 'hover:translate-x-0.5 hover:bg-blue-50/40'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white"
                          style={{ backgroundColor: markerColor }}
                        >
                          {initials}
                          {hasLocation && (
                            <span
                              className={`absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white ${
                                isLive
                                  ? 'lf-live-pulse bg-emerald-500'
                                  : drv.gpsStatus === 'stale'
                                  ? 'bg-amber-500'
                                  : 'bg-slate-400'
                              }`}
                            />
                          )}
                        </span>
                        <div>
                          <p className="text-sm font-semibold text-slate-900">
                            {drv.name}
                          </p>
                          <p className="text-xs text-slate-500">
                            {drv.vehicleType} · {drv.vehicleNumber}
                          </p>
                        </div>
                      </div>
                      <AvailabilityBadge availability={drv.availability} />
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                      <GpsStatusBadge gpsStatus={drv.gpsStatus} />
                      <span className="text-[11px] font-medium text-slate-600">
                        {drv.activeDeliveries?.length || 0} active
                      </span>
                    </div>

                    <div className="mt-1.5 flex items-center gap-1 text-[11px] text-slate-500">
                      <MapPin
                        className={`h-3 w-3 ${
                          isLive ? 'text-emerald-600' : 'text-slate-400'
                        }`}
                      />
                      {hasLocation
                        ? `Last GPS: ${formatDateTime(drv.locationUpdatedAt)}`
                        : 'No GPS coordinates reported'}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </section>

        {/* Map + Selected Driver Active Deliveries */}
        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5 xl:col-span-8">
          <DeliveryMap
            drivers={mapDrivers}
            pickup={pickupMarker}
            destination={destinationMarker}
            selectedDriverId={selectedDriverId}
            onSelectDriver={(id) => setSelectedDriverId(id)}
            heightClass="h-80"
            emptyMessage="No driver GPS locations have been reported yet. Drivers can start sharing their location from the Driver Workspace."
          />

          {selectedDriver && (
            <div className="border-t border-slate-100 pt-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <Package className="h-3.5 w-3.5" />
                  Active Deliveries for {selectedDriver.name} (
                  {selectedDriver.activeDeliveries?.length || 0})
                </h4>
                {selectedDriver.currentLocation?.coordinates && (
                  <span className="text-[11px] text-slate-500 tabular-nums">
                    Last GPS:{' '}
                    {selectedDriver.currentLocation.coordinates[1].toFixed(5)},{' '}
                    {selectedDriver.currentLocation.coordinates[0].toFixed(5)}
                  </span>
                )}
              </div>

              {selectedDriver.activeDeliveries?.length > 0 ? (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {selectedDriver.activeDeliveries.map((del) => {
                    const isDelSelected = del._id === selectedDeliveryId;
                    return (
                      <button
                        key={del._id}
                        type="button"
                        onClick={() => setSelectedDeliveryId(del._id)}
                        className={`rounded-lg border p-3 text-left text-xs transition-colors ${
                          isDelSelected
                            ? 'border-blue-300 bg-blue-50/50'
                            : 'border-slate-200 bg-slate-50/50 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-900 tabular-nums">
                            {del.trackingId}
                          </span>
                          <StatusBadge status={del.status} />
                        </div>
                        <p className="mt-1 font-medium text-slate-700">
                          {del.customerName}
                        </p>
                        <p className="mt-0.5 truncate text-slate-500">
                          {del.pickupAddress} → {del.deliveryAddress}
                        </p>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  No active deliveries assigned to {selectedDriver.name}.
                </p>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default FleetMapPanel;
