import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  MapPin,
  Navigation,
  Square,
} from 'lucide-react';
import DeliveryMap from '../tracking/DeliveryMap';
import GpsStatusBadge from '../../components/common/GpsStatusBadge';
import {
  getMyDriverProfile,
  stopMyDriverLocation,
  updateMyDriverLocation,
} from '../../services/driverService';
import { formatDateTime } from '../../utils/deliveryFormatters';

const LOCATION_SYNC_INTERVAL_MS = 15000;

function DriverLocationSharingCard() {
  const [driverProfile, setDriverProfile] = useState(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const [isSharing, setIsSharing] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isStopping, setIsStopping] = useState(false);
  const [accuracyMeters, setAccuracyMeters] = useState(null);
  const [locationError, setLocationError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  const watchIdRef = useRef(null);
  const intervalIdRef = useRef(null);
  const latestCoordsRef = useRef(null);
  const isSharingRef = useRef(false);
  const isMountedRef = useRef(false);
  const sharingSessionRef = useRef(0);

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
    latestCoordsRef.current = null;
    isSharingRef.current = false;
  }, []);

  const persistStopToServer = useCallback(async () => {
    setIsStopping(true);
    try {
      const response = await stopMyDriverLocation();
      if (!isMountedRef.current) return;
      setDriverProfile((prev) => ({
        ...(prev || {}),
        isLocationSharingEnabled: false,
        gpsStatus: response?.data?.gpsStatus || 'stopped',
        currentLocation:
          response?.data?.currentLocation ?? prev?.currentLocation ?? null,
        locationUpdatedAt:
          response?.data?.locationUpdatedAt ?? prev?.locationUpdatedAt ?? null,
      }));
    } catch {
      // Keep UI stopped even if network request fails
    } finally {
      if (isMountedRef.current) {
        setIsStopping(false);
      }
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    let isEffectActive = true;

    getMyDriverProfile()
      .then(async (res) => {
        if (!isEffectActive || !isMountedRef.current || !res?.data?.driver) {
          return;
        }
        const loadedDriver = res.data.driver;

        // Never auto-restore an active GPS sharing session on mount/login/refresh.
        // If DB still shows sharing enabled while no local session was started, reset it to stopped.
        if (loadedDriver.isLocationSharingEnabled && !isSharingRef.current) {
          setDriverProfile({
            ...loadedDriver,
            isLocationSharingEnabled: false,
            gpsStatus: loadedDriver.currentLocation?.coordinates?.length === 2
              ? 'stopped'
              : 'never_shared',
          });
          try {
            const stopRes = await stopMyDriverLocation();
            if (isEffectActive && isMountedRef.current && stopRes?.data) {
              setDriverProfile((prev) => ({
                ...(prev || loadedDriver),
                isLocationSharingEnabled: false,
                gpsStatus: stopRes.data.gpsStatus || 'stopped',
                currentLocation:
                  stopRes.data.currentLocation ?? prev?.currentLocation ?? null,
                locationUpdatedAt:
                  stopRes.data.locationUpdatedAt ?? prev?.locationUpdatedAt ?? null,
              }));
            }
          } catch {
            // Keep UI stopped locally even if sync fails
          }
          return;
        }

        setDriverProfile(loadedDriver);
      })
      .catch(() => {})
      .finally(() => {
        if (isEffectActive && isMountedRef.current) {
          setIsLoadingProfile(false);
        }
      });

    const handlePageHide = () => {
      if (isSharingRef.current) {
        sharingSessionRef.current += 1;
        stopWatchingOnly();
        const apiBase =
          import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
        fetch(`${apiBase}/v1/drivers/me/location/stop`, {
          method: 'PATCH',
          credentials: 'include',
          keepalive: true,
        }).catch(() => {});
      }
    };

    window.addEventListener('pagehide', handlePageHide);

    return () => {
      isEffectActive = false;
      isMountedRef.current = false;
      window.removeEventListener('pagehide', handlePageHide);
      const wasSharing = isSharingRef.current;
      sharingSessionRef.current += 1;
      stopWatchingOnly();
      if (wasSharing) {
        stopMyDriverLocation().catch(() => {});
      }
    };
  }, [stopWatchingOnly]);

  const sendLocationUpdate = useCallback(async (coords, sessionId) => {
    if (
      !coords ||
      !isMountedRef.current ||
      !isSharingRef.current ||
      sharingSessionRef.current !== sessionId
    ) {
      return;
    }
    setIsSyncing(true);
    try {
      const response = await updateMyDriverLocation({
        latitude: coords.latitude,
        longitude: coords.longitude,
      });
      if (
        !isMountedRef.current ||
        !isSharingRef.current ||
        sharingSessionRef.current !== sessionId
      ) {
        return;
      }
      setDriverProfile((prev) => ({
        ...(prev || {}),
        isLocationSharingEnabled: true,
        gpsStatus: response?.data?.gpsStatus || 'live',
        currentLocation: response?.data?.currentLocation || {
          type: 'Point',
          coordinates: [coords.longitude, coords.latitude],
        },
        locationUpdatedAt:
          response?.data?.locationUpdatedAt || new Date().toISOString(),
      }));
      setLocationError('');
      setStatusMessage('Live GPS location synced with dispatch control.');
    } catch (err) {
      if (!isMountedRef.current || sharingSessionRef.current !== sessionId) {
        return;
      }
      setLocationError(
        err?.response?.data?.message ||
          'Failed to sync GPS coordinates with the server.'
      );
    } finally {
      if (isMountedRef.current) {
        setIsSyncing(false);
      }
    }
  }, []);

  const handleGeolocationError = useCallback(
    (err, sessionId) => {
      if (
        !isMountedRef.current ||
        !isSharingRef.current ||
        sharingSessionRef.current !== sessionId
      ) {
        return;
      }
      if (err?.code === 1) {
        setLocationError(
          'Location permission denied. Enable browser location access for LogisticsFlow to share your GPS position.'
        );
        sharingSessionRef.current += 1;
        stopWatchingOnly();
        setIsSharing(false);
        persistStopToServer();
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
    [stopWatchingOnly, persistStopToServer]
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

    stopWatchingOnly();
    sharingSessionRef.current += 1;
    const sessionId = sharingSessionRef.current;

    isSharingRef.current = true;
    setIsSharing(true);
    setStatusMessage('Requesting GPS fix from your device...');

    navigator.geolocation.getCurrentPosition(
      (position) => {
        if (
          !isMountedRef.current ||
          !isSharingRef.current ||
          sharingSessionRef.current !== sessionId
        ) {
          return;
        }

        const coords = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        };
        latestCoordsRef.current = coords;
        setAccuracyMeters(Math.round(position.coords.accuracy || 0));
        sendLocationUpdate(coords, sessionId);

        if (watchIdRef.current !== null) {
          navigator.geolocation.clearWatch(watchIdRef.current);
        }
        watchIdRef.current = navigator.geolocation.watchPosition(
          (nextPos) => {
            if (
              !isMountedRef.current ||
              !isSharingRef.current ||
              sharingSessionRef.current !== sessionId
            ) {
              return;
            }
            latestCoordsRef.current = {
              latitude: nextPos.coords.latitude,
              longitude: nextPos.coords.longitude,
            };
            setAccuracyMeters(Math.round(nextPos.coords.accuracy || 0));
            setLocationError('');
          },
          (err) => handleGeolocationError(err, sessionId),
          {
            enableHighAccuracy: true,
            maximumAge: 10000,
            timeout: 15000,
          }
        );

        if (intervalIdRef.current !== null) {
          clearInterval(intervalIdRef.current);
        }
        intervalIdRef.current = setInterval(() => {
          if (
            !isMountedRef.current ||
            !isSharingRef.current ||
            sharingSessionRef.current !== sessionId
          ) {
            return;
          }
          if (latestCoordsRef.current) {
            sendLocationUpdate(latestCoordsRef.current, sessionId);
          }
        }, LOCATION_SYNC_INTERVAL_MS);
      },
      (err) => handleGeolocationError(err, sessionId),
      {
        enableHighAccuracy: true,
        maximumAge: 5000,
        timeout: 15000,
      }
    );
  };

  const handleStopSharing = async () => {
    sharingSessionRef.current += 1;
    stopWatchingOnly();
    setIsSharing(false);
    await persistStopToServer();
    if (isMountedRef.current) {
      setStatusMessage(
        'Location sharing stopped. Your last known coordinates remain saved for reference.'
      );
    }
  };

  const coords = driverProfile?.currentLocation?.coordinates;
  const effectiveGpsStatus = isSharing
    ? 'live'
    : driverProfile?.gpsStatus === 'live'
      ? coords?.length === 2
        ? 'stopped'
        : 'never_shared'
      : driverProfile?.gpsStatus || (coords?.length === 2 ? 'stopped' : 'never_shared');

  const driverMapList =
    Array.isArray(coords) && coords.length === 2
      ? [
          {
            id: driverProfile._id || 'me',
            name: driverProfile.name || 'My Location',
            vehicleType: driverProfile.vehicleType,
            vehicleNumber: driverProfile.vehicleNumber,
            availability: driverProfile.availability,
            gpsStatus: effectiveGpsStatus,
            isLocationSharingEnabled: isSharing,
            coordinates: coords,
            updatedAt: driverProfile.locationUpdatedAt,
          },
        ]
      : [];

  return (
    <section
      aria-label="Live GPS location sharing"
      className="lf-surface-hover rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="flex flex-col gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold text-slate-900">
              Live GPS Location Sharing
            </h3>
            <GpsStatusBadge gpsStatus={effectiveGpsStatus} />
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Share your real device GPS position periodically (every 15s) independently of your driver availability.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isSharing ? (
            <button
              type="button"
              disabled={isStopping}
              onClick={handleStartSharing}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-blue-700 disabled:opacity-50"
            >
              <Navigation className="h-3.5 w-3.5" />
              Start Sharing Location
            </button>
          ) : (
            <button
              type="button"
              disabled={isStopping}
              onClick={handleStopSharing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-4 py-2 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-50 disabled:opacity-50"
            >
              <Square className="h-3.5 w-3.5" />
              {isStopping ? 'Stopping...' : 'Stop Sharing Location'}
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
              {isSharing
                ? 'Live Coordinates'
                : 'Last Known Coordinates'}
            </div>
            {isLoadingProfile ? (
              <p className="mt-1.5 text-slate-500">Loading GPS status...</p>
            ) : Array.isArray(coords) && coords.length === 2 ? (
              <>
                <p className="mt-1.5 font-semibold text-slate-900 tabular-nums">
                  {coords[1].toFixed(6)}, {coords[0].toFixed(6)}
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Last update: {formatDateTime(driverProfile?.locationUpdatedAt)}
                </p>
                {accuracyMeters !== null && isSharing && (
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
