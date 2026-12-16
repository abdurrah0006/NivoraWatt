import { DAY_NAMES } from '../../utils/constants.js';

export function ScheduleEmptyCell({ dayOfWeek, hour, onAdd, readOnly = false }) {
  const hourLabel = `${String(hour).padStart(2, '0')}:00`;

  // View only
  if (readOnly) {
    return <div className="h-11"><span className="sr-only">Available</span></div>;
  }

  // Editable
  return (
    <button
      type="button"
      onClick={() => onAdd(dayOfWeek, hour)}
      className="h-11 w-full rounded text-xs text-ink-muted hover:bg-brand-soft hover:text-brand-secondary focus-visible:outline-offset-[-2px]"
      aria-label={`Add class on ${DAY_NAMES[dayOfWeek]} at ${hourLabel}`}
    >
      +
    </button>
  );
}
