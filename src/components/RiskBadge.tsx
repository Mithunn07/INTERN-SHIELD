import type { RiskLevel } from '@/types/assessment';
import { getRiskVisualMeta } from '@/utils/riskFormatting';

interface RiskBadgeProps {
  level: RiskLevel;
  size?: 'sm' | 'md';
}

export function RiskBadge({ level, size = 'sm' }: RiskBadgeProps) {
  const meta = getRiskVisualMeta(level);
  const sizeClass =
    size === 'md' ? 'px-3 py-1 text-xs font-semibold' : 'px-2.5 py-0.5 text-xs font-medium';

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-md ${sizeClass} ${meta.badgeClass}`}>
      <span
        className="h-1.5 w-1.5 rounded-full"
        style={{ backgroundColor: meta.strokeHex }}
        aria-hidden="true"
      />
      {meta.label}
    </span>
  );
}

