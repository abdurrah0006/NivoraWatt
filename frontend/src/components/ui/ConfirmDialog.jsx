import { Trash2 } from 'lucide-react';
import { Modal } from './Modal.jsx';
import { Button } from './Button.jsx';

export function ConfirmDialog({ open, title, message, confirmLabel = 'Delete', loading = false, onConfirm, onCancel }) {
  const footer = (
    <>
      <Button variant="secondary" onClick={onCancel} disabled={loading} data-initial-focus>Cancel</Button>
      <Button variant="danger" icon={Trash2} loading={loading} onClick={onConfirm}>{confirmLabel}</Button>
    </>
  );

  return (
    <Modal open={open} title={title} description={message} onClose={onCancel} footer={footer} size="sm" busy={loading} icon={<Trash2 size={18} aria-hidden="true" />} />
  );
}
