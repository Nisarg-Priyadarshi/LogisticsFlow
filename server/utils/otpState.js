export const OTP_EXPIRY_MS = 5 * 60 * 1000;
export const OTP_RESEND_COOLDOWN_MS = 60 * 1000;
export const MAX_OTP_ATTEMPTS = 3;
export const MAX_OTP_RESENDS = 3;

const EMAIL_REGEX = /^\S+@\S+\.\S+$/;

export const isValidEmailAddress = (email) =>
  typeof email === 'string' && EMAIL_REGEX.test(email.trim());

export const maskEmailAddress = (email) => {
  if (!isValidEmailAddress(email)) return null;
  const [localPart, domainPart] = email.trim().toLowerCase().split('@');
  if (!localPart || !domainPart) return null;

  let maskedLocal;
  if (localPart.length <= 1) {
    maskedLocal = `${localPart}***`;
  } else if (localPart.length === 2) {
    maskedLocal = `${localPart[0]}*${localPart[1]}`;
  } else {
    maskedLocal = `${localPart.slice(0, 2)}***${localPart.slice(-1)}`;
  }

  return `${maskedLocal}@${domainPart}`;
};

export const buildSafeOtpState = (delivery, now = new Date()) => {
  if (!delivery || delivery.status !== 'in_transit') {
    return null;
  }

  const expiresAt = delivery.otpExpiresAt
    ? new Date(delivery.otpExpiresAt)
    : null;
  const lastSentAt = delivery.otpLastSentAt
    ? new Date(delivery.otpLastSentAt)
    : null;

  const hasActiveOtp = Boolean(
    delivery.otpHash && expiresAt && expiresAt.getTime() > now.getTime()
  );

  const nextResendAt = lastSentAt
    ? new Date(lastSentAt.getTime() + OTP_RESEND_COOLDOWN_MS)
    : null;
  const cooldownRemainingSeconds =
    nextResendAt && nextResendAt.getTime() > now.getTime()
      ? Math.ceil((nextResendAt.getTime() - now.getTime()) / 1000)
      : 0;

  return {
    hasCustomerEmail: isValidEmailAddress(delivery.customerEmail),
    maskedCustomerEmail: maskEmailAddress(delivery.customerEmail),
    hasActiveOtp,
    expiresAt: hasActiveOtp ? expiresAt.toISOString() : null,
    nextResendAvailableAt:
      nextResendAt && cooldownRemainingSeconds > 0
        ? nextResendAt.toISOString()
        : null,
    cooldownRemainingSeconds,
    attemptsUsed: delivery.otpAttempts || 0,
    attemptsRemaining: Math.max(
      0,
      MAX_OTP_ATTEMPTS - (delivery.otpAttempts || 0)
    ),
    resendsUsed: delivery.otpResendCount || 0,
    resendsRemaining: Math.max(
      0,
      MAX_OTP_RESENDS - (delivery.otpResendCount || 0)
    ),
  };
};
