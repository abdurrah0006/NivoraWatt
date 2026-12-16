import { Copy, ListChecks } from 'lucide-react';
import { Badge } from '../ui/Badge.jsx';
import { Button } from '../ui/Button.jsx';
import { Icon } from '../ui/Icon.jsx';
import { Modal } from '../ui/Modal.jsx';
import { RecommendationCard } from './RecommendationCard.jsx';
import { useToast } from '../../hooks/useToast.js';
import { copyText } from '../../utils/copyText.js';
import { formatAED } from '../../utils/formatters.js';
import { APP_NAME } from '../../utils/constants.js';

function buildCopyAllText(items) {
  const lines = items.map((item, index) => [
    (index + 1) + '. ' + item.roomName + ' (' + item.roomCode + ')',
    item.actionTag + ' [' + item.priority + ' priority]',
    item.recommendation,
  ].join('\n'));
  return APP_NAME + ' energy recommendations\n\n' + lines.join('\n\n');
}

export function RecommendationPanel({ open, onClose, result, tariff, focusRoomId }) {
  const toast = useToast();
  if (!result) return null;

  const isAi = result.source === 'ai';
  const totalAED = result.items.reduce((sum, item) => sum + item.monthlySavingsKwh * tariff, 0);
  const count = result.items.length;
  const handleCopyAll = async () => {
    const success = await copyText(buildCopyAllText(result.items));
    if (success) toast.success('Recommendations copied');
    else toast.error('Copy failed', 'Your browser blocked clipboard access.');
  };

  return (
    <Modal
      open={open} onClose={onClose} placement="end" title="Recommendation center"
      closeLabel="Close recommendations" icon={<Icon icon={ListChecks} />}
      description={<span>{count} {count === 1 ? 'action' : 'actions'} · <span className="tabular font-semibold text-brand-secondary">{formatAED(totalAED)}/month</span> estimated savings</span>}
      footer={<><Button variant="secondary" icon={Copy} onClick={handleCopyAll}>Copy all</Button><Button onClick={onClose}>Done</Button></>}
    >
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Badge tone={isAi ? 'info' : 'neutral'}>{isAi ? 'AI-assisted' : 'Rule-based'}</Badge>
        <p className="text-xs text-ink-secondary">Based on room type, schedules and observed usage.</p>
      </div>
      <div className="space-y-3">
        {result.items.map((item) => (
          <RecommendationCard key={item.roomId} item={item} tariff={tariff} highlighted={item.roomId === focusRoomId} />
        ))}
      </div>
    </Modal>
  );
}
