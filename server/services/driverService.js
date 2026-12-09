import { Assignment, Driver, User } from '../models/index.js';
import {
  assertDriverOwnsDriverId,
  getAuthenticatedDriverProfile,
  validateObjectId,
} from './driverAccessService.js';
import ApiError from '../utils/ApiError.js';
import { hashPassword } from '../utils/authUtils.js';
import { DRIVER_AVAILABILITIES } from '../utils/constants.js';
import { computeDriverGpsStatus } from '../utils/gpsStatus.js';
import env from '../config/env.js';

const EMAIL_REGEX = /^\S+@\S+\.\S+$/;
const PHONE_REGEX = /^[+]?[\d\s()-]{7,20}$/;

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const validateName = (name) => {
  if (typeof name !== 'string' || !name.trim()) {
    throw new ApiError(400, 'Driver name is required.');
  }
  const trimmed = name.trim();
  if (trimmed.length < 2 || trimmed.length > 100) {
    throw new ApiError(400, 'Driver name must be between 2 and 100 characters.');
  }
  return trimmed;
};

const validateEmail = (email) => {
  if (typeof email !== 'string' || !email.trim()) {
    throw new ApiError(400, 'Email address is required.');
  }
  const normalized = email.trim().toLowerCase();
  if (!EMAIL_REGEX.test(normalized)) {
    throw new ApiError(400, 'Please provide a valid email address.');
  }
  return normalized;
};

const validatePhone = (phone) => {
  if (typeof phone !== 'string' || !phone.trim()) {
    throw new ApiError(400, 'Phone number is required.');
  }
  const trimmed = phone.trim();
  const digits = trimmed.replace(/\D/g, '').length;
  if (!PHONE_REGEX.test(trimmed) || digits < 7 || digits > 15) {
    throw new ApiError(
      400,
      'Phone number must be valid and contain 7 to 15 digits.'
    );
  }
  return trimmed;
};

const validatePassword = (password) => {
  if (typeof password !== 'string' || password.length < 6) {
    throw new ApiError(400, 'Password must be at least 6 characters long.');
  }
  return password;
};

const validateRequiredUppercase = (value, label, maxLength) => {
  if (typeof value !== 'string' || !value.trim()) {
    throw new ApiError(400, `${label} is required.`);
  }
  const normalized = value.trim().toUpperCase();
  if (normalized.length > maxLength) {
    throw new ApiError(400, `${label} cannot exceed ${maxLength} characters.`);
  }
  return normalized;
};

const validateVehicleType = (value) => {
  if (typeof value !== 'string' || !value.trim()) {
    throw new ApiError(400, 'Vehicle type is required.');
  }
  const trimmed = value.trim();
  if (trimmed.length > 50) {
    throw new ApiError(400, 'Vehicle type cannot exceed 50 characters.');
  }
  return trimmed;
};

const validateAvailability = (value, fallback = 'available') => {
  if (value === undefined || value === null || value === '') {
    return fallback;
  }
  if (!DRIVER_AVAILABILITIES.includes(value)) {
    throw new ApiError(
      400,
      `Availability must be one of: ${DRIVER_AVAILABILITIES.join(', ')}.`
    );
  }
  return value;
};

const formatDriverRecord = (driver, activeAssignmentCount = 0) => {
  const plain =
    typeof driver.toJSON === 'function' ? driver.toJSON() : { ...driver };
  const userObj =
    plain.userId && typeof plain.userId === 'object' ? plain.userId : null;

  return {
    _id: plain._id.toString(),
    userId: userObj?._id ? userObj._id.toString() : plain.userId?.toString(),
    name: userObj?.name || '',
    email: userObj?.email || '',
    phone: userObj?.phone || '',
    role: userObj?.role || 'driver',
    isActive: userObj?.isActive ?? true,
    licenseNumber: plain.licenseNumber,
    vehicleType: plain.vehicleType,
    vehicleNumber: plain.vehicleNumber,
    availability: plain.availability,
    isLocationSharingEnabled: Boolean(plain.isLocationSharingEnabled),
    gpsStatus: computeDriverGpsStatus(plain),
    currentLocation: plain.currentLocation || null,
    locationUpdatedAt: plain.locationUpdatedAt || null,
    activeAssignmentsCount: activeAssignmentCount,
    createdAt: plain.createdAt,
    updatedAt: plain.updatedAt,
  };
};

