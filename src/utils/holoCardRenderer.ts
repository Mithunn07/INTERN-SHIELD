import type { RiskLevel } from '@/types/assessment';

export interface HoloPassCardOptions {
  title: string;
  subtitle: string;
  score: number;
  riskLevel: RiskLevel;
  flagCount: number;
  highlights: string[];
  sourceLabel?: string;
  logoImage?: HTMLImageElement | null;
}

function getRiskPalette(level: RiskLevel): { badgeBg: string; badgeText: string; accent: string } {
  switch (level) {
    case 'High Risk':
      return { badgeBg: '#FFE4E6', badgeText: '#E11D48', accent: '#E11D48' };
    case 'Elevated Risk':
      return { badgeBg: '#FEF3C7', badgeText: '#B45309', accent: '#B45309' };
    case 'Low Observed Risk':
      return { badgeBg: '#D1FAE5', badgeText: '#059669', accent: '#059669' };
    default:
      return { badgeBg: '#F4F4F5', badgeText: '#52525B', accent: '#52525B' };
  }
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
      if (lines.length >= maxLines) break;
    } else {
      current = test;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function renderHoloAssessmentFront(opts: HoloPassCardOptions): string {
  if (typeof document === 'undefined') return '';

  const width = 680;
  const height = 950;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const palette = getRiskPalette(opts.riskLevel);

  // Outer silver-charcoal card frame (matches HoloCard frame=4)
  ctx.fillStyle = '#E4E4E7';
  ctx.fillRect(0, 0, width, height);

  // Inner Warm Ivory editorial surface
  const pad = 28;
  ctx.fillStyle = '#FAF9F6';
  drawRoundedRect(ctx, pad, pad, width - pad * 2, height - pad * 2, 22);
  ctx.fill();

  ctx.strokeStyle = '#18181B';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, pad, pad, width - pad * 2, height - pad * 2, 22);
  ctx.stroke();

  // Header brand bar
  ctx.fillStyle = '#FFFFFF';
  drawRoundedRect(ctx, 48, 52, width - 96, 84, 14);
  ctx.fill();
  ctx.strokeStyle = '#E4E4E7';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Brand logo mark + brand name
  if (opts.logoImage && opts.logoImage.naturalWidth > 0) {
    ctx.save();
    drawRoundedRect(ctx, 64, 70, 48, 48, 10);
    ctx.clip();
    const img = opts.logoImage;
    const cropSize = Math.min(img.naturalWidth, img.naturalHeight) * 0.82;
    const sx = (img.naturalWidth - cropSize) / 2;
    const sy = (img.naturalHeight - cropSize) / 2;
    ctx.drawImage(img, sx, sy, cropSize, cropSize, 64, 70, 48, 48);
    ctx.restore();

    ctx.fillStyle = '#18181B';
    ctx.font = '800 22px Manrope, sans-serif';
    ctx.fillText('InternShield AI', 124, 102);
  } else {
    ctx.fillStyle = '#FF5A36';
    ctx.beginPath();
    ctx.arc(80, 94, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#18181B';
    ctx.font = '800 22px Manrope, sans-serif';
    ctx.fillText('InternShield AI', 102, 102);
  }

  ctx.fillStyle = '#52525B';
  ctx.font = '600 13px Inter, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText((opts.sourceLabel || 'ASSESSMENT PASS').toUpperCase(), width - 72, 99);
  ctx.textAlign = 'left';

  // Offer title & subtitle
  ctx.fillStyle = '#18181B';
  ctx.font = '800 28px Manrope, sans-serif';
  const titleLines = wrapLines(ctx, opts.title, width - 104, 2);
  titleLines.forEach((line, i) => {
    ctx.fillText(line, 52, 190 + i * 36);
  });

  ctx.fillStyle = '#52525B';
  ctx.font = '500 17px Inter, sans-serif';
  ctx.fillText(opts.subtitle.slice(0, 52), 52, 266);

  // Score surface card
  ctx.fillStyle = '#FFFFFF';
  drawRoundedRect(ctx, 48, 298, width - 96, 210, 18);
  ctx.fill();
  ctx.strokeStyle = '#18181B';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Risk badge pill inside score card
  ctx.fillStyle = palette.badgeBg;
  drawRoundedRect(ctx, 76, 326, 240, 38, 8);
  ctx.fill();

  ctx.fillStyle = palette.badgeText;
  ctx.font = '700 16px Inter, sans-serif';
  ctx.fillText(opts.riskLevel.toUpperCase(), 96, 351);

  // Large Manrope score
  ctx.fillStyle = '#18181B';
  ctx.font = '800 84px Manrope, sans-serif';
  const scoreDisplay = opts.riskLevel === 'Inconclusive' ? '—' : String(opts.score);
  ctx.fillText(scoreDisplay, 76, 464);

  const scoreWidth = ctx.measureText(scoreDisplay).width;
  ctx.fillStyle = '#52525B';
  ctx.font = '600 24px Inter, sans-serif';
  ctx.fillText('/ 100', 84 + scoreWidth, 464);

  // Flag count pill on right side of score card
  ctx.fillStyle = '#FAF9F6';
  drawRoundedRect(ctx, width - 250, 390, 174, 82, 12);
  ctx.fill();
  ctx.strokeStyle = '#E4E4E7';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = palette.accent;
  ctx.font = '800 30px Manrope, sans-serif';
  ctx.fillText(String(opts.flagCount), width - 226, 434);
  ctx.fillStyle = '#52525B';
  ctx.font = '600 14px Inter, sans-serif';
  ctx.fillText(opts.flagCount === 1 ? 'Flag Verified' : 'Flags Verified', width - 226, 458);

  // Evidence highlights section
  ctx.fillStyle = '#FF5A36';
  ctx.font = '700 14px Inter, sans-serif';
  ctx.fillText('VERIFIED INDICATOR SIGNALS', 52, 558);

  const items =
    opts.highlights.length > 0
      ? opts.highlights.slice(0, 3)
      : ['No predefined warning flags detected in submitted text'];

  items.forEach((item, idx) => {
    const boxY = 580 + idx * 96;
    ctx.fillStyle = '#FFFFFF';
    drawRoundedRect(ctx, 48, boxY, width - 96, 80, 12);
    ctx.fill();
    ctx.strokeStyle = '#E4E4E7';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = palette.accent;
    ctx.beginPath();
    ctx.arc(74, boxY + 40, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#18181B';
    ctx.font = '600 17px Inter, sans-serif';
    const lines = wrapLines(ctx, item, width - 160, 2);
    lines.forEach((line, lineIdx) => {
      ctx.fillText(line, 94, boxY + (lines.length === 1 ? 46 : 34 + lineIdx * 24));
    });
  });

  // Footer flip hint
  ctx.fillStyle = '#52525B';
  ctx.font = '500 15px Inter, sans-serif';
  ctx.fillText('Heuristic risk pass • Click card to flip for verification checklist', 52, height - 60);

  return canvas.toDataURL('image/png');
}

export function renderHoloAssessmentBack(): string {
  if (typeof document === 'undefined') return '';

  const width = 680;
  const height = 950;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.fillStyle = '#E4E4E7';
  ctx.fillRect(0, 0, width, height);

  const pad = 28;
  ctx.fillStyle = '#18181B';
  drawRoundedRect(ctx, pad, pad, width - pad * 2, height - pad * 2, 22);
  ctx.fill();

  ctx.fillStyle = '#FF5A36';
  ctx.font = '700 14px Inter, sans-serif';
  ctx.fillText('INDEPENDENT VERIFICATION PROTOCOL', 56, 98);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 32px Manrope, sans-serif';
  ctx.fillText('Verify Before You Accept', 56, 148);

  const steps = [
    '1. Search the company’s official website independently—never trust links inside outreach messages.',
    '2. Confirm the recruiter uses an official corporate domain matching the company site.',
    '3. Never pay registration, training, onboarding, laptop, or security fees.',
    '4. Never share OTPs, UPI PINs, card CVVs, or banking credentials.',
    '5. Expect a real technical or behavioral interview with named team members.',
  ];

  steps.forEach((step, idx) => {
    const y = 200 + idx * 116;
    ctx.fillStyle = '#27272A';
    drawRoundedRect(ctx, 52, y, width - 104, 96, 14);
    ctx.fill();
    ctx.strokeStyle = '#3F3F46';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#FAF9F6';
    ctx.font = '500 18px Inter, sans-serif';
    const lines = wrapLines(ctx, step, width - 148, 3);
    lines.forEach((line, lineIdx) => {
      ctx.fillText(line, 74, y + 36 + lineIdx * 25);
    });
  });

  ctx.fillStyle = '#A1A1AA';
  ctx.font = '500 14px Inter, sans-serif';
  const disclaimerLines = wrapLines(
    ctx,
    'Disclaimer: InternShield AI identifies warning indicators and does not confirm whether an employer or internship offer is genuine.',
    width - 112,
    2
  );
  disclaimerLines.forEach((line, idx) => {
    ctx.fillText(line, 56, height - 100 + idx * 22);
  });

  return canvas.toDataURL('image/png');
}

