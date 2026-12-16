import { Icon } from '../ui/Icon.jsx';

export function SavingsStat({ icon, value, label, featured }) {
  return (
    <dl className="min-w-0 px-5 py-4 sm:px-6 sm:py-5">
      <dt className="flex items-center gap-2 text-xs font-semibold text-ink-secondary">
        <Icon icon={icon} size="sm" className="shrink-0 text-brand-secondary" />{label}
      </dt>
      <dd className={'tabular mt-2 break-words text-xl font-semibold tracking-tight sm:text-2xl ' + (featured ? 'text-brand-secondary' : 'text-ink-primary')}>{value}</dd>
    </dl>
  );
}
