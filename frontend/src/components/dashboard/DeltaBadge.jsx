import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { Icon } from '../ui/Icon.jsx';

export function DeltaBadge({ delta, goodWhen }) {
  const isUp = delta > 0;
  const isGood = goodWhen === 'down' ? delta <= 0 : delta >= 0;
  const toneClass = isGood ? 'bg-energy-optimal-soft text-energy-optimal-ink' : 'bg-energy-critical-soft text-energy-critical-ink';

  return (
    <span className={`tabular inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-semibold ${delta === 0 ? 'bg-elevated text-ink-secondary' : toneClass}`}>
      <Icon icon={delta === 0 ? Minus : isUp ? ArrowUpRight : ArrowDownRight} size="sm" />
      <span className="sr-only">{delta === 0 ? 'Unchanged' : isUp ? 'Up' : 'Down'}</span>
      {Math.abs(delta).toFixed(1)}%
    </span>
  );
}
