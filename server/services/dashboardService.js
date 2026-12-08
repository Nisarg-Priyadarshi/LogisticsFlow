import { Assignment, Delivery } from '../models/index.js';
import { getAuthenticatedDriverProfile } from './driverAccessService.js';

const ACTIVE_NON_TERMINAL_STATUSES = [
  'pending',
  'assigned',
  'accepted',
  'picked_up',
  'in_transit',
];

const STATUS_META = {
  delivered: { label: 'Delivered', color: '#10b981' },
  in_transit: { label: 'In Transit', color: '#2563eb' },
  picked_up: { label: 'Picked Up', color: '#6366f1' },
  assigned: { label: 'Assigned', color: '#0ea5e9' },
  accepted: { label: 'Accepted', color: '#06b6d4' },
  pending: { label: 'Pending', color: '#f59e0b' },
  failed: { label: 'Failed', color: '#ef4444' },
  returned: { label: 'Returned', color: '#a855f7' },
  cancelled: { label: 'Cancelled', color: '#64748b' },
};

const toLocalDateKey = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const formatShortDay = (date) =>
  date.toLocaleDateString('en-US', { month: 'short', day: '2-digit' });

const buildFourteenDaySkeleton = (now) => {
  const days = [];
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - 13);

  for (let i = 0; i < 14; i += 1) {
    const current = new Date(start);
    current.setDate(start.getDate() + i);
    days.push({
      dateKey: toLocalDateKey(current),
      day: formatShortDay(current),
      scheduled: 0,
      completed: 0,
    });
  }

  return { startDate: start, days };
};

const buildCurrentWeekSkeleton = (now) => {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const dayOfWeek = start.getDay(); // 0=Sun, 1=Mon, ...
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  start.setDate(start.getDate() + diffToMonday);

  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  end.setHours(23, 59, 59, 999);

  const labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const days = labels.map((label, idx) => {
    const current = new Date(start);
    current.setDate(start.getDate() + idx);
    return {
      dateKey: toLocalDateKey(current),
      day: label,
      scheduled: 0,
      delivered: 0,
      exceptions: 0,
    };
  });

  return { startOfWeek: start, endOfWeek: end, days };
};

const attachAssignedDriversToRecent = async (deliveries) => {
  if (!deliveries.length) return [];

  const deliveryIds = deliveries.map((d) => d._id);
  const assignments = await Assignment.find({
    deliveryId: { $in: deliveryIds },
    assignmentStatus: { $in: ['assigned', 'accepted', 'completed'] },
  })
    .sort({ assignedAt: -1 })
    .populate({
      path: 'driverId',
      select: 'vehicleType vehicleNumber userId',
      populate: {
        path: 'userId',
        select: 'name phone',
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
      });
    }
  }

  return deliveries.map((delivery) => ({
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
    deliveredAt: delivery.deliveredAt,
    createdAt: delivery.createdAt,
    assignedDriver: driverMap.get(delivery._id.toString()) || null,
  }));
};

