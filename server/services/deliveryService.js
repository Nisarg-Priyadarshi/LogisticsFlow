import crypto from 'node:crypto';
import {
  Assignment,
  Delivery,
  StatusHistory,
} from '../models/index.js';
import {
  assertDriverAssignedToDelivery,
  getAuthenticatedDriverProfile,
  validateObjectId,
} from './driverAccessService.js';
import ApiError from '../utils/ApiError.js';
import {
  DELIVERY_PRIORITIES,
  DELIVERY_STATUSES,
} from '../utils/constants.js';
import {
  notifyAssignedDriverForDelivery,
  notifyOperationsUsers,
} from './notificationService.js';

const TERMINAL_STATUSES = ['delivered', 'returned', 'cancelled'];
const PHONE_REGEX = /^[+]?[\d\s()-]{7,20}$/;
const EMAIL_REGEX = /^\S+@\S+\.\S+$/;

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const generateTrackingId = () => {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `LF-${y}${m}${d}-${suffix}`;
};

const parseOptionalGeoPoint = (locationInput, fieldLabel) => {
  if (locationInput === undefined || locationInput === null || locationInput === '') {
    return undefined;
  }

  let lng;
  let lat;

  if (
    typeof locationInput === 'object' &&
    Array.isArray(locationInput.coordinates)
  ) {
    [lng, lat] = locationInput.coordinates;
  } else if (
    typeof locationInput === 'object' &&
    locationInput.longitude !== undefined &&
    locationInput.latitude !== undefined
  ) {
    lng = locationInput.longitude;
    lat = locationInput.latitude;
  } else {
    throw new ApiError(
      400,
      `${fieldLabel} must contain valid longitude and latitude coordinates.`
    );
  }

  if (
    (lng === '' || lng === null || lng === undefined) &&
    (lat === '' || lat === null || lat === undefined)
  ) {
    return undefined;
  }

  const parsedLng = Number(lng);
  const parsedLat = Number(lat);

  if (
    !Number.isFinite(parsedLng) ||
    !Number.isFinite(parsedLat) ||
    parsedLng < -180 ||
    parsedLng > 180 ||
    parsedLat < -90 ||
    parsedLat > 90
  ) {
    throw new ApiError(
      400,
      `${fieldLabel} coordinates must be valid numbers (longitude -180..180, latitude -90..90).`
    );
  }

  return {
    type: 'Point',
    coordinates: [parsedLng, parsedLat],
  };
};

const validatePhone = (value, label = 'Customer phone number') => {
  if (typeof value !== 'string' || !value.trim()) {
    throw new ApiError(400, `${label} is required.`);
  }
  const trimmed = value.trim();
  const digitsCount = trimmed.replace(/\D/g, '').length;
  if (!PHONE_REGEX.test(trimmed) || digitsCount < 7 || digitsCount > 15) {
    throw new ApiError(
      400,
      `${label} must be a valid phone number with 7 to 15 digits.`
    );
  }
  return trimmed;
};

const validateCustomerEmail = (value, { allowUndefined = false } = {}) => {
  if (value === undefined) {
    return allowUndefined ? undefined : null;
  }
  if (typeof value !== 'string' || !value.trim()) {
    throw new ApiError(
      400,
      'Please provide a valid customer email address for OTP verification.'
    );
  }
  const normalized = value.trim().toLowerCase();
  if (normalized.length > 150 || !EMAIL_REGEX.test(normalized)) {
    throw new ApiError(400, 'Please provide a valid customer email address.');
  }
  return normalized;
};

const validateRequiredText = (value, label, maxLength) => {
  if (typeof value !== 'string' || !value.trim()) {
    throw new ApiError(400, `${label} is required.`);
  }
  const trimmed = value.trim();
  if (trimmed.length > maxLength) {
    throw new ApiError(400, `${label} cannot exceed ${maxLength} characters.`);
  }
  return trimmed;
};

const validatePackageWeight = (weight) => {
  if (weight === undefined || weight === null || weight === '') {
    throw new ApiError(400, 'Package weight is required.');
  }
  const parsed = Number(weight);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new ApiError(400, 'Package weight must be a number greater than 0.');
  }
  return parsed;
};

const validateExpectedDate = (value) => {
  if (!value) {
    throw new ApiError(400, 'Expected delivery date and time is required.');
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new ApiError(400, 'Expected delivery date and time is invalid.');
  }
  return parsed;
};

