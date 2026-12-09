import { useEffect, useState } from 'react';
import { AlertCircle, X, XCircle } from 'lucide-react';
import { useAnimatedItem } from '../../hooks/useAnimatedVisibility';

function FailDeliveryModal({
  delivery,
  onClose,
  onConfirm,
  isSubmitting = false,
  serverError = '',
}) {
  const { visibleItem: activeDelivery, isClosing } = useAnimatedItem(delivery, 150);
  const [reason, setReason] = useState('');
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    if (!delivery) return;
    setReason('');
    setLocalError('');
  }, [delivery]);

  useEffect(() => {
    if (!delivery) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [delivery, isSubmitting, onClose]);

  if (!activeDelivery) return null;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLocalError('');
    const trimmed = reason.trim();
    if (trimmed.length < 3) {
      setLocalError(
        'Please provide a clear failure reason (at least 3 characters).'
      );
      return;
    }
    await onConfirm(activeDelivery, trimmed);
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px] ${
        isClosing ? 'lf-backdrop-exit' : 'lf-backdrop-enter'
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="fail-delivery-title"
      onClick={() => !isSubmitting && onClose()}
    >
      <div
        className={`w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-xl ${
          isClosing ? 'lf-modal-exit' : 'lf-modal-enter'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
              <XCircle className="h-4 w-4" />
            </div>
            <div>
              <h3
                id="fail-delivery-title"
                className="text-base font-semibold text-slate-900"
              >
                Report Failed Delivery
              </h3>
              <p className="text-xs text-slate-500 tabular-nums">
                {activeDelivery.trackingId} · {activeDelivery.customerName}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-4">
          <p className="text-xs leading-relaxed text-slate-600">
            Specify why this delivery could not be completed. This failure reason is recorded permanently in the delivery’s status history.
          </p>

          <div>
            <label
              htmlFor="failure-reason-input"
              className="mb-1.5 block text-xs font-medium text-slate-700"
            >
              Failure Reason *
            </label>
            <textarea
              id="failure-reason-input"
              rows={3}
              maxLength={500}
              required
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                if (localError) setLocalError('');
              }}
              placeholder="e.g. Recipient unavailable after two attempts; building gate locked."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          </div>

          {(localError || serverError) && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{localError || serverError}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
            >
              {isSubmitting ? 'Submitting...' : 'Confirm Failed Delivery'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default FailDeliveryModal;
