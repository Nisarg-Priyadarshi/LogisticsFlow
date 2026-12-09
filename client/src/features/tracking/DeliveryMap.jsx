import { useEffect, useMemo } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import { MapPin } from 'lucide-react';
import { formatDateTime } from '../../utils/deliveryFormatters';
import {
  getDriverColor,
  getDriverInitials,
  GPS_STATUS_META,
} from '../../utils/driverMarkerUtils';

const toLatLng = (coords) => {
  if (!Array.isArray(coords) || coords.length !== 2) return null;
  const [lng, lat] = coords;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return [lat, lng];
};

const createStaticPinIcon = ({ bg, label }) =>
  L.divIcon({
    className: 'logisticsflow-map-marker',
    html: `<div style="display:flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:9999px;background:${bg};border:2.5px solid #ffffff;color:#ffffff;font-weight:700;font-size:11px;box-shadow:0 2px 8px rgba(15,23,42,0.28);">${label}</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -14],
  });

const createDriverMarkerIcon = ({
  initials,
  color,
  gpsStatus,
  isSelected,
}) => {
  const size = isSelected ? 36 : 32;
  const half = size / 2;
  const isLive = gpsStatus === 'live';
  const isStale = gpsStatus === 'stale';

  const bg = isLive ? color : isStale ? '#78716c' : '#64748b';
  const borderStyle = isLive
    ? '2.5px solid #ffffff'
    : '2.5px dashed #e2e8f0';
  const shadow = isSelected
    ? '0 0 0 4px rgba(37,99,235,0.35), 0 4px 12px rgba(15,23,42,0.35)'
    : '0 2px 8px rgba(15,23,42,0.28)';

  const statusDotColor = isLive
    ? '#10b981'
    : isStale
    ? '#f59e0b'
    : '#94a3b8';

  return L.divIcon({
    className: 'logisticsflow-driver-marker',
    html: `
      <div style="position:relative;display:flex;align-items:center;justify-content:center;width:${size}px;height:${size}px;border-radius:9999px;background:${bg};border:${borderStyle};color:#ffffff;font-weight:700;font-size:11px;letter-spacing:0.02em;box-shadow:${shadow};opacity:${
      isLive ? '1' : '0.88'
    };">
        ${initials}
        <span style="position:absolute;top:-2px;right:-2px;width:10px;height:10px;border-radius:9999px;background:${statusDotColor};border:2px solid #ffffff;"></span>
      </div>
    `,
    iconSize: [size, size],
    iconAnchor: [half, half],
    popupAnchor: [0, -half],
  });
};

const PICKUP_ICON = createStaticPinIcon({
  bg: '#059669',
  label: 'P',
});

const DESTINATION_ICON = createStaticPinIcon({
  bg: '#e11d48',
  label: 'X',
});

function MapViewportController({ points, focusPoint }) {
  const map = useMap();

  useEffect(() => {
    const container = map.getContainer();
    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 120);

    let resizeTimer;
    let observer;
    if (typeof ResizeObserver !== 'undefined' && container) {
      observer = new ResizeObserver(() => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
          map.invalidateSize({ pan: false });
        }, 220);
      });
      observer.observe(container);
    }

    return () => {
      clearTimeout(timer);
      clearTimeout(resizeTimer);
      observer?.disconnect();
    };
  }, [map]);

  useEffect(() => {
    if (focusPoint) {
      map.setView(focusPoint, 14, { animate: false });
      return;
    }

    if (points.length === 1) {
      map.setView(points[0], 14, { animate: false });
      return;
    }

    if (points.length > 1) {
      const bounds = L.latLngBounds(points);
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 15, animate: false });
    }
  }, [map, points, focusPoint]);

  return null;
}

function DeliveryMap({
  drivers = [],
  pickup = null,
  destination = null,
  selectedDriverId = '',
  onSelectDriver = null,
  heightClass = 'h-72',
  emptyMessage = 'No GPS coordinates are available yet for this view.',
}) {
  const driverMarkers = useMemo(
    () =>
      drivers
        .map((drv, idx) => {
          const position = toLatLng(drv.coordinates);
          if (!position) return null;
          const gpsStatus =
            drv.gpsStatus ||
            (drv.isLocationSharingEnabled ? 'live' : 'stopped');
          const initials = getDriverInitials(drv.name);
          const color = getDriverColor(drv.id, idx);
          return {
            ...drv,
            position,
            gpsStatus,
            initials,
            color,
          };
        })
        .filter(Boolean),
    [drivers]
  );

  const pickupPos = useMemo(
    () => (pickup ? toLatLng(pickup.coordinates) : null),
    [pickup]
  );
  const destinationPos = useMemo(
    () => (destination ? toLatLng(destination.coordinates) : null),
    [destination]
  );

  const allPoints = useMemo(() => {
    const pts = driverMarkers.map((d) => d.position);
    if (pickupPos) pts.push(pickupPos);
    if (destinationPos) pts.push(destinationPos);
    return pts;
  }, [driverMarkers, pickupPos, destinationPos]);

  const focusedDriverPos = useMemo(() => {
    if (!selectedDriverId) return null;
    const found = driverMarkers.find((d) => d.id === selectedDriverId);
    return found ? found.position : null;
  }, [driverMarkers, selectedDriverId]);

  const hasLiveDrivers = driverMarkers.some((d) => d.gpsStatus === 'live');
  const hasStoppedOrStaleDrivers = driverMarkers.some(
    (d) => d.gpsStatus === 'stopped' || d.gpsStatus === 'stale'
  );

  if (allPoints.length === 0) {
    return (
      <div
        className={`flex ${heightClass} flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 text-center`}
      >
        <MapPin className="h-6 w-6 text-slate-400" />
        <p className="max-w-sm text-xs font-medium text-slate-600">
          {emptyMessage}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      <div
        className={`relative z-0 w-full overflow-hidden rounded-xl border border-slate-200 ${heightClass}`}
      >
        <MapContainer
          center={allPoints[0]}
          zoom={13}
          scrollWheelZoom
          className="h-full w-full"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <MapViewportController
            points={allPoints}
            focusPoint={focusedDriverPos}
          />

          {driverMarkers.map((drv) => {
            const isSelected = drv.id === selectedDriverId;
            const gpsMeta =
              GPS_STATUS_META[drv.gpsStatus] || GPS_STATUS_META.stopped;

            return (
              <Marker
                key={drv.id}
                position={drv.position}
                zIndexOffset={isSelected ? 600 : drv.gpsStatus === 'live' ? 200 : 0}
                icon={createDriverMarkerIcon({
                  initials: drv.initials,
                  color: drv.color,
                  gpsStatus: drv.gpsStatus,
                  isSelected,
                })}
                eventHandlers={
                  onSelectDriver
                    ? {
                        click: () => onSelectDriver(drv.id),
                      }
                    : undefined
                }
              >
                <Popup>
                  <div className="min-w-[180px] space-y-1.5 text-xs">
                    <p className="text-sm font-semibold text-slate-900">
                      {drv.name}
                    </p>
                    {drv.vehicleNumber && (
                      <p className="text-slate-600">
                        <span className="font-medium text-slate-700">
                          Vehicle:
                        </span>{' '}
                        {drv.vehicleType ? `${drv.vehicleType} · ` : ''}
                        {drv.vehicleNumber}
                      </p>
                    )}
                    {drv.availability && (
                      <p className="capitalize text-slate-600">
                        <span className="font-medium text-slate-700">
                          Availability:
                        </span>{' '}
                        {drv.availability}
                      </p>
                    )}
                    <p className="text-slate-600">
                      <span className="font-medium text-slate-700">
                        GPS Status:
                      </span>{' '}
                      <span
                        style={{
                          color:
                            drv.gpsStatus === 'live'
                              ? '#059669'
                              : drv.gpsStatus === 'stale'
                              ? '#d97706'
                              : '#64748b',
                          fontWeight: 600,
                        }}
                      >
                        {gpsMeta.label}
                      </span>
                    </p>
                    {drv.updatedAt && (
                      <p className="text-[11px] text-slate-500">
                        Last update: {formatDateTime(drv.updatedAt)}
                      </p>
                    )}
                  </div>
                </Popup>
              </Marker>
            );
          })}

          {pickupPos && (
            <Marker position={pickupPos} icon={PICKUP_ICON}>
              <Popup>
                <div className="space-y-1 text-xs">
                  <p className="font-semibold text-emerald-700">
                    {pickup.label || 'Pickup Point'}
                  </p>
                  {pickup.address && (
                    <p className="text-slate-600">{pickup.address}</p>
                  )}
                </div>
              </Popup>
            </Marker>
          )}

          {destinationPos && (
            <Marker position={destinationPos} icon={DESTINATION_ICON}>
              <Popup>
                <div className="space-y-1 text-xs">
                  <p className="font-semibold text-rose-700">
                    {destination.label || 'Delivery Destination'}
                  </p>
                  {destination.address && (
                    <p className="text-slate-600">{destination.address}</p>
                  )}
                </div>
              </Popup>
            </Marker>
          )}
        </MapContainer>
      </div>

      {/* Updated Map Marker Legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-slate-600">
        {(hasLiveDrivers || driverMarkers.length === 0) && (
          <span className="inline-flex items-center gap-1.5">
            <span className="relative inline-flex h-4 w-4 items-center justify-center rounded-full bg-blue-600 text-[8px] font-bold text-white">
              AB
              <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full border border-white bg-emerald-500" />
            </span>
            Live Sharing Driver (Initials)
          </span>
        )}
        {hasStoppedOrStaleDrivers && (
          <span className="inline-flex items-center gap-1.5">
            <span className="relative inline-flex h-4 w-4 items-center justify-center rounded-full border border-dashed border-slate-200 bg-slate-500 text-[8px] font-bold text-white">
              AB
              <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full border border-white bg-amber-400" />
            </span>
            Stopped / Stale Location
          </span>
        )}
        {pickupPos && (
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-emerald-600 text-[9px] font-bold text-white">
              P
            </span>
            Pickup Point
          </span>
        )}
        {destinationPos && (
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-rose-600 text-[9px] font-bold text-white">
              X
            </span>
            Delivery Destination
          </span>
        )}
      </div>
    </div>
  );
}

export default DeliveryMap;
