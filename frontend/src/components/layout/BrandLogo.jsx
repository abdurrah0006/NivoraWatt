import { APP_NAME } from '../../utils/constants.js';

export function BrandLogo({ compact = false, expanded = !compact, controls, opensDialog = false, onToggle }) {
  const content = (
    <>
      <span className="grid h-9 w-9 shrink-0 place-items-center" aria-hidden="true">
        <img src="/logonew.png" alt="" className="h-full w-full scale-[1.4] object-contain" />
      </span>
      {!compact && <span className="whitespace-nowrap text-[17px] font-bold tracking-tight text-ink-primary">{APP_NAME}</span>}
    </>
  );

  if (!onToggle) return <span className="inline-flex items-center gap-2.5">{content}</span>;
  const action = expanded ? 'Collapse navigation' : 'Expand navigation';
  return (
    <button
      type="button"
      className="group relative inline-flex min-w-0 cursor-pointer items-center gap-2.5 rounded-lg transition-all duration-200"
      onClick={onToggle}
      aria-label={`${APP_NAME}, ${action.toLowerCase()}`}
      aria-expanded={expanded}
      aria-controls={controls}
      aria-haspopup={opensDialog ? 'dialog' : undefined}
    >
      {content}
      {compact && (
        <span aria-hidden="true" className="pointer-events-none invisible absolute left-[calc(100%+0.75rem)] top-1/2 z-10 -translate-y-1/2 whitespace-nowrap rounded-md border border-line bg-surface px-2.5 py-1.5 text-xs font-semibold text-ink-primary opacity-0 shadow-popover transition-opacity group-hover:visible group-hover:opacity-100 group-focus-visible:visible group-focus-visible:opacity-100">
          {action}
        </span>
      )}
    </button>
  );
}
