import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  BookmarkCheck,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileSearch,
  LayoutDashboard,
  ShieldAlert,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { RiskBadge } from '@/components/RiskBadge';
import { ScoreGauge } from '@/components/ScoreGauge';
import { AssessmentHoloPass } from '@/components/AssessmentHoloPass';
import {
  fetchAssessmentById,
  saveAssessmentToDatabase,
} from '@/services/analysisService';
import type { AnalysisResult } from '@/types/assessment';
import { formatShortDate, getRiskVisualMeta } from '@/utils/riskFormatting';

const DEFAULT_DISCLAIMER =
  'This assessment identifies potential warning signs and does not confirm whether an employer or internship offer is genuine. Always verify independently.';

export function ResultsPage() {
  const { id } = useParams<{ id?: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const { user, pendingResult, setPendingResult, isConfigured } = useAuth();

  const initialSaveError =
    (location.state as { saveError?: string } | null)?.saveError ?? null;

  const [report, setReport] = useState<AnalysisResult | null>(() => (!id ? pendingResult : null));
  const [loading, setLoading] = useState<boolean>(Boolean(id));
  const [loadError, setLoadError] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(initialSaveError);
  const [savedId, setSavedId] = useState<string | null>(id ?? null);
  const [showRedactedText, setShowRedactedText] = useState(false);

  useEffect(() => {
    if (!id) {
      setReport(pendingResult);
      setLoading(false);
      return;
    }

    if (!user) {
      navigate('/login', { replace: true, state: { from: `/results/${id}` } });
      return;
    }

    let active = true;
    setLoading(true);
    setLoadError(null);

    fetchAssessmentById(id)
      .then((record) => {
        if (!active) return;
        if (!record) {
          setLoadError('Assessment report not found or you do not have access to it.');
        } else {
          setReport({
            assessment_status: record.assessment_status,
            risk_score: record.risk_score,
            risk_level: record.risk_level,
            summary: record.summary,
            company_name: record.company_name,
            role_title: record.role_title,
            flags: record.flags,
            evidence: record.flags.map((f) => f.evidence_excerpt),
            positive_observations: record.positive_observations,
            recommendations: record.recommendations,
            critical_warnings: record.critical_warnings,
            redacted_text: record.redacted_text,
            source_type: record.source_type,
            disclaimer: DEFAULT_DISCLAIMER,
            created_at: record.created_at,
            saved_offer_id: record.offer_id,
            saved_analysis_id: record.id,
          });
          setSavedId(record.id);
        }
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(err instanceof Error ? err.message : 'Unable to load assessment report.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, user, pendingResult, navigate]);

  async function handleSaveReport() {
    if (!report) return;
    setSaveError(null);

    if (!user) {
      setPendingResult(report);
      navigate('/login', { state: { from: '/results' } });
      return;
    }

    if (!isConfigured) {
      setSaveError('Supabase is not configured. Configure environment variables to save reports.');
      return;
    }

    setSaving(true);
    try {
      const { offerId, analysisId } = await saveAssessmentToDatabase(report, user.id);
      setSavedId(analysisId);
      setPendingResult({
        ...report,
        saved_offer_id: offerId,
        saved_analysis_id: analysisId,
      });
      navigate(`/results/${analysisId}`, { replace: true });
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save assessment.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <div className="inline-flex items-center gap-3 rounded-xl border border-border bg-surface px-5 py-3 text-sm text-muted">
          <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-primary" />
          Loading assessment report...
        </div>
      </div>
    );
  }

  if (loadError || !report) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <div className="editorial-card p-8 text-center">
          <FileSearch className="mx-auto h-9 w-9 text-muted" />
          <h1 className="mt-4 font-heading text-2xl font-bold text-foreground">
            {loadError ? 'Unable to load report' : 'No active analysis report'}
          </h1>
          <p className="mt-2 text-sm text-muted">
            {loadError ||
              'Submit an internship offer on the analysis page to generate a risk report.'}
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link to="/analyze" className="btn-coral">
              Analyze an Offer
            </Link>
            {user && (
              <Link to="/dashboard" className="btn-outline">
                Back to Dashboard
              </Link>
            )}
          </div>
        </div>
      </div>
    );
  }

  const meta = getRiskVisualMeta(report.risk_level);
  const isInconclusive =
    report.assessment_status === 'inconclusive' || report.risk_level === 'Inconclusive';

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Top Breadcrumb + Actions */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            to={user ? '/dashboard' : '/analyze'}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {user ? 'Return to Dashboard' : 'Back to Analyzer'}
          </Link>
          <h1 className="mt-2 font-heading text-2xl font-extrabold text-foreground sm:text-3xl">
            {report.company_name || report.role_title
              ? [report.role_title, report.company_name].filter(Boolean).join(' — ')
              : 'Internship Offer Risk Report'}
          </h1>
          <p className="mt-1 text-xs text-muted">
            Source: <span className="uppercase">{report.source_type}</span>
            {report.created_at ? ` • Assessed ${formatShortDate(report.created_at)}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {savedId ? (
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-success/30 bg-success-soft px-3.5 py-2 text-xs font-semibold text-success">
              <BookmarkCheck className="h-4 w-4" />
              Saved to History
            </span>
          ) : (
            <button
              type="button"
              onClick={handleSaveReport}
              disabled={saving}
              className="btn-coral py-2 px-4 text-xs sm:text-sm"
            >
              {saving ? 'Saving...' : user ? 'Save Report' : 'Sign In to Save Report'}
            </button>
          )}
          <Link to="/analyze" className="btn-outline py-2 px-4 text-xs sm:text-sm">
            Analyze Another Offer
          </Link>
          {user && (
            <Link to="/dashboard" className="btn-charcoal py-2 px-4 text-xs sm:text-sm">
              <LayoutDashboard className="h-4 w-4" />
              Dashboard
            </Link>
          )}
        </div>
      </div>

      {saveError && (
        <div
          role="alert"
          className="mb-6 flex items-start gap-2.5 rounded-lg border border-danger/30 bg-danger-soft p-3.5 text-sm text-danger"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{saveError}</span>
        </div>
      )}

      {report.analysis_mode === 'local-demo' && (
        <div className="mb-6 rounded-xl border border-border bg-surface px-5 py-3.5 text-xs text-muted">
          <strong className="text-foreground">Local Heuristic Demo Mode:</strong> Scored using
          deterministic pattern matching and verbatim evidence verification because no live Gemini
          Edge Function was detected. Deploy <code className="font-mono">analyze-offer</code> with{' '}
          <code className="font-mono">GEMINI_API_KEY</code> in Supabase secrets for live AI
          contextual analysis.
        </div>
      )}

      {/* A. Overall Assessment */}
      <section className="editorial-card p-6 sm:p-8">
        <div className="flex flex-col items-start gap-6 md:flex-row md:items-center">
          <div className="shrink-0">
            <ScoreGauge score={report.risk_score} riskLevel={report.risk_level} />
          </div>

          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-3">
              <RiskBadge level={report.risk_level} size="md" />
              <span className="text-xs font-medium text-muted">
                {report.flags.length} indicator{report.flags.length === 1 ? '' : 's'} detected
              </span>
            </div>

            <h2 className="mt-3 font-heading text-xl font-bold text-foreground">
              {isInconclusive ? 'Insufficient Information for Reliable Scoring' : meta.summaryHint}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{report.summary}</p>

            {/* Score category legend */}
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 border-t border-border pt-3 text-[11px] text-muted">
              <span>
                <strong className="text-success">0–29:</strong> Low Observed Risk
              </span>
              <span>
                <strong className="text-warning">30–59:</strong> Elevated Risk
              </span>
              <span>
                <strong className="text-danger">60–100:</strong> High Risk
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* B. Critical Warnings (Prominent Crimson banner regardless of overall score) */}
      {report.critical_warnings.length > 0 && (
        <section className="mt-6 space-y-3" aria-label="Critical warnings">
          {report.critical_warnings.map((warning) => (
            <div
              key={warning.indicator_id}
              className="rounded-xl border border-danger bg-danger-soft p-5"
            >
              <div className="flex items-start gap-3">
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-danger" />
                <div className="flex-1">
                  <h3 className="font-heading text-base font-bold text-danger">{warning.title}</h3>
                  <p className="mt-1 text-sm text-foreground">{warning.message}</p>
                  <blockquote className="mt-3 rounded-lg border border-danger/25 bg-surface px-3 py-2 font-mono text-xs text-foreground">
                    &ldquo;{warning.evidence_excerpt}&rdquo;
                  </blockquote>
                </div>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* C. Detected Indicators */}
      <section className="mt-8">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-heading text-xl font-bold text-foreground">
            Detected Indicators
          </h2>
          <span className="text-xs text-muted">Each indicator is counted once</span>
        </div>

        {report.flags.length === 0 ? (
          <div className="editorial-card p-6 text-sm text-muted">
            {isInconclusive
              ? 'No indicators could be scored because the submitted text did not contain sufficient offer details.'
              : 'None of the 7 predefined high-risk indicators were verified in the submitted text. Continue with independent employer verification below.'}
          </div>
        ) : (
          <div className="space-y-4">
            {report.flags.map((flag) => (
              <article key={flag.indicator_id} className="editorial-card p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <h3 className="font-heading text-base font-bold text-foreground">{flag.name}</h3>
                    <span className="rounded border border-border bg-background px-2 py-0.5 text-[11px] font-medium capitalize text-muted">
                      {flag.confidence} confidence
                    </span>
                  </div>
                  <span
                    className={`font-score text-sm font-extrabold tabular-nums ${
                      flag.critical ? 'text-danger' : 'text-foreground'
                    }`}
                  >
                    +{flag.points} pts
                  </span>
                </div>

                {/* Supporting Excerpt */}
                <div className="mt-3 rounded-lg border border-border bg-background px-3.5 py-2.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                    Verified Evidence Excerpt
                  </p>
                  <blockquote className="mt-1 font-mono text-xs leading-relaxed text-foreground">
                    &ldquo;{flag.evidence_excerpt}&rdquo;
                  </blockquote>
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <p className="text-xs font-semibold text-foreground">Why this matters</p>
                    <p className="mt-1 text-sm leading-relaxed text-muted">{flag.explanation}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-foreground">Recommended action</p>
                    <p className="mt-1 text-sm leading-relaxed text-muted">
                      {flag.recommended_action}
                    </p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* D, E & Interactive Assessment Pass */}
      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <section className="editorial-card p-6">
            <h2 className="font-heading text-lg font-bold text-foreground">
              Positive Observations
            </h2>
            <p className="mt-1 text-xs text-muted">
              Structured details found in the text. These do not confirm an employer is legitimate.
            </p>

            {report.positive_observations.length === 0 ? (
              <p className="mt-4 text-sm text-muted">
                No specific positive structural observations were highlighted.
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {report.positive_observations.map((obs, index) => (
                  <li
                    key={`${obs.title}-${index}`}
                    className="rounded-lg border border-success/25 bg-success-soft p-3.5"
                  >
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                      <div>
                        <p className="text-sm font-semibold text-foreground">{obs.title}</p>
                        <p className="mt-0.5 text-xs leading-relaxed text-muted">{obs.detail}</p>
                        {obs.evidence_excerpt && (
                          <blockquote className="mt-2 rounded border border-success/20 bg-surface px-2.5 py-1 font-mono text-[11px] text-foreground">
                            &ldquo;{obs.evidence_excerpt}&rdquo;
                          </blockquote>
                        )}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="editorial-card p-6">
            <h2 className="font-heading text-lg font-bold text-foreground">
              Recommended Next Steps
            </h2>
            <p className="mt-1 text-xs text-muted">
              Always complete independent verification before accepting an offer.
            </p>
            <ul className="mt-4 space-y-2.5">
              {report.recommendations.map((rec, index) => (
                <li key={index} className="flex items-start gap-2.5 text-sm text-foreground">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                  <span className="leading-relaxed text-muted">{rec}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="editorial-card flex flex-col items-center justify-center p-6 lg:col-span-5">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-primary">
            Interactive Report Pass
          </p>
          <AssessmentHoloPass
            title={
              [report.role_title, report.company_name].filter(Boolean).join(' — ') ||
              'Internship Offer Risk Report'
            }
            subtitle={`Source: ${report.source_type.toUpperCase()} • ${
              report.analysis_mode === 'local-demo' ? 'Heuristic Demo' : 'Gemini AI'
            }`}
            score={report.risk_score}
            riskLevel={report.risk_level}
            flagCount={report.flags.length}
            highlights={report.flags.map((f) => `${f.name} (+${f.points} pts)`)}
            sourceLabel={report.source_type}
            width={288}
            preset={
              report.risk_level === 'High Risk'
                ? 'shards'
                : report.risk_level === 'Elevated Risk'
                ? 'gold'
                : 'glitter'
            }
          />
        </aside>
      </div>

      {/* Collapsible Redacted Offer Text */}
      <section className="mt-6 editorial-card">
        <button
          type="button"
          onClick={() => setShowRedactedText((prev) => !prev)}
          className="flex w-full items-center justify-between px-6 py-4 text-left text-sm font-semibold text-foreground"
        >
          <span>Reviewed &amp; Redacted Offer Text</span>
          {showRedactedText ? (
            <ChevronUp className="h-4 w-4 text-muted" />
          ) : (
            <ChevronDown className="h-4 w-4 text-muted" />
          )}
        </button>
        {showRedactedText && (
          <div className="border-t border-border px-6 py-4">
            <pre className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-muted">
              {report.redacted_text}
            </pre>
          </div>
        )}
      </section>

      {/* Mandatory Disclaimer */}
      <div className="mt-8 rounded-xl border border-foreground bg-surface p-5 text-xs leading-relaxed text-foreground">
        <strong>Assessment Disclaimer:</strong> {report.disclaimer || DEFAULT_DISCLAIMER}
      </div>
    </div>
  );
}

