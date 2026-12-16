const CHART_COLORS = {
  surface: 'var(--bg-surface)',
  elevated: 'var(--bg-elevated)',
  grid: 'var(--border-subtle)',
  textSecondary: 'var(--text-secondary)',
  textMuted: 'var(--text-muted)',
  usage: 'var(--brand-primary)',
  forecast: 'var(--status-info)',
  forecastText: 'var(--status-info-text)',
  reference: 'var(--reference)',
  referenceText: 'var(--reference-text)',
};

export function useChartColors() {
  return CHART_COLORS;
}
