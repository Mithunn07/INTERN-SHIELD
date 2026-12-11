import { jsPDF } from 'jspdf';
import { hydrateAssessmentIntelligence } from '@/services/analysisService';
import type { AnalysisResult } from '@/types/assessment';

const DEFAULT_DISCLAIMER =
  'This assessment identifies potential warning signs and does not confirm whether an employer or internship offer is genuine. Always verify independently.';

const COLORS = {
  charcoal: [24, 24, 27] as const,
  muted: [82, 82, 91] as const,
  coral: [255, 90, 54] as const,
  crimson: [225, 29, 72] as const,
  amber: [180, 83, 9] as const,
  green: [5, 150, 105] as const,
  border: [228, 228, 231] as const,
  softBg: [250, 249, 246] as const,
};

function sanitizePdfFilename(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'internship-offer'
  );
}

function getRiskRgb(level: AnalysisResult['risk_level']): readonly [number, number, number] {
  if (level === 'High Risk') return COLORS.crimson;
  if (level === 'Elevated Risk') return COLORS.amber;
  if (level === 'Low Observed Risk') return COLORS.green;
  return COLORS.muted;
}

export function buildAssessmentPdfDocument(report: AnalysisResult): jsPDF {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 42;
  const contentWidth = pageWidth - margin * 2;
  let y = 44;

  const hydrated = hydrateAssessmentIntelligence({
    redacted_text: report.redacted_text,
    company_name: report.company_name ?? null,
    flags: report.flags,
    positive_observations: report.positive_observations,
    company_intelligence: report.company_intelligence,
    offer_metadata: report.offer_metadata,
    explainable_highlights: report.explainable_highlights,
  });

  const companyIntel = hydrated.company_intelligence;
  const offerMeta = hydrated.offer_metadata;
  const highlights = hydrated.explainable_highlights;

  function ensureSpace(neededHeight: number) {
    if (y + neededHeight > pageHeight - 54) {
      doc.addPage();
      y = 46;
    }
  }

  function writeWrappedText(
    text: string,
    x: number,
    maxWidth: number,
    lineHeight: number,
    options?: { font?: 'helvetica' | 'courier'; style?: 'normal' | 'bold'; size?: number; color?: readonly [number, number, number] }
  ) {
    const font = options?.font ?? 'helvetica';
    const style = options?.style ?? 'normal';
    const size = options?.size ?? 10;
    const color = options?.color ?? COLORS.charcoal;

    doc.setFont(font, style);
    doc.setFontSize(size);
    doc.setTextColor(color[0], color[1], color[2]);

    const lines = doc.splitTextToSize(text, maxWidth) as string[];
    for (const line of lines) {
      ensureSpace(lineHeight + 4);
      doc.text(line, x, y);
      y += lineHeight;
    }
  }

  function drawSectionHeader(title: string) {
    ensureSpace(34);
    y += 8;
    doc.setDrawColor(COLORS.border[0], COLORS.border[1], COLORS.border[2]);
    doc.line(margin, y, pageWidth - margin, y);
    y += 16;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(COLORS.charcoal[0], COLORS.charcoal[1], COLORS.charcoal[2]);
    doc.text(title, margin, y);
    y += 14;
  }

  // Top Brand Accent Bar
  doc.setFillColor(COLORS.coral[0], COLORS.coral[1], COLORS.coral[2]);
  doc.rect(0, 0, pageWidth, 8, 'F');

  // Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(COLORS.coral[0], COLORS.coral[1], COLORS.coral[2]);
  doc.text('INTERNSHIELD AI  •  VERIFICATION & RISK REPORT', margin, y);
  y += 18;

  const title =
    [report.role_title, report.company_name].filter(Boolean).join(' — ') ||
    'Internship Offer Risk Assessment';
  writeWrappedText(title, margin, contentWidth, 20, { size: 17, style: 'bold' });

  const assessedAt = report.created_at
    ? new Date(report.created_at).toLocaleString()
    : new Date().toLocaleString();
  const modeLabel =
    report.analysis_mode === 'local-demo' ? 'Local Heuristic Mode' : 'Gemini AI Analysis';
  writeWrappedText(
    `Assessed: ${assessedAt}   |   Source: ${report.source_type.toUpperCase()}   |   Engine: ${modeLabel}`,
    margin,
    contentWidth,
    13,
    { size: 8.5, color: COLORS.muted }
  );
  y += 8;

  // Risk Score Summary Card
  ensureSpace(92);
  const riskColor = getRiskRgb(report.risk_level);
  doc.setFillColor(COLORS.softBg[0], COLORS.softBg[1], COLORS.softBg[2]);
  doc.setDrawColor(COLORS.border[0], COLORS.border[1], COLORS.border[2]);
  doc.roundedRect(margin, y, contentWidth, 64, 6, 6, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(riskColor[0], riskColor[1], riskColor[2]);
  const scoreDisplay = report.risk_level === 'Inconclusive' ? '—' : `${report.risk_score}/100`;
  doc.text(scoreDisplay, margin + 16, y + 32);

  doc.setFontSize(10);
  doc.text(report.risk_level.toUpperCase(), margin + 16, y + 48);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(COLORS.charcoal[0], COLORS.charcoal[1], COLORS.charcoal[2]);
  const summaryPreview = doc.splitTextToSize(report.summary, contentWidth - 150) as string[];
  doc.text(summaryPreview.slice(0, 3), margin + 135, y + 23);
  y += 78;

  // Offer Details
  drawSectionHeader('1. Offer Details & Comparison Metadata');
  const detailPairs: Array<[string, string]> = [
    ['Company Name', companyIntel.company_name || 'Not identified'],
    ['Role Title', report.role_title || 'Not identified'],
    ['Stipend', offerMeta.stipend_display],
    ['Duration', offerMeta.duration],
    ['Workload / Mode', `${offerMeta.workload} (${offerMeta.work_mode})`],
    [
      'Learning Opportunities',
      offerMeta.learning_opportunities.length > 0
        ? offerMeta.learning_opportunities.join(', ')
        : 'Not clearly specified',
    ],
  ];
  for (const [label, value] of detailPairs) {
    ensureSpace(16);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(COLORS.charcoal[0], COLORS.charcoal[1], COLORS.charcoal[2]);
    doc.text(`${label}:`, margin, y);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(COLORS.muted[0], COLORS.muted[1], COLORS.muted[2]);
    const wrapped = doc.splitTextToSize(value, contentWidth - 130) as string[];
    doc.text(wrapped, margin + 125, y);
    y += Math.max(14, wrapped.length * 13);
  }

  // Company Verification Intelligence
  drawSectionHeader('2. Company Verification Intelligence');
  const intelPairs: Array<[string, string]> = [
    ['Website', companyIntel.company_website || 'Not stated in offer'],
    [
      'Recruiter Email Domain',
      companyIntel.recruiter_email_domain
        ? `@${companyIntel.recruiter_email_domain} (${companyIntel.email_domain_type.replace('_', ' ')})`
        : 'Not detected',
    ],
    ['Domain Consistency', companyIntel.consistency_summary],
  ];
  for (const [label, value] of intelPairs) {
    ensureSpace(16);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(COLORS.charcoal[0], COLORS.charcoal[1], COLORS.charcoal[2]);
    doc.text(`${label}:`, margin, y);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(COLORS.muted[0], COLORS.muted[1], COLORS.muted[2]);
    const wrapped = doc.splitTextToSize(value, contentWidth - 130) as string[];
    doc.text(wrapped, margin + 125, y);
    y += Math.max(14, wrapped.length * 13);
  }

  if (companyIntel.verifiable_evidence.length > 0) {
    y += 4;
    writeWrappedText('Independently Verifiable Evidence:', margin, contentWidth, 13, {
      size: 9.5,
      style: 'bold',
      color: COLORS.green,
    });
    for (const item of companyIntel.verifiable_evidence) {
      writeWrappedText(`• ${item}`, margin + 10, contentWidth - 10, 13, {
        size: 9,
        color: COLORS.charcoal,
      });
    }
  }

  if (companyIntel.unverified_details.length > 0) {
    y += 4;
    writeWrappedText('Unverified Details (Requires Independent Verification):', margin, contentWidth, 13, {
      size: 9.5,
      style: 'bold',
      color: COLORS.amber,
    });
    for (const item of companyIntel.unverified_details) {
      writeWrappedText(`• ${item}`, margin + 10, contentWidth - 10, 13, {
        size: 9,
        color: COLORS.muted,
      });
    }
  }

  // Critical Warnings
  if (report.critical_warnings.length > 0) {
    drawSectionHeader('3. Critical Warnings');
    for (const warning of report.critical_warnings) {
      writeWrappedText(`! ${warning.title}`, margin, contentWidth, 14, {
        size: 10,
        style: 'bold',
        color: COLORS.crimson,
      });
      writeWrappedText(warning.message, margin + 8, contentWidth - 8, 13, {
        size: 9,
        color: COLORS.charcoal,
      });
      writeWrappedText(`Excerpt: "${warning.evidence_excerpt}"`, margin + 8, contentWidth - 8, 12, {
        font: 'courier',
        size: 8.5,
        color: COLORS.muted,
      });
      y += 4;
    }
  }

  // Explainable Risk Indicators
  drawSectionHeader(
    `${report.critical_warnings.length > 0 ? '4' : '3'}. Explainable Risk Indicators (${highlights.length})`
  );
  if (highlights.length === 0) {
    writeWrappedText(
      'No predefined warning indicators were triggered in the submitted offer text. Always verify the employer independently.',
      margin,
      contentWidth,
      14,
      { size: 9.5, color: COLORS.muted }
    );
  } else {
    for (let i = 0; i < highlights.length; i++) {
      const hl = highlights[i];
      const epistemicLabel =
        hl.epistemic_source === 'verified_fact'
          ? 'Independently Verified Fact'
          : 'AI / Heuristic Observation';
      writeWrappedText(
        `${i + 1}. ${hl.indicator_name} [${hl.severity.toUpperCase()} • ${epistemicLabel}]`,
        margin,
        contentWidth,
        14,
        { size: 10, style: 'bold', color: COLORS.charcoal }
      );
      writeWrappedText(`Flagged text: "${hl.sentence}"`, margin + 10, contentWidth - 10, 12, {
        font: 'courier',
        size: 8.5,
        color: COLORS.charcoal,
      });
      writeWrappedText(`Why flagged: ${hl.why_flagged}`, margin + 10, contentWidth - 10, 13, {
        size: 9,
        color: COLORS.muted,
      });
      if (hl.verification_steps.length > 0) {
        writeWrappedText(
          `Verification step: ${hl.verification_steps[0]}`,
          margin + 10,
          contentWidth - 10,
          13,
          { size: 9, color: COLORS.charcoal }
        );
      }
      y += 4;
    }
  }

  // Recommendations
  const recSectionNum = report.critical_warnings.length > 0 ? '5' : '4';
  drawSectionHeader(`${recSectionNum}. Recommended Verification Steps`);
  for (const rec of report.recommendations) {
    writeWrappedText(`• ${rec}`, margin + 6, contentWidth - 6, 13, {
      size: 9,
      color: COLORS.charcoal,
    });
  }

  // Disclaimer box
  ensureSpace(56);
  y += 10;
  doc.setDrawColor(COLORS.charcoal[0], COLORS.charcoal[1], COLORS.charcoal[2]);
  doc.setFillColor(COLORS.softBg[0], COLORS.softBg[1], COLORS.softBg[2]);
  const disclaimerText = `Assessment Disclaimer: ${report.disclaimer || DEFAULT_DISCLAIMER}`;
  const disclaimerLines = doc.splitTextToSize(disclaimerText, contentWidth - 20) as string[];
  const boxHeight = disclaimerLines.length * 12 + 16;
  ensureSpace(boxHeight + 10);
  doc.roundedRect(margin, y, contentWidth, boxHeight, 4, 4, 'FD');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(COLORS.charcoal[0], COLORS.charcoal[1], COLORS.charcoal[2]);
  doc.text(disclaimerLines, margin + 10, y + 16);

  // Page numbers
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(COLORS.muted[0], COLORS.muted[1], COLORS.muted[2]);
    doc.text(
      `InternShield AI — Risk Assessment Report   |   Page ${p} of ${totalPages}`,
      margin,
      pageHeight - 22
    );
  }

  return doc;
}

export function getAssessmentPdfFilename(report: AnalysisResult): string {
  const companySlug = sanitizePdfFilename(
    report.company_name || report.role_title || 'internship-offer'
  );
  const dateStr = (report.created_at ? new Date(report.created_at) : new Date())
    .toISOString()
    .slice(0, 10);
  return `InternShield-Report-${companySlug}-${dateStr}.pdf`;
}

export function downloadAssessmentPdf(report: AnalysisResult): string {
  const doc = buildAssessmentPdfDocument(report);
  const filename = getAssessmentPdfFilename(report);
  doc.save(filename);
  return filename;
}
