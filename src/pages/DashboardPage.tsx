import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Check,
  ClipboardList,
  Eye,
  FilePlus2,
  FolderSearch,
  GitCompareArrows,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import {
  deleteAssessmentByOfferId,
  fetchUserAssessments,
} from '@/services/analysisService';
import { RiskBadge } from '@/components/RiskBadge';
import { CoralSpecularButton } from '@/components/CoralSpecularButton';
import { HoloSurface } from '@/components/HoloCard/HoloSurface';
import MaskedHeading from '@/components/MaskedHeading/MaskedHeading';
import HoldButton from '@/components/HoldButton/HoldButton';
import { OriginButton } from '@/components/ui/origin-button';
import type { RiskLevel, SavedAssessmentRecord } from '@/types/assessment';
import { formatShortDate } from '@/utils/riskFormatting';

const FILTER_OPTIONS: ('All' | RiskLevel)[] = [
  'All',
  'High Risk',
  'Elevated Risk',
  'Low Observed Risk',
  'Inconclusive',
];

export function DashboardPage() {
  const { user, isConfigured } = useAuth();
  const navigate = useNavigate();
  const [records, setRecords] = useState<SavedAssessmentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [riskFilter, setRiskFilter] = useState<'All' | RiskLevel>('All');
  const [deletingOfferId, setDeletingOfferId] = useState<string | null>(null);

  const loadAssessments = useCallback(async () => {
    if (!isConfigured || !user) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const data = await fetchUserAssessments();
      setRecords(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load assessments.');
    } finally {
      setLoading(false);
    }
  }, [isConfigured, user]);

  useEffect(() => {
    void loadAssessments();
  }, [loadAssessments]);

  const stats = useMemo(() => {
    const total = records.length;
    const high = records.filter((r) => r.risk_level === 'High Risk').length;
    const elevated = records.filter((r) => r.risk_level === 'Elevated Risk').length;
    const low = records.filter((r) => r.risk_level === 'Low Observed Risk').length;
    return { total, high, elevated, low };
  }, [records]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((item) => {
      if (riskFilter !== 'All' && item.risk_level !== riskFilter) return false;
      if (!q) return true;
      return (
        (item.company_name ?? '').toLowerCase().includes(q) ||
        (item.role_title ?? '').toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.redacted_text.toLowerCase().includes(q)
      );
    });
  }, [records, searchQuery, riskFilter]);

  async function handleDelete(offerId: string) {
    setDeletingOfferId(offerId);
    try {
      await deleteAssessmentByOfferId(offerId);
      setRecords((prev) => prev.filter((item) => item.offer_id !== offerId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete assessment.');
    } finally {
      setDeletingOfferId(null);
    }
  }

  const displayName =
    (user?.user_metadata?.full_name as string | undefined)?.trim() || user?.email || 'Student';

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            Student Dashboard
          </p>
          <div className="mt-1">
            <MaskedHeading
              text={`Welcome back, ${displayName}`}
              tag="h1"
              mediaType="image"
              src="/heading-fill.svg"
              align="left"
              weight={800}
              tracking={-0.025}
              lineHeight={1.14}
              textScale={0.038}
              fillScale={1.3}
              parallax={20}
              drift={12}
              hoverZoom={0.08}
              reveal="rise"
              trigger="mount"
              duration={1.0}
              stagger={0.08}
              spotlight
              spotlightRadius={150}
              outline
              outlineColor="#18181B"
              outlineWidth={0.6}
              className="font-heading text-foreground"
            />
          </div>
          <p className="mt-1.5 text-sm text-muted">
            Monitor saved internship risk assessments and review detected warning indicators.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => void loadAssessments()}
            disabled={loading}
            className="btn-outline px-3.5 py-2.5 text-xs"
            title="Refresh saved assessments"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <CoralSpecularButton to="/analyze" size="sm" className="shrink-0">
            <FilePlus2 className="h-4 w-4" />
            New Analysis
          </CoralSpecularButton>
        </div>
      </div>

      {/* Assessment Statistics (clean white cards, restrained indicators) */}
      <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Statistics">
        <HoloSurface preset="glitter" intensity={0.4} edgeSparkle={0.4} glare={0.25} tiltMax={5} hoverScale={1.015} idle={false}>
          <div className="editorial-card p-5">
            <p className="text-xs font-medium text-muted">Total Assessments</p>
            <p className="mt-2 font-score text-3xl font-extrabold text-foreground tabular-nums">
              {stats.total}
            </p>
          </div>
        </HoloSurface>
        <HoloSurface preset="shards" intensity={0.4} edgeSparkle={0.4} glare={0.25} tiltMax={5} hoverScale={1.015} idle={false}>
          <div className="editorial-card p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-muted">High-Risk Assessments</p>
              <span className="h-2 w-2 rounded-full bg-danger" aria-hidden="true" />
            </div>
            <p className="mt-2 font-score text-3xl font-extrabold text-danger tabular-nums">
              {stats.high}
            </p>
          </div>
        </HoloSurface>
        <HoloSurface preset="glitter" intensity={0.4} edgeSparkle={0.4} glare={0.25} tiltMax={5} hoverScale={1.015} idle={false}>
          <div className="editorial-card p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-muted">Elevated-Risk Assessments</p>
              <span className="h-2 w-2 rounded-full bg-warning" aria-hidden="true" />
            </div>
            <p className="mt-2 font-score text-3xl font-extrabold text-warning tabular-nums">
              {stats.elevated}
            </p>
          </div>
        </HoloSurface>
        <HoloSurface preset="glitter" intensity={0.4} edgeSparkle={0.4} glare={0.25} tiltMax={5} hoverScale={1.015} idle={false}>
          <div className="editorial-card p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-muted">Low Observed Risk</p>
              <span className="h-2 w-2 rounded-full bg-success" aria-hidden="true" />
            </div>
            <p className="mt-2 font-score text-3xl font-extrabold text-success tabular-nums">
              {stats.low}
            </p>
          </div>
        </HoloSurface>
      </section>

      {/* Risk Distribution Bar */}
      {stats.total > 0 && (
        <section className="mt-6 editorial-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-heading text-sm font-bold text-foreground">Risk Distribution</h2>
            <div className="flex flex-wrap gap-4 text-xs text-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-danger" />
                High ({stats.high})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-warning" />
                Elevated ({stats.elevated})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-success" />
                Low Observed ({stats.low})
              </span>
            </div>
          </div>
          <div className="mt-3 flex h-2.5 w-full overflow-hidden rounded-full bg-border">
            {stats.high > 0 && (
              <div
                className="bg-danger"
                style={{ width: `${(stats.high / stats.total) * 100}%` }}
                title={`High Risk: ${stats.high}`}
              />
            )}
            {stats.elevated > 0 && (
              <div
                className="bg-warning"
                style={{ width: `${(stats.elevated / stats.total) * 100}%` }}
                title={`Elevated Risk: ${stats.elevated}`}
              />
            )}
            {stats.low > 0 && (
              <div
                className="bg-success"
                style={{ width: `${(stats.low / stats.total) * 100}%` }}
                title={`Low Observed Risk: ${stats.low}`}
              />
            )}
          </div>
        </section>
      )}

      {error && (
        <div
          role="alert"
          className="mt-6 flex items-start gap-2.5 rounded-lg border border-danger/30 bg-danger-soft p-4 text-sm text-danger"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Platform Quick Access Tools */}
      <section className="mt-6 flex flex-wrap gap-3.5" aria-label="Verification Workspace Tools">
        <OriginButton
          variant="coral"
          onClick={() => navigate('/tracker')}
          className="w-full justify-between px-4 py-3 text-left sm:w-auto sm:min-w-[300px] sm:max-w-[360px]"
        >
          <span className="flex items-center gap-3 text-left">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-background transition-colors duration-300 group-data-[active=true]:border-white/25 group-data-[active=true]:bg-white/15">
              <ClipboardList
                className="h-4 w-4 text-primary transition-colors duration-300 group-data-[active=true]:text-white"
                aria-hidden="true"
              />
            </span>
            <span className="min-w-0">
              <span className="block font-heading text-sm font-bold text-current">
                Application Tracker
              </span>
              <span className="mt-0.5 block text-xs font-normal text-muted transition-colors duration-300 group-data-[active=true]:text-white/90">
                Track Saved to Selected stages
              </span>
            </span>
          </span>
          <ArrowRight
            className="h-4 w-4 shrink-0 text-muted transition-all duration-300 group-data-[active=true]:translate-x-0.5 group-data-[active=true]:text-white"
            aria-hidden="true"
          />
        </OriginButton>

        <OriginButton
          variant="coral"
          onClick={() => navigate('/compare')}
          className="w-full justify-between px-4 py-3 text-left sm:w-auto sm:min-w-[300px] sm:max-w-[360px]"
        >
          <span className="flex items-center gap-3 text-left">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-background transition-colors duration-300 group-data-[active=true]:border-white/25 group-data-[active=true]:bg-white/15">
              <GitCompareArrows
                className="h-4 w-4 text-primary transition-colors duration-300 group-data-[active=true]:text-white"
                aria-hidden="true"
              />
            </span>
            <span className="min-w-0">
              <span className="block font-heading text-sm font-bold text-current">
                Compare Offers
              </span>
              <span className="mt-0.5 block text-xs font-normal text-muted transition-colors duration-300 group-data-[active=true]:text-white/90">
                Side-by-side risk &amp; stipend matrix
              </span>
            </span>
          </span>
          <ArrowRight
            className="h-4 w-4 shrink-0 text-muted transition-all duration-300 group-data-[active=true]:translate-x-0.5 group-data-[active=true]:text-white"
            aria-hidden="true"
          />
        </OriginButton>
      </section>

      {/* Search & Filter + Recent Reports */}
      <section className="mt-8 editorial-card">
        <div className="flex flex-col gap-4 border-b border-border p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-heading text-lg font-bold text-foreground">
              Recent Assessments
            </h2>
            <p className="text-xs text-muted">
              Retrieved directly from your private Supabase record history.
            </p>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search company or text..."
                className="input-field pl-9 sm:w-56"
                aria-label="Search assessments"
              />
            </div>

            <select
              value={riskFilter}
              onChange={(e) => setRiskFilter(e.target.value as 'All' | RiskLevel)}
              className="input-field sm:w-44"
              aria-label="Filter by risk category"
            >
              {FILTER_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt === 'All' ? 'All Risk Levels' : opt}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-muted">Loading your assessments...</div>
        ) : filteredRecords.length === 0 ? (
          <div className="p-12 text-center">
            <FolderSearch className="mx-auto h-9 w-9 text-muted" />
            <h3 className="mt-3 font-heading text-base font-bold text-foreground">
              {records.length === 0 ? 'No saved assessments yet' : 'No matching assessments'}
            </h3>
            <p className="mx-auto mt-1 max-w-md text-sm text-muted">
              {records.length === 0
                ? 'Analyze an internship offer and save the report to build your personal verification log.'
                : 'Try adjusting your search query or risk category filter.'}
            </p>
            {records.length === 0 && (
              <Link to="/analyze" className="btn-coral mt-5 inline-flex">
                Analyze First Offer
              </Link>
            )}
          </div>
        ) : (
          <div className="divide-y divide-border">
            {filteredRecords.slice(0, 8).map((item) => {
              const title =
                [item.company_name, item.role_title].filter(Boolean).join(' — ') ||
                'Untitled Internship Offer';
              return (
                <div
                  key={item.id}
                  className="flex flex-col gap-4 p-5 transition-colors hover:bg-background/60 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="truncate font-heading text-base font-bold text-foreground">
                        {title}
                      </h3>
                      <RiskBadge level={item.risk_level} />
                      <span className="rounded border border-border bg-background px-2 py-0.5 text-[11px] font-semibold text-muted">
                        {item.application_stage}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-1 text-xs text-muted">{item.summary}</p>
                    <p className="mt-1.5 text-[11px] text-muted">
                      {formatShortDate(item.created_at)} • Source:{' '}
                      <span className="uppercase">{item.source_type}</span> • {item.flags.length}{' '}
                      flag{item.flags.length === 1 ? '' : 's'}
                    </p>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <span className="block text-[10px] uppercase tracking-wider text-muted">
                        Score
                      </span>
                      <span className="font-score text-xl font-extrabold text-foreground tabular-nums">
                        {item.risk_level === 'Inconclusive' ? '—' : item.risk_score}
                      </span>
                      <span className="text-xs text-muted">/100</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Link
                        to={`/results/${item.id}`}
                        className="btn-outline px-3 py-1.5 text-xs"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View
                      </Link>
                      <HoldButton
                        size="sm"
                        radius={8}
                        backgroundColor="#FAF9F6"
                        fillColor="#E11D48"
                        textColor="#18181B"
                        fillTextColor="#FFFFFF"
                        holdTime={1200}
                        releaseTime={200}
                        wave
                        waveAmplitude={5}
                        glow
                        resetAfter={1000}
                        disabled={deletingOfferId === item.offer_id}
                        icon={<Trash2 className="h-3.5 w-3.5" />}
                        doneIcon={<Check className="h-3.5 w-3.5" />}
                        doneLabel="Deleted"
                        className="border border-border text-xs font-semibold"
                        onHold={() => void handleDelete(item.offer_id)}
                      >
                        Hold to delete
                      </HoldButton>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {records.length > 8 && (
          <div className="border-t border-border px-5 py-3 text-right">
            <Link to="/history" className="text-xs font-semibold text-primary hover:underline">
              View all {records.length} assessments &rarr;
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}

