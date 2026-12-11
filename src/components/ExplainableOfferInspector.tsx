import { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Bot,
  CheckCircle2,
  Info,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type {
  EpistemicSource,
  ExplainableHighlight,
  HighlightSeverity,
} from '@/types/assessment';

interface ExplainableOfferInspectorProps {
  redactedText: string;
  highlights: ExplainableHighlight[];
  analysisMode?: 'gemini-live' | 'local-demo';
}

interface TextSegment {
  text: string;
  highlight?: ExplainableHighlight;
}

const SEVERITY_META: Record<
  HighlightSeverity,
  { label: string; badgeClass: string; markClass: string; icon: typeof ShieldAlert }
> = {
  critical: {
    label: 'Critical Severity',
    badgeClass: 'border-danger/35 bg-danger-soft text-danger',
    markClass: 'bg-danger-soft text-foreground border-b-2 border-danger hover:bg-danger/15',
    icon: ShieldAlert,
  },
  high: {
    label: 'High Severity',
    badgeClass: 'border-primary/35 bg-primary-soft text-primary',
    markClass: 'bg-primary-soft text-foreground border-b-2 border-primary hover:bg-primary/15',
    icon: AlertTriangle,
  },
  medium: {
    label: 'Medium Severity',
    badgeClass: 'border-warning/35 bg-warning-soft text-warning',
    markClass: 'bg-warning-soft text-foreground border-b-2 border-warning hover:bg-warning/15',
    icon: AlertCircle,
  },
  low: {
    label: 'Low Severity',
    badgeClass: 'border-border-strong/30 bg-background text-foreground',
    markClass: 'bg-zinc-200/70 text-foreground border-b-2 border-foreground/60 hover:bg-zinc-200',
    icon: Info,
  },
};

function EpistemicBadge({ source }: { source: EpistemicSource }) {
  if (source === 'verified_fact') {
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-success/30 bg-success-soft px-2 py-0.5 text-[11px] font-semibold text-success">
        <ShieldCheck className="h-3 w-3" aria-hidden="true" />
        Independently Verified Fact
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2 py-0.5 text-[11px] font-semibold text-muted">
      <Bot className="h-3 w-3 text-primary" aria-hidden="true" />
      AI / Heuristic Observation
    </span>
  );
}

function segmentRedactedText(
  text: string,
  highlights: ExplainableHighlight[]
): TextSegment[] {
  if (!text || highlights.length === 0) {
    return [{ text }];
  }

  const lowerText = text.toLowerCase();
  const spans: Array<{ start: number; end: number; highlight: ExplainableHighlight }> = [];

  for (const hl of highlights) {
    const needle = hl.sentence.trim().toLowerCase();
    if (!needle) continue;
    const idx = lowerText.indexOf(needle);
    if (idx !== -1) {
      const end = idx + hl.sentence.trim().length;
      const overlaps = spans.some((s) => !(end <= s.start || idx >= s.end));
      if (!overlaps) {
        spans.push({ start: idx, end, highlight: hl });
      }
    }
  }

  if (spans.length === 0) {
    return [{ text }];
  }

  spans.sort((a, b) => a.start - b.start);

  const segments: TextSegment[] = [];
  let cursor = 0;

  for (const span of spans) {
    if (span.start > cursor) {
      segments.push({ text: text.slice(cursor, span.start) });
    }
    segments.push({
      text: text.slice(span.start, span.end),
      highlight: span.highlight,
    });
    cursor = span.end;
  }

  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor) });
  }

  return segments;
}

