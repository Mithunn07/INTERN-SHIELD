import type { RiskLevel } from '@/types/assessment';

export interface RiskVisualMeta {
  label: RiskLevel;
  badgeClass: string;
  accentTextClass: string;
  strokeHex: string;
  barClass: string;
  summaryHint: string;
}

export function getRiskVisualMeta(level: RiskLevel): RiskVisualMeta {
  switch (level) {
    case 'High Risk':
      return {
        label: 'High Risk',
        badgeClass: 'bg-danger-soft text-danger border border-danger/25',
        accentTextClass: 'text-danger',
        strokeHex: '#E11D48',
        barClass: 'bg-danger',
        summaryHint: 'Multiple or critical risk indicators were detected.',
      };
    case 'Elevated Risk':
      return {
        label: 'Elevated Risk',
        badgeClass: 'bg-warning-soft text-warning border border-warning/25',
        accentTextClass: 'text-warning',
        strokeHex: '#B45309',
        barClass: 'bg-warning',
        summaryHint: 'Notable warning signs warrant careful independent checks.',
      };
    case 'Low Observed Risk':
      return {
        label: 'Low Observed Risk',
        badgeClass: 'bg-success-soft text-success border border-success/25',
        accentTextClass: 'text-success',
        strokeHex: '#059669',
        barClass: 'bg-success',
        summaryHint:
          'Few or no predefined indicators observed. Still verify the employer independently.',
      };
    case 'Inconclusive':
    default:
      return {
        label: 'Inconclusive',
        badgeClass: 'bg-zinc-100 text-muted border border-border',
        accentTextClass: 'text-muted',
        strokeHex: '#52525B',
        barClass: 'bg-zinc-400',
        summaryHint: 'Insufficient offer content to generate a reliable indicator score.',
      };
  }
}

export function formatShortDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

