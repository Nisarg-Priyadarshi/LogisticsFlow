import { useEffect, useState } from 'react';
import { AlertCircle, Eye, EyeOff, X } from 'lucide-react';
import { useAnimatedVisibility } from '../../hooks/useAnimatedVisibility';

const EMAIL_REGEX = /^\S+@\S+\.\S+$/;
const PHONE_REGEX = /^[+]?[\d\s()-]{7,20}$/;

const AVAILABILITY_OPTIONS = [
  { value: 'available', label: 'Available' },
  { value: 'busy', label: 'Busy' },
  { value: 'unavailable', label: 'Unavailable' },
];

const VEHICLE_TYPE_OPTIONS = [
  'Van',
  'Bike',
  'Scooter',
  'Truck',
  'Car',
];

const buildInitialForm = (driver) => {
  if (!driver) {
    return {
      name: '',
      email: '',
      phone: '',
      password: '',
      licenseNumber: '',
      vehicleType: 'Van',
      vehicleNumber: '',
      availability: 'available',
      isActive: true,
    };
  }

  return {
    name: driver.name || '',
    email: driver.email || '',
    phone: driver.phone || '',
    password: '',
    licenseNumber: driver.licenseNumber || '',
    vehicleType: driver.vehicleType || 'Van',
    vehicleNumber: driver.vehicleNumber || '',
    availability: driver.availability || 'available',
    isActive: driver.isActive ?? true,
  };
};

