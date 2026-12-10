import { SystemSettings, User } from '../models/index.js';
import { ALLOWED_DATE_FORMATS } from '../models/SystemSettings.js';
import ApiError from '../utils/ApiError.js';
import {
  comparePassword,
  hashPassword,
  normalizeUserPreferences,
  sanitizeUser,
} from '../utils/authUtils.js';

const EMAIL_REGEX = /^\S+@\S+\.\S+$/;
const PHONE_REGEX = /^[+]?[\d\s()-]{7,20}$/;

const NOTIFICATION_PREF_KEYS = [
  'newAssignments',
  'assignmentResponses',
  'deliveryStatusUpdates',
  'failedDeliveries',
  'successfulDeliveries',
  'returnedDeliveries',
];

const DEFAULT_GENERAL_SETTINGS = {
  appName: 'LogisticsFlow',
  companyName: 'LogisticsFlow Enterprise',
  timezone: 'Asia/Kolkata',
  dateFormat: 'MMM D, YYYY',
};

const formatGeneralSettings = (doc) => ({
  appName: doc?.appName || DEFAULT_GENERAL_SETTINGS.appName,
  companyName: doc?.companyName || DEFAULT_GENERAL_SETTINGS.companyName,
  timezone: doc?.timezone || DEFAULT_GENERAL_SETTINGS.timezone,
  dateFormat: doc?.dateFormat || DEFAULT_GENERAL_SETTINGS.dateFormat,
  updatedAt: doc?.updatedAt || null,
});

const validateTimezone = (timezone) => {
  if (typeof timezone !== 'string' || !timezone.trim()) {
    throw new ApiError(400, 'Timezone is required.');
  }
  const cleanTimezone = timezone.trim();
  try {
    Intl.DateTimeFormat(undefined, { timeZone: cleanTimezone });
  } catch {
    throw new ApiError(400, 'Please provide a valid IANA timezone (e.g. Asia/Kolkata, UTC, America/New_York).');
  }
  return cleanTimezone;
};

export const getGeneralSettings = async () => {
  const existing = await SystemSettings.findOne({ key: 'default' }).lean();
  return formatGeneralSettings(existing);
};

export const getSettingsForUser = async (userId) => {
  const [generalDoc, user] = await Promise.all([
    SystemSettings.findOne({ key: 'default' }).lean(),
    User.findById(userId).select('-passwordHash').lean(),
  ]);

  if (!user) {
    throw new ApiError(404, 'Authenticated user account not found.');
  }

  const preferences = normalizeUserPreferences(user.preferences);

  return {
    general: formatGeneralSettings(generalDoc),
    appearance: preferences.appearance,
    notifications: preferences.notifications,
    profile: sanitizeUser(user),
  };
};

export const updateGeneralSettings = async (adminUserId, payload = {}) => {
  const { appName, companyName, timezone, dateFormat } = payload;

  if (typeof appName !== 'string' || !appName.trim()) {
    throw new ApiError(400, 'Application name is required.');
  }
  const cleanAppName = appName.trim();
  if (cleanAppName.length < 2 || cleanAppName.length > 80) {
    throw new ApiError(400, 'Application name must be between 2 and 80 characters.');
  }

  if (typeof companyName !== 'string' || !companyName.trim()) {
    throw new ApiError(400, 'Company name is required.');
  }
  const cleanCompanyName = companyName.trim();
  if (cleanCompanyName.length < 2 || cleanCompanyName.length > 120) {
    throw new ApiError(400, 'Company name must be between 2 and 120 characters.');
  }

  const validTimezone = validateTimezone(timezone);

  if (
    typeof dateFormat !== 'string' ||
    !ALLOWED_DATE_FORMATS.includes(dateFormat.trim())
  ) {
    throw new ApiError(
      400,
      `Date format must be one of: ${ALLOWED_DATE_FORMATS.join(', ')}.`
    );
  }

  const updated = await SystemSettings.findOneAndUpdate(
    { key: 'default' },
    {
      $set: {
        appName: cleanAppName,
        companyName: cleanCompanyName,
        timezone: validTimezone,
        dateFormat: dateFormat.trim(),
        updatedBy: adminUserId,
      },
      $setOnInsert: { key: 'default' },
    },
    { upsert: true, new: true, runValidators: true }
  ).lean();

  return formatGeneralSettings(updated);
};

