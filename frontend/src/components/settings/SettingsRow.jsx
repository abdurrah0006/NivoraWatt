export function SettingsRow({ label, children }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2.5 text-sm">
      <dt className="text-ink-secondary">{label}</dt>
      <dd className="text-right font-medium text-ink-primary">{children}</dd>
    </div>
  );
}
