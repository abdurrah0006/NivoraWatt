import { DAY_NAMES } from '../../utils/constants.js';
import { formatHourRange } from '../../utils/formatters.js';

const CELL_CLASS = 'flex h-11 w-full min-w-0 items-center overflow-hidden rounded border-l-2 border-energy-reference bg-energy-reference-soft px-1.5 text-left text-[11px] font-semibold leading-tight text-energy-reference-ink';

export function ScheduleBookedCell({ block, onEdit, readOnly = false }) {
  const label = block.courseName + ', ' + DAY_NAMES[block.dayOfWeek] + ', ' + formatHourRange(block.startHour, block.endHour);
  const content = <span className="line-clamp-2 break-words">{block.courseName}</span>;

  if (readOnly) return <div className={CELL_CLASS} title={label}>{content}</div>;
  return (
    <button type="button" onClick={() => onEdit(block)} className={CELL_CLASS + ' hover:brightness-110 focus-visible:outline-offset-[-2px]'} aria-label={'Edit ' + label} title={label}>
      {content}
    </button>
  );
}
