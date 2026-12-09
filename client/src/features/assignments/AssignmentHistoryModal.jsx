import { useEffect, useState } from 'react';
import { Clock, RefreshCw, X } from 'lucide-react';
import StatusBadge from '../../components/common/StatusBadge';
import { useAnimatedItem } from '../../hooks/useAnimatedVisibility';
import { getDeliveryAssignmentHistory } from '../../services/assignmentService';
import { formatDateTime } from '../../utils/deliveryFormatters';

function AssignmentHistoryModal({ delivery, onClose }) {
  const { visibleItem: activeDelivery, isClosing } = useAnimatedItem(delivery, 150);
  const [history, setHistory] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!delivery?._id) return undefined;

    let isMounted = true;
    setIsLoading(true);
    setError('');

    getDeliveryAssignmentHistory(delivery._id)
      .then((res) => {
        if (isMounted) {
          setHistory(res?.data?.history || []);
        }
      })
      .catch((err) => {
        if (isMounted) {
          setError(
            err?.response?.data?.message ||
              'Failed to load assignment history.'
          );
        }
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [delivery]);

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

  if (!activeDelivery) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px] ${
        isClosing ? 'lf-backdrop-exit' : 'lf-backdrop-enter'
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="assignment-history-title"
      onClick={onClose}
    >
      <div
        className={`flex max-h-[85vh] w-full max-w-xl flex-col rounded-2xl border border-slate-200 bg-white shadow-xl ${
          isClosing ? 'lf-modal-exit' : 'lf-modal-enter'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <p className="text-xs font-medium text-slate-500">
              Assignment History
            </p>
            <h3
              id="assignment-history-title"
              className="mt-0.5 text-lg font-semibold text-slate-900 tabular-nums"
            >
              {activeDelivery.trackingId}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close assignment history"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {isLoading ? (
            <div className="flex items-center justify-center gap-2 py-8 text-xs text-slate-500">
              <RefreshCw className="h-4 w-4 animate-spin text-blue-600" />
              Loading assignment history...
            </div>
          ) : error ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700">
              {error}
            </div>
          ) : history.length === 0 ? (
            <p className="text-center text-xs text-slate-500">
              No assignment records found for this delivery.
            </p>
          ) : (
            <ul className="space-y-3">
              {history.map((item) => (
                <li
                  key={item._id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-semibold text-slate-900">
                        {item.driver?.name || 'Driver'}
                      </span>
                      <span className="mx-1.5 text-slate-300">·</span>
                      <span className="text-slate-500">
                        {item.driver?.vehicleType} ({item.driver?.vehicleNumber})
                      </span>
                    </div>
                    <StatusBadge status={item.assignmentStatus} />
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      Assigned: {formatDateTime(item.assignedAt)}
                    </span>
                    {item.acceptedAt && (
                      <span>Accepted: {formatDateTime(item.acceptedAt)}</span>
                    )}
                    {item.declinedAt && (
                      <span>Declined: {formatDateTime(item.declinedAt)}</span>
                    )}
                    {item.assignedBy?.name && (
                      <span>By: {item.assignedBy.name}</span>
                    )}
                  </div>

                  {item.declineReason && (
                    <p className="mt-2 rounded-md border border-rose-100 bg-rose-50 px-2.5 py-1.5 text-rose-700">
                      <span className="font-semibold">Reason: </span>
                      {item.declineReason}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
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

export default AssignmentHistoryModal;