export const createDriverAccountAndProfile = async (payload) => {
  const name = validateName(payload?.name);
  const email = validateEmail(payload?.email);
  const phone = validatePhone(payload?.phone);
  const password = validatePassword(payload?.password);
  const licenseNumber = validateRequiredUppercase(
    payload?.licenseNumber,
    'License number',
    40
  );
  const vehicleType = validateVehicleType(payload?.vehicleType);
  const vehicleNumber = validateRequiredUppercase(
    payload?.vehicleNumber,
    'Vehicle number',
    30
  );
  const availability = validateAvailability(payload?.availability, 'available');

  const [existingEmail, existingLicense, existingVehicle] = await Promise.all([
    User.exists({ email }),
    Driver.exists({ licenseNumber }),
    Driver.exists({ vehicleNumber }),
  ]);

  if (existingEmail) {
    throw new ApiError(409, 'A user with this email address already exists.');
  }
  if (existingLicense) {
    throw new ApiError(409, 'A driver with this license number already exists.');
  }
  if (existingVehicle) {
    throw new ApiError(409, 'A driver with this vehicle number already exists.');
  }

  const passwordHash = await hashPassword(password);

  const createdUser = await User.create({
    name,
    email,
    passwordHash,
    role: 'driver',
    phone,
    isActive: true,
  });

  try {
    const createdDriver = await Driver.create({
      userId: createdUser._id,
      licenseNumber,
      vehicleType,
      vehicleNumber,
      availability,
    });

    const populated = await Driver.findById(createdDriver._id).populate(
      'userId',
      'name email phone role isActive'
    );
    return formatDriverRecord(populated, 0);
  } catch (error) {
    await User.findByIdAndDelete(createdUser._id).catch(() => {});
    throw error;
  }
};

export const listDriversWithDetails = async (query = {}) => {
  const driverFilter = {};
  if (query.availability && query.availability !== 'all') {
    if (!DRIVER_AVAILABILITIES.includes(query.availability)) {
      throw new ApiError(400, 'Invalid driver availability filter.');
    }
    driverFilter.availability = query.availability;
  }

  const drivers = await Driver.find(driverFilter)
    .populate('userId', 'name email phone role isActive')
    .sort({ createdAt: -1 });

  const driverIds = drivers.map((d) => d._id);
  const activeCountsRaw = driverIds.length
    ? await Assignment.aggregate([
        {
          $match: {
            driverId: { $in: driverIds },
            assignmentStatus: { $in: ['assigned', 'accepted'] },
          },
        },
        { $group: { _id: '$driverId', count: { $sum: 1 } } },
      ])
    : [];

  const activeCountMap = new Map(
    activeCountsRaw.map((item) => [item._id.toString(), item.count])
  );

  let formatted = drivers.map((driver) =>
    formatDriverRecord(driver, activeCountMap.get(driver._id.toString()) || 0)
  );

  const search = typeof query.search === 'string' ? query.search.trim() : '';
  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    formatted = formatted.filter(
      (d) =>
        regex.test(d.name) ||
        regex.test(d.email) ||
        regex.test(d.licenseNumber) ||
        regex.test(d.vehicleNumber) ||
        regex.test(d.vehicleType)
    );
  }

  return formatted;
};

export const getMyDriverProfileDetails = async (userId) => {
  const driver = await getAuthenticatedDriverProfile(userId);
  const populated = await Driver.findById(driver._id).populate(
    'userId',
    'name email phone role isActive'
  );
  const activeCount = await Assignment.countDocuments({
    driverId: driver._id,
    assignmentStatus: { $in: ['assigned', 'accepted'] },
  });
  return formatDriverRecord(populated, activeCount);
};

export const getDriverDetailsById = async (driverId, user) => {
  await assertDriverOwnsDriverId(user, driverId);

  const driver = await Driver.findById(driverId).populate(
    'userId',
    'name email phone role isActive'
  );
  if (!driver) {
    throw new ApiError(404, 'Driver not found.');
  }

  const activeCount = await Assignment.countDocuments({
    driverId: driver._id,
    assignmentStatus: { $in: ['assigned', 'accepted'] },
  });

  return formatDriverRecord(driver, activeCount);
};

