import { useEffect, useState } from 'react';
import {
  Calendar,
  Clock,
  Mail,
  MapPin,
  Package,
  Phone,
  Truck,
  User,
  X,
} from 'lucide-react';
import StatusBadge from '../../components/common/StatusBadge';
import PriorityBadge from '../../components/common/PriorityBadge';
import { useAnimatedItem } from '../../hooks/useAnimatedVisibility';
import { getDeliveryById } from '../../services/deliveryService';
import { formatDateTime } from '../../utils/deliveryFormatters';

function DeliveryDetailsModal({ deliverySummary, onClose }) {
  const { visibleItem: activeSummary, isClosing } = useAnimatedItem(
    deliverySummary,
    150
  );
  const [detail, setDetail] = useState(deliverySummary);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!activeSummary) {
      setDetail(null);
      setError('');
    }
  }, [activeSummary]);

  useEffect(() => {
    if (!deliverySummary?._id) {
      return undefined;
    }

    let isMounted = true;
    setDetail(deliverySummary);
    setError('');
    setIsLoading(true);

    getDeliveryById(deliverySummary._id)
      .then((res) => {
        if (isMounted && res?.data?.delivery) {
          setDetail(res.data.delivery);
        }
      })
      .catch((err) => {
        if (isMounted) {
          setError(
            err?.response?.data?.message ||
              'Could not refresh full delivery details.'
          );
        }
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [deliverySummary]);

  useEffect(() => {
    if (!deliverySummary) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [deliverySummary, onClose]);

  if (!activeSummary || !detail) {
    return null;
  }

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px] ${
        isClosing ? 'lf-backdrop-exit' : 'lf-backdrop-enter'
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="delivery-detail-title"
      onClick={onClose}
    >
      <div
        className={`flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl border border-slate-200 bg-white shadow-xl ${
          isClosing ? 'lf-modal-exit' : 'lf-modal-enter'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <p className="text-xs font-medium text-slate-500">
              Shipment Details
            </p>
            <div className="mt-0.5 flex flex-wrap items-center gap-2.5">
              <h3
                id="delivery-detail-title"
                className="text-lg font-semibold text-slate-900 tabular-nums"
              >
                {detail.trackingId}
              </h3>
              <StatusBadge status={detail.status} />
              <PriorityBadge priority={detail.priority} />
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

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5 text-sm">
          {error && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-slate-100 p-3.5">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <User className="h-3.5 w-3.5" />
                Customer
              </div>
              <p className="mt-1 font-semibold text-slate-900">
                {detail.customerName}
              </p>
              <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-600">
                <Phone className="h-3 w-3 text-slate-400" />
                {detail.customerPhone}
              </p>
              <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-600">
                <Mail className="h-3 w-3 text-slate-400" />
                {detail.customerEmail || (
                  <span className="text-amber-700">
                    No email set (required for OTP)
                  </span>
                )}
              </p>
            </div>

            <div className="rounded-lg border border-slate-100 p-3.5">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <Truck className="h-3.5 w-3.5" />
                Assigned Driver
              </div>
              {detail.assignedDriver ? (
                <>
                  <p className="mt-1 font-semibold text-slate-900">
                    {detail.assignedDriver.name}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {detail.assignedDriver.vehicleType} ·{' '}
                    {detail.assignedDriver.vehicleNumber}
                  </p>
                </>
              ) : (
                <p className="mt-1 text-xs font-medium text-slate-500">
                  Not assigned yet
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-slate-100 p-3.5">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <MapPin className="h-3.5 w-3.5" />
                Pickup Address
              </div>
              <p className="mt-1 text-slate-900">{detail.pickupAddress}</p>
              {detail.pickupLocation?.coordinates?.length === 2 && (
                <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
                  GPS: {detail.pickupLocation.coordinates[1]},{' '}
                  {detail.pickupLocation.coordinates[0]}
                </p>
              )}
            </div>

            <div className="rounded-lg border border-slate-100 p-3.5">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <MapPin className="h-3.5 w-3.5 text-blue-600" />
                Delivery Address
              </div>
              <p className="mt-1 text-slate-900">{detail.deliveryAddress}</p>
              {detail.deliveryLocation?.coordinates?.length === 2 && (
                <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
                  GPS: {detail.deliveryLocation.coordinates[1]},{' '}
                  {detail.deliveryLocation.coordinates[0]}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-slate-100 p-3.5">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <Package className="h-3.5 w-3.5" />
                Package Details
              </div>
              <p className="mt-1 text-slate-900">{detail.packageDescription}</p>
              <p className="mt-1 text-xs font-medium text-slate-600 tabular-nums">
                Weight: {detail.packageWeight} kg
              </p>
            </div>

            <div className="rounded-lg border border-slate-100 p-3.5">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <Calendar className="h-3.5 w-3.5" />
                Timeline
              </div>
              <p className="mt-1 text-xs text-slate-700">
                <span className="font-medium">Expected:</span>{' '}
                {formatDateTime(detail.expectedDeliveryAt)}
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                <span className="font-medium">Created:</span>{' '}
                {formatDateTime(detail.createdAt)}
              </p>
              {detail.createdBy?.name && (
                <p className="mt-0.5 text-xs text-slate-500">
                  By {detail.createdBy.name} ({detail.createdBy.role})
                </p>
              )}
            </div>
          </div>

          {/* Status History (if any) */}
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="mb-2 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-600">
                <Clock className="h-3.5 w-3.5" />
                Status History
              </span>
              {isLoading && (
                <span className="text-[11px] text-slate-400">Syncing...</span>
              )}
            </div>
            {detail.statusHistory?.length > 0 ? (
              <ul className="space-y-2 text-xs">
                {detail.statusHistory.map((entry) => (
                  <li
                    key={entry._id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-white px-3 py-2 ring-1 ring-slate-200/70"
                  >
                    <div>
                      <span className="font-semibold text-slate-800">
                        {entry.previousStatus || 'initial'} → {entry.newStatus}
                      </span>
                      {entry.note && (
                        <p className="text-slate-500">{entry.note}</p>
                      )}
                    </div>
                    <span className="text-[11px] text-slate-400">
                      {formatDateTime(entry.timestamp)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-500">
                No status transitions recorded yet.
              </p>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-slate-100 px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export default DeliveryDetailsModal;