export const getDashboardStatsForUser = async (user) => {
  const now = new Date();
  const baseMatch = {};

  if (user.role === 'driver') {
    const driver = await getAuthenticatedDriverProfile(user._id);
    const assignments = await Assignment.find({
      driverId: driver._id,
      assignmentStatus: { $in: ['assigned', 'accepted', 'completed'] },
    })
      .select('deliveryId')
      .lean();

    const assignedIds = assignments.map((a) => a.deliveryId);
    baseMatch._id = { $in: assignedIds };
  }

  const { startDate: perfStart, days: perfDays } = buildFourteenDaySkeleton(now);
  const {
    startOfWeek,
    endOfWeek,
    days: weekDays,
  } = buildCurrentWeekSkeleton(now);

  const serverTzOffsetMinutes = -now.getTimezoneOffset();
  const tzSign = serverTzOffsetMinutes >= 0 ? '+' : '-';
  const absOffset = Math.abs(serverTzOffsetMinutes);
  const tzHours = String(Math.floor(absOffset / 60)).padStart(2, '0');
  const tzMins = String(absOffset % 60).padStart(2, '0');
  const timezoneStr = `${tzSign}${tzHours}:${tzMins}`;

  const [aggregationResult] = await Delivery.aggregate([
    { $match: baseMatch },
    {
      $facet: {
        summary: [
          {
            $group: {
              _id: null,
              totalDeliveries: { $sum: 1 },
              deliveredSuccessfully: {
                $sum: { $cond: [{ $eq: ['$status', 'delivered'] }, 1, 0] },
              },
              inTransit: {
                $sum: { $cond: [{ $eq: ['$status', 'in_transit'] }, 1, 0] },
              },
              pending: {
                $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] },
              },
              failed: {
                $sum: { $cond: [{ $eq: ['$status', 'failed'] }, 1, 0] },
              },
              returned: {
                $sum: { $cond: [{ $eq: ['$status', 'returned'] }, 1, 0] },
              },
              delayed: {
                $sum: {
                  $cond: [
                    {
                      $and: [
                        { $in: ['$status', ACTIVE_NON_TERMINAL_STATUSES] },
                        { $lt: ['$expectedDeliveryAt', now] },
                      ],
                    },
                    1,
                    0,
                  ],
                },
              },
            },
          },
        ],
        statusCounts: [
          {
            $group: {
              _id: '$status',
              count: { $sum: 1 },
            },
          },
        ],
        performanceScheduled: [
          { $match: { createdAt: { $gte: perfStart } } },
          {
            $group: {
              _id: {
                $dateToString: {
                  format: '%Y-%m-%d',
                  date: '$createdAt',
                  timezone: timezoneStr,
                },
              },
              count: { $sum: 1 },
            },
          },
        ],
        performanceCompleted: [
          {
            $match: {
              status: 'delivered',
              $expr: {
                $gte: [{ $ifNull: ['$deliveredAt', '$updatedAt'] }, perfStart],
              },
            },
          },
          {
            $group: {
              _id: {
                $dateToString: {
                  format: '%Y-%m-%d',
                  date: { $ifNull: ['$deliveredAt', '$updatedAt'] },
                  timezone: timezoneStr,
                },
              },
              count: { $sum: 1 },
            },
          },
        ],
        weeklyScheduled: [
          {
            $match: {
              createdAt: { $gte: startOfWeek, $lte: endOfWeek },
            },
          },
          {
            $group: {
              _id: {
                $dateToString: {
                  format: '%Y-%m-%d',
                  date: '$createdAt',
                  timezone: timezoneStr,
                },
              },
              count: { $sum: 1 },
            },
          },
        ],
        weeklyDelivered: [
          {
            $match: {
              status: 'delivered',
              $expr: {
                $and: [
                  {
                    $gte: [
                      { $ifNull: ['$deliveredAt', '$updatedAt'] },
                      startOfWeek,
                    ],
                  },
                  {
                    $lte: [
                      { $ifNull: ['$deliveredAt', '$updatedAt'] },
                      endOfWeek,
                    ],
                  },
                ],
              },
            },
          },
          {
            $group: {
              _id: {
                $dateToString: {
                  format: '%Y-%m-%d',
                  date: { $ifNull: ['$deliveredAt', '$updatedAt'] },
                  timezone: timezoneStr,
                },
              },
              count: { $sum: 1 },
            },
          },
        ],
        weeklyExceptions: [
          {
            $match: {
              $or: [
                {
                  status: 'failed',
                  updatedAt: { $gte: startOfWeek, $lte: endOfWeek },
                },
                {
                  status: { $in: ACTIVE_NON_TERMINAL_STATUSES },
                  expectedDeliveryAt: {
                    $gte: startOfWeek,
                    $lt: now,
                    $lte: endOfWeek,
                  },
                },
              ],
            },
          },
          {
            $group: {
              _id: {
                $dateToString: {
                  format: '%Y-%m-%d',
                  date: {
                    $cond: [
                      { $eq: ['$status', 'failed'] },
                      '$updatedAt',
                      '$expectedDeliveryAt',
                    ],
                  },
                  timezone: timezoneStr,
                },
              },
              count: { $sum: 1 },
            },
          },
        ],
      },
    },
  ]);

  const rawSummary = aggregationResult?.summary?.[0] || {};
  const summary = {
    totalDeliveries: rawSummary.totalDeliveries || 0,
    deliveredSuccessfully: rawSummary.deliveredSuccessfully || 0,
    inTransit: rawSummary.inTransit || 0,
    pending: rawSummary.pending || 0,
    failed: rawSummary.failed || 0,
    returned: rawSummary.returned || 0,
    delayed: rawSummary.delayed || 0,
  };

  // Status distribution ordered meaningfully
  const statusOrder = [
    'delivered',
    'in_transit',
    'picked_up',
    'assigned',
    'accepted',
    'pending',
    'failed',
    'returned',
    'cancelled',
  ];
  const countMap = new Map(
    (aggregationResult?.statusCounts || []).map((item) => [
      item._id,
      item.count,
    ])
  );
  const statusDistribution = statusOrder
    .filter((status) => (countMap.get(status) || 0) > 0)
    .map((status) => ({
      status,
      name: STATUS_META[status]?.label || status,
      value: countMap.get(status) || 0,
      color: STATUS_META[status]?.color || '#64748b',
    }));

  // Performance overview (14 days)
  const perfSchedMap = new Map(
    (aggregationResult?.performanceScheduled || []).map((i) => [i._id, i.count])
  );
  const perfCompMap = new Map(
    (aggregationResult?.performanceCompleted || []).map((i) => [i._id, i.count])
  );
  const performanceOverview = perfDays.map(({ dateKey, day }) => ({
    date: dateKey,
    day,
    scheduled: perfSchedMap.get(dateKey) || 0,
    completed: perfCompMap.get(dateKey) || 0,
  }));

  // Weekly activity (Mon-Sun current week)
  const weekSchedMap = new Map(
    (aggregationResult?.weeklyScheduled || []).map((i) => [i._id, i.count])
  );
  const weekDelMap = new Map(
    (aggregationResult?.weeklyDelivered || []).map((i) => [i._id, i.count])
  );
  const weekExcMap = new Map(
    (aggregationResult?.weeklyExceptions || []).map((i) => [i._id, i.count])
  );
  const weeklyActivity = weekDays.map(({ dateKey, day }) => ({
    date: dateKey,
    day,
    scheduled: weekSchedMap.get(dateKey) || 0,
    delivered: weekDelMap.get(dateKey) || 0,
    exceptions: weekExcMap.get(dateKey) || 0,
  }));

  // Recent deliveries (latest 8)
  const recentRaw = await Delivery.find(baseMatch)
    .select(
      'trackingId customerName customerPhone pickupAddress deliveryAddress packageDescription packageWeight priority status expectedDeliveryAt deliveredAt createdAt'
    )
    .sort({ createdAt: -1, _id: -1 })
    .limit(8)
    .lean();

  const recentDeliveries = await attachAssignedDriversToRecent(recentRaw);

  return {
    summary,
    statusDistribution,
    performanceOverview,
    weeklyActivity,
    recentDeliveries,
    generatedAt: now.toISOString(),
  };
};
