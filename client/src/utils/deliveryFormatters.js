export const DELIVERY_STATUS_OPTIONS = [
  { value: 'pending', label: 'Pending' },
  { value: 'assigned', label: 'Assigned' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'picked_up', label: 'Picked Up' },
  { value: 'in_transit', label: 'In Transit' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'failed', label: 'Failed' },
  { value: 'returned', label: 'Returned' },
  { value: 'cancelled', label: 'Cancelled' },
];

export const DELIVERY_PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'normal', label: 'Normal' },
  { value: 'high', label: 'High' },
  { value: 'urgent', label: 'Urgent' },
];

export const TERMINAL_DELIVERY_STATUSES = ['delivered', 'returned', 'cancelled'];

let activeDateDisplayConfig = {
  timezone: undefined,
  dateFormat: 'MMM D, YYYY',
};

export const setDateDisplayConfig = ({ timezone, dateFormat } = {}) => {
  activeDateDisplayConfig = {
    timezone: timezone || undefined,
    dateFormat: dateFormat || 'MMM D, YYYY',
  };
};

export const formatDateTime = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';

  const { timezone, dateFormat } = activeDateDisplayConfig;

  try {
    if (dateFormat === 'DD/MM/YYYY' || dateFormat === 'MM/DD/YYYY') {
      const locale = dateFormat === 'DD/MM/YYYY' ? 'en-GB' : 'en-US';
      return date.toLocaleString(locale, {
        ...(timezone ? { timeZone: timezone } : {}),
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    }

    if (dateFormat === 'YYYY-MM-DD') {
      const parts = new Intl.DateTimeFormat('en-CA', {
        ...(timezone ? { timeZone: timezone } : {}),
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).formatToParts(date);
      const getPart = (type) => parts.find((p) => p.type === type)?.value || '';
      return `${getPart('year')}-${getPart('month')}-${getPart('day')} ${getPart('hour')}:${getPart('minute')}`;
    }

    return date.toLocaleString('en-US', {
      ...(timezone ? { timeZone: timezone } : {}),
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return date.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
};

export const toDateTimeLocalInput = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (num) => String(num).padStart(2, '0');
  const year = date.getFullYear();
  const month = pad(date.getMonth() + 1);
  const day = pad(date.getDate());
  const hours = pad(date.getHours());
  const minutes = pad(date.getMinutes());
  return `${year}-${month}-${day}T${hours}:${minutes}`;
};
