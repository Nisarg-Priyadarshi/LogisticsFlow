import { useEffect } from 'react';
import { AlertCircle, Trash2, X } from 'lucide-react';
import { useAnimatedItem } from '../../hooks/useAnimatedVisibility';

function DeleteDeliveryModal({
  delivery,
  onClose,
  onConfirm,
  isDeleting = false,
  error = '',
}) {
  const { visibleItem: activeDelivery, isClosing } = useAnimatedItem(delivery, 150);

  useEffect(() => {
    if (!delivery) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !isDeleting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [delivery, isDeleting, onClose]);

  if (!activeDelivery) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px] ${
        isClosing ? 'lf-backdrop-exit' : 'lf-backdrop-enter'
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-delivery-title"
      onClick={() => !isDeleting && onClose()}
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
              <Trash2 className="h-4 w-4" />
            </div>
            <div>
              <h3
                id="delete-delivery-title"
                className="text-base font-semibold text-slate-900"
              >
                Delete Delivery
              </h3>
              <p className="text-xs text-slate-500 tabular-nums">
                {activeDelivery.trackingId}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            aria-label="Close delete confirmation"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-3 px-6 py-4 text-sm text-slate-600">
          <p>
            Are you sure you want to delete the delivery for{' '}
            <span className="font-semibold text-slate-900">
              {activeDelivery.customerName}
            </span>
            ?
          </p>
          <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">
            Only pending deliveries with no driver assignments or status history
            can be permanently deleted.
          </p>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onConfirm(activeDelivery)}
            disabled={isDeleting}
            className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isDeleting ? 'Deleting...' : 'Delete Delivery'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default DeleteDeliveryModal;
