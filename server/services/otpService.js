import crypto from 'node:crypto';
import bcrypt from 'bcrypt';
import {
  Assignment,
  Delivery,
  StatusHistory,
} from '../models/index.js';
import {
  getAuthenticatedDriverProfile,
  validateObjectId,
} from './driverAccessService.js';
import { sendDeliveryOtp } from './otpProviderService.js';
import { getTrackingDetailForUser } from './trackingService.js';
import { notifyOperationsUsers } from './notificationService.js';
import ApiError from '../utils/ApiError.js';
import {
  buildSafeOtpState,
  isValidEmailAddress,
  MAX_OTP_ATTEMPTS,
  MAX_OTP_RESENDS,
  OTP_EXPIRY_MS,
  OTP_RESEND_COOLDOWN_MS,
} from '../utils/otpState.js';

const OTP_SALT_ROUNDS = 10;

const generateSecureSixDigitOtp = () =>
  crypto.randomInt(100000, 1000000).toString();

const assertDriverEligibleForDeliveryOtp = async (deliveryId, user) => {
  validateObjectId(deliveryId, 'deliveryId');

  if (user.role !== 'driver') {
    throw new ApiError(
      403,
      'Access denied. Only the assigned driver can request or verify delivery OTPs.'
    );
  }

  const driver = await getAuthenticatedDriverProfile(user._id);
  const activeAssignment = await Assignment.findOne({
    deliveryId,
    driverId: driver._id,
    assignmentStatus: { $in: ['accepted', 'completed'] },
  });

  if (!activeAssignment) {
    throw new ApiError(
      403,
      'Access denied. You are not the active assigned driver for this delivery.'
    );
  }

  return { driver, activeAssignment };
};

const issueOtpInternal = async ({ deliveryId, user, isResend }) => {
  await assertDriverEligibleForDeliveryOtp(deliveryId, user);

  const delivery = await Delivery.findById(deliveryId).select(
    '+otpHash +otpExpiresAt +otpAttempts +otpResendCount +otpLastSentAt'
  );
  if (!delivery) {
    throw new ApiError(404, 'Delivery not found.');
  }

  if (delivery.otpVerified || delivery.status === 'delivered') {
    throw new ApiError(409, 'This delivery has already been OTP-verified.');
  }

  if (delivery.status !== 'in_transit') {
    throw new ApiError(
      400,
      `OTP can only be generated for "in_transit" deliveries. Current status is "${delivery.status}".`
    );
  }

  if (!isValidEmailAddress(delivery.customerEmail)) {
    throw new ApiError(
      400,
      'Customer email is missing or invalid. Please ask an admin or manager to add a valid customer email before requesting an OTP.'
    );
  }

  const now = new Date();
  const hasBeenSentBefore = Boolean(delivery.otpLastSentAt);

  if (isResend && !hasBeenSentBefore) {
    throw new ApiError(
      400,
      'Please request an initial OTP before attempting to resend.'
    );
  }

  // Enforce cooldown & resend limits whenever an OTP was previously sent
  if (hasBeenSentBefore) {
    const elapsedMs = now.getTime() - new Date(delivery.otpLastSentAt).getTime();
    if (elapsedMs < OTP_RESEND_COOLDOWN_MS) {
      const waitSeconds = Math.ceil((OTP_RESEND_COOLDOWN_MS - elapsedMs) / 1000);
      throw new ApiError(
        429,
        `Please wait ${waitSeconds} second(s) before requesting another OTP.`
      );
    }

    if ((delivery.otpResendCount || 0) >= MAX_OTP_RESENDS) {
      throw new ApiError(
        429,
        `Maximum OTP resend limit (${MAX_OTP_RESENDS}) reached for this delivery.`
      );
    }
  }

  const previousSnapshot = {
    otpAttempts: delivery.otpAttempts || 0,
    otpResendCount: delivery.otpResendCount || 0,
    otpLastSentAt: delivery.otpLastSentAt || null,
  };

  const otp = generateSecureSixDigitOtp();
  const otpHash = await bcrypt.hash(otp, OTP_SALT_ROUNDS);
  const expiresAt = new Date(now.getTime() + OTP_EXPIRY_MS);
  const nextResendCount = hasBeenSentBefore
    ? (delivery.otpResendCount || 0) + 1
    : 0;

  // Atomic conditional update to prevent concurrent request/resend races
  const updateFilter = {
    _id: delivery._id,
    status: 'in_transit',
    otpVerified: false,
    ...(hasBeenSentBefore
      ? {
          otpLastSentAt: delivery.otpLastSentAt,
          otpResendCount: delivery.otpResendCount || 0,
        }
      : { otpLastSentAt: null }),
  };

  const updated = await Delivery.findOneAndUpdate(
    updateFilter,
    {
      $set: {
        otpHash,
        otpExpiresAt: expiresAt,
        otpAttempts: 0,
        otpResendCount: nextResendCount,
        otpLastSentAt: now,
      },
    },
    { new: true }
  ).select('+otpHash +otpExpiresAt +otpAttempts +otpResendCount +otpLastSentAt');

  if (!updated) {
    throw new ApiError(
      409,
      'Concurrent OTP request detected. Please refresh and try again.'
    );
  }

  try {
    await sendDeliveryOtp({
      recipientEmail: updated.customerEmail,
      recipientName: updated.customerName,
      trackingId: updated.trackingId,
      otp,
      expiresInMinutes: 5,
    });
  } catch (error) {
    // Roll back undelivered OTP so no unverified active OTP remains and cooldown/resend counters stay accurate
    await Delivery.findOneAndUpdate(
      { _id: updated._id, otpHash },
      {
        $set: {
          otpHash: null,
          otpExpiresAt: null,
          otpAttempts: previousSnapshot.otpAttempts,
          otpResendCount: previousSnapshot.otpResendCount,
          otpLastSentAt: previousSnapshot.otpLastSentAt,
        },
      }
    );
    throw error;
  }

  return {
    trackingId: updated.trackingId,
    otpState: buildSafeOtpState(updated, now),
  };
};