export function ExplainableOfferInspector({
  redactedText,
  highlights,
  analysisMode,
}: ExplainableOfferInspectorProps) {
  const [selectedId, setSelectedId] = useState<string | null>(highlights[0]?.id ?? null);

  const activeHighlight = useMemo(
    () => highlights.find((h) => h.id === selectedId) ?? highlights[0] ?? null,
    [highlights, selectedId]
  );

  const segments = useMemo(
    () => segmentRedactedText(redactedText, highlights),
    [redactedText, highlights]
  );

  return (
    <section className="mt-8 editorial-card p-6 sm:p-8" aria-labelledby="explainable-ai-heading">
      <div className="flex flex-col gap-3 border-b border-border pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            Explainable AI Analysis
          </p>
          <h2 id="explainable-ai-heading" className="mt-1 font-heading text-xl font-bold text-foreground">
            Sentence-Level Evidence &amp; Verification Inspector
          </h2>
          <p className="mt-1 text-xs text-muted">
            Inspect exact flagged sentences in the redacted text, why each was flagged, and how to verify it.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <EpistemicBadge source="verified_fact" />
          <EpistemicBadge source="ai_observation" />
        </div>
      </div>

      {/* Legend distinguishing AI observations from independently verified facts */}
      <div className="mt-4 rounded-lg border border-border bg-background px-4 py-3 text-xs text-muted">
        <strong className="text-foreground">How to read this analysis:</strong>{' '}
        <span className="font-medium text-success">Independently Verified Facts</span> reflect
        deterministic domain/structural checks (such as free webmail domains or public DNS checks),
        while <span className="font-medium text-foreground">AI / Heuristic Observations</span> reflect{' '}
        {analysisMode === 'local-demo' ? 'rule-based' : 'Gemini contextual'} language interpretation and
        should be confirmed externally.
      </div>

      {highlights.length === 0 ? (
        <div className="mt-5 rounded-xl border border-border bg-background p-5">
          <p className="text-xs font-semibold text-foreground">Reviewed &amp; Redacted Offer Text</p>
          <p className="mt-1 text-xs text-muted">
            No suspicious sentences were highlighted in this submission. Review the redacted text below:
          </p>
          <pre className="mt-3 whitespace-pre-wrap rounded-lg border border-border bg-surface p-4 font-mono text-xs leading-relaxed text-muted">
            {redactedText}
          </pre>
        </div>
      ) : (
        <div className="mt-5 grid gap-6 lg:grid-cols-12">
          {/* Left: Interactive Highlighted Text */}
          <div className="lg:col-span-7">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-foreground">
                Submitted Offer Text (Click any highlighted sentence)
              </span>
              <span className="text-[11px] text-muted">
                {highlights.length} flagged segment{highlights.length === 1 ? '' : 's'}
              </span>
            </div>

            <div className="rounded-xl border border-border bg-background p-4 sm:p-5 font-mono text-xs leading-7 text-foreground whitespace-pre-wrap">
              {segments.map((seg, idx) => {
                if (!seg.highlight) {
                  return <span key={idx}>{seg.text}</span>;
                }
                const hl = seg.highlight;
                const isSelected = activeHighlight?.id === hl.id;
                const sev = SEVERITY_META[hl.severity];
                return (
                  <button
                    key={hl.id + '-' + idx}
                    type="button"
                    onClick={() => setSelectedId(hl.id)}
                    aria-pressed={isSelected}
                    className={`inline rounded px-1 py-0.5 text-left font-mono text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                      sev.markClass
                    } ${isSelected ? 'ring-2 ring-foreground/60 font-semibold' : ''}`}
                  >
                    {seg.text}
                  </button>
                );
              })}
            </div>

            {/* Quick sentence jump pills */}
            <div className="mt-3 flex flex-wrap gap-2" role="list" aria-label="Flagged sentences">
              {highlights.map((hl, i) => {
                const isSelected = activeHighlight?.id === hl.id;
                const sev = SEVERITY_META[hl.severity];
                return (
                  <button
                    key={hl.id}
                    type="button"
                    onClick={() => setSelectedId(hl.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                      isSelected
                        ? 'border-foreground bg-foreground text-white'
                        : 'border-border bg-surface text-foreground hover:border-foreground'
                    }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${
                        hl.severity === 'critical'
                          ? 'bg-danger'
                          : hl.severity === 'high'
                          ? 'bg-primary'
                          : hl.severity === 'medium'
                          ? 'bg-warning'
                          : 'bg-zinc-400'
                      }`}
                      aria-hidden="true"
                    />
                    <span>
                      #{i + 1} {hl.indicator_name}
                    </span>
                    <span className="sr-only">({sev.label})</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Selected Sentence Explanation & Verification Steps */}
          <div className="lg:col-span-5">
            {activeHighlight && (() => {
              const sev = SEVERITY_META[activeHighlight.severity];
              const SevIcon = sev.icon;
              return (
                <div className="rounded-xl border border-border-strong bg-surface p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-semibold ${sev.badgeClass}`}
                    >
                      <SevIcon className="h-3.5 w-3.5" aria-hidden="true" />
                      {sev.label}
                    </span>
                    <EpistemicBadge source={activeHighlight.epistemic_source} />
                  </div>

                  <h3 className="mt-3 font-heading text-base font-bold text-foreground">
                    {activeHighlight.indicator_name}
                  </h3>

                  <blockquote className="mt-2.5 rounded-lg border border-border bg-background px-3 py-2 font-mono text-xs leading-relaxed text-foreground">
                    &ldquo;{activeHighlight.sentence}&rdquo;
                  </blockquote>

                  <div className="mt-4">
                    <p className="text-xs font-semibold text-foreground">Why this sentence was flagged</p>
                    <p className="mt-1 text-xs leading-relaxed text-muted">
                      {activeHighlight.why_flagged}
                    </p>
                  </div>

                  <div className="mt-4 border-t border-border pt-4">
                    <p className="text-xs font-semibold text-foreground">
                      Recommended Verification Steps
                    </p>
                    <ul className="mt-2 space-y-2">
                      {activeHighlight.verification_steps.map((step, i) => (
                        <li key={i} className="flex items-start gap-2 text-xs leading-relaxed text-muted">
                          <CheckCircle2
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary"
                            aria-hidden="true"
                          />
                          <span>{step}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </section>
  );
}
