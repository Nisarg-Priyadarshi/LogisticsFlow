import { useEffect, useState } from 'react';
import { AlertCircle, RotateCcw, X } from 'lucide-react';
import { useAnimatedItem } from '../../hooks/useAnimatedVisibility';

function RetryDeliveryModal({
  delivery,
  availableDrivers = [],
  onClose,
  onConfirm,
  isSubmitting = false,
  serverError = '',
}) {
  const { visibleItem: activeDelivery, isClosing } = useAnimatedItem(delivery, 150);
  const [driverId, setDriverId] = useState('');
  const [note, setNote] = useState('');
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    if (!delivery) return;
    const prevId = delivery.previousDriver?.id;
    const prevStillAvailable = availableDrivers.find((d) => d._id === prevId);
    setDriverId(prevStillAvailable?._id || availableDrivers[0]?._id || '');
    setNote('');
    setLocalError('');
  }, [delivery, availableDrivers]);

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
    if (!driverId) {
      setLocalError('Please select an available driver.');
      return;
    }
    await onConfirm(activeDelivery, { driverId, note: note.trim() });
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px] ${
        isClosing ? 'lf-backdrop-exit' : 'lf-backdrop-enter'
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="retry-delivery-title"
      onClick={() => !isSubmitting && onClose()}
    >
      <div
        className={`w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl ${
          isClosing ? 'lf-modal-exit' : 'lf-modal-enter'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <RotateCcw className="h-4 w-4" />
            </div>
            <div>
              <h3
                id="retry-delivery-title"
                className="text-base font-semibold text-slate-900"
              >
                Retry & Reassign Failed Delivery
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

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs text-slate-600">
            <p>
              <span className="font-semibold text-slate-800">Route:</span>{' '}
              {activeDelivery.pickupAddress} → {activeDelivery.deliveryAddress}
            </p>
            {activeDelivery.previousDriver && (
              <p className="mt-1">
                <span className="font-semibold text-slate-800">
                  Previous Driver:
                </span>{' '}
                {activeDelivery.previousDriver.name} (
                {activeDelivery.previousDriver.vehicleNumber})
              </p>
            )}
            <p className="mt-1 text-rose-700">
              <span className="font-semibold">Failure Reason:</span>{' '}
              {activeDelivery.failureReason}
            </p>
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

          <div>
            <label
              htmlFor="retry-driver-select"
              className="mb-1.5 block text-xs font-medium text-slate-700"
            >
              Select Available Driver *
            </label>
            {availableDrivers.length === 0 ? (
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-800">
                No active drivers are currently marked as available.
              </div>
            ) : (
              <select
                id="retry-driver-select"
                value={driverId}
                onChange={(e) => setDriverId(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
              >
                {availableDrivers.map((drv) => {
                  const isPrev = drv._id === activeDelivery.previousDriver?.id;
                  return (
                    <option key={drv._id} value={drv._id}>
                      {drv.name} — {drv.vehicleType} ({drv.vehicleNumber})
                      {isPrev ? ' · Previous Driver' : ''}
                    </option>
                  );
                })}
              </select>
            )}
          </div>

          <div>
            <label
              htmlFor="retry-note"
              className="mb-1.5 block text-xs font-medium text-slate-700"
            >
              Recovery Note (Optional)
            </label>
            <textarea
              id="retry-note"
              rows={2}
              maxLength={500}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Confirmed recipient availability after 4 PM."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          </div>

          <p className="text-[11px] text-slate-500">
            Creates a new assignment record while preserving previous history. The assigned driver must accept before proceeding, and a fresh OTP will be required upon delivery.
          </p>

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
              disabled={isSubmitting || availableDrivers.length === 0}
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting ? 'Reassigning...' : 'Confirm Retry & Reassign'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default RetryDeliveryModal;
