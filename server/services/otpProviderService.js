import { sendMail } from './emailService.js';
import { maskEmailAddress } from '../utils/otpState.js';

const escapeHtml = (value = '') =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const buildOtpEmailContent = ({
  recipientName,
  trackingId,
  otp,
  expiresInMinutes = 5,
}) => {
  const safeName = escapeHtml(recipientName || 'Valued Customer');
  const safeTracking = escapeHtml(trackingId || 'Delivery');
  const safeOtp = escapeHtml(otp);

  const subject = `LogisticsFlow Delivery Verification Code (${trackingId})`;

  const text = [
    `Hello ${recipientName || 'Valued Customer'},`,
    '',
    `Your LogisticsFlow driver is ready to complete delivery ${trackingId}.`,
    `Your one-time delivery verification code (OTP) is: ${otp}`,
    '',
    `This code expires in ${expiresInMinutes} minutes.`,
    'Please share this 6-digit code only with your LogisticsFlow delivery driver upon receiving your parcel.',
    '',
    'If you did not expect a delivery, please ignore this email.',
  ].join('\n');

  const html = `
    <div style="background-color:#f8fafc;padding:24px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a;">
      <div style="max-width:520px;margin:0 auto;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden;">
        <div style="background-color:#0b172a;padding:20px 24px;color:#ffffff;">
          <div style="font-size:16px;font-weight:700;letter-spacing:-0.01em;">LogisticsFlow</div>
          <div style="font-size:12px;color:#94a3b8;margin-top:2px;">Delivery Verification</div>
        </div>
        <div style="padding:24px;">
          <p style="margin:0 0 12px;font-size:14px;line-height:1.5;color:#334155;">
            Hello <strong>${safeName}</strong>,
          </p>
          <p style="margin:0 0 18px;font-size:14px;line-height:1.5;color:#475569;">
            Your driver is completing parcel delivery <strong style="color:#0f172a;">${safeTracking}</strong>. Provide the verification code below to confirm parcel receipt:
          </p>
          <div style="background-color:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;padding:18px;text-align:center;margin:0 0 18px;">
            <div style="font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:0.08em;color:#1d4ed8;margin-bottom:6px;">
              One-Time Verification Code
            </div>
            <div style="font-size:32px;font-weight:700;letter-spacing:0.22em;color:#0f172a;font-variant-numeric:tabular-nums;">
              ${safeOtp}
            </div>
            <div style="font-size:12px;color:#475569;margin-top:8px;">
              Expires in <strong>${expiresInMinutes} minutes</strong>
            </div>
          </div>
          <p style="margin:0;font-size:12px;line-height:1.5;color:#64748b;">
            For your security, share this code only with your LogisticsFlow driver at parcel handover. Never forward this message.
          </p>
        </div>
      </div>
    </div>
  `;

  return { subject, text, html };
};

/**
 * Production OTP delivery provider using Nodemailer Gmail SMTP.
 * OTP values are never logged or returned in API responses.
 */
export const sendDeliveryOtp = async ({
  recipientEmail,
  recipientName,
  trackingId,
  otp,
  expiresInMinutes = 5,
}) => {
  const { subject, text, html } = buildOtpEmailContent({
    recipientName,
    trackingId,
    otp,
    expiresInMinutes,
  });

  const mailResult = await sendMail({
    to: recipientEmail,
    subject,
    text,
    html,
  });

  return {
    provider: 'gmail_smtp',
    channel: 'email',
    delivered: true,
    maskedEmail: maskEmailAddress(recipientEmail),
    messageId: mailResult.messageId,
  };
};
