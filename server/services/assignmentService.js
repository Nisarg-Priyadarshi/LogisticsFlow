import {
  Assignment,
  Delivery,
  Driver,
  StatusHistory,
} from '../models/index.js';
import {
  assertDriverOwnsDriverId,
  getAuthenticatedDriverProfile,
  validateObjectId,
} from './driverAccessService.js';
import ApiError from '../utils/ApiError.js';
import { ASSIGNMENT_STATUSES } from '../utils/constants.js';
import {
  notifyDriverNewAssignment,
  notifyOperationsUsers,
} from './notificationService.js';

const DELIVERY_PUBLIC_FIELDS =
  'trackingId customerName customerPhone pickupAddress deliveryAddress packageDescription packageWeight priority status expectedDeliveryAt deliveredAt createdAt';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const populateAssignmentQuery = (query) =>
  query
    .populate('deliveryId', DELIVERY_PUBLIC_FIELDS)
    .populate({
      path: 'driverId',
      select: 'licenseNumber vehicleType vehicleNumber availability userId',
      populate: {
        path: 'userId',
        select: 'name email phone isActive',
      },
    })
    .populate('assignedBy', 'name email role');

const formatAssignment = (doc) => {
  const plain = typeof doc.toJSON === 'function' ? doc.toJSON() : { ...doc };
  const delivery =
    plain.deliveryId && typeof plain.deliveryId === 'object'
      ? plain.deliveryId
      : null;
  const driver =
    plain.driverId && typeof plain.driverId === 'object'
      ? plain.driverId
      : null;
  const driverUser =
    driver?.userId && typeof driver.userId === 'object' ? driver.userId : null;
  const assignedBy =
    plain.assignedBy && typeof plain.assignedBy === 'object'
      ? plain.assignedBy
      : null;

  return {
    _id: plain._id.toString(),
    assignmentStatus: plain.assignmentStatus,
    assignedAt: plain.assignedAt,
    acceptedAt: plain.acceptedAt,
    declinedAt: plain.declinedAt || null,
    declineReason: plain.declineReason || '',
    createdAt: plain.createdAt,
    updatedAt: plain.updatedAt,
    delivery: delivery
      ? {
          _id: delivery._id.toString(),
          trackingId: delivery.trackingId,
          customerName: delivery.customerName,
          customerPhone: delivery.customerPhone,
          pickupAddress: delivery.pickupAddress,
          deliveryAddress: delivery.deliveryAddress,
          packageDescription: delivery.packageDescription,
          packageWeight: delivery.packageWeight,
          priority: delivery.priority,
          status: delivery.status,
          expectedDeliveryAt: delivery.expectedDeliveryAt,
        }
      : null,
    driver: driver
      ? {
          _id: driver._id.toString(),
          name: driverUser?.name || '',
          email: driverUser?.email || '',
          phone: driverUser?.phone || '',
          licenseNumber: driver.licenseNumber,
          vehicleType: driver.vehicleType,
          vehicleNumber: driver.vehicleNumber,
          availability: driver.availability,
        }
      : null,
    assignedBy: assignedBy
      ? {
          _id: assignedBy._id.toString(),
          name: assignedBy.name,
          email: assignedBy.email,
          role: assignedBy.role,
        }
      : null,
  };
};

