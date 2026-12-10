import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  KeyRound,
  Mail,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import {
  requestDeliveryOtp,
  resendDeliveryOtp,
  verifyDeliveryOtp,
} from '../../services/trackingService';

const formatCountdown = (seconds) => {
  const clamped = Math.max(0, seconds);
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

const getRemainingSeconds = (isoTimestamp) => {
  if (!isoTimestamp) return 0;
  const diff = Math.ceil((new Date(isoTimestamp).getTime() - Date.now()) / 1000);
  return Math.max(0, diff);
};

function OtpVerificationPanel({
  delivery,
  otpState,
  onOtpStateUpdate,
  onVerifiedSuccess,
}) {
  const [otpInput, setOtpInput] = useState('');
  const [isRequesting, setIsRequesting] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const [expirySeconds, setExpirySeconds] = useState(() =>
    getRemainingSeconds(otpState?.expiresAt)
  );
  const [cooldownSeconds, setCooldownSeconds] = useState(() =>
    getRemainingSeconds(otpState?.nextResendAvailableAt)
  );

  useEffect(() => {
    setOtpInput('');
    setFeedback(null);
  }, [delivery?._id]);

  useEffect(() => {
    setExpirySeconds(getRemainingSeconds(otpState?.expiresAt));
    setCooldownSeconds(getRemainingSeconds(otpState?.nextResendAvailableAt));

    const timer = setInterval(() => {
      setExpirySeconds(getRemainingSeconds(otpState?.expiresAt));
      setCooldownSeconds(getRemainingSeconds(otpState?.nextResendAvailableAt));
    }, 1000);

    return () => clearInterval(timer);
  }, [otpState]);

  if (!delivery || delivery.status !== 'in_transit') {
    return null;
  }

  const hasEverRequested =
    Boolean(otpState?.hasActiveOtp) ||
    Boolean(otpState?.nextResendAvailableAt) ||
    (otpState?.resendsUsed || 0) > 0 ||
    (otpState?.attemptsUsed || 0) > 0;

  const maskedEmail =
    otpState?.maskedCustomerEmail || delivery.maskedCustomerEmail || null;
  const hasCustomerEmail =
    otpState?.hasCustomerEmail ??
    delivery.hasCustomerEmail ??
    Boolean(maskedEmail || delivery.customerEmail);

  const isOtpActive = Boolean(otpState?.hasActiveOtp) && expirySeconds > 0;
  const resendsRemaining = otpState?.resendsRemaining ?? 3;
  const attemptsRemaining = otpState?.attemptsRemaining ?? 3;

  const handleRequestOrResend = async (isResend) => {
    if (!hasCustomerEmail) {
      setFeedback({
        type: 'error',
        text: 'Customer email is missing. Ask an administrator or manager to add a valid customer email before requesting an OTP.',
      });
      return;
    }

    setIsRequesting(true);
    setFeedback(null);
    try {
      const response = isResend
        ? await resendDeliveryOtp(delivery._id)
        : await requestDeliveryOtp(delivery._id);
      if (response?.data?.otpState) {
        onOtpStateUpdate(response.data.otpState);
      }
      setOtpInput('');
      const targetMasked =
        response?.data?.otpState?.maskedCustomerEmail || maskedEmail;
      setFeedback({
        type: 'success',
        text: targetMasked
          ? `Verification code emailed to ${targetMasked}. Ask the customer for the 6-digit code.`
          : response?.message ||
            'OTP generated and emailed to customer. Ask the customer for the 6-digit code.',
      });
    } catch (error) {
      setFeedback({
        type: 'error',
        text:
          error?.response?.data?.message ||
          'Unable to send delivery OTP email right now. Please try again.',
      });
    } finally {
      setIsRequesting(false);
    }
  };

  const handleVerify = async (event) => {
    event.preventDefault();
    setFeedback(null);

    const cleaned = otpInput.trim();
    if (!/^\d{6}$/.test(cleaned)) {
      setFeedback({
        type: 'error',
        text: 'Please enter a valid 6-digit numeric OTP.',
      });
      return;
    }

    setIsVerifying(true);
    try {
      const response = await verifyDeliveryOtp(delivery._id, cleaned);
      setOtpInput('');
      setFeedback({
        type: 'success',
        text: response?.message || 'OTP verified. Delivery marked as delivered.',
      });
      if (response?.data) {
        await onVerifiedSuccess(response.data);
      }
    } catch (error) {
      setFeedback({
        type: 'error',
        text:
          error?.response?.data?.message ||
          'OTP verification failed. Please check the code and try again.',
      });
      // Refresh state if attempts hit 3 or OTP expired
      if (
        error?.response?.status === 429 ||
        error?.response?.data?.message?.toLowerCase().includes('expired')
      ) {
        onOtpStateUpdate((prev) =>
          prev
            ? {
                ...prev,
                hasActiveOtp: false,
                expiresAt: null,
                attemptsRemaining: 0,
              }
            : prev
        );
      }
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white">
            <KeyRound className="h-4 w-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="text-sm font-semibold text-slate-900">
                Email OTP Delivery Completion
              </h4>
              {!hasCustomerEmail ? (
                <span className="inline-flex items-center rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-medium text-rose-800">
                  Customer Email Missing
                </span>
              ) : isOtpActive ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-medium text-emerald-800">
                  <Clock className="h-3 w-3" />
                  Expires in {formatCountdown(expirySeconds)}
                </span>
              ) : (
                <span className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                  {hasEverRequested ? 'Request New OTP' : 'OTP Not Requested'}
                </span>
              )}
              {hasCustomerEmail && maskedEmail && (
                <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 ring-1 ring-slate-200">
                  <Mail className="h-3 w-3 text-blue-600" />
                  {isOtpActive ? `Emailed to ${maskedEmail}` : maskedEmail}
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-slate-600">
              {hasCustomerEmail
                ? `Send a one-time 6-digit verification code to the customer's email (${maskedEmail || 'on file'}), then enter it below to complete the delivery.`
                : 'A valid customer email is required to send an OTP. Please ask a manager or administrator to add the customer email to this delivery.'}
            </p>
          </div>
        </div>

        {!hasEverRequested && (
          <button
            type="button"
            disabled={isRequesting || !hasCustomerEmail}
            onClick={() => handleRequestOrResend(false)}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Mail className="h-3.5 w-3.5" />
            {isRequesting ? 'Sending Email...' : 'Request OTP'}
          </button>
        )}
      </div>

      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`mt-3 flex items-start gap-2 rounded-lg border px-3 py-2.5 text-xs font-medium ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-700'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {hasEverRequested && (
        <div className="mt-4 space-y-3 border-t border-blue-200/70 pt-4">
          {isOtpActive && (
            <form
              onSubmit={handleVerify}
              className="flex flex-col gap-2.5 sm:flex-row sm:items-center"
            >
              <div className="flex-1">
                <label htmlFor="delivery-otp-input" className="sr-only">
                  6-digit customer OTP
                </label>
                <input
                  id="delivery-otp-input"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={otpInput}
                  onChange={(e) =>
                    setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))
                  }
                  placeholder="Enter 6-digit customer OTP"
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-semibold tracking-[0.25em] text-slate-900 placeholder:tracking-normal placeholder:font-normal placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
                />
              </div>

              <button
                type="submit"
                disabled={isVerifying || otpInput.length !== 6}
                className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ShieldCheck className="h-4 w-4" />
                {isVerifying ? 'Verifying...' : 'Verify OTP & Complete'}
              </button>
            </form>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            <div className="flex flex-wrap items-center gap-3">
              <span>
                Attempts left:{' '}
                <strong className="text-slate-900">{attemptsRemaining}</strong>
              </span>
              <span className="text-slate-300">·</span>
              <span>
                Resends left:{' '}
                <strong className="text-slate-900">{resendsRemaining}</strong>
              </span>
            </div>

            <button
              type="button"
              disabled={
                isRequesting ||
                !hasCustomerEmail ||
                cooldownSeconds > 0 ||
                resendsRemaining <= 0
              }
              onClick={() => handleRequestOrResend(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isRequesting ? 'animate-spin' : ''}`}
              />
              {resendsRemaining <= 0
                ? 'Resend limit reached'
                : cooldownSeconds > 0
                ? `Resend OTP in ${cooldownSeconds}s`
                : 'Resend OTP'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default OtpVerificationPanel;
