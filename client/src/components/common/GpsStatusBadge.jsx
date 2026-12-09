import { GPS_STATUS_META } from '../../utils/driverMarkerUtils';

function GpsStatusBadge({ gpsStatus = 'never_shared' }) {
  const meta = GPS_STATUS_META[gpsStatus] || GPS_STATUS_META.never_shared;

  const isLive = gpsStatus === 'live';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset transition-colors duration-200 ${meta.badgeClasses}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${meta.dotClasses} ${
          isLive ? 'lf-live-pulse' : ''
        }`}
      />
      {meta.label}
    </span>
  );
}

export default GpsStatusBadge;
