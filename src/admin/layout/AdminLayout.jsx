import React, { useEffect } from 'react';
import { SeoMeta } from '../../components/seo/SeoMeta';
import { Outlet, useLocation, Link } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { useCmsStore } from '../lib/cmsStore';
import { useAutoSync } from '../hooks/useAutoSync';

export const AdminLayout = () => {
  const isCollapsed = useCmsStore((s) => s.isSidebarCollapsed);
  const isMobileSidebarOpen = useCmsStore((s) => s.isMobileSidebarOpen);
  const closeMobileSidebar = useCmsStore((s) => s.closeMobileSidebar);
  const location = useLocation();

  // Run real-time background sync timer (every 8 seconds + on tab focus + cross-tab events)
  const { newOrderAlert, clearAlert } = useAutoSync(8000);

  // Auto-close mobile sidebar whenever route changes
  useEffect(() => {
    closeMobileSidebar();
  }, [location.pathname, closeMobileSidebar]);

  // Handle Escape key to close mobile sidebar
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isMobileSidebarOpen) {
        closeMobileSidebar();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMobileSidebarOpen, closeMobileSidebar]);

  return (
    <div className="min-h-screen bg-[#FAF7F0] text-espresso font-sans flex relative overflow-x-hidden">
      <SeoMeta
        title="Admin Panel | Zewar by Khushboo"
        description="Zewar by Khushboo store administration."
        path={location.pathname}
        noIndex={true}
      />
      {/* Mobile Drawer Backdrop */}
      {isMobileSidebarOpen && (
        <div
          className="fixed inset-0 bg-espresso/60 backdrop-blur-xs z-40 lg:hidden transition-opacity duration-300"
          onClick={closeMobileSidebar}
          aria-label="Close sidebar overlay"
        />
      )}

      {/* Sidebar Navigation */}
      <Sidebar />

      {/* Main Container */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-300 w-full ml-0 ${
          isCollapsed ? 'lg:ml-[72px]' : 'lg:ml-[260px]'
        }`}
      >
        {/* Sticky Topbar */}
        <Topbar />

        {/* Content Shell */}
        <main className="flex-1 p-3.5 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>

        {/* Floating Real-Time New Order Alert */}
        {newOrderAlert && (
          <div className="fixed bottom-6 right-6 z-50 bg-[#30251F] text-[#FAF7F0] p-4 rounded-[4px] shadow-2xl border border-champagne/50 flex items-center gap-3.5 max-w-sm animate-fade-in">
            <div className="w-9 h-9 rounded-full bg-champagne text-espresso flex items-center justify-center font-bold text-sm shrink-0 shadow-sm">
              🛍️
            </div>
            <div className="flex-1 min-w-0 text-xs">
              <p className="font-semibold text-champagne">New Customer Order!</p>
              <p className="truncate text-ivory/80 font-mono text-[11px]">
                {newOrderAlert.id} • {newOrderAlert.customer?.name || 'Patron'}
              </p>
            </div>
            <Link
              to={`/admin/orders/${newOrderAlert.id}`}
              onClick={clearAlert}
              className="px-2.5 py-1.5 bg-champagne hover:bg-champagne-hover text-espresso font-semibold text-[11px] uppercase tracking-wider rounded-[2px] transition-colors shrink-0"
            >
              View
            </Link>
            <button
              type="button"
              onClick={clearAlert}
              className="text-ivory/50 hover:text-ivory p-1 text-sm shrink-0"
              aria-label="Dismiss alert"
            >
              ✕
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

