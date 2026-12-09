import { Delivery, Driver } from '../models/index.js';
import ApiError from '../utils/ApiError.js';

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

const VALID_PRESETS = ['today', '7d', '30d', 'this_month', 'custom'];
const DATE_INPUT_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const MAX_CUSTOM_RANGE_DAYS = 366;

const toLocalDateKey = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const parseLocalDateString = (value, label) => {
  if (typeof value !== 'string' || !DATE_INPUT_REGEX.test(value.trim())) {
    throw new ApiError(400, `${label} must be a valid date in YYYY-MM-DD format.`);
  }
  const [year, month, day] = value.trim().split('-').map(Number);
  const parsed = new Date(year, month - 1, day, 0, 0, 0, 0);
  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    throw new ApiError(400, `${label} is not a valid calendar date.`);
  }
  return parsed;
};

const formatDisplayDate = (date) =>
  date.toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  });

const formatAxisDay = (date) =>
  date.toLocaleDateString('en-US', { month: 'short', day: '2-digit' });

const getTimezoneOffsetString = (date) => {
  const serverTzOffsetMinutes = -date.getTimezoneOffset();
  const tzSign = serverTzOffsetMinutes >= 0 ? '+' : '-';
  const absOffset = Math.abs(serverTzOffsetMinutes);
  const tzHours = String(Math.floor(absOffset / 60)).padStart(2, '0');
  const tzMins = String(absOffset % 60).padStart(2, '0');
  return `${tzSign}${tzHours}:${tzMins}`;
};

export const resolveAnalyticsDateRange = (query = {}, now = new Date()) => {
  const preset =
    typeof query.range === 'string' && query.range.trim()
      ? query.range.trim().toLowerCase()
      : '30d';

  if (!VALID_PRESETS.includes(preset)) {
    throw new ApiError(
      400,
      `Invalid date range preset. Must be one of: ${VALID_PRESETS.join(', ')}.`
    );
  }

  let start;
  let end;
  let presetLabel;

  const todayStart = new Date(now);
  todayStart.setHours(0, 0, 0, 0);

  const todayEnd = new Date(now);
  todayEnd.setHours(23, 59, 59, 999);

  if (preset === 'today') {
    start = todayStart;
    end = todayEnd;
    presetLabel = 'Today';
  } else if (preset === '7d') {
    start = new Date(todayStart);
    start.setDate(start.getDate() - 6);
    end = todayEnd;
    presetLabel = 'Last 7 Days';
  } else if (preset === '30d') {
    start = new Date(todayStart);
    start.setDate(start.getDate() - 29);
    end = todayEnd;
    presetLabel = 'Last 30 Days';
  } else if (preset === 'this_month') {
    start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    end = todayEnd;
    presetLabel = 'This Month';
  } else {
    if (!query.startDate || !query.endDate) {
      throw new ApiError(
        400,
        'Both startDate and endDate are required for a custom date range.'
      );
    }
    start = parseLocalDateString(query.startDate, 'startDate');
    end = parseLocalDateString(query.endDate, 'endDate');
    end.setHours(23, 59, 59, 999);

    if (start.getTime() > end.getTime()) {
      throw new ApiError(
        400,
        'startDate must be earlier than or equal to endDate.'
      );
    }

    const totalDays = Math.ceil((end.getTime() - start.getTime()) / 86400000);
    if (totalDays > MAX_CUSTOM_RANGE_DAYS) {
      throw new ApiError(
        400,
        `Custom date range cannot exceed ${MAX_CUSTOM_RANGE_DAYS} days.`
      );
    }
    presetLabel = 'Custom Date Range';
  }

  const days = [];
  const cursor = new Date(start);
  while (cursor.getTime() <= end.getTime()) {
    days.push({
      dateKey: toLocalDateKey(cursor),
      day: formatAxisDay(cursor),
    });
    cursor.setDate(cursor.getDate() + 1);
  }

  return {
    preset,
    presetLabel,
    label:
      toLocalDateKey(start) === toLocalDateKey(end)
        ? formatDisplayDate(start)
        : `${formatDisplayDate(start)} - ${formatDisplayDate(end)}`,
    start,
    end,
    startDateKey: toLocalDateKey(start),
    endDateKey: toLocalDateKey(end),
    timezoneStr: getTimezoneOffsetString(now),
    days,
  };
};

