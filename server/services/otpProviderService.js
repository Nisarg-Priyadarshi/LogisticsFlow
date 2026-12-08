import env from '../config/env.js';

/**
 * Modular OTP delivery provider.
 * Currently simulates SMS delivery in non-production environments by printing
 * to the development server console. Can be replaced with Twilio/AWS SNS later.
 */
export const sendDeliveryOtp = async ({
  recipientPhone,
  recipientName,
  trackingId,
  otp,
  expiresInMinutes = 5,
}) => {
  if (!env.isProduction) {
    console.log(
      `[OTP_SIMULATOR] Tracking: ${trackingId} | Recipient: ${recipientName} (${recipientPhone}) | OTP: ${otp} | Expires in ${expiresInMinutes} min`
    );
  }

  return {
    provider: 'simulated',
    delivered: true,
    channel: env.isProduction ? 'disabled_in_prod_stub' : 'dev_console',
  };
};
