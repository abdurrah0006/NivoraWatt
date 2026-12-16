import { useEffect, useState } from 'react';
import { BrandLogo } from './BrandLogo.jsx';
import { SidebarLink } from './SidebarLink.jsx';
import { Modal } from '../ui/Modal.jsx';
import { AdminAccessDialog, AuthControls } from '../auth/AuthControls.jsx';
import { MANAGE_ITEMS, NAV_ITEMS } from '../../utils/constants.js';

const NAV_GROUPS = [
  { label: 'Analytics', items: NAV_ITEMS.slice(0, 2) },
  { label: 'Facilities', items: [NAV_ITEMS[2], ...MANAGE_ITEMS.map((item) => ({ ...item, label: item.to === '/manage/buildings' ? 'Manage buildings' : item.label }))] },
];

function Navigation({ id, compact = false, onNavigate }) {
  return (
    <nav id={id} aria-label="Workspace navigation" className="space-y-5">
      {NAV_GROUPS.map(({ label, items }) => (
        <section key={label} aria-label={label} className={compact ? 'border-t border-line pt-2 first:border-0 first:pt-0' : ''}>
          {!compact && <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-muted">{label}</p>}
          <div className="space-y-1">
            {items.map((item) => <SidebarLink key={item.to} {...item} compact={compact} onNavigate={onNavigate} />)}
          </div>
        </section>
      ))}
    </nav>
  );
}

function SidebarFooter({ compact = false, onNavigate, onAdmin }) {
  return (
    <nav aria-label="Settings and account" className="w-full space-y-1">
      <SidebarLink {...NAV_ITEMS[3]} compact={compact} onNavigate={onNavigate} />
      <AuthControls compact={compact} onNavigate={onNavigate} onAdmin={onAdmin} />
    </nav>
  );
}

export function Sidebar({ open, onClose, collapsed, onToggle }) {
  const [adminOpen, setAdminOpen] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    const desktop = window.matchMedia('(min-width: 1024px)');
    const closeOnDesktop = (event) => {
      if (event.matches) onClose();
    };
    desktop.addEventListener('change', closeOnDesktop);
    return () => desktop.removeEventListener('change', closeOnDesktop);
  }, [open, onClose]);

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[var(--sidebar-width)] flex-col border-r border-line bg-surface transition-all duration-200 lg:flex">
        <div className="flex min-h-16 items-center border-b border-line px-[18px]">
          <BrandLogo compact={collapsed} onToggle={onToggle} controls="desktop-sidebar-navigation" />
        </div>
        <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-3 py-5 scrollbar-thin">
          <Navigation id="desktop-sidebar-navigation" compact={collapsed} />
        </div>
        <div className="border-t border-line p-3"><SidebarFooter compact={collapsed} onAdmin={() => setAdminOpen(true)} /></div>
      </aside>

      <Modal open={open} title={<BrandLogo onToggle={onClose} controls="mobile-sidebar-navigation" />} onClose={onClose} placement="start" closeLabel={null} footer={<SidebarFooter onNavigate={onClose} onAdmin={() => { onClose(); setAdminOpen(true); }} />}>
        <Navigation id="mobile-sidebar-navigation" onNavigate={onClose} />
      </Modal>
      {adminOpen && <AdminAccessDialog onClose={() => setAdminOpen(false)} />}
    </>
  );
}
