import { Assignment, Notification, User } from '../models/index.js';
import { validateObjectId } from './driverAccessService.js';
import ApiError from '../utils/ApiError.js';

const formatNotification = (doc) => {
  const plain = typeof doc.toJSON === 'function' ? doc.toJSON() : { ...doc };
  const related =
    plain.relatedDeliveryId && typeof plain.relatedDeliveryId === 'object'
      ? plain.relatedDeliveryId
      : null;

  return {
    _id: plain._id.toString(),
    recipient: plain.recipient?.toString ? plain.recipient.toString() : plain.recipient,
    title: plain.title,
    message: plain.message,
    type: plain.type,
    relatedDeliveryId: related?._id
      ? related._id.toString()
      : plain.relatedDeliveryId?.toString
        ? plain.relatedDeliveryId.toString()
        : null,
    relatedDelivery: related
      ? {
          _id: related._id.toString(),
          trackingId: related.trackingId,
          status: related.status,
          customerName: related.customerName,
        }
      : null,
    isRead: Boolean(plain.isRead),
    readAt: plain.readAt || null,
    createdAt: plain.createdAt,
  };
};

const NOTIFICATION_TYPE_TO_PREF_KEY = {
  assignment_assigned: 'newAssignments',
  delivery_reassigned: 'newAssignments',
  assignment_accepted: 'assignmentResponses',
  assignment_declined: 'assignmentResponses',
  delivery_status_updated: 'deliveryStatusUpdates',
  delivery_failed: 'failedDeliveries',
  delivery_completed: 'successfulDeliveries',
  delivery_returned: 'returnedDeliveries',
};

const isNotificationEnabledForUser = (userDoc, notificationType) => {
  const prefKey = NOTIFICATION_TYPE_TO_PREF_KEY[notificationType];
  if (!prefKey) return true;
  return userDoc?.preferences?.notifications?.[prefKey] !== false;
};

const insertNotificationsSafe = async (docs) => {
  if (!docs.length) return;
  try {
    await Notification.insertMany(docs, { ordered: false });
  } catch (error) {
    // Ignore duplicate key errors (code 11000) caused by idempotent eventKey dedupe
    const isDuplicateOnly =
      error?.code === 11000 ||
      (Array.isArray(error?.writeErrors) &&
        error.writeErrors.every((e) => e.code === 11000));
    if (!isDuplicateOnly) {
      console.error('Notification creation warning:', error?.message || error);
    }
  }
};

export const notifyOperationsUsers = async ({
  title,
  message,
  type,
  relatedDeliveryId = null,
  eventKey = undefined,
  excludeUserId = null,
}) => {
  try {
    const filter = {
      role: { $in: ['admin', 'manager'] },
      isActive: true,
    };
    if (excludeUserId) {
      filter._id = { $ne: excludeUserId };
    }

    const recipients = await User.find(filter)
      .select('_id preferences.notifications')
      .lean();
    const enabledRecipients = recipients.filter((recipient) =>
      isNotificationEnabledForUser(recipient, type)
    );
    if (!enabledRecipients.length) return;

    const docs = enabledRecipients.map((recipient) => ({
      recipient: recipient._id,
      title: String(title).slice(0, 140),
      message: String(message).slice(0, 500),
      type,
      relatedDeliveryId: relatedDeliveryId || null,
      isRead: false,
      ...(eventKey ? { eventKey } : {}),
    }));

    await insertNotificationsSafe(docs);
  } catch (error) {
    console.error('notifyOperationsUsers warning:', error?.message || error);
  }
};

export const notifyDriverNewAssignment = async ({
  driverUserId,
  delivery,
  assignmentId,
  isReassignment = false,
}) => {
  if (!driverUserId || !delivery) return;
  const type = isReassignment ? 'delivery_reassigned' : 'assignment_assigned';

  try {
    const driverUser = await User.findById(driverUserId)
      .select('_id isActive preferences.notifications')
      .lean();
    if (
      !driverUser ||
      driverUser.isActive === false ||
      !isNotificationEnabledForUser(driverUser, type)
    ) {
      return;
    }

    const title = isReassignment
      ? 'Delivery Reassigned to You'
      : 'New Delivery Assigned';
    const message = `Tracking ${delivery.trackingId} for ${delivery.customerName} (${delivery.deliveryAddress}) has been ${isReassignment ? 'reassigned' : 'assigned'} to you.`;

    await insertNotificationsSafe([
      {
        recipient: driverUserId,
        title: title.slice(0, 140),
        message: message.slice(0, 500),
        type,
        relatedDeliveryId: delivery._id,
        isRead: false,
        eventKey: assignmentId ? `asg:${assignmentId}` : undefined,
      },
    ]);
  } catch (error) {
    console.error('notifyDriverNewAssignment warning:', error?.message || error);
  }
};

