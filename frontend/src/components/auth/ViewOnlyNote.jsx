import { Lock } from 'lucide-react';
import { Icon } from '../ui/Icon.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

export function ViewOnlyNote() {
  const { isAdmin } = useAuth();
  if (isAdmin) return null;

  return (
    <div role="note" className="flex flex-wrap items-center gap-2 rounded-lg border border-line bg-surface px-4 py-3 text-sm text-ink-secondary">
      <Icon icon={Lock} size="sm" />
      <span>View only. Select <strong>Admin</strong> in the sidebar to make changes.</span>
    </div>
  );
}