export const updateUserAppearance = async (userId, payload = {}) => {
  const updates = {};

  if (payload.theme !== undefined) {
    if (payload.theme !== 'light' && payload.theme !== 'dark') {
      throw new ApiError(400, 'Theme must be either light or dark.');
    }
    updates['preferences.appearance.theme'] = payload.theme;
  }

  if (payload.sidebarCollapsed !== undefined) {
    if (typeof payload.sidebarCollapsed !== 'boolean') {
      throw new ApiError(400, 'sidebarCollapsed must be a boolean value.');
    }
    updates['preferences.appearance.sidebarCollapsed'] = payload.sidebarCollapsed;
  }

  if (Object.keys(updates).length === 0) {
    throw new ApiError(400, 'No valid appearance preferences were provided.');
  }

  const updatedUser = await User.findByIdAndUpdate(
    userId,
    { $set: updates },
    { new: true, runValidators: true }
  ).select('-passwordHash');

  if (!updatedUser) {
    throw new ApiError(404, 'User account not found.');
  }

  const safeUser = sanitizeUser(updatedUser);
  return {
    appearance: safeUser.preferences.appearance,
    user: safeUser,
  };
};

export const updateUserNotifications = async (userId, payload = {}) => {
  const updates = {};

  for (const key of NOTIFICATION_PREF_KEYS) {
    if (payload[key] !== undefined) {
      if (typeof payload[key] !== 'boolean') {
        throw new ApiError(400, `Notification preference "${key}" must be a boolean.`);
      }
      updates[`preferences.notifications.${key}`] = payload[key];
    }
  }

  if (Object.keys(updates).length === 0) {
    throw new ApiError(400, 'No valid notification preferences were provided.');
  }

  const updatedUser = await User.findByIdAndUpdate(
    userId,
    { $set: updates },
    { new: true, runValidators: true }
  ).select('-passwordHash');

  if (!updatedUser) {
    throw new ApiError(404, 'User account not found.');
  }

  const safeUser = sanitizeUser(updatedUser);
  return {
    notifications: safeUser.preferences.notifications,
    user: safeUser,
  };
};

export const updateUserProfile = async (userId, payload = {}) => {
  const user = await User.findById(userId).select('-passwordHash');
  if (!user) {
    throw new ApiError(404, 'User account not found.');
  }

  const { name, email, phone } = payload;

  if (name !== undefined) {
    if (typeof name !== 'string' || !name.trim()) {
      throw new ApiError(400, 'Full name is required.');
    }
    const cleanName = name.trim();
    if (cleanName.length < 2 || cleanName.length > 100) {
      throw new ApiError(400, 'Full name must be between 2 and 100 characters.');
    }
    user.name = cleanName;
  }

  if (email !== undefined) {
    if (typeof email !== 'string' || !email.trim()) {
      throw new ApiError(400, 'Email address is required.');
    }
    const cleanEmail = email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(cleanEmail)) {
      throw new ApiError(400, 'Please provide a valid email address.');
    }
    if (cleanEmail !== user.email) {
      const emailConflict = await User.exists({
        email: cleanEmail,
        _id: { $ne: user._id },
      });
      if (emailConflict) {
        throw new ApiError(409, 'Another account is already using that email address.');
      }
      user.email = cleanEmail;
    }
  }

  if (phone !== undefined) {
    if (typeof phone !== 'string' || !phone.trim()) {
      throw new ApiError(400, 'Phone number is required.');
    }
    const cleanPhone = phone.trim();
    const digits = cleanPhone.replace(/\D/g, '').length;
    if (!PHONE_REGEX.test(cleanPhone) || digits < 7 || digits > 15) {
      throw new ApiError(
        400,
        'Phone number must be valid and contain 7 to 15 digits.'
      );
    }
    user.phone = cleanPhone;
  }

  await user.save();

  const safeUser = sanitizeUser(user);
  return {
    profile: safeUser,
    user: safeUser,
  };
};

export const changeUserPassword = async (userId, payload = {}) => {
  const { currentPassword, newPassword, confirmPassword } = payload;

  if (typeof currentPassword !== 'string' || !currentPassword) {
    throw new ApiError(400, 'Current password is required.');
  }
  if (typeof newPassword !== 'string' || !newPassword) {
    throw new ApiError(400, 'New password is required.');
  }
  if (newPassword.length < 8 || newPassword.length > 128) {
    throw new ApiError(400, 'New password must be between 8 and 128 characters.');
  }
  if (confirmPassword !== undefined && confirmPassword !== newPassword) {
    throw new ApiError(400, 'New password and confirmation password do not match.');
  }

  const user = await User.findById(userId).select('+passwordHash');
  if (!user) {
    throw new ApiError(404, 'User account not found.');
  }

  const isCurrentValid = await comparePassword(currentPassword, user.passwordHash);
  if (!isCurrentValid) {
    throw new ApiError(400, 'Current password is incorrect.');
  }

  if (currentPassword === newPassword) {
    throw new ApiError(
      400,
      'New password must be different from your current password.'
    );
  }

  user.passwordHash = await hashPassword(newPassword);
  await user.save();

  return { changed: true };
};
