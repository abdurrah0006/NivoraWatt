import { useState } from 'react';
import { Clock } from 'lucide-react';
import { useInterval } from '../../hooks/useInterval.js';
import { Icon } from '../ui/Icon.jsx';
import { CAMPUS_TIMEZONE } from '../../utils/constants.js';

const clockFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: CAMPUS_TIMEZONE,
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});
const dateFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: CAMPUS_TIMEZONE,
  day: '2-digit',
  month: 'short',
});

export function LiveClock() {
  const [now, setNow] = useState(() => new Date());
  useInterval(() => setNow(new Date()), 1000);
  const { hour, minute, second } = Object.fromEntries(clockFormat.formatToParts(now).map(({ type, value }) => [type, value]));

  return (
    <time
      dateTime={now.toISOString()}
      className="time-display whitespace-nowrap px-1.5 sm:px-2.5"
      title={`Facility time (${CAMPUS_TIMEZONE})`}
    >
      <Icon icon={Clock} size="sm" className="hidden text-brand-secondary sm:block" />
      <span className="hidden border-r border-line pr-2 font-medium xl:inline">{dateFormat.format(now)}</span>
      <span className="inline-flex items-baseline gap-1.5">
        <span className="font-semibold text-ink-primary">{hour}:{minute}<span className="hidden xl:inline">:{second}</span></span>
        <span className="text-[11px] font-medium text-ink-muted">GST</span>
      </span>
    </time>
  );
}
