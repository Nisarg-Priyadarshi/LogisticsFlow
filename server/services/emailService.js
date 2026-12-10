import nodemailer from 'nodemailer';
import env from '../config/env.js';
import ApiError from '../utils/ApiError.js';

const AUTH_ERROR_CODES = new Set(['EAUTH']);
const CONNECTION_ERROR_CODES = new Set([
  'ECONNECTION',
  'ETIMEDOUT',
  'ESOCKET',
  'ENOTFOUND',
  'ECONNREFUSED',
  'EHOSTUNREACH',
  'EAI_AGAIN',
]);
const RECIPIENT_ERROR_CODES = new Set(['EENVELOPE']);

const getSmtpConfig = () => {
  const host = (process.env.SMTP_HOST || env.smtp.host || 'smtp.gmail.com').trim();
  const port = Number(process.env.SMTP_PORT || env.smtp.port) || 587;
  const secure =
    process.env.SMTP_SECURE !== undefined
      ? process.env.SMTP_SECURE === 'true'
      : env.smtp.secure;
  const user = (process.env.SMTP_USER || env.smtp.user || '').trim();
  const pass = (process.env.SMTP_PASS || env.smtp.pass || '').trim();
  const from = (
    process.env.SMTP_FROM ||
    env.smtp.from ||
    user
  ).trim();

  return { host, port, secure, user, pass, from };
};

export const isSmtpConfigured = () => {
  const cfg = getSmtpConfig();
  return Boolean(cfg.host && cfg.port && cfg.user && cfg.pass);
};

let customTransportFactory = null;

/**
 * Allows automated tests to inject a mock Nodemailer-compatible transport
 * without mutating production transport logic.
 */
export const setMailTransportFactoryForTesting = (factory) => {
  customTransportFactory = factory;
};

const createMailTransporter = () => {
  const cfg = getSmtpConfig();

  if (customTransportFactory) {
    return { transporter: customTransportFactory(cfg), config: cfg };
  }

  if (!cfg.host || !cfg.port || !cfg.user || !cfg.pass) {
    throw new ApiError(
      503,
      'Email OTP service is not configured on the server. Please contact an administrator.'
    );
  }

  const transporter = nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    requireTLS: !cfg.secure,
    auth: {
      user: cfg.user,
      pass: cfg.pass,
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });

  return { transporter, config: cfg };
};

const mapSmtpErrorToApiError = (error) => {
  if (error instanceof ApiError) {
    return error;
  }

  const code = String(error?.code || '').toUpperCase();
  const responseCode = Number(error?.responseCode || 0);

  if (AUTH_ERROR_CODES.has(code) || responseCode === 535) {
    return new ApiError(
      502,
      'Unable to send verification email due to email server authentication failure. Please contact an administrator.'
    );
  }

  if (
    RECIPIENT_ERROR_CODES.has(code) ||
    [550, 551, 553, 554].includes(responseCode)
  ) {
    return new ApiError(
      400,
      'Customer email address was rejected by the mail server. Please update the customer email and try again.'
    );
  }

  if (CONNECTION_ERROR_CODES.has(code)) {
    return new ApiError(
      503,
      'Email delivery service is temporarily unreachable. Please try again in a moment.'
    );
  }

  return new ApiError(
    502,
    'Failed to deliver verification email to the customer. Please try again shortly.'
  );
};

export const verifySmtpConnection = async ({ silentIfUnconfigured = false } = {}) => {
  if (!isSmtpConfigured()) {
    if (!silentIfUnconfigured) {
      console.warn('SMTP verification skipped: SMTP credentials are not configured.');
    }
    return { configured: false, verified: false };
  }

  try {
    const { transporter } = createMailTransporter();
    await transporter.verify();
    console.log('SMTP transport verified and ready for email delivery.');
    return { configured: true, verified: true };
  } catch (error) {
    const safeError = mapSmtpErrorToApiError(error);
    console.warn(`SMTP verification warning: ${safeError.message}`);
    return { configured: true, verified: false, message: safeError.message };
  }
};

export const sendMail = async ({ to, subject, text, html }) => {
  if (typeof to !== 'string' || !/^\S+@\S+\.\S+$/.test(to.trim())) {
    throw new ApiError(400, 'A valid recipient email address is required.');
  }

  const { transporter, config } = createMailTransporter();
  const fromAddress = config.from || config.user;
  const formattedFrom =
    fromAddress && !fromAddress.includes('<')
      ? `"LogisticsFlow" <${fromAddress}>`
      : fromAddress;

  try {
    const info = await transporter.sendMail({
      from: formattedFrom,
      to: to.trim().toLowerCase(),
      subject,
      text,
      html,
    });

    if (Array.isArray(info?.rejected) && info.rejected.length > 0) {
      throw new ApiError(
        400,
        'Customer email address was rejected by the mail server. Please update the customer email and try again.'
      );
    }

    return {
      messageId: info?.messageId || null,
      accepted: Array.isArray(info?.accepted) ? info.accepted.length : 1,
    };
  } catch (error) {
    throw mapSmtpErrorToApiError(error);
  }
};
