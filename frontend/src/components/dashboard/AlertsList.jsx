import { ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '../ui/Badge.jsx';
import { EmptyState } from '../ui/EmptyState.jsx';
import { UsageMeter } from '../ui/UsageMeter.jsx';
import { ALERT_SEVERITY } from './alertSeverity.js';
import { formatNumber, formatTime } from '../../utils/formatters.js';

export function AlertsList({ alerts }) {
  if (!alerts.length) {
    return (
      <EmptyState icon={ShieldCheck} title="All buildings within limits" description="No building is above 90% of its hourly or daily energy limit right now." />
    );
  }

  return (
    <div role="region" aria-label="Building alerts" tabIndex={0} className="h-full overflow-y-auto overscroll-y-contain px-1 scrollbar-thin">
      <ul className="divide-y divide-line">
        {alerts.map((alert) => {
        const severity = ALERT_SEVERITY[alert.severity] || ALERT_SEVERITY.warning;
        const limitLabel = alert.type === 'hourly' ? 'Hourly limit' : 'Daily limit (last 24h)';
        return (
          <li key={alert.id} className="py-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold text-ink-primary">{alert.buildingName}</p>
                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-secondary">
                  <span>{limitLabel}</span>
                  <time className="whitespace-nowrap rounded bg-canvas px-1.5 py-0.5 font-medium" dateTime={alert.timestamp}>{formatTime(alert.timestamp)} GST</time>
                </div>
              </div>
              <Badge tone={severity.tone} icon={severity.icon}>{severity.label}</Badge>
            </div>
            <Link to={`/buildings?building=${encodeURIComponent(alert.buildingId)}`} className="mt-2 inline-flex min-h-6 items-center text-xs font-semibold text-brand-secondary hover:underline" aria-label={`View ${alert.buildingName} energy usage`}>View building</Link>
            <div className="mt-3">
              <UsageMeter
                percent={alert.percentOfThreshold}
                label="Limit used"
                detail={`${formatNumber(alert.currentValue)} of ${formatNumber(alert.threshold)} ${alert.unit}`}
              />
            </div>
          </li>
        );
        })}
      </ul>
    </div>
  );
}
