import {
  Assignment,
  Delivery,
  Driver,
  StatusHistory,
} from '../models/index.js';
import { validateObjectId } from './driverAccessService.js';
import ApiError from '../utils/ApiError.js';
import {
  notifyDriverNewAssignment,
  notifyOperationsUsers,
} from './notificationService.js';

const DELIVERY_PUBLIC_FIELDS =
  'trackingId customerName customerPhone pickupAddress deliveryAddress packageDescription packageWeight priority status expectedDeliveryAt deliveredAt createdAt updatedAt';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const clearOtpFieldsPayload = {
  otpHash: null,
  otpExpiresAt: null,
  otpAttempts: 0,
  otpResendCount: 0,
  otpLastSentAt: null,
  otpVerified: false,
  otpVerifiedAt: null,
};

const enrichFailedDeliveries = async (deliveries) => {
  if (!deliveries.length) return [];

  const deliveryIds = deliveries.map((d) => d._id);

  const [assignments, statusEntries] = await Promise.all([
    Assignment.find({ deliveryId: { $in: deliveryIds } })
      .sort({ assignedAt: -1, createdAt: -1 })
      .populate({
        path: 'driverId',
        select: 'vehicleType vehicleNumber availability userId',
        populate: {
          path: 'userId',
          select: 'name phone email isActive',
        },
      })
      .lean(),
    StatusHistory.find({
      deliveryId: { $in: deliveryIds },
      newStatus: { $in: ['failed', 'returned'] },
    })
      .populate('updatedBy', 'name role')
      .sort({ timestamp: -1, _id: -1 })
      .lean(),
  ]);

  const latestAssignmentMap = new Map();
  const assignmentCountMap = new Map();

  for (const asg of assignments) {
    const key = asg.deliveryId.toString();
    assignmentCountMap.set(key, (assignmentCountMap.get(key) || 0) + 1);
    if (!latestAssignmentMap.has(key) && asg.driverId) {
      const driver = asg.driverId;
      latestAssignmentMap.set(key, {
        id: driver._id.toString(),
        name: driver.userId?.name || 'Previous Driver',
        phone: driver.userId?.phone || '',
        email: driver.userId?.email || '',
        vehicleType: driver.vehicleType,
        vehicleNumber: driver.vehicleNumber,
        availability: driver.availability,
        assignmentStatus: asg.assignmentStatus,
        assignedAt: asg.assignedAt,
      });
    }
  }

  const latestFailedMap = new Map();
  const latestReturnedMap = new Map();
  for (const entry of statusEntries) {
    const key = entry.deliveryId.toString();
    if (entry.newStatus === 'failed' && !latestFailedMap.has(key)) {
      latestFailedMap.set(key, entry);
    }
    if (entry.newStatus === 'returned' && !latestReturnedMap.has(key)) {
      latestReturnedMap.set(key, entry);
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

    const key = plain._id.toString();
    const failedEvent = latestFailedMap.get(key) || null;
    const returnedEvent = latestReturnedMap.get(key) || null;

    return {
      ...plain,
      previousDriver: latestAssignmentMap.get(key) || null,
      assignmentAttemptsCount: assignmentCountMap.get(key) || 0,
      failureReason: failedEvent?.note || 'No failure reason recorded.',
      failedAt: failedEvent?.timestamp || plain.updatedAt,
      failedBy: failedEvent?.updatedBy || null,
      returnReason: returnedEvent?.note || null,
      returnedAt: returnedEvent?.timestamp || null,
    };
  });
};

export const listFailedDeliveries = async (query = {}) => {
  const allowedStatusFilters = ['failed', 'returned', 'all'];
  const statusParam = query.status || 'failed';
  if (!allowedStatusFilters.includes(statusParam)) {
    throw new ApiError(400, 'Status filter must be failed, returned, or all.');
  }

  const filter = {
    status: statusParam === 'all' ? { $in: ['failed', 'returned'] } : statusParam,
  };

  const search = typeof query.search === 'string' ? query.search.trim() : '';
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ trackingId: pattern }, { customerName: pattern }];
  }

  const [rawDeliveries, failedCount, returnedCount] = await Promise.all([
    Delivery.find(filter)
      .select(DELIVERY_PUBLIC_FIELDS)
      .sort({ updatedAt: -1, createdAt: -1 }),
    Delivery.countDocuments({ status: 'failed' }),
    Delivery.countDocuments({ status: 'returned' }),
  ]);

  const deliveries = await enrichFailedDeliveries(rawDeliveries);

  return {
    deliveries,
    counts: {
      failed: failedCount,
      returned: returnedCount,
    },
  };
};

