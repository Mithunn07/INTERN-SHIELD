import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Download,
  Eye,
  GitCompareArrows,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { RiskBadge } from '@/components/RiskBadge';
import { CoralSpecularButton } from '@/components/CoralSpecularButton';
import { fetchUserAssessments, hydrateAssessmentIntelligence } from '@/services/analysisService';
import { DEMO_SAMPLE_OFFERS, runLocalDemoAnalysis } from '@/services/demoAnalyzer';
import type { AnalysisResult, SavedAssessmentRecord } from '@/types/assessment';
import { downloadAssessmentPdf } from '@/utils/pdfReportGenerator';

function buildDemoRecords(): SavedAssessmentRecord[] {
  return DEMO_SAMPLE_OFFERS.map((sample, idx) => {
    const res = runLocalDemoAnalysis(sample.text, 'text');
    return {
      id: `demo-${sample.id}`,
      offer_id: `demo-offer-${sample.id}`,
      user_id: 'demo',
      source_type: 'text',
      company_name: res.company_name ?? sample.label,
      role_title: res.role_title ?? 'Internship Sample',
      company_website: res.company_intelligence?.company_website ?? null,
      recruiter_email_domain: res.company_intelligence?.recruiter_email_domain ?? null,
      application_stage: idx === 2 ? 'Interview' : 'Saved',
      application_date: null,
      application_notes: '',
      redacted_text: res.redacted_text,
      assessment_status: res.assessment_status,
      risk_score: res.risk_score,
      risk_level: res.risk_level,
      summary: res.summary,
      flags: res.flags,
      positive_observations: res.positive_observations,
      critical_warnings: res.critical_warnings,
      recommendations: res.recommendations,
      company_intelligence: res.company_intelligence,
      offer_metadata: res.offer_metadata,
      explainable_highlights: res.explainable_highlights,
      created_at: new Date().toISOString(),
    };
  });
}

function recordToAnalysisResult(rec: SavedAssessmentRecord): AnalysisResult {
  return {
    assessment_status: rec.assessment_status,
    risk_score: rec.risk_score,
    risk_level: rec.risk_level,
    summary: rec.summary,
    company_name: rec.company_name,
    role_title: rec.role_title,
    flags: rec.flags,
    evidence: rec.flags.map((f) => f.evidence_excerpt),
    positive_observations: rec.positive_observations,
    recommendations: rec.recommendations,
    critical_warnings: rec.critical_warnings,
    company_intelligence: rec.company_intelligence,
    offer_metadata: rec.offer_metadata,
    explainable_highlights: rec.explainable_highlights,
    redacted_text: rec.redacted_text,
    source_type: rec.source_type,
    disclaimer:
      'This assessment identifies potential warning signs and does not confirm whether an employer or internship offer is genuine. Always verify independently.',
    created_at: rec.created_at,
  };
}

