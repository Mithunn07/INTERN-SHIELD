import type { RiskLevel } from '@/types/assessment';
import { getRiskVisualMeta } from '@/utils/riskFormatting';

interface ScoreGaugeProps {
  score: number;
  riskLevel: RiskLevel;
  size?: number;
}

export function ScoreGauge({ score, riskLevel, size = 148 }: ScoreGaugeProps) {
  const meta = getRiskVisualMeta(riskLevel);
  const clamped = Math.min(100, Math.max(0, score));
  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset =
    riskLevel === 'Inconclusive'
      ? circumference
      : circumference - (clamped / 100) * circumference;

  return (
    <div
      className="relative inline-flex items-center justify-center"
      style={{ width: size, height: size }}
      aria-label={`Risk score ${clamped} out of 100, ${riskLevel}`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#E4E4E7"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={meta.strokeHex}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-score text-4xl font-extrabold leading-none tracking-tight text-foreground tabular-nums">
          {riskLevel === 'Inconclusive' ? '—' : clamped}
        </span>
        <span className="mt-1 text-xs font-medium text-muted">
          {riskLevel === 'Inconclusive' ? 'Inconclusive' : 'out of 100'}
        </span>
      </div>
    </div>
  );
}