export const retryFailedDelivery = async (
  deliveryId,
  { driverId, note },
  user
) => {
  validateObjectId(deliveryId, 'deliveryId');
  if (!driverId) {
    throw new ApiError(400, 'A driverId is required to retry and reassign a failed delivery.');
  }
  validateObjectId(driverId, 'driverId');

  let cleanNote = '';
  if (note !== undefined && note !== null) {
    if (typeof note !== 'string') {
      throw new ApiError(400, 'Retry note must be text.');
    }
    cleanNote = note.trim();
    if (cleanNote.length > 500) {
      throw new ApiError(400, 'Retry note cannot exceed 500 characters.');
    }
  }

  const [delivery, driver] = await Promise.all([
    Delivery.findById(deliveryId),
    Driver.findById(driverId).populate('userId', 'name email phone isActive'),
  ]);

  if (!delivery) {
    throw new ApiError(404, 'Delivery not found.');
  }

  if (delivery.status === 'returned') {
    throw new ApiError(
      409,
      'Returned deliveries cannot be retried or reassigned.'
    );
  }
  if (delivery.status === 'delivered' || delivery.status === 'cancelled') {
    throw new ApiError(
      409,
      `Deliveries with status "${delivery.status}" cannot be retried.`
    );
  }
  if (delivery.status !== 'failed') {
    throw new ApiError(
      409,
      `Only failed deliveries can be retried. Current status is "${delivery.status}".`
    );
  }

  if (!driver) {
    throw new ApiError(404, 'Selected driver not found.');
  }
  if (!driver.userId?.isActive) {
    throw new ApiError(
      400,
      'Cannot assign delivery to an inactive driver account.'
    );
  }
  if (driver.availability !== 'available') {
    throw new ApiError(
      409,
      `Driver is currently "${driver.availability}" and cannot accept retry assignments.`
    );
  }

  const now = new Date();

  // Atomically transition delivery from failed -> assigned and wipe old OTP state
  const updatedDelivery = await Delivery.findOneAndUpdate(
    { _id: delivery._id, status: 'failed' },
    {
      $set: {
        status: 'assigned',
        ...clearOtpFieldsPayload,
      },
    },
    { new: true }
  );

  if (!updatedDelivery) {
    throw new ApiError(
      409,
      'Delivery status changed concurrently. Please refresh and try again.'
    );
  }

  // Close previous active/open assignment(s) without deleting historical records
  await Assignment.updateMany(
    {
      deliveryId: delivery._id,
      assignmentStatus: { $in: ['assigned', 'accepted'] },
    },
    { $set: { assignmentStatus: 'cancelled' } }
  );

  const newAssignment = await Assignment.create({
    deliveryId: delivery._id,
    driverId: driver._id,
    assignedBy: user._id,
    assignedAt: now,
    assignmentStatus: 'assigned',
  });

  await StatusHistory.create({
    deliveryId: delivery._id,
    previousStatus: 'failed',
    newStatus: 'assigned',
    updatedBy: user._id,
    note:
      cleanNote ||
      `Failed delivery retried and reassigned to ${driver.userId.name} (${driver.vehicleNumber})`,
    timestamp: now,
  });

  await Promise.all([
    notifyDriverNewAssignment({
      driverUserId: driver.userId._id,
      delivery: updatedDelivery,
      assignmentId: newAssignment._id,
      isReassignment: true,
    }),
    notifyOperationsUsers({
      title: 'Failed Delivery Reassigned',
      message: `Delivery ${updatedDelivery.trackingId} was retried and reassigned to ${driver.userId.name} (${driver.vehicleNumber}).`,
      type: 'delivery_reassigned',
      relatedDeliveryId: updatedDelivery._id,
      eventKey: `reassigned:${newAssignment._id}`,
    }),
  ]);

  const [enrichedDelivery] = await enrichFailedDeliveries([updatedDelivery]);

  return {
    delivery: enrichedDelivery,
    assignmentId: newAssignment._id.toString(),
  };
};

export const markFailedDeliveryReturned = async (
  deliveryId,
  reason,
  user
) => {
  validateObjectId(deliveryId, 'deliveryId');

  if (typeof reason !== 'string' || reason.trim().length < 3) {
    throw new ApiError(
      400,
      'A return reason (at least 3 characters) is required.'
    );
  }
  const cleanReason = reason.trim();
  if (cleanReason.length > 500) {
    throw new ApiError(400, 'Return reason cannot exceed 500 characters.');
  }

  const delivery = await Delivery.findById(deliveryId);
  if (!delivery) {
    throw new ApiError(404, 'Delivery not found.');
  }

  if (delivery.status === 'returned') {
    throw new ApiError(409, 'Delivery is already marked as returned.');
  }
  if (delivery.status !== 'failed') {
    throw new ApiError(
      409,
      `Only failed deliveries can be marked as returned. Current status is "${delivery.status}".`
    );
  }

  const now = new Date();

  const updatedDelivery = await Delivery.findOneAndUpdate(
    { _id: delivery._id, status: 'failed' },
    {
      $set: {
        status: 'returned',
        ...clearOtpFieldsPayload,
      },
    },
    { new: true }
  );

  if (!updatedDelivery) {
    throw new ApiError(
      409,
      'Delivery status changed concurrently. Please refresh and try again.'
    );
  }

  // Close any previous open assignment while keeping historical records
  await Assignment.updateMany(
    {
      deliveryId: delivery._id,
      assignmentStatus: { $in: ['assigned', 'accepted'] },
    },
    { $set: { assignmentStatus: 'cancelled' } }
  );

  const returnHistory = await StatusHistory.create({
    deliveryId: delivery._id,
    previousStatus: 'failed',
    newStatus: 'returned',
    updatedBy: user._id,
    note: cleanReason,
    timestamp: now,
  });

  await notifyOperationsUsers({
    title: 'Delivery Marked Returned',
    message: `Delivery ${updatedDelivery.trackingId} was marked as returned (${cleanReason}).`,
    type: 'delivery_returned',
    relatedDeliveryId: updatedDelivery._id,
    eventKey: `returned:${returnHistory._id}`,
  });

  const [enrichedDelivery] = await enrichFailedDeliveries([updatedDelivery]);
  return { delivery: enrichedDelivery };
};