const validatePriority = (priority, fallback = 'normal') => {
  if (priority === undefined || priority === null || priority === '') {
    return fallback;
  }
  if (!DELIVERY_PRIORITIES.includes(priority)) {
    throw new ApiError(
      400,
      `Priority must be one of: ${DELIVERY_PRIORITIES.join(', ')}.`
    );
  }
  return priority;
};

const attachAssignedDrivers = async (deliveries) => {
  if (!deliveries.length) return [];

  const deliveryIds = deliveries.map((d) => d._id);
  const assignments = await Assignment.find({
    deliveryId: { $in: deliveryIds },
    assignmentStatus: { $in: ['assigned', 'accepted', 'completed'] },
  })
    .sort({ assignedAt: -1 })
    .populate({
      path: 'driverId',
      select: 'vehicleType vehicleNumber availability userId',
      populate: {
        path: 'userId',
        select: 'name phone email',
      },
    })
    .lean();

  const driverMap = new Map();
  for (const assignment of assignments) {
    const key = assignment.deliveryId.toString();
    if (!driverMap.has(key) && assignment.driverId) {
      const driver = assignment.driverId;
      driverMap.set(key, {
        id: driver._id.toString(),
        name: driver.userId?.name || 'Assigned Driver',
        phone: driver.userId?.phone || '',
        vehicleType: driver.vehicleType,
        vehicleNumber: driver.vehicleNumber,
        assignmentStatus: assignment.assignmentStatus,
      });
    }
  }

  return deliveries.map((delivery) => {
    const plain =
      typeof delivery.toJSON === 'function' ? delivery.toJSON() : { ...delivery };
    delete plain.otpHash;
    delete plain.otpExpiresAt;
    delete plain.otpAttempts;
    delete plain.otpResendCount;
    delete plain.otpLastSentAt;
    return {
      ...plain,
      assignedDriver: driverMap.get(plain._id.toString()) || null,
    };
  });
};

export const createDeliveryRecord = async (payload, user) => {
  const customerName = validateRequiredText(
    payload?.customerName,
    'Customer name',
    120
  );
  const customerPhone = validatePhone(payload?.customerPhone);
  const customerEmail = validateCustomerEmail(payload?.customerEmail, {
    allowUndefined: true,
  });
  const pickupAddress = validateRequiredText(
    payload?.pickupAddress,
    'Pickup address',
    300
  );
  const deliveryAddress = validateRequiredText(
    payload?.deliveryAddress,
    'Delivery address',
    300
  );
  const packageDescription = validateRequiredText(
    payload?.packageDescription,
    'Package description',
    500
  );
  const packageWeight = validatePackageWeight(payload?.packageWeight);
  const priority = validatePriority(payload?.priority, 'normal');
  const expectedDeliveryAt = validateExpectedDate(payload?.expectedDeliveryAt);
  const pickupLocation = parseOptionalGeoPoint(
    payload?.pickupLocation,
    'Pickup location'
  );
  const deliveryLocation = parseOptionalGeoPoint(
    payload?.deliveryLocation,
    'Delivery location'
  );

  const MAX_RETRIES = 5;
  for (let attempt = 0; attempt < MAX_RETRIES; attempt += 1) {
    try {
      const created = await Delivery.create({
        trackingId: generateTrackingId(),
        customerName,
        customerPhone,
        ...(customerEmail && { customerEmail }),
        pickupAddress,
        ...(pickupLocation && { pickupLocation }),
        deliveryAddress,
        ...(deliveryLocation && { deliveryLocation }),
        packageDescription,
        packageWeight,
        priority,
        status: 'pending',
        expectedDeliveryAt,
        createdBy: user._id,
      });

      const hydrated = await Delivery.findById(created._id).populate(
        'createdBy',
        'name email role'
      );
      const [withDriver] = await attachAssignedDrivers([hydrated]);
      return withDriver;
    } catch (error) {
      const isTrackingIdCollision =
        error?.code === 11000 && error?.keyPattern?.trackingId;
      if (isTrackingIdCollision && attempt < MAX_RETRIES - 1) {
        continue;
      }
      throw error;
    }
  }

  throw new ApiError(
    500,
    'Unable to generate a unique tracking ID. Please try again.'
  );
};