export const createDeliveryAssignment = async ({ deliveryId, driverId }, user) => {
  if (!deliveryId || !driverId) {
    throw new ApiError(400, 'Both deliveryId and driverId are required.');
  }

  validateObjectId(deliveryId, 'deliveryId');
  validateObjectId(driverId, 'driverId');

  const [delivery, driver] = await Promise.all([
    Delivery.findById(deliveryId),
    Driver.findById(driverId).populate('userId', 'name email phone isActive'),
  ]);

  if (!delivery) {
    throw new ApiError(404, 'Delivery not found.');
  }
  if (!driver) {
    throw new ApiError(404, 'Driver not found.');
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
      `Driver is currently "${driver.availability}" and cannot accept new assignments.`
    );
  }
  if (delivery.status !== 'pending') {
    throw new ApiError(
      409,
      `Only pending deliveries can be assigned. Current status is "${delivery.status}".`
    );
  }

  const existingActive = await Assignment.exists({
    deliveryId: delivery._id,
    assignmentStatus: { $in: ['assigned', 'accepted'] },
  });
  if (existingActive) {
    throw new ApiError(409, 'This delivery already has an active assignment.');
  }

  const assignment = await Assignment.create({
    deliveryId: delivery._id,
    driverId: driver._id,
    assignedBy: user._id,
    assignedAt: new Date(),
    assignmentStatus: 'assigned',
  });

  const previousStatus = delivery.status;
  delivery.status = 'assigned';
  await delivery.save();

  await StatusHistory.create({
    deliveryId: delivery._id,
    previousStatus,
    newStatus: 'assigned',
    updatedBy: user._id,
    note: `Assigned to driver ${driver.userId.name} (${driver.vehicleNumber})`,
    timestamp: new Date(),
  });

  await notifyDriverNewAssignment({
    driverUserId: driver.userId._id,
    delivery,
    assignmentId: assignment._id,
    isReassignment: false,
  });

  const populated = await populateAssignmentQuery(
    Assignment.findById(assignment._id)
  );
  return formatAssignment(populated);
};

export const listAllAssignments = async (query = {}) => {
  const filter = {};
  if (query.status && query.status !== 'all') {
    if (!ASSIGNMENT_STATUSES.includes(query.status)) {
      throw new ApiError(400, 'Invalid assignment status filter.');
    }
    filter.assignmentStatus = query.status;
  }

  const docs = await populateAssignmentQuery(
    Assignment.find(filter).sort({ assignedAt: -1, createdAt: -1 })
  );

  let formatted = docs.map(formatAssignment);

  const search = typeof query.search === 'string' ? query.search.trim() : '';
  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    formatted = formatted.filter(
      (item) =>
        regex.test(item.delivery?.trackingId || '') ||
        regex.test(item.delivery?.customerName || '') ||
        regex.test(item.driver?.name || '') ||
        regex.test(item.driver?.vehicleNumber || '')
    );
  }

  return formatted;
};

export const listDriverAssignments = async (
  user,
  targetDriverId = null,
  query = {}
) => {
  let driverIdToQuery;

  if (targetDriverId) {
    await assertDriverOwnsDriverId(user, targetDriverId);
    driverIdToQuery = targetDriverId;
  } else {
    const driver = await getAuthenticatedDriverProfile(user._id);
    driverIdToQuery = driver._id;
  }

  const filter = { driverId: driverIdToQuery };
  if (query.status && query.status !== 'all') {
    if (!ASSIGNMENT_STATUSES.includes(query.status)) {
      throw new ApiError(400, 'Invalid assignment status filter.');
    }
    filter.assignmentStatus = query.status;
  }

  const docs = await populateAssignmentQuery(
    Assignment.find(filter).sort({ assignedAt: -1, createdAt: -1 })
  );

  return docs.map(formatAssignment);
};

export const getDeliveryAssignmentHistory = async (deliveryId) => {
  validateObjectId(deliveryId, 'deliveryId');

  const deliveryExists = await Delivery.exists({ _id: deliveryId });
  if (!deliveryExists) {
    throw new ApiError(404, 'Delivery not found.');
  }

  const docs = await populateAssignmentQuery(
    Assignment.find({ deliveryId }).sort({ assignedAt: -1, createdAt: -1 })
  );

  return docs.map(formatAssignment);
};

