import { ChevronRight, RefreshCw } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useDataRefresh } from '../../context/DataRefreshContext.jsx';
import { useApi } from '../../hooks/useApi.js';
import { healthApi } from '../../api/endpoints.js';
import { Icon } from '../ui/Icon.jsx';
import { IconButton } from '../ui/IconButton.jsx';
import { ThemeToggle } from '../ui/ThemeToggle.jsx';
import { LiveClock } from './LiveClock.jsx';
import { DataFreshness } from './DataFreshness.jsx';
import { BrandLogo } from './BrandLogo.jsx';
import { MANAGE_ITEMS, NAV_ITEMS } from '../../utils/constants.js';

function findPageLabel(pathname) {
  const mainItem = NAV_ITEMS.find((item) => (item.end ? pathname === item.to : pathname.startsWith(item.to)));
  if (mainItem) return mainItem.label;
  const manageItem = MANAGE_ITEMS.find((item) => pathname.startsWith(item.to));
  return manageItem ? 'Manage ' + manageItem.label.toLowerCase() : 'Page unavailable';
}

export function Topbar({ menuOpen, onMenu }) {
  const { refresh, isRefreshing } = useDataRefresh();
  const { data: health, error } = useApi(healthApi.get, [], { markFresh: false });
  const { pathname } = useLocation();
  const state = error ? 'API offline' : health?.dataSource === 'json' ? 'Offline dataset' : health ? 'API online' : 'Connecting';

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface">
      <div className="flex min-h-16 items-center justify-between gap-2 px-3 sm:px-6 lg:px-8">
        <div className="lg:hidden"><BrandLogo onToggle={onMenu} expanded={menuOpen} opensDialog /></div>
        <div className="hidden min-w-0 items-center gap-2 text-sm lg:flex">
          <span className="font-medium text-ink-muted">Workspace</span>
          <Icon icon={ChevronRight} size="sm" className="text-ink-muted" />
          <span className="truncate font-semibold text-ink-primary">{findPageLabel(pathname)}</span>
        </div>
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <div className="flex items-center gap-2 sm:mr-1 sm:border-r sm:border-line sm:pr-3">
            <DataFreshness state={state} />
            <LiveClock />
          </div>
          <IconButton icon={RefreshCw} label="Refresh data" onClick={refresh} disabled={isRefreshing} className={isRefreshing ? 'motion-safe:animate-spin' : ''} />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
