import { useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Truck, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  getDefaultDashboardPath,
  getNavigationSectionsForRole,
} from '../../utils/navigation';

function Sidebar({
  isCollapsed,
  onToggleCollapse,
  isMobileOpen,
  onCloseMobile,
}) {
  const { user } = useAuth();
  const navigationSections = getNavigationSectionsForRole(user?.role);
  const homePath = getDefaultDashboardPath(user?.role);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && isMobileOpen) {
        onCloseMobile();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMobileOpen, onCloseMobile]);

  const renderNavContent = (collapsed) => (
    <div className="flex h-full flex-col bg-[#0B172A] text-slate-300">
      {/* Brand header */}
      <div
        className={`flex h-16 shrink-0 items-center border-b border-slate-800/80 px-4 ${
          collapsed ? 'justify-center' : 'justify-between'
        }`}
      >
        <NavLink
          to={homePath}
          onClick={onCloseMobile}
          className="flex items-center gap-3 overflow-hidden"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white shadow-xs">
            <Truck className="h-5 w-5" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <span className="block truncate text-sm font-bold tracking-tight text-white">
                LogisticsFlow
              </span>
              <span className="block truncate text-[11px] font-medium text-slate-400">
                Last-Mile Control
              </span>
            </div>
          )}
        </NavLink>

        {/* Mobile close button */}
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation drawer"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Role-based navigation items */}
      <nav
        aria-label="Primary Sidebar Navigation"
        className="flex-1 space-y-5 overflow-y-auto px-3 py-5"
      >
        {navigationSections.map((section) => (
          <div key={section.label}>
            {!collapsed && (
              <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                {section.label}
              </p>
            )}
            <ul className="space-y-1">
              {section.items.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.path}>
                    <NavLink
                      to={item.path}
                      end={item.path === '/' || item.path === '/driver'}
                      onClick={onCloseMobile}
                      title={collapsed ? item.name : undefined}
                      className={({ isActive }) =>
                        `group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                          collapsed ? 'justify-center' : ''
                        } ${
                          isActive
                            ? 'bg-blue-600 text-white shadow-xs'
                            : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <Icon
                            className={`h-[18px] w-[18px] shrink-0 ${
                              isActive
                                ? 'text-white'
                                : 'text-slate-400 group-hover:text-white'
                            }`}
                          />
                          {!collapsed && (
                            <span className="truncate">{item.name}</span>
                          )}
                        </>
                      )}
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Desktop collapse toggle */}
      <div className="hidden border-t border-slate-800/80 p-3 lg:block">
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-400 transition-colors hover:bg-slate-800 hover:text-white ${
            collapsed ? 'justify-center' : 'justify-between'
          }`}
        >
          {!collapsed && <span>Collapse sidebar</span>}
          {collapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-slate-800 transition-all duration-200 lg:block ${
          isCollapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        <div className="sticky top-0 h-screen">
          {renderNavContent(isCollapsed)}
        </div>
      </aside>

      {/* Mobile slide-over drawer */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] shadow-xl">
            {renderNavContent(false)}
          </aside>
        </div>
      )}
    </>
  );
}

export default Sidebar;
