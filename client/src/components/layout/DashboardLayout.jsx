import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import ErrorBoundary from '../common/ErrorBoundary';
import { useSettings } from '../../context/SettingsContext';
import { ALL_NAV_ITEMS } from '../../utils/navigation';

const MainRouteContent = memo(function MainRouteContent({
  pathname,
  outletContext,
}) {
  return (
    <main className="flex-1 p-4 sm:p-6 lg:p-8">
      <ErrorBoundary key={pathname} variant="page">
        <div key={pathname} className="lf-page-enter mx-auto max-w-[1440px]">
          <Outlet context={outletContext} />
        </div>
      </ErrorBoundary>
    </main>
  );
});

function DashboardLayout() {
  const { appearance } = useSettings();
  const [isCollapsed, setIsCollapsed] = useState(() =>
    Boolean(appearance?.sidebarCollapsed)
  );
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const location = useLocation();

  useEffect(() => {
    setIsCollapsed(Boolean(appearance?.sidebarCollapsed));
  }, [appearance?.sidebarCollapsed]);

  const currentNav = useMemo(
    () =>
      ALL_NAV_ITEMS.find((item) => item.path === location.pathname) ||
      ALL_NAV_ITEMS[0],
    [location.pathname]
  );

  const handleToggleCollapse = useCallback(() => {
    setIsCollapsed((prev) => !prev);
  }, []);

  const handleOpenMobile = useCallback(() => {
    setIsMobileOpen(true);
  }, []);

  const handleCloseMobile = useCallback(() => {
    setIsMobileOpen(false);
  }, []);

  const outletContext = useMemo(
    () => ({ globalSearch, setGlobalSearch }),
    [globalSearch]
  );

  return (
    <div className="flex min-h-screen w-full bg-slate-50 text-slate-900">
      <Sidebar
        isCollapsed={isCollapsed}
        onToggleCollapse={handleToggleCollapse}
        isMobileOpen={isMobileOpen}
        onCloseMobile={handleCloseMobile}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          pageTitle={currentNav.name}
          sectionLabel={currentNav.section}
          onOpenMobileMenu={handleOpenMobile}
          searchQuery={globalSearch}
          onSearchChange={setGlobalSearch}
        />

        <MainRouteContent
          pathname={location.pathname}
          outletContext={outletContext}
        />
      </div>
    </div>
  );
}

export default DashboardLayout;