export function ComparePage() {
  const { user, isConfigured } = useAuth();
  const [searchParams] = useSearchParams();
  const [records, setRecords] = useState<SavedAssessmentRecord[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [usingDemoData, setUsingDemoData] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isConfigured || !user) {
      const demos = buildDemoRecords();
      setRecords(demos);
      setSelectedIds(demos.map((d) => d.id));
      setUsingDemoData(true);
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError(null);

    fetchUserAssessments()
      .then((data) => {
        if (!active) return;
        setRecords(data);
        const paramIds = (searchParams.get('ids') ?? '')
          .split(',')
          .map((s) => s.trim())
          .filter((id) => data.some((d) => d.id === id));

        if (paramIds.length >= 2) {
          setSelectedIds(paramIds.slice(0, 4));
        } else if (data.length >= 2) {
          setSelectedIds(data.slice(0, Math.min(3, data.length)).map((d) => d.id));
        } else {
          setSelectedIds(data.map((d) => d.id));
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Failed to load saved offers.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isConfigured, user, searchParams]);

  function toggleSelection(id: string) {
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= 4) {
        return [...prev.slice(1), id];
      }
      return [...prev, id];
    });
  }

  function handleLoadDemoComparison() {
    const demos = buildDemoRecords();
    setRecords(demos);
    setSelectedIds(demos.map((d) => d.id));
    setUsingDemoData(true);
    setError(null);
  }

  const comparedItems = useMemo(() => {
    return selectedIds
      .map((id) => records.find((r) => r.id === id))
      .filter((item): item is SavedAssessmentRecord => Boolean(item))
      .map((rec) => {
        const hydrated = hydrateAssessmentIntelligence({
          redacted_text: rec.redacted_text,
          company_name: rec.company_name,
          flags: rec.flags,
          positive_observations: rec.positive_observations,
          company_intelligence: rec.company_intelligence,
          offer_metadata: rec.offer_metadata,
          explainable_highlights: rec.explainable_highlights,
        });
        return {
          ...rec,
          company_intelligence: hydrated.company_intelligence,
          offer_metadata: hydrated.offer_metadata,
        };
      });
  }, [records, selectedIds]);

  const lowestRiskOffer = useMemo(() => {
    const completed = comparedItems.filter((item) => item.assessment_status === 'completed');
    if (completed.length === 0) return null;
    const sorted = [...completed].sort((a, b) => a.risk_score - b.risk_score);
    return sorted[0];
  }, [comparedItems]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            Side-by-Side Decision Matrix
          </p>
          <h1 className="mt-1 font-heading text-3xl font-extrabold text-foreground">
            Smart Internship Comparison
          </h1>
          <p className="mt-1 text-sm text-muted">
            Compare up to 4 saved offers across risk score, domain verification, stipend, duration,
            workload, and learning opportunities.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!usingDemoData && records.length < 2 && (
            <button
              type="button"
              onClick={handleLoadDemoComparison}
              className="btn-outline px-4 py-2 text-xs"
            >
              <Sparkles className="h-4 w-4 text-primary" />
              Try Demo Comparison
            </button>
          )}
          <CoralSpecularButton to="/analyze" size="sm">
            Analyze Another Offer
          </CoralSpecularButton>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-6 flex items-start gap-2.5 rounded-lg border border-danger/30 bg-danger-soft p-4 text-sm text-danger"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {usingDemoData && (
        <div className="mt-6 rounded-xl border border-border bg-surface px-5 py-3.5 text-xs text-muted">
          <strong className="text-foreground">Sample Comparison Loaded:</strong> Showing the 3
          built-in demo offers so you can inspect the side-by-side matrix. Analyze and save your own
          offers to compare real submissions.
        </div>
      )}

      {/* Offer Selector */}
      <section className="mt-6 editorial-card p-5" aria-labelledby="compare-selector-heading">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="compare-selector-heading" className="font-heading text-sm font-bold text-foreground">
              Select Offers to Compare ({selectedIds.length} / 4 selected)
            </h2>
            <p className="text-xs text-muted">
              Choose between 2 and 4 offers below. Selecting a 5th replaces the oldest selection.
            </p>
          </div>
          {selectedIds.length > 0 && (
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="text-xs font-semibold text-muted hover:text-foreground"
            >
              Clear selection
            </button>
          )}
        </div>

        {loading ? (
          <p className="mt-4 text-xs text-muted">Loading saved offers...</p>
        ) : records.length === 0 ? (
          <div className="mt-4 rounded-lg border border-border bg-background p-6 text-center">
            <GitCompareArrows className="mx-auto h-8 w-8 text-muted" />
            <p className="mt-2 text-sm font-semibold text-foreground">No saved offers to compare yet</p>
            <p className="mt-1 text-xs text-muted">
              Analyze at least two internship offers and save them, or load the sample comparison.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2.5">
              <Link to="/analyze" className="btn-coral py-2 px-4 text-xs">
                Analyze an Offer
              </Link>
              <button
                type="button"
                onClick={handleLoadDemoComparison}
                className="btn-outline py-2 px-4 text-xs"
              >
                Load Sample Comparison
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-4 flex flex-wrap gap-2.5">
            {records.map((rec) => {
              const selected = selectedIds.includes(rec.id);
              const label =
                [rec.company_name, rec.role_title].filter(Boolean).join(' — ') ||
                'Untitled Internship Offer';
              return (
                <button
                  key={rec.id}
                  type="button"
                  onClick={() => toggleSelection(rec.id)}
                  aria-pressed={selected}
                  className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs font-semibold transition-colors ${
                    selected
                      ? 'border-primary bg-primary-soft text-foreground'
                      : 'border-border bg-background text-muted hover:border-foreground hover:text-foreground'
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      rec.risk_level === 'High Risk'
                        ? 'bg-danger'
                        : rec.risk_level === 'Elevated Risk'
                        ? 'bg-warning'
                        : rec.risk_level === 'Low Observed Risk'
                        ? 'bg-success'
                        : 'bg-zinc-400'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="max-w-[220px] truncate">{label}</span>
                  <span className="font-score tabular-nums text-[11px] text-muted">
                    ({rec.risk_level === 'Inconclusive' ? '—' : `${rec.risk_score}/100`})
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Comparison Matrix */}
      {comparedItems.length < 2 ? (
        <div className="mt-6 editorial-card p-10 text-center">
          <GitCompareArrows className="mx-auto h-9 w-9 text-muted" />
          <h2 className="mt-3 font-heading text-lg font-bold text-foreground">
            Select at least 2 offers to compare
          </h2>
          <p className="mt-1 text-sm text-muted">
            Pick two or more offers above to evaluate risk scores, stipends, duration, workload, and
            learning opportunities side by side.
          </p>
        </div>
      ) : (
        <>
          {/* Decision Guidance Banner */}
          {lowestRiskOffer && (
            <div className="mt-6 rounded-xl border border-border bg-surface p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  {lowestRiskOffer.risk_level === 'Low Observed Risk' ? (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" />
                  ) : (
                    <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-warning" />
                  )}
                  <div>
                    <p className="font-heading text-sm font-bold text-foreground">
                      Lowest Observed Risk in Selection:{' '}
                      {[lowestRiskOffer.company_name, lowestRiskOffer.role_title]
                        .filter(Boolean)
                        .join(' — ')}
                    </p>
                    <p className="mt-0.5 text-xs text-muted">
                      {lowestRiskOffer.risk_level === 'Low Observed Risk'
                        ? `Scored ${lowestRiskOffer.risk_score}/100 with ${lowestRiskOffer.flags.length} warning flags. Always verify the employer independently before accepting.`
                        : `Even the lowest-scoring offer in this comparison carries ${lowestRiskOffer.risk_level} (${lowestRiskOffer.risk_score}/100). Exercise caution.`}
                    </p>
                  </div>
                </div>
                <span className="text-[11px] font-medium text-muted shrink-0">
                  Comparing {comparedItems.length} offers
                </span>
              </div>
            </div>
          )}

          {/* Desktop Semantic Comparison Table */}
          <section className="mt-6 hidden md:block editorial-card overflow-hidden">
            <div
              tabIndex={0}
              role="region"
              aria-label="Internship offers comparison matrix"
              className="overflow-x-auto"
            >
              <table className="w-full border-collapse text-left text-sm">
                <caption className="sr-only">
                  Side-by-side comparison of selected internship offers
                </caption>
                <thead>
                  <tr className="border-b border-border bg-background">
                    <th
                      scope="col"
                      className="sticky left-0 z-10 min-w-[180px] border-r border-border bg-background px-5 py-4 text-xs font-bold uppercase tracking-wider text-muted"
                    >
                      Dimension
                    </th>
                    {comparedItems.map((item) => (
                      <th
                        key={item.id}
                        scope="col"
                        className="min-w-[230px] px-5 py-4 align-top"
                      >
                        <p className="font-heading text-sm font-extrabold text-foreground">
                          {item.company_name || 'Unknown Company'}
                        </p>
                        <p className="mt-0.5 text-xs font-medium text-muted">
                          {item.role_title || 'Internship Offer'}
                        </p>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {/* Risk Score */}
                  <tr>
                    <th
                      scope="row"
                      className="sticky left-0 z-10 border-r border-border bg-surface px-5 py-4 text-xs font-semibold text-foreground"
                    >
                      Risk Score &amp; Level
                    </th>
                    {comparedItems.map((item) => (
                      <td key={item.id} className="px-5 py-4">
                        <div className="flex items-center gap-2.5">
                          <span className="font-score text-xl font-extrabold tabular-nums text-foreground">
                            {item.risk_level === 'Inconclusive' ? '—' : item.risk_score}
                          </span>
                          <span className="text-xs text-muted">/100</span>
                        </div>
                        <div className="mt-1.5">
                          <RiskBadge level={item.risk_level} />
                        </div>
                      </td>
                    ))}
                  </tr>

                  {/* Flags & Critical Warnings */}
                  <tr>
                    <th
                      scope="row"
                      className="sticky left-0 z-10 border-r border-border bg-surface px-5 py-4 text-xs font-semibold text-foreground"
                    >
                      Warning Indicators
                    </th>
                    {comparedItems.map((item) => (
                      <td key={item.id} className="px-5 py-4 text-xs">
                        <p className="font-semibold text-foreground">
                          {item.flags.length} indicator{item.flags.length === 1 ? '' : 's'}
                        </p>
                        {item.critical_warnings.length > 0 && (
                          <p className="mt-1 inline-flex items-center gap-1 font-semibold text-danger">
                            <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                            {item.critical_warnings.length} critical warning
                          </p>
                        )}
                        {item.flags.length > 0 && (
                          <ul className="mt-1.5 space-y-0.5 text-[11px] text-muted">
                            {item.flags.slice(0, 3).map((f) => (
                              <li key={f.indicator_id}>• {f.name}</li>
                            ))}
                          </ul>
                        )}
                      </td>
                    ))}
                  </tr>

                  {/* Company Verification */}
                  <tr>
                    <th
                      scope="row"
                      className="sticky left-0 z-10 border-r border-border bg-surface px-5 py-4 text-xs font-semibold text-foreground"
                    >
                      Company Verification
                    </th>
                    {comparedItems.map((item) => {
                      const intel = item.company_intelligence;
                      return (
                        <td key={item.id} className="px-5 py-4 text-xs">
                          <span
                            className={`inline-block rounded border px-2 py-0.5 text-[11px] font-semibold ${
                              intel.domain_consistency === 'consistent'
                                ? 'border-success/30 bg-success-soft text-success'
                                : intel.domain_consistency === 'domain_mismatch'
                                ? 'border-danger/30 bg-danger-soft text-danger'
                                : intel.domain_consistency === 'personal_webmail'
                                ? 'border-warning/30 bg-warning-soft text-warning'
                                : 'border-border bg-background text-muted'
                            }`}
                          >
                            {intel.domain_consistency.replace('_', ' ')}
                          </span>
                          <p className="mt-1.5 font-mono text-[11px] text-muted">
                            {intel.recruiter_email_domain
                              ? `@${intel.recruiter_email_domain}`
                              : 'No email domain'}
                          </p>
                        </td>
                      );
                    })}
                  </tr>

                  {/* Stipend */}
                  <tr>
                    <th
                      scope="row"
                      className="sticky left-0 z-10 border-r border-border bg-surface px-5 py-4 text-xs font-semibold text-foreground"
                    >
                      Stipend
                    </th>
                    {comparedItems.map((item) => {
                      const hasImplausible = item.flags.some(
                        (f) => f.indicator_id === 'implausible_stipend'
                      );
                      return (
                        <td key={item.id} className="px-5 py-4 text-xs">
                          <p className="font-semibold text-foreground">
                            {item.offer_metadata.stipend_display}
                          </p>
                          {hasImplausible && (
                            <span className="mt-1 inline-block text-[11px] font-semibold text-warning">
                              Flagged as implausible
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>

                  {/* Duration */}
                  <tr>
                    <th
                      scope="row"
                      className="sticky left-0 z-10 border-r border-border bg-surface px-5 py-4 text-xs font-semibold text-foreground"
                    >
                      Duration
                    </th>
                    {comparedItems.map((item) => (
                      <td key={item.id} className="px-5 py-4 text-xs text-foreground">
                        {item.offer_metadata.duration}
                      </td>
                    ))}
                  </tr>

                  {/* Workload */}
                  <tr>
                    <th
                      scope="row"
                      className="sticky left-0 z-10 border-r border-border bg-surface px-5 py-4 text-xs font-semibold text-foreground"
                    >
                      Workload &amp; Mode
                    </th>
                    {comparedItems.map((item) => (
                      <td key={item.id} className="px-5 py-4 text-xs text-foreground">
                        {item.offer_metadata.workload}
                      </td>
                    ))}
                  </tr>

                  {/* Learning Opportunities */}
                  <tr>
                    <th
                      scope="row"
                      className="sticky left-0 z-10 border-r border-border bg-surface px-5 py-4 text-xs font-semibold text-foreground"
                    >
                      Learning Opportunities
                    </th>
                    {comparedItems.map((item) => (
                      <td key={item.id} className="px-5 py-4 text-xs">
                        {item.offer_metadata.learning_opportunities.length === 0 ? (
                          <span className="text-muted">Not clearly detailed</span>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {item.offer_metadata.learning_opportunities.map((opp) => (
                              <span
                                key={opp}
                                className="rounded border border-success/25 bg-success-soft px-2 py-0.5 text-[11px] font-medium text-foreground"
                              >
                                {opp}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                    ))}
                  </tr>

                  {/* Tracker Stage */}
                  <tr>
                    <th
                      scope="row"
                      className="sticky left-0 z-10 border-r border-border bg-surface px-5 py-4 text-xs font-semibold text-foreground"
                    >
                      Application Stage
                    </th>
                    {comparedItems.map((item) => (
                      <td key={item.id} className="px-5 py-4 text-xs font-semibold text-foreground">
                        {item.application_stage}
                      </td>
                    ))}
                  </tr>

                  {/* Actions */}
                  <tr>
                    <th
                      scope="row"
                      className="sticky left-0 z-10 border-r border-border bg-surface px-5 py-4 text-xs font-semibold text-foreground"
                    >
                      Report &amp; Export
                    </th>
                    {comparedItems.map((item) => (
                      <td key={item.id} className="px-5 py-4">
                        <div className="flex flex-wrap gap-2">
                          {!usingDemoData && (
                            <Link
                              to={`/results/${item.id}`}
                              className="btn-outline px-2.5 py-1.5 text-[11px]"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              Report
                            </Link>
                          )}
                          <button
                            type="button"
                            onClick={() => downloadAssessmentPdf(recordToAnalysisResult(item))}
                            className="btn-outline px-2.5 py-1.5 text-[11px]"
                          >
                            <Download className="h-3.5 w-3.5 text-primary" />
                            PDF
                          </button>
                        </div>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* Mobile Stacked Cards */}
          <section className="mt-6 space-y-4 md:hidden" aria-label="Comparison cards">
            {comparedItems.map((item) => (
              <article key={item.id} className="editorial-card p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-heading text-base font-bold text-foreground">
                      {item.company_name || 'Unknown Company'}
                    </h3>
                    <p className="text-xs text-muted">{item.role_title || 'Internship Offer'}</p>
                  </div>
                  <RiskBadge level={item.risk_level} />
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-border pt-3 text-xs">
                  <div>
                    <dt className="text-muted">Risk Score</dt>
                    <dd className="font-score text-base font-extrabold text-foreground">
                      {item.risk_level === 'Inconclusive' ? '—' : `${item.risk_score}/100`}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted">Stipend</dt>
                    <dd className="font-semibold text-foreground">
                      {item.offer_metadata.stipend_display}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted">Duration</dt>
                    <dd className="font-semibold text-foreground">{item.offer_metadata.duration}</dd>
                  </div>
                  <div>
                    <dt className="text-muted">Workload</dt>
                    <dd className="font-semibold text-foreground">{item.offer_metadata.workload}</dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-muted">Domain Consistency</dt>
                    <dd className="font-semibold capitalize text-foreground">
                      {item.company_intelligence.domain_consistency.replace('_', ' ')} (
                      {item.company_intelligence.recruiter_email_domain
                        ? `@${item.company_intelligence.recruiter_email_domain}`
                        : 'No email'}
                      )
                    </dd>
                  </div>
                </dl>

                <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-3">
                  {!usingDemoData && (
                    <Link to={`/results/${item.id}`} className="btn-outline px-3 py-1.5 text-xs">
                      <Eye className="h-3.5 w-3.5" />
                      Full Report
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => downloadAssessmentPdf(recordToAnalysisResult(item))}
                    className="btn-outline px-3 py-1.5 text-xs"
                  >
                    <Download className="h-3.5 w-3.5 text-primary" />
                    Download PDF
                  </button>
                </div>
              </article>
            ))}
          </section>
        </>
      )}
    </div>
  );
}
