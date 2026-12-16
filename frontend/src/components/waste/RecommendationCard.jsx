import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Copy } from 'lucide-react';
import { Badge } from '../ui/Badge.jsx';
import { Button } from '../ui/Button.jsx';
import { useToast } from '../../hooks/useToast.js';
import { copyText } from '../../utils/copyText.js';
import { formatAED } from '../../utils/formatters.js';

const PRIORITY_TONES = { High: 'critical', Medium: 'moderate', Low: 'neutral' };

export function RecommendationCard({ item, tariff, highlighted }) {
  const [copied, setCopied] = useState(false);
  const [showActions, setShowActions] = useState(false);
  const actionsId = useId();
  const toast = useToast();
  const cardRef = useRef(null);
  const monthlyAED = item.monthlySavingsKwh * tariff;

  useEffect(() => {
    if (highlighted) cardRef.current?.scrollIntoView({ block: 'nearest' });
  }, [highlighted]);

  // Handlers
  const handleCopy = async () => {
    const text = `${item.roomName} (${item.roomCode}) - ${item.actionTag} [${item.priority} priority]\n${item.recommendation}`;
    const success = await copyText(text);
    if (!success) {
      toast.error('Copy failed', 'Your browser blocked clipboard access.');
      return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  // Render
  const borderClass = highlighted ? 'border-brand-secondary' : 'border-line';
  return (
    <article ref={cardRef} className={`rounded-lg border bg-canvas p-4 ${borderClass}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-semibold text-ink-primary">{item.roomName}</h3>
          <p className="text-xs text-ink-secondary">{item.roomCode} · {item.buildingName}</p>
        </div>
        <Badge tone={PRIORITY_TONES[item.priority]}>{item.priority} priority</Badge>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-ink-secondary">{item.recommendation}</p>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="neutral">{item.actionTag}</Badge>
          <Badge tone="brand" className="tabular">{formatAED(monthlyAED)}/month</Badge>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="ghost" icon={copied ? Check : Copy} onClick={handleCopy}>{copied ? 'Copied' : 'Copy'}</Button>
          <Button size="sm" variant="secondary" icon={ArrowRight} onClick={() => setShowActions((visible) => !visible)} aria-expanded={showActions} aria-controls={actionsId}>Apply fix</Button>
        </div>
      </div>
      <div id={actionsId} hidden={!showActions} className="mt-3 border-t border-line pt-3 text-xs leading-relaxed text-ink-secondary">
        <p>Apply this change in your facility controls or share the recommendation with your facilities team. Review the room record and bookings here.</p>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
          <Link className="inline-flex min-h-6 items-center font-semibold text-brand-secondary hover:underline" to={`/manage/rooms?q=${encodeURIComponent(item.roomCode)}`}>Review room settings</Link>
          <Link className="inline-flex min-h-6 items-center font-semibold text-brand-secondary hover:underline" to={`/manage/schedules?room=${encodeURIComponent(item.roomId)}`}>Review room schedule</Link>
        </div>
      </div>
    </article>
  );
}
