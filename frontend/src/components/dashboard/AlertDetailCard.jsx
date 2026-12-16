import { formatDateTime, formatNumber } from '../../utils/formatters.js';

export function AlertDetailCard({ alert }) {
  const critical = alert.severity === 'critical';
  const border = critical ? 'border-alert-critical' : 'border-alert-warning';
  const severityText = critical ? 'text-energy-critical-ink' : 'text-energy-moderate-ink';

  return (
    <article className={`overflow-hidden rounded-xl border bg-surface p-4 text-sm ${border}`}>
      <p className="font-semibold text-ink-primary">{alert.buildingName}</p>
      <dl className="tabular-nums mt-2 grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1 text-ink-secondary">
        <dt>Current ({alert.type})</dt>
        <dd className="text-right font-semibold">{formatNumber(alert.currentValue)} {alert.unit}</dd>
        <dt>Limit</dt>
        <dd className="text-right font-semibold">{formatNumber(alert.threshold)} {alert.unit}</dd>
        <dt>Over by</dt>
        <dd className={`text-right font-semibold ${severityText}`}>{alert.percentOver}%</dd>
        <dt>As of</dt>
        <dd className="text-right">{formatDateTime(alert.timestamp)}</dd>
      </dl>
    </article>
  );
}
