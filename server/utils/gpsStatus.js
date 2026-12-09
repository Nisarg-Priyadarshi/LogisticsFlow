import env from '../config/env.js';

/**
 * Derives a driver's GPS sharing state independently of their dispatch availability.
 * Possible states:
 * - 'live': explicitly sharing and updated within gpsStaleThresholdMs
 * - 'stale': sharing flag enabled, but no update within gpsStaleThresholdMs
 * - 'stopped': explicitly stopped sharing while retaining last known coordinates
 * - 'never_shared': no coordinates have ever been reported
 */
export const computeDriverGpsStatus = (driver, now = new Date()) => {
  const hasCoordinates = Boolean(
    driver?.currentLocation?.coordinates &&
      driver.currentLocation.coordinates.length === 2
  );
  const isEnabled = Boolean(driver?.isLocationSharingEnabled);
  const updatedAt = driver?.locationUpdatedAt
    ? new Date(driver.locationUpdatedAt)
    : null;

  if (!isEnabled) {
    return hasCoordinates ? 'stopped' : 'never_shared';
  }

  if (!hasCoordinates || !updatedAt || Number.isNaN(updatedAt.getTime())) {
    return 'stale';
  }

  const ageMs = now.getTime() - updatedAt.getTime();
  if (ageMs > env.gpsStaleThresholdMs) {
    return 'stale';
  }

  return 'live';
};
