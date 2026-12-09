import { useEffect, useState } from 'react';
import { AlertCircle, ClipboardList, X } from 'lucide-react';
import { useAnimatedVisibility } from '../../hooks/useAnimatedVisibility';
import { formatDateTime } from '../../utils/deliveryFormatters';

function AssignDeliveryModal({
  isOpen,
  pendingDeliveries = [],
  availableDrivers = [],
  initialDeliveryId = '',
  onClose,
  onSubmit,
  isSubmitting = false,
  serverError = '',
}) {
  const [deliveryId, setDeliveryId] = useState(initialDeliveryId);
  const [driverId, setDriverId] = useState('');
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setDeliveryId(
      initialDeliveryId || pendingDeliveries[0]?._id || ''
    );
    setDriverId(availableDrivers[0]?._id || '');
    setLocalError('');
  }, [isOpen, initialDeliveryId, pendingDeliveries, availableDrivers]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  const { shouldRender, isClosing } = useAnimatedVisibility(isOpen, 150);

  if (!shouldRender) return null;

  const selectedDelivery = pendingDeliveries.find((d) => d._id === deliveryId);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLocalError('');

    if (!deliveryId) {
      setLocalError('Please select a pending delivery to assign.');
      return;
    }
    if (!driverId) {
      setLocalError('Please select an available driver.');
      return;
    }

    await onSubmit({ deliveryId, driverId });
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px] ${
        isClosing ? 'lf-backdrop-exit' : 'lf-backdrop-enter'
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="assign-delivery-title"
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
              <ClipboardList className="h-4 w-4" />
            </div>
            <div>
              <h3
                id="assign-delivery-title"
                className="text-base font-semibold text-slate-900"
              >
                Assign Delivery to Driver
              </h3>
              <p className="text-xs text-slate-500">
                Only pending deliveries and active available drivers are eligible.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close assignment modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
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
              htmlFor="assign-delivery-select"
              className="mb-1.5 block text-xs font-medium text-slate-700"
            >
              Pending Delivery *
            </label>
            {pendingDeliveries.length === 0 ? (
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-800">
                No pending deliveries are currently awaiting assignment.
              </div>
            ) : (
              <select
                id="assign-delivery-select"
                value={deliveryId}
                onChange={(e) => setDeliveryId(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
              >
                {pendingDeliveries.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.trackingId} — {d.customerName} ({d.priority})
                  </option>
                ))}
              </select>
            )}
          </div>

          {selectedDelivery && (
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs text-slate-600">
              <p>
                <span className="font-semibold text-slate-800">Route:</span>{' '}
                {selectedDelivery.pickupAddress} →{' '}
                {selectedDelivery.deliveryAddress}
              </p>
              <p className="mt-1">
                <span className="font-semibold text-slate-800">Expected:</span>{' '}
                {formatDateTime(selectedDelivery.expectedDeliveryAt)}
              </p>
            </div>
          )}

          <div>
            <label
              htmlFor="assign-driver-select"
              className="mb-1.5 block text-xs font-medium text-slate-700"
            >
              Available Driver *
            </label>
            {availableDrivers.length === 0 ? (
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-800">
                No active drivers are currently marked as available.
              </div>
            ) : (
              <select
                id="assign-driver-select"
                value={driverId}
                onChange={(e) => setDriverId(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
              >
                {availableDrivers.map((drv) => (
                  <option key={drv._id} value={drv._id}>
                    {drv.name} — {drv.vehicleType} ({drv.vehicleNumber}) ·{' '}
                    {drv.activeAssignmentsCount ?? 0} active
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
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
              disabled={
                isSubmitting ||
                pendingDeliveries.length === 0 ||
                availableDrivers.length === 0
              }
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting ? 'Assigning...' : 'Confirm Assignment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AssignDeliveryModal;
