import { ArrowRight, Layers } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getDefaultDashboardPath } from '../../utils/navigation';

function PlaceholderPage({
  title,
  description,
  icon: Icon,
  category,
  plannedCapabilities = [],
}) {
  const { user } = useAuth();
  const homePath = getDefaultDashboardPath(user?.role);

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Icon className="h-6 w-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                  {category}
                </span>
                <span className="rounded-md bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">
                  Scheduled for Next Phase
                </span>
              </div>
              <h2 className="mt-2 text-xl font-semibold text-slate-900">
                {title}
              </h2>
              <p className="mt-1 max-w-2xl text-sm text-slate-600">
                {description}
              </p>
            </div>
          </div>

          <Link
            to={homePath}
            className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            Back to Dashboard
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {plannedCapabilities.length > 0 && (
          <div className="mt-8 border-t border-slate-100 pt-6">
            <div className="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <Layers className="h-4 w-4 text-slate-400" />
              Planned Module Capabilities
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {plannedCapabilities.map((item) => (
                <div
                  key={item.title}
                  className="rounded-lg border border-slate-200 bg-slate-50/70 p-4"
                >
                  <h3 className="text-sm font-semibold text-slate-800">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default PlaceholderPage;