export const acceptAssignmentByDriver = async (assignmentId, user) => {
  validateObjectId(assignmentId, 'assignmentId');

  const driver = await getAuthenticatedDriverProfile(user._id);
  const assignment = await Assignment.findById(assignmentId);

  if (!assignment) {
    throw new ApiError(404, 'Assignment not found.');
  }
  if (assignment.driverId.toString() !== driver._id.toString()) {
    throw new ApiError(
      403,
      'Access denied. You cannot modify another driver’s assignment.'
    );
  }
  if (assignment.assignmentStatus !== 'assigned') {
    throw new ApiError(
      409,
      `Assignment cannot be accepted because its status is "${assignment.assignmentStatus}".`
    );
  }

  const delivery = await Delivery.findById(assignment.deliveryId);
  if (!delivery) {
    throw new ApiError(404, 'Associated delivery not found.');
  }
  if (delivery.status !== 'assigned') {
    throw new ApiError(
      409,
      `Delivery status "${delivery.status}" is not eligible to be accepted.`
    );
  }

  assignment.assignmentStatus = 'accepted';
  assignment.acceptedAt = new Date();
  await assignment.save();

  const previousStatus = delivery.status;
  delivery.status = 'accepted';
  await delivery.save();

  await StatusHistory.create({
    deliveryId: delivery._id,
    previousStatus,
    newStatus: 'accepted',
    updatedBy: user._id,
    note: `Assignment accepted by driver ${user.name}`,
    timestamp: new Date(),
  });

  await notifyOperationsUsers({
    title: 'Assignment Accepted',
    message: `Driver ${user.name} accepted delivery ${delivery.trackingId} for ${delivery.customerName}.`,
    type: 'assignment_accepted',
    relatedDeliveryId: delivery._id,
    eventKey: `accept:${assignment._id}`,
  });

  const populated = await populateAssignmentQuery(
    Assignment.findById(assignment._id)
  );
  return formatAssignment(populated);
};

export const declineAssignmentByDriver = async (assignmentId, reason, user) => {
  validateObjectId(assignmentId, 'assignmentId');

  let cleanReason = '';
  if (reason !== undefined && reason !== null) {
    if (typeof reason !== 'string') {
      throw new ApiError(400, 'Decline reason must be a text string.');
    }
    cleanReason = reason.trim();
    if (cleanReason.length > 500) {
      throw new ApiError(400, 'Decline reason cannot exceed 500 characters.');
    }
  }

  const driver = await getAuthenticatedDriverProfile(user._id);
  const assignment = await Assignment.findById(assignmentId);

  if (!assignment) {
    throw new ApiError(404, 'Assignment not found.');
  }
  if (assignment.driverId.toString() !== driver._id.toString()) {
    throw new ApiError(
      403,
      'Access denied. You cannot modify another driver’s assignment.'
    );
  }
  if (assignment.assignmentStatus !== 'assigned') {
    throw new ApiError(
      409,
      `Assignment cannot be declined because its status is "${assignment.assignmentStatus}".`
    );
  }

  const delivery = await Delivery.findById(assignment.deliveryId);
  if (!delivery) {
    throw new ApiError(404, 'Associated delivery not found.');
  }

  assignment.assignmentStatus = 'declined';
  assignment.declinedAt = new Date();
  assignment.declineReason = cleanReason;
  await assignment.save();

  const previousStatus = delivery.status;
  delivery.status = 'pending';
  await delivery.save();

  await StatusHistory.create({
    deliveryId: delivery._id,
    previousStatus,
    newStatus: 'pending',
    updatedBy: user._id,
    note: cleanReason
      ? `Assignment declined by driver ${user.name}: ${cleanReason}`
      : `Assignment declined by driver ${user.name}; returned to pending for reassignment`,
    timestamp: new Date(),
  });

  await notifyOperationsUsers({
    title: 'Assignment Declined',
    message: cleanReason
      ? `Driver ${user.name} declined delivery ${delivery.trackingId}: ${cleanReason}`
      : `Driver ${user.name} declined delivery ${delivery.trackingId}. Delivery returned to pending.`,
    type: 'assignment_declined',
    relatedDeliveryId: delivery._id,
    eventKey: `decline:${assignment._id}`,
  });

  const populated = await populateAssignmentQuery(
    Assignment.findById(assignment._id)
  );
  return formatAssignment(populated);
};
