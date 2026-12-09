import { useEffect } from 'react';
import {
  BadgeCheck,
  Calendar,
  CreditCard,
  Mail,
  Phone,
  Truck,
  User,
  X,
} from 'lucide-react';
import AvailabilityBadge from '../../components/common/AvailabilityBadge';
import { useAnimatedItem } from '../../hooks/useAnimatedVisibility';
import { formatDateTime } from '../../utils/deliveryFormatters';

function DriverDetailsModal({ driver, onClose }) {
  const { visibleItem: activeDriver, isClosing } = useAnimatedItem(driver, 150);

  useEffect(() => {
    if (!driver) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [driver, onClose]);

  if (!activeDriver) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px] ${
        isClosing ? 'lf-backdrop-exit' : 'lf-backdrop-enter'
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="driver-detail-title"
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
            <p className="text-xs font-medium text-slate-500">Driver Profile</p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <h3
                id="driver-detail-title"
                className="text-lg font-semibold text-slate-900"
              >
                {activeDriver.name}
              </h3>
              <AvailabilityBadge availability={activeDriver.availability} />
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close driver details"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-3 px-6 py-5 text-sm">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-slate-100 p-3">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <Mail className="h-3.5 w-3.5" />
                Email
              </div>
              <p className="mt-1 truncate font-medium text-slate-900">
                {activeDriver.email}
              </p>
            </div>

            <div className="rounded-lg border border-slate-100 p-3">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <Phone className="h-3.5 w-3.5" />
                Phone
              </div>
              <p className="mt-1 font-medium text-slate-900">{activeDriver.phone}</p>
            </div>

            <div className="rounded-lg border border-slate-100 p-3">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <CreditCard className="h-3.5 w-3.5" />
                License Number
              </div>
              <p className="mt-1 font-semibold text-slate-900 tabular-nums">
                {activeDriver.licenseNumber}
              </p>
            </div>

            <div className="rounded-lg border border-slate-100 p-3">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <Truck className="h-3.5 w-3.5" />
                Vehicle
              </div>
              <p className="mt-1 font-medium text-slate-900">
                {activeDriver.vehicleType} · {activeDriver.vehicleNumber}
              </p>
            </div>

            <div className="rounded-lg border border-slate-100 p-3">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <User className="h-3.5 w-3.5" />
                Account Status
              </div>
              <p className="mt-1 font-medium text-slate-900">
                {activeDriver.isActive ? 'Active' : 'Inactive'}
              </p>
            </div>

            <div className="rounded-lg border border-slate-100 p-3">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <BadgeCheck className="h-3.5 w-3.5" />
                Active Assignments
              </div>
              <p className="mt-1 font-semibold text-slate-900 tabular-nums">
                {activeDriver.activeAssignmentsCount ?? 0}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">
            <Calendar className="h-3.5 w-3.5" />
            Joined {formatDateTime(activeDriver.createdAt)}
          </div>
        </div>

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

export default DriverDetailsModal;
