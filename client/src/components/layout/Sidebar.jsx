import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Truck, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { useAnimatedVisibility } from '../../hooks/useAnimatedVisibility';
import {
  getDefaultDashboardPath,
  getNavigationSectionsForRole,
} from '../../utils/navigation';

const SidebarNavList = memo(function SidebarNavList({
  collapsed,
  navigationSections,
  onNavigateLink,
}) {
  const location = useLocation();
  const navRef = useRef(null);
  const [indicator, setIndicator] = useState({
    top: 0,
    height: 0,
    visible: false,
  });

  // Measure only on route or menu changes; item vertical positions stay fixed across collapse/expand
  useLayoutEffect(() => {
    const navEl = navRef.current;
    if (!navEl) return;

    const activeLink = navEl.querySelector('[data-nav-active="true"]');
    if (!activeLink) {
      setIndicator((prev) => (prev.visible ? { ...prev, visible: false } : prev));
      return;
    }

    const navRect = navEl.getBoundingClientRect();
    const linkRect = activeLink.getBoundingClientRect();
    const nextTop = linkRect.top - navRect.top + navEl.scrollTop;
    const nextHeight = linkRect.height;

    setIndicator((prev) => {
      if (
        prev.visible &&
        Math.abs(prev.top - nextTop) < 0.5 &&
        Math.abs(prev.height - nextHeight) < 0.5
      ) {
        return prev;
      }
      return {
        top: nextTop,
        height: nextHeight,
        visible: true,
      };
    });
  }, [location.pathname, navigationSections]);

  return (
    <nav
      ref={navRef}
      aria-label="Primary Sidebar Navigation"
      className="relative flex-1 space-y-4 overflow-y-auto overflow-x-hidden px-3 py-5"
    >
      {/* Sliding Active Pill Indicator */}
      {indicator.visible && (
        <span
          aria-hidden="true"
          style={{
            transform: `translateY(${indicator.top}px)`,
            height: `${indicator.height}px`,
          }}
          className="pointer-events-none absolute left-3 right-3 top-0 z-0 rounded-lg bg-gradient-to-r from-blue-600 to-blue-500 shadow-md shadow-blue-600/30 transition-[transform,height] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]"
        >
          <span
            className={`absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full bg-white/95 transition-opacity duration-150 ${
              collapsed ? 'opacity-0' : 'opacity-100'
            }`}
          />
        </span>
      )}

      {navigationSections.map((section) => (
        <div key={section.label} className="relative z-10">
          <div className="mb-1.5 flex h-5 items-center px-4 overflow-hidden">
            {collapsed ? (
              <span
                aria-hidden="true"
                className="h-px w-full bg-slate-800/90"
              />
            ) : (
              <p className="whitespace-nowrap text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                {section.label}
              </p>
            )}
          </div>
          <ul className="space-y-1">
            {section.items.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.path}>
                  <NavLink
                    to={item.path}
                    end={item.path === '/' || item.path === '/driver'}
                    onClick={onNavigateLink}
                    title={collapsed ? item.name : undefined}
                    className={({ isActive }) =>
                      `group relative flex h-10 items-center rounded-lg px-4 text-sm font-medium transition-[color,background-color,transform] duration-150 ${
                        collapsed ? 'gap-0' : 'gap-3'
                      } ${
                        isActive
                          ? 'text-white'
                          : 'text-slate-300 hover:translate-x-1 hover:bg-slate-800/80 hover:text-white'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && <span data-nav-active="true" className="sr-only" />}
                        <Icon
                          className={`h-[18px] w-[18px] shrink-0 transition-transform duration-150 ${
                            isActive
                              ? 'text-white scale-105'
                              : 'text-slate-400 group-hover:scale-110 group-hover:text-blue-300'
                          }`}
                        />
                        <span
                          className={`truncate whitespace-nowrap transition-opacity duration-150 ${
                            collapsed
                              ? 'pointer-events-none w-0 opacity-0'
                              : 'opacity-100'
                          }`}
                        >
                          {item.name}
                        </span>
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
  );
});

const SidebarPanelContent = memo(function SidebarPanelContent({
  collapsed,
  homePath,
  appName,
  companyName,
  navigationSections,
  onCloseMobile,
  onNavigateLink,
  onToggleCollapse,
}) {
  return (
    <div className="flex h-full flex-col bg-[#0B172A] text-slate-300">
      {/* Brand header */}
      <div className="flex h-16 shrink-0 items-center justify-between overflow-hidden border-b border-slate-800/80 px-4">
        <NavLink
          to={homePath}
          onClick={onNavigateLink}
          className={`group flex min-w-0 items-center overflow-hidden ${
            collapsed ? 'gap-0 pl-0.5' : 'gap-3'
          }`}
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white shadow-xs transition-transform duration-200 group-hover:scale-105">
            <Truck className="h-5 w-5" />
          </div>
          <div
            className={`min-w-0 whitespace-nowrap transition-opacity duration-150 ${
              collapsed ? 'pointer-events-none w-0 opacity-0' : 'opacity-100'
            }`}
          >
            <span className="block truncate text-sm font-bold tracking-tight text-white">
              {appName}
            </span>
            <span className="block truncate text-[11px] font-medium text-slate-400">
              {companyName}
            </span>
          </div>
        </NavLink>

        {/* Mobile close button */}
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation drawer"
          className="rounded-lg p-1.5 text-slate-400 transition-[color,background-color,transform] duration-150 hover:rotate-90 hover:bg-slate-800 hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <SidebarNavList
        collapsed={collapsed}
        navigationSections={navigationSections}
        onNavigateLink={onNavigateLink}
      />

      {/* Desktop collapse toggle */}
      <div className="hidden overflow-hidden border-t border-slate-800/80 p-3 lg:block">
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className={`group flex h-9 w-full items-center overflow-hidden rounded-lg px-4 text-xs font-medium text-slate-400 transition-[color,background-color] duration-150 hover:bg-slate-800 hover:text-white ${
            collapsed ? 'justify-center px-0' : 'justify-between'
          }`}
        >
          {!collapsed && (
            <span className="whitespace-nowrap">Collapse sidebar</span>
          )}
          {collapsed ? (
            <ChevronRight className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5" />
          ) : (
            <ChevronLeft className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover:-translate-x-0.5" />
          )}
        </button>
      </div>
    </div>
  );
});

function Sidebar({
  isCollapsed,
  onToggleCollapse,
  isMobileOpen,
  onCloseMobile,
}) {
  const { user } = useAuth();
  const { generalSettings, confirmLeaveUnsaved } = useSettings();
  const navigationSections = useMemo(
    () => getNavigationSectionsForRole(user?.role),
    [user?.role]
  );
  const homePath = useMemo(
    () => getDefaultDashboardPath(user?.role),
    [user?.role]
  );
  const { shouldRender: showMobileDrawer, isClosing: isClosingMobile } =
    useAnimatedVisibility(isMobileOpen, 180);

  const handleNavigateLink = useCallback(
    (event) => {
      if (!confirmLeaveUnsaved()) {
        event.preventDefault();
        return;
      }
      onCloseMobile();
    },
    [confirmLeaveUnsaved, onCloseMobile]
  );

  const appName = generalSettings?.appName || 'LogisticsFlow';
  const companyName = generalSettings?.companyName || 'Last-Mile Control';

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && isMobileOpen) {
        onCloseMobile();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMobileOpen, onCloseMobile]);

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside
        className={`hidden shrink-0 overflow-hidden border-r border-slate-800 bg-[#0B172A] transition-[width] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-[width] [contain:layout_style] lg:block ${
          isCollapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        <div className="sticky top-0 h-screen">
          <SidebarPanelContent
            collapsed={isCollapsed}
            homePath={homePath}
            appName={appName}
            companyName={companyName}
            navigationSections={navigationSections}
            onCloseMobile={onCloseMobile}
            onNavigateLink={handleNavigateLink}
            onToggleCollapse={onToggleCollapse}
          />
        </div>
      </aside>

      {/* Mobile slide-over drawer */}
      {showMobileDrawer && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
        >
          <div
            className={`fixed inset-0 bg-slate-900/60 backdrop-blur-[1px] ${
              isClosingMobile ? 'lf-backdrop-exit' : 'lf-backdrop-enter'
            }`}
            onClick={onCloseMobile}
          />
          <aside
            className={`relative z-10 h-full w-72 max-w-[85vw] shadow-xl ${
              isClosingMobile ? 'lf-drawer-exit' : 'lf-drawer-enter'
            }`}
          >
            <SidebarPanelContent
              collapsed={false}
              homePath={homePath}
              appName={appName}
              companyName={companyName}
              navigationSections={navigationSections}
              onCloseMobile={onCloseMobile}
              onNavigateLink={handleNavigateLink}
              onToggleCollapse={onToggleCollapse}
            />
          </aside>
        </div>
      )}
    </>
  );
}

export default memo(Sidebar);
