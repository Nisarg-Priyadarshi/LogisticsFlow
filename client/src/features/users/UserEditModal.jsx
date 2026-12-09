import { useEffect, useState } from 'react';
import { AlertCircle, ShieldAlert, X } from 'lucide-react';
import { useAnimatedItem } from '../../hooks/useAnimatedVisibility';
import { ROLE_LABELS, ROLES } from '../../utils/navigation';

function UserEditModal({
  userRecord,
  currentUserId,
  isSubmitting = false,
  apiError = '',
  onClose,
  onSubmit,
}) {
  const { visibleItem: activeUser, isClosing } = useAnimatedItem(userRecord, 150);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState(ROLES.MANAGER);
  const [isActive, setIsActive] = useState(true);
  const [validationError, setValidationError] = useState('');

  useEffect(() => {
    if (!userRecord) return;
    setName(userRecord.name || '');
    setEmail(userRecord.email || '');
    setPhone(userRecord.phone || '');
    setRole(userRecord.role || ROLES.MANAGER);
    setIsActive(Boolean(userRecord.isActive));
    setValidationError('');
  }, [userRecord]);

  useEffect(() => {
    if (!userRecord) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [userRecord, isSubmitting, onClose]);

  if (!activeUser) return null;

  const isSelf = activeUser._id === currentUserId;
  const hasDriverProfile = Boolean(activeUser.driverProfile);

  const handleSubmit = (event) => {
    event.preventDefault();
    setValidationError('');

    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanPhone = phone.trim();

    if (cleanName.length < 2) {
      setValidationError('Name must be at least 2 characters long.');
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) {
      setValidationError('Please enter a valid email address.');
      return;
    }
    const phoneDigits = cleanPhone.replace(/\D/g, '').length;
    if (phoneDigits < 7 || phoneDigits > 15) {
      setValidationError('Phone number must contain 7 to 15 digits.');
      return;
    }

    onSubmit({
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      role,
      isActive,
    });
  };

  const displayError = validationError || apiError;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px] ${
        isClosing ? 'lf-backdrop-exit' : 'lf-backdrop-enter'
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="user-edit-title"
      onClick={() => !isSubmitting && onClose()}
    >
      <div
        className={`w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl ${
          isClosing ? 'lf-modal-exit' : 'lf-modal-enter'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h3
              id="user-edit-title"
              className="text-lg font-semibold text-slate-900"
            >
              Edit User Account
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Update profile information, role assignment, and account status.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close edit user dialog"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          {displayError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{displayError}</span>
            </div>
          )}

          {isSelf && (
            <div className="flex items-start gap-2 rounded-lg border border-blue-100 bg-blue-50/70 px-3 py-2 text-xs text-blue-800">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
              <span>
                You are editing your own Admin account. Role change and self-deactivation are disabled for security.
              </span>
            </div>
          )}

          <div>
            <label
              htmlFor="edit-user-name"
              className="block text-xs font-semibold text-slate-700"
            >
              Full Name
            </label>
            <input
              id="edit-user-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="edit-user-email"
                className="block text-xs font-semibold text-slate-700"
              >
                Email Address
              </label>
              <input
                id="edit-user-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
              />
            </div>

            <div>
              <label
                htmlFor="edit-user-phone"
                className="block text-xs font-semibold text-slate-700"
              >
                Phone Number
              </label>
              <input
                id="edit-user-phone"
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="edit-user-role"
                className="block text-xs font-semibold text-slate-700"
              >
                Role
              </label>
              <select
                id="edit-user-role"
                value={role}
                disabled={isSelf}
                onChange={(e) => setRole(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none disabled:bg-slate-100 disabled:text-slate-500"
              >
                <option value={ROLES.ADMIN}>{ROLE_LABELS.admin}</option>
                <option value={ROLES.MANAGER}>{ROLE_LABELS.manager}</option>
                <option
                  value={ROLES.DRIVER}
                  disabled={!hasDriverProfile && activeUser.role !== ROLES.DRIVER}
                >
                  {ROLE_LABELS.driver}
                  {!hasDriverProfile && activeUser.role !== ROLES.DRIVER
                    ? ' (Use Driver Management)'
                    : ''}
                </option>
              </select>
            </div>

            <div>
              <label
                htmlFor="edit-user-status"
                className="block text-xs font-semibold text-slate-700"
              >
                Account Status
              </label>
              <select
                id="edit-user-status"
                value={isActive ? 'active' : 'inactive'}
                disabled={isSelf}
                onChange={(e) => setIsActive(e.target.value === 'active')}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none disabled:bg-slate-100 disabled:text-slate-500"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 disabled:opacity-60"
            >
              {isSubmitting ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default UserEditModal;
