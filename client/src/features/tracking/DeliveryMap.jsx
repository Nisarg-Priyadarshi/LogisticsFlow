import { useEffect, useMemo } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import { MapPin } from 'lucide-react';
import { formatDateTime } from '../../utils/deliveryFormatters';

const toLatLng = (coords) => {
  if (!Array.isArray(coords) || coords.length !== 2) return null;
  const [lng, lat] = coords;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return [lat, lng];
};

const createPinIcon = ({ bg, border, label, ring = '' }) =>
  L.divIcon({
    className: 'logisticsflow-map-marker',
    html: `<div style="display:flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:9999px;background:${bg};border:2.5px solid ${border};color:#fff;font-weight:700;font-size:11px;box-shadow:0 2px 8px rgba(15,23,42,0.28);${ring}">${label}</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -14],
  });

const DRIVER_ICON = createPinIcon({
  bg: '#2563eb',
  border: '#ffffff',
  label: 'D',
});

const SELECTED_DRIVER_ICON = createPinIcon({
  bg: '#1d4ed8',
  border: '#ffffff',
  label: 'D',
  ring: 'outline:3px solid rgba(37,99,235,0.35);',
});

const PICKUP_ICON = createPinIcon({
  bg: '#059669',
  border: '#ffffff',
  label: 'P',
});

const DESTINATION_ICON = createPinIcon({
  bg: '#e11d48',
  border: '#ffffff',
  label: 'X',
});

function MapViewportController({ points, focusPoint }) {
  const map = useMap();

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
        .map((drv) => {
          const position = toLatLng(drv.coordinates);
          if (!position) return null;
          return { ...drv, position };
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

          {driverMarkers.map((drv) => (
            <Marker
              key={drv.id}
              position={drv.position}
              icon={
                drv.id === selectedDriverId ? SELECTED_DRIVER_ICON : DRIVER_ICON
              }
              eventHandlers={
                onSelectDriver
                  ? {
                      click: () => onSelectDriver(drv.id),
                    }
                  : undefined
              }
            >
              <Popup>
                <div className="space-y-1 text-xs">
                  <p className="font-semibold text-slate-900">{drv.name}</p>
                  {drv.vehicleNumber && (
                    <p className="text-slate-600">
                      {drv.vehicleType} · {drv.vehicleNumber}
                    </p>
                  )}
                  {drv.availability && (
                    <p className="capitalize text-slate-500">
                      Status: {drv.availability}
                    </p>
                  )}
                  {drv.updatedAt && (
                    <p className="text-[11px] text-slate-400">
                      Updated: {formatDateTime(drv.updatedAt)}
                    </p>
                  )}
                </div>
              </Popup>
            </Marker>
          ))}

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

      {/* Map Marker Legend */}
      <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-600">
        {driverMarkers.length > 0 && (
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-blue-600 text-[9px] font-bold text-white">
              D
            </span>
            Driver Location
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