export const listDeliveriesForUser = async (user, query = {}) => {
  const filter = {};

  if (user.role === 'driver') {
    const driver = await getAuthenticatedDriverProfile(user._id);
    const assignments = await Assignment.find({
      driverId: driver._id,
      assignmentStatus: { $in: ['assigned', 'accepted', 'completed'] },
    }).select('deliveryId');

    const assignedIds = assignments.map((a) => a.deliveryId);
    filter._id = { $in: assignedIds };
  }

  const search = typeof query.search === 'string' ? query.search.trim() : '';
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ trackingId: pattern }, { customerName: pattern }];
  }

  if (query.status && query.status !== 'all') {
    if (!DELIVERY_STATUSES.includes(query.status)) {
      throw new ApiError(400, 'Invalid delivery status filter.');
    }
    filter.status = query.status;
  }

  if (query.priority && query.priority !== 'all') {
    if (!DELIVERY_PRIORITIES.includes(query.priority)) {
      throw new ApiError(400, 'Invalid priority filter.');
    }
    filter.priority = query.priority;
  }

  const allowedSortFields = ['createdAt', 'expectedDeliveryAt'];
  const sortBy = allowedSortFields.includes(query.sortBy)
    ? query.sortBy
    : 'createdAt';
  const sortOrder = query.sortOrder === 'asc' ? 1 : -1;

  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(
    100,
    Math.max(1, Number.parseInt(query.limit, 10) || 10)
  );
  const skip = (page - 1) * limit;

  const [total, rawDeliveries] = await Promise.all([
    Delivery.countDocuments(filter),
    Delivery.find(filter)
      .populate('createdBy', 'name email role')
      .sort({ [sortBy]: sortOrder, _id: sortOrder })
      .skip(skip)
      .limit(limit),
  ]);

  const deliveries = await attachAssignedDrivers(rawDeliveries);

  return {
    deliveries,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

export const getDeliveryDetailForUser = async (deliveryId, user) => {
  await assertDriverAssignedToDelivery(user, deliveryId);

  const delivery = await Delivery.findById(deliveryId).populate(
    'createdBy',
    'name email role'
  );
  if (!delivery) {
    throw new ApiError(404, 'Delivery not found.');
  }

  const [withDriver] = await attachAssignedDrivers([delivery]);
  const statusHistory = await StatusHistory.find({ deliveryId })
    .populate('updatedBy', 'name role')
    .sort({ timestamp: -1 })
    .lean();

  return {
    ...withDriver,
    statusHistory,
  };
};

export const updateDeliveryRecord = async (deliveryId, payload, user) => {
  validateObjectId(deliveryId, 'deliveryId');

  const delivery = await Delivery.findById(deliveryId);
  if (!delivery) {
    throw new ApiError(404, 'Delivery not found.');
  }

  if (TERMINAL_STATUSES.includes(delivery.status)) {
    throw new ApiError(
      400,
      `Deliveries with terminal status "${delivery.status}" cannot be edited.`
    );
  }

  if (
    payload?.trackingId !== undefined &&
    String(payload.trackingId).trim().toUpperCase() !== delivery.trackingId
  ) {
    throw new ApiError(400, 'Tracking ID is protected and cannot be modified.');
  }

  if (payload?.customerName !== undefined) {
    delivery.customerName = validateRequiredText(
      payload.customerName,
      'Customer name',
      120
    );
  }
  if (payload?.customerPhone !== undefined) {
    delivery.customerPhone = validatePhone(payload.customerPhone);
  }
  if (payload?.customerEmail !== undefined) {
    delivery.customerEmail = validateCustomerEmail(payload.customerEmail);
  }
  if (payload?.pickupAddress !== undefined) {
    delivery.pickupAddress = validateRequiredText(
      payload.pickupAddress,
      'Pickup address',
      300
    );
  }
  if (payload?.deliveryAddress !== undefined) {
    delivery.deliveryAddress = validateRequiredText(
      payload.deliveryAddress,
      'Delivery address',
      300
    );
  }
  if (payload?.packageDescription !== undefined) {
    delivery.packageDescription = validateRequiredText(
      payload.packageDescription,
      'Package description',
      500
    );
  }
  if (payload?.packageWeight !== undefined) {
    delivery.packageWeight = validatePackageWeight(payload.packageWeight);
  }
  if (payload?.priority !== undefined) {
    delivery.priority = validatePriority(payload.priority, delivery.priority);
  }
  if (payload?.expectedDeliveryAt !== undefined) {
    delivery.expectedDeliveryAt = validateExpectedDate(
      payload.expectedDeliveryAt
    );
  }
  if (payload?.pickupLocation !== undefined) {
    delivery.pickupLocation = parseOptionalGeoPoint(
      payload.pickupLocation,
      'Pickup location'
    );
  }
  if (payload?.deliveryLocation !== undefined) {
    delivery.deliveryLocation = parseOptionalGeoPoint(
      payload.deliveryLocation,
      'Delivery location'
    );
  }

  let statusChanged = false;
  let previousStatus = delivery.status;

  if (payload?.status !== undefined && payload.status !== delivery.status) {
    if (!DELIVERY_STATUSES.includes(payload.status)) {
      throw new ApiError(400, 'Invalid delivery status.');
    }
    if (payload.status === 'delivered' && !delivery.otpVerified) {
      throw new ApiError(
        403,
        'Deliveries cannot be marked as delivered without OTP verification.'
      );
    }
    previousStatus = delivery.status;
    delivery.status = payload.status;
    if (payload.status === 'delivered' && !delivery.deliveredAt) {
      delivery.deliveredAt = new Date();
    }
    if (payload.status === 'failed' || payload.status === 'returned') {
      delivery.otpHash = null;
      delivery.otpExpiresAt = null;
      delivery.otpAttempts = 0;
      delivery.otpResendCount = 0;
      delivery.otpLastSentAt = null;
    }
    statusChanged = true;
  }

  await delivery.save();

  if (statusChanged) {
    const historyEntry = await StatusHistory.create({
      deliveryId: delivery._id,
      previousStatus,
      newStatus: delivery.status,
      updatedBy: user._id,
      note:
        typeof payload?.statusNote === 'string' && payload.statusNote.trim()
          ? payload.statusNote.trim().slice(0, 500)
          : `Status updated from ${previousStatus} to ${delivery.status}`,
      timestamp: new Date(),
    });

    await notifyAssignedDriverForDelivery({
      deliveryId: delivery._id,
      title: 'Assigned Delivery Status Updated',
      message: `Delivery ${delivery.trackingId} status updated from ${previousStatus} to ${delivery.status}.`,
      type: 'delivery_status_updated',
      eventKey: `del-status:${historyEntry._id}`,
      excludeUserId: user._id,
    });

    if (['failed', 'returned', 'cancelled'].includes(delivery.status)) {
      const opsType =
        delivery.status === 'failed'
          ? 'delivery_failed'
          : delivery.status === 'returned'
            ? 'delivery_returned'
            : 'delivery_status_updated';
      await notifyOperationsUsers({
        title: `Delivery ${delivery.status.charAt(0).toUpperCase() + delivery.status.slice(1)}`,
        message: `Delivery ${delivery.trackingId} was updated to ${delivery.status} by ${user.name}.`,
        type: opsType,
        relatedDeliveryId: delivery._id,
        eventKey: `del-ops:${historyEntry._id}`,
      });
    }
  } else {
    await notifyAssignedDriverForDelivery({
      deliveryId: delivery._id,
      title: 'Assigned Delivery Details Updated',
      message: `Delivery ${delivery.trackingId} details (${delivery.deliveryAddress}) were updated by ${user.name}.`,
      type: 'delivery_status_updated',
      excludeUserId: user._id,
    });
  }

  return getDeliveryDetailForUser(delivery._id.toString(), user);
};

export const deleteDeliveryRecord = async (deliveryId) => {
  validateObjectId(deliveryId, 'deliveryId');

  const delivery = await Delivery.findById(deliveryId);
  if (!delivery) {
    throw new ApiError(404, 'Delivery not found.');
  }

  if (delivery.status !== 'pending') {
    throw new ApiError(
      400,
      `Only pending deliveries can be deleted. Current status is "${delivery.status}".`
    );
  }

  const [hasAssignment, hasStatusHistory] = await Promise.all([
    Assignment.exists({ deliveryId: delivery._id }),
    StatusHistory.exists({ deliveryId: delivery._id }),
  ]);

  if (hasAssignment) {
    throw new ApiError(
      409,
      'Cannot delete delivery because it already has driver assignment history.'
    );
  }

  if (hasStatusHistory) {
    throw new ApiError(
      409,
      'Cannot delete delivery because it already has preserved status history.'
    );
  }

  await Delivery.findByIdAndDelete(delivery._id);

  return {
    deletedId: delivery._id.toString(),
    trackingId: delivery.trackingId,
  };
};
