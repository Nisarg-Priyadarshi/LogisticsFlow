import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  MapPin,
  Navigation,
  Square,
} from 'lucide-react';
import DeliveryMap from '../tracking/DeliveryMap';
import {
  getMyDriverProfile,
  updateMyDriverLocation,
} from '../../services/driverService';
import { formatDateTime } from '../../utils/deliveryFormatters';

const LOCATION_SYNC_INTERVAL_MS = 15000;

function DriverLocationSharingCard() {
  const [driverProfile, setDriverProfile] = useState(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const [isSharing, setIsSharing] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [accuracyMeters, setAccuracyMeters] = useState(null);
  const [locationError, setLocationError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  const watchIdRef = useRef(null);
  const intervalIdRef = useRef(null);
  const latestCoordsRef = useRef(null);
  const lastSyncedAtRef = useRef(0);

  const stopWatchingOnly = useCallback(() => {
    if (
      watchIdRef.current !== null &&
      typeof navigator !== 'undefined' &&
      'geolocation' in navigator
    ) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    if (intervalIdRef.current !== null) {
      clearInterval(intervalIdRef.current);
      intervalIdRef.current = null;
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    getMyDriverProfile()
      .then((res) => {
        if (isMounted && res?.data?.driver) {
          setDriverProfile(res.data.driver);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (isMounted) setIsLoadingProfile(false);
      });

    return () => {
      isMounted = false;
      stopWatchingOnly();
    };
  }, [stopWatchingOnly]);

  const sendLocationUpdate = useCallback(async (coords) => {
    if (!coords) return;
    setIsSyncing(true);
    try {
      const response = await updateMyDriverLocation({
        latitude: coords.latitude,
        longitude: coords.longitude,
      });
      lastSyncedAtRef.current = Date.now();
      setDriverProfile((prev) => ({
        ...(prev || {}),
        currentLocation: response?.data?.currentLocation || {
          type: 'Point',
          coordinates: [coords.longitude, coords.latitude],
        },
        locationUpdatedAt:
          response?.data?.locationUpdatedAt || new Date().toISOString(),
      }));
      setLocationError('');
      setStatusMessage('Location synced with dispatch control.');
    } catch (err) {
      setLocationError(
        err?.response?.data?.message ||
          'Failed to sync GPS coordinates with the server.'
      );
    } finally {
      setIsSyncing(false);
    }
  }, []);

  const handleGeolocationError = useCallback(
    (err) => {
      if (err?.code === 1) {
        setLocationError(
          'Location permission denied. Enable browser location access for LogisticsFlow to share your GPS position.'
        );
        stopWatchingOnly();
        setIsSharing(false);
        return;
      }
      if (err?.code === 2) {
        setLocationError(
          'GPS position is currently unavailable. Check device location services.'
        );
        return;
      }
      if (err?.code === 3) {
        setLocationError(
          'Location request timed out. Retrying on next update...'
        );
        return;
      }
      setLocationError(err?.message || 'Unable to read device GPS location.');
    },
    [stopWatchingOnly]
  );

  const handleStartSharing = () => {
    setLocationError('');
    setStatusMessage('');

    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setLocationError(
        'Your browser does not support the Geolocation API.'
      );
      return;
    }

    setIsSharing(true);
    setStatusMessage('Requesting GPS fix from your device...');

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coords = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        };
        latestCoordsRef.current = coords;
        setAccuracyMeters(Math.round(position.coords.accuracy || 0));
        sendLocationUpdate(coords);

        watchIdRef.current = navigator.geolocation.watchPosition(
          (nextPos) => {
            latestCoordsRef.current = {
              latitude: nextPos.coords.latitude,
              longitude: nextPos.coords.longitude,
            };
            setAccuracyMeters(Math.round(nextPos.coords.accuracy || 0));
            setLocationError('');
          },
          handleGeolocationError,
          {
            enableHighAccuracy: true,
            maximumAge: 10000,
            timeout: 15000,
          }
        );

        intervalIdRef.current = setInterval(() => {
          if (latestCoordsRef.current) {
            sendLocationUpdate(latestCoordsRef.current);
          }
        }, LOCATION_SYNC_INTERVAL_MS);
      },
      handleGeolocationError,
      {
        enableHighAccuracy: true,
        maximumAge: 5000,
        timeout: 15000,
      }
    );
  };

  const handleStopSharing = () => {
    stopWatchingOnly();
    setIsSharing(false);
    setStatusMessage('Location sharing stopped. Latest reported position is retained.');
  };

  const coords = driverProfile?.currentLocation?.coordinates;
  const driverMapList =
    Array.isArray(coords) && coords.length === 2
      ? [
          {
            id: driverProfile._id || 'me',
            name: driverProfile.name || 'My Current Location',
            vehicleType: driverProfile.vehicleType,
            vehicleNumber: driverProfile.vehicleNumber,
            availability: driverProfile.availability,
            coordinates: coords,
            updatedAt: driverProfile.locationUpdatedAt,
          },
        ]
      : [];

  return (
    <section
      aria-label="Live GPS location sharing"
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="flex flex-col gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold text-slate-900">
              Live GPS Location Sharing
            </h3>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
                isSharing
                  ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20'
                  : 'bg-slate-100 text-slate-600 ring-slate-500/20'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isSharing ? 'bg-emerald-500' : 'bg-slate-400'
                }`}
              />
              {isSharing ? 'Sharing Active (15s updates)' : 'Sharing Off'}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Share your real device GPS position periodically so dispatch managers can monitor active routes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isSharing ? (
            <button
              type="button"
              onClick={handleStartSharing}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-blue-700"
            >
              <Navigation className="h-3.5 w-3.5" />
              Start Sharing Location
            </button>
          ) : (
            <button
              type="button"
              onClick={handleStopSharing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-4 py-2 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-50"
            >
              <Square className="h-3.5 w-3.5" />
              Stop Sharing Location
            </button>
          )}
        </div>
      </div>

      {locationError && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{locationError}</span>
        </div>
      )}

      {!locationError && statusMessage && (
        <div
          role="status"
          className="mt-4 flex items-center gap-2 rounded-lg border border-blue-100 bg-blue-50/70 px-3.5 py-2 text-xs font-medium text-blue-800"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-blue-600" />
          <span>
            {statusMessage}
            {isSyncing ? ' (Syncing...)' : ''}
          </span>
        </div>
      )}

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-4">
          <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3.5 text-xs">
            <div className="flex items-center gap-1.5 text-slate-500">
              <MapPin className="h-3.5 w-3.5 text-blue-600" />
              Latest Reported Coordinates
            </div>
            {isLoadingProfile ? (
              <p className="mt-1.5 text-slate-500">Loading GPS status...</p>
            ) : Array.isArray(coords) && coords.length === 2 ? (
              <>
                <p className="mt-1.5 font-semibold text-slate-900 tabular-nums">
                  {coords[1].toFixed(6)}, {coords[0].toFixed(6)}
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Last synced: {formatDateTime(driverProfile?.locationUpdatedAt)}
                </p>
                {accuracyMeters !== null && (
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    GPS accuracy: ±{accuracyMeters} m
                  </p>
                )}
              </>
            ) : (
              <p className="mt-1.5 text-slate-500">
                No GPS location reported yet. Click Start Sharing Location to transmit your coordinates.
              </p>
            )}
          </div>
        </div>

        <div className="lg:col-span-8">
          <DeliveryMap
            drivers={driverMapList}
            heightClass="h-64"
            emptyMessage="Your current location map will appear once GPS sharing starts."
          />
        </div>
      </div>
    </section>
  );
}

export default DriverLocationSharingCard;
