import { useEffect, useMemo, useState } from 'react';
import HoloCard from '@/components/HoloCard/HoloCard';
import {
  renderHoloAssessmentBack,
  renderHoloAssessmentFront,
  type HoloPassCardOptions,
} from '@/utils/holoCardRenderer';

interface AssessmentHoloPassProps extends HoloPassCardOptions {
  width?: number;
  preset?: 'bursts' | 'stars' | 'shards' | 'cosmos' | 'rainbow' | 'swirl' | 'glitter' | 'gold';
}

export function AssessmentHoloPass({
  title,
  subtitle,
  score,
  riskLevel,
  flagCount,
  highlights,
  sourceLabel,
  width = 300,
  preset = 'glitter',
}: AssessmentHoloPassProps) {
  const [logoImg, setLogoImg] = useState<HTMLImageElement | null>(null);

  useEffect(() => {
    let active = true;
    const img = new Image();
    img.onload = () => {
      if (active) setLogoImg(img);
    };
    img.src = '/logo.jpg';
    return () => {
      active = false;
    };
  }, []);

  const frontImage = useMemo(
    () =>
      renderHoloAssessmentFront({
        title,
        subtitle,
        score,
        riskLevel,
        flagCount,
        highlights,
        sourceLabel,
        logoImage: logoImg,
      }),
    [title, subtitle, score, riskLevel, flagCount, highlights, sourceLabel, logoImg]
  );

  const backImage = useMemo(() => renderHoloAssessmentBack(), []);

  if (!frontImage) return null;

  return (
    <div className="flex flex-col items-center">
      <HoloCard
        image={frontImage}
        backImage={backImage}
        alt={`${title} — ${riskLevel} (${score}/100). Click or press Enter to flip for verification checklist.`}
        preset={preset}
        foilColor="#e2e6ec"
        intensity={0.34}
        edgeSparkle={0.45}
        glare={0.38}
        frame={4}
        tiltMax={11}
        hoverScale={1.03}
        radius={16}
        width={width}
        idle
        shadow={false}
      />
      <p className="mt-3 text-[11px] font-medium text-muted">
        Move cursor to inspect • Click card to flip for checklist
      </p>
    </div>
  );
}