function DriverFormModal({
  isOpen,
  mode = 'create',
  initialDriver = null,
  onClose,
  onSubmit,
  isSubmitting = false,
  serverError = '',
}) {
  const [form, setForm] = useState(() => buildInitialForm(initialDriver));
  const [fieldErrors, setFieldErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setForm(buildInitialForm(initialDriver));
    setFieldErrors({});
    setShowPassword(false);
  }, [isOpen, initialDriver]);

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

  const handleChange = (field) => (event) => {
    const value =
      event.target.type === 'checkbox'
        ? event.target.checked
        : event.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const errors = {};

    if (!form.name.trim() || form.name.trim().length < 2) {
      errors.name = 'Driver name must be at least 2 characters.';
    }

    const email = form.email.trim().toLowerCase();
    if (!email || !EMAIL_REGEX.test(email)) {
      errors.email = 'Enter a valid email address.';
    }

    const phone = form.phone.trim();
    const phoneDigits = phone.replace(/\D/g, '').length;
    if (!phone || !PHONE_REGEX.test(phone) || phoneDigits < 7 || phoneDigits > 15) {
      errors.phone = 'Enter a valid phone number (7–15 digits).';
    }

    if (mode === 'create' && (!form.password || form.password.length < 6)) {
      errors.password = 'Password must be at least 6 characters.';
    }

    if (!form.licenseNumber.trim()) {
      errors.licenseNumber = 'License number is required.';
    }
    if (!form.vehicleType.trim()) {
      errors.vehicleType = 'Vehicle type is required.';
    }
    if (!form.vehicleNumber.trim()) {
      errors.vehicleNumber = 'Vehicle number is required.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    const payload = {
      name: form.name.trim(),
      email,
      phone,
      licenseNumber: form.licenseNumber.trim().toUpperCase(),
      vehicleType: form.vehicleType.trim(),
      vehicleNumber: form.vehicleNumber.trim().toUpperCase(),
      availability: form.availability,
    };

    if (mode === 'create') {
      payload.password = form.password;
    } else {
      payload.isActive = form.isActive;
    }

    await onSubmit(payload);
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px] ${
        isClosing ? 'lf-backdrop-exit' : 'lf-backdrop-enter'
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="driver-form-title"
      onClick={() => !isSubmitting && onClose()}
    >
      <div
        className={`flex max-h-[90vh] w-full max-w-xl flex-col rounded-2xl border border-slate-200 bg-white shadow-xl ${
          isClosing ? 'lf-modal-exit' : 'lf-modal-enter'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h3
              id="driver-form-title"
              className="text-lg font-semibold text-slate-900"
            >
              {mode === 'edit' ? 'Edit Driver Profile' : 'Add New Driver'}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              {mode === 'edit'
                ? 'Update driver contact, vehicle, and availability settings.'
                : 'Creates a driver login account and linked fleet profile.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close driver form"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex-1 space-y-4 overflow-y-auto px-6 py-5"
          noValidate
        >
          {serverError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs font-medium text-rose-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{serverError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="driver-name"
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                Full Name *
              </label>
              <input
                id="driver-name"
                type="text"
                value={form.name}
                onChange={handleChange('name')}
                placeholder="e.g. Marcus Vance"
                className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15"
              />
              {fieldErrors.name && (
                <p className="mt-1 text-xs text-rose-600">{fieldErrors.name}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="driver-phone"
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                Phone Number *
              </label>
              <input
                id="driver-phone"
                type="tel"
                value={form.phone}
                onChange={handleChange('phone')}
                placeholder="e.g. +1 555-0192"
                className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15"
              />
              {fieldErrors.phone && (
                <p className="mt-1 text-xs text-rose-600">{fieldErrors.phone}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="driver-email"
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                Email Address *
              </label>
              <input
                id="driver-email"
                type="email"
                value={form.email}
                onChange={handleChange('email')}
                placeholder="driver@company.com"
                className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15"
              />
              {fieldErrors.email && (
                <p className="mt-1 text-xs text-rose-600">{fieldErrors.email}</p>
              )}
            </div>

            {mode === 'create' ? (
              <div>
                <label
                  htmlFor="driver-password"
                  className="mb-1 block text-xs font-medium text-slate-700"
                >
                  Initial Password *
                </label>
                <div className="relative">
                  <input
                    id="driver-password"
                    type={showPassword ? 'text' : 'password'}
                    value={form.password}
                    onChange={handleChange('password')}
                    placeholder="Minimum 6 characters"
                    className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-3 pr-9 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p className="mt-1 text-xs text-rose-600">
                    {fieldErrors.password}
                  </p>
                )}
              </div>
            ) : (
              <div className="flex items-end pb-1">
                <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={handleChange('isActive')}
                    className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  Account Active (can sign in & receive assignments)
                </label>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="driver-license"
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                License Number *
              </label>
              <input
                id="driver-license"
                type="text"
                value={form.licenseNumber}
                onChange={handleChange('licenseNumber')}
                placeholder="e.g. DL-TX-84920"
                className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm uppercase text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15"
              />
              {fieldErrors.licenseNumber && (
                <p className="mt-1 text-xs text-rose-600">
                  {fieldErrors.licenseNumber}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="driver-vehicle-number"
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                Vehicle Number *
              </label>
              <input
                id="driver-vehicle-number"
                type="text"
                value={form.vehicleNumber}
                onChange={handleChange('vehicleNumber')}
                placeholder="e.g. LF-VAN-204"
                className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm uppercase text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15"
              />
              {fieldErrors.vehicleNumber && (
                <p className="mt-1 text-xs text-rose-600">
                  {fieldErrors.vehicleNumber}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="driver-vehicle-type"
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                Vehicle Type *
              </label>
              <select
                id="driver-vehicle-type"
                value={form.vehicleType}
                onChange={handleChange('vehicleType')}
                className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15"
              >
                {VEHICLE_TYPE_OPTIONS.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
              {fieldErrors.vehicleType && (
                <p className="mt-1 text-xs text-rose-600">
                  {fieldErrors.vehicleType}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="driver-availability"
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                Availability
              </label>
              <select
                id="driver-availability"
                value={form.availability}
                onChange={handleChange('availability')}
                className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15"
              >
                {AVAILABILITY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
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
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-blue-700 disabled:opacity-60"
            >
              {isSubmitting
                ? mode === 'edit'
                  ? 'Saving Changes...'
                  : 'Creating Driver...'
                : mode === 'edit'
                ? 'Save Changes'
                : 'Create Driver'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default DriverFormModal;
