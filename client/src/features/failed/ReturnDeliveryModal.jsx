import { useEffect, useState } from 'react';
import { AlertCircle, CornerUpLeft, X } from 'lucide-react';
import { useAnimatedItem } from '../../hooks/useAnimatedVisibility';

function ReturnDeliveryModal({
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
      setLocalError('A return reason (at least 3 characters) is required.');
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
      aria-labelledby="return-delivery-title"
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
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-purple-50 text-purple-600">
              <CornerUpLeft className="h-4 w-4" />
            </div>
            <div>
              <h3
                id="return-delivery-title"
                className="text-base font-semibold text-slate-900"
              >
                Mark Delivery as Returned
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
            Returned deliveries are closed permanently and cannot be retried or reassigned. Specify the reason for returning this parcel to the origin hub.
          </p>

          <div>
            <label
              htmlFor="return-reason-input"
              className="mb-1.5 block text-xs font-medium text-slate-700"
            >
              Return Reason *
            </label>
            <textarea
              id="return-reason-input"
              rows={3}
              maxLength={500}
              required
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                if (localError) setLocalError('');
              }}
              placeholder="e.g. Customer refused parcel / max delivery attempts reached."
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
              className="rounded-lg bg-purple-600 px-4 py-2 text-xs font-semibold text-white hover:bg-purple-700 disabled:opacity-60"
            >
              {isSubmitting ? 'Saving...' : 'Confirm Return'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ReturnDeliveryModal;
