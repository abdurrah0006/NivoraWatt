import { useId, useState } from 'react';
import { ChevronDown, X } from 'lucide-react';
import { Icon } from '../ui/Icon.jsx';
import { IconButton } from '../ui/IconButton.jsx';
import { AlertDetailCard } from './AlertDetailCard.jsx';
import { ALERT_SEVERITY } from './alertSeverity.js';

export function AlertBanner({ alerts }) {
  const criticalAlerts = alerts.filter((alert) => alert.severity === 'critical');
  const current = criticalAlerts.length ? criticalAlerts : alerts.filter((alert) => alert.severity === 'warning');
  const tone = criticalAlerts.length ? 'critical' : 'warning';
  const severity = ALERT_SEVERITY[tone];
  const signature = current.map((alert) => alert.id).join('|');
  const [dismissed, setDismissed] = useState(null);
  const [expanded, setExpanded] = useState(false);
  const detailsId = useId();

  if (!current.length || dismissed === signature) return null;

  const isCritical = tone === 'critical';
  const bannerTone = isCritical
    ? 'border-alert-critical bg-energy-critical-soft text-energy-critical-ink'
    : 'border-alert-warning bg-energy-moderate-soft text-energy-moderate-ink';
  const iconTone = isCritical ? 'bg-energy-critical text-on-critical' : 'bg-energy-moderate text-on-warning';

  return (
    <section aria-label="Priority alerts" className={`overflow-hidden rounded-xl border ${bannerTone}`}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 sm:flex-nowrap">
        <div role="alert" className="flex w-full min-w-0 items-center gap-3 sm:flex-1">
          <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${iconTone}`}>
            <Icon icon={severity.icon} size="sm" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-bold">{severity.label}</p>
            <p className="mt-0.5 text-sm font-semibold text-ink-primary">{current.length === 1 ? current[0].message : `${current.length} ${severity.label.toLowerCase()} energy alerts.`}</p>
          </div>
        </div>
        <button
          type="button" onClick={() => setExpanded((value) => !value)}
          className="ml-auto inline-flex min-h-9 items-center gap-1 rounded-md px-2 text-xs font-semibold hover:bg-surface"
          aria-expanded={expanded} aria-controls={detailsId}
        >
          {expanded ? 'Hide details' : 'View details'}
          <Icon icon={ChevronDown} size="sm" className={'transition-transform ' + (expanded ? 'rotate-180' : '')} />
        </button>
        <IconButton icon={X} label="Dismiss alert summary" onClick={() => { setDismissed(signature); setExpanded(false); }} />
      </div>
      <div id={detailsId} hidden={!expanded} className={expanded ? 'grid gap-3 px-4 pb-4 sm:grid-cols-2 xl:grid-cols-3' : ''}>
        {expanded && current.map((alert) => <AlertDetailCard key={alert.id} alert={alert} />)}
      </div>
    </section>
  );
}
