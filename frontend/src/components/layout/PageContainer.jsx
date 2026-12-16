import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';

export function PageContainer({ title, description, actions, children }) {
  useDocumentTitle(title);

  return (
    <div className="mx-auto w-full max-w-[1520px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-3xl font-bold tracking-[-0.045em] text-ink-primary sm:text-[2.625rem] sm:leading-[1.12]">{title}</h1>
          {description && <div className="mt-2 max-w-3xl text-sm leading-relaxed text-ink-secondary">{description}</div>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>

      {/* Content */}
      <div className="space-y-5">{children}</div>
    </div>
  );
}
