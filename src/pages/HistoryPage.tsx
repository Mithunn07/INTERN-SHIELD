import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Check, Eye, FolderSearch, Search, Trash2 } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import {
  deleteAssessmentByOfferId,
  fetchUserAssessments,
} from '@/services/analysisService';
import { RiskBadge } from '@/components/RiskBadge';
import { CoralSpecularButton } from '@/components/CoralSpecularButton';
import HoldButton from '@/components/HoldButton/HoldButton';
import type { RiskLevel, SavedAssessmentRecord } from '@/types/assessment';
import { formatShortDate } from '@/utils/riskFormatting';

const FILTER_OPTIONS: ('All' | RiskLevel)[] = [
  'All',
  'High Risk',
  'Elevated Risk',
  'Low Observed Risk',
  'Inconclusive',
];

export function HistoryPage() {
  const { user, isConfigured } = useAuth();
  const [records, setRecords] = useState<SavedAssessmentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [riskFilter, setRiskFilter] = useState<'All' | RiskLevel>('All');
  const [deletingOfferId, setDeletingOfferId] = useState<string | null>(null);

  useEffect(() => {
    if (!isConfigured || !user) {
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError(null);

    fetchUserAssessments()
      .then((data) => {
        if (active) setRecords(data);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to fetch assessment history.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isConfigured, user]);

  const filtered = useMemo(() => {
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

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            Personal Archive
          </p>
          <h1 className="mt-1 font-heading text-3xl font-extrabold text-foreground">
            Assessment History
          </h1>
          <p className="mt-1 text-sm text-muted">
            Search, filter, inspect, or delete your saved internship offer assessments.
          </p>
        </div>

        <CoralSpecularButton to="/analyze" size="sm" className="shrink-0">
          Analyze New Offer
        </CoralSpecularButton>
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

      <div className="mt-8 editorial-card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-border p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by company, role, or offer excerpt..."
              className="input-field pl-9"
            />
          </div>

          <div className="flex items-center gap-3">
            <select
              value={riskFilter}
              onChange={(e) => setRiskFilter(e.target.value as 'All' | RiskLevel)}
              className="input-field sm:w-48"
              aria-label="Filter by risk level"
            >
              {FILTER_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt === 'All' ? 'All Risk Levels' : opt}
                </option>
              ))}
            </select>
            <span className="text-xs text-muted tabular-nums">
              {filtered.length} result{filtered.length === 1 ? '' : 's'}
            </span>
          </div>
        </div>

        {loading ? (
          <div className="p-12 text-center text-sm text-muted">Loading assessment history...</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <FolderSearch className="mx-auto h-9 w-9 text-muted" />
            <h2 className="mt-3 font-heading text-base font-bold text-foreground">
              {records.length === 0 ? 'No saved assessments yet' : 'No matching records'}
            </h2>
            <p className="mt-1 text-sm text-muted">
              {records.length === 0
                ? 'Run an internship offer check and click "Save Report" to store it here.'
                : 'Clear your search or choose another risk category.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-background text-xs font-semibold uppercase tracking-wider text-muted">
                  <th className="px-5 py-3.5">Offer / Company</th>
                  <th className="px-5 py-3.5">Date</th>
                  <th className="px-5 py-3.5">Risk Score</th>
                  <th className="px-5 py-3.5">Category</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((item) => {
                  const title =
                    [item.company_name, item.role_title].filter(Boolean).join(' — ') ||
                    'Untitled Internship Offer';
                  return (
                    <tr key={item.id} className="hover:bg-background/50">
                      <td className="px-5 py-4">
                        <p className="font-heading font-bold text-foreground">{title}</p>
                        <p className="mt-0.5 line-clamp-1 max-w-md text-xs text-muted">
                          {item.summary}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-xs text-muted">
                        {formatShortDate(item.created_at)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 font-score text-base font-extrabold text-foreground tabular-nums">
                        {item.risk_level === 'Inconclusive' ? '—' : `${item.risk_score}/100`}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4">
                        <RiskBadge level={item.risk_level} />
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            to={`/results/${item.id}`}
                            className="btn-outline px-3 py-1.5 text-xs"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Report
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
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

