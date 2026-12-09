import { useEffect } from 'react';
import {
  Calendar,
  CreditCard,
  Mail,
  Phone,
  Shield,
  Truck,
  UserCheck,
  X,
} from 'lucide-react';
import { useAnimatedItem } from '../../hooks/useAnimatedVisibility';
import { formatDateTime } from '../../utils/deliveryFormatters';
import { ROLE_LABELS } from '../../utils/navigation';

const ROLE_BADGE_STYLES = {
  admin: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
  manager: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  driver: 'bg-blue-50 text-blue-700 ring-blue-600/20',
};

function UserDetailsModal({ userRecord, onClose }) {
  const { visibleItem: activeUser, isClosing } = useAnimatedItem(userRecord, 150);

  useEffect(() => {
    if (!userRecord) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [userRecord, onClose]);

  if (!activeUser) return null;

  const roleStyle =
    ROLE_BADGE_STYLES[activeUser.role] || 'bg-slate-100 text-slate-700';

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px] ${
        isClosing ? 'lf-backdrop-exit' : 'lf-backdrop-enter'
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="user-detail-title"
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
            <p className="text-xs font-medium text-slate-500">User Account</p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <h3
                id="user-detail-title"
                className="text-lg font-semibold text-slate-900"
              >
                {activeUser.name}
              </h3>
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${roleStyle}`}
              >
                {ROLE_LABELS[activeUser.role] || activeUser.role}
              </span>
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  activeUser.isActive
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-rose-50 text-rose-700'
                }`}
              >
                {activeUser.isActive ? 'Active' : 'Inactive'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close user details"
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
                Email Address
              </div>
              <p className="mt-1 truncate font-medium text-slate-900">
                {activeUser.email}
              </p>
            </div>

            <div className="rounded-lg border border-slate-100 p-3">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <Phone className="h-3.5 w-3.5" />
                Phone Number
              </div>
              <p className="mt-1 font-medium text-slate-900">
                {activeUser.phone}
              </p>
            </div>

            <div className="rounded-lg border border-slate-100 p-3">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <Shield className="h-3.5 w-3.5" />
                Assigned Role
              </div>
              <p className="mt-1 font-medium text-slate-900">
                {ROLE_LABELS[activeUser.role] || activeUser.role}
              </p>
            </div>

            <div className="rounded-lg border border-slate-100 p-3">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <UserCheck className="h-3.5 w-3.5" />
                Account Status
              </div>
              <p className="mt-1 font-medium text-slate-900">
                {activeUser.isActive ? 'Active (Enabled)' : 'Inactive (Disabled)'}
              </p>
            </div>
          </div>

          {activeUser.driverProfile && (
            <div className="rounded-xl border border-blue-100 bg-blue-50/40 p-3.5">
              <p className="text-xs font-semibold text-blue-900">
                Linked Driver Profile
              </p>
              <div className="mt-2 grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                <div className="flex items-center gap-1.5 text-slate-700">
                  <CreditCard className="h-3.5 w-3.5 text-blue-600" />
                  <span>License: {activeUser.driverProfile.licenseNumber}</span>
                </div>
                <div className="flex items-center gap-1.5 text-slate-700">
                  <Truck className="h-3.5 w-3.5 text-blue-600" />
                  <span>
                    {activeUser.driverProfile.vehicleType} ·{' '}
                    {activeUser.driverProfile.vehicleNumber}
                  </span>
                </div>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">
            <span className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5" />
              Created {formatDateTime(activeUser.createdAt)}
            </span>
            <span>Updated {formatDateTime(activeUser.updatedAt)}</span>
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

export default UserDetailsModal;
