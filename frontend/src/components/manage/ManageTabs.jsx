import { NavLink } from 'react-router-dom';
import { Icon } from '../ui/Icon.jsx';
import { MANAGE_ITEMS } from '../../utils/constants.js';

export function ManageTabs() {
  const getClassName = ({ isActive }) => {
    const base = 'inline-flex min-h-9 items-center gap-2 rounded-md px-3 text-sm font-semibold transition-colors';
    if (isActive) return `${base} bg-brand-soft text-brand-secondary`;
    return `${base} text-ink-secondary hover:bg-elevated hover:text-ink-primary`;
  };

  return (
    <nav className="inline-flex flex-wrap gap-1 rounded-lg border border-line bg-surface p-1" aria-label="Manage sections">
      {MANAGE_ITEMS.map((item) => (
        <NavLink key={item.to} to={item.to} className={getClassName}>
          <Icon icon={item.icon} size="sm" />
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}
