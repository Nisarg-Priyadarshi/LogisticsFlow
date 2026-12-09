import { useEffect } from 'react';
import { Calendar, MapPin, Package, Phone, Truck, User, X } from 'lucide-react';
import StatusBadge from '../../components/common/StatusBadge';
import PriorityBadge from '../../components/common/PriorityBadge';
import { useAnimatedItem } from '../../hooks/useAnimatedVisibility';
import { formatDateTime } from '../../utils/deliveryFormatters';

function DeliveryDetailsModal({ delivery, onClose }) {
  const { visibleItem: activeDelivery, isClosing } = useAnimatedItem(delivery, 150);

  useEffect(() => {
    if (!delivery) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [delivery, onClose]);

  if (!activeDelivery) {
    return null;
  }

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px] ${
        isClosing ? 'lf-backdrop-exit' : 'lf-backdrop-enter'
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="delivery-modal-title"
      onClick={onClose}
    >
      <div
        className={`w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl ${
          isClosing ? 'lf-modal-exit' : 'lf-modal-enter'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <p className="text-xs font-medium text-slate-500">
              Shipment Details
            </p>
            <div className="mt-0.5 flex flex-wrap items-center gap-2">
              <h3
                id="delivery-modal-title"
                className="text-lg font-semibold text-slate-900 tabular-nums"
              >
                {activeDelivery.trackingId}
              </h3>
              {activeDelivery.priority && <PriorityBadge priority={activeDelivery.priority} />}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close delivery details"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 px-6 py-5 text-sm">
          <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3.5 py-2.5">
            <span className="text-xs font-medium text-slate-600">
              Current Status
            </span>
            <StatusBadge status={activeDelivery.status} />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-slate-100 p-3">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <User className="h-3.5 w-3.5" />
                Customer
              </div>
              <p className="mt-1 font-medium text-slate-900">
                {activeDelivery.customerName}
              </p>
              {activeDelivery.customerPhone && (
                <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                  <Phone className="h-3 w-3" />
                  {activeDelivery.customerPhone}
                </p>
              )}
            </div>

            <div className="rounded-lg border border-slate-100 p-3">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <Truck className="h-3.5 w-3.5" />
                Assigned Driver
              </div>
              <p className="mt-1 font-medium text-slate-900">
                {activeDelivery.assignedDriver?.name || 'Unassigned'}
              </p>
              {activeDelivery.assignedDriver?.vehicleNumber && (
                <p className="text-xs text-slate-500">
                  {activeDelivery.assignedDriver.vehicleType} ·{' '}
                  {activeDelivery.assignedDriver.vehicleNumber}
                </p>
              )}
            </div>

            <div className="rounded-lg border border-slate-100 p-3">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <Calendar className="h-3.5 w-3.5" />
                Expected Delivery
              </div>
              <p className="mt-1 font-medium text-slate-900">
                {formatDateTime(activeDelivery.expectedDeliveryAt)}
              </p>
            </div>

            <div className="rounded-lg border border-slate-100 p-3">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <Package className="h-3.5 w-3.5" />
                Package
              </div>
              <p className="mt-1 font-medium text-slate-900">
                {activeDelivery.packageDescription || 'Standard parcel'}
              </p>
              {activeDelivery.packageWeight && (
                <p className="text-xs text-slate-500">
                  Weight: {activeDelivery.packageWeight} kg
                </p>
              )}
            </div>
          </div>

          <div className="rounded-lg border border-slate-100 p-3">
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <MapPin className="h-3.5 w-3.5" />
              Delivery Address
            </div>
            <p className="mt-1 font-medium text-slate-900">
              {activeDelivery.deliveryAddress}
            </p>
            {activeDelivery.pickupAddress && (
              <p className="mt-1 text-xs text-slate-500">
                Pickup: {activeDelivery.pickupAddress}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end border-t border-slate-100 px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export default DeliveryDetailsModal;
