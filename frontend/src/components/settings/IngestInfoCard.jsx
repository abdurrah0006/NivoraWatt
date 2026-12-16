import { useState } from 'react';
import { Check, Copy, Cpu } from 'lucide-react';
import { Card } from '../ui/Card.jsx';
import { CardHeader } from '../ui/CardHeader.jsx';
import { Button } from '../ui/Button.jsx';
import { useToast } from '../../hooks/useToast.js';
import { API_BASE_URL } from '../../api/client.js';
import { copyText } from '../../utils/copyText.js';

const KEY_REFERENCE = '$INGEST_API_KEY';

function buildIngestUrl() {
  if (API_BASE_URL.startsWith('http')) return API_BASE_URL + '/energy/ingest';
  return window.location.origin + API_BASE_URL + '/energy/ingest';
}

export function IngestInfoCard() {
  const toast = useToast();
  const [copied, setCopied] = useState('');
  const ingestUrl = buildIngestUrl();
  const curlCommand = [
    'curl -X POST "' + ingestUrl + '"',
    '-H "Content-Type: application/json"',
    '-H "x-api-key: ' + KEY_REFERENCE + '"',
    '-d \'{\"roomId\":\"room-eng-101\",\"kwh\":0.85}\'',
  ].join(' \\\n  ');

  const handleCopy = async (type, value) => {
    const success = await copyText(value);
    if (!success) {
      toast.error('Copy failed', 'Select the text and copy it manually.');
      return;
    }
    setCopied(type);
  };

  return (
    <Card>
      <CardHeader title="Meter ingestion" subtitle="Send hourly meter readings to the API" icon={Cpu} />
      <div className="grid min-w-0 gap-5 p-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <dl className="space-y-3 text-sm text-ink-secondary">
          <div className="rounded-md border border-line bg-canvas p-3">
            <dt className="mb-1 text-xs font-semibold">Endpoint</dt>
            <dd className="tabular break-all text-xs text-ink-primary">POST {ingestUrl}</dd>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-canvas p-3">
            <div>
              <dt className="mb-1 text-xs font-semibold">API key reference</dt>
              <dd><code className="tabular text-xs text-brand-secondary">{KEY_REFERENCE}</code></dd>
            </div>
            <Button size="sm" variant="secondary" icon={copied === 'key' ? Check : Copy} onClick={() => handleCopy('key', KEY_REFERENCE)}>{copied === 'key' ? 'Copied' : 'Copy reference'}</Button>
          </div>
          <div>
            <dt className="sr-only">Accepted readings</dt>
            <dd className="text-xs leading-relaxed">Use the key configured on the server in the <code>x-api-key</code> header. Batches accept up to <span className="tabular">1,000</span> readings for known rooms, with nonnegative usage and timestamps up to the current time.</dd>
          </div>
        </dl>
        <div className="min-w-0 self-start rounded-lg border border-line bg-canvas">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-2">
            <p className="text-xs font-semibold text-ink-secondary">Example request</p>
            <Button size="sm" variant="secondary" icon={copied === 'command' ? Check : Copy} onClick={() => handleCopy('command', curlCommand)}>{copied === 'command' ? 'Copied' : 'Copy command'}</Button>
          </div>
          <pre tabIndex={0} className="tabular overflow-x-auto p-3 text-xs leading-relaxed text-ink-primary scrollbar-thin" aria-label="Example curl command"><code>{curlCommand}</code></pre>
        </div>
        <span className="sr-only" role="status">{copied === 'key' ? 'API key reference copied' : copied === 'command' ? 'Example request copied' : ''}</span>
      </div>
    </Card>
  );
}
