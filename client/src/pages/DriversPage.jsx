import { useCallback, useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  Filter,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Truck,
  X,
} from 'lucide-react';
import AvailabilityBadge from '../components/common/AvailabilityBadge';
import DriverFormModal from '../features/drivers/DriverFormModal';
import DriverDetailsModal from '../features/drivers/DriverDetailsModal';
import {
  createDriver,
  getDrivers,
  updateDriver,
  updateDriverAvailability,
} from '../services/driverService';

const AVAILABILITY_FILTERS = [
  { value: 'all', label: 'All Availabilities' },
  { value: 'available', label: 'Available' },
  { value: 'busy', label: 'Busy' },
  { value: 'unavailable', label: 'Unavailable' },
];

function DriversPage() {
  const outletContext = useOutletContext();
  const globalSearch = outletContext?.globalSearch || '';
  const [drivers, setDrivers] = useState([]);
  const [searchInput, setSearchInput] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState('all');
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [banner, setBanner] = useState(null);

  const [formState, setFormState] = useState({
    isOpen: false,
    mode: 'create',
    driver: null,
  });
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [detailDriver, setDetailDriver] = useState(null);
  const [updatingAvailabilityId, setUpdatingAvailabilityId] = useState(null);

  const fetchDrivers = useCallback(async () => {
    setIsLoading(true);
    setFetchError('');
    try {
      const response = await getDrivers();
      setDrivers(response?.data?.drivers || []);
    } catch (error) {
      setFetchError(
        error?.response?.data?.message || 'Failed to load drivers.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDrivers();
  }, [fetchDrivers]);

  const filteredDrivers = useMemo(() => {
    const q = (searchInput || globalSearch).trim().toLowerCase();
    return drivers.filter((driver) => {
      const matchesAvailability =
        availabilityFilter === 'all' ||
        driver.availability === availabilityFilter;
      if (!matchesAvailability) return false;
      if (!q) return true;

      return (
        driver.name.toLowerCase().includes(q) ||
        driver.email.toLowerCase().includes(q) ||
        driver.licenseNumber.toLowerCase().includes(q) ||
        driver.vehicleNumber.toLowerCase().includes(q) ||
        driver.vehicleType.toLowerCase().includes(q)
      );
    });
  }, [drivers, searchInput, globalSearch, availabilityFilter]);

  const counts = useMemo(() => {
    return {
      total: drivers.length,
      available: drivers.filter((d) => d.availability === 'available').length,
      busy: drivers.filter((d) => d.availability === 'busy').length,
      unavailable: drivers.filter((d) => d.availability === 'unavailable').length,
    };
  }, [drivers]);

  const handleFormSubmit = async (payload) => {
    setIsSubmitting(true);
    setFormError('');
    try {
      if (formState.mode === 'edit' && formState.driver?._id) {
        const res = await updateDriver(formState.driver._id, payload);
        setBanner({
          type: 'success',
          text: `Driver ${res?.data?.driver?.name || ''} updated successfully.`,
        });
      } else {
        const res = await createDriver(payload);
        setBanner({
          type: 'success',
          text: `Driver ${res?.data?.driver?.name || ''} created successfully.`,
        });
      }
      setFormState({ isOpen: false, mode: 'create', driver: null });
      await fetchDrivers();
    } catch (error) {
      setFormError(
        error?.response?.data?.message ||
          'Unable to save driver details. Please verify your inputs.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickAvailabilityChange = async (driver, nextAvailability) => {
    if (driver.availability === nextAvailability) return;
    setUpdatingAvailabilityId(driver._id);
    try {
      await updateDriverAvailability(driver._id, nextAvailability);
      setDrivers((prev) =>
        prev.map((item) =>
          item._id === driver._id
            ? { ...item, availability: nextAvailability }
            : item
        )
      );
      setBanner({
        type: 'success',
        text: `${driver.name} is now marked as ${nextAvailability}.`,
      });
    } catch (error) {
      setBanner({
        type: 'error',
        text:
          error?.response?.data?.message ||
          'Failed to update driver availability.',
      });
    } finally {
      setUpdatingAvailabilityId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            Driver Fleet Directory
          </h2>
          <p className="text-sm text-slate-500">
            Manage driver accounts, vehicle details, and dispatch availability.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={fetchDrivers}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`}
            />
            Refresh
          </button>

          <button
            type="button"
            onClick={() => {
              setFormError('');
              setFormState({ isOpen: true, mode: 'create', driver: null });
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            Add Driver
          </button>
        </div>
      </div>

      {/* Fleet Summary Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="lf-card-enter lf-surface-hover rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
            Total Drivers
          </p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
            {counts.total}
          </p>
        </div>
        <div
          style={{ animationDelay: '50ms' }}
          className="lf-card-enter lf-surface-hover rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
        >
          <p className="text-xs font-medium uppercase tracking-wider text-emerald-600">
            Available
          </p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
            {counts.available}
          </p>
        </div>
        <div
          style={{ animationDelay: '100ms' }}
          className="lf-card-enter lf-surface-hover rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
        >
          <p className="text-xs font-medium uppercase tracking-wider text-amber-600">
            Busy
          </p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
            {counts.busy}
          </p>
        </div>
        <div
          style={{ animationDelay: '150ms' }}
          className="lf-card-enter lf-surface-hover rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
        >
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
            Unavailable
          </p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
            {counts.unavailable}
          </p>
        </div>
      </div>

      {/* Feedback Banner */}
      {banner && (
        <div
          role="status"
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
            banner.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-700'
          }`}
        >
          <div className="flex items-center gap-2">
            {banner.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
            )}
            <span className="font-medium">{banner.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setBanner(null)}
            aria-label="Dismiss message"
            className="rounded p-1 hover:bg-black/5"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Drivers Table Card */}
      <section className="lf-card-enter rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search name, email, license, vehicle..."
              aria-label="Search drivers"
              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-8 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="relative flex items-center">
            <Filter className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-slate-400" />
            <select
              value={availabilityFilter}
              onChange={(e) => setAvailabilityFilter(e.target.value)}
              aria-label="Filter by driver availability"
              className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-8 pr-4 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none sm:w-44"
            >
              {AVAILABILITY_FILTERS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
            <RefreshCw className="h-6 w-6 animate-spin text-blue-600" />
            <p className="text-sm font-medium text-slate-600">
              Loading drivers...
            </p>
          </div>
        ) : fetchError ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
            <AlertCircle className="h-6 w-6 text-rose-600" />
            <p className="text-sm font-medium text-slate-800">{fetchError}</p>
            <button
              type="button"
              onClick={fetchDrivers}
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              Retry
            </button>
          </div>
        ) : filteredDrivers.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
              <Truck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">
                No drivers match your view
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Add a driver account or adjust your search and availability filters.
              </p>
            </div>
          </div>
        ) : (
          <>
            {/* Desktop / Tablet Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[860px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-4 py-3.5">Driver</th>
                    <th className="px-4 py-3.5">Phone</th>
                    <th className="px-4 py-3.5">License #</th>
                    <th className="px-4 py-3.5">Vehicle</th>
                    <th className="px-4 py-3.5">Active Load</th>
                    <th className="px-4 py-3.5">Availability</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredDrivers.map((driver) => (
                    <tr
                      key={driver._id}
                      className="transition-colors hover:bg-slate-50/80"
                    >
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-900">
                            {driver.name}
                          </span>
                          {!driver.isActive && (
                            <span className="rounded bg-rose-50 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700">
                              Inactive
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500">
                          {driver.email}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-600">
                        {driver.phone}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-xs font-semibold text-slate-800 tabular-nums">
                        {driver.licenseNumber}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-700">
                        <span className="font-medium">{driver.vehicleType}</span>
                        <span className="mx-1 text-slate-300">·</span>
                        <span className="tabular-nums">
                          {driver.vehicleNumber}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-xs font-semibold text-slate-700 tabular-nums">
                        {driver.activeAssignmentsCount ?? 0} active
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <select
                          value={driver.availability}
                          disabled={updatingAvailabilityId === driver._id}
                          onChange={(e) =>
                            handleQuickAvailabilityChange(driver, e.target.value)
                          }
                          aria-label={`Availability for ${driver.name}`}
                          className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                        >
                          <option value="available">Available</option>
                          <option value="busy">Busy</option>
                          <option value="unavailable">Unavailable</option>
                        </select>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDetailDriver(driver)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setFormError('');
                              setFormState({
                                isOpen: true,
                                mode: 'edit',
                                driver,
                              });
                            }}
                            aria-label={`Edit ${driver.name}`}
                            className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="divide-y divide-slate-100 md:hidden">
              {filteredDrivers.map((driver) => (
                <div key={driver._id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {driver.name}
                      </p>
                      <p className="text-xs text-slate-500">{driver.email}</p>
                    </div>
                    <AvailabilityBadge availability={driver.availability} />
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs text-slate-600">
                    <p>
                      <span className="font-medium text-slate-700">
                        License:
                      </span>{' '}
                      {driver.licenseNumber}
                    </p>
                    <p>
                      <span className="font-medium text-slate-700">
                        Vehicle:
                      </span>{' '}
                      {driver.vehicleType} · {driver.vehicleNumber}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <select
                      value={driver.availability}
                      disabled={updatingAvailabilityId === driver._id}
                      onChange={(e) =>
                        handleQuickAvailabilityChange(driver, e.target.value)
                      }
                      aria-label={`Availability for ${driver.name}`}
                      className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs font-medium text-slate-700"
                    >
                      <option value="available">Available</option>
                      <option value="busy">Busy</option>
                      <option value="unavailable">Unavailable</option>
                    </select>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setDetailDriver(driver)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setFormError('');
                          setFormState({
                            isOpen: true,
                            mode: 'edit',
                            driver,
                          });
                        }}
                        aria-label={`Edit ${driver.name}`}
                        className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </section>

      <DriverFormModal
        isOpen={formState.isOpen}
        mode={formState.mode}
        initialDriver={formState.driver}
        onClose={() =>
          !isSubmitting &&
          setFormState({ isOpen: false, mode: 'create', driver: null })
        }
        onSubmit={handleFormSubmit}
        isSubmitting={isSubmitting}
        serverError={formError}
      />

      <DriverDetailsModal
        driver={detailDriver}
        onClose={() => setDetailDriver(null)}
      />
    </div>
  );
}

export default DriversPage;
