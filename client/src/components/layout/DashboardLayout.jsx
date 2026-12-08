import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import { ALL_NAV_ITEMS } from '../../utils/navigation';

function DashboardLayout() {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const location = useLocation();

  const currentNav =
    ALL_NAV_ITEMS.find((item) => item.path === location.pathname) ||
    ALL_NAV_ITEMS[0];

  return (
    <div className="flex min-h-screen w-full bg-slate-50 text-slate-900">
      <Sidebar
        isCollapsed={isCollapsed}
        onToggleCollapse={() => setIsCollapsed((prev) => !prev)}
        isMobileOpen={isMobileOpen}
        onCloseMobile={() => setIsMobileOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          pageTitle={currentNav.name}
          sectionLabel={currentNav.section}
          onOpenMobileMenu={() => setIsMobileOpen(true)}
          searchQuery={globalSearch}
          onSearchChange={setGlobalSearch}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-[1440px]">
            <Outlet context={{ globalSearch, setGlobalSearch }} />
          </div>
        </main>
      </div>
    </div>
  );
}

export default DashboardLayout;
