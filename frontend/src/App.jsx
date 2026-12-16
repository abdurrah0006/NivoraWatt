import { lazy, Suspense, useCallback, useState } from 'react';
import { Route, Routes } from 'react-router-dom';
import { Sidebar } from './components/layout/Sidebar.jsx';
import { Topbar } from './components/layout/Topbar.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import LoginPage from './pages/LoginPage.jsx';

const WasteFinderPage = lazy(() => import('./pages/WasteFinderPage.jsx'));
const BuildingsPage = lazy(() => import('./pages/BuildingsPage.jsx'));
const SettingsPage = lazy(() => import('./pages/SettingsPage.jsx'));
const ManageBuildingsPage = lazy(() => import('./pages/manage/ManageBuildingsPage.jsx'));
const ManageRoomsPage = lazy(() => import('./pages/manage/ManageRoomsPage.jsx'));
const ManageSchedulesPage = lazy(() => import('./pages/manage/ManageSchedulesPage.jsx'));

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      const saved = window.localStorage.getItem('nivorawatt.navigation') ?? window.localStorage.getItem('nevora-watt.navigation');
      return saved === 'collapsed';
    } catch {
      return false;
    }
  });
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  const toggleNavigation = () => {
    const next = !collapsed;
    setCollapsed(next);
    try {
      window.localStorage.setItem('nivorawatt.navigation', next ? 'collapsed' : 'expanded');
    } catch {
      // Keep the current layout when browser storage is unavailable.
    }
  };

  return (
    <div className="min-h-screen bg-canvas" style={{ '--sidebar-width': collapsed ? '72px' : '228px' }}>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-lg focus:bg-surface focus:px-4 focus:py-2 focus:text-ink-primary">
        Skip to content
      </a>
      <Sidebar open={menuOpen} onClose={closeMenu} collapsed={collapsed} onToggle={toggleNavigation} />
      <div className="min-w-0 lg:pl-[var(--sidebar-width)] motion-safe:lg:transition-[padding-left] motion-safe:lg:duration-200">
        <Topbar menuOpen={menuOpen} onMenu={() => setMenuOpen(true)} />
        <main id="main" tabIndex={-1}>
          <Suspense fallback={<p role="status" className="p-6 text-sm text-ink-secondary lg:px-8">Loading page…</p>}>
            <Routes>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/waste" element={<WasteFinderPage />} />
              <Route path="/buildings" element={<BuildingsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/manage/buildings" element={<ManageBuildingsPage />} />
              <Route path="/manage/rooms" element={<ManageRoomsPage />} />
              <Route path="/manage/schedules" element={<ManageSchedulesPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </main>
      </div>
    </div>
  );
}
