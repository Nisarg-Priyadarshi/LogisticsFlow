import {
  Assignment,
  Delivery,
  StatusHistory,
} from '../models/index.js';
import {
  assertDriverAssignedToDelivery,
  getAuthenticatedDriverProfile,
} from './driverAccessService.js';
import ApiError from '../utils/ApiError.js';
import { DELIVERY_STATUSES } from '../utils/constants.js';
import {
  buildSafeOtpState,
  isValidEmailAddress,
  maskEmailAddress,
} from '../utils/otpState.js';
import { computeDriverGpsStatus } from '../utils/gpsStatus.js';
import {
  notifyAssignedDriverForDelivery,
  notifyOperationsUsers,
} from './notificationService.js';

const DELIVERY_PUBLIC_FIELDS =
  'trackingId customerName customerPhone customerEmail pickupAddress pickupLocation deliveryAddress deliveryLocation packageDescription packageWeight priority status expectedDeliveryAt deliveredAt otpVerified otpVerifiedAt createdBy createdAt updatedAt';

const DRIVER_ALLOWED_TRANSITIONS = {
  accepted: ['picked_up', 'failed'],
  picked_up: ['in_transit', 'failed'],
  in_transit: ['failed'],
};

const MANAGER_ALLOWED_TRANSITIONS = {
  pending: ['cancelled'],
  assigned: ['cancelled', 'failed'],
  accepted: ['picked_up', 'cancelled', 'failed'],
  picked_up: ['in_transit', 'cancelled', 'failed'],
  in_transit: ['failed', 'cancelled'],
  failed: ['returned', 'pending'],
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const attachTrackingMetadata = async (deliveries, viewerRole = 'admin') => {
  if (!deliveries.length) return [];

  const deliveryIds = deliveries.map((d) => d._id);

  const [assignments, latestHistories] = await Promise.all([
    Assignment.find({
      deliveryId: { $in: deliveryIds },
      assignmentStatus: { $in: ['assigned', 'accepted', 'completed'] },
    })
      .sort({ assignedAt: -1 })
      .populate({
        path: 'driverId',
        select:
          'vehicleType vehicleNumber availability isLocationSharingEnabled currentLocation locationUpdatedAt userId',
        populate: {
          path: 'userId',
          select: 'name phone email',
        },
      })
      .lean(),
    StatusHistory.aggregate([
      { $match: { deliveryId: { $in: deliveryIds } } },
      { $sort: { timestamp: -1, _id: -1 } },
      {
        $group: {
          _id: '$deliveryId',
          latest: { $first: '$$ROOT' },
        },
      },
    ]),
  ]);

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
        availability: driver.availability,
        isLocationSharingEnabled: Boolean(driver.isLocationSharingEnabled),
        gpsStatus: computeDriverGpsStatus(driver),
        currentLocation: driver.currentLocation || null,
        locationUpdatedAt: driver.locationUpdatedAt || null,
      });
    }
  }

  // Populate updatedBy on latest status entries
  const latestIds = latestHistories.map((h) => h.latest._id);
  const populatedLatest = latestIds.length
    ? await StatusHistory.find({ _id: { $in: latestIds } })
        .populate('updatedBy', 'name role')
        .lean()
    : [];

  const latestMap = new Map(
    populatedLatest.map((entry) => [entry.deliveryId.toString(), entry])
  );

  return deliveries.map((delivery) => {
    const plain =
      typeof delivery.toJSON === 'function' ? delivery.toJSON() : { ...delivery };
    delete plain.otpHash;
    delete plain.otpExpiresAt;
    delete plain.otpAttempts;
    delete plain.otpResendCount;
    delete plain.otpLastSentAt;

    const idKey = plain._id.toString();
    const hasCustomerEmail = isValidEmailAddress(plain.customerEmail);
    const maskedCustomerEmail = maskEmailAddress(plain.customerEmail);
    if (viewerRole === 'driver') {
      delete plain.customerEmail;
    }

    return {
      ...plain,
      hasCustomerEmail,
      maskedCustomerEmail,
      assignedDriver: driverMap.get(idKey) || null,
      latestStatusUpdate: latestMap.get(idKey) || null,
    };
  });
};

