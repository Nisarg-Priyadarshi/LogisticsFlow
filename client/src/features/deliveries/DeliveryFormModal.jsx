import { useEffect, useState } from 'react';
import { AlertCircle, ChevronDown, ChevronUp, X } from 'lucide-react';
import { useAnimatedVisibility } from '../../hooks/useAnimatedVisibility';
import {
  DELIVERY_PRIORITY_OPTIONS,
  toDateTimeLocalInput,
} from '../../utils/deliveryFormatters';

const PHONE_REGEX = /^[+]?[\d\s()-]{7,20}$/;
const EMAIL_REGEX = /^\S+@\S+\.\S+$/;

const buildInitialForm = (delivery) => {
  if (!delivery) {
    const defaultEta = new Date(Date.now() + 24 * 60 * 60 * 1000);
    return {
      customerName: '',
      customerPhone: '',
      customerEmail: '',
      pickupAddress: '',
      pickupLat: '',
      pickupLng: '',
      deliveryAddress: '',
      deliveryLat: '',
      deliveryLng: '',
      packageDescription: '',
      packageWeight: '',
      priority: 'normal',
      expectedDeliveryAt: toDateTimeLocalInput(defaultEta),
    };
  }

  return {
    customerName: delivery.customerName || '',
    customerPhone: delivery.customerPhone || '',
    customerEmail: delivery.customerEmail || '',
    pickupAddress: delivery.pickupAddress || '',
    pickupLat:
      delivery.pickupLocation?.coordinates?.[1] !== undefined
        ? String(delivery.pickupLocation.coordinates[1])
        : '',
    pickupLng:
      delivery.pickupLocation?.coordinates?.[0] !== undefined
        ? String(delivery.pickupLocation.coordinates[0])
        : '',
    deliveryAddress: delivery.deliveryAddress || '',
    deliveryLat:
      delivery.deliveryLocation?.coordinates?.[1] !== undefined
        ? String(delivery.deliveryLocation.coordinates[1])
        : '',
    deliveryLng:
      delivery.deliveryLocation?.coordinates?.[0] !== undefined
        ? String(delivery.deliveryLocation.coordinates[0])
        : '',
    packageDescription: delivery.packageDescription || '',
    packageWeight:
      delivery.packageWeight !== undefined ? String(delivery.packageWeight) : '',
    priority: delivery.priority || 'normal',
    expectedDeliveryAt: toDateTimeLocalInput(delivery.expectedDeliveryAt),
  };
};

