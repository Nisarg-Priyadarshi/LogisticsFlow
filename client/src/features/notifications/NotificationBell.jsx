import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Bell,
  Check,
  CheckCheck,
  CheckCircle2,
  ClipboardList,
  Package,
  RefreshCw,
  RotateCcw,
  Truck,
  XCircle,
} from 'lucide-react';
import { useAnimatedVisibility } from '../../hooks/useAnimatedVisibility';
import {
  getNotifications,
  getUnreadNotificationCount,
  markAllNotificationsRead,
  markNotificationRead,
} from '../../services/notificationService';
import { formatDateTime } from '../../utils/deliveryFormatters';

const POLL_INTERVAL_MS = 15000;

const NOTIFICATION_STYLE = {
  assignment_assigned: {
    icon: ClipboardList,
    iconClasses: 'bg-blue-50 text-blue-600',
  },
  delivery_reassigned: {
    icon: Truck,
    iconClasses: 'bg-indigo-50 text-indigo-600',
  },
  assignment_accepted: {
    icon: CheckCircle2,
    iconClasses: 'bg-emerald-50 text-emerald-600',
  },
  assignment_declined: {
    icon: XCircle,
    iconClasses: 'bg-amber-50 text-amber-600',
  },
  delivery_status_updated: {
    icon: Package,
    iconClasses: 'bg-sky-50 text-sky-600',
  },
  delivery_failed: {
    icon: AlertCircle,
    iconClasses: 'bg-rose-50 text-rose-600',
  },
  delivery_completed: {
    icon: CheckCircle2,
    iconClasses: 'bg-emerald-50 text-emerald-600',
  },
  delivery_returned: {
    icon: RotateCcw,
    iconClasses: 'bg-purple-50 text-purple-600',
  },
};

const formatRelativeTimestamp = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSeconds < 60) return 'Just now';
  if (diffSeconds < 3600) return `${Math.floor(diffSeconds / 60)}m ago`;
  if (diffSeconds < 86400) return `${Math.floor(diffSeconds / 3600)}h ago`;
  return formatDateTime(value);
};

