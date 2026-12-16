import { useState } from 'react';
import { useDataRefresh } from '../../context/DataRefreshContext.jsx';
import { useInterval } from '../../hooks/useInterval.js';
import { formatRelative } from '../../utils/formatters.js';

const STATUS_TONES = {
  'API online': 'text-energy-optimal-ink',
  'API offline': 'text-energy-critical-ink',
  'Offline dataset': 'text-energy-moderate-ink',
  Connecting: 'text-ink-muted',
};

export function DataFreshness({ state }) {
  const { lastUpdated } = useDataRefresh();
  const [now, setNow] = useState(() => Date.now());

  useInterval(() => setNow(Date.now()), lastUpdated ? 10000 : null);

  const updatedText = lastUpdated ? 'Updated ' + formatRelative(lastUpdated, now) : 'Awaiting first update';

  return (
    <div className="time-display hidden whitespace-nowrap md:inline-flex" title={`${state}. ${updatedText}`}>
      <span className={`status-dot ${STATUS_TONES[state]}`} data-pulse={state === 'API online' ? '' : undefined} aria-hidden="true" />
      <span className="font-semibold">{state}</span>
      {lastUpdated && <time dateTime={lastUpdated.toISOString()} className="hidden w-[4.75rem] border-l border-line pl-2 text-right text-ink-muted 2xl:inline">{formatRelative(lastUpdated, now)}</time>}
    </div>
  );
}
