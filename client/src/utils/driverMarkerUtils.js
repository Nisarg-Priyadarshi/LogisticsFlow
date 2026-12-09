const DRIVER_MARKER_PALETTE = [
  '#2563eb', // blue
  '#4f46e5', // indigo
  '#0d9488', // teal
  '#0891b2', // cyan
  '#7c3aed', // violet
  '#0284c7', // sky
];

export const GPS_STATUS_META = {
  live: {
    label: 'Live Sharing',
    badgeClasses: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    dotClasses: 'bg-emerald-500',
  },
  stopped: {
    label: 'Location Sharing Stopped',
    badgeClasses: 'bg-slate-100 text-slate-700 ring-slate-500/20',
    dotClasses: 'bg-slate-400',
  },
  stale: {
    label: 'Signal Stale',
    badgeClasses: 'bg-amber-50 text-amber-700 ring-amber-600/20',
    dotClasses: 'bg-amber-500',
  },
  never_shared: {
    label: 'GPS Disabled',
    badgeClasses: 'bg-slate-100 text-slate-500 ring-slate-400/20',
    dotClasses: 'bg-slate-300',
  },
};

export const getDriverInitials = (name = '') => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'DR';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

export const getDriverColor = (driverId = '', index = 0) => {
  const str = String(driverId || '');
  if (!str) {
    return DRIVER_MARKER_PALETTE[index % DRIVER_MARKER_PALETTE.length];
  }
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return DRIVER_MARKER_PALETTE[(hash + index) % DRIVER_MARKER_PALETTE.length];
};