function DeliveryFormModal({
  isOpen,
  mode = 'create',
  initialDelivery = null,
  onClose,
  onSubmit,
  isSubmitting = false,
  serverError = '',
}) {
  const [form, setForm] = useState(() => buildInitialForm(initialDelivery));
  const [fieldErrors, setFieldErrors] = useState({});
  const [showCoordinates, setShowCoordinates] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setForm(buildInitialForm(initialDelivery));
    setFieldErrors({});
    const hasCoords = Boolean(
      initialDelivery?.pickupLocation?.coordinates?.length ||
        initialDelivery?.deliveryLocation?.coordinates?.length
    );
    setShowCoordinates(hasCoords);
  }, [isOpen, initialDelivery]);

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
    const value = event.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const validateCoordinatesPair = (latStr, lngStr, prefix, errors) => {
    const hasLat = latStr.trim() !== '';
    const hasLng = lngStr.trim() !== '';
    if (!hasLat && !hasLng) return undefined;
    if (hasLat !== hasLng) {
      errors[`${prefix}Lat`] = 'Both latitude and longitude are required together.';
      return undefined;
    }
    const lat = Number(latStr);
    const lng = Number(lngStr);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
      errors[`${prefix}Lat`] = 'Latitude must be between -90 and 90.';
      return undefined;
    }
    if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
      errors[`${prefix}Lng`] = 'Longitude must be between -180 and 180.';
      return undefined;
    }
    return { type: 'Point', coordinates: [lng, lat] };
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const errors = {};

    if (!form.customerName.trim()) {
      errors.customerName = 'Customer name is required.';
    }

    const phone = form.customerPhone.trim();
    const phoneDigits = phone.replace(/\D/g, '').length;
    if (!phone) {
      errors.customerPhone = 'Customer phone number is required.';
    } else if (!PHONE_REGEX.test(phone) || phoneDigits < 7 || phoneDigits > 15) {
      errors.customerPhone = 'Enter a valid phone number (7–15 digits).';
    }

    const email = form.customerEmail.trim();
    const hadInitialEmail = Boolean(initialDelivery?.customerEmail);
    if ((mode === 'create' || hadInitialEmail) && !email) {
      errors.customerEmail =
        'Customer email is required for email OTP delivery verification.';
    } else if (email && !EMAIL_REGEX.test(email)) {
      errors.customerEmail = 'Enter a valid customer email address.';
    }

    if (!form.pickupAddress.trim()) {
      errors.pickupAddress = 'Pickup address is required.';
    }
    if (!form.deliveryAddress.trim()) {
      errors.deliveryAddress = 'Delivery address is required.';
    }
    if (!form.packageDescription.trim()) {
      errors.packageDescription = 'Package description is required.';
    }

    const weight = Number(form.packageWeight);
    if (!form.packageWeight || !Number.isFinite(weight) || weight <= 0) {
      errors.packageWeight = 'Package weight must be greater than 0.';
    }

    if (!form.expectedDeliveryAt) {
      errors.expectedDeliveryAt = 'Expected delivery date & time is required.';
    } else {
      const parsedDate = new Date(form.expectedDeliveryAt);
      if (Number.isNaN(parsedDate.getTime())) {
        errors.expectedDeliveryAt = 'Enter a valid date and time.';
      }
    }

    const pickupLocation = validateCoordinatesPair(
      form.pickupLat,
      form.pickupLng,
      'pickup',
      errors
    );
    const deliveryLocation = validateCoordinatesPair(
      form.deliveryLat,
      form.deliveryLng,
      'delivery',
      errors
    );

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    const payload = {
      customerName: form.customerName.trim(),
      customerPhone: phone,
      ...(email ? { customerEmail: email.toLowerCase() } : {}),
      pickupAddress: form.pickupAddress.trim(),
      deliveryAddress: form.deliveryAddress.trim(),
      packageDescription: form.packageDescription.trim(),
      packageWeight: weight,
      priority: form.priority,
      expectedDeliveryAt: new Date(form.expectedDeliveryAt).toISOString(),
      pickupLocation: pickupLocation || null,
      deliveryLocation: deliveryLocation || null,
    };

    if (mode === 'create') {
      if (!pickupLocation) delete payload.pickupLocation;
      if (!deliveryLocation) delete payload.deliveryLocation;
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
      aria-labelledby="delivery-form-title"
      onClick={() => !isSubmitting && onClose()}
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
            <div className="flex flex-wrap items-center gap-2">
              <h3
                id="delivery-form-title"
                className="text-lg font-semibold text-slate-900"
              >
                {mode === 'edit' ? 'Edit Delivery' : 'Create New Delivery'}
              </h3>
              {mode === 'edit' && initialDelivery?.trackingId && (
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700 tabular-nums">
                  {initialDelivery.trackingId}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              {mode === 'edit'
                ? 'Update customer, route addresses, package metadata, or schedule.'
                : 'Tracking ID and initial pending status are generated automatically.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close form"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable form body */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 space-y-5 overflow-y-auto px-6 py-5"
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

          {/* Customer Information */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Customer Information
            </h4>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="customerName"
                  className="mb-1 block text-xs font-medium text-slate-700"
                >
                  Customer Name *
                </label>
                <input
                  id="customerName"
                  type="text"
                  value={form.customerName}
                  onChange={handleChange('customerName')}
                  placeholder="e.g. Elena Rostova"
                  className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15"
                />
                {fieldErrors.customerName && (
                  <p className="mt-1 text-xs text-rose-600">
                    {fieldErrors.customerName}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="customerPhone"
                  className="mb-1 block text-xs font-medium text-slate-700"
                >
                  Customer Phone *
                </label>
                <input
                  id="customerPhone"
                  type="tel"
                  value={form.customerPhone}
                  onChange={handleChange('customerPhone')}
                  placeholder="e.g. +1 555-0148"
                  className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15"
                />
                {fieldErrors.customerPhone && (
                  <p className="mt-1 text-xs text-rose-600">
                    {fieldErrors.customerPhone}
                  </p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="customerEmail"
                  className="mb-1 block text-xs font-medium text-slate-700"
                >
                  Customer Email {mode === 'create' || initialDelivery?.customerEmail ? '*' : '(Recommended)'}
                </label>
                <input
                  id="customerEmail"
                  type="email"
                  value={form.customerEmail}
                  onChange={handleChange('customerEmail')}
                  placeholder="e.g. customer@example.com"
                  className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15"
                />
                {fieldErrors.customerEmail ? (
                  <p className="mt-1 text-xs text-rose-600">
                    {fieldErrors.customerEmail}
                  </p>
                ) : (
                  <p className="mt-1 text-[11px] text-slate-500">
                    Required for sending the 6-digit email OTP at delivery completion.
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Pickup & Delivery Addresses */}
          <div className="space-y-3 border-t border-slate-100 pt-4">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Pickup & Delivery Addresses
              </h4>
              <button
                type="button"
                onClick={() => setShowCoordinates((prev) => !prev)}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700"
              >
                {showCoordinates ? 'Hide Coordinates' : 'Add Optional GPS Coordinates'}
                {showCoordinates ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label
                  htmlFor="pickupAddress"
                  className="mb-1 block text-xs font-medium text-slate-700"
                >
                  Pickup Address *
                </label>
                <input
                  id="pickupAddress"
                  type="text"
                  value={form.pickupAddress}
                  onChange={handleChange('pickupAddress')}
                  placeholder="Hub or warehouse street address"
                  className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15"
                />
                {fieldErrors.pickupAddress && (
                  <p className="mt-1 text-xs text-rose-600">
                    {fieldErrors.pickupAddress}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="deliveryAddress"
                  className="mb-1 block text-xs font-medium text-slate-700"
                >
                  Delivery Address *
                </label>
                <input
                  id="deliveryAddress"
                  type="text"
                  value={form.deliveryAddress}
                  onChange={handleChange('deliveryAddress')}
                  placeholder="Recipient street address, suite, city"
                  className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15"
                />
                {fieldErrors.deliveryAddress && (
                  <p className="mt-1 text-xs text-rose-600">
                    {fieldErrors.deliveryAddress}
                  </p>
                )}
              </div>

              {showCoordinates && (
                <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 sm:grid-cols-2">
                  <div>
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Pickup Coordinates (Optional)
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="number"
                        step="any"
                        value={form.pickupLat}
                        onChange={handleChange('pickupLat')}
                        placeholder="Lat (-90..90)"
                        aria-label="Pickup latitude"
                        className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                      />
                      <input
                        type="number"
                        step="any"
                        value={form.pickupLng}
                        onChange={handleChange('pickupLng')}
                        placeholder="Lng (-180..180)"
                        aria-label="Pickup longitude"
                        className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                      />
                    </div>
                    {(fieldErrors.pickupLat || fieldErrors.pickupLng) && (
                      <p className="mt-1 text-xs text-rose-600">
                        {fieldErrors.pickupLat || fieldErrors.pickupLng}
                      </p>
                    )}
                  </div>

                  <div>
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Delivery Coordinates (Optional)
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="number"
                        step="any"
                        value={form.deliveryLat}
                        onChange={handleChange('deliveryLat')}
                        placeholder="Lat (-90..90)"
                        aria-label="Delivery latitude"
                        className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                      />
                      <input
                        type="number"
                        step="any"
                        value={form.deliveryLng}
                        onChange={handleChange('deliveryLng')}
                        placeholder="Lng (-180..180)"
                        aria-label="Delivery longitude"
                        className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                      />
                    </div>
                    {(fieldErrors.deliveryLat || fieldErrors.deliveryLng) && (
                      <p className="mt-1 text-xs text-rose-600">
                        {fieldErrors.deliveryLat || fieldErrors.deliveryLng}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Package & Schedule */}
          <div className="space-y-3 border-t border-slate-100 pt-4">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Package & Schedule
            </h4>

            <div>
              <label
                htmlFor="packageDescription"
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                Package Description *
              </label>
              <textarea
                id="packageDescription"
                rows={2}
                value={form.packageDescription}
                onChange={handleChange('packageDescription')}
                placeholder="Contents, handling instructions, or fragile notes"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15"
              />
              {fieldErrors.packageDescription && (
                <p className="mt-1 text-xs text-rose-600">
                  {fieldErrors.packageDescription}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="packageWeight"
                  className="mb-1 block text-xs font-medium text-slate-700"
                >
                  Weight (kg) *
                </label>
                <input
                  id="packageWeight"
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.packageWeight}
                  onChange={handleChange('packageWeight')}
                  placeholder="2.5"
                  className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15"
                />
                {fieldErrors.packageWeight && (
                  <p className="mt-1 text-xs text-rose-600">
                    {fieldErrors.packageWeight}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="priority"
                  className="mb-1 block text-xs font-medium text-slate-700"
                >
                  Priority
                </label>
                <select
                  id="priority"
                  value={form.priority}
                  onChange={handleChange('priority')}
                  className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15"
                >
                  {DELIVERY_PRIORITY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="expectedDeliveryAt"
                  className="mb-1 block text-xs font-medium text-slate-700"
                >
                  Expected Delivery *
                </label>
                <input
                  id="expectedDeliveryAt"
                  type="datetime-local"
                  value={form.expectedDeliveryAt}
                  onChange={handleChange('expectedDeliveryAt')}
                  className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15"
                />
                {fieldErrors.expectedDeliveryAt && (
                  <p className="mt-1 text-xs text-rose-600">
                    {fieldErrors.expectedDeliveryAt}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Footer actions */}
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
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting
                ? mode === 'edit'
                  ? 'Saving Changes...'
                  : 'Creating Delivery...'
                : mode === 'edit'
                ? 'Save Changes'
                : 'Create Delivery'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default DeliveryFormModal;
