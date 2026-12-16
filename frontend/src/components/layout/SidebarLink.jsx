import { NavLink } from 'react-router-dom';
import { Icon } from '../ui/Icon.jsx';

export function SidebarLink({ to, state, label, icon, end, onNavigate, compact, current = false }) {
  const className = `navigation-link relative flex min-h-10 w-full items-center gap-2.5 rounded-md text-sm font-semibold text-ink-secondary transition-colors hover:bg-elevated hover:text-ink-primary ${compact ? 'justify-center px-2' : 'px-3'}`;
  const title = compact ? label : undefined;
  const content = (
    <>
      <Icon icon={icon} className="shrink-0" />
      <span className={compact ? 'sr-only' : ''}>{label}</span>
    </>
  );

  if (!to) {
    if (current) {
      return <div role="status" className={className} data-active="" title={compact ? 'Admin access active' : undefined} aria-label="Admin access active">{content}</div>;
    }
    return <button type="button" onClick={onNavigate} className={className} title={title}>{content}</button>;
  }

  return (
    <NavLink to={to} state={state} end={end} onClick={onNavigate} className={className} title={title}>
      {content}
    </NavLink>
  );
}
