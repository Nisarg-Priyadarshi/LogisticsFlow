export const USER_ROLES = ['admin', 'manager', 'driver'];

export const DRIVER_AVAILABILITIES = ['available', 'busy', 'unavailable'];

export const DELIVERY_PRIORITIES = ['low', 'normal', 'high', 'urgent'];

export const DELIVERY_STATUSES = [
  'pending',
  'assigned',
  'accepted',
  'picked_up',
  'in_transit',
  'delivered',
  'failed',
  'returned',
  'cancelled',
];

export const ASSIGNMENT_STATUSES = [
  'assigned',
  'accepted',
  'declined',
  'completed',
  'cancelled',
];

export const NOTIFICATION_TYPES = [
  'assignment_assigned',
  'assignment_accepted',
  'assignment_declined',
  'delivery_status_updated',
  'delivery_failed',
  'delivery_completed',
  'delivery_returned',
  'delivery_reassigned',
];