export const listTrackedDeliveriesForUser = async (user, query = {}) => {
  const filter = {};

  if (user.role === 'driver') {
    const driver = await getAuthenticatedDriverProfile(user._id);
    const assignments = await Assignment.find({
      driverId: driver._id,
      assignmentStatus: { $in: ['assigned', 'accepted', 'completed'] },
    })
      .select('deliveryId')
      .lean();

    filter._id = { $in: assignments.map((a) => a.deliveryId) };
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

  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(
    100,
    Math.max(1, Number.parseInt(query.limit, 10) || 25)
  );
  const skip = (page - 1) * limit;

  const [total, rawDeliveries] = await Promise.all([
    Delivery.countDocuments(filter),
    Delivery.find(filter)
      .select(DELIVERY_PUBLIC_FIELDS)
      .populate('createdBy', 'name email role')
      .sort({ updatedAt: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit),
  ]);

  const deliveries = await attachTrackingMetadata(rawDeliveries, user.role);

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

export const getTrackingDetailForUser = async (deliveryId, user) => {
  await assertDriverAssignedToDelivery(user, deliveryId);

  const delivery = await Delivery.findById(deliveryId)
    .select(DELIVERY_PUBLIC_FIELDS)
    .populate('createdBy', 'name email role');

  if (!delivery) {
    throw new ApiError(404, 'Delivery not found.');
  }

  const [enriched] = await attachTrackingMetadata([delivery], user.role);

  const timeline = await StatusHistory.find({ deliveryId })
    .populate('updatedBy', 'name email role')
    .sort({ timestamp: 1, _id: 1 })
    .lean();

  let otpState = null;
  if (user.role === 'driver' && enriched.status === 'in_transit') {
    const rawOtpMeta = await Delivery.findById(deliveryId)
      .select(
        'status customerEmail +otpHash +otpExpiresAt +otpAttempts +otpResendCount +otpLastSentAt'
      )
      .lean();
    otpState = buildSafeOtpState(rawOtpMeta);
  }

  return {
    delivery: enriched,
    timeline,
    latestStatusUpdate:
      timeline.length > 0 ? timeline[timeline.length - 1] : null,
    otpState,
  };
};

export const updateDeliveryStatusWorkflow = async (
  deliveryId,
  payload,
  user
) => {
  const driver = await assertDriverAssignedToDelivery(user, deliveryId);

  const nextStatus = payload?.status;
  if (typeof nextStatus !== 'string' || !DELIVERY_STATUSES.includes(nextStatus)) {
    throw new ApiError(400, 'A valid target delivery status is required.');
  }

  if (nextStatus === 'delivered') {
    throw new ApiError(
      403,
      'Deliveries cannot be marked as delivered without OTP verification.'
    );
  }

  const delivery = await Delivery.findById(deliveryId);
  if (!delivery) {
    throw new ApiError(404, 'Delivery not found.');
  }

  if (delivery.status === nextStatus) {
    throw new ApiError(
      409,
      `Delivery is already in "${delivery.status}" status.`
    );
  }

  if (user.role === 'driver') {
    // Ensure driver has an accepted/active assignment for transit progression
    const activeAssignment = await Assignment.findOne({
      deliveryId: delivery._id,
      driverId: driver._id,
      assignmentStatus: 'accepted',
    });

    if (!activeAssignment) {
      throw new ApiError(
        409,
        'You must accept this delivery assignment before updating delivery progress.'
      );
    }

    const allowedForDriver = DRIVER_ALLOWED_TRANSITIONS[delivery.status] || [];
    if (!allowedForDriver.includes(nextStatus)) {
      throw new ApiError(
        400,
        `Invalid status transition from "${delivery.status}" to "${nextStatus}" for driver.`
      );
    }
  } else {
    const allowedForManager =
      MANAGER_ALLOWED_TRANSITIONS[delivery.status] || [];
    if (!allowedForManager.includes(nextStatus)) {
      throw new ApiError(
        400,
        `Invalid status transition from "${delivery.status}" to "${nextStatus}".`
      );
    }
  }

  const rawNote =
    payload?.reason !== undefined ? payload.reason : payload?.note;
  let cleanNote = '';
  if (rawNote !== undefined && rawNote !== null) {
    if (typeof rawNote !== 'string') {
      throw new ApiError(400, 'Status note or failure reason must be text.');
    }
    cleanNote = rawNote.trim();
    if (cleanNote.length > 500) {
      throw new ApiError(
        400,
        'Status note or failure reason cannot exceed 500 characters.'
      );
    }
  }

  if (nextStatus === 'failed' && cleanNote.length < 3) {
    throw new ApiError(
      400,
      'A failure reason (at least 3 characters) is required when marking a delivery as failed.'
    );
  }

  const previousStatus = delivery.status;
  delivery.status = nextStatus;
  if (nextStatus === 'failed' || nextStatus === 'returned') {
    delivery.otpHash = null;
    delivery.otpExpiresAt = null;
    delivery.otpAttempts = 0;
    delivery.otpResendCount = 0;
    delivery.otpLastSentAt = null;
  }
  await delivery.save();

  const defaultNotes = {
    picked_up: `Package picked up by ${user.name}`,
    in_transit: `Delivery in transit with ${user.name}`,
    cancelled: `Delivery cancelled by ${user.name}`,
    returned: `Failed delivery returned to hub by ${user.name}`,
    pending: `Delivery reset to pending by ${user.name}`,
  };

  const statusEntry = await StatusHistory.create({
    deliveryId: delivery._id,
    previousStatus,
    newStatus: nextStatus,
    updatedBy: user._id,
    note: cleanNote || defaultNotes[nextStatus] || `Status changed to ${nextStatus}`,
    timestamp: new Date(),
  });

  const statusMeta = {
    picked_up: {
      type: 'delivery_status_updated',
      title: 'Delivery Picked Up',
      message: `${delivery.trackingId} was picked up by ${user.name}.`,
    },
    in_transit: {
      type: 'delivery_status_updated',
      title: 'Delivery In Transit',
      message: `${delivery.trackingId} is now in transit with ${user.name}.`,
    },
    failed: {
      type: 'delivery_failed',
      title: 'Delivery Reported Failed',
      message: `${delivery.trackingId} failed (${cleanNote || 'No reason provided'}) - reported by ${user.name}.`,
    },
    returned: {
      type: 'delivery_returned',
      title: 'Delivery Marked Returned',
      message: `${delivery.trackingId} was marked as returned by ${user.name}.`,
    },
    cancelled: {
      type: 'delivery_status_updated',
      title: 'Delivery Cancelled',
      message: `${delivery.trackingId} was cancelled by ${user.name}.`,
    },
  }[nextStatus];

  if (statusMeta) {
    await notifyOperationsUsers({
      ...statusMeta,
      relatedDeliveryId: delivery._id,
      eventKey: `status:${statusEntry._id}`,
    });
  }

  if (user.role !== 'driver') {
    await notifyAssignedDriverForDelivery({
      deliveryId: delivery._id,
      title: `Delivery Status: ${nextStatus.replace('_', ' ')}`,
      message: `Delivery ${delivery.trackingId} status changed from ${previousStatus} to ${nextStatus}.`,
      type: 'delivery_status_updated',
      eventKey: `drv-status:${statusEntry._id}`,
      excludeUserId: user._id,
    });
  }

  return getTrackingDetailForUser(delivery._id.toString(), user);
};
