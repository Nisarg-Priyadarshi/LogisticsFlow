import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  AlertCircle,
  ArrowUpDown,
  CheckCircle2,
  Eye,
  Filter,
  Pencil,
  RefreshCw,
  Search,
  UserCheck,
  Users,
  UserX,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import UserDetailsModal from '../features/users/UserDetailsModal';
import UserEditModal from '../features/users/UserEditModal';
import UserSummaryCards from '../features/users/UserSummaryCards';
import {
  getUsers,
  updateUser,
  updateUserStatus,
} from '../services/userService';
import { formatDateTime } from '../utils/deliveryFormatters';
import { ROLE_LABELS, ROLES } from '../utils/navigation';

const ROLE_FILTERS = [
  { value: 'all', label: 'All Roles' },
  { value: ROLES.ADMIN, label: 'Admin' },
  { value: ROLES.MANAGER, label: 'Delivery Manager' },
  { value: ROLES.DRIVER, label: 'Driver' },
];

const STATUS_FILTERS = [
  { value: 'all', label: 'All Statuses' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
];

const SORT_OPTIONS = [
  { value: 'createdAt:desc', label: 'Newest Created' },
  { value: 'createdAt:asc', label: 'Oldest Created' },
  { value: 'name:asc', label: 'Name (A–Z)' },
  { value: 'name:desc', label: 'Name (Z–A)' },
  { value: 'role:asc', label: 'Role (A–Z)' },
  { value: 'isActive:desc', label: 'Status (Active First)' },
];

const ROLE_BADGE_STYLES = {
  admin: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
  manager: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  driver: 'bg-blue-50 text-blue-700 ring-blue-600/20',
};

function UserManagementPage() {
  const { user: currentUser, refreshUser } = useAuth();
  const outletContext = useOutletContext();
  const globalSearch = outletContext?.globalSearch || '';

  const [users, setUsers] = useState([]);
  const [summary, setSummary] = useState(null);
  const [searchInput, setSearchInput] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortOption, setSortOption] = useState('createdAt:desc');

  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [banner, setBanner] = useState(null);

  const [detailUser, setDetailUser] = useState(null);
  const [editingUser, setEditingUser] = useState(null);
  const [editError, setEditError] = useState('');
  const [isSubmittingEdit, setIsSubmittingEdit] = useState(false);
  const [togglingUserId, setTogglingUserId] = useState(null);

  const loadUsers = useCallback(async () => {
    setIsLoading(true);
    setFetchError('');
    try {
      const [sortBy, sortOrder] = sortOption.split(':');
      const params = {
        sortBy,
        sortOrder,
      };
      const effectiveSearch = (searchInput || globalSearch).trim();
      if (roleFilter !== 'all') params.role = roleFilter;
      if (statusFilter !== 'all') params.status = statusFilter;
      if (effectiveSearch) params.search = effectiveSearch;

      const response = await getUsers(params);
      setUsers(response?.data?.users || []);
      setSummary(response?.data?.summary || null);
    } catch (error) {
      setFetchError(
        error?.response?.data?.message ||
          'Failed to load user directory from the server.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [roleFilter, statusFilter, searchInput, globalSearch, sortOption]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadUsers();
    }, 180);
    return () => clearTimeout(timer);
  }, [loadUsers]);

  const handleToggleAccountStatus = async (targetUser) => {
    setTogglingUserId(targetUser._id);
    setBanner(null);
    try {
      const nextStatus = !targetUser.isActive;
      const response = await updateUserStatus(targetUser._id, nextStatus);
      setBanner({
        type: 'success',
        text: `${response?.data?.user?.name || targetUser.name} has been ${
          nextStatus ? 'activated' : 'deactivated'
        }.`,
      });
      await loadUsers();
    } catch (error) {
      setBanner({
        type: 'error',
        text:
          error?.response?.data?.message ||
          'Unable to update user account status.',
      });
    } finally {
      setTogglingUserId(null);
    }
  };

  const handleEditSubmit = async (payload) => {
    if (!editingUser?._id) return;
    setIsSubmittingEdit(true);
    setEditError('');
    try {
      const response = await updateUser(editingUser._id, payload);
      const updated = response?.data?.user;
      setBanner({
        type: 'success',
        text: `Updated account details for ${updated?.name || editingUser.name}.`,
      });
      setEditingUser(null);
      await loadUsers();
      if (editingUser._id === currentUser?.id) {
        await refreshUser();
      }
    } catch (error) {
      setEditError(
        error?.response?.data?.message ||
          'Failed to save user changes. Please verify your inputs.'
      );
    } finally {
      setIsSubmittingEdit(false);
    }
  };

  const toggleColumnSort = (field) => {
    const [currentField, currentOrder] = sortOption.split(':');
    if (currentField === field) {
      setSortOption(`${field}:${currentOrder === 'asc' ? 'desc' : 'asc'}`);
    } else {
      setSortOption(`${field}:asc`);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            User Management
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Administer organization accounts, roles, and access status across Admins, Delivery Managers, and Drivers.
          </p>
        </div>

        <button
          type="button"
          onClick={loadUsers}
          disabled={isLoading}
          className="inline-flex items-center gap-1.5 self-start rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60 sm:self-auto"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 text-slate-500 ${
              isLoading ? 'animate-spin' : ''
            }`}
          />
          {isLoading ? 'Refreshing...' : 'Refresh Users'}
        </button>
      </div>

      {/* Status Banner */}
      {banner && (
        <div
          role={banner.type === 'error' ? 'alert' : 'status'}
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-medium ${
            banner.type === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-700'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {banner.type === 'error' ? (
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            )}
            <span>{banner.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setBanner(null)}
            aria-label="Dismiss message"
            className="rounded p-1 hover:bg-black/5"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Summary Cards */}
      <UserSummaryCards summary={summary} isLoading={isLoading && !summary} />

      {/* Search, Filter & Sort Toolbar */}
      <section
        aria-label="User directory filters"
        className="lf-card-enter rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by name, email, or phone..."
              aria-label="Search users"
              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-8 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                aria-label="Clear user search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 md:col-span-2">
            <Filter className="h-4 w-4 shrink-0 text-slate-400" />
            <select
              aria-label="Filter by role"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none"
            >
              {ROLE_FILTERS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none"
            >
              {STATUS_FILTERS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 md:col-span-3">
            <ArrowUpDown className="h-4 w-4 shrink-0 text-slate-400" />
            <select
              aria-label="Sort users"
              value={sortOption}
              onChange={(e) => setSortOption(e.target.value)}
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Fetch Error Banner */}
      {fetchError && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
            <span className="font-medium">{fetchError}</span>
          </div>
          <button
            type="button"
            onClick={loadUsers}
            className="self-start rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 sm:self-auto"
          >
            Retry
          </button>
        </div>
      )}

      {/* Users Table */}
      <section
        aria-label="User directory table"
        className="lf-card-enter overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs"
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h3 className="text-base font-semibold text-slate-900">
            Registered Accounts
          </h3>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 tabular-nums">
            {isLoading ? 'Loading...' : `${users.length} shown`}
          </span>
        </div>

        {isLoading ? (
          <div className="px-6 py-12 text-center text-sm text-slate-500">
            Loading user accounts...
          </div>
        ) : users.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-400">
              <Users className="h-5 w-5" />
            </div>
            <p className="mt-3 text-sm font-medium text-slate-800">
              No user accounts match the current filters
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Adjust your search query, role filter, or account status filter.
            </p>
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th scope="col" className="px-5 py-3">
                    <button
                      type="button"
                      onClick={() => toggleColumnSort('name')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      Name
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Email
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Phone
                  </th>
                  <th scope="col" className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleColumnSort('role')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      Role
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th scope="col" className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleColumnSort('isActive')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      Status
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th scope="col" className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleColumnSort('createdAt')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      Created
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th scope="col" className="px-5 py-3 text-right">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100 bg-white">
                {users.map((record) => {
                  const isSelf = record._id === currentUser?.id;
                  const roleStyle =
                    ROLE_BADGE_STYLES[record.role] ||
                    'bg-slate-100 text-slate-700';

                  return (
                    <tr
                      key={record._id}
                      className="transition-colors hover:bg-slate-50/70"
                    >
                      <td className="whitespace-nowrap px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-900">
                            {record.name}
                          </span>
                          {isSelf && (
                            <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700">
                              You
                            </span>
                          )}
                        </div>
                        {record.driverProfile?.vehicleNumber && (
                          <p className="text-xs text-slate-500">
                            Vehicle: {record.driverProfile.vehicleNumber}
                          </p>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-700">
                        {record.email}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-700 tabular-nums">
                        {record.phone}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${roleStyle}`}
                        >
                          {ROLE_LABELS[record.role] || record.role}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            record.isActive
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              record.isActive ? 'bg-emerald-500' : 'bg-rose-500'
                            }`}
                          />
                          {record.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-500">
                        {formatDateTime(record.createdAt)}
                      </td>

                      <td className="whitespace-nowrap px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDetailUser(record)}
                            title="View user details"
                            aria-label={`View ${record.name}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setEditError('');
                              setEditingUser(record);
                            }}
                            title="Edit user"
                            aria-label={`Edit ${record.name}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-blue-600"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleToggleAccountStatus(record)}
                            disabled={isSelf || togglingUserId === record._id}
                            title={
                              isSelf
                                ? 'Cannot deactivate your own account'
                                : record.isActive
                                  ? 'Deactivate account'
                                  : 'Activate account'
                            }
                            aria-label={
                              record.isActive
                                ? `Deactivate ${record.name}`
                                : `Activate ${record.name}`
                            }
                            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                              record.isActive
                                ? 'border-rose-200 bg-white text-rose-600 hover:bg-rose-50'
                                : 'border-emerald-200 bg-white text-emerald-700 hover:bg-emerald-50'
                            }`}
                          >
                            {record.isActive ? (
                              <>
                                <UserX className="h-3.5 w-3.5" />
                                <span className="hidden sm:inline">Deactivate</span>
                              </>
                            ) : (
                              <>
                                <UserCheck className="h-3.5 w-3.5" />
                                <span className="hidden sm:inline">Activate</span>
                              </>
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            </div>

            {/* Mobile Card List */}
            <div className="divide-y divide-slate-100 md:hidden">
              {users.map((record) => {
                const isSelf = record._id === currentUser?.id;
                const roleStyle =
                  ROLE_BADGE_STYLES[record.role] ||
                  'bg-slate-100 text-slate-700';

                return (
                  <div key={record._id} className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="truncate text-sm font-semibold text-slate-900">
                            {record.name}
                          </p>
                          {isSelf && (
                            <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700">
                              You
                            </span>
                          )}
                        </div>
                        <p className="truncate text-xs text-slate-500">
                          {record.email}
                        </p>
                      </div>

                      <span
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          record.isActive
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            record.isActive ? 'bg-emerald-500' : 'bg-rose-500'
                          }`}
                        />
                        {record.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${roleStyle}`}
                      >
                        {ROLE_LABELS[record.role] || record.role}
                      </span>
                      <span className="tabular-nums">{record.phone}</span>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-[11px] text-slate-400">
                        {formatDateTime(record.createdAt)}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setDetailUser(record)}
                          aria-label={`View ${record.name}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditError('');
                            setEditingUser(record);
                          }}
                          aria-label={`Edit ${record.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-blue-600"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleAccountStatus(record)}
                          disabled={isSelf || togglingUserId === record._id}
                          aria-label={
                            record.isActive
                              ? `Deactivate ${record.name}`
                              : `Activate ${record.name}`
                          }
                          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-45 ${
                            record.isActive
                              ? 'border-rose-200 bg-white text-rose-600'
                              : 'border-emerald-200 bg-white text-emerald-700'
                          }`}
                        >
                          {record.isActive ? (
                            <UserX className="h-3.5 w-3.5" />
                          ) : (
                            <UserCheck className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>

      {/* Modals */}
      <UserDetailsModal
        userRecord={detailUser}
        onClose={() => setDetailUser(null)}
      />

      <UserEditModal
        userRecord={editingUser}
        currentUserId={currentUser?.id}
        isSubmitting={isSubmittingEdit}
        apiError={editError}
        onClose={() => {
          setEditingUser(null);
          setEditError('');
        }}
        onSubmit={handleEditSubmit}
      />
    </div>
  );
}

export default UserManagementPage;