function NotificationBell({ isOpen, onToggle, onClose }) {
  const containerRef = useRef(null);
  const isMountedRef = useRef(false);
  const isOpenRef = useRef(isOpen);
  const prevUnreadRef = useRef(0);
  const { shouldRender, isClosing } = useAnimatedVisibility(isOpen, 140);

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isBellRinging, setIsBellRinging] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isMarkingAll, setIsMarkingAll] = useState(false);
  const [markingId, setMarkingId] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    isOpenRef.current = isOpen;
  }, [isOpen]);

  const fetchNotifications = useCallback(async (targetPage = 1, append = false) => {
    if (append) {
      setIsLoadingMore(true);
    } else {
      setIsLoading(true);
    }
    setError('');
    try {
      const response = await getNotifications({ page: targetPage, limit: 15 });
      if (!isMountedRef.current) return;
      const incoming = response?.data?.notifications || [];
      setNotifications((prev) => (append ? [...prev, ...incoming] : incoming));
      setUnreadCount(response?.data?.unreadCount ?? 0);
      setPage(response?.data?.pagination?.page ?? targetPage);
      setHasMore(Boolean(response?.data?.pagination?.hasMore));
    } catch (err) {
      if (!isMountedRef.current) return;
      setError(
        err?.response?.data?.message || 'Unable to load notifications right now.'
      );
    } finally {
      if (isMountedRef.current) {
        setIsLoading(false);
        setIsLoadingMore(false);
      }
    }
  }, []);

  const refreshUnreadCount = useCallback(async () => {
    try {
      const response = await getUnreadNotificationCount();
      if (!isMountedRef.current) return;
      const nextCount = response?.data?.unreadCount ?? 0;
      setUnreadCount(nextCount);
      if (isOpenRef.current) {
        fetchNotifications(1, false);
      }
    } catch {
      // Keep polling quiet on transient network failures
    }
  }, [fetchNotifications]);

  // Initial load, polling interval, focus refresh, and click-outside/Escape handling
  useEffect(() => {
    isMountedRef.current = true;
    refreshUnreadCount();

    const intervalId = setInterval(() => {
      refreshUnreadCount();
    }, POLL_INTERVAL_MS);

    const handleWindowFocus = () => {
      refreshUnreadCount();
    };

    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        onClose();
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && isOpenRef.current) {
        onClose();
      }
    };

    window.addEventListener('focus', handleWindowFocus);
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      isMountedRef.current = false;
      clearInterval(intervalId);
      window.removeEventListener('focus', handleWindowFocus);
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [refreshUnreadCount, onClose]);

  useEffect(() => {
    if (unreadCount > prevUnreadRef.current) {
      setIsBellRinging(true);
      const timer = setTimeout(() => {
        if (isMountedRef.current) setIsBellRinging(false);
      }, 700);
      prevUnreadRef.current = unreadCount;
      return () => clearTimeout(timer);
    }
    prevUnreadRef.current = unreadCount;
    return undefined;
  }, [unreadCount]);

  useEffect(() => {
    if (isOpen) {
      fetchNotifications(1, false);
    }
  }, [isOpen, fetchNotifications]);

  const handleMarkAsRead = async (notification) => {
    if (!notification || notification.isRead || markingId === notification._id) {
      return;
    }
    setMarkingId(notification._id);
    try {
      const response = await markNotificationRead(notification._id);
      if (!isMountedRef.current) return;
      const updated = response?.data?.notification;
      setNotifications((prev) =>
        prev.map((item) =>
          item._id === notification._id
            ? updated || { ...item, isRead: true }
            : item
        )
      );
      if (typeof response?.data?.unreadCount === 'number') {
        setUnreadCount(response.data.unreadCount);
      } else {
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }
    } catch (err) {
      if (!isMountedRef.current) return;
      setError(
        err?.response?.data?.message || 'Failed to mark notification as read.'
      );
    } finally {
      if (isMountedRef.current) {
        setMarkingId(null);
      }
    }
  };

  const handleMarkAllAsRead = async () => {
    if (unreadCount === 0 || isMarkingAll) return;
    setIsMarkingAll(true);
    setError('');
    try {
      await markAllNotificationsRead();
      if (!isMountedRef.current) return;
      setNotifications((prev) =>
        prev.map((item) => ({ ...item, isRead: true }))
      );
      setUnreadCount(0);
    } catch (err) {
      if (!isMountedRef.current) return;
      setError(
        err?.response?.data?.message || 'Failed to mark all notifications as read.'
      );
    } finally {
      if (isMountedRef.current) {
        setIsMarkingAll(false);
      }
    }
  };

  const badgeLabel = unreadCount > 99 ? '99+' : String(unreadCount);

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={onToggle}
        aria-label="Notifications"
        aria-expanded={isOpen}
        className="group relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-all duration-150 hover:-translate-y-0.5 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 hover:shadow-xs"
      >
        <Bell className={`h-4 w-4 ${isBellRinging ? 'lf-bell-ring text-blue-600' : ''}`} />
        {unreadCount > 0 && (
          <span
            key={unreadCount}
            className="lf-badge-pop absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-bold text-white ring-2 ring-white tabular-nums"
          >
            <span className="lf-live-pulse absolute inset-0 rounded-full bg-blue-500/40" />
            <span className="relative">{badgeLabel}</span>
          </span>
        )}
      </button>

      {shouldRender && (
        <div
          role="dialog"
          aria-label="Notifications panel"
          className={`fixed inset-x-3 top-[4.25rem] z-40 rounded-xl border border-slate-200 bg-white shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96 ${
            isClosing ? 'lf-dropdown-exit' : 'lf-dropdown-enter'
          }`}
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-semibold text-slate-900 sm:text-sm">
                Notifications
              </h3>
              <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700 tabular-nums">
                {unreadCount} unread
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => fetchNotifications(1, false)}
                disabled={isLoading}
                title="Refresh notifications"
                aria-label="Refresh notifications"
                className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`}
                />
              </button>

              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllAsRead}
                  disabled={isMarkingAll}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-blue-600 transition-colors hover:bg-blue-50 disabled:opacity-50"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  {isMarkingAll ? 'Marking...' : 'Mark all read'}
                </button>
              )}
            </div>
          </div>

          {/* Error banner */}
          {error && (
            <div
              role="alert"
              className="flex items-center justify-between gap-2 border-b border-rose-100 bg-rose-50 px-4 py-2 text-xs text-rose-700"
            >
              <span>{error}</span>
              <button
                type="button"
                onClick={() => fetchNotifications(1, false)}
                className="font-semibold underline hover:text-rose-900"
              >
                Retry
              </button>
            </div>
          )}

          {/* List */}
          <div className="max-h-[65vh] divide-y divide-slate-100 overflow-y-auto sm:max-h-96">
            {isLoading && notifications.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs text-slate-500">
                Loading notifications...
              </div>
            ) : notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                  <Bell className="h-5 w-5" />
                </div>
                <p className="mt-3 text-xs font-semibold text-slate-800">
                  You&apos;re all caught up
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  New assignment and delivery alerts will appear here automatically.
                </p>
              </div>
            ) : (
              notifications.map((item) => {
                const style =
                  NOTIFICATION_STYLE[item.type] ||
                  NOTIFICATION_STYLE.delivery_status_updated;
                const Icon = style.icon;
                const isUnread = !item.isRead;

                return (
                  <div
                    key={item._id}
                    className={`flex items-start gap-3 px-4 py-3 transition-all duration-150 ${
                      isUnread
                        ? 'bg-blue-50/45 hover:translate-x-0.5 hover:bg-blue-50/80'
                        : 'bg-white hover:translate-x-0.5 hover:bg-slate-50'
                    }`}
                  >
                    <div
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${style.iconClasses}`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p
                          className={`text-xs leading-snug ${
                            isUnread
                              ? 'font-semibold text-slate-900'
                              : 'font-medium text-slate-700'
                          }`}
                        >
                          {item.title}
                        </p>
                        {isUnread && (
                          <span
                            title="Unread"
                            className="mt-1 h-2 w-2 shrink-0 rounded-full bg-blue-600"
                          />
                        )}
                      </div>

                      <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                        {item.message}
                      </p>

                      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-[11px] text-slate-400">
                          <span>{formatRelativeTimestamp(item.createdAt)}</span>
                          {item.relatedDelivery?.trackingId && (
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-600">
                              {item.relatedDelivery.trackingId}
                            </span>
                          )}
                        </div>

                        {isUnread && (
                          <button
                            type="button"
                            onClick={() => handleMarkAsRead(item)}
                            disabled={markingId === item._id}
                            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-blue-600 transition-colors hover:bg-blue-100/70 disabled:opacity-50"
                          >
                            <Check className="h-3 w-3" />
                            {markingId === item._id ? 'Saving...' : 'Mark read'}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Pagination Footer */}
          {hasMore && (
            <div className="border-t border-slate-100 px-4 py-2 text-center">
              <button
                type="button"
                onClick={() => fetchNotifications(page + 1, true)}
                disabled={isLoadingMore}
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 disabled:opacity-50"
              >
                {isLoadingMore ? 'Loading more...' : 'Load older notifications'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default NotificationBell;
