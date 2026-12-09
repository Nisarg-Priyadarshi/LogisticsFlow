import { Truck } from 'lucide-react';

function DriverPerformanceTable({ drivers = [], isLoading = false }) {
  return (
    <section
      aria-label="Driver performance report"
      className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs"
    >
      <div className="flex flex-col gap-2 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Driver Performance Report
          </h2>
          <p className="text-xs text-slate-500">
            Reassigned deliveries are attributed once to their latest active or completed assignment to prevent double-counting.
          </p>
        </div>
        <span className="self-start rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 sm:self-auto">
          {isLoading ? 'Loading...' : `${drivers.length} driver${drivers.length === 1 ? '' : 's'}`}
        </span>
      </div>

      {isLoading ? (
        <div className="p-6 text-center text-sm text-slate-500">
          Calculating driver performance metrics...
        </div>
      ) : drivers.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <Truck className="h-5 w-5" />
          </div>
          <p className="mt-3 text-sm font-medium text-slate-700">
            No driver performance records available
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Create driver profiles and assign deliveries to see driver metrics here.
          </p>
        </div>
      ) : (
        <div className="hidden overflow-x-auto md:block">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th scope="col" className="px-5 py-3">
                  Driver Name
                </th>
                <th scope="col" className="px-4 py-3">
                  Vehicle Number
                </th>
                <th scope="col" className="px-4 py-3 text-right">
                  Total Assigned
                </th>
                <th scope="col" className="px-4 py-3 text-right">
                  Delivered
                </th>
                <th scope="col" className="px-4 py-3 text-right">
                  Failed
                </th>
                <th scope="col" className="px-4 py-3 text-right">
                  Returned
                </th>
                <th scope="col" className="px-5 py-3">
                  Delivery Success Rate
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {drivers.map((driver) => {
                const rate = Number(driver.deliverySuccessRate || 0);
                const rateBadgeStyle =
                  driver.totalAssignedDeliveries === 0
                    ? 'bg-slate-100 text-slate-500'
                    : rate >= 85
                      ? 'bg-emerald-50 text-emerald-700'
                      : rate >= 60
                        ? 'bg-amber-50 text-amber-700'
                        : 'bg-rose-50 text-rose-700';

                const barColor =
                  driver.totalAssignedDeliveries === 0
                    ? 'bg-slate-200'
                    : rate >= 85
                      ? 'bg-emerald-500'
                      : rate >= 60
                        ? 'bg-amber-500'
                        : 'bg-rose-500';

                return (
                  <tr
                    key={driver.driverId}
                    className="transition-colors hover:bg-slate-50/70"
                  >
                    <td className="whitespace-nowrap px-5 py-3.5">
                      <p className="font-semibold text-slate-900">
                        {driver.driverName}
                      </p>
                      {driver.vehicleType && (
                        <p className="text-xs text-slate-500">
                          {driver.vehicleType}
                        </p>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs font-medium text-slate-700">
                      {driver.vehicleNumber}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right font-semibold text-slate-900 tabular-nums">
                      {driver.totalAssignedDeliveries}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right font-semibold text-emerald-700 tabular-nums">
                      {driver.successfullyDelivered}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right font-semibold text-rose-600 tabular-nums">
                      {driver.failedDeliveries}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right font-semibold text-purple-600 tabular-nums">
                      {driver.returnedDeliveries}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full ${barColor}`}
                            style={{ width: `${Math.min(100, Math.max(0, rate))}%` }}
                          />
                        </div>
                        <span
                          className={`rounded-md px-2 py-0.5 text-xs font-semibold tabular-nums ${rateBadgeStyle}`}
                        >
                          {rate.toFixed(1)}%
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {!isLoading && drivers.length > 0 && (
        <div className="divide-y divide-slate-100 md:hidden">
          {drivers.map((driver) => {
            const rate = Number(driver.deliverySuccessRate || 0);
            const rateBadgeStyle =
              driver.totalAssignedDeliveries === 0
                ? 'bg-slate-100 text-slate-500'
                : rate >= 85
                  ? 'bg-emerald-50 text-emerald-700'
                  : rate >= 60
                    ? 'bg-amber-50 text-amber-700'
                    : 'bg-rose-50 text-rose-700';

            return (
              <div key={driver.driverId} className="space-y-2.5 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {driver.driverName}
                    </p>
                    <p className="font-mono text-xs text-slate-500">
                      {driver.vehicleNumber}
                      {driver.vehicleType ? ` · ${driver.vehicleType}` : ''}
                    </p>
                  </div>
                  <span
                    className={`rounded-md px-2 py-0.5 text-xs font-semibold tabular-nums ${rateBadgeStyle}`}
                  >
                    {rate.toFixed(1)}%
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-2 rounded-lg bg-slate-50 p-2.5 text-center text-xs">
                  <div>
                    <p className="text-[10px] text-slate-500">Assigned</p>
                    <p className="font-semibold text-slate-900 tabular-nums">
                      {driver.totalAssignedDeliveries}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-500">Delivered</p>
                    <p className="font-semibold text-emerald-700 tabular-nums">
                      {driver.successfullyDelivered}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-500">Failed</p>
                    <p className="font-semibold text-rose-600 tabular-nums">
                      {driver.failedDeliveries}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-500">Returned</p>
                    <p className="font-semibold text-purple-600 tabular-nums">
                      {driver.returnedDeliveries}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default DriverPerformanceTable;