export const updateDriverDetails = async (driverId, payload) => {
  validateObjectId(driverId, 'driverId');

  const driver = await Driver.findById(driverId);
  if (!driver) {
    throw new ApiError(404, 'Driver not found.');
  }

  const user = await User.findById(driver.userId);
  if (!user) {
    throw new ApiError(404, 'Associated driver user account not found.');
  }

  if (payload?.name !== undefined) {
    user.name = validateName(payload.name);
  }
  if (payload?.email !== undefined) {
    const nextEmail = validateEmail(payload.email);
    if (nextEmail !== user.email) {
      const duplicateEmail = await User.exists({
        email: nextEmail,
        _id: { $ne: user._id },
      });
      if (duplicateEmail) {
        throw new ApiError(409, 'A user with this email address already exists.');
      }
      user.email = nextEmail;
    }
  }
  if (payload?.phone !== undefined) {
    user.phone = validatePhone(payload.phone);
  }
  if (payload?.isActive !== undefined) {
    user.isActive = Boolean(payload.isActive);
  }

  if (payload?.licenseNumber !== undefined) {
    const nextLicense = validateRequiredUppercase(
      payload.licenseNumber,
      'License number',
      40
    );
    if (nextLicense !== driver.licenseNumber) {
      const duplicateLicense = await Driver.exists({
        licenseNumber: nextLicense,
        _id: { $ne: driver._id },
      });
      if (duplicateLicense) {
        throw new ApiError(
          409,
          'A driver with this license number already exists.'
        );
      }
      driver.licenseNumber = nextLicense;
    }
  }

  if (payload?.vehicleType !== undefined) {
    driver.vehicleType = validateVehicleType(payload.vehicleType);
  }

  if (payload?.vehicleNumber !== undefined) {
    const nextVehicle = validateRequiredUppercase(
      payload.vehicleNumber,
      'Vehicle number',
      30
    );
    if (nextVehicle !== driver.vehicleNumber) {
      const duplicateVehicle = await Driver.exists({
        vehicleNumber: nextVehicle,
        _id: { $ne: driver._id },
      });
      if (duplicateVehicle) {
        throw new ApiError(
          409,
          'A driver with this vehicle number already exists.'
        );
      }
      driver.vehicleNumber = nextVehicle;
    }
  }

  if (payload?.availability !== undefined) {
    driver.availability = validateAvailability(
      payload.availability,
      driver.availability
    );
  }

  await user.save();
  await driver.save();

  const populated = await Driver.findById(driver._id).populate(
    'userId',
    'name email phone role isActive'
  );
  const activeCount = await Assignment.countDocuments({
    driverId: driver._id,
    assignmentStatus: { $in: ['assigned', 'accepted'] },
  });
  return formatDriverRecord(populated, activeCount);
};

export const updateDriverAvailabilityStatus = async (driverId, availability) => {
  validateObjectId(driverId, 'driverId');

  const validAvailability = validateAvailability(availability, '');
  if (!validAvailability) {
    throw new ApiError(400, 'Availability value is required.');
  }

  const driver = await Driver.findByIdAndUpdate(
    driverId,
    { availability: validAvailability },
    { new: true, runValidators: true }
  ).populate('userId', 'name email phone role isActive');

  if (!driver) {
    throw new ApiError(404, 'Driver not found.');
  }

  const activeCount = await Assignment.countDocuments({
    driverId: driver._id,
    assignmentStatus: { $in: ['assigned', 'accepted'] },
  });

  return formatDriverRecord(driver, activeCount);
};

const parseDriverCoordinates = (payload) => {
  let lat;
  let lng;

  if (
    payload?.coordinates &&
    Array.isArray(payload.coordinates) &&
    payload.coordinates.length === 2
  ) {
    [lng, lat] = payload.coordinates;
  } else {
    lat = payload?.latitude;
    lng = payload?.longitude;
  }

  if (
    lat === undefined ||
    lat === null ||
    lat === '' ||
    lng === undefined ||
    lng === null ||
    lng === ''
  ) {
    throw new ApiError(400, 'Both latitude and longitude are required.');
  }

  const parsedLat = Number(lat);
  const parsedLng = Number(lng);

  if (
    !Number.isFinite(parsedLat) ||
    !Number.isFinite(parsedLng) ||
    parsedLat < -90 ||
    parsedLat > 90 ||
    parsedLng < -180 ||
    parsedLng > 180
  ) {
    throw new ApiError(
      400,
      'Coordinates must be valid numbers (latitude -90..90, longitude -180..180).'
    );
  }

  return [parsedLng, parsedLat];
};