export const getAnalyticsReport = async (query = {}) => {
  const now = new Date();
  const rangeInfo = resolveAnalyticsDateRange(query, now);
  const { start, end, timezoneStr, days } = rangeInfo;

  const dateFilter = {
    createdAt: {
      $gte: start,
      $lte: end,
    },
  };

  const [deliveryAggList, driverPerformanceAgg, activeDrivers] = await Promise.all([
    Delivery.aggregate([
      { $match: dateFilter },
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
                failedDeliveries: {
                  $sum: { $cond: [{ $eq: ['$status', 'failed'] }, 1, 0] },
                },
                returnedDeliveries: {
                  $sum: { $cond: [{ $eq: ['$status', 'returned'] }, 1, 0] },
                },
                pendingDeliveries: {
                  $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] },
                },
                inTransitDeliveries: {
                  $sum: { $cond: [{ $eq: ['$status', 'in_transit'] }, 1, 0] },
                },
                assignedOrPickedUpDeliveries: {
                  $sum: {
                    $cond: [
                      { $in: ['$status', ['assigned', 'accepted', 'picked_up']] },
                      1,
                      0,
                    ],
                  },
                },
                cancelledDeliveries: {
                  $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] },
                },
                delayedDeliveries: {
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
          dailyBreakdown: [
            {
              $group: {
                _id: {
                  $dateToString: {
                    format: '%Y-%m-%d',
                    date: '$createdAt',
                    timezone: timezoneStr,
                  },
                },
                total: { $sum: 1 },
                delivered: {
                  $sum: { $cond: [{ $eq: ['$status', 'delivered'] }, 1, 0] },
                },
                failed: {
                  $sum: { $cond: [{ $eq: ['$status', 'failed'] }, 1, 0] },
                },
                returned: {
                  $sum: { $cond: [{ $eq: ['$status', 'returned'] }, 1, 0] },
                },
                inTransit: {
                  $sum: { $cond: [{ $eq: ['$status', 'in_transit'] }, 1, 0] },
                },
                pending: {
                  $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] },
                },
              },
            },
          ],
        },
      },
    ]),
    // Attribute each delivery at most once to its latest non-declined assignment
    Delivery.aggregate([
      { $match: dateFilter },
      {
        $lookup: {
          from: 'assignments',
          let: { deliveryId: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ['$deliveryId', '$$deliveryId'] },
                assignmentStatus: { $ne: 'declined' },
              },
            },
            { $sort: { assignedAt: -1, createdAt: -1, _id: -1 } },
            { $limit: 1 },
            { $project: { driverId: 1, assignmentStatus: 1 } },
          ],
          as: 'latestAssignment',
        },
      },
      { $unwind: '$latestAssignment' },
      {
        $group: {
          _id: '$latestAssignment.driverId',
          totalAssignedDeliveries: { $sum: 1 },
          successfullyDelivered: {
            $sum: { $cond: [{ $eq: ['$status', 'delivered'] }, 1, 0] },
          },
          failedDeliveries: {
            $sum: { $cond: [{ $eq: ['$status', 'failed'] }, 1, 0] },
          },
          returnedDeliveries: {
            $sum: { $cond: [{ $eq: ['$status', 'returned'] }, 1, 0] },
          },
          inTransitDeliveries: {
            $sum: { $cond: [{ $eq: ['$status', 'in_transit'] }, 1, 0] },
          },
        },
      },
    ]),
    Driver.find()
      .select('vehicleType vehicleNumber availability userId')
      .populate('userId', 'name email isActive')
      .lean(),
  ]);

  const rawAgg = deliveryAggList?.[0] || {};
  const rawSummary = rawAgg.summary?.[0] || {};
  const totalDeliveries = rawSummary.totalDeliveries || 0;
  const deliveredSuccessfully = rawSummary.deliveredSuccessfully || 0;
  const failedDeliveries = rawSummary.failedDeliveries || 0;
  const returnedDeliveries = rawSummary.returnedDeliveries || 0;
  const pendingDeliveries = rawSummary.pendingDeliveries || 0;
  const inTransitDeliveries = rawSummary.inTransitDeliveries || 0;
  const assignedOrPickedUpDeliveries = rawSummary.assignedOrPickedUpDeliveries || 0;
  const cancelledDeliveries = rawSummary.cancelledDeliveries || 0;
  const delayedDeliveries = rawSummary.delayedDeliveries || 0;

  const deliverySuccessRate =
    totalDeliveries > 0
      ? Number(((deliveredSuccessfully / totalDeliveries) * 100).toFixed(1))
      : 0;

  const summary = {
    totalDeliveries,
    deliveredSuccessfully,
    failedDeliveries,
    returnedDeliveries,
    pendingDeliveries,
    inTransitDeliveries,
    assignedOrPickedUpDeliveries,
    cancelledDeliveries,
    delayedDeliveries,
    deliverySuccessRate,
  };

  // Status distribution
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
    (rawAgg.statusCounts || []).map((item) => [item._id, item.count])
  );
  const statusDistribution = statusOrder
    .filter((status) => (countMap.get(status) || 0) > 0)
    .map((status) => ({
      status,
      name: STATUS_META[status]?.label || status,
      value: countMap.get(status) || 0,
      color: STATUS_META[status]?.color || '#64748b',
    }));

  // Daily trend series across every day in the selected range
  const dailyMap = new Map(
    (rawAgg.dailyBreakdown || []).map((item) => [item._id, item])
  );
  const dailyTrends = days.map(({ dateKey, day }) => {
    const bucket = dailyMap.get(dateKey);
    return {
      date: dateKey,
      day,
      total: bucket?.total || 0,
      delivered: bucket?.delivered || 0,
      failed: bucket?.failed || 0,
      returned: bucket?.returned || 0,
      inTransit: bucket?.inTransit || 0,
      pending: bucket?.pending || 0,
    };
  });

  // Merge per-driver performance metrics with full active driver roster
  const driverStatsMap = new Map(
    driverPerformanceAgg.map((row) => [String(row._id), row])
  );

  const rosterRows = [];
  const seenDriverIds = new Set();

  for (const driver of activeDrivers) {
    if (driver.userId?.isActive === false) continue;
    const driverIdStr = driver._id.toString();
    seenDriverIds.add(driverIdStr);
    const metrics = driverStatsMap.get(driverIdStr) || {};
    const totalAssigned = metrics.totalAssignedDeliveries || 0;
    const delivered = metrics.successfullyDelivered || 0;
    const failed = metrics.failedDeliveries || 0;
    const returned = metrics.returnedDeliveries || 0;
    const inTransit = metrics.inTransitDeliveries || 0;

    rosterRows.push({
      driverId: driverIdStr,
      driverName: driver.userId?.name || 'Driver',
      vehicleType: driver.vehicleType || '',
      vehicleNumber: driver.vehicleNumber || '—',
      availability: driver.availability || 'available',
      totalAssignedDeliveries: totalAssigned,
      successfullyDelivered: delivered,
      failedDeliveries: failed,
      returnedDeliveries: returned,
      inTransitDeliveries: inTransit,
      deliverySuccessRate:
        totalAssigned > 0
          ? Number(((delivered / totalAssigned) * 100).toFixed(1))
          : 0,
    });
  }

  // Include any historical driver IDs referenced by assignments even if deactivated
  const missingDriverIds = [...driverStatsMap.keys()].filter(
    (id) => !seenDriverIds.has(id)
  );
  if (missingDriverIds.length) {
    const extraDrivers = await Driver.find({ _id: { $in: missingDriverIds } })
      .select('vehicleType vehicleNumber availability userId')
      .populate('userId', 'name')
      .lean();
    const extraMap = new Map(extraDrivers.map((d) => [d._id.toString(), d]));

    for (const id of missingDriverIds) {
      const driver = extraMap.get(id);
      const metrics = driverStatsMap.get(id);
      const totalAssigned = metrics.totalAssignedDeliveries || 0;
      const delivered = metrics.successfullyDelivered || 0;
      rosterRows.push({
        driverId: id,
        driverName: driver?.userId?.name || 'Former Driver',
        vehicleType: driver?.vehicleType || '',
        vehicleNumber: driver?.vehicleNumber || '—',
        availability: driver?.availability || 'unavailable',
        totalAssignedDeliveries: totalAssigned,
        successfullyDelivered: delivered,
        failedDeliveries: metrics.failedDeliveries || 0,
        returnedDeliveries: metrics.returnedDeliveries || 0,
        inTransitDeliveries: metrics.inTransitDeliveries || 0,
        deliverySuccessRate:
          totalAssigned > 0
            ? Number(((delivered / totalAssigned) * 100).toFixed(1))
            : 0,
      });
    }
  }

  rosterRows.sort((a, b) => {
    if (b.totalAssignedDeliveries !== a.totalAssignedDeliveries) {
      return b.totalAssignedDeliveries - a.totalAssignedDeliveries;
    }
    if (b.successfullyDelivered !== a.successfullyDelivered) {
      return b.successfullyDelivered - a.successfullyDelivered;
    }
    return a.driverName.localeCompare(b.driverName);
  });

  const driverComparison = rosterRows
    .filter((row) => row.totalAssignedDeliveries > 0)
    .slice(0, 10)
    .map((row) => ({
      driverId: row.driverId,
      name: row.driverName,
      vehicleNumber: row.vehicleNumber,
      assigned: row.totalAssignedDeliveries,
      delivered: row.successfullyDelivered,
      failed: row.failedDeliveries,
      returned: row.returnedDeliveries,
      successRate: row.deliverySuccessRate,
    }));

  return {
    dateRange: {
      preset: rangeInfo.preset,
      presetLabel: rangeInfo.presetLabel,
      label: rangeInfo.label,
      startDate: rangeInfo.startDateKey,
      endDate: rangeInfo.endDateKey,
      dateField: 'createdAt',
      daysCount: rangeInfo.days.length,
    },
    summary,
    statusDistribution,
    dailyTrends,
    driverPerformance: rosterRows,
    driverComparison,
    generatedAt: now.toISOString(),
  };
};
