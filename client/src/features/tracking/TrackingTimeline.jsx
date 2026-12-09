import { CheckCircle2, Circle, Clock, XCircle } from 'lucide-react';
import StatusBadge from '../../components/common/StatusBadge';
import { formatDateTime } from '../../utils/deliveryFormatters';

const WORKFLOW_STEPS = [
  { key: 'pending', label: 'Pending' },
  { key: 'assigned', label: 'Assigned' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'picked_up', label: 'Picked Up' },
  { key: 'in_transit', label: 'In Transit' },
  { key: 'delivered', label: 'Delivered' },
];

const getStepIndex = (status) => {
  const idx = WORKFLOW_STEPS.findIndex((step) => step.key === status);
  return idx;
};

function TrackingTimeline({ currentStatus, timeline = [] }) {
  const activeStepIndex = getStepIndex(currentStatus);
  const isException =
    currentStatus === 'failed' ||
    currentStatus === 'returned' ||
    currentStatus === 'cancelled';

  return (
    <div className="space-y-6">
      {/* Linear Progress Stepper */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Delivery Progress
          </h4>
          {isException && <StatusBadge status={currentStatus} />}
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {WORKFLOW_STEPS.map((step, index) => {
            const isReached =
              !isException && activeStepIndex >= 0 && index <= activeStepIndex;
            const isCurrent = !isException && currentStatus === step.key;

            return (
              <div
                key={step.key}
                style={{ animationDelay: `${index * 45}ms` }}
                className={`lf-card-enter flex items-center gap-2 rounded-lg border px-2.5 py-2 text-xs transition-all duration-200 ${
                  isCurrent
                    ? 'lf-active-halo border-blue-300 bg-blue-50 font-semibold text-blue-800 shadow-xs'
                    : isReached
                    ? 'border-emerald-200 bg-emerald-50/70 font-medium text-emerald-800'
                    : 'border-slate-200 bg-white text-slate-400'
                }`}
              >
                {isReached ? (
                  <CheckCircle2
                    className={`h-3.5 w-3.5 shrink-0 ${
                      isCurrent ? 'lf-live-pulse text-blue-600' : 'text-emerald-600'
                    }`}
                  />
                ) : (
                  <Circle className="h-3.5 w-3.5 shrink-0 text-slate-300" />
                )}
                <span className="truncate">{step.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Chronological StatusHistory Audit Log */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <Clock className="h-3.5 w-3.5" />
            Chronological Status History ({timeline.length})
          </h4>
        </div>

        {timeline.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 px-4 py-6 text-center text-xs text-slate-500">
            No status transitions have been recorded for this delivery yet.
          </div>
        ) : (
          <ol className="relative ml-2 space-y-4 border-l-2 border-slate-200 pl-5">
            {timeline.map((entry, idx) => {
              const isFailed = entry.newStatus === 'failed';
              const isLatest = idx === timeline.length - 1;
              return (
                <li
                  key={entry._id}
                  style={{ animationDelay: `${Math.min(idx, 6) * 40}ms` }}
                  className="lf-card-enter relative"
                >
                  <span
                    className={`absolute -left-[27px] top-1 flex h-4 w-4 items-center justify-center rounded-full ring-4 ring-white ${
                      isFailed
                        ? 'bg-rose-500 text-white'
                        : isLatest
                        ? 'lf-active-halo bg-blue-600 text-white'
                        : 'bg-blue-600 text-white'
                    }`}
                  >
                    {isFailed ? (
                      <XCircle className="h-2.5 w-2.5" />
                    ) : (
                      <span
                        className={`h-1.5 w-1.5 rounded-full bg-white ${
                          isLatest ? 'lf-live-pulse' : ''
                        }`}
                      />
                    )}
                  </span>

                  <div
                    className={`rounded-xl border p-3.5 text-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm ${
                      isFailed
                        ? 'border-rose-200 bg-rose-50/50 hover:border-rose-300'
                        : 'border-slate-200 bg-white hover:border-blue-200/80'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        {entry.previousStatus ? (
                          <>
                            <StatusBadge status={entry.previousStatus} />
                            <span className="text-slate-400">→</span>
                          </>
                        ) : (
                          <span className="text-slate-400">Initial →</span>
                        )}
                        <StatusBadge status={entry.newStatus} />
                      </div>

                      <span className="text-[11px] text-slate-500 tabular-nums">
                        {formatDateTime(entry.timestamp)}
                      </span>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                      <span>
                        Updated by:{' '}
                        <span className="font-semibold text-slate-700">
                          {entry.updatedBy?.name || 'System'}
                        </span>
                      </span>
                      {entry.updatedBy?.role && (
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 capitalize text-slate-600">
                          {entry.updatedBy.role}
                        </span>
                      )}
                    </div>

                    {entry.note && (
                      <p
                        className={`mt-2 rounded-md px-2.5 py-1.5 ${
                          isFailed
                            ? 'bg-rose-100/70 font-medium text-rose-800'
                            : 'bg-slate-50 text-slate-700'
                        }`}
                      >
                        {isFailed ? 'Failure Reason: ' : ''}
                        {entry.note}
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </div>
  );
}

export default TrackingTimeline;
