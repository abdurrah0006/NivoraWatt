import { formatDateTime, formatKwh } from '../../utils/formatters.js';

function defaultValueFormatter(value) {
  return formatKwh(value, 1);
}

export function ChartTooltip({ active, payload, label, labelFormatter = formatDateTime, valueFormatter = defaultValueFormatter, footer }) {
  if (!active || !payload?.length) return null;
  const rows = payload.filter((item) => item.value !== null && item.value !== undefined);
  if (!rows.length) return null;

  return (
    <div className="chart-tooltip min-w-[170px] max-w-[min(280px,80vw)] rounded-xl px-3 py-2.5 text-xs">
      <p className="tabular mb-2 border-b border-line pb-2 font-semibold">{labelFormatter(label)}</p>
      <ul className="space-y-1">
        {rows.map((item) => (
          <li key={item.dataKey} className="flex items-center justify-between gap-4">
            <span className="flex min-w-0 items-center gap-2 text-ink-secondary">
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: item.color || item.payload?.fill }} aria-hidden="true" />
              {item.name}
            </span>
            <span className="tabular shrink-0 font-semibold">{valueFormatter(item.value, item)}</span>
          </li>
        ))}
      </ul>
      {footer && <p className="mt-2 border-t border-line pt-2 text-ink-secondary">{footer}</p>}
    </div>
  );
}