export const updateAuthenticatedDriverLocation = async (userId, payload) => {
  const coordinates = parseDriverCoordinates(payload);
  const driver = await getAuthenticatedDriverProfile(userId);

  const now = new Date();
  const updated = await Driver.findByIdAndUpdate(
    driver._id,
    {
      $set: {
        currentLocation: {
          type: 'Point',
          coordinates,
        },
        locationUpdatedAt: now,
        isLocationSharingEnabled: true,
      },
    },
    { new: true, runValidators: true }
  );

  return {
    driverId: updated._id.toString(),
    isLocationSharingEnabled: true,
    gpsStatus: computeDriverGpsStatus(updated, now),
    currentLocation: updated.currentLocation,
    locationUpdatedAt: updated.locationUpdatedAt,
  };
};

export const stopAuthenticatedDriverLocation = async (userId) => {
  const driver = await getAuthenticatedDriverProfile(userId);

  const updated = await Driver.findByIdAndUpdate(
    driver._id,
    {
      $set: {
        isLocationSharingEnabled: false,
      },
    },
    { new: true }
  );

  return {
    driverId: updated._id.toString(),
    isLocationSharingEnabled: false,
    gpsStatus: computeDriverGpsStatus(updated),
    currentLocation: updated.currentLocation || null,
    locationUpdatedAt: updated.locationUpdatedAt || null,
  };
};

export const listDriverLocationsForMonitoring = async () => {
  const now = new Date();
  const drivers = await Driver.find()
    .select(
      'vehicleType vehicleNumber availability isLocationSharingEnabled currentLocation locationUpdatedAt userId'
    )
    .populate('userId', 'name isActive')
    .sort({ isLocationSharingEnabled: -1, locationUpdatedAt: -1, createdAt: -1 })
    .lean();

  const activeDrivers = drivers.filter((d) => d.userId?.isActive !== false);
  const driverIds = activeDrivers.map((d) => d._id);

  const openAssignments = driverIds.length
    ? await Assignment.find({
        driverId: { $in: driverIds },
        assignmentStatus: { $in: ['assigned', 'accepted'] },
      })
        .sort({ assignedAt: -1 })
        .populate({
          path: 'deliveryId',
          select:
            'trackingId customerName pickupAddress deliveryAddress pickupLocation deliveryLocation status priority expectedDeliveryAt',
        })
        .lean()
    : [];

  const deliveriesByDriver = new Map();
  for (const asg of openAssignments) {
    const dId = asg.driverId.toString();
    const del = asg.deliveryId;
    if (!del) continue;
    if (
      !['assigned', 'accepted', 'picked_up', 'in_transit'].includes(del.status)
    ) {
      continue;
    }
    if (!deliveriesByDriver.has(dId)) {
      deliveriesByDriver.set(dId, []);
    }
    deliveriesByDriver.get(dId).push({
      _id: del._id.toString(),
      trackingId: del.trackingId,
      customerName: del.customerName,
      pickupAddress: del.pickupAddress,
      deliveryAddress: del.deliveryAddress,
      pickupLocation: del.pickupLocation || null,
      deliveryLocation: del.deliveryLocation || null,
      status: del.status,
      priority: del.priority,
      expectedDeliveryAt: del.expectedDeliveryAt,
      assignmentStatus: asg.assignmentStatus,
    });
  }

  return {
    staleThresholdMinutes: env.gpsStaleThresholdMinutes,
    drivers: activeDrivers.map((d) => ({
      _id: d._id.toString(),
      name: d.userId?.name || 'Driver',
      vehicleType: d.vehicleType,
      vehicleNumber: d.vehicleNumber,
      availability: d.availability,
      isLocationSharingEnabled: Boolean(d.isLocationSharingEnabled),
      gpsStatus: computeDriverGpsStatus(d, now),
      currentLocation: d.currentLocation || null,
      locationUpdatedAt: d.locationUpdatedAt || null,
      activeDeliveries: deliveriesByDriver.get(d._id.toString()) || [],
    })),
  };
};