export const requestDeliveryOtp = async (deliveryId, user) => {
  return issueOtpInternal({ deliveryId, user, isResend: false });
};

export const resendDeliveryOtp = async (deliveryId, user) => {
  return issueOtpInternal({ deliveryId, user, isResend: true });
};

export const verifyDeliveryOtp = async (deliveryId, otpInput, user) => {
  const { activeAssignment } = await assertDriverEligibleForDeliveryOtp(
    deliveryId,
    user
  );

  if (typeof otpInput !== 'string' || !/^\d{6}$/.test(otpInput.trim())) {
    throw new ApiError(400, 'Please enter a valid 6-digit numeric OTP.');
  }
  const cleanOtp = otpInput.trim();

  const delivery = await Delivery.findById(deliveryId).select(
    '+otpHash +otpExpiresAt +otpAttempts +otpResendCount +otpLastSentAt'
  );
  if (!delivery) {
    throw new ApiError(404, 'Delivery not found.');
  }

  if (delivery.otpVerified || delivery.status === 'delivered') {
    throw new ApiError(409, 'Delivery has already been verified and completed.');
  }

  if (delivery.status !== 'in_transit') {
    throw new ApiError(
      400,
      `OTP verification requires delivery status "in_transit". Current status is "${delivery.status}".`
    );
  }

  if (!delivery.otpHash || !delivery.otpExpiresAt) {
    throw new ApiError(
      400,
      'No active OTP found for this delivery. Please request a new OTP.'
    );
  }

  const now = new Date();

  if (now.getTime() > new Date(delivery.otpExpiresAt).getTime()) {
    await Delivery.findByIdAndUpdate(delivery._id, {
      $set: { otpHash: null, otpExpiresAt: null },
    });
    throw new ApiError(400, 'OTP has expired. Please request a new OTP.');
  }

  if ((delivery.otpAttempts || 0) >= MAX_OTP_ATTEMPTS) {
    await Delivery.findByIdAndUpdate(delivery._id, {
      $set: { otpHash: null, otpExpiresAt: null },
    });
    throw new ApiError(
      429,
      `Maximum incorrect OTP attempts (${MAX_OTP_ATTEMPTS}) exceeded. Please request a new OTP.`
    );
  }

  const isMatch = await bcrypt.compare(cleanOtp, delivery.otpHash);

  if (!isMatch) {
    const incremented = await Delivery.findOneAndUpdate(
      {
        _id: delivery._id,
        status: 'in_transit',
        otpVerified: false,
        otpHash: delivery.otpHash,
        otpAttempts: { $lt: MAX_OTP_ATTEMPTS },
      },
      { $inc: { otpAttempts: 1 } },
      { new: true }
    ).select('+otpAttempts');

    if (!incremented) {
      throw new ApiError(
        409,
        'OTP state changed during verification. Please request a new OTP.'
      );
    }

    if (incremented.otpAttempts >= MAX_OTP_ATTEMPTS) {
      await Delivery.findByIdAndUpdate(delivery._id, {
        $set: { otpHash: null, otpExpiresAt: null },
      });
      throw new ApiError(
        429,
        `Invalid OTP. Maximum attempts (${MAX_OTP_ATTEMPTS}) reached; this OTP is now invalidated. Please request a new OTP.`
      );
    }

    const remaining = MAX_OTP_ATTEMPTS - incremented.otpAttempts;
    throw new ApiError(
      400,
      `Incorrect OTP. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`
    );
  }

  // Correct OTP -> atomically complete delivery & clear OTP secrets
  const completedDelivery = await Delivery.findOneAndUpdate(
    {
      _id: delivery._id,
      status: 'in_transit',
      otpVerified: false,
      otpHash: delivery.otpHash,
      otpAttempts: { $lt: MAX_OTP_ATTEMPTS },
      otpExpiresAt: { $gt: now },
    },
    {
      $set: {
        status: 'delivered',
        deliveredAt: now,
        otpVerified: true,
        otpVerifiedAt: now,
        otpHash: null,
        otpExpiresAt: null,
        otpAttempts: 0,
      },
    },
    { new: true }
  );

  if (!completedDelivery) {
    throw new ApiError(
      409,
      'OTP already used, expired, or superseded by a newer request.'
    );
  }

  await Promise.all([
    Assignment.findByIdAndUpdate(activeAssignment._id, {
      $set: { assignmentStatus: 'completed' },
    }),
    StatusHistory.create({
      deliveryId: delivery._id,
      previousStatus: 'in_transit',
      newStatus: 'delivered',
      updatedBy: user._id,
      note: `Delivered and verified via customer OTP by ${user.name}`,
      timestamp: now,
    }),
    notifyOperationsUsers({
      title: 'Delivery Completed',
      message: `Delivery ${completedDelivery.trackingId} for ${completedDelivery.customerName} was completed and OTP-verified by ${user.name}.`,
      type: 'delivery_completed',
      relatedDeliveryId: completedDelivery._id,
      eventKey: `delivered:${completedDelivery._id}:${now.getTime()}`,
    }),
  ]);

  return getTrackingDetailForUser(delivery._id.toString(), user);
};
