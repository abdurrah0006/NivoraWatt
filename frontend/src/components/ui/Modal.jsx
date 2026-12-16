import { useId, useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { IconButton } from './IconButton.jsx';

const PLACEMENTS = {
  center: 'm-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] rounded-xl border',
  start: 'inset-y-0 left-0 m-0 h-dvh max-h-none w-[min(20rem,calc(100%-1rem))] max-w-none border-r',
  end: 'inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-xl animate-slide-in border-l',
};

export function Modal({ open, title, description, onClose, children, footer, size = 'md', placement = 'center', icon, closeLabel = 'Close dialog', busy = false }) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const descriptionId = useId();

  useLayoutEffect(() => {
    if (!open) return undefined;
    const dialog = dialogRef.current;
    const trigger = document.activeElement;
    dialog.showModal();
    dialog.querySelector('[data-initial-focus], form input, form select, form textarea')?.focus();
    return () => {
      dialog.close();
      queueMicrotask(() => {
        if (document.activeElement === document.body && trigger?.isConnected) {
          trigger.focus({ preventScroll: true });
        }
      });
    };
  }, [open]);

  if (!open) return null;
  const widthClass = placement === 'center' ? (size === 'sm' ? 'max-w-md' : 'max-w-lg') : '';

  return createPortal(
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      data-placement={placement}
      className={'app-dialog overflow-hidden border-line bg-surface text-ink-primary shadow-popover ' + PLACEMENTS[placement] + ' ' + widthClass}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <div className="flex max-h-[inherit] flex-col" style={placement === 'center' ? undefined : { height: '100%' }}>
        <header className="flex shrink-0 items-start gap-3 border-b border-line px-5 py-4">
          {icon && <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-brand-soft text-brand-secondary">{icon}</span>}
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="text-lg font-semibold tracking-tight">{title}</h2>
            {description && <div id={descriptionId} className="mt-1 text-sm text-ink-secondary">{description}</div>}
          </div>
          {closeLabel && <IconButton icon={X} label={closeLabel} onClick={onClose} disabled={busy} className="-mr-2 -mt-1" />}
        </header>
        {children && <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 scrollbar-thin">{children}</div>}
        {footer && <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-line px-5 py-4">{footer}</footer>}
      </div>
    </dialog>,
    document.body,
  );
}