export const notifyAssignedDriverForDelivery = async ({
  deliveryId,
  title,
  message,
  type = 'delivery_status_updated',
  eventKey = undefined,
  excludeUserId = null,
}) => {
  if (!deliveryId) return;
  try {
    const activeAssignment = await Assignment.findOne({
      deliveryId,
      assignmentStatus: { $in: ['assigned', 'accepted'] },
    })
      .sort({ assignedAt: -1, createdAt: -1 })
      .populate({
        path: 'driverId',
        select: 'userId',
        populate: {
          path: 'userId',
          select: '_id isActive preferences.notifications',
        },
      })
      .lean();

    const driverUser = activeAssignment?.driverId?.userId;
    if (
      !driverUser?._id ||
      driverUser.isActive === false ||
      !isNotificationEnabledForUser(driverUser, type)
    ) {
      return;
    }
    if (
      excludeUserId &&
      driverUser._id.toString() === excludeUserId.toString()
    ) {
      return;
    }

    await insertNotificationsSafe([
      {
        recipient: driverUser._id,
        title: String(title).slice(0, 140),
        message: String(message).slice(0, 500),
        type,
        relatedDeliveryId: deliveryId,
        isRead: false,
        ...(eventKey ? { eventKey } : {}),
      },
    ]);
  } catch (error) {
    console.error('notifyAssignedDriverForDelivery warning:', error?.message || error);
  }
};

export const listNotificationsForUser = async (userId, query = {}) => {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const rawLimit = Number.parseInt(query.limit, 10) || 15;
  const limit = Math.min(50, Math.max(1, rawLimit));
  const unreadOnly = query.unreadOnly === 'true' || query.unreadOnly === true;

  const filter = { recipient: userId };
  if (unreadOnly) {
    filter.isRead = false;
  }

  const [docs, totalItems, unreadCount] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('relatedDeliveryId', 'trackingId status customerName')
      .lean(),
    Notification.countDocuments(filter),
    Notification.countDocuments({ recipient: userId, isRead: false }),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalItems / limit));

  return {
    notifications: docs.map(formatNotification),
    unreadCount,
    pagination: {
      page,
      limit,
      totalItems,
      totalPages,
      hasMore: page < totalPages,
    },
  };
};

export const getUnreadNotificationCount = async (userId) => {
  const unreadCount = await Notification.countDocuments({
    recipient: userId,
    isRead: false,
  });
  return { unreadCount };
};

export const markNotificationAsRead = async (notificationId, userId) => {
  validateObjectId(notificationId, 'notificationId');

  const existing = await Notification.findById(notificationId);
  if (!existing) {
    throw new ApiError(404, 'Notification not found.');
  }

  if (existing.recipient.toString() !== userId.toString()) {
    throw new ApiError(
      403,
      'Access denied. You cannot modify another user’s notification.'
    );
  }

  if (!existing.isRead) {
    existing.isRead = true;
    existing.readAt = new Date();
    await existing.save();
  }

  const populated = await Notification.findById(existing._id)
    .populate('relatedDeliveryId', 'trackingId status customerName')
    .lean();
  const unreadCount = await Notification.countDocuments({
    recipient: userId,
    isRead: false,
  });

  return {
    notification: formatNotification(populated),
    unreadCount,
  };
};

export const markAllNotificationsAsRead = async (userId) => {
  const now = new Date();
  const result = await Notification.updateMany(
    { recipient: userId, isRead: false },
    { $set: { isRead: true, readAt: now } }
  );

  return {
    modifiedCount: result.modifiedCount || 0,
    unreadCount: 0,
  };
};
