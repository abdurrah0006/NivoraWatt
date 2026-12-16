import { DAY_SHORT_NAMES } from '../../utils/constants.js';
import { ScheduleBookedCell } from './ScheduleBookedCell.jsx';
import { ScheduleEmptyCell } from './ScheduleEmptyCell.jsx';

const GRID_START_HOUR = 7;
const GRID_END_HOUR = 22;
const GRID_HOURS = Array.from({ length: GRID_END_HOUR - GRID_START_HOUR }, (_, index) => GRID_START_HOUR + index);

function formatHourLabel(hour) {
  return String(hour).padStart(2, '0') + ':00';
}

export function WeeklyScheduleGrid({ schedules, onAdd, onEdit, readOnly = false }) {
  return (
    <>
      <div tabIndex={0} role="region" aria-label="Weekly room timetable" className="max-h-[65vh] overflow-auto rounded-lg border border-line scrollbar-thin">
        <table className="w-full min-w-[880px] table-fixed border-separate border-spacing-0 text-xs">
          <thead>
            <tr>
              <th scope="col" className="sticky left-0 top-0 z-30 w-14 border-b border-r border-line bg-elevated px-2 py-3 text-left font-semibold text-ink-secondary">Day</th>
              {GRID_HOURS.map((hour) => (
                <th key={hour} scope="col" className="tabular sticky top-0 z-20 border-b border-line bg-elevated py-3 text-center font-medium text-ink-secondary">{formatHourLabel(hour)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {DAY_SHORT_NAMES.map((dayName, dayOfWeek) => {
              const dayBlocks = schedules.filter((block) => block.dayOfWeek === dayOfWeek);
              return (
                <tr key={dayName} className="even:bg-canvas">
                  <th scope="row" className="sticky left-0 z-10 border-b border-r border-line bg-surface px-2 text-left font-semibold text-ink-secondary">{dayName}</th>
                  {GRID_HOURS.map((hour) => {
                    const block = dayBlocks.find((entry) => entry.startHour <= hour && hour < entry.endHour);
                    if (block && hour > Math.max(block.startHour, GRID_START_HOUR)) return null;
                    const span = block ? Math.min(block.endHour, GRID_END_HOUR) - hour : 1;
                    return (
                      <td key={hour} colSpan={span} className="border-b border-r border-line p-0.5 last:border-r-0">
                        {block ? <ScheduleBookedCell block={block} onEdit={onEdit} readOnly={readOnly} /> : <ScheduleEmptyCell dayOfWeek={dayOfWeek} hour={hour} onAdd={onAdd} readOnly={readOnly} />}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-ink-secondary">
        <span className="tabular">07:00–22:00 GST</span>
        {!readOnly && ' · Select an open slot to add a class or a booked slot to edit it.'}
      </p>
    </>
  );
}
